// src/components/inspections/InspectionTemplateDesignerModal.tsx
// Diseñador de Plantillas de Inspección (Wizard 3 Pasos)
// AGAE SOLUTIONS

'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Sliders,
  Layers,
  FileText,
  AlertTriangle,
  Building2,
  Flame,
  HardHat,
  Zap,
  Wrench,
  Monitor,
  Boxes,
  FlaskConical,
  Car,
  Trees,
  Cross,
  DoorOpen,
  Sparkles,
  HelpCircle,
  Copy
} from 'lucide-react';
import {
  InspectionTemplate,
  InspectionTemplateCategory,
  InspectionSystemType,
  InspectionPeriodicity,
  FindingCriticality,
  InspectionTemplateSection,
  InspectionChecklistCriterion,
  INSPECTION_CATEGORIES_CONFIG
} from '@/types/inspections';

interface InspectionTemplateDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTemplate: (template: InspectionTemplate) => void;
  initialTemplate?: InspectionTemplate | null;
  mode?: 'CREATE' | 'EDIT' | 'DUPLICATE' | 'VERSION';
}

const AVAILABLE_ICONS = [
  { name: 'Building2', label: 'Edificio', icon: Building2 },
  { name: 'Flame', label: 'Fuego', icon: Flame },
  { name: 'HardHat', label: 'Casco', icon: HardHat },
  { name: 'Zap', label: 'Eléctrico', icon: Zap },
  { name: 'Wrench', label: 'Herramienta', icon: Wrench },
  { name: 'Monitor', label: 'Ergonomía', icon: Monitor },
  { name: 'Boxes', label: 'Bodega', icon: Boxes },
  { name: 'FlaskConical', label: 'Química', icon: FlaskConical },
  { name: 'Car', label: 'Vehículo', icon: Car },
  { name: 'Trees', label: 'Ambiental', icon: Trees },
  { name: 'Cross', label: 'Salud', icon: Cross },
  { name: 'DoorOpen', label: 'Evacuación', icon: DoorOpen }
];

export const InspectionTemplateDesignerModal: React.FC<InspectionTemplateDesignerModalProps> = ({
  isOpen,
  onClose,
  onSaveTemplate,
  initialTemplate,
  mode = 'CREATE'
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Step 1: Info
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InspectionTemplateCategory>('SEGURIDAD_GENERAL');
  const [system, setSystem] = useState<InspectionSystemType>('SST');
  const [description, setDescription] = useState('');
  const [iconName, setIconName] = useState('Building2');
  const [defaultPeriodicity, setDefaultPeriodicity] = useState<InspectionPeriodicity>('MENSUAL');
  const [defaultResponsible, setDefaultResponsible] = useState('Líder SST');
  const [version, setVersion] = useState('v1.0');

  // Step 2: Sections & Criteria
  const [sections, setSections] = useState<InspectionTemplateSection[]>([
    {
      name: '1. Condiciones Iniciales',
      criteria: [
        {
          id: `crit-${Date.now()}-1`,
          section: '1. Condiciones Iniciales',
          code: '1.1',
          question: 'El área se encuentra en condiciones óptimas de orden y aseo.',
          helpText: 'Verificar pasillos libres de obstáculos.',
          criticality: 'ALTO',
          required: true,
          requirePhotoOnFailure: true
        }
      ]
    }
  ]);

  // Active section for editing
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);

  useEffect(() => {
    if (initialTemplate) {
      if (mode === 'DUPLICATE') {
        setName(`${initialTemplate.name} (Copia)`);
        setVersion('v1.0');
      } else if (mode === 'VERSION') {
        setName(initialTemplate.name);
        const parts = initialTemplate.version.replace('v', '').split('.');
        const nextSub = (parseInt(parts[1] || '0') + 1).toString();
        setVersion(`v${parts[0] || '1'}.${nextSub}`);
      } else {
        setName(initialTemplate.name);
        setVersion(initialTemplate.version);
      }
      setCategory(initialTemplate.category);
      setSystem(initialTemplate.system);
      setDescription(initialTemplate.description);
      setIconName(initialTemplate.iconName);
      setDefaultPeriodicity(initialTemplate.defaultPeriodicity);
      setDefaultResponsible(initialTemplate.defaultResponsible);
      setSections(JSON.parse(JSON.stringify(initialTemplate.sections)));
    } else {
      // Reset
      setName('');
      setCategory('SEGURIDAD_GENERAL');
      setSystem('SST');
      setDescription('');
      setIconName('Building2');
      setDefaultPeriodicity('MENSUAL');
      setDefaultResponsible('Líder SST');
      setVersion('v1.0');
      setSections([
        {
          name: '1. Orden y aseo',
          criteria: [
            {
              id: `crit-${Date.now()}-1`,
              section: '1. Orden y aseo',
              code: '1.1',
              question: 'Los pasillos y zonas de tránsito se encuentran libres de obstáculos.',
              criticality: 'ALTO',
              required: true,
              requirePhotoOnFailure: true
            }
          ]
        }
      ]);
    }
    setCurrentStep(1);
    setActiveSectionIndex(0);
  }, [initialTemplate, mode, isOpen]);

  if (!isOpen) return null;

  // Add Section
  const handleAddSection = () => {
    const secNum = sections.length + 1;
    const newSecName = `${secNum}. Nueva Sección`;
    const newSection: InspectionTemplateSection = {
      name: newSecName,
      criteria: [
        {
          id: `crit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          section: newSecName,
          code: `${secNum}.1`,
          question: '',
          criticality: 'MEDIO',
          required: true,
          requirePhotoOnFailure: false
        }
      ]
    };
    setSections([...sections, newSection]);
    setActiveSectionIndex(sections.length);
  };

  // Remove Section
  const handleRemoveSection = (index: number) => {
    if (sections.length <= 1) return;
    const updated = sections.filter((_, i) => i !== index);
    setSections(updated);
    setActiveSectionIndex(Math.max(0, index - 1));
  };

  // Add Criterion to current section
  const handleAddCriterion = (sectionIndex: number) => {
    const targetSection = sections[sectionIndex];
    const critNum = targetSection.criteria.length + 1;
    const newCrit: InspectionChecklistCriterion = {
      id: `crit-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      section: targetSection.name,
      code: `${sectionIndex + 1}.${critNum}`,
      question: '',
      criticality: 'MEDIO',
      required: true,
      requirePhotoOnFailure: false
    };
    const updated = [...sections];
    updated[sectionIndex].criteria.push(newCrit);
    setSections(updated);
  };

  // Update Criterion
  const handleUpdateCriterion = (
    sectionIndex: number,
    criterionIndex: number,
    field: keyof InspectionChecklistCriterion,
    value: any
  ) => {
    const updated = [...sections];
    updated[sectionIndex].criteria[criterionIndex] = {
      ...updated[sectionIndex].criteria[criterionIndex],
      [field]: value
    };
    setSections(updated);
  };

  // Remove Criterion
  const handleRemoveCriterion = (sectionIndex: number, criterionIndex: number) => {
    const updated = [...sections];
    if (updated[sectionIndex].criteria.length <= 1) return;
    updated[sectionIndex].criteria.splice(criterionIndex, 1);
    // Re-code
    updated[sectionIndex].criteria.forEach((c, idx) => {
      c.code = `${sectionIndex + 1}.${idx + 1}`;
    });
    setSections(updated);
  };

  // Save template
  const handleSave = () => {
    if (!name.trim()) {
      alert('Por favor ingrese el nombre de la plantilla.');
      return;
    }

    const totalCritCount = sections.reduce((acc, s) => acc + s.criteria.length, 0);

    const templateToSave: InspectionTemplate = {
      id:
        mode === 'EDIT' && initialTemplate
          ? initialTemplate.id
          : `tpl-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      code:
        mode === 'EDIT' && initialTemplate
          ? initialTemplate.code
          : `PLANT-INS-${Math.floor(100 + Math.random() * 900)}`,
      name: name.trim(),
      category,
      system,
      description: description.trim() || `Lista de chequeo para ${name}`,
      iconName,
      version,
      criteriaCount: totalCritCount,
      sections,
      defaultPeriodicity,
      defaultResponsible,
      isCustom: true,
      createdAt: initialTemplate && mode === 'EDIT' ? initialTemplate.createdAt : new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0]
    };

    onSaveTemplate(templateToSave);
    onClose();
  };

  const totalCriteria = sections.reduce((sum, s) => sum + s.criteria.length, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200/90 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {mode === 'CREATE' && 'Diseñador de inspecciones'}
                {mode === 'EDIT' && `Editar plantilla: ${name}`}
                {mode === 'DUPLICATE' && `Duplicar plantilla: ${initialTemplate?.name}`}
                {mode === 'VERSION' && `Crear nueva versión de: ${initialTemplate?.name}`}
              </h3>
              <p className="text-xs text-slate-500">
                Crea o personaliza tus propias listas de chequeo con criterios detallados.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Steps Breadcrumb */}
        <div className="px-6 py-3 bg-white border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => setCurrentStep(1)}
              className={`flex items-center gap-2 font-bold px-3 py-1.5 rounded-xl transition-all ${
                currentStep === 1
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                1
              </span>
              <span>Información</span>
            </button>

            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />

            <button
              onClick={() => setCurrentStep(2)}
              className={`flex items-center gap-2 font-bold px-3 py-1.5 rounded-xl transition-all ${
                currentStep === 2
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                2
              </span>
              <span>Criterios ({totalCriteria})</span>
            </button>

            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />

            <button
              onClick={() => setCurrentStep(3)}
              className={`flex items-center gap-2 font-bold px-3 py-1.5 rounded-xl transition-all ${
                currentStep === 3
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                3
              </span>
              <span>Configuración</span>
            </button>
          </div>

          <div className="text-[11px] font-semibold text-slate-500">
            Versión: <span className="font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">{version}</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* STEP 1: INFORMACIÓN */}
          {currentStep === 1 && (
            <div className="space-y-4 max-w-2xl mx-auto animate-in fade-in">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre de la plantilla <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Ej: Inspección de áreas de producción"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Categoría <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as InspectionTemplateCategory)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-500"
                  >
                    {Object.entries(INSPECTION_CATEGORIES_CONFIG).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sistema asociado <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={system}
                    onChange={e => setSystem(e.target.value as InspectionSystemType)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-500"
                  >
                    <option value="SST">SG-SST (Seguridad y Salud)</option>
                    <option value="AMBIENTAL">Gestión Ambiental</option>
                    <option value="PESV">Seguridad Vial (PESV)</option>
                    <option value="ISO">Sistemas ISO</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Verificación de condiciones de seguridad en las áreas de producción..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Icono representativo
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {AVAILABLE_ICONS.map(ic => {
                    const IconComponent = ic.icon;
                    const isSelected = iconName === ic.name;
                    return (
                      <button
                        key={ic.name}
                        type="button"
                        onClick={() => setIconName(ic.name)}
                        className={`p-3 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-all ${
                          isSelected
                            ? 'bg-teal-50 border-teal-500 text-teal-800 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <IconComponent className="w-5 h-5" />
                        <span className="text-[10px] font-semibold truncate max-w-full">
                          {ic.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: CRITERIOS Y SECCIONES */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-in fade-in">
              {/* Sections tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto py-1">
                  {sections.map((sec, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSectionIndex(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                        activeSectionIndex === idx
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span>{sec.name || `Sección ${idx + 1}`}</span>
                      <span className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded-full">
                        {sec.criteria.length}
                      </span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddSection}
                  className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs flex items-center gap-1 border border-teal-200 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva Sección</span>
                </button>
              </div>

              {/* Active Section Editor */}
              {sections[activeSectionIndex] && (
                <div className="space-y-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/90">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                    <div className="flex-1 max-w-md">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Título de la Sección #{activeSectionIndex + 1}
                      </label>
                      <input
                        type="text"
                        value={sections[activeSectionIndex].name}
                        onChange={e => {
                          const updated = [...sections];
                          updated[activeSectionIndex].name = e.target.value;
                          setSections(updated);
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold focus:outline-none focus:border-teal-500 bg-white"
                      />
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleAddCriterion(activeSectionIndex)}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Agregar Criterio</span>
                      </button>

                      {sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSection(activeSectionIndex)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 border border-rose-200"
                          title="Eliminar esta sección"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List of Criteria in this section */}
                  <div className="space-y-3">
                    {sections[activeSectionIndex].criteria.map((crit, cIdx) => (
                      <div
                        key={crit.id || cIdx}
                        className="p-3.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-mono text-xs font-black text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 shrink-0 mt-1">
                            {crit.code}
                          </span>

                          <div className="flex-1 space-y-1.5">
                            <input
                              type="text"
                              value={crit.question}
                              onChange={e =>
                                handleUpdateCriterion(activeSectionIndex, cIdx, 'question', e.target.value)
                              }
                              placeholder="Escribe la pregunta o criterio de aceptación detallado..."
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold focus:outline-none focus:border-teal-500"
                            />

                            <input
                              type="text"
                              value={crit.helpText || ''}
                              onChange={e =>
                                handleUpdateCriterion(activeSectionIndex, cIdx, 'helpText', e.target.value)
                              }
                              placeholder="Guía de verificación opcional (ej: verificar despeje de 1 m)..."
                              className="w-full px-3 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-500 focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveCriterion(activeSectionIndex, cIdx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                            title="Eliminar criterio"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Criterion attributes */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-[11px]">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-600">Criticidad hallazgo:</span>
                              <select
                                value={crit.criticality}
                                onChange={e =>
                                  handleUpdateCriterion(
                                    activeSectionIndex,
                                    cIdx,
                                    'criticality',
                                    e.target.value as FindingCriticality
                                  )
                                }
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  crit.criticality === 'CRITICO'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : crit.criticality === 'ALTO'
                                    ? 'bg-orange-50 text-orange-800 border-orange-200'
                                    : crit.criticality === 'MEDIO'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                <option value="CRITICO">CRÍTICO</option>
                                <option value="ALTO">ALTO</option>
                                <option value="MEDIO">MEDIO</option>
                                <option value="BAJO">BAJO</option>
                              </select>
                            </div>

                            <label className="flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={crit.required}
                                onChange={e =>
                                  handleUpdateCriterion(activeSectionIndex, cIdx, 'required', e.target.checked)
                                }
                                className="rounded text-teal-600 focus:ring-teal-500"
                              />
                              <span>Obligatorio</span>
                            </label>

                            <label className="flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                              <input
                                type="checkbox"
                                checked={crit.requirePhotoOnFailure || false}
                                onChange={e =>
                                  handleUpdateCriterion(
                                    activeSectionIndex,
                                    cIdx,
                                    'requirePhotoOnFailure',
                                    e.target.checked
                                  )
                                }
                                className="rounded text-teal-600 focus:ring-teal-500"
                              />
                              <span>Exigir foto si No Conforme</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: CONFIGURACIÓN Y PERIODICIDAD */}
          {currentStep === 3 && (
            <div className="space-y-5 max-w-2xl mx-auto animate-in fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Periodicidad sugerida
                  </label>
                  <select
                    value={defaultPeriodicity}
                    onChange={e => setDefaultPeriodicity(e.target.value as InspectionPeriodicity)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-500"
                  >
                    <option value="DIARIA">Diaria (Preoperacional)</option>
                    <option value="SEMANAL">Semanal</option>
                    <option value="QUINCENAL">Quincenal</option>
                    <option value="MENSUAL">Mensual (Recomendado SST)</option>
                    <option value="BIMESTRAL">Bimestral</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="SEMESTRAL">Semestral</option>
                    <option value="ANUAL">Anual</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Responsable por defecto
                  </label>
                  <input
                    type="text"
                    value={defaultResponsible}
                    onChange={e => setDefaultResponsible(e.target.value)}
                    placeholder="Ej: Líder SST / COPASST"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200/80 space-y-2">
                <h4 className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Resumen de la plantilla</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-teal-800">
                  <div>
                    <span className="text-[10px] text-teal-600 font-semibold block">Total Criterios:</span>
                    <span className="font-bold text-slate-900">{totalCriteria} criterios</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-teal-600 font-semibold block">Secciones:</span>
                    <span className="font-bold text-slate-900">{sections.length} secciones</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-teal-600 font-semibold block">Versión:</span>
                    <span className="font-bold text-slate-900">{version}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1 bg-slate-50">
                <p className="font-bold text-slate-800">Independencia del módulo Activos:</p>
                <p className="text-[11px]">
                  Esta plantilla se ejecutará en áreas, puestos o frentes de trabajo de forma directa, sin obligar al usuario a dar de alta previamente equipos en el inventario de activos.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200/90 flex items-center justify-between bg-slate-50/60">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs transition-colors"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep((currentStep - 1) as any)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs flex items-center gap-1 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>
            )}

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((currentStep + 1) as any)}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Guardar Plantilla</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
