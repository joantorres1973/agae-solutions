// src/components/acpm/AcpmFiveStageDossier.tsx
'use client';

import React, { useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AcpmAction, AcpmStatus, Finding } from '@/types';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileDown,
  History,
  Lock,
  Paperclip,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  AlertTriangle,
  Info
} from 'lucide-react';

export interface AcpmFiveStageDossierProps {
  action: AcpmAction;
  linkedFinding?: Finding;
  organization: { name?: string; nit?: string; logoUrl?: string };
  defaultResponsible: string;
  onBackToMatrix: () => void;
  onSaveCauseAnalysis: (
    acpmId: string,
    method: AcpmAction['causeAnalysisMethod'],
    rootCauses: string[],
    whysObj?: any,
    opts?: { isAiAssisted?: boolean; advanceStatus?: boolean }
  ) => void;
  onValidateCauses: (acpmId: string) => void;
  onUpdateDates: (acpmId: string, updates: Partial<AcpmAction>) => void;
  onUpdateStatus: (acpmId: string, status: AcpmStatus, notes?: string) => void;
  onVerifyEfficacy: (acpmId: string, isEffective: boolean, notes: string) => void;
  onReopenAction: (acpmId: string, reason: string) => void;
  onUploadEvidence: (acpmId: string, file: File, notes?: string) => void;
  onDetachEvidence: (acpmId: string, evidenceId: string) => void;
  showNotification: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

type StageId = 1 | 2 | 3 | 4 | 5;
type NavView = 'INFO' | 'STAGE_1' | 'STAGE_2' | 'STAGE_3' | 'STAGE_4' | 'STAGE_5' | 'HISTORY';

const STAGES: Array<{ id: StageId; title: string }> = [
  { id: 1, title: 'Análisis de causa' },
  { id: 2, title: 'Plan de acción' },
  { id: 3, title: 'Ejecución' },
  { id: 4, title: 'Verificación de eficacia' },
  { id: 5, title: 'Cierre formal' }
];

function deriveInitialStage(action: AcpmAction): StageId {
  if (action.status === 'CERRADA') return 5;
  if (action.status === 'PENDIENTE_VERIFICACION') return 4;
  if (action.status === 'EN_EJECUCION') return 3;
  if (action.causeValidated) return 2;
  return 1;
}

export const AcpmFiveStageDossier: React.FC<AcpmFiveStageDossierProps> = ({
  action,
  linkedFinding,
  organization,
  defaultResponsible,
  onBackToMatrix,
  onSaveCauseAnalysis,
  onValidateCauses,
  onUpdateDates,
  onUpdateStatus,
  onVerifyEfficacy,
  onReopenAction,
  onUploadEvidence,
  onDetachEvidence,
  showNotification
}) => {
  const initialStage = deriveInitialStage(action);
  const [navView, setNavView] = useState<NavView>(`STAGE_${initialStage}` as NavView);

  // Etapa 1: Análisis de causa
  const [method, setMethod] = useState<AcpmAction['causeAnalysisMethod']>(action.causeAnalysisMethod || 'ISHIKAWA');
  const [causesText, setCausesText] = useState<string>((action.rootCauses || []).join('\n'));
  const [rootCauseSummary, setRootCauseSummary] = useState<string>(action.rootCauses?.[0] || '');
  const [objectiveEvidenceNote, setObjectiveEvidenceNote] = useState<string>(
    linkedFinding?.description || action.originEntityTitle || ''
  );

  // Etapa 2: Plan de acción
  const [actionType, setActionType] = useState<'CORRECTIVA' | 'PREVENTIVA' | 'MEJORA'>(action.actionType || 'CORRECTIVA');
  const [immediateAction, setImmediateAction] = useState<string>(action.immediateAction || '');
  const [correctiveAction, setCorrectiveAction] = useState<string>(action.correctiveAction || '');
  const [responsibleName, setResponsibleName] = useState<string>(action.responsibleName || defaultResponsible);
  const [dueDate, setDueDate] = useState<string>(action.dueDate || '');
  const [resourcesNote, setResourcesNote] = useState<string>('Recursos humanos, técnicos y operativos SG-SST');
  const [expectedResults, setExpectedResults] = useState<string>('Eliminación de la causa raíz y prevención de recurrencia.');

  // Etapa 3: Ejecución
  const [executionDate, setExecutionDate] = useState<string>(action.executionDate || new Date().toISOString().slice(0, 10));
  const [executionProgress, setExecutionProgress] = useState<number>(
    action.status === 'CERRADA' || action.status === 'PENDIENTE_VERIFICACION' ? 100 : action.status === 'EN_EJECUCION' ? 60 : 0
  );
  const [executionNotes, setExecutionNotes] = useState<string>(action.verificationNotes || '');

  // Etapa 4: Verificación de eficacia
  const [efficacyCriteria, setEfficacyCriteria] = useState<string>('Cumplimiento del 100% de actividades y ausencia de recurrencia del hallazgo.');
  const [efficacyMethod, setEfficacyMethod] = useState<string>('Inspección de verificación en campo y revisión documental');
  const [efficacyNotes, setEfficacyNotes] = useState<string>(action.verificationNotes || '');

  // Etapa 5: Cierre formal
  const [finalCloseNotes, setFinalCloseNotes] = useState<string>('');
  const [closeResponsible, setCloseResponsible] = useState<string>(defaultResponsible);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Condiciones de desbloqueo de etapas
  const stage1Done = Boolean(action.causeValidated || (action.rootCauses && action.rootCauses.length > 0 && causesText.trim().length > 0));
  const stage2Done = Boolean(correctiveAction.trim() && responsibleName.trim() && dueDate.trim());
  const stage3Done = Boolean(action.status === 'PENDIENTE_VERIFICACION' || action.status === 'CERRADA' || executionProgress >= 100);
  const stage4Done = Boolean(action.status === 'CERRADA');

  const maxUnlockedStage: StageId = useMemo(() => {
    if (stage4Done) return 5;
    if (stage3Done) return 4;
    if (stage2Done && action.causeValidated) return 3;
    if (action.causeValidated) return 2;
    return 1;
  }, [action.causeValidated, stage2Done, stage3Done, stage4Done]);

  const currentStageNum: StageId = navView.startsWith('STAGE_')
    ? (Number(navView.replace('STAGE_', '')) as StageId)
    : maxUnlockedStage;

  const canOpenStage = (s: StageId) => s <= maxUnlockedStage || s <= initialStage;

  const handleSaveStage1 = (advance: boolean) => {
    const parsed = causesText
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
    if (rootCauseSummary.trim() && !parsed.includes(rootCauseSummary.trim())) {
      parsed.unshift(rootCauseSummary.trim());
    }
    if (parsed.length === 0) {
      showNotification('Registre al menos una causa identificada o causa raíz antes de guardar.', 'warning');
      return;
    }
    onSaveCauseAnalysis(action.id, method, parsed, undefined, { advanceStatus: advance });
    if (advance) {
      onValidateCauses(action.id);
      setNavView('STAGE_2');
      showNotification('Análisis de causa validado. Etapa 2 (Plan de acción) habilitada.', 'success');
    } else {
      showNotification('Avance de Análisis de causa guardado.', 'success');
    }
  };

  const handleSaveStage2 = (advance: boolean) => {
    if (!correctiveAction.trim() || !responsibleName.trim() || !dueDate.trim()) {
      showNotification('Complete la acción, responsable y fecha límite para guardar el plan.', 'warning');
      return;
    }
    onUpdateDates(action.id, {
      actionType,
      immediateAction: immediateAction.trim(),
      correctiveAction: correctiveAction.trim(),
      responsibleName: responsibleName.trim(),
      dueDate
    });
    if (advance) {
      onUpdateStatus(action.id, 'EN_EJECUCION', `Plan de acción formulado (${actionType}).`);
      setNavView('STAGE_3');
      showNotification('Plan de acción guardado. Etapa 3 (Ejecución) habilitada.', 'success');
    } else {
      showNotification('Avance del Plan de acción guardado.', 'success');
    }
  };

  const handleSaveStage3 = (advance: boolean) => {
    onUpdateDates(action.id, { executionDate });
    if (advance) {
      setExecutionProgress(100);
      onUpdateStatus(action.id, 'PENDIENTE_VERIFICACION', executionNotes.trim() || 'Ejecución completada al 100%.');
      setNavView('STAGE_4');
      showNotification('Ejecución registrada. Etapa 4 (Verificación de eficacia) habilitada.', 'success');
    } else {
      showNotification('Avance de ejecución guardado.', 'success');
    }
  };

  const handleDownloadClosePdf = async () => {
    const { applyInstitutionalPdfChrome } = await import('@/lib/pdf-institutional-header');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    const marginX = 12;

    autoTable(doc, {
      startY: 38,
      margin: { left: marginX, right: marginX, top: 38, bottom: 16 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.2 },
      body: [
        ['Código ACPM', action.code, 'Estado', action.status],
        ['Módulo / Origen', `${action.originModule} — ${action.findingCode}`, 'Requisito', action.associatedRequirement],
        ['Responsable', responsibleName, 'Fecha Límite / Cierre', `${dueDate} / ${new Date().toISOString().slice(0, 10)}`],
        ['Hallazgo', action.title, 'Causa Raíz', causesText || 'Registrada en expediente'],
        ['Acción Implementada', correctiveAction, 'Verificación de Eficacia', efficacyNotes || 'Verificada eficaz'],
        ['Observaciones Finales', finalCloseNotes || 'Cierre formal conforme', 'Responsable de Cierre', closeResponsible]
      ]
    });

    applyInstitutionalPdfChrome(doc, {
      title: 'ACTA DE CIERRE Y VERIFICACIÓN DE EFICACIA ACPM',
      code: action.code,
      version: 'V001',
      date: new Date().toISOString().slice(0, 10),
      status: action.status,
      responsible: closeResponsible || responsibleName,
      companyName: organization.name || 'ORGANIZACIÓN',
      companyNit: organization.nit || 'Por registrar',
      companyLogo: organization.logoUrl
    });

    doc.save(`Cierre_ACPM_${action.code}_V001.pdf`);
    showNotification(`Documento de cierre descargado: Cierre_ACPM_${action.code}_V001.pdf`, 'success');
  };

  const canFormalClose = stage1Done && stage2Done && stage3Done && Boolean(efficacyNotes.trim());

  return (
    <div className="space-y-4">
      {/* Breadcrumb + Header del Expediente (Pantalla Completa) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={onBackToMatrix}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Volver a la matriz
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-900">Expediente {action.code}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                  {action.status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{action.title}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/80">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Módulo</span>
              <strong className="text-slate-900">{action.originModule}</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Origen</span>
              <strong className="text-slate-900">{action.originEntityCode || action.findingCode}</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Responsable</span>
              <strong className="text-slate-900 truncate block">{action.responsibleName}</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Fecha límite</span>
              <strong className="text-slate-900">{action.dueDate}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Cuerpo del Expediente: Navegación Izquierda + Barra Superior 5 Etapas + Área Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Navegación rápida del expediente */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-2.5 space-y-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setNavView('INFO')}
            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer ${
              navView === 'INFO' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Info className="w-4 h-4" /> Información general
          </button>

          {STAGES.map(st => {
            const unlocked = canOpenStage(st.id);
            const active = navView === `STAGE_${st.id}`;
            return (
              <button
                key={st.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && setNavView(`STAGE_${st.id}` as NavView)}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                  active
                    ? 'bg-emerald-50 text-emerald-800 font-bold'
                    : unlocked
                    ? 'text-slate-600 hover:bg-slate-50 cursor-pointer'
                    : 'text-slate-300 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {st.id}. {st.title}
                </span>
                {!unlocked && <Lock className="w-3.5 h-3.5" />}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setNavView('HISTORY')}
            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2 cursor-pointer ${
              navView === 'HISTORY' ? 'bg-emerald-50 text-emerald-800 font-bold' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <History className="w-4 h-4" /> Historial y trazabilidad
          </button>
        </div>

        {/* Área Principal de Trabajo */}
        <div className="lg:col-span-9 space-y-4">
          {/* Barra de Progreso Superior de las 5 Etapas */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STAGES.map(st => {
                const isActive = currentStageNum === st.id && navView.startsWith('STAGE_');
                const isDone =
                  (st.id === 1 && stage1Done && maxUnlockedStage > 1) ||
                  (st.id === 2 && stage2Done && maxUnlockedStage > 2) ||
                  (st.id === 3 && stage3Done && maxUnlockedStage > 3) ||
                  (st.id === 4 && stage4Done);
                const unlocked = canOpenStage(st.id);

                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && setNavView(`STAGE_${st.id}` as NavView)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50/70'
                        : isDone
                        ? 'border-emerald-200 bg-white'
                        : unlocked
                        ? 'border-slate-200 bg-slate-50/60 cursor-pointer'
                        : 'border-slate-100 bg-slate-50/30 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center ${
                          isActive || isDone ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {st.id}
                      </span>
                      <span className="text-xs font-bold text-slate-900 truncate">{st.title}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 pl-8">
                      {isDone ? 'Completada' : isActive ? 'En proceso' : unlocked ? 'Disponible' : 'Bloqueada'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Carga oculta de evidencia */}
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0];
              if (!file) return;
              onUploadEvidence(action.id, file, `Soporte adjuntado en ${navView}`);
              e.target.value = '';
            }}
          />

          {/* INFORMACIÓN GENERAL */}
          {navView === 'INFO' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <h3 className="text-sm font-black text-slate-900">Información General del Hallazgo</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">Norma / Requisito Relacionado</span>
                  <strong className="text-slate-900">{action.associatedRequirement}</strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-400 block">Fecha de Creación / Vencimiento</span>
                  <strong className="text-slate-900">{action.openDate || 'Registrada'} → {action.dueDate}</strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 md:col-span-2">
                  <span className="text-slate-400 block">Descripción del Hallazgo</span>
                  <p className="text-slate-800 font-semibold mt-0.5">{action.title}</p>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 1: ANÁLISIS DE CAUSA */}
          {navView === 'STAGE_1' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900">Etapa 1. Análisis de Causa</h3>
                  <p className="text-slate-500">Identifique y analice las causas del hallazgo hasta determinar la causa raíz.</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" /> Adjuntar evidencia ({action.evidences.length})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Descripción del hallazgo</label>
                  <textarea rows={3} readOnly value={action.title} className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Evidencia objetiva del hallazgo</label>
                  <textarea
                    rows={3}
                    value={objectiveEvidenceNote}
                    onChange={e => setObjectiveEvidenceNote(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Metodología de análisis *</label>
                  <select
                    value={method}
                    onChange={e => setMethod(e.target.value as AcpmAction['causeAnalysisMethod'])}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="ISHIKAWA">Diagrama de Ishikawa (6M)</option>
                    <option value="5_WHY">5 Porqués</option>
                    <option value="ARBOL_CAUSAS">Árbol de Causas</option>
                    <option value="OTRO">Otra metodología</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Causas identificadas *</label>
                  <textarea
                    rows={3}
                    value={causesText}
                    onChange={e => setCausesText(e.target.value)}
                    placeholder="Una causa por línea..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Causa raíz *</label>
                  <textarea
                    rows={3}
                    value={rootCauseSummary}
                    onChange={e => setRootCauseSummary(e.target.value)}
                    placeholder="Síntesis de la causa raíz principal..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleSaveStage1(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold cursor-pointer"
                >
                  Guardar avance
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveStage1(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Validar y Continuar a Plan de acción <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ETAPA 2: PLAN DE ACCIÓN */}
          {navView === 'STAGE_2' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3">
                Etapa 2. Plan de Acción
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo de acción</label>
                  <select
                    value={actionType}
                    onChange={e => setActionType(e.target.value as typeof actionType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="CORRECTIVA">Acción Correctiva</option>
                    <option value="PREVENTIVA">Acción Preventiva</option>
                    <option value="MEJORA">Oportunidad de Mejora</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable *</label>
                  <input value={responsibleName} onChange={e => setResponsibleName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha límite *</label>
                  <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Corrección inmediata</label>
                  <textarea rows={2} value={immediateAction} onChange={e => setImmediateAction(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Actividades del Plan de Acción *</label>
                  <textarea rows={2} value={correctiveAction} onChange={e => setCorrectiveAction(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Recursos</label>
                  <input value={resourcesNote} onChange={e => setResourcesNote(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Resultados esperados</label>
                  <input value={expectedResults} onChange={e => setExpectedResults(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setNavView('STAGE_1')} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">
                  ← Etapa anterior
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveStage2(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">
                    Guardar avance
                  </button>
                  <button type="button" onClick={() => handleSaveStage2(true)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">
                    Continuar a Ejecución →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 3: EJECUCIÓN */}
          {navView === 'STAGE_3' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900">Etapa 3. Ejecución de Actividades</h3>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Cargar Evidencia
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha de ejecución</label>
                  <input type="date" value={executionDate} onChange={e => setExecutionDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Porcentaje de avance ({executionProgress}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={10}
                    value={executionProgress}
                    onChange={e => setExecutionProgress(Number(e.target.value))}
                    className="w-full mt-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable ejecución</label>
                  <input value={responsibleName} readOnly className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Registro de actividades realizadas</label>
                <textarea rows={3} value={executionNotes} onChange={e => setExecutionNotes(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200" placeholder="Detalle las actividades ejecutadas..." />
              </div>
              {action.evidences.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-700 block">Evidencias cargadas ({action.evidences.length}):</span>
                  {action.evidences.map(ev => (
                    <div key={ev.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <span>{ev.fileName}</span>
                      <button type="button" onClick={() => onDetachEvidence(action.id, ev.id)} className="text-rose-600 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setNavView('STAGE_2')} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">
                  ← Etapa anterior
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleSaveStage3(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">
                    Guardar avance
                  </button>
                  <button type="button" onClick={() => handleSaveStage3(true)} className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">
                    Continuar a Verificación de eficacia →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 4: VERIFICACIÓN DE EFICACIA */}
          {navView === 'STAGE_4' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3">
                Etapa 4. Verificación de Eficacia
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Criterios de eficacia</label>
                  <input value={efficacyCriteria} onChange={e => setEfficacyCriteria(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Método de verificación</label>
                  <input value={efficacyMethod} onChange={e => setEfficacyMethod(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones del verificador y evidencia *</label>
                <textarea rows={3} value={efficacyNotes} onChange={e => setEfficacyNotes(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200" placeholder="Resultado de la verificación en campo o documental..." />
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setNavView('STAGE_3')} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">
                  ← Etapa anterior
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!efficacyNotes.trim()) {
                        showNotification('Indique el motivo por el cual no fue eficaz.', 'warning');
                        return;
                      }
                      onReopenAction(action.id, efficacyNotes.trim());
                      setNavView('STAGE_2');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-300 font-bold cursor-pointer"
                  >
                    No eficaz — Reabrir / Ajustar Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!efficacyNotes.trim()) {
                        showNotification('Registre las observaciones de verificación antes de confirmar eficacia.', 'warning');
                        return;
                      }
                      onVerifyEfficacy(action.id, true, efficacyNotes.trim());
                      setNavView('STAGE_5');
                      showNotification('Eficacia verificada. Etapa 5 (Cierre formal) habilitada.', 'success');
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    Confirmar Eficacia y Continuar a Cierre →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 5: CIERRE FORMAL */}
          {navView === 'STAGE_5' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs">
              <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3">
                Etapa 5. Cierre Formal y Documento de Cierre
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable de cierre</label>
                  <input value={closeResponsible} onChange={e => setCloseResponsible(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Resultado de eficacia</label>
                  <div className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 font-bold">
                    {action.status === 'CERRADA' ? 'CERRADA — EFICAZ VERIFICADA' : 'Lista para cierre formal'}
                  </div>
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones finales de cierre</label>
                <textarea rows={3} value={finalCloseNotes} onChange={e => setFinalCloseNotes(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200" />
              </div>
              {!canFormalClose && action.status !== 'CERRADA' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  No es posible cerrar formalmente hasta completar Análisis, Plan, Ejecución y Verificación de eficacia.
                </div>
              )}
              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setNavView('STAGE_4')} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">
                  ← Etapa anterior
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadClosePdf}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" /> Descargar Documento de Cierre (PDF)
                  </button>
                  {action.status !== 'CERRADA' && (
                    <button
                      type="button"
                      disabled={!canFormalClose}
                      onClick={() => onVerifyEfficacy(action.id, true, finalCloseNotes.trim() || efficacyNotes.trim())}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" /> Cerrar Formalmente
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* HISTORIAL Y TRAZABILIDAD */}
          {navView === 'HISTORY' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
              <h3 className="text-sm font-black text-slate-900">Historial de Modificaciones y Trazabilidad</h3>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {(action.history || []).map((h, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-3">
                    <div>
                      <strong className="text-slate-900">{h.action}</strong>
                      <p className="text-slate-600">{h.comment || h.newState || 'Registro actualizado en ACPM'}</p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">{h.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
