// src/components/sst/change-management/ChangeManagementModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown } from '@/components/workers/MasterWorkerDropdown';
import {
  ChangeManagementRecord,
  ChangeCategory,
  ChangeSourceType,
  ChangeRiskLevel
} from '@/types/change-management';
import {
  getChangeCategoryLabel,
  normalizeChangeStatus,
  getNormalizedStatusLabel,
  printChangeDossierPdf,
  printChangeProcedurePdf
} from './changeManagementPdfHelper';
import { ChangeSingleDossierModal } from './ChangeSingleDossierModal';
import {
  GitCompare,
  PlusCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FolderArchive,
  Search,
  BookOpen,
  X,
  Printer,
  FileText,
  ArrowLeft,
  ShieldAlert,
  PlayCircle
} from 'lucide-react';

export const ChangeManagementModule: React.FC = () => {
  const {
    organization,
    changeManagementRecords,
    changeProcedure,
    addChangeRequest,
    updateChangeProcedureSection,
    resetChangeProcedureSectionToDefault,
    approveChangeProcedure,
    registerChangeInRepository,
    showNotification
  } = useApp();

  // View mode: Bandeja principal vs Procedimiento documentado
  const [showProcedureView, setShowProcedureView] = useState(false);

  React.useEffect(() => {
    const applyDeepLink = (payload?: any) => {
      try {
        const data =
          payload ||
          (() => {
            const raw = sessionStorage.getItem('agae_doc_deeplink');
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed?.ts && Date.now() - parsed.ts < 10000) return parsed;
            return null;
          })();
        if (!data) return;
        if (data.code === 'PR-SGSST-CAM-005' || (data.sstSub === 'CHANGE_MANAGEMENT' && data.subView === 'PROCEDURE')) {
          setShowProcedureView(true);
        } else if (data.sstSub === 'CHANGE_MANAGEMENT' && data.subView === 'TRAY') {
          setShowProcedureView(false);
        }
      } catch {
        // ignore
      }
    };
    applyDeepLink();
    const handleDocDeepLink = (e: Event) => applyDeepLink((e as CustomEvent).detail);
    window.addEventListener('agae-doc-deeplink', handleDocDeepLink);
    return () => window.removeEventListener('agae-doc-deeplink', handleDocDeepLink);
  }, []);

  // Modal: Radicar nuevo cambio
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  // Modal: Expediente único del cambio
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [dossierInitialSection, setDossierInitialSection] = useState<'EVALUACION' | 'IMPLEMENTACION' | 'CIERRE'>('EVALUACION');

  // Search & Filters in Bandeja de Cambios
  const [searchFilter, setSearchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'TODOS' | ChangeCategory>('TODOS');
  const [categoryFilter, setCategoryFilter] = useState<'TODOS' | ChangeSourceType>('TODOS');
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');

  // Organización áreas disponibles
  const availableAreas = useMemo(() => {
    const orgAreas = organization?.areas?.filter(Boolean) || [];
    return orgAreas.length > 0
      ? orgAreas
      : ['Administrativo', 'Operaciones', 'Producción', 'Mantenimiento', 'Logística', 'Dirección HSEQ'];
  }, [organization?.areas]);

  // Formulario: Radicar nuevo cambio (Sección 1: Información del cambio)
  const [newCategory, setNewCategory] = useState<ChangeCategory>('INTERNO');
  const [newSourceType, setNewSourceType] = useState<ChangeSourceType>('PROCESOS');
  const [newDescription, setNewDescription] = useState('');
  const [newJustification, setNewJustification] = useState('');
  const [newArea, setNewArea] = useState(availableAreas[0] || 'Operaciones');
  const [newResponsible, setNewResponsible] = useState('');
  const [newTargetDate, setNewTargetDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().substring(0, 10)
  );
  const [newPotentialImpacts, setNewPotentialImpacts] = useState('');
  const [newHasSstImpact, setNewHasSstImpact] = useState<boolean>(true);
  const [newNoImpactReason, setNewNoImpactReason] = useState('');

  // Formulario: Radicar nuevo cambio (Sección 2: Evaluación de peligros, riesgos y controles SST)
  const [newHazardType, setNewHazardType] = useState('Tecnológico - Seguridad de la Información / Continuidad SG-SST');
  const [newHazardDesc, setNewHazardDesc] = useState('');
  const [newHazardEffect, setNewHazardEffect] = useState('');
  const [newInherentRisk, setNewInherentRisk] = useState<ChangeRiskLevel>('II_ACEPTABLE_CONTROL');
  const [newResidualRisk, setNewResidualRisk] = useState<ChangeRiskLevel>('III_MEJORABLE');
  const [newControlEng, setNewControlEng] = useState('');
  const [newControlAdmin, setNewControlAdmin] = useState('');
  const [newControlPpe, setNewControlPpe] = useState('');
  const [newControlResponsible, setNewControlResponsible] = useState('');
  const [newControlDeadline, setNewControlDeadline] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().substring(0, 10)
  );

  // Formulario: Radicar nuevo cambio (Sección 3: Autorización e implementación)
  const [newPreControlsVerified, setNewPreControlsVerified] = useState<boolean>(true);
  const [newAuthorizedBy, setNewAuthorizedBy] = useState('');
  const [newAuthDate, setNewAuthDate] = useState(new Date().toISOString().substring(0, 10));
  const [newImplementationNotes, setNewImplementationNotes] = useState('');
  const [newWorkerCommunication, setNewWorkerCommunication] = useState('');

  // Edición de secciones del Procedimiento
  const [editingSectionNumber, setEditingSectionNumber] = useState<number | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // 3. TABLERO DE CONTROL COMPACTO & ALERTAS
  const dashboardStats = useMemo(() => {
    const today = new Date().toISOString().substring(0, 10);

    let inEvaluation = 0;
    let pendingControls = 0;
    let inImplementation = 0;
    let closed = 0;
    let overdueActivitiesCount = 0;
    let pendingVerificationCount = 0;

    changeManagementRecords.forEach((rec) => {
      const st = normalizeChangeStatus(rec.status);
      if (st === 'RADICADO' || st === 'EN_EVALUACION') inEvaluation++;
      else if (st === 'PENDIENTE_CONTROLES' || st === 'AUTORIZADO') pendingControls++;
      else if (st === 'EN_IMPLEMENTACION') inImplementation++;
      else if (st === 'CERRADO') closed++;

      if (st !== 'CERRADO' && st !== 'RECHAZADO' && st !== 'CANCELADO') {
        // Verificar actividades de control vencidas
        const hasOverdueTask = rec.transitionPlan.some(
          (t) => t.status !== 'COMPLETADA' && t.deadline && t.deadline < today
        );
        const hasOverdueTarget = rec.targetImplementationDate && rec.targetImplementationDate < today;
        if (hasOverdueTask || hasOverdueTarget) {
          overdueActivitiesCount++;
        }

        // Cambios en implementación pendientes de verificación posterior
        if (st === 'EN_IMPLEMENTACION' && !rec.postVerification) {
          pendingVerificationCount++;
        }
      }
    });

    return {
      inEvaluation,
      pendingControls,
      inImplementation,
      closed,
      overdueActivitiesCount,
      pendingVerificationCount
    };
  }, [changeManagementRecords]);

  // Filtrado de Bandeja de Cambios
  const filteredRecords = useMemo(() => {
    return changeManagementRecords.filter((rec) => {
      const q = searchFilter.toLowerCase();
      const matchSearch =
        !q ||
        (rec.code || '').toLowerCase().includes(q) ||
        (rec.title || '').toLowerCase().includes(q) ||
        (rec.description || '').toLowerCase().includes(q) ||
        (rec.areaAffected || '').toLowerCase().includes(q) ||
        (rec.requesterName || '').toLowerCase().includes(q);

      const matchType = typeFilter === 'TODOS' || rec.category === typeFilter;
      const matchCat = categoryFilter === 'TODOS' || rec.sourceType === categoryFilter;
      const normSt = normalizeChangeStatus(rec.status);
      const matchStatus =
        statusFilter === 'TODOS' ||
        normSt === statusFilter ||
        (statusFilter === 'RECHAZADO_CANCELADO' && (normSt === 'RECHAZADO' || normSt === 'CANCELADO'));

      return matchSearch && matchType && matchCat && matchStatus;
    });
  }, [changeManagementRecords, searchFilter, typeFilter, categoryFilter, statusFilter]);

  const handleCreateChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDescription.trim() || !newJustification.trim() || !newResponsible.trim()) {
      showNotification('Complete la descripción, justificación y responsable del cambio.', 'warning');
      return;
    }
    if (!newHasSstImpact && !newNoImpactReason.trim()) {
      showNotification('Documente la justificación cuando el cambio no tiene impacto en SST.', 'warning');
      return;
    }

    const derivedTitle =
      newDescription.trim().length > 72
        ? `${newDescription.trim().substring(0, 72)}...`
        : newDescription.trim();

    const initialRisk: ChangeRiskLevel = newHasSstImpact ? newInherentRisk : 'IV_ACEPTABLE';
    const residualRisk: ChangeRiskLevel = newHasSstImpact ? newResidualRisk : 'IV_ACEPTABLE';

    const controlResp = newControlResponsible.trim() || newResponsible.trim();
    const controlSummary = [newControlEng.trim(), newControlAdmin.trim(), newControlPpe.trim()]
      .filter(Boolean)
      .join(' | ');

    const builtHazards =
      newHasSstImpact && (newHazardDesc.trim() || newHazardEffect.trim() || controlSummary)
        ? [
            {
              id: `haz-${Date.now()}`,
              hazardCategory: newHazardType,
              specificHazard: newHazardDesc.trim() || newPotentialImpacts.trim() || 'Peligro derivado del cambio',
              potentialHarm: newHazardEffect.trim() || 'Afectación potencial en SST / SG-SST',
              exposedWorkersCount: 1,
              inherentRisk: initialRisk,
              hierarchyControls: {
                engineering: newControlEng.trim() || 'No aplica',
                administrative: newControlAdmin.trim() || 'Procedimiento / control operativo SST',
                epp: newControlPpe.trim() || 'No aplica'
              },
              residualRisk: residualRisk,
              requiresIpecUpdate: true,
              requiresAnnualPlanUpdate: false,
              responsible: controlResp,
              dueDate: newControlDeadline || newTargetDate
            }
          ]
        : [];

    const builtTransitionTasks = [
      ...(controlSummary
        ? [
            {
              id: `tp-ctrl-${Date.now()}`,
              category: 'CONTROL_INGENIERIA' as const,
              description: `Control preventivo SST (${newHazardType}): ${controlSummary}`,
              responsible: controlResp,
              deadline: newControlDeadline || newTargetDate,
              status: (newPreControlsVerified ? 'COMPLETADA' : 'PENDIENTE') as 'COMPLETADA' | 'PENDIENTE',
              evidenceRef: newPreControlsVerified ? 'Controles verificados al radicar el cambio' : 'Pendiente'
            }
          ]
        : []),
      ...(newImplementationNotes.trim()
        ? [
            {
              id: `tp-impl-${Date.now() + 1}`,
              category: 'POE_PROCEDIMIENTO' as const,
              description: newImplementationNotes.trim(),
              responsible: newResponsible.trim(),
              deadline: newTargetDate,
              status: 'EN_PROGRESO' as const,
              evidenceRef: 'En ejecución'
            }
          ]
        : [])
    ];

    const authorizerName = newAuthorizedBy.trim() || newResponsible.trim();
    const isAuthorized = newPreControlsVerified && Boolean(authorizerName);

    const calculatedStatus: ChangeManagementRecord['status'] = isAuthorized
      ? 'EN_IMPLEMENTACION'
      : builtHazards.length > 0
      ? 'PENDIENTE_CONTROLES'
      : 'EN_EVALUACION';

    addChangeRequest({
      title: derivedTitle,
      requestDate: new Date().toISOString().substring(0, 10),
      targetImplementationDate: newTargetDate,
      requesterName: newResponsible.trim(),
      requesterRole: 'Responsable del Cambio',
      areaAffected: newArea.trim(),
      category: newCategory,
      sourceType: newSourceType,
      description: newDescription.trim(),
      justification: newJustification.trim(),
      possibleSstImpacts: newPotentialImpacts.trim() || newHazardDesc.trim(),
      hasSstImpact: newHasSstImpact,
      noImpactJustification: !newHasSstImpact ? newNoImpactReason.trim() : undefined,
      overallInherentRisk: initialRisk,
      overallResidualRisk: residualRisk,
      status: calculatedStatus,
      hazardAssessments: builtHazards,
      transitionPlan: builtTransitionTasks,
      authorization: isAuthorized
        ? {
            preControlsVerified: true,
            authorizedBy: authorizerName,
            authorizedRole: 'Responsable / Autorizador SG-SST',
            authorizedDate: newAuthDate || new Date().toISOString().substring(0, 10),
            notes: 'Autorizado e iniciado desde el registro del cambio.'
          }
        : undefined,
      implementationNotes: newImplementationNotes.trim() || undefined,
      workerCommunicationDone: Boolean(newWorkerCommunication.trim()),
      workerCommunicationDetails: newWorkerCommunication.trim() || undefined
    });

    setNewDescription('');
    setNewJustification('');
    setNewPotentialImpacts('');
    setNewNoImpactReason('');
    setNewHasSstImpact(true);
    setNewHazardDesc('');
    setNewHazardEffect('');
    setNewControlEng('');
    setNewControlAdmin('');
    setNewControlPpe('');
    setNewImplementationNotes('');
    setNewWorkerCommunication('');
    setIsNewModalOpen(false);
  };

  const renderStatusBadge = (rawStatus: ChangeManagementRecord['status']) => {
    const st = normalizeChangeStatus(rawStatus);
    switch (st) {
      case 'RADICADO':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-300">
            Radicado
          </span>
        );
      case 'EN_EVALUACION':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
            En evaluación
          </span>
        );
      case 'PENDIENTE_CONTROLES':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            Pendiente de controles
          </span>
        );
      case 'AUTORIZADO':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
            Autorizado
          </span>
        );
      case 'EN_IMPLEMENTACION':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
            En implementación
          </span>
        );
      case 'CERRADO':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            Cerrado
          </span>
        );
      case 'RECHAZADO':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
            Rechazado
          </span>
        );
      case 'CANCELADO':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
            Cancelado
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER PRINCIPAL LIMPIO Y CONFORME A LA NORMA */}
      <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-purple-50 text-purple-700 border border-purple-200 shadow-xs shrink-0">
            <GitCompare className="w-6 h-6" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Gestión del Cambio
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 uppercase">
                Estándar 2.8.1 • Res. 0312 de 2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072 de 2015 Art. 2.2.4.6.26
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Evaluación de impactos en SST, definición de controles preventivos, autorización, implementación y verificación en un único expediente digital.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showProcedureView ? (
            <button
              onClick={() => setShowProcedureView(false)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a Bandeja de Cambios</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsNewModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Radicar nuevo cambio</span>
              </button>
              <button
                onClick={() => setShowProcedureView(true)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 border border-slate-300 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                <span>Procedimiento</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* VISTA PROCEDIMIENTO DOCUMENTADO (CONSERVADO ÍNTEGRAMENTE) */}
      {showProcedureView ? (
        <div className="space-y-5">
          <div className="glass-card p-6 rounded-2xl border border-purple-200 bg-white space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded bg-purple-100 text-purple-800 font-mono text-xs font-bold">
                  {changeProcedure.code}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {changeProcedure.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Versión: {changeProcedure.version} • Vigencia: {changeProcedure.effectiveDate} • Próxima Revisión: {changeProcedure.reviewDate}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    printChangeProcedurePdf(changeProcedure, {
                      name: organization?.name || 'ORGANIZACIÓN SG-SST',
                      nit: organization?.nit || '900.000.000-1'
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Descargar PDF</span>
                </button>
                <button
                  onClick={() => registerChangeInRepository()}
                  className="px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>Archivar en Repositorio</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Gerencia General</span>
                <p className="font-bold text-slate-800">{changeProcedure.approvals.manager.name}</p>
                <p className="text-[11px] text-slate-500">{changeProcedure.approvals.manager.role}</p>
                {changeProcedure.approvals.manager.signed ? (
                  <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Firmado ({changeProcedure.approvals.manager.signedAt})</span>
                  </div>
                ) : (
                  <button
                    onClick={() => approveChangeProcedure('MANAGER')}
                    className="w-full mt-2 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                  >
                    Firmar como Gerente
                  </button>
                )}
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Responsable SG-SST</span>
                <p className="font-bold text-slate-800">{changeProcedure.approvals.sstLeader.name}</p>
                <p className="text-[11px] text-slate-500">{changeProcedure.approvals.sstLeader.license}</p>
                {changeProcedure.approvals.sstLeader.signed ? (
                  <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Firmado ({changeProcedure.approvals.sstLeader.signedAt})</span>
                  </div>
                ) : (
                  <button
                    onClick={() => approveChangeProcedure('SST_LEADER')}
                    className="w-full mt-2 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                  >
                    Firmar como Líder SST
                  </button>
                )}
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">COPASST / Vigía SST</span>
                <p className="font-bold text-slate-800">Pres: {changeProcedure.approvals.copasst.presidentName}</p>
                <p className="text-[11px] text-slate-500">Sec: {changeProcedure.approvals.copasst.secretaryName}</p>
                {changeProcedure.approvals.copasst.signed ? (
                  <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Avalado ({changeProcedure.approvals.copasst.signedAt})</span>
                  </div>
                ) : (
                  <button
                    onClick={() => approveChangeProcedure('COPASST')}
                    className="w-full mt-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-[11px] cursor-pointer"
                  >
                    Registrar aval COPASST
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {changeProcedure.sections.map((section) => (
              <div key={section.number} className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="font-extrabold text-slate-900 text-xs uppercase flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-[11px]">
                      {section.number}
                    </span>
                    <span>{section.title}</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    {editingSectionNumber === section.number ? (
                      <>
                        <button
                          onClick={() => {
                            updateChangeProcedureSection(section.number, editingSectionContent);
                            setEditingSectionNumber(null);
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setEditingSectionNumber(null)}
                          className="px-2 py-1 rounded border border-slate-300 text-slate-600 font-semibold text-[11px] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setEditingSectionNumber(section.number);
                            setEditingSectionContent(section.content);
                          }}
                          className="text-xs text-purple-600 hover:text-purple-800 font-bold cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => resetChangeProcedureSectionToDefault(section.number)}
                          className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          Restablecer
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {editingSectionNumber === section.number ? (
                  <textarea
                    rows={5}
                    value={editingSectionContent}
                    onChange={(e) => setEditingSectionContent(e.target.value)}
                    className="w-full text-xs font-mono p-3 rounded-lg border border-purple-300"
                  />
                ) : (
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {section.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* 3. TABLERO DE CONTROL COMPACTO (4 INDICADORES + ALERTAS) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'EN_EVALUACION' ? 'TODOS' : 'EN_EVALUACION')}
              className="glass-card p-4 rounded-2xl border border-slate-200 bg-white text-left hover:border-blue-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Cambios en evaluación</span>
                <ShieldAlert className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1">{dashboardStats.inEvaluation}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Radicados o en análisis de peligros</p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'PENDIENTE_CONTROLES' ? 'TODOS' : 'PENDIENTE_CONTROLES')}
              className="glass-card p-4 rounded-2xl border border-slate-200 bg-white text-left hover:border-amber-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Pendientes de controles</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-amber-600 mt-1">{dashboardStats.pendingControls}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Por adoptar medidas pre-cambio</p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'EN_IMPLEMENTACION' ? 'TODOS' : 'EN_IMPLEMENTACION')}
              className="glass-card p-4 rounded-2xl border border-slate-200 bg-white text-left hover:border-purple-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase">En implementación</span>
                <PlayCircle className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-purple-700 mt-1">{dashboardStats.inImplementation}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Cambios autorizados en ejecución</p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'CERRADO' ? 'TODOS' : 'CERRADO')}
              className="glass-card p-4 rounded-2xl border border-slate-200 bg-white text-left hover:border-emerald-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Cerrados</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{dashboardStats.closed}</div>
              <p className="text-[11px] text-slate-500 mt-0.5">Verificados con evidencia</p>
            </button>
          </div>

          {/* ALERTAS COMPACTAS DE ACTIVIDADES VENCIDAS Y PENDIENTES DE VERIFICACIÓN */}
          {(dashboardStats.overdueActivitiesCount > 0 || dashboardStats.pendingVerificationCount > 0) && (
            <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              {dashboardStats.overdueActivitiesCount > 0 && (
                <span>
                  <strong>{dashboardStats.overdueActivitiesCount}</strong> cambio(s) con controles o fecha prevista vencida.
                </span>
              )}
              {dashboardStats.pendingVerificationCount > 0 && (
                <span>
                  <strong>{dashboardStats.pendingVerificationCount}</strong> cambio(s) en implementación pendientes de verificación posterior.
                </span>
              )}
            </div>
          )}

          {/* A. BANDEJA DE CAMBIOS */}
          <div className="glass-card rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            {/* Barra de búsqueda y filtros */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Buscar por consecutivo, descripción, área o responsable..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-purple-600"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'TODOS' | ChangeCategory)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="TODOS">Todos los tipos (Interno / Externo)</option>
                <option value="INTERNO">Interno</option>
                <option value="EXTERNO">Externo</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'TODOS' | ChangeSourceType)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="TODOS">Todas las categorías</option>
                <option value="PROCESOS">Procesos</option>
                <option value="INSTALACIONES">Instalaciones</option>
                <option value="EQUIPOS">Equipos</option>
                <option value="MAQUINARIA">Maquinaria</option>
                <option value="METODOS_TRABAJO">Métodos de trabajo</option>
                <option value="PERSONAL">Personal</option>
                <option value="SUSTANCIAS_QUIMICAS">Sustancias químicas</option>
                <option value="TECNOLOGIA">Tecnología</option>
                <option value="NORMATIVIDAD">Normatividad</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="TODOS">Todos los estados</option>
                <option value="RADICADO">Radicado</option>
                <option value="EN_EVALUACION">En evaluación</option>
                <option value="PENDIENTE_CONTROLES">Pendiente de controles</option>
                <option value="AUTORIZADO">Autorizado</option>
                <option value="EN_IMPLEMENTACION">En implementación</option>
                <option value="CERRADO">Cerrado</option>
                <option value="RECHAZADO_CANCELADO">Rechazado / Cancelado</option>
              </select>
            </div>

            {/* Tabla Bandeja de Cambios */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                    <th className="py-3 px-4">Consecutivo</th>
                    <th className="py-3 px-4">Descripción del cambio</th>
                    <th className="py-3 px-4">Tipo / Categoría</th>
                    <th className="py-3 px-4">Área</th>
                    <th className="py-3 px-4">Responsable</th>
                    <th className="py-3 px-4">Fecha prevista</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Expediente</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        No hay solicitudes de cambio registradas con los criterios seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const recStatus = normalizeChangeStatus(rec.status);
                      return (
                        <tr
                          key={rec.id}
                          onClick={() => {
                            setDossierInitialSection('EVALUACION');
                            setSelectedRecordId(rec.id);
                          }}
                          className="hover:bg-purple-50/40 transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-4 font-mono font-bold text-purple-700 whitespace-nowrap">
                            {rec.code}
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <div className="font-bold text-slate-900 line-clamp-1">{rec.title}</div>
                            <div className="text-[11px] text-slate-500 line-clamp-1">{rec.description}</div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mr-1.5 ${
                                rec.category === 'INTERNO'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {rec.category === 'INTERNO' ? 'Interno' : 'Externo'}
                            </span>
                            <span className="text-slate-700 font-semibold">
                              {getChangeCategoryLabel(rec.sourceType)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 font-medium">{rec.areaAffected}</td>
                          <td className="py-3 px-4 text-slate-700">{rec.requesterName}</td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                            {rec.targetImplementationDate}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">{renderStatusBadge(rec.status)}</td>
                          <td
                            className="py-3 px-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              {recStatus !== 'CERRADO' && recStatus !== 'RECHAZADO' && recStatus !== 'CANCELADO' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDossierInitialSection('CIERRE');
                                    setSelectedRecordId(rec.id);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer shadow-2xs"
                                  title="Registrar verificación posterior, adjuntar evidencia y cerrar el cambio"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Verificar y Cerrar</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setDossierInitialSection('EVALUACION');
                                  setSelectedRecordId(rec.id);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-bold text-[11px] cursor-pointer"
                              >
                                Abrir expediente
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  printChangeDossierPdf(rec, {
                                    name: organization?.name || 'ORGANIZACIÓN SG-SST',
                                    nit: organization?.nit || '900.000.000-1'
                                  })
                                }
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                                title="Descargar Informe PDF del expediente"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODAL: RADICAR NUEVO CAMBIO (INFORMACIÓN + EVALUACIÓN SST + AUTORIZACIÓN E IMPLEMENTACIÓN) */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50 shrink-0">
              <div>
                <h2 className="text-base font-black text-slate-900">Radicar nuevo cambio</h2>
                <p className="text-xs text-slate-500">
                  Registre la información del cambio, la evaluación de peligros/controles SST y la autorización e implementación. Cuando el cambio esté en la matriz, podrá realizar la verificación y cierre con evidencia.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateChange} className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* 1. INFORMACIÓN DEL CAMBIO */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3.5">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 font-black flex items-center justify-center text-[11px]">
                    1
                  </span>
                  <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                    Información del cambio
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tipo de cambio *</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as ChangeCategory)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                    >
                      <option value="INTERNO">Interno (Decisiones, procesos, instalaciones, personal, equipos)</option>
                      <option value="EXTERNO">Externo (Nueva normatividad, evolución técnica, entorno)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Categoría *</label>
                    <select
                      value={newSourceType}
                      onChange={(e) => setNewSourceType(e.target.value as ChangeSourceType)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                    >
                      <option value="PROCESOS">Procesos</option>
                      <option value="INSTALACIONES">Instalaciones</option>
                      <option value="EQUIPOS">Equipos</option>
                      <option value="MAQUINARIA">Maquinaria</option>
                      <option value="METODOS_TRABAJO">Métodos de trabajo</option>
                      <option value="PERSONAL">Personal</option>
                      <option value="SUSTANCIAS_QUIMICAS">Sustancias químicas</option>
                      <option value="TECNOLOGIA">Tecnología</option>
                      <option value="NORMATIVIDAD">Normatividad</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Descripción del cambio *</label>
                    <textarea
                      rows={2}
                      required
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Describa de forma clara en qué consiste el cambio a implementar..."
                      className="w-full rounded-xl border border-slate-300 p-2.5"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Justificación *</label>
                    <textarea
                      rows={2}
                      required
                      value={newJustification}
                      onChange={(e) => setNewJustification(e.target.value)}
                      placeholder="Razón técnica, operativa o normativa que motiva el cambio..."
                      className="w-full rounded-xl border border-slate-300 p-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Área involucrada *</label>
                    <select
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                    >
                      {availableAreas.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Responsable *</label>
                    <MasterWorkerDropdown
                      value={newResponsible}
                      onChange={setNewResponsible}
                      valueFormat="NAME_ONLY"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Fecha prevista de implementación *</label>
                    <input
                      type="date"
                      required
                      value={newTargetDate}
                      onChange={(e) => setNewTargetDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800">Posibles impactos en SST</label>
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!newHasSstImpact}
                        onChange={(e) => setNewHasSstImpact(!e.target.checked)}
                        className="rounded text-purple-600"
                      />
                      <span>Cambio sin impacto directo en SST</span>
                    </label>
                  </div>

                  {newHasSstImpact ? (
                    <textarea
                      rows={2}
                      value={newPotentialImpacts}
                      onChange={(e) => setNewPotentialImpacts(e.target.value)}
                      placeholder="Indique los posibles peligros o condiciones de seguridad y salud que podrían derivarse del cambio..."
                      className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                    />
                  ) : (
                    <textarea
                      rows={2}
                      required
                      value={newNoImpactReason}
                      onChange={(e) => setNewNoImpactReason(e.target.value)}
                      placeholder="Justifique por qué este cambio no genera impacto en SST (quedará documentado para revisión del responsable)..."
                      className="w-full rounded-xl border border-emerald-300 p-2 bg-white"
                    />
                  )}
                </div>
              </div>

              {/* 2. EVALUACIÓN DE PELIGROS, RIESGOS Y CONTROLES SST */}
              {newHasSstImpact && (
                <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/30 space-y-3.5">
                  <div className="flex items-center gap-2 border-b border-purple-100 pb-2">
                    <span className="w-5 h-5 rounded-full bg-purple-600 text-white font-black flex items-center justify-center text-[11px]">
                      2
                    </span>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                        Evaluación de peligros, riesgos y controles SST
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Identifique el peligro nuevo o modificado, evalúe el nivel de riesgo y defina las medidas de prevención y control.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Clasificación del peligro / riesgo *</label>
                      <select
                        value={newHazardType}
                        onChange={(e) => setNewHazardType(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      >
                        <option value="Tecnológico - Seguridad de la Información / Continuidad SG-SST">
                          Tecnológico - Seguridad de la Información / Continuidad SG-SST (Pérdida de información)
                        </option>
                        <option value="Administrativo / Documental y Cumplimiento Legal SG-SST">
                          Administrativo / Documental y Cumplimiento Legal SG-SST
                        </option>
                        <option value="Psicosocial / Gestión Organizacional y Adaptación al Cambio">
                          Psicosocial / Gestión Organizacional y Adaptación al Cambio
                        </option>
                        <option value="Seguridad - Mecánico">Seguridad - Mecánico</option>
                        <option value="Seguridad - Eléctrico">Seguridad - Eléctrico</option>
                        <option value="Seguridad - Locativo">Seguridad - Locativo</option>
                        <option value="Seguridad - Tecnológico (Incendio / Explosión / Fuga)">
                          Seguridad - Tecnológico (Incendio / Explosión / Fuga)
                        </option>
                        <option value="Seguridad - Trabajo en Alturas">Seguridad - Trabajo en Alturas</option>
                        <option value="Higiénico - Químico">Higiénico - Químico</option>
                        <option value="Higiénico - Físico">Higiénico - Físico</option>
                        <option value="Higiénico - Biológico">Higiénico - Biológico</option>
                        <option value="Biomecánico">Biomecánico</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Peligro nuevo o modificado</label>
                      <input
                        type="text"
                        value={newHazardDesc}
                        onChange={(e) => setNewHazardDesc(e.target.value)}
                        placeholder="Ej. Migración digital, pérdida de registros o cambio operativo..."
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Riesgo / Efecto posible</label>
                      <input
                        type="text"
                        value={newHazardEffect}
                        onChange={(e) => setNewHazardEffect(e.target.value)}
                        placeholder="Ej. Pérdida de trazabilidad documental SG-SST, accidente..."
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nivel de Riesgo Inicial</label>
                      <select
                        value={newInherentRisk}
                        onChange={(e) => setNewInherentRisk(e.target.value as ChangeRiskLevel)}
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      >
                        <option value="I_CRITICO">Nivel I - Crítico / No Aceptable</option>
                        <option value="II_ACEPTABLE_CONTROL">Nivel II - Importante / Aceptable con Control</option>
                        <option value="III_MEJORABLE">Nivel III - Moderado / Mejorable</option>
                        <option value="IV_ACEPTABLE">Nivel IV - Tolerable / Aceptable</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nivel de Riesgo Residual Esperado</label>
                      <select
                        value={newResidualRisk}
                        onChange={(e) => setNewResidualRisk(e.target.value as ChangeRiskLevel)}
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      >
                        <option value="III_MEJORABLE">Nivel III - Moderado / Mejorable</option>
                        <option value="IV_ACEPTABLE">Nivel IV - Tolerable / Aceptable</option>
                        <option value="II_ACEPTABLE_CONTROL">Nivel II - Aceptable con Control Específico</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Control de Ingeniería / Técnico</label>
                      <input
                        type="text"
                        value={newControlEng}
                        onChange={(e) => setNewControlEng(e.target.value)}
                        placeholder="Backups automáticos, guardas, aislamiento..."
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Control Administrativo / Procedimiento</label>
                      <input
                        type="text"
                        value={newControlAdmin}
                        onChange={(e) => setNewControlAdmin(e.target.value)}
                        placeholder="Capacitación, protocolo, control de acceso, estándar..."
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Elementos de Protección Personal (EPP)</label>
                      <input
                        type="text"
                        value={newControlPpe}
                        onChange={(e) => setNewControlPpe(e.target.value)}
                        placeholder="EPP requerido o No aplica..."
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Responsable de los controles</label>
                      <MasterWorkerDropdown
                        value={newControlResponsible || newResponsible}
                        onChange={setNewControlResponsible}
                        valueFormat="NAME_ONLY"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fecha límite de controles</label>
                      <input
                        type="date"
                        value={newControlDeadline}
                        onChange={(e) => setNewControlDeadline(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 3. AUTORIZACIÓN E IMPLEMENTACIÓN */}
              <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/30 space-y-3.5">
                <div className="flex items-center gap-2 border-b border-indigo-100 pb-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center text-[11px]">
                    3
                  </span>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                      Autorización e implementación
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Registre la autorización, las actividades de implementación y la comunicación/capacitación a los trabajadores.
                    </p>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPreControlsVerified}
                    onChange={(e) => setNewPreControlsVerified(e.target.checked)}
                    className="rounded text-emerald-600 w-4 h-4"
                  />
                  <span className="font-bold text-slate-800">
                    Verifico que las medidas de prevención y control necesarias están adoptadas para autorizar e implementar el cambio.
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Autorizado por</label>
                    <MasterWorkerDropdown
                      value={newAuthorizedBy || newResponsible}
                      onChange={setNewAuthorizedBy}
                      valueFormat="NAME_ONLY"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Fecha de autorización</label>
                    <input
                      type="date"
                      value={newAuthDate}
                      onChange={(e) => setNewAuthDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Actividades de implementación del cambio</label>
                    <textarea
                      rows={2}
                      value={newImplementationNotes}
                      onChange={(e) => setNewImplementationNotes(e.target.value)}
                      placeholder="Describa las actividades de puesta en marcha o transición del cambio..."
                      className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Comunicación y capacitación a trabajadores (Art. 2.2.4.6.26 Parágrafo)
                    </label>
                    <textarea
                      rows={2}
                      value={newWorkerCommunication}
                      onChange={(e) => setNewWorkerCommunication(e.target.value)}
                      placeholder="Indique cómo se informó y capacitó a los trabajadores sobre el cambio..."
                      className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <span className="text-[11px] text-slate-500">
                  * Una vez en la matriz, use el botón <strong>«Verificar y Cerrar»</strong> para registrar la verificación posterior y su evidencia.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsNewModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-bold shadow-xs cursor-pointer"
                  >
                    Radicar cambio
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EXPEDIENTE DIGITAL ÚNICO DEL CAMBIO (SECCIONES B, C Y CIERRE INTEGRADAS) */}
      {selectedRecordId && (
        <ChangeSingleDossierModal
          recordId={selectedRecordId}
          initialSection={dossierInitialSection}
          onClose={() => setSelectedRecordId(null)}
        />
      )}
    </div>
  );
};
