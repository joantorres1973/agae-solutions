// src/components/sst/verification/ManagementReviewWorkspace.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/lib/store';
import {
  ManagementReviewPeriodPreset,
  ManagementReviewSession,
  ManagementReviewSessionType,
  PptxSectionKey,
  ReviewAttendee,
  ReviewCommitment
} from '@/types/management-review';
import {
  PPTX_SECTION_DEFINITIONS,
  computePeriodDates,
  createNewSessionDraft,
  getDefaultActaObjective,
  getSessionTypeLabel,
  loadManagementReviewSessions,
  saveManagementReviewSessions
} from '@/lib/management-review-storage';
import { aggregateManagementReviewData } from '@/lib/management-review-aggregator';
import { generateManagementReviewPptx } from '@/lib/management-review-pptx';
import { buildManagementReviewActaPdf } from '@/lib/management-review-pdf';
import { UniversalSignatureModal } from '@/components/common/UniversalSignatureModal';
import {
  AlertTriangle,
  Archive,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileDown,
  FileText,
  FolderArchive,
  Lock,
  PenTool,
  Plus,
  Presentation,
  Trash2,
  Upload,
  UserPlus,
  Users
} from 'lucide-react';

type WorkspaceStep = 'PERIOD_PPTX' | 'NARRATIVES' | 'ACTA_ATTENDANCE' | 'CLOSURE_HISTORY';

export const ManagementReviewWorkspace: React.FC = () => {
  const {
    organization,
    sstResponsible,
    workers,
    sstStandards,
    accountabilityState,
    verificationGlobalState,
    annualWorkPlanDocument,
    annualPlanMetrics,
    hazardsGlobalState,
    preventionControlsGlobalState,
    atelGlobalState,
    epidemiologyGlobalState,
    trainingState,
    acpmActions,
    findings,
    policyObjectivesState,
    legalMatrixState,
    sstBudgetItems,
    sstBudgetState,
    improvementGlobalState,
    addControlledDocument,
    showNotification
  } = useApp();

  const orgId = organization?.id || 'default';
  const currentYear = new Date().getFullYear();

  const [sessions, setSessions] = useState<ManagementReviewSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [step, setStep] = useState<WorkspaceStep>('PERIOD_PPTX');
  const [activeSectionKey, setActiveSectionKey] = useState<PptxSectionKey>('resumen_ejecutivo');
  const [isGeneratingPptx, setIsGeneratingPptx] = useState(false);

  // Modal de firma individual
  const [signingAttendee, setSigningAttendee] = useState<ReviewAttendee | null>(null);

  // Formulario nuevo participante
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [newAttName, setNewAttName] = useState('');
  const [newAttRole, setNewAttRole] = useState('');
  const [newAttDoc, setNewAttDoc] = useState('');
  const [newAttOrg, setNewAttOrg] = useState(organization?.name || '');

  // Formulario nuevo compromiso
  const [newCompDesc, setNewCompDesc] = useState('');
  const [newCompResp, setNewCompResp] = useState('');
  const [newCompDate, setNewCompDate] = useState(new Date().toISOString().slice(0, 10));

  const physicalActaInputRef = useRef<HTMLInputElement | null>(null);
  const evidenceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const loaded = loadManagementReviewSessions(orgId);
    if (loaded.length > 0) {
      setSessions(loaded);
      setSelectedSessionId(loaded[0].id);
    } else {
      const initial = createNewSessionDraft({
        organizationId: orgId,
        companyName: organization?.name || 'Empresa',
        sessionType: 'JORNADA_CONJUNTA',
        periodPreset: 'ANUAL',
        year: currentYear,
        existingCount: 0
      });
      setSessions([initial]);
      setSelectedSessionId(initial.id);
      saveManagementReviewSessions(orgId, [initial]);
    }
  }, [orgId, organization?.name, currentYear]);

  const currentSession = useMemo(
    () => sessions.find(s => s.id === selectedSessionId) || sessions[0] || null,
    [sessions, selectedSessionId]
  );

  const updateCurrentSession = (updater: (prev: ManagementReviewSession) => ManagementReviewSession) => {
    if (!currentSession) return;
    setSessions(prev => {
      const next = prev.map(s =>
        s.id === currentSession.id ? { ...updater(s), updatedAt: new Date().toISOString() } : s
      );
      saveManagementReviewSessions(orgId, next);
      return next;
    });
  };

  const aggregatedData = useMemo(() => {
    if (!currentSession) return null;
    return aggregateManagementReviewData({
      periodLabel: currentSession.periodLabel,
      year: currentSession.year,
      startDate: currentSession.startDate,
      endDate: currentSession.endDate,
      organization,
      sstResponsible,
      workers,
      sstStandards,
      accountabilityState,
      verificationGlobalState,
      annualWorkPlanDocument,
      annualPlanMetrics,
      hazardsGlobalState,
      preventionControlsGlobalState,
      atelGlobalState,
      epidemiologyGlobalState,
      trainingState,
      acpmActions,
      findings,
      policyObjectivesState,
      legalMatrixState,
      sstBudgetItems,
      sstBudgetState,
      improvementGlobalState
    });
  }, [
    currentSession,
    organization,
    sstResponsible,
    workers,
    sstStandards,
    accountabilityState,
    verificationGlobalState,
    annualWorkPlanDocument,
    annualPlanMetrics,
    hazardsGlobalState,
    preventionControlsGlobalState,
    atelGlobalState,
    epidemiologyGlobalState,
    trainingState,
    acpmActions,
    findings,
    policyObjectivesState,
    legalMatrixState,
    sstBudgetItems,
    sstBudgetState,
    improvementGlobalState
  ]);

  const handleCreateNewSession = () => {
    const draft = createNewSessionDraft({
      organizationId: orgId,
      companyName: organization?.name || 'Empresa',
      sessionType: 'JORNADA_CONJUNTA',
      periodPreset: 'ANUAL',
      year: currentYear,
      existingCount: sessions.length
    });
    const next = [draft, ...sessions];
    setSessions(next);
    setSelectedSessionId(draft.id);
    saveManagementReviewSessions(orgId, next);
    setStep('PERIOD_PPTX');
    showNotification(`Nueva jornada creada: ${draft.consecutive}`, 'success');
  };

  const handlePeriodChange = (
    preset: ManagementReviewPeriodPreset,
    year: number,
    customStart?: string,
    customEnd?: string
  ) => {
    const computed = computePeriodDates(preset, year, customStart, customEnd);
    updateCurrentSession(prev => ({
      ...prev,
      periodPreset: preset,
      year,
      startDate: computed.startDate,
      endDate: computed.endDate,
      periodLabel: computed.periodLabel,
      acta: {
        ...prev.acta,
        objective: getDefaultActaObjective(prev.sessionType, computed.periodLabel)
      }
    }));
  };

  const handleSessionTypeChange = (sessionType: ManagementReviewSessionType) => {
    updateCurrentSession(prev => ({
      ...prev,
      sessionType,
      acta: {
        ...prev.acta,
        objective: getDefaultActaObjective(sessionType, prev.periodLabel)
      }
    }));
  };

  const handleGeneratePptx = async () => {
    if (!currentSession || !aggregatedData) return;
    setIsGeneratingPptx(true);
    try {
      const fileName = await generateManagementReviewPptx(currentSession, aggregatedData);
      updateCurrentSession(prev => ({
        ...prev,
        pptxGeneratedAt: new Date().toISOString(),
        pptxFileName: fileName
      }));
      showNotification(`Presentación PowerPoint generada: ${fileName}`, 'success');
    } catch (err) {
      console.error(err);
      showNotification('Error al generar el archivo PPTX. Intente nuevamente.', 'warning');
    } finally {
      setIsGeneratingPptx(false);
    }
  };

  const handleAddAttendeeFromWorker = (workerId: string) => {
    setSelectedWorkerId(workerId);
    const w = workers.find(wk => wk.id === workerId);
    if (!w) return;
    setNewAttName(`${w.firstName || ''} ${w.lastName || ''}`.trim());
    setNewAttRole(w.position || '');
    setNewAttDoc(w.docNumber || '');
    setNewAttOrg(organization?.name || '');
  };

  const handleAddAttendee = () => {
    if (!newAttName.trim() || !newAttRole.trim()) {
      showNotification('Ingrese al menos el nombre y el cargo del participante.', 'warning');
      return;
    }
    const attendee: ReviewAttendee = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newAttName.trim(),
      role: newAttRole.trim(),
      docNumber: newAttDoc.trim() || 'Por registrar',
      organization: newAttOrg.trim() || organization?.name || 'Empresa'
    };
    updateCurrentSession(prev => ({
      ...prev,
      status: prev.status === 'BORRADOR' ? 'EN_REUNION' : prev.status,
      acta: {
        ...prev.acta,
        attendees: [...prev.acta.attendees, attendee]
      }
    }));
    setSelectedWorkerId('');
    setNewAttName('');
    setNewAttRole('');
    setNewAttDoc('');
  };

  const handleRemoveAttendee = (attId: string) => {
    updateCurrentSession(prev => ({
      ...prev,
      acta: {
        ...prev.acta,
        attendees: prev.acta.attendees.filter(a => a.id !== attId)
      }
    }));
  };

  const handleAddCommitment = () => {
    if (!newCompDesc.trim() || !newCompResp.trim()) {
      showNotification('Ingrese la descripción y el responsable del compromiso.', 'warning');
      return;
    }
    const item: ReviewCommitment = {
      id: `comp-${Date.now()}`,
      description: newCompDesc.trim(),
      responsible: newCompResp.trim(),
      dueDate: newCompDate,
      status: 'PENDIENTE'
    };
    updateCurrentSession(prev => ({
      ...prev,
      acta: {
        ...prev.acta,
        commitments: [...prev.acta.commitments, item]
      }
    }));
    setNewCompDesc('');
    setNewCompResp('');
  };

  const handlePhysicalActaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      updateCurrentSession(prev => ({
        ...prev,
        acta: {
          ...prev.acta,
          physicalSignedFileName: file.name,
          physicalSignedFileUrl: url,
          signedAt: new Date().toISOString()
        }
      }));
      showNotification(`Acta firmada en físico adjuntada: ${file.name}`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleEvidenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      updateCurrentSession(prev => ({
        ...prev,
        evidences: [
          ...prev.evidences,
          {
            id: `ev-${Date.now()}`,
            name: file.name,
            url,
            size: `${Math.round(file.size / 1024)} KB`,
            uploadedAt: new Date().toISOString()
          }
        ]
      }));
      showNotification(`Evidencia adjuntada: ${file.name}`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleCloseSession = () => {
    if (!currentSession || !aggregatedData) return;
    const hasDigitalOrPhysical =
      currentSession.acta.attendees.some(a => Boolean(a.signatureDataUrl)) ||
      Boolean(currentSession.acta.physicalSignedFileUrl);

    if (!hasDigitalOrPhysical) {
      showNotification(
        'Para cerrar documentalmente, registre al menos una firma digital en pantalla o adjunte el acta firmada en físico.',
        'warning'
      );
      return;
    }

    updateCurrentSession(prev => ({
      ...prev,
      status: 'CERRADA',
      closedAt: new Date().toISOString(),
      closedBy: sstResponsible?.fullName || 'Responsable SG-SST'
    }));
    showNotification(`Jornada ${currentSession.consecutive} cerrada documentalmente.`, 'success');
  };

  const handleArchiveToRepository = () => {
    if (!currentSession || !aggregatedData) return;
    const nowIso = new Date().toISOString().substring(0, 10);
    const respName = sstResponsible?.fullName || 'Responsable SG-SST';
    addControlledDocument({
      customCode: currentSession.acta.consecutive,
      title: `${getSessionTypeLabel(currentSession.sessionType)} - ${currentSession.periodLabel}`,
      description: `Presentación ejecutiva PPTX, acta de reunión y asistencia (${currentSession.acta.consecutive}) con ${currentSession.acta.attendees.length} participantes y ${currentSession.acta.commitments.length} compromisos.`,
      system: 'SGSST',
      processId: 'VER',
      processCode: 'VER',
      processName: 'Verificación del SG-SST',
      documentTypeId: 'ACTA',
      typeCode: 'ACT',
      typeName: 'Acta',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: respName,
      authorName: respName,
      storageSupport: 'DIGITAL_CLOUD',
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 y Art. 2.2.4.6.31',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      createdDate: nowIso,
      lastUpdatedDate: nowIso,
      confidentiality: 'INTERNO',
      status: 'VIGENTE'
    });
    updateCurrentSession(prev => ({ ...prev, archivedToRepo: true }));
    showNotification('Documento archivado en el Repositorio Documental (20 años).', 'success');
  };

  if (!currentSession || !aggregatedData) return null;

  const missingMap = new Map(aggregatedData.missingDataAlerts.map(m => [m.section, m.reason]));
  const isLocked = currentSession.status === 'CERRADA';

  return (
    <div className="space-y-6">
      {/* CABECERA MODULO 1.1.6 */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-teal-700 text-white shadow-sm shrink-0">
              <Presentation className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                  Módulo 1.1.6 / 6.1.5
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200">
                  Dec. 1072 Arts. 2.2.4.6.8 &amp; 2.2.4.6.31
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    currentSession.status === 'CERRADA'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : currentSession.status === 'EN_REUNION'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {currentSession.status}
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900 mt-1">
                Rendición de Cuentas y Revisión por la Alta Dirección
              </h2>
              <p className="text-xs text-slate-600">
                Consolidación automática con datos reales de AGAE (sin IA ni APIs externas), generación de PowerPoint (.pptx) editable, acta con firmas y cierre documental.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={currentSession.id}
              onChange={e => setSelectedSessionId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.consecutive} — {s.periodLabel} ({s.status})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleCreateNewSession}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Nueva Jornada
            </button>

            <button
              type="button"
              onClick={handleGeneratePptx}
              disabled={isGeneratingPptx}
              className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              {isGeneratingPptx ? 'Generando PPTX...' : 'Descargar PPTX'}
            </button>
          </div>
        </div>

        {/* BARRA DE 4 PASOS */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200">
          {[
            { id: 'PERIOD_PPTX', label: '1. Periodo y Generación PPTX', icon: Presentation },
            { id: 'NARRATIVES', label: '2. Personalizar Análisis (12 Secciones)', icon: ClipboardCheck },
            { id: 'ACTA_ATTENDANCE', label: '3. Reunión, Acta y Asistencia', icon: Users },
            { id: 'CLOSURE_HISTORY', label: `4. Cierre Documental e Historial (${sessions.length})`, icon: FolderArchive }
          ].map(tab => {
            const Icon = tab.icon;
            const active = step === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStep(tab.id as WorkspaceStep)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                  active
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* PASO 1: PERIODO, DIFERENCIACIÓN Y GENERACIÓN PPTX */}
      {step === 'PERIOD_PPTX' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-700" />
              Configuración de Periodo y Alcance de la Jornada
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Tipo de Jornada (Diferenciación Normativa)
                </label>
                <select
                  disabled={isLocked}
                  value={currentSession.sessionType}
                  onChange={e => handleSessionTypeChange(e.target.value as ManagementReviewSessionType)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                >
                  <option value="RENDICION_CUENTAS">Rendición de Cuentas (Art. 2.2.4.6.8 Num. 3)</option>
                  <option value="REVISION_ALTA_DIRECCION">Revisión por la Alta Dirección (Art. 2.2.4.6.31)</option>
                  <option value="JORNADA_CONJUNTA">Jornada Conjunta (Ambas en una sesión)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Periodo a Evaluar
                </label>
                <select
                  disabled={isLocked}
                  value={currentSession.periodPreset}
                  onChange={e =>
                    handlePeriodChange(
                      e.target.value as ManagementReviewPeriodPreset,
                      currentSession.year,
                      currentSession.startDate,
                      currentSession.endDate
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                >
                  <option value="ANUAL">Anual completo</option>
                  <option value="SEMESTRAL_1">Semestre I (Ene - Jun)</option>
                  <option value="SEMESTRAL_2">Semestre II (Jul - Dic)</option>
                  <option value="Q1">Trimestre 1 (Ene - Mar)</option>
                  <option value="Q2">Trimestre 2 (Abr - Jun)</option>
                  <option value="Q3">Trimestre 3 (Jul - Sep)</option>
                  <option value="Q4">Trimestre 4 (Oct - Dic)</option>
                  <option value="PERSONALIZADO">Rango Personalizado</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Año Fiscal
                </label>
                <input
                  disabled={isLocked}
                  type="number"
                  value={currentSession.year}
                  onChange={e =>
                    handlePeriodChange(
                      currentSession.periodPreset,
                      Number(e.target.value) || currentYear,
                      currentSession.startDate,
                      currentSession.endDate
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                />
              </div>
            </div>

            {currentSession.periodPreset === 'PERSONALIZADO' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Fecha Inicio</label>
                  <input
                    disabled={isLocked}
                    type="date"
                    value={currentSession.startDate}
                    onChange={e =>
                      handlePeriodChange('PERSONALIZADO', currentSession.year, e.target.value, currentSession.endDate)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Fecha Fin</label>
                  <input
                    disabled={isLocked}
                    type="date"
                    value={currentSession.endDate}
                    onChange={e =>
                      handlePeriodChange('PERSONALIZADO', currentSession.year, currentSession.startDate, e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <strong>Alcance seleccionado:</strong> {getSessionTypeLabel(currentSession.sessionType)} —{' '}
                <span className="font-mono">{currentSession.startDate} al {currentSession.endDate}</span>
              </div>
              {currentSession.pptxGeneratedAt && (
                <span className="text-[11px] font-semibold text-emerald-700">
                  Último PPTX: {currentSession.pptxFileName}
                </span>
              )}
            </div>
          </div>

          {/* RESUMEN EN TIEMPO REAL DE DATOS CONSOLIDADOS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold uppercase text-slate-500">Estándares 0312</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{aggregatedData.executiveSummary.standardsScorePercent}%</div>
              <div className="text-[11px] text-slate-500">{aggregatedData.executiveSummary.standardsCompliant} de {aggregatedData.executiveSummary.standardsTotal} cumplen</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold uppercase text-slate-500">Plan Anual (PAT)</div>
              <div className="text-2xl font-black text-teal-700 mt-1">{aggregatedData.annualPlan.compliancePercent}%</div>
              <div className="text-[11px] text-slate-500">{aggregatedData.annualPlan.executedCount} de {aggregatedData.annualPlan.totalActivities} ejecutadas</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold uppercase text-slate-500">Capacitaciones</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{aggregatedData.trainings.compliancePercent}%</div>
              <div className="text-[11px] text-slate-500">{aggregatedData.trainings.executedCount} de {aggregatedData.trainings.totalScheduled} ejecutadas</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="text-[10px] font-bold uppercase text-slate-500">Presupuesto Ejecutado</div>
              <div className="text-2xl font-black text-slate-900 mt-1">{aggregatedData.resourcesAndImprovement.budgetExecutionPercent}%</div>
              <div className="text-[11px] text-slate-500">${aggregatedData.resourcesAndImprovement.budgetExecutedCop.toLocaleString('es-CO')} COP</div>
            </div>
          </div>

          {/* IDENTIFICACIÓN CLARA DE DATOS FALTANTES */}
          {aggregatedData.missingDataAlerts.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Datos Faltantes Detectados en AGAE ({aggregatedData.missingDataAlerts.length})
              </div>
              <p className="text-[11px] text-amber-800">
                La presentación se generará con la información existente e identificará claramente estas secciones sin registro para que el profesional las documente o complete en el módulo correspondiente:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                {aggregatedData.missingDataAlerts.map(alert => (
                  <div key={alert.section} className="bg-white/90 border border-amber-200 rounded-lg p-2.5 text-[11px]">
                    <span className="font-bold text-slate-900">{alert.sectionTitle}:</span>{' '}
                    <span className="text-slate-600">{alert.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PASO 2: PERSONALIZAR ANÁLISIS EN LAS 12 SECCIONES */}
      {step === 'NARRATIVES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5 h-fit">
            <div className="text-xs font-black text-slate-900 px-2 pb-2 border-b border-slate-200">
              12 Diapositivas del Informe PPTX
            </div>
            {PPTX_SECTION_DEFINITIONS.map(sec => {
              const hasMissing = missingMap.has(sec.key);
              const nar = currentSession.narratives[sec.key];
              const hasText = Boolean(nar?.analysis || nar?.observations || nar?.recommendations);
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSectionKey(sec.key)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-all flex items-center justify-between gap-2 ${
                    activeSectionKey === sec.key
                      ? 'bg-teal-700 text-white font-bold shadow-sm'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="truncate">{sec.order}. {sec.title}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {hasMissing && (
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${activeSectionKey === sec.key ? 'text-amber-200' : 'text-amber-500'}`}
                      />
                    )}
                    {hasText && (
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${activeSectionKey === sec.key ? 'text-emerald-200' : 'text-emerald-600'}`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            {(() => {
              const def = PPTX_SECTION_DEFINITIONS.find(s => s.key === activeSectionKey)!;
              const nar = currentSession.narratives[activeSectionKey];
              const missingReason = missingMap.get(activeSectionKey);
              return (
                <>
                  <div className="border-b border-slate-200 pb-3 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        Diapositiva {def.order}: {def.title}
                      </h3>
                      <p className="text-xs text-slate-500">{def.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGeneratePptx}
                      className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Exportar PPTX
                    </button>
                  </div>

                  {missingReason && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span><strong>Dato faltante:</strong> {missingReason}</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Análisis Técnico del Profesional
                      </label>
                      <textarea
                        disabled={isLocked}
                        rows={3}
                        value={nar.analysis}
                        onChange={e =>
                          updateCurrentSession(prev => ({
                            ...prev,
                            narratives: {
                              ...prev.narratives,
                              [activeSectionKey]: { ...prev.narratives[activeSectionKey], analysis: e.target.value }
                            }
                          }))
                        }
                        placeholder="Interprete los resultados reales de esta sección para la Alta Dirección..."
                        className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Observaciones / Causas de Desviación
                      </label>
                      <textarea
                        disabled={isLocked}
                        rows={3}
                        value={nar.observations}
                        onChange={e =>
                          updateCurrentSession(prev => ({
                            ...prev,
                            narratives: {
                              ...prev.narratives,
                              [activeSectionKey]: { ...prev.narratives[activeSectionKey], observations: e.target.value }
                            }
                          }))
                        }
                        placeholder="Registre observaciones clave, brechas o restricciones identificadas..."
                        className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Recomendaciones y Decisiones Solicitadas
                      </label>
                      <textarea
                        disabled={isLocked}
                        rows={3}
                        value={nar.recommendations}
                        onChange={e =>
                          updateCurrentSession(prev => ({
                            ...prev,
                            narratives: {
                              ...prev.narratives,
                              [activeSectionKey]: { ...prev.narratives[activeSectionKey], recommendations: e.target.value }
                            }
                          }))
                        }
                        placeholder="Especifique acciones, recursos o directrices sugeridas..."
                        className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-teal-600"
                      />
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* PASO 3: ACTA DE REUNIÓN, ASISTENCIA Y FIRMAS */}
      {step === 'ACTA_ATTENDANCE' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Acta de Reunión: {currentSession.acta.consecutive}
                </h3>
                <p className="text-xs text-slate-500">
                  {getSessionTypeLabel(currentSession.sessionType)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => buildManagementReviewActaPdf(currentSession, aggregatedData)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <FileDown className="w-4 h-4" />
                  Descargar Acta PDF (Para Firma Física / Archivo)
                </button>
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => physicalActaInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl border border-teal-700 text-teal-800 hover:bg-teal-50 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" />
                    Subir Acta Firmada en Físico
                  </button>
                )}
                <input
                  ref={physicalActaInputRef}
                  type="file"
                  accept=".pdf,image/*"
                  onChange={handlePhysicalActaUpload}
                  className="hidden"
                />
              </div>
            </div>

            {currentSession.acta.physicalSignedFileName && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
                <span>
                  <strong>Acta física escaneada cargada:</strong> {currentSession.acta.physicalSignedFileName}
                </span>
                {currentSession.acta.physicalSignedFileUrl && (
                  <a
                    href={currentSession.acta.physicalSignedFileUrl}
                    download={currentSession.acta.physicalSignedFileName}
                    className="font-bold underline"
                  >
                    Descargar
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Fecha de Reunión</label>
                <input
                  disabled={isLocked}
                  type="date"
                  value={currentSession.acta.date}
                  onChange={e =>
                    updateCurrentSession(prev => ({
                      ...prev,
                      acta: { ...prev.acta, date: e.target.value }
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Modalidad</label>
                <select
                  disabled={isLocked}
                  value={currentSession.acta.modality}
                  onChange={e =>
                    updateCurrentSession(prev => ({
                      ...prev,
                      acta: { ...prev.acta, modality: e.target.value as 'PRESENCIAL' | 'VIRTUAL' | 'HIBRIDA' }
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="PRESENCIAL">Presencial</option>
                  <option value="VIRTUAL">Virtual</option>
                  <option value="HIBRIDA">Híbrida</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Lugar / Enlace</label>
                <input
                  disabled={isLocked}
                  type="text"
                  value={currentSession.acta.location}
                  onChange={e =>
                    updateCurrentSession(prev => ({
                      ...prev,
                      acta: { ...prev.acta, location: e.target.value }
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Objetivo de la Jornada</label>
              <textarea
                disabled={isLocked}
                rows={2}
                value={currentSession.acta.objective}
                onChange={e =>
                  updateCurrentSession(prev => ({
                    ...prev,
                    acta: { ...prev.acta, objective: e.target.value }
                  }))
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Conclusiones y Dictamen de la Alta Dirección</label>
              <textarea
                disabled={isLocked}
                rows={3}
                value={currentSession.acta.conclusions}
                onChange={e =>
                  updateCurrentSession(prev => ({
                    ...prev,
                    acta: { ...prev.acta, conclusions: e.target.value }
                  }))
                }
                placeholder="Registre las conclusiones sobre conveniencia, adecuación y eficacia del SG-SST..."
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {/* PARTICIPANTES Y FIRMAS INDIVIDUALES */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-teal-700" />
              Participantes y Firmas Individuales ({currentSession.acta.attendees.length})
            </h4>

            {!isLocked && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                  <select
                    value={selectedWorkerId}
                    onChange={e => handleAddAttendeeFromWorker(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  >
                    <option value="">-- Cargar de Trabajadores --</option>
                    {workers.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.firstName} {w.lastName} ({w.position})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Nombre completo *"
                    value={newAttName}
                    onChange={e => setNewAttName(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Cargo *"
                    value={newAttRole}
                    onChange={e => setNewAttRole(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Identificación / Cédula"
                    value={newAttDoc}
                    onChange={e => setNewAttDoc(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Organización"
                      value={newAttOrg}
                      onChange={e => setNewAttOrg(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddAttendee}
                      className="px-3 py-2 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shrink-0"
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    <th className="p-2.5 border border-slate-200">Nombre</th>
                    <th className="p-2.5 border border-slate-200">Cargo</th>
                    <th className="p-2.5 border border-slate-200">Identificación</th>
                    <th className="p-2.5 border border-slate-200">Organización</th>
                    <th className="p-2.5 border border-slate-200">Firma</th>
                    {!isLocked && <th className="p-2.5 border border-slate-200 text-center">Acción</th>}
                  </tr>
                </thead>
                <tbody>
                  {currentSession.acta.attendees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-slate-500 border border-slate-200">
                        No hay participantes agregados aún. Agregue asistentes para firmar en pantalla o descargar el acta.
                      </td>
                    </tr>
                  ) : (
                    currentSession.acta.attendees.map(att => (
                      <tr key={att.id} className="hover:bg-slate-50">
                        <td className="p-2.5 border border-slate-200 font-bold text-slate-900">{att.name}</td>
                        <td className="p-2.5 border border-slate-200">{att.role}</td>
                        <td className="p-2.5 border border-slate-200 font-mono">{att.docNumber}</td>
                        <td className="p-2.5 border border-slate-200">{att.organization}</td>
                        <td className="p-2.5 border border-slate-200">
                          {att.signatureDataUrl ? (
                            <div className="flex items-center gap-2">
                              <img src={att.signatureDataUrl} alt="Firma" className="h-8 border rounded bg-white" />
                              <span className="text-[10px] text-emerald-700 font-bold">Firmado</span>
                            </div>
                          ) : (
                            <span className="text-[11px] text-amber-700 font-semibold">Pendiente</span>
                          )}
                        </td>
                        {!isLocked && (
                          <td className="p-2.5 border border-slate-200 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSigningAttendee(att)}
                                className="px-2.5 py-1 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-[11px] font-bold flex items-center gap-1"
                              >
                                <PenTool className="w-3 h-3" />
                                Firmar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveAttendee(att.id)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                title="Eliminar participante"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* COMPROMISOS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-teal-700" />
              Compromisos Acordados ({currentSession.acta.commitments.length})
            </h4>

            {!isLocked && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder="Descripción del compromiso *"
                  value={newCompDesc}
                  onChange={e => setNewCompDesc(e.target.value)}
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  placeholder="Responsable *"
                  value={newCompResp}
                  onChange={e => setNewCompResp(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={newCompDate}
                    onChange={e => setNewCompDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCommitment}
                    className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold shrink-0"
                  >
                    + Agregar
                  </button>
                </div>
              </div>
            )}

            {currentSession.acta.commitments.length > 0 && (
              <div className="space-y-2">
                {currentSession.acta.commitments.map(c => (
                  <div key={c.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{c.description}</div>
                      <div className="text-[11px] text-slate-500">Responsable: {c.responsible} • Fecha límite: {c.dueDate}</div>
                    </div>
                    <select
                      disabled={isLocked}
                      value={c.status}
                      onChange={e =>
                        updateCurrentSession(prev => ({
                          ...prev,
                          acta: {
                            ...prev.acta,
                            commitments: prev.acta.commitments.map(item =>
                              item.id === c.id ? { ...item, status: e.target.value as ReviewCommitment['status'] } : item
                            )
                          }
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold"
                    >
                      <option value="PENDIENTE">PENDIENTE</option>
                      <option value="EN_PROCESO">EN PROCESO</option>
                      <option value="CUMPLIDO">CUMPLIDO</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PASO 4: CIERRE DOCUMENTAL E HISTORIAL */}
      {step === 'CLOSURE_HISTORY' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-teal-700" />
                  Cierre Documental de la Jornada ({currentSession.consecutive})
                </h3>
                <p className="text-xs text-slate-500">
                  Consolide evidencias, cierre formalmente la jornada y archive en el repositorio documental a 20 años.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={handleCloseSession}
                    className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Cerrar Jornada Documentalmente
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleArchiveToRepository}
                  disabled={currentSession.archivedToRepo}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Archive className="w-4 h-4" />
                  {currentSession.archivedToRepo ? 'Archivado en Repositorio' : 'Archivar en Repositorio 20 Años'}
                </button>
              </div>
            </div>

            {/* Evidencias adicionales */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Evidencias Adjuntas ({currentSession.evidences.length})
                </span>
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => evidenceInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Adjuntar Evidencia
                  </button>
                )}
                <input
                  ref={evidenceInputRef}
                  type="file"
                  onChange={handleEvidenceUpload}
                  className="hidden"
                />
              </div>
              {currentSession.evidences.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentSession.evidences.map(ev => (
                    <div key={ev.id} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                      <span className="truncate font-semibold text-slate-800">{ev.name}</span>
                      <a href={ev.url} download={ev.name} className="text-teal-700 font-bold shrink-0 ml-2">
                        Descargar
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* HISTORIAL DE REVISIONES ANTERIORES */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-700" />
              Historial de Jornadas y Descargas ({sessions.length})
            </h4>
            <div className="space-y-2.5">
              {sessions.map(s => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-slate-900">{s.consecutive}</span>
                      <span className="font-bold text-teal-800">{s.periodLabel}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-200">
                        {s.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {getSessionTypeLabel(s.sessionType)} • Fecha acta: {s.acta.date} • Asistentes: {s.acta.attendees.length}
                      {s.closedAt ? ` • Cerrada: ${s.closedAt.slice(0, 10)} (${s.closedBy || 'SST'})` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSessionId(s.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-bold"
                    >
                      Abrir
                    </button>
                    <button
                      type="button"
                      onClick={() => buildManagementReviewActaPdf(s, aggregatedData)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold flex items-center gap-1"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Acta PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE FIRMA DIGITAL / FÍSICA */}
      {signingAttendee && (
        <UniversalSignatureModal
          isOpen={Boolean(signingAttendee)}
          title={`Firma de Asistencia — ${currentSession.acta.consecutive}`}
          signerName={signingAttendee.name}
          signerRole={`${signingAttendee.role} (${signingAttendee.organization})`}
          docKey={`mrev_${currentSession.id}_${signingAttendee.id}`}
          onClose={() => setSigningAttendee(null)}
          onConfirmDigital={signatureDataUrl => {
            updateCurrentSession(prev => ({
              ...prev,
              acta: {
                ...prev.acta,
                attendees: prev.acta.attendees.map(a =>
                  a.id === signingAttendee.id
                    ? {
                        ...a,
                        signatureMethod: 'DIGITAL_PAD',
                        signatureDataUrl,
                        signedAt: new Date().toISOString()
                      }
                    : a
                )
              }
            }));
            setSigningAttendee(null);
            showNotification(`Firma digital registrada para ${signingAttendee.name}`, 'success');
          }}
          onDownloadForPhysical={() => buildManagementReviewActaPdf(currentSession, aggregatedData)}
          onConfirmPhysical={(file, fileDataUrl) => {
            updateCurrentSession(prev => ({
              ...prev,
              acta: {
                ...prev.acta,
                physicalSignedFileName: file.name,
                physicalSignedFileUrl: fileDataUrl,
                signedAt: new Date().toISOString()
              }
            }));
            setSigningAttendee(null);
            showNotification(`Acta firmada en físico adjuntada: ${file.name}`, 'success');
          }}
        />
      )}
    </div>
  );
};
