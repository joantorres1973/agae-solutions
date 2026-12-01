// src/components/sst/change-management/ChangeSingleDossierModal.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  ChangeManagementRecord,
  ChangeRiskLevel,
  CopasstConcept,
  TransitionActionItem
} from '@/types/change-management';
import {
  getChangeCategoryLabel,
  normalizeChangeStatus,
  getNormalizedStatusLabel,
  printChangeDossierPdf
} from './changeManagementPdfHelper';
import {
  X,
  ShieldAlert,
  CheckCircle2,
  Users,
  ClipboardCheck,
  Printer,
  PlusCircle,
  Lock,
  Unlock,
  Upload,
  Link2,
  BookOpen,
  Calendar,
  GraduationCap,
  FolderArchive,
  Ban,
  ArrowRight,
  Check
} from 'lucide-react';

interface ChangeSingleDossierModalProps {
  recordId: string;
  initialSection?: 'EVALUACION' | 'IMPLEMENTACION' | 'CIERRE';
  onClose: () => void;
}

const CATEGORY_SPECIFIC_PROMPT: Record<string, { label: string; hint: string }> = {
  PROCESOS: {
    label: 'Puntos críticos de proceso a verificar',
    hint: 'Ej: Secuencia de operaciones, cuellos de botella, estándares operativos afectados, interacción entre áreas.'
  },
  INSTALACIONES: {
    label: 'Condiciones locativas y estructurales',
    hint: 'Ej: Rutas de evacuación, ventilación, iluminación, redes eléctricas, señalización, resistencia estructural.'
  },
  EQUIPOS: {
    label: 'Especificaciones de seguridad del equipo',
    hint: 'Ej: Certificaciones, guardas de protección, manual en español, ergonomía, nivel de ruido o emisiones.'
  },
  MAQUINARIA: {
    label: 'Seguridad mecánica, eléctrica y bloqueo (LOTO)',
    hint: 'Ej: Paradas de emergencia, guardas fijas/móviles, energías peligrosas (LOTO), mantenimiento preventivo.'
  },
  METODOS_TRABAJO: {
    label: 'Análisis de tarea segura (ATS / Procedimiento)',
    hint: 'Ej: Cambios posturales, manipulación de cargas, trabajo en alturas/espacios confinados, herramientas requeridas.'
  },
  PERSONAL: {
    label: 'Competencias, perfil médico y carga laboral',
    hint: 'Ej: Inducción/reinducción, exámenes médicos ocupacionales de aptitud, certificaciones, riesgo psicosocial.'
  },
  SUSTANCIAS_QUIMICAS: {
    label: 'Requisitos SGA, FDS y compatibilidad química',
    hint: 'Ej: Ficha de Datos de Seguridad (FDS vigente), etiquetado SGA, ventilación, matriz de compatibilidad, kit antiderrames y EPP químico.'
  },
  TECNOLOGIA: {
    label: 'Seguridad de la información, continuidad documental SST, ergonomía y capacitación',
    hint: 'Ej: Riesgo de pérdida de información o trazabilidad (retención 20 años Dec. 1072 Art. 2.2.4.6.13), copias de seguridad (backups), capacitación y fatiga visual/cognitiva.'
  },
  NORMATIVIDAD: {
    label: 'Obligaciones legales y transición normativa',
    hint: 'Ej: Norma emisora, artículos aplicables, plazo de cumplimiento legal, documentos del SG-SST que deben actualizarse.'
  }
};

export const ChangeSingleDossierModal: React.FC<ChangeSingleDossierModalProps> = ({
  recordId,
  initialSection = 'EVALUACION',
  onClose
}) => {
  const {
    organization,
    changeManagementRecords,
    hazardsGlobalState,
    documentManagementState,
    annualWorkPlanDocument,
    trainingState,
    updateChangeRecord,
    addHazardAssessmentToChange,
    registerCopasstConceptToChange,
    addTransitionActionItem,
    toggleTransitionActionItem,
    completePostVerification,
    signChangeRequest,
    generateAcpmFromChange,
    registerChangeInRepository,
    showNotification
  } = useApp();

  const {
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRep,
    defaultCopasstRepNameOnly
  } = useMasterWorkerDefaults();

  const record = useMemo(
    () => changeManagementRecords.find((r) => r.id === recordId) || null,
    [changeManagementRecords, recordId]
  );

  const existingHazards = hazardsGlobalState?.hazards || [];
  const existingWorkPlanActivities = annualWorkPlanDocument?.activities || [];
  const existingTrainingActivities = trainingState?.planActivities || [];

  // Active internal section inside the single dossier
  const [activeSection, setActiveSection] = useState<'EVALUACION' | 'IMPLEMENTACION' | 'CIERRE'>(initialSection);

  // State for Section B: Evaluación SST
  const [hasSstImpact, setHasSstImpact] = useState<boolean>(
    record ? record.hasSstImpact !== false : true
  );
  const [noImpactJustification, setNoImpactJustification] = useState<string>(
    record?.noImpactJustification || ''
  );
  const [noImpactReviewer, setNoImpactReviewer] = useState<string>(
    record?.noImpactReviewedBy || defaultSstLeaderNameOnly
  );
  const [categorySpecificNotes, setCategorySpecificNotes] = useState<string>(
    record?.possibleSstImpacts || ''
  );

  // New / Modified Hazard inline form
  const defaultHazardCategory =
    record?.sourceType === 'TECNOLOGIA' || record?.sourceType === 'AVANCE_TECNOLOGICO'
      ? 'Tecnológico - Seguridad de la Información / Continuidad SG-SST'
      : record?.sourceType === 'NORMATIVIDAD' || record?.sourceType === 'NUEVA_LEGISLACION'
      ? 'Administrativo / Documental y Cumplimiento Legal SG-SST'
      : 'Seguridad - Mecánico';
  const [showAddHazardForm, setShowAddHazardForm] = useState(false);
  const [hazardCategory, setHazardCategory] = useState(defaultHazardCategory);
  const [specificHazard, setSpecificHazard] = useState('');
  const [potentialHarm, setPotentialHarm] = useState('');
  const [exposedWorkers, setExposedWorkers] = useState(4);
  const [hazardInherentRisk, setHazardInherentRisk] = useState<ChangeRiskLevel>('II_ACEPTABLE_CONTROL');
  const [ctrlEngineering, setCtrlEngineering] = useState('');
  const [ctrlAdmin, setCtrlAdmin] = useState('');
  const [ctrlEpp, setCtrlEpp] = useState('');
  const [hazardResidualRisk, setHazardResidualRisk] = useState<ChangeRiskLevel>('III_MEJORABLE');
  const [controlResponsible, setControlResponsible] = useState(defaultSstLeaderNameOnly);
  const [controlDeadline, setControlDeadline] = useState(
    record?.targetImplementationDate || new Date().toISOString().substring(0, 10)
  );

  // Optional COPASST / Vigía participation form
  const [showCopasstForm, setShowCopasstForm] = useState(false);
  const [copasstActa, setCopasstActa] = useState(
    record?.copasstConcept?.actaNumber || 'Acta COPASST / Vigía SST No. 05-2026'
  );
  const [copasstDate, setCopasstDate] = useState(
    record?.copasstConcept?.meetingDate || new Date().toISOString().substring(0, 10)
  );
  const [copasstVerdict] = useState<CopasstConcept['verdict']>(
    record?.copasstConcept?.verdict || 'FAVORABLE_CON_RECOMENDACIONES'
  );
  const [copasstRecommendations, setCopasstRecommendations] = useState(
    record?.copasstConcept?.recommendations || ''
  );

  // Section C: Pre-implementation & Authorization state
  const [authResponsible, setAuthResponsible] = useState(
    record?.authorization?.authorizedBy || defaultLegalRep
  );
  const [authRole] = useState(
    record?.authorization?.authorizedRole || 'Gerente General / Responsable SG-SST'
  );
  const [authNotes, setAuthNotes] = useState(
    record?.authorization?.notes || 'Se verifica la adopción de controles preventivos antes de ejecutar el cambio.'
  );

  // Reject / Cancel form
  const [showRejectCancelBox, setShowRejectCancelBox] = useState(false);
  const [rejectOrCancelMode, setRejectOrCancelMode] = useState<'RECHAZADO' | 'CANCELADO'>('RECHAZADO');
  const [rejectCancelReason, setRejectCancelReason] = useState(
    record?.rejectionJustification || ''
  );

  // Implementation Activity inline form
  const [showAddTaskForm, setShowAddTaskForm] = useState(false);
  const [taskDescription, setTaskDescription] = useState('');
  const [taskCategory] = useState<TransitionActionItem['category']>('CONTROL_INGENIERIA');
  const [taskResponsible, setTaskResponsible] = useState(defaultSstLeader);
  const [taskDeadline, setTaskDeadline] = useState(
    record?.targetImplementationDate || new Date().toISOString().substring(0, 10)
  );
  const [taskEvidenceRef, setTaskEvidenceRef] = useState('');

  // Implementation summary & communication
  const [implSummary, setImplSummary] = useState(record?.implementationNotes || '');
  const [commNotes, setCommNotes] = useState(record?.workerCommunicationDetails || '');

  // ACPM inline generator
  const [showAcpmBox, setShowAcpmBox] = useState(false);
  const [acpmDesc, setAcpmDesc] = useState('');
  const [acpmPriority] = useState<'ALTA' | 'CRITICA' | 'MEDIA'>('ALTA');
  const [acpmResp] = useState(defaultSstLeaderNameOnly);
  const [acpmDue, setAcpmDue] = useState(new Date().toISOString().substring(0, 10));

  // Post-implementation Verification & Closure
  const [verifDate, setVerifDate] = useState(
    record?.postVerification?.verificationDate || new Date().toISOString().substring(0, 10)
  );
  const [verifInspector, setVerifInspector] = useState(
    record?.postVerification?.inspector || defaultSstLeaderNameOnly
  );
  const [verifIncidents, setVerifIncidents] = useState(
    record?.postVerification?.incidentsReported ?? 0
  );
  const [verifDeviations, setVerifDeviations] = useState(
    record?.postVerification?.unplannedDeviations || 'Controles operativos y eficaces en campo sin desviaciones.'
  );
  const [verifScore, setVerifScore] = useState(
    record?.postVerification?.effectivenessScore ?? 95
  );
  const [verifNotes, setVerifNotes] = useState(
    record?.postVerification?.closingNotes || 'Se verifica eficacia de los controles adoptados y se autoriza el cierre definitivo del expediente.'
  );
  const [closingEvidenceRef, setClosingEvidenceRef] = useState(
    (record?.evidences || []).find((e) => e.stage === 'VERIFICACION')?.name || ''
  );

  if (!record) return null;

  const normStatus = normalizeChangeStatus(record.status);

  // Automatic evaluation readiness check
  const isEvaluationComplete = hasSstImpact
    ? record.hazardAssessments.length > 0 || (record.linkedHazardMatrixIds && record.linkedHazardMatrixIds.length > 0)
    : Boolean(noImpactJustification.trim() && record.noImpactReviewedBy);

  const hasControlsDefined =
    !hasSstImpact ||
    record.hazardAssessments.some(
      (h) => h.hierarchyControls.engineering || h.hierarchyControls.administrative || h.hierarchyControls.epp
    ) ||
    record.transitionPlan.length > 0;

  const allPreTasksDone =
    record.transitionPlan.length === 0 ||
    record.transitionPlan.every((t) => t.status === 'COMPLETADA');

  const preControlsVerified = Boolean(record.authorization?.preControlsVerified);

  const canAuthorizeAndImplement =
    isEvaluationComplete && hasControlsDefined && preControlsVerified;

  // 7-step flow bar calculation
  const flowSteps = [
    { key: 1, label: '1. Radicación', done: true },
    { key: 2, label: '2. Evaluación SST', done: isEvaluationComplete },
    { key: 3, label: '3. Definición de controles', done: isEvaluationComplete && hasControlsDefined },
    {
      key: 4,
      label: '4. Autorización',
      done: Boolean(record.authorization?.authorizedBy) || ['AUTORIZADO', 'EN_IMPLEMENTACION', 'CERRADO'].includes(normStatus)
    },
    { key: 5, label: '5. Implementación', done: ['EN_IMPLEMENTACION', 'CERRADO'].includes(normStatus) },
    { key: 6, label: '6. Verificación', done: Boolean(record.postVerification) },
    { key: 7, label: '7. Cierre', done: normStatus === 'CERRADO' }
  ];

  const categoryPrompt =
    CATEGORY_SPECIFIC_PROMPT[record.sourceType] || {
      label: 'Condiciones específicas según el tipo de cambio',
      hint: 'Detalle los aspectos técnicos u operativos propios de la categoría seleccionada.'
    };

  const evalEvidence = (record.evidences || []).find((e) => e.stage === 'EVALUACION');
  const closingEvidence = (record.evidences || []).find((e) => e.stage === 'VERIFICACION');

  // Handlers
  const handleSaveEvaluationState = () => {
    if (!hasSstImpact && !noImpactJustification.trim()) {
      showNotification('Debe documentar la justificación técnica cuando el cambio no tiene impacto en SST.', 'warning');
      return;
    }

    const nextStatus = !hasSstImpact
      ? 'AUTORIZADO'
      : hasControlsDefined
      ? 'PENDIENTE_CONTROLES'
      : 'EN_EVALUACION';

    updateChangeRecord(record.id, {
      hasSstImpact,
      possibleSstImpacts: categorySpecificNotes.trim(),
      noImpactJustification: !hasSstImpact ? noImpactJustification.trim() : undefined,
      noImpactReviewedBy: !hasSstImpact ? noImpactReviewer.trim() : undefined,
      noImpactReviewDate: !hasSstImpact ? new Date().toISOString().substring(0, 10) : undefined,
      authorization: !hasSstImpact
        ? {
            authorizedBy: noImpactReviewer.trim(),
            authorizedRole: 'Responsable SG-SST',
            authorizedDate: new Date().toISOString().substring(0, 10),
            preControlsVerified: true,
            notes: 'Cambio validado sin impacto en SST'
          }
        : record.authorization,
      status: normStatus === 'CERRADO' ? record.status : nextStatus
    });

    showNotification('Evaluación SST guardada y estado del expediente actualizado.', 'success');
  };

  const handleToggleExistingHazardLink = (hazardId: string) => {
    const current = record.linkedHazardMatrixIds || [];
    const exists = current.includes(hazardId);
    const updated = exists ? current.filter((id: string) => id !== hazardId) : [...current, hazardId];
    updateChangeRecord(record.id, {
      linkedHazardMatrixIds: updated,
      status: normStatus === 'RADICADO' ? 'EN_EVALUACION' : record.status
    });
  };

  const handleAddHazard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!specificHazard.trim()) {
      showNotification('Describa el peligro nuevo o modificado', 'warning');
      return;
    }
    if (!ctrlEngineering.trim() && !ctrlAdmin.trim() && !ctrlEpp.trim()) {
      showNotification('Defina al menos una medida de prevención y control', 'warning');
      return;
    }

    addHazardAssessmentToChange(record.id, {
      hazardCategory,
      specificHazard: specificHazard.trim(),
      potentialHarm: potentialHarm.trim() || 'Afectación a la seguridad o salud de los trabajadores',
      exposedWorkersCount: Number(exposedWorkers) || 1,
      inherentRisk: hazardInherentRisk,
      hierarchyControls: {
        engineering: ctrlEngineering.trim() || undefined,
        administrative: ctrlAdmin.trim() || undefined,
        epp: ctrlEpp.trim() || undefined
      },
      residualRisk: hazardResidualRisk,
      requiresIpecUpdate: true,
      requiresAnnualPlanUpdate: true,
      responsible: controlResponsible.trim(),
      dueDate: controlDeadline
    });

    updateChangeRecord(record.id, {
      status: 'PENDIENTE_CONTROLES'
    });

    setSpecificHazard('');
    setPotentialHarm('');
    setCtrlEngineering('');
    setCtrlAdmin('');
    setCtrlEpp('');
    setShowAddHazardForm(false);
  };

  const handleSaveCopasst = (e: React.FormEvent) => {
    e.preventDefault();
    registerCopasstConceptToChange(record.id, {
      actaNumber: copasstActa.trim(),
      meetingDate: copasstDate,
      verdict: copasstVerdict,
      recommendations: copasstRecommendations.trim() || 'Se registra participación informativa/consultiva del COPASST o Vigía SST.',
      presidentSigned: true,
      presidentName: defaultSstLeaderNameOnly,
      secretarySigned: true,
      secretaryName: defaultCopasstRepNameOnly,
      signatureDate: new Date().toISOString().substring(0, 16).replace('T', ' ')
    });
    setShowCopasstForm(false);
  };

  const handleAttachEvidence = (stage: 'EVALUACION' | 'IMPLEMENTACION' | 'VERIFICACION', fileName: string) => {
    const current = record.evidences || [];
    const filtered = current.filter((ev) => ev.stage !== stage);
    updateChangeRecord(record.id, {
      evidences: [
        ...filtered,
        {
          id: `EV-${Date.now()}`,
          name: fileName,
          stage,
          date: new Date().toISOString().substring(0, 10),
          fileRef: fileName
        }
      ]
    });
    showNotification(`Evidencia "${fileName}" registrada en el expediente.`, 'success');
  };

  const handleTogglePreControlVerification = (checked: boolean) => {
    if (checked && !isEvaluationComplete) {
      showNotification('Primero debe completar la Evaluación SST antes de verificar controles.', 'warning');
      return;
    }
    updateChangeRecord(record.id, {
      authorization: {
        authorizedBy: record.authorization?.authorizedBy || authResponsible.trim() || defaultLegalRep,
        authorizedRole: record.authorization?.authorizedRole || authRole,
        authorizedDate: record.authorization?.authorizedDate || new Date().toISOString().substring(0, 10),
        preControlsVerified: checked,
        notes: authNotes.trim()
      }
    });
  };

  const handleAuthorizeAndStartImplementation = () => {
    if (!isEvaluationComplete || !hasControlsDefined) {
      showNotification(
        'No se permite autorizar ni implementar un cambio sin la evaluación previa de SST y la definición de medidas de prevención y control.',
        'warning'
      );
      return;
    }
    if (!preControlsVerified) {
      showNotification(
        'Debe marcar la verificación de que los controles necesarios están adoptados antes de ejecutar el cambio.',
        'warning'
      );
      return;
    }

    updateChangeRecord(record.id, {
      authorization: {
        authorizedBy: authResponsible.trim() || defaultLegalRep,
        authorizedRole: authRole.trim() || 'Gerente General / Responsable SST',
        authorizedDate: new Date().toISOString().substring(0, 10),
        preControlsVerified: true,
        notes: authNotes.trim()
      },
      status: 'EN_IMPLEMENTACION'
    });
    signChangeRequest(record.id, 'SST_LEADER');
    showNotification('Cambio autorizado y en etapa de implementación.', 'success');
  };

  const handleRejectOrCancel = () => {
    if (!rejectCancelReason.trim()) {
      showNotification('Debe registrar la justificación del rechazo o cancelación.', 'warning');
      return;
    }
    updateChangeRecord(record.id, {
      status: rejectOrCancelMode,
      rejectionJustification: rejectCancelReason.trim()
    });
    setShowRejectCancelBox(false);
    showNotification(`Cambio marcado como ${rejectOrCancelMode.toLowerCase()} con justificación.`, 'info');
  };

  const handleAddImplementationTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskDescription.trim()) return;
    addTransitionActionItem(record.id, {
      description: taskDescription.trim(),
      category: taskCategory,
      responsible: taskResponsible.trim(),
      deadline: taskDeadline,
      evidenceRef: taskEvidenceRef.trim() || undefined
    });
    setTaskDescription('');
    setTaskEvidenceRef('');
    setShowAddTaskForm(false);
  };

  const handleToggleLinkedArray = (
    field: 'linkedDocumentIds' | 'linkedWorkPlanIds' | 'linkedTrainingIds',
    itemId: string
  ) => {
    const current = record[field] || [];
    const exists = current.includes(itemId);
    const updated = exists ? current.filter((id: string) => id !== itemId) : [...current, itemId];
    updateChangeRecord(record.id, { [field]: updated });
  };

  const handleSaveImplementationDetails = () => {
    updateChangeRecord(record.id, {
      implementationNotes: implSummary.trim(),
      workerCommunicationDone: Boolean(commNotes.trim()),
      workerCommunicationDetails: commNotes.trim()
    });
    showNotification('Actividades de implementación y comunicación guardadas.', 'success');
  };

  const handleCompleteAndCloseChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEvaluationComplete) {
      showNotification(
        'No es posible cerrar el cambio sin haber registrado la evaluación SST y medidas de control.',
        'warning'
      );
      return;
    }
    const finalEvidenceName = closingEvidenceRef.trim() || closingEvidence?.name || '';
    if (!finalEvidenceName) {
      showNotification(
        'Por favor adjunte o indique la evidencia de verificación para cerrar el cambio.',
        'warning'
      );
      return;
    }

    const currentEvidences = (record.evidences || []).filter((ev) => ev.stage !== 'VERIFICACION');
    const updatedEvidences = [
      ...currentEvidences,
      {
        id: `EV-CLOSE-${Date.now()}`,
        name: finalEvidenceName,
        stage: 'VERIFICACION' as const,
        date: verifDate,
        fileRef: finalEvidenceName
      }
    ];

    completePostVerification(record.id, {
      verificationDate: verifDate,
      inspector: verifInspector.trim() || defaultSstLeaderNameOnly,
      inspectorRole: 'Responsable SG-SST',
      incidentsReported: Number(verifIncidents) || 0,
      unplannedDeviations: verifDeviations.trim(),
      effectivenessScore: Number(verifScore) || 95,
      isSuccessful: true,
      ipecUpdated: Boolean(record.linkedHazardMatrixIds && record.linkedHazardMatrixIds.length > 0),
      ipecUpdatedDate: verifDate,
      annualPlanUpdated: Boolean(record.linkedWorkPlanIds && record.linkedWorkPlanIds.length > 0),
      annualPlanUpdatedDate: verifDate,
      closedBy: authResponsible.trim() || defaultLegalRep,
      closingDate: new Date().toISOString().substring(0, 10),
      closingNotes: verifNotes.trim()
    });

    updateChangeRecord(record.id, {
      evidences: updatedEvidences,
      authorization: record.authorization || {
        authorizedBy: authResponsible.trim() || defaultLegalRep,
        authorizedRole: authRole,
        authorizedDate: record.requestDate,
        preControlsVerified: true,
        notes: authNotes.trim()
      },
      status: 'CERRADO'
    });
  };

  const getStatusPillClass = () => {
    switch (normStatus) {
      case 'RADICADO':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      case 'EN_EVALUACION':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'PENDIENTE_CONTROLES':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'AUTORIZADO':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'EN_IMPLEMENTACION':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'CERRADO':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'RECHAZADO':
      case 'CANCELADO':
        return 'bg-rose-100 text-rose-800 border-rose-300';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        {/* TOP HEADER: EXPEDIENTE DIGITAL ÚNICO */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black text-purple-800 bg-purple-100 border border-purple-200 px-2.5 py-0.5 rounded-md">
                {record.code}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusPillClass()}`}>
                {getNormalizedStatusLabel(record.status)}
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white text-slate-700 border border-slate-200">
                Tipo: {record.category === 'INTERNO' ? 'Interno' : 'Externo'} • {getChangeCategoryLabel(record.sourceType)}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              {record.title}
            </h2>
            <p className="text-xs text-slate-600">
              Área: <strong>{record.areaAffected}</strong> • Responsable: <strong>{record.requesterName}</strong> • Fecha prevista: <strong>{record.targetImplementationDate}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() =>
                printChangeDossierPdf(record, {
                  name: organization?.name || 'ORGANIZACIÓN SG-SST',
                  nit: organization?.nit || '900.000.000-1'
                })
              }
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Informe PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              title="Cerrar expediente"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* FLUJO AUTOMÁTICO 7 ETAPAS */}
        <div className="px-4 py-2.5 bg-white border-b border-slate-200 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[680px] gap-1">
            {flowSteps.map((step, idx) => (
              <React.Fragment key={step.key}>
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                    step.done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                  )}
                  <span>{step.label}</span>
                </div>
                {idx < flowSteps.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* RESUMEN DE RADICACIÓN COMPACTO */}
        <div className="px-5 py-3 bg-slate-50/60 border-b border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="font-bold text-slate-700">Descripción del cambio: </span>
            <span className="text-slate-600">{record.description}</span>
          </div>
          <div>
            <span className="font-bold text-slate-700">Justificación: </span>
            <span className="text-slate-600">{record.justification}</span>
          </div>
        </div>

        {/* SELECTOR DE ETAPA DENTRO DEL EXPEDIENTE ÚNICO */}
        <div className="px-5 pt-3 bg-white border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveSection('EVALUACION')}
              className={`px-3.5 py-2 rounded-t-xl font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'EVALUACION'
                  ? 'border-purple-600 text-purple-700 bg-purple-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>Evaluación SST y Controles</span>
            </button>
            <button
              onClick={() => setActiveSection('IMPLEMENTACION')}
              className={`px-3.5 py-2 rounded-t-xl font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'IMPLEMENTACION'
                  ? 'border-purple-600 text-purple-700 bg-purple-50/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Autorización e Implementación</span>
            </button>
            <button
              onClick={() => setActiveSection('CIERRE')}
              className={`px-3.5 py-2 rounded-t-xl font-bold text-xs flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'CIERRE'
                  ? 'border-teal-600 text-teal-800 bg-teal-50/80'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
              <span>Verificación y Cierre con Evidencia</span>
            </button>
          </div>

          {(normStatus === 'RECHAZADO' || normStatus === 'CANCELADO') && (
            <div className="px-3 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
              {normStatus}: {record.rejectionJustification}
            </div>
          )}
        </div>

        {/* BODY CONTENT */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 text-xs">
          {activeSection === 'EVALUACION' ? (
            <>
              {/* 1. IMPACTO EN SST */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs">
                      1. Determinación de Impacto en Seguridad y Salud en el Trabajo
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Si el cambio no genera nuevos peligros ni modifica los riesgos existentes, documente la justificación sin requerir evaluación extensa.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHasSstImpact(true)}
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs border cursor-pointer ${
                        hasSstImpact
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      Sí tiene impacto SST
                    </button>
                    <button
                      type="button"
                      onClick={() => setHasSstImpact(false)}
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs border cursor-pointer ${
                        !hasSstImpact
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      Sin impacto en SST
                    </button>
                  </div>
                </div>

                {!hasSstImpact ? (
                  <div className="p-3.5 rounded-xl bg-white border border-emerald-200 space-y-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Justificación de no impacto en SST *
                      </label>
                      <textarea
                        rows={2}
                        value={noImpactJustification}
                        onChange={(e) => setNoImpactJustification(e.target.value)}
                        placeholder="Explique por qué este cambio administrativo, documental o menor no introduce ni modifica peligros ocupacionales..."
                        className="w-full rounded-lg border border-slate-300 p-2"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          Revisado y validado por (Responsable SST)
                        </label>
                        <MasterWorkerDropdown
                          value={noImpactReviewer}
                          onChange={setNoImpactReviewer}
                          valueFormat="NAME_ONLY"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveEvaluationState}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                      >
                        Validar cambio sin impacto SST
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                    <div className="md:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        {categoryPrompt.label} ({getChangeCategoryLabel(record.sourceType)})
                      </label>
                      <input
                        type="text"
                        value={categorySpecificNotes}
                        onChange={(e) => setCategorySpecificNotes(e.target.value)}
                        placeholder={categoryPrompt.hint}
                        className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveEvaluationState}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                    >
                      Guardar análisis preliminar
                    </button>
                  </div>
                )}
              </div>

              {/* 2. CONSULTAR Y RELACIONAR MATRIZ DE PELIGROS EXISTENTE + IDENTIFICAR PELIGROS Y CONTROLES */}
              {hasSstImpact && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                          <Link2 className="w-4 h-4 text-purple-600" />
                          <span>2. Consultar y Relacionar Matriz de Peligros Existente (IPEVR)</span>
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Seleccione los peligros existentes de la Matriz IPEVR que se ven modificados o impactados por este cambio.
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                        {(record.linkedHazardMatrixIds || []).length} vinculados
                      </span>
                    </div>

                    {existingHazards.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        No hay peligros registrados aún en la Matriz IPEVR general.
                      </p>
                    ) : (
                      <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                        {existingHazards.map((hz) => {
                          const isLinked = (record.linkedHazardMatrixIds || []).includes(hz.id);
                          return (
                            <label
                              key={hz.id}
                              className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${
                                isLinked ? 'bg-purple-50/70' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isLinked}
                                  onChange={() => handleToggleExistingHazardLink(hz.id)}
                                  className="rounded text-purple-600"
                                />
                                <div>
                                  <span className="font-bold text-slate-800">{hz.process}</span>
                                  <span className="text-slate-500"> • {hz.classification}: {hz.hazardDescription}</span>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                Nivel {hz.riskInterpretation}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Identificación de peligros nuevos o modificados y definición de controles */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4 text-purple-600" />
                          <span>3. Peligros Nuevos / Modificados y Medidas de Prevención y Control ({record.hazardAssessments.length})</span>
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Evalúe el riesgo asociado, defina las medidas de control y asigne responsable y fecha.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAddHazardForm(!showAddHazardForm)}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>{showAddHazardForm ? 'Cancelar' : 'Identificar peligro y control'}</span>
                      </button>
                    </div>

                    {showAddHazardForm && (
                      <form
                        onSubmit={handleAddHazard}
                        className="p-4 rounded-xl bg-purple-50/50 border border-purple-200 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Clasificación del peligro / riesgo *</label>
                            <select
                              value={hazardCategory}
                              onChange={(e) => setHazardCategory(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            >
                              <optgroup label="Riesgos del Sistema SG-SST, Tecnológicos y Documentales">
                                <option value="Tecnológico - Seguridad de la Información / Continuidad SG-SST">
                                  Tecnológico - Seguridad de la Información / Continuidad SG-SST
                                </option>
                                <option value="Administrativo / Documental y Cumplimiento Legal SG-SST">
                                  Administrativo / Documental y Cumplimiento Legal SG-SST
                                </option>
                                <option value="Seguridad - Tecnológico (Fallas de sistemas, incendio, fuga)">
                                  Seguridad - Tecnológico (Fallas de sistemas, incendio, fuga)
                                </option>
                              </optgroup>
                              <optgroup label="Peligros Ocupacionales (GTC 45)">
                                <option value="Psicosocial (Gestión del cambio / Carga mental)">
                                  Psicosocial (Gestión del cambio / Carga mental)
                                </option>
                                <option value="Biomecánico">Biomecánico</option>
                                <option value="Seguridad - Mecánico">Seguridad - Mecánico</option>
                                <option value="Seguridad - Eléctrico">Seguridad - Eléctrico</option>
                                <option value="Seguridad - Locativo">Seguridad - Locativo</option>
                                <option value="Seguridad - Trabajo en Alturas">Seguridad - Trabajo en Alturas</option>
                                <option value="Seguridad - Público / Tránsito">Seguridad - Público / Tránsito</option>
                                <option value="Higiénico - Físico">Higiénico - Físico</option>
                                <option value="Higiénico - Químico">Higiénico - Químico</option>
                                <option value="Higiénico - Biológico">Higiénico - Biológico</option>
                                <option value="Fenómenos Naturales">Fenómenos Naturales</option>
                              </optgroup>
                            </select>
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Peligro nuevo o modificado *</label>
                            <input
                              type="text"
                              required
                              value={specificHazard}
                              onChange={(e) => setSpecificHazard(e.target.value)}
                              placeholder={
                                hazardCategory.includes('Información') || hazardCategory.includes('Documental')
                                  ? 'Ej: Pérdida de información, falla en migración o indisponibilidad documental'
                                  : 'Describa el peligro identificado...'
                              }
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Riesgo / Efecto posible *</label>
                            <input
                              type="text"
                              required
                              value={potentialHarm}
                              onChange={(e) => setPotentialHarm(e.target.value)}
                              placeholder={
                                hazardCategory.includes('Información') || hazardCategory.includes('Documental')
                                  ? 'Ej: Pérdida de evidencias del SG-SST (retención 20 años Art. 2.2.4.6.13) o incumplimiento legal'
                                  : 'Consecuencia potencial...'
                              }
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Nivel de Riesgo Inicial</label>
                            <select
                              value={hazardInherentRisk}
                              onChange={(e) => setHazardInherentRisk(e.target.value as ChangeRiskLevel)}
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            >
                              <option value="I_NO_ACEPTABLE">Nivel I - Crítico / No Aceptable</option>
                              <option value="II_ACEPTABLE_CONTROL">Nivel II - Importante / Con Control</option>
                              <option value="III_MEJORABLE">Nivel III - Moderado / Mejorable</option>
                              <option value="IV_ACEPTABLE">Nivel IV - Bajo / Aceptable</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Nivel de Riesgo Residual Esperado</label>
                            <select
                              value={hazardResidualRisk}
                              onChange={(e) => setHazardResidualRisk(e.target.value as ChangeRiskLevel)}
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            >
                              <option value="III_MEJORABLE">Nivel III - Moderado / Mejorable</option>
                              <option value="IV_ACEPTABLE">Nivel IV - Bajo / Aceptable</option>
                              <option value="II_ACEPTABLE_CONTROL">Nivel II - Con Control Estricto</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Trabajadores expuestos / Usuarios</label>
                            <input
                              type="number"
                              min={1}
                              value={exposedWorkers}
                              onChange={(e) => setExposedWorkers(Number(e.target.value))}
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Control de Ingeniería / Técnico</label>
                            <input
                              type="text"
                              value={ctrlEngineering}
                              onChange={(e) => setCtrlEngineering(e.target.value)}
                              placeholder={
                                hazardCategory.includes('Información') || hazardCategory.includes('Documental')
                                  ? 'Ej: Backups automáticos en nube, cifrado SSL, control de versiones...'
                                  : 'Guardas, ventilación, aislamiento...'
                              }
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Control Administrativo / Procedimiento</label>
                            <input
                              type="text"
                              value={ctrlAdmin}
                              onChange={(e) => setCtrlAdmin(e.target.value)}
                              placeholder={
                                hazardCategory.includes('Información') || hazardCategory.includes('Documental')
                                  ? 'Ej: Protocolo de respaldo, validación de migración, permisos por rol...'
                                  : 'Señalización, estándar, capacitación...'
                              }
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Elementos de Protección Personal (EPP)</label>
                            <input
                              type="text"
                              value={ctrlEpp}
                              onChange={(e) => setCtrlEpp(e.target.value)}
                              placeholder="EPP requerido..."
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Responsable del control *</label>
                            <MasterWorkerDropdown
                              value={controlResponsible}
                              onChange={setControlResponsible}
                              valueFormat="NAME_ONLY"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Fecha límite del control *</label>
                            <input
                              type="date"
                              value={controlDeadline}
                              onChange={(e) => setControlDeadline(e.target.value)}
                              className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                            />
                          </div>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs cursor-pointer"
                          >
                            Guardar peligro y controles
                          </button>
                        </div>
                      </form>
                    )}

                    {record.hazardAssessments.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        Aún no se han registrado peligros específicos en este cambio.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {record.hazardAssessments.map((hz) => (
                          <div
                            key={hz.id}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="space-y-0.5">
                              <div className="font-bold text-slate-900">
                                {hz.hazardCategory}: {hz.specificHazard}{' '}
                                <span className="text-slate-500 font-normal">({hz.potentialHarm})</span>
                              </div>
                              <div className="text-[11px] text-slate-600">
                                <strong>Controles:</strong>{' '}
                                {[
                                  hz.hierarchyControls.engineering && `Ing: ${hz.hierarchyControls.engineering}`,
                                  hz.hierarchyControls.administrative && `Adm: ${hz.hierarchyControls.administrative}`,
                                  hz.hierarchyControls.epp && `EPP: ${hz.hierarchyControls.epp}`
                                ]
                                  .filter(Boolean)
                                  .join(' | ')}
                              </div>
                              {(hz.responsible || hz.dueDate) && (
                                <div className="text-[11px] text-purple-700 font-semibold">
                                  Responsable: {hz.responsible || record.requesterName} • Fecha límite: {hz.dueDate || record.targetImplementationDate}
                                </div>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                              {hz.inherentRisk} → {hz.residualRisk}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. PARTICIPACIÓN DEL COPASST O VIGÍA & EVIDENCIAS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-indigo-600" />
                        <span>Participación del COPASST o Vigía SST (Cuando corresponda)</span>
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Registro consultivo/informativo (no bloquea cambios operativos ordinarios).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCopasstForm(!showCopasstForm)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      {record.copasstConcept ? 'Editar' : '+ Registrar'}
                    </button>
                  </div>

                  {showCopasstForm && (
                    <form onSubmit={handleSaveCopasst} className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={copasstActa}
                          onChange={(e) => setCopasstActa(e.target.value)}
                          placeholder="No. Acta o reunión"
                          className="rounded-lg border border-slate-300 p-1.5"
                        />
                        <input
                          type="date"
                          value={copasstDate}
                          onChange={(e) => setCopasstDate(e.target.value)}
                          className="rounded-lg border border-slate-300 p-1.5"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={copasstRecommendations}
                        onChange={(e) => setCopasstRecommendations(e.target.value)}
                        placeholder="Observaciones o recomendaciones del COPASST / Vigía..."
                        className="w-full rounded-lg border border-slate-300 p-1.5"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-xs cursor-pointer"
                      >
                        Guardar participación COPASST
                      </button>
                    </form>
                  )}

                  {record.copasstConcept ? (
                    <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200 text-[11px]">
                      <div className="font-bold text-indigo-900">
                        {record.copasstConcept.actaNumber} ({record.copasstConcept.meetingDate})
                      </div>
                      <p className="text-slate-700 mt-0.5">{record.copasstConcept.recommendations}</p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">
                      Sin registro de participación del COPASST / Vigía (opcional según impacto del cambio).
                    </p>
                  )}
                </div>

                {/* Evidencia de evaluación */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                  <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-purple-600" />
                    <span>Evidencia de Evaluación SST</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Adjunte soporte técnico, planos, ficha de seguridad (FDS) o soporte de análisis de riesgos.
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Seleccionar archivo</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleAttachEvidence('EVALUACION', file.name);
                          }
                        }}
                      />
                    </label>
                    {evalEvidence && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
                        ✓ {evalEvidence.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : activeSection === 'IMPLEMENTACION' ? (
            <>
              {/* SECCIÓN C: AUTORIZACIÓN E IMPLEMENTACIÓN */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      {canAuthorizeAndImplement ? (
                        <Unlock className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Lock className="w-4 h-4 text-amber-600" />
                      )}
                      <span>1. Verificación Previa de Controles y Autorización de Implementación</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Regla normativa: No se permite implementar un cambio sin la evaluación previa y la adopción de las medidas de prevención y control necesarias.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRejectCancelBox(!showRejectCancelBox)}
                    className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 font-bold text-[11px] flex items-center gap-1 cursor-pointer self-start"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Rechazar o Cancelar</span>
                  </button>
                </div>

                {showRejectCancelBox && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
                    <div className="flex items-center gap-3">
                      <label className="font-bold text-rose-900">Estado:</label>
                      <select
                        value={rejectOrCancelMode}
                        onChange={(e) => setRejectOrCancelMode(e.target.value as 'RECHAZADO' | 'CANCELADO')}
                        className="rounded border border-rose-300 bg-white px-2 py-1 font-bold text-rose-900"
                      >
                        <option value="RECHAZADO">Rechazado</option>
                        <option value="CANCELADO">Cancelado</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={rejectCancelReason}
                      onChange={(e) => setRejectCancelReason(e.target.value)}
                      placeholder="Justificación obligatoria del rechazo o cancelación del cambio..."
                      className="w-full rounded-lg border border-rose-300 p-2 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleRejectOrCancel}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                    >
                      Confirmar {rejectOrCancelMode.toLowerCase()}
                    </button>
                  </div>
                )}

                <label className="flex items-center gap-2.5 p-3 rounded-lg bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preControlsVerified}
                    onChange={(e) => handleTogglePreControlVerification(e.target.checked)}
                    className="rounded text-emerald-600 w-4 h-4"
                  />
                  <span className="font-bold text-slate-800">
                    Verifico que los controles preventivos definidos en la Evaluación SST están adoptados antes de ejecutar el cambio.
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Autorizado por *</label>
                    <MasterWorkerDropdown
                      value={authResponsible}
                      onChange={setAuthResponsible}
                      valueFormat="NAME_ONLY"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Observación de autorización</label>
                    <input
                      type="text"
                      value={authNotes}
                      onChange={(e) => setAuthNotes(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAuthorizeAndStartImplementation}
                    className={`px-4 py-2 rounded-lg font-bold text-xs cursor-pointer ${
                      canAuthorizeAndImplement
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    Autorizar e Iniciar Implementación
                  </button>
                </div>
              </div>

              {/* 2. ACTIVIDADES DE IMPLEMENTACIÓN Y COMUNICACIÓN / CAPACITACIÓN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4 text-purple-600" />
                      <span>2. Actividades de Implementación ({record.transitionPlan.length})</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddTaskForm(!showAddTaskForm)}
                      className="text-xs font-bold text-purple-600 hover:text-purple-800 cursor-pointer"
                    >
                      {showAddTaskForm ? 'Cancelar' : '+ Agregar actividad'}
                    </button>
                  </div>

                  {showAddTaskForm && (
                    <form onSubmit={handleAddImplementationTask} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                      <input
                        type="text"
                        required
                        value={taskDescription}
                        onChange={(e) => setTaskDescription(e.target.value)}
                        placeholder="Descripción de la actividad o control a ejecutar..."
                        className="w-full rounded border border-slate-300 p-1.5 bg-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <MasterWorkerDropdown value={taskResponsible} onChange={setTaskResponsible} />
                        <input
                          type="date"
                          value={taskDeadline}
                          onChange={(e) => setTaskDeadline(e.target.value)}
                          className="rounded border border-slate-300 p-1.5 bg-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded bg-purple-600 text-white font-bold text-xs cursor-pointer"
                      >
                        Agregar
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                    {record.transitionPlan.map((t) => (
                      <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={t.status === 'COMPLETADA'}
                            onChange={() =>
                              toggleTransitionActionItem(
                                record.id,
                                t.id,
                                t.status === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA'
                              )
                            }
                            className="rounded text-purple-600"
                          />
                          <span className={t.status === 'COMPLETADA' ? 'line-through text-slate-400' : 'text-slate-800'}>
                            {t.description}
                          </span>
                        </label>
                        <span className="text-[10px] text-slate-500 shrink-0">{t.deadline}</span>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Resumen de ejecución del cambio</label>
                    <textarea
                      rows={2}
                      value={implSummary}
                      onChange={(e) => setImplSummary(e.target.value)}
                      placeholder="Documente las actividades ejecutadas durante la puesta en marcha..."
                      className="w-full rounded-lg border border-slate-300 p-2"
                    />
                  </div>
                </div>

                {/* Comunicación y Capacitación a trabajadores */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                  <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-purple-600" />
                    <span>3. Comunicación y Capacitación a Trabajadores</span>
                  </h3>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Registro de divulgación / comunicación del cambio (Art. 2.2.4.6.26 Parágrafo)
                    </label>
                    <textarea
                      rows={2}
                      value={commNotes}
                      onChange={(e) => setCommNotes(e.target.value)}
                      placeholder="Indique cómo y cuándo se informó y capacitó a los trabajadores y al COPASST..."
                      className="w-full rounded-lg border border-slate-300 p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Relacionar formaciones del Programa de Capacitación ({existingTrainingActivities.length})
                    </label>
                    <div className="max-h-28 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                      {existingTrainingActivities.slice(0, 12).map((act) => {
                        const checked = (record.linkedTrainingIds || []).includes(act.id);
                        return (
                          <label key={act.id} className="flex items-center justify-between px-2.5 py-1.5 cursor-pointer hover:bg-slate-50">
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleLinkedArray('linkedTrainingIds', act.id)}
                                className="rounded text-purple-600"
                              />
                              <span className="text-slate-700">{act.topic}</span>
                            </span>
                            <span className="text-[10px] text-slate-400">{act.scheduledDate}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveImplementationDetails}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                  >
                    Guardar avances de implementación y comunicación
                  </button>
                </div>
              </div>

              {/* 4. INTEGRACIONES CON MÓDULOS EXISTENTES */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                    <Link2 className="w-4 h-4 text-purple-600" />
                    <span>4. Integraciones: Gestión Documental, Matriz de Riesgos, Plan Anual y ACPM</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAcpmBox(!showAcpmBox)}
                    className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs cursor-pointer"
                  >
                    {record.linkedAcpmId ? `ACPM Vinculada (${record.linkedAcpmId})` : '+ Generar Acción ACPM por incumplimiento'}
                  </button>
                </div>

                {showAcpmBox && (
                  <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-rose-900 mb-1">Hallazgo o incumplimiento detectado *</label>
                      <input
                        type="text"
                        value={acpmDesc}
                        onChange={(e) => setAcpmDesc(e.target.value)}
                        placeholder="Describa la desviación para abrir acción en Matriz de ACPM..."
                        className="w-full rounded border border-rose-300 p-1.5 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-rose-900 mb-1">Fecha límite</label>
                      <input
                        type="date"
                        value={acpmDue}
                        onChange={(e) => setAcpmDue(e.target.value)}
                        className="w-full rounded border border-rose-300 p-1.5 bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!acpmDesc.trim()) return;
                        generateAcpmFromChange(record.id, acpmDesc.trim(), acpmPriority, acpmResp, acpmDue);
                        setShowAcpmBox(false);
                        setAcpmDesc('');
                      }}
                      className="px-3 py-1.5 rounded bg-rose-600 text-white font-bold text-xs cursor-pointer"
                    >
                      Crear ACPM
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Gestión Documental */}
                  <div className="border border-slate-200 rounded-lg p-2.5 space-y-1.5">
                    <div className="font-bold text-slate-800 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                        <span>Procedimientos / Documentos a actualizar</span>
                      </span>
                      <span className="text-[10px] text-purple-700">{(record.linkedDocumentIds || []).length} seleccionados</span>
                    </div>
                    <div className="max-h-28 overflow-y-auto divide-y divide-slate-100">
                      {(documentManagementState?.documents || []).slice(0, 15).map((doc) => {
                        const checked = (record.linkedDocumentIds || []).includes(doc.id);
                        return (
                          <label key={doc.id} className="flex items-center justify-between py-1 px-1 cursor-pointer hover:bg-slate-50">
                            <span className="flex items-center gap-1.5 truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleLinkedArray('linkedDocumentIds', doc.id)}
                                className="rounded text-purple-600"
                              />
                              <span className="truncate">{doc.code} - {doc.title}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Plan Anual de Trabajo */}
                  <div className="border border-slate-200 rounded-lg p-2.5 space-y-1.5">
                    <div className="font-bold text-slate-800 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-purple-600" />
                        <span>Actividades del Plan Anual de Trabajo relacionadas</span>
                      </span>
                      <span className="text-[10px] text-purple-700">{(record.linkedWorkPlanIds || []).length} seleccionadas</span>
                    </div>
                    <div className="max-h-28 overflow-y-auto divide-y divide-slate-100">
                      {existingWorkPlanActivities.slice(0, 15).map((wp) => {
                        const checked = (record.linkedWorkPlanIds || []).includes(wp.id);
                        return (
                          <label key={wp.id} className="flex items-center justify-between py-1 px-1 cursor-pointer hover:bg-slate-50">
                            <span className="flex items-center gap-1.5 truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleLinkedArray('linkedWorkPlanIds', wp.id)}
                                className="rounded text-purple-600"
                              />
                              <span className="truncate">{wp.title}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setActiveSection('CIERRE')}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Ir a Verificación y Cierre con Evidencia →</span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* SECCIÓN D: VERIFICACIÓN POSTERIOR, EVIDENCIA Y CIERRE DEL CAMBIO */}
              <form
                onSubmit={handleCompleteAndCloseChange}
                className="p-5 rounded-xl border border-teal-200 bg-teal-50/50 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-teal-950 text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-600" />
                      <span>Verificación Posterior y Cierre del Cambio con Evidencia</span>
                    </h3>
                    <p className="text-[11px] text-teal-800">
                      Verifique la eficacia de los controles implementados en la matriz, registre la evidencia final y cierre el expediente del cambio.
                    </p>
                  </div>
                  {record.postVerification && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      ✓ Verificado ({record.postVerification.verificationDate})
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Fecha verificación *</label>
                    <input
                      type="date"
                      value={verifDate}
                      onChange={(e) => setVerifDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Verificado por *</label>
                    <MasterWorkerDropdown
                      value={verifInspector}
                      onChange={setVerifInspector}
                      valueFormat="NAME_ONLY"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Eficacia de controles (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={verifScore}
                      onChange={(e) => setVerifScore(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Incidentes post-cambio</label>
                    <input
                      type="number"
                      min={0}
                      value={verifIncidents}
                      onChange={(e) => setVerifIncidents(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Resultados de la verificación en campo</label>
                    <textarea
                      rows={2}
                      value={verifDeviations}
                      onChange={(e) => setVerifDeviations(e.target.value)}
                      placeholder="Describa el resultado de la inspección o revisión de los controles adoptados..."
                      className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Conclusión de cierre</label>
                    <textarea
                      rows={2}
                      value={verifNotes}
                      onChange={(e) => setVerifNotes(e.target.value)}
                      placeholder="Concepto técnico final para el cierre del cambio..."
                      className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-teal-200 space-y-2.5">
                  <label className="block font-bold text-slate-800">
                    Evidencia de verificación y cierre *
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={closingEvidenceRef}
                      onChange={(e) => setClosingEvidenceRef(e.target.value)}
                      placeholder="Nombre o referencia del soporte (ej. Acta de verificación en campo, registro fotográfico, lista de chequeo)..."
                      className="flex-1 rounded-lg border border-slate-300 p-2 bg-white"
                    />
                    <label className="px-3.5 py-2 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Adjuntar archivo</span>
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setClosingEvidenceRef(file.name);
                            handleAttachEvidence('VERIFICACION', file.name);
                          }
                        }}
                      />
                    </label>
                  </div>
                  {closingEvidence && (
                    <div className="text-[11px] font-bold text-emerald-700">
                      ✓ Evidencia registrada: {closingEvidence.name} ({closingEvidence.date})
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-teal-200">
                  <button
                    type="button"
                    onClick={() => registerChangeInRepository(record.id)}
                    className="px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderArchive className="w-3.5 h-3.5 text-purple-600" />
                    <span>Archivar en Repositorio (2.5.1)</span>
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirmar Verificación y Cerrar Cambio</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
