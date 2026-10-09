// src/components/sst/change-management/ChangeManagementModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import {
  ChangeManagementRecord,
  ChangeCategory,
  ChangeSourceType,
  ChangeStatus,
  ChangeRiskLevel,
  PreChangeHazardAssessment,
  CopasstConcept,
  TransitionActionItem,
  PostImplementationVerification
} from '@/types/change-management';
import {
  GitCompare,
  PlusCircle,
  FileText,
  ShieldAlert,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FolderArchive,
  ArrowRight,
  Filter,
  Search,
  ChevronRight,
  Calendar,
  Layers,
  Wrench,
  Building2,
  BookOpen,
  Truck,
  Sparkles,
  Award,
  Check,
  X,
  RefreshCw,
  ExternalLink,
  ClipboardCheck,
  Zap,
  Sliders,
  FileCheck
} from 'lucide-react';

export const ChangeManagementModule: React.FC = () => {
  const {
    changeManagementRecords,
    changeProcedure,
    addChangeRequest,
    updateChangeStatus,
    addHazardAssessmentToChange,
    registerCopasstConceptToChange,
    addTransitionActionItem,
    toggleTransitionActionItem,
    completePostVerification,
    signChangeRequest,
    generateAcpmFromChange,
    updateChangeProcedureSection,
    resetChangeProcedureSectionToDefault,
    approveChangeProcedure,
    registerChangeInRepository,
    showNotification
  } = useApp();

  // Internal Tabs
  type TabKey = 'DASHBOARD' | 'RECORDS' | 'NEW_MOC' | 'HAZARDS' | 'COPASST' | 'TRANSITION' | 'PROCEDURE';
  const [activeTab, setActiveTab] = useState<TabKey>('DASHBOARD');

  // Filtering & Search
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'TODOS' | ChangeCategory>('TODOS');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | ChangeStatus>('TODOS');

  // Selected MOC for Detail Modal
  const [selectedMoc, setSelectedMoc] = useState<ChangeManagementRecord | null>(null);

  // New MOC Form State
  const [newTitle, setNewTitle] = useState('');
  const [newArea, setNewArea] = useState('Bodega Principal');
  const [newRequester, setNewRequester] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newCategory, setNewCategory] = useState<ChangeCategory>('INTERNO');
  const [newSourceType, setNewSourceType] = useState<ChangeSourceType>('MAQUINARIA_EQUIPOS');
  const [newTargetDate, setNewTargetDate] = useState('2026-05-15');
  const [newDescription, setNewDescription] = useState('');
  const [newJustification, setNewJustification] = useState('');
  const [newInherentRisk, setNewInherentRisk] = useState<ChangeRiskLevel>('II_ACEPTABLE_CONTROL');
  const [newResidualRisk, setNewResidualRisk] = useState<ChangeRiskLevel>('III_MEJORABLE');

  // New Hazard Form Modal inside Selected MOC
  const [isHazardModalOpen, setIsHazardModalOpen] = useState(false);
  const [targetMocForHazard, setTargetMocForHazard] = useState<string>('');
  const [hazardCategory, setHazardCategory] = useState('Seguridad - Mecánico');
  const [specificHazard, setSpecificHazard] = useState('');
  const [potentialHarm, setPotentialHarm] = useState('');
  const [exposedWorkers, setExposedWorkers] = useState(5);
  const [hazardInherentRisk, setHazardInherentRisk] = useState<ChangeRiskLevel>('I_NO_ACEPTABLE');
  const [ctrlEngineering, setCtrlEngineering] = useState('');
  const [ctrlAdmin, setCtrlAdmin] = useState('');
  const [ctrlEpp, setCtrlEpp] = useState('');
  const [hazardResidualRisk, setHazardResidualRisk] = useState<ChangeRiskLevel>('III_MEJORABLE');
  const [reqIpec, setReqIpec] = useState(true);
  const [reqAnnualPlan, setReqAnnualPlan] = useState(true);

  // COPASST Concept Modal
  const [isCopasstModalOpen, setIsCopasstModalOpen] = useState(false);
  const [targetMocForCopasst, setTargetMocForCopasst] = useState<string>('');
  const [copasstActa, setCopasstActa] = useState('Acta Ordinaria COPASST No. 04-2026');
  const [copasstMeetingDate, setCopasstMeetingDate] = useState('2026-04-12');
  const [copasstVerdict, setCopasstVerdict] = useState<CopasstConcept['verdict']>('FAVORABLE_CON_RECOMENDACIONES');
  const [copasstRecommendations, setCopasstRecommendations] = useState('');
  const [copasstPresidentName, setCopasstPresidentName] = useState('Lic. Carlos Mendoza Pardo');
  const [copasstSecretaryName, setCopasstSecretaryName] = useState('Ing. Marcela Rincón Ortiz');

  // Transition Task Modal
  const [isTransitionModalOpen, setIsTransitionModalOpen] = useState(false);
  const [targetMocForTransition, setTargetMocForTransition] = useState<string>('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskCategory, setTaskCategory] = useState<TransitionActionItem['category']>('CAPACITACION');
  const [taskResponsible, setTaskResponsible] = useState('Ing. Marcela Rincón Ortiz (Líder SST)');
  const [taskDeadline, setTaskDeadline] = useState('2026-04-30');
  const [taskEvidenceRef, setTaskEvidenceRef] = useState('');

  // Post Verification Modal
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [targetMocForVerification, setTargetMocForVerification] = useState<string>('');
  const [verifDate, setVerifDate] = useState('2026-05-10');
  const [verifInspector, setVerifInspector] = useState('Ing. Marcela Rincón Ortiz');
  const [verifRole, setVerifRole] = useState('Líder del SG-SST');
  const [verifIncidents, setVerifIncidents] = useState(0);
  const [verifDeviations, setVerifDeviations] = useState('Operación estable sin quejas ni fallas de protecciones.');
  const [verifScore, setVerifScore] = useState(95);
  const [verifSuccess, setVerifSuccess] = useState(true);
  const [verifIpecUpdated, setVerifIpecUpdated] = useState(true);
  const [verifIpecDate, setVerifIpecDate] = useState('2026-05-12');
  const [verifAnnualPlanUpdated, setVerifAnnualPlanUpdated] = useState(true);
  const [verifNotes, setVerifNotes] = useState('Cambio completado con efectividad verificada en campo.');

  // ACPM Trigger Modal
  const [isAcpmModalOpen, setIsAcpmModalOpen] = useState(false);
  const [targetMocForAcpm, setTargetMocForAcpm] = useState<string>('');
  const [acpmDescription, setAcpmDescription] = useState('');
  const [acpmPriority, setAcpmPriority] = useState<'ALTA' | 'CRITICA' | 'MEDIA'>('ALTA');
  const [acpmResponsible, setAcpmResponsible] = useState('Ing. Marcela Rincón Ortiz');
  const [acpmDueDate, setAcpmDueDate] = useState('2026-05-20');

  // Editing Section in 18-Section Procedure
  const [editingSectionNumber, setEditingSectionNumber] = useState<number | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // KPIs
  const stats = useMemo(() => {
    const total = changeManagementRecords.length;
    const internal = changeManagementRecords.filter(r => r.category === 'INTERNO').length;
    const external = changeManagementRecords.filter(r => r.category === 'EXTERNO').length;
    const closed = changeManagementRecords.filter(r => r.status === 'CERRADO_EFECTIVO').length;
    const inImplementation = changeManagementRecords.filter(r => r.status === 'EN_IMPLEMENTACION' || r.status === 'VERIFICACION_POST').length;
    const copasstApproved = changeManagementRecords.filter(r => r.copasstConcept?.verdict.startsWith('FAVORABLE')).length;
    const archived20y = changeManagementRecords.filter(r => r.repositoryDocId).length;
    const withAcpm = changeManagementRecords.filter(r => r.linkedAcpmId).length;

    return { total, internal, external, closed, inImplementation, copasstApproved, archived20y, withAcpm };
  }, [changeManagementRecords]);

  // Filtered Records
  const filteredRecords = useMemo(() => {
    return changeManagementRecords.filter(rec => {
      const matchSearch = rec.code.toLowerCase().includes(searchFilter.toLowerCase()) ||
        rec.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        rec.areaAffected.toLowerCase().includes(searchFilter.toLowerCase()) ||
        rec.requesterName.toLowerCase().includes(searchFilter.toLowerCase());
      const matchCat = categoryFilter === 'TODOS' || rec.category === categoryFilter;
      const matchStat = statusFilter === 'TODOS' || rec.status === statusFilter;
      return matchSearch && matchCat && matchStat;
    });
  }, [changeManagementRecords, searchFilter, categoryFilter, statusFilter]);

  const handleCreateMoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newRequester.trim() || !newDescription.trim()) {
      showNotification('Complete los campos obligatorios del cambio', 'warning');
      return;
    }

    addChangeRequest({
      title: newTitle.trim(),
      requestDate: new Date().toISOString().substring(0, 10),
      targetImplementationDate: newTargetDate,
      requesterName: newRequester.trim(),
      requesterRole: newRole.trim() || 'Líder de Área',
      areaAffected: newArea.trim(),
      category: newCategory,
      sourceType: newSourceType,
      description: newDescription.trim(),
      justification: newJustification.trim(),
      overallInherentRisk: newInherentRisk,
      overallResidualRisk: newResidualRisk
    });

    setNewTitle('');
    setNewRequester('');
    setNewRole('');
    setNewDescription('');
    setNewJustification('');
    setActiveTab('RECORDS');
  };

  const handleAddHazardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMocForHazard || !specificHazard.trim()) {
      showNotification('Indique el peligro específico evaluado', 'warning');
      return;
    }

    addHazardAssessmentToChange(targetMocForHazard, {
      hazardCategory,
      specificHazard: specificHazard.trim(),
      potentialHarm: potentialHarm.trim() || 'Lesiones osteomusculares o traumatismos',
      exposedWorkersCount: Number(exposedWorkers) || 1,
      inherentRisk: hazardInherentRisk,
      hierarchyControls: {
        engineering: ctrlEngineering.trim() || undefined,
        administrative: ctrlAdmin.trim() || undefined,
        epp: ctrlEpp.trim() || undefined
      },
      residualRisk: hazardResidualRisk,
      requiresIpecUpdate: reqIpec,
      requiresAnnualPlanUpdate: reqAnnualPlan
    });

    setIsHazardModalOpen(false);
    setSpecificHazard('');
    setPotentialHarm('');
    setCtrlEngineering('');
    setCtrlAdmin('');
    setCtrlEpp('');

    // If modal open, refresh selectedMoc
    if (selectedMoc && selectedMoc.id === targetMocForHazard) {
      const updated = changeManagementRecords.find(c => c.id === targetMocForHazard);
      if (updated) setSelectedMoc(updated);
    }
  };

  const handleCopasstSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMocForCopasst) return;

    registerCopasstConceptToChange(targetMocForCopasst, {
      actaNumber: copasstActa.trim(),
      meetingDate: copasstMeetingDate,
      verdict: copasstVerdict,
      recommendations: copasstRecommendations.trim() || 'El COPASST avala los controles propuestos.',
      presidentSigned: true,
      presidentName: copasstPresidentName,
      secretarySigned: true,
      secretaryName: copasstSecretaryName,
      signatureDate: new Date().toISOString().substring(0, 16).replace('T', ' ')
    });

    setIsCopasstModalOpen(false);
    if (selectedMoc && selectedMoc.id === targetMocForCopasst) {
      const updated = changeManagementRecords.find(c => c.id === targetMocForCopasst);
      if (updated) setSelectedMoc(updated);
    }
  };

  const handleTransitionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMocForTransition || !taskDescription.trim()) return;

    addTransitionActionItem(targetMocForTransition, {
      description: taskDescription.trim(),
      category: taskCategory,
      responsible: taskResponsible.trim(),
      deadline: taskDeadline,
      evidenceRef: taskEvidenceRef.trim() || undefined
    });

    setIsTransitionModalOpen(false);
    setTaskDescription('');
    setTaskEvidenceRef('');

    if (selectedMoc && selectedMoc.id === targetMocForTransition) {
      const updated = changeManagementRecords.find(c => c.id === targetMocForTransition);
      if (updated) setSelectedMoc(updated);
    }
  };

  const handleVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMocForVerification) return;

    completePostVerification(targetMocForVerification, {
      verificationDate: verifDate,
      inspector: verifInspector.trim(),
      inspectorRole: verifRole.trim(),
      incidentsReported: Number(verifIncidents) || 0,
      unplannedDeviations: verifDeviations.trim(),
      effectivenessScore: Number(verifScore) || 90,
      isSuccessful: verifSuccess,
      ipecUpdated: verifIpecUpdated,
      ipecUpdatedDate: verifIpecUpdated ? verifIpecDate : undefined,
      annualPlanUpdated: verifAnnualPlanUpdated,
      annualPlanUpdatedDate: verifAnnualPlanUpdated ? verifDate : undefined,
      closedBy: 'Lic. Fernando Ortiz Salazar (Gerente General)',
      closingDate: new Date().toISOString().substring(0, 10),
      closingNotes: verifNotes.trim()
    });

    setIsVerificationModalOpen(false);

    if (selectedMoc && selectedMoc.id === targetMocForVerification) {
      const updated = changeManagementRecords.find(c => c.id === targetMocForVerification);
      if (updated) setSelectedMoc(updated);
    }
  };

  const handleAcpmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMocForAcpm || !acpmDescription.trim()) return;

    generateAcpmFromChange(targetMocForAcpm, acpmDescription.trim(), acpmPriority, acpmResponsible.trim(), acpmDueDate);
    setIsAcpmModalOpen(false);
    setAcpmDescription('');

    if (selectedMoc && selectedMoc.id === targetMocForAcpm) {
      const updated = changeManagementRecords.find(c => c.id === targetMocForAcpm);
      if (updated) setSelectedMoc(updated);
    }
  };

  const getStatusBadge = (st: ChangeStatus) => {
    switch (st) {
      case 'SOLICITADO':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">Solicitado</span>;
      case 'EVALUACION_SST':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-300">Evaluación SST</span>;
      case 'CONCEPTO_COPASST':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">Concepto COPASST</span>;
      case 'APROBADO_CON_PLAN':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">Aprobado / Con Plan</span>;
      case 'EN_IMPLEMENTACION':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-300 animate-pulse">En Transición</span>;
      case 'VERIFICACION_POST':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-300">Verificación 30-60d</span>;
      case 'CERRADO_EFECTIVO':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-300">✓ Cerrado Efectivo</span>;
      case 'RECHAZADO':
        return <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">Rechazado</span>;
    }
  };

  const getRiskBadge = (risk: ChangeRiskLevel) => {
    switch (risk) {
      case 'I_NO_ACEPTABLE':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-xs">Nivel I (No Aceptable)</span>;
      case 'II_ACEPTABLE_CONTROL':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">Nivel II (Aceptable c/ Control)</span>;
      case 'III_MEJORABLE':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-400 text-slate-900">Nivel III (Mejorable)</span>;
      case 'IV_ACEPTABLE':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">Nivel IV (Aceptable)</span>;
    }
  };

  const getSourceIcon = (src: ChangeSourceType) => {
    switch (src) {
      case 'MAQUINARIA_EQUIPOS':
        return <Wrench className="w-3.5 h-3.5 text-blue-600" />;
      case 'INSTALACIONES_LOCATIVAS':
        return <Building2 className="w-3.5 h-3.5 text-amber-600" />;
      case 'NUEVA_LEGISLACION':
        return <BookOpen className="w-3.5 h-3.5 text-purple-600" />;
      case 'PROVEEDORES_CRITICOS':
        return <Truck className="w-3.5 h-3.5 text-teal-600" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-emerald-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Legal Context Decreto 1072 & Res 0312 */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden border border-purple-500/20">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <GitCompare className="w-48 h-48 text-white" />
        </div>

        <div className="relative z-10 max-w-4xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-500/30 text-purple-200 border border-purple-400/40 tracking-wider uppercase">
              Estándar 2.8.1 (1.0%) • Ciclo Planear
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              Decreto 1072/2015 Art. 2.2.4.6.26
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
              Retención Legal 20 Años (Art. 2.2.4.6.13)
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Gestión del Cambio en Seguridad y Salud en el Trabajo (MOC)
          </h2>

          <p className="text-purple-100/90 text-sm leading-relaxed">
            Metodología obligatoria para evaluar el impacto sobre la SST de cambios internos (procesos, métodos, maquinaria, reformas locativas) y externos (leyes, tecnología, proveedores críticos). Incluye evaluación previa de peligros según GTC-45, concepto técnico vinculante del COPASST, planes de transición seguros, verificación post-implementación a 30/60 días y archivo inmutable a 20 años.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('NEW_MOC')}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Radicar Solicitud de Cambio MOC</span>
            </button>
            <button
              onClick={() => setActiveTab('PROCEDURE')}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-2 border border-white/20 transition-all cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Procedimiento Oficial PR-SGSST-CAM-001 (18 Secciones)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Subtabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto space-x-1 pb-1">
        {[
          { key: 'DASHBOARD', label: 'Dashboard & Indicadores', icon: Layers },
          { key: 'RECORDS', label: `Bandeja de Cambios (${changeManagementRecords.length})`, icon: GitCompare },
          { key: 'NEW_MOC', label: 'Radicar Solicitud', icon: PlusCircle },
          { key: 'HAZARDS', label: 'Matriz Peligros Pre-Cambio', icon: ShieldAlert },
          { key: 'COPASST', label: 'Concepto COPASST', icon: Users },
          { key: 'TRANSITION', label: 'Plan de Transición', icon: ClipboardCheck },
          { key: 'PROCEDURE', label: 'Procedimiento Editable (18 Sec)', icon: FileText }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg font-bold text-xs whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                isActive
                  ? 'border-purple-600 text-purple-700 bg-purple-50/70 shadow-xs'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-purple-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DASHBOARD & INDICADORES                                            */}
      {/* ========================================================================= */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Total Cambios MOC</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-slate-900">{stats.total}</span>
                <span className="text-xs text-slate-500">radicados</span>
              </div>
              <div className="mt-2 text-[11px] text-slate-600 flex items-center justify-between">
                <span>Internos: <strong>{stats.internal}</strong></span>
                <span>Externos: <strong>{stats.external}</strong></span>
              </div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-xs">
              <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">Cerrados Efectivos</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-emerald-700">{stats.closed}</span>
                <span className="text-xs text-emerald-600">de {stats.total}</span>
              </div>
              <div className="mt-2 text-[11px] text-emerald-700">
                Tasa de éxito: <strong>{stats.total > 0 ? Math.round((stats.closed / stats.total) * 100) : 0}%</strong>
              </div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 shadow-xs">
              <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider block">Concepto COPASST</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-indigo-700">{stats.copasstApproved}</span>
                <span className="text-xs text-indigo-600">favorables</span>
              </div>
              <div className="mt-2 text-[11px] text-indigo-700">
                100% de consultas obligatorias
              </div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-purple-200 bg-purple-50/40 shadow-xs">
              <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider block">Retención a 20 Años</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-extrabold text-purple-700">{stats.archived20y}</span>
                <span className="text-xs text-purple-600">archivados</span>
              </div>
              <div className="mt-2 text-[11px] text-purple-700">
                Repositorio Central 2.2.1
              </div>
            </div>
          </div>

          {/* Legal Compliance Checkboxes */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-purple-600" />
              <span>Mandatos Regulatorios Obligatorios del Decreto 1072 de 2015 (Art. 2.2.4.6.26)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-800">Evaluación Previa de Peligros (Parágrafo Art. 2.2.4.6.26)</h4>
                  <p className="text-slate-600 mt-0.5">
                    Obligatoriedad de identificar nuevos peligros e impactos en SST antes de introducir cualquier modificación en procesos o maquinaria.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-800">Consulta y Apoyo del COPASST</h4>
                  <p className="text-slate-600 mt-0.5">
                    El empleador debe contar con el concepto técnico previo del COPASST antes de implementar los cambios físicos u operacionales.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-800">Actualización del Plan de Trabajo Anual (2.1.2)</h4>
                  <p className="text-slate-600 mt-0.5">
                    Modificación formal del cronograma anual de SST si el cambio demanda nuevas capacitaciones, recursos o inspecciones.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-800">Conservación por 20 Años (Art. 2.2.4.6.13)</h4>
                  <p className="text-slate-600 mt-0.5">
                    Los expedientes MOC completos se custodian digitalmente en el Repositorio Documental Central por mínimo 20 años contados a partir de su emisión.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick List of Active Changes */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-purple-600" />
                <span>Solicitudes MOC Recientes</span>
              </h3>
              <button
                onClick={() => setActiveTab('RECORDS')}
                className="text-xs font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
              >
                <span>Ver todas ({changeManagementRecords.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {changeManagementRecords.slice(0, 4).map(rec => (
                <div key={rec.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-purple-700">{rec.code}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-slate-700 truncate">{rec.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1">{getSourceIcon(rec.sourceType)} {rec.category}</span>
                      <span>•</span>
                      <span>Área: {rec.areaAffected}</span>
                      <span>•</span>
                      <span>Fecha: {rec.targetImplementationDate}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {getStatusBadge(rec.status)}
                    <button
                      onClick={() => setSelectedMoc(rec)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-purple-700 text-xs font-bold transition-all cursor-pointer"
                    >
                      Detalle
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: BANDEJA DE CAMBIOS (MOC RECORDS)                                   */}
      {/* ========================================================================= */}
      {activeTab === 'RECORDS' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Buscar por código, título, área o solicitante..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-purple-500 bg-white"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as any)}
                className="text-xs rounded-lg border border-slate-300 px-3 py-1.5 bg-white text-slate-700 font-semibold focus:outline-none focus:border-purple-500"
              >
                <option value="TODOS">Todas las Categorías</option>
                <option value="INTERNO">Cambios Internos</option>
                <option value="EXTERNO">Cambios Externos</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="text-xs rounded-lg border border-slate-300 px-3 py-1.5 bg-white text-slate-700 font-semibold focus:outline-none focus:border-purple-500"
              >
                <option value="TODOS">Todos los Estados</option>
                <option value="SOLICITADO">Solicitado</option>
                <option value="EVALUACION_SST">En Evaluación SST</option>
                <option value="CONCEPTO_COPASST">En Revisión COPASST</option>
                <option value="APROBADO_CON_PLAN">Aprobado con Plan</option>
                <option value="EN_IMPLEMENTACION">En Implementación</option>
                <option value="VERIFICACION_POST">Verificación Post</option>
                <option value="CERRADO_EFECTIVO">Cerrado Efectivo</option>
              </select>
            </div>

            <button
              onClick={() => setActiveTab('NEW_MOC')}
              className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nuevo Cambio MOC</span>
            </button>
          </div>

          {/* Records Table */}
          <div className="glass-card rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Descripción del Cambio</th>
                    <th className="p-3">Área / Origen</th>
                    <th className="p-3">Riesgo Pre-Cambio</th>
                    <th className="p-3">Concepto COPASST</th>
                    <th className="p-3">Estado MOC</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-500 text-xs">
                        No se encontraron solicitudes de cambio que coincidan con los filtros.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map(rec => (
                      <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-purple-700 whitespace-nowrap">
                          {rec.code}
                        </td>
                        <td className="p-3 max-w-xs">
                          <p className="font-bold text-slate-900 truncate">{rec.title}</p>
                          <p className="text-[11px] text-slate-500 line-clamp-1">{rec.description}</p>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="font-semibold text-slate-800">{rec.areaAffected}</span>
                          <span className="block text-[11px] text-slate-500 flex items-center gap-1">
                            {getSourceIcon(rec.sourceType)} {rec.category}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {getRiskBadge(rec.overallInherentRisk)}
                          <span className="block text-[10px] text-slate-500 mt-0.5">
                            Residual: {getRiskBadge(rec.overallResidualRisk)}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {rec.copasstConcept ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{rec.copasstConcept.verdict.startsWith('FAVORABLE') ? 'Favorable' : 'Requiere Ajustes'}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Pendiente acta</span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {getStatusBadge(rec.status)}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => setSelectedMoc(rec)}
                            className="px-3 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs transition-colors cursor-pointer"
                          >
                            Ver Expediente
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: RADICAR NUEVA SOLICITUD DE CAMBIO (FORMULARIO MOC)                 */}
      {/* ========================================================================= */}
      {activeTab === 'NEW_MOC' && (
        <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white max-w-4xl mx-auto shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-purple-600" />
              <span>Formulario Oficial de Solicitud de Cambio (FOR-SGSST-CAM-001)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Conforme al Decreto 1072/2015 Art. 2.2.4.6.26, radique la modificación con al menos 15 días de anticipación para realizar la evaluación preliminar de riesgos.
            </p>
          </div>

          <form onSubmit={handleCreateMoc} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Título del Cambio *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej: Automatización de línea de empaque con brazos robóticos..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Categoría del Cambio *</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ChangeCategory)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500 bg-white font-semibold"
                >
                  <option value="INTERNO">Interno (Procesos, Maquinaria, Locativo, Personal)</option>
                  <option value="EXTERNO">Externo (Leyes, Tecnologías, Pandemias, Contratistas)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Fuente / Origen *</label>
                <select
                  value={newSourceType}
                  onChange={(e) => setNewSourceType(e.target.value as ChangeSourceType)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500 bg-white"
                >
                  <option value="MAQUINARIA_EQUIPOS">Maquinaria, Equipos o Herramientas</option>
                  <option value="INSTALACIONES_LOCATIVAS">Instalaciones Locativas / Obras Civiles</option>
                  <option value="NUEVO_PROCESO">Nuevo Proceso de Trabajo</option>
                  <option value="METODO_TRABAJO">Cambio en Métodos o Turnos</option>
                  <option value="CAMBIO_ORGANIZACIONAL">Cambio Organizacional / Reestructuración</option>
                  <option value="CARGOS_CRITICOS">Personal en Cargos Críticos</option>
                  <option value="NUEVA_LEGISLACION">Nueva Legislación / Norma Legal</option>
                  <option value="AVANCE_TECNOLOGICO">Avance Tecnológico / Software</option>
                  <option value="PROVEEDORES_CRITICOS">Proveedores o Contratistas Críticos (PESV)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Área o Sede Afectada *</label>
                <input
                  type="text"
                  required
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="Ej: Bodega 2, Planta de Ensamble, Flota PESV..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fecha Estimada de Entrada en Vigencia *</label>
                <input
                  type="date"
                  required
                  value={newTargetDate}
                  onChange={(e) => setNewTargetDate(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nombre del Solicitante *</label>
                <input
                  type="text"
                  required
                  value={newRequester}
                  onChange={(e) => setNewRequester(e.target.value)}
                  placeholder="Ej: Ing. Pedro Nel Ospina"
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cargo del Solicitante *</label>
                <input
                  type="text"
                  required
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="Ej: Jefe de Mantenimiento / Supervisor de Bodega"
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Descripción Detallada del Cambio *</label>
                <textarea
                  required
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describa el alcance técnico del cambio, qué se va a sustituir o implementar y quiénes intervendrán..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Justificación Operativa / Motivo del Cambio *</label>
                <textarea
                  required
                  rows={2}
                  value={newJustification}
                  onChange={(e) => setNewJustification(e.target.value)}
                  placeholder="Explique las razones de eficiencia, seguridad, cumplimiento legal o actualización que motivan este cambio..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Riesgo Inherente Estimado Pre-Controles</label>
                <select
                  value={newInherentRisk}
                  onChange={(e) => setNewInherentRisk(e.target.value as ChangeRiskLevel)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500 bg-white"
                >
                  <option value="I_NO_ACEPTABLE">Nivel I - No Aceptable (Peligro Crítico)</option>
                  <option value="II_ACEPTABLE_CONTROL">Nivel II - Aceptable con Control Específico</option>
                  <option value="III_MEJORABLE">Nivel III - Mejorable</option>
                  <option value="IV_ACEPTABLE">Nivel IV - Aceptable</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Riesgo Residual Esperado con Controles</label>
                <select
                  value={newResidualRisk}
                  onChange={(e) => setNewResidualRisk(e.target.value as ChangeRiskLevel)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2.5 focus:outline-none focus:border-purple-500 bg-white"
                >
                  <option value="II_ACEPTABLE_CONTROL">Nivel II - Aceptable con Control Específico</option>
                  <option value="III_MEJORABLE">Nivel III - Mejorable</option>
                  <option value="IV_ACEPTABLE">Nivel IV - Aceptable</option>
                </select>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab('RECORDS')}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                Radicar Solicitud MOC
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: MATRIZ DE PELIGROS PRE-CAMBIO (GTC-45)                             */}
      {/* ========================================================================= */}
      {activeTab === 'HAZARDS' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-purple-600" />
                <span>Identificación de Peligros y Evaluación Pre-Cambio (Metodología GTC-45)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Evaluaciones de peligros emergentes asociadas a cada solicitud de cambio con jerarquía de controles.
              </p>
            </div>

            <button
              onClick={() => {
                if (changeManagementRecords.length > 0) {
                  setTargetMocForHazard(changeManagementRecords[0].id);
                  setIsHazardModalOpen(true);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Agregar Peligro Pre-Cambio</span>
            </button>
          </div>

          <div className="space-y-4">
            {changeManagementRecords.map(rec => (
              <div key={rec.id} className="glass-card p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-purple-700">{rec.code}</span>
                    <span className="text-xs font-bold text-slate-900">{rec.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(rec.status)}
                    <button
                      onClick={() => {
                        setTargetMocForHazard(rec.id);
                        setIsHazardModalOpen(true);
                      }}
                      className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Agregar Peligro</span>
                    </button>
                  </div>
                </div>

                {rec.hazardAssessments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    Sin peligros evaluados aún. Haga clic en &quot;Agregar Peligro&quot; para registrar la evaluación bajo GTC-45.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {rec.hazardAssessments.map(hz => (
                      <div key={hz.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{hz.hazardCategory}</span>
                          <span className="flex items-center gap-1">
                            {getRiskBadge(hz.inherentRisk)}
                          </span>
                        </div>

                        <p className="text-slate-700"><strong>Peligro:</strong> {hz.specificHazard}</p>
                        <p className="text-slate-600"><strong>Daño Potencial:</strong> {hz.potentialHarm}</p>
                        <p className="text-slate-600"><strong>Expuestos:</strong> {hz.exposedWorkersCount} trabajadores</p>

                        <div className="pt-1 border-t border-slate-200/80 space-y-1 text-[11px]">
                          <strong className="text-slate-700 block">Jerarquía de Controles Aplicados:</strong>
                          {hz.hierarchyControls.engineering && (
                            <p className="text-slate-600"><span className="font-semibold text-blue-700">Ingeniería:</span> {hz.hierarchyControls.engineering}</p>
                          )}
                          {hz.hierarchyControls.administrative && (
                            <p className="text-slate-600"><span className="font-semibold text-amber-700">Administrativo:</span> {hz.hierarchyControls.administrative}</p>
                          )}
                          {hz.hierarchyControls.epp && (
                            <p className="text-slate-600"><span className="font-semibold text-emerald-700">EPP:</span> {hz.hierarchyControls.epp}</p>
                          )}
                        </div>

                        <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                          <span>Riesgo Residual: {getRiskBadge(hz.residualRisk)}</span>
                          {hz.requiresIpecUpdate && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">Actualiza IPEC</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: CONCEPTO TÉCNICO VINCULANTE DEL COPASST                            */}
      {/* ========================================================================= */}
      {activeTab === 'COPASST' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-600" />
                <span>Consulta Obligatoria y Concepto del COPASST (Decreto 1072 Art. 2.2.4.6.26 Parágrafo)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                El Comité Paritario de SST debe deliberar en acta y emitir concepto técnico previo a la implementación de los cambios.
              </p>
            </div>

            <button
              onClick={() => {
                if (changeManagementRecords.length > 0) {
                  setTargetMocForCopasst(changeManagementRecords[0].id);
                  setIsCopasstModalOpen(true);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>Emitir Concepto del COPASST</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {changeManagementRecords.map(rec => (
              <div key={rec.id} className="glass-card p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-purple-700">{rec.code}</span>
                    <span className="text-xs font-bold text-slate-900 truncate max-w-[220px]">{rec.title}</span>
                  </div>
                  {getStatusBadge(rec.status)}
                </div>

                {rec.copasstConcept ? (
                  <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-900">{rec.copasstConcept.actaNumber}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {rec.copasstConcept.verdict.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <p className="text-slate-700 text-[11px] leading-relaxed">
                      <strong>Recomendaciones:</strong> {rec.copasstConcept.recommendations}
                    </p>

                    <div className="pt-2 border-t border-indigo-200/80 flex items-center justify-between text-[11px] text-slate-600">
                      <span>Presidente: <strong>{rec.copasstConcept.presidentName}</strong> ✓</span>
                      <span>Secretaria: <strong>{rec.copasstConcept.secretaryName}</strong> ✓</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-center space-y-2">
                    <p className="text-xs text-amber-800 font-semibold">Pendiente de evaluación en reunión ordinaria del COPASST</p>
                    <button
                      onClick={() => {
                        setTargetMocForCopasst(rec.id);
                        setIsCopasstModalOpen(true);
                      }}
                      className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      Registrar Acta y Concepto
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: PLAN DE ACCIÓN Y TRANSICIÓN SEGURA                                 */}
      {/* ========================================================================= */}
      {activeTab === 'TRANSITION' && (
        <div className="space-y-4">
          <div className="glass-card p-4 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-purple-600" />
                <span>Planes de Transición Previa a la Puesta en Marcha</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tareas de adecuación obligatorias: capacitaciones, actualización de POEs, pruebas de ingeniería y señalización.
              </p>
            </div>

            <button
              onClick={() => {
                if (changeManagementRecords.length > 0) {
                  setTargetMocForTransition(changeManagementRecords[0].id);
                  setIsTransitionModalOpen(true);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Agregar Tarea de Transición</span>
            </button>
          </div>

          <div className="space-y-4">
            {changeManagementRecords.map(rec => (
              <div key={rec.id} className="glass-card p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-purple-700">{rec.code}</span>
                    <span className="text-xs font-bold text-slate-900">{rec.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(rec.status)}
                    <button
                      onClick={() => {
                        setTargetMocForTransition(rec.id);
                        setIsTransitionModalOpen(true);
                      }}
                      className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Agregar Tarea</span>
                    </button>
                  </div>
                </div>

                {rec.transitionPlan.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    No hay tareas en el plan de transición para este cambio.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {rec.transitionPlan.map(task => (
                      <div key={task.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={task.status === 'COMPLETADA'}
                            onChange={() => toggleTransitionActionItem(rec.id, task.id, task.status === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA')}
                            className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                          />
                          <div>
                            <p className={`font-semibold ${task.status === 'COMPLETADA' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                              {task.description}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Tipo: <strong>{task.category}</strong> • Resp: {task.responsible} • Límite: {task.deadline}
                              {task.evidenceRef && <span className="ml-2 text-purple-600">[{task.evidenceRef}]</span>}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {task.status === 'COMPLETADA' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Completada</span>
                          ) : task.status === 'EN_PROGRESO' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">En progreso</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">Pendiente</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: PROCEDIMIENTO REGULATORIO EDITABLE (18 SECCIONES)                  */}
      {/* ========================================================================= */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Header Card */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                  {changeProcedure.code}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                  {changeProcedure.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Versión: {changeProcedure.version} • Vigencia: {changeProcedure.effectiveDate} • Próxima Revisión: {changeProcedure.reviewDate}
                </p>
              </div>

              <button
                onClick={() => registerChangeInRepository()}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <FolderArchive className="w-4 h-4" />
                <span>Archivar en Repositorio 20 Años</span>
              </button>
            </div>

            {/* Tripartite Digital Signatures */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Gerencia General</span>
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

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Líder SG-SST</span>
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

              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Comité Paritario (COPASST)</span>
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
                    Firmar como COPASST
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 18 Regulatory Sections */}
          <div className="space-y-4">
            {changeProcedure.sections.map(section => (
              <div key={section.number} className="glass-card p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="font-extrabold text-slate-900 text-xs tracking-wider uppercase flex items-center gap-2">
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
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 transition-colors cursor-pointer"
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setEditingSectionNumber(null)}
                          className="px-2 py-1 rounded border border-slate-300 text-slate-600 font-semibold text-[11px] hover:bg-slate-50 transition-colors cursor-pointer"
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
                          title="Restablecer texto original"
                        >
                          Restablecer
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {editingSectionNumber === section.number ? (
                  <textarea
                    rows={6}
                    value={editingSectionContent}
                    onChange={(e) => setEditingSectionContent(e.target.value)}
                    className="w-full text-xs font-mono p-3 rounded-lg border border-purple-300 focus:outline-none focus:border-purple-600"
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
      )}

      {/* ========================================================================= */}
      {/* MODAL: EXPEDIENTE COMPLETO MOC (DETAIL VIEW)                              */}
      {/* ========================================================================= */}
      {selectedMoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded">
                    {selectedMoc.code}
                  </span>
                  {getStatusBadge(selectedMoc.status)}
                  {getRiskBadge(selectedMoc.overallInherentRisk)}
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mt-1">{selectedMoc.title}</h3>
                <p className="text-xs text-slate-500">
                  Solicitado por: {selectedMoc.requesterName} ({selectedMoc.requesterRole}) • Área: {selectedMoc.areaAffected}
                </p>
              </div>
              <button
                onClick={() => setSelectedMoc(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Description & Justification */}
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-800 block">Descripción del Cambio:</strong>
                <p className="text-slate-700 leading-relaxed">{selectedMoc.description}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <strong className="text-slate-800 block">Justificación Técnica / Legal:</strong>
                <p className="text-slate-700 leading-relaxed">{selectedMoc.justification}</p>
              </div>
            </div>

            {/* Pre-Change Hazard Assessments */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-purple-600" />
                  <span>Peligros Evaluados Pre-Cambio ({selectedMoc.hazardAssessments.length})</span>
                </h4>
                <button
                  onClick={() => {
                    setTargetMocForHazard(selectedMoc.id);
                    setIsHazardModalOpen(true);
                  }}
                  className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Agregar Peligro</span>
                </button>
              </div>

              <div className="space-y-2">
                {selectedMoc.hazardAssessments.map(hz => (
                  <div key={hz.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">{hz.hazardCategory}: {hz.specificHazard}</span>
                      {getRiskBadge(hz.inherentRisk)}
                    </div>
                    <p className="text-slate-600 text-[11px]">{hz.potentialHarm}</p>
                    <div className="text-[11px] text-slate-500 pt-1">
                      Residual: {getRiskBadge(hz.residualRisk)} • Expuestos: {hz.exposedWorkersCount}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* COPASST Concept */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Concepto del COPASST</span>
                </h4>
                {!selectedMoc.copasstConcept && (
                  <button
                    onClick={() => {
                      setTargetMocForCopasst(selectedMoc.id);
                      setIsCopasstModalOpen(true);
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Emitir Concepto</span>
                  </button>
                )}
              </div>

              {selectedMoc.copasstConcept ? (
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-900">{selectedMoc.copasstConcept.actaNumber}</span>
                    <span className="text-[11px] font-bold text-emerald-700">{selectedMoc.copasstConcept.verdict}</span>
                  </div>
                  <p className="text-slate-700 text-[11px]">{selectedMoc.copasstConcept.recommendations}</p>
                  <p className="text-[10px] text-slate-500 pt-1">
                    Firmado por Presidente ({selectedMoc.copasstConcept.presidentName}) y Secretaria ({selectedMoc.copasstConcept.secretaryName})
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">Pendiente de deliberación y emisión de concepto en acta.</p>
              )}
            </div>

            {/* Transition Plan */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-purple-600" />
                  <span>Plan de Transición ({selectedMoc.transitionPlan.length} tareas)</span>
                </h4>
                <button
                  onClick={() => {
                    setTargetMocForTransition(selectedMoc.id);
                    setIsTransitionModalOpen(true);
                  }}
                  className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Agregar Tarea</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {selectedMoc.transitionPlan.map(t => (
                  <div key={t.id} className="py-2 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={t.status === 'COMPLETADA'}
                        onChange={() => toggleTransitionActionItem(selectedMoc.id, t.id, t.status === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA')}
                        className="rounded text-purple-600 cursor-pointer"
                      />
                      <span className={t.status === 'COMPLETADA' ? 'line-through text-slate-400' : 'text-slate-800'}>
                        {t.description}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">{t.deadline}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Post Verification */}
            {selectedMoc.postVerification && (
              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs space-y-1">
                <strong className="text-teal-900 block">Verificación Post-Implementación:</strong>
                <p className="text-slate-700">Inspector: {selectedMoc.postVerification.inspector} ({selectedMoc.postVerification.verificationDate})</p>
                <p className="text-slate-700">Efectividad: <strong>{selectedMoc.postVerification.effectivenessScore}%</strong> • Incidentes: {selectedMoc.postVerification.incidentsReported}</p>
                <p className="text-[11px] text-slate-600">{selectedMoc.postVerification.closingNotes}</p>
              </div>
            )}

            {/* Signatures & Actions Footer */}
            <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {!selectedMoc.signatures.managerSigned ? (
                  <button
                    onClick={() => signChangeRequest(selectedMoc.id, 'MANAGER')}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Firma Gerencia General
                  </button>
                ) : (
                  <span className="text-xs font-bold text-emerald-700">✓ Gerencia Firmó</span>
                )}

                {!selectedMoc.signatures.sstLeaderSigned ? (
                  <button
                    onClick={() => signChangeRequest(selectedMoc.id, 'SST_LEADER')}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Firma Líder SST
                  </button>
                ) : (
                  <span className="text-xs font-bold text-emerald-700">✓ Líder SST Firmó</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!selectedMoc.postVerification && (
                  <button
                    onClick={() => {
                      setTargetMocForVerification(selectedMoc.id);
                      setIsVerificationModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Verificación Post
                  </button>
                )}

                <button
                  onClick={() => {
                    setTargetMocForAcpm(selectedMoc.id);
                    setIsAcpmModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Generar ACPM
                </button>

                <button
                  onClick={() => registerChangeInRepository(selectedMoc.id)}
                  className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>Archivar 20 Años</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: AGREGAR PELIGRO PRE-CAMBIO                                         */}
      {/* ========================================================================= */}
      {isHazardModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-purple-600" />
                <span>Evaluación Previa de Peligro (GTC-45)</span>
              </h3>
              <button onClick={() => setIsHazardModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddHazardSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Categoría de Peligro *</label>
                <select
                  value={hazardCategory}
                  onChange={(e) => setHazardCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                >
                  <option value="Seguridad - Mecánico">Seguridad - Mecánico (Atrapamiento, cortes, caída de objetos)</option>
                  <option value="Seguridad - Eléctrico">Seguridad - Eléctrico (Alta/baja tensión, arco eléctrico)</option>
                  <option value="Seguridad - Locativo">Seguridad - Locativo (Superficies, pasillos, demoliciones)</option>
                  <option value="Seguridad - Trabajo en Alturas">Seguridad - Trabajo en Alturas (&gt;2.0m, caídas)</option>
                  <option value="Higiénico - Químico">Higiénico - Químico (Material particulado, vapores, FDS)</option>
                  <option value="Higiénico - Físico">Higiénico - Físico (Ruido, vibraciones, iluminación)</option>
                  <option value="Biomecánico">Biomecánico (Cargas, posturas forzadas, movimientos repetitivos)</option>
                  <option value="Psicosocial / Tecnológico">Psicosocial / Tecnológico (Resistencia, fatiga cognitiva)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Peligro Específico Introducido *</label>
                <input
                  type="text"
                  required
                  value={specificHazard}
                  onChange={(e) => setSpecificHazard(e.target.value)}
                  placeholder="Ej: Caída de carga en suspensión sobre pasillo de tránsito..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Daño Potencial a la Salud / Integridad *</label>
                <input
                  type="text"
                  required
                  value={potentialHarm}
                  onChange={(e) => setPotentialHarm(e.target.value)}
                  placeholder="Ej: Aplastamiento, politraumatismo severo o fatalidad..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Trabajadores Expuestos</label>
                  <input
                    type="number"
                    min={1}
                    value={exposedWorkers}
                    onChange={(e) => setExposedWorkers(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Riesgo Inherente</label>
                  <select
                    value={hazardInherentRisk}
                    onChange={(e) => setHazardInherentRisk(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                  >
                    <option value="I_NO_ACEPTABLE">Nivel I (No Aceptable)</option>
                    <option value="II_ACEPTABLE_CONTROL">Nivel II (Aceptable c/ Control)</option>
                    <option value="III_MEJORABLE">Nivel III (Mejorable)</option>
                    <option value="IV_ACEPTABLE">Nivel IV (Aceptable)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Control de Ingeniería Propuesto</label>
                <input
                  type="text"
                  value={ctrlEngineering}
                  onChange={(e) => setCtrlEngineering(e.target.value)}
                  placeholder="Ej: Cortina láser óptica, cerramiento físico o parada de emergencia..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Control Administrativo / Capacitación</label>
                <input
                  type="text"
                  value={ctrlAdmin}
                  onChange={(e) => setCtrlAdmin(e.target.value)}
                  placeholder="Ej: POE estandarizado, certificación de operarios y señalización..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Equipos de Protección Personal (EPP)</label>
                <input
                  type="text"
                  value={ctrlEpp}
                  onChange={(e) => setCtrlEpp(e.target.value)}
                  placeholder="Ej: Casco tipo II, calzado dieléctrico, arnés certificado ANSI..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Riesgo Residual con Controles</label>
                  <select
                    value={hazardResidualRisk}
                    onChange={(e) => setHazardResidualRisk(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                  >
                    <option value="II_ACEPTABLE_CONTROL">Nivel II (Aceptable c/ Control)</option>
                    <option value="III_MEJORABLE">Nivel III (Mejorable)</option>
                    <option value="IV_ACEPTABLE">Nivel IV (Aceptable)</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end space-y-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reqIpec}
                      onChange={(e) => setReqIpec(e.target.checked)}
                      className="rounded text-purple-600"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">Obliga actualizar IPEC</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reqAnnualPlan}
                      onChange={(e) => setReqAnnualPlan(e.target.checked)}
                      className="rounded text-purple-600"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">Actualiza Plan Anual</span>
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsHazardModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer"
                >
                  Guardar Evaluación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EMITIR CONCEPTO COPASST                                            */}
      {/* ========================================================================= */}
      {isCopasstModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Concepto Técnico del COPASST</span>
              </h3>
              <button onClick={() => setIsCopasstModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCopasstSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Número de Acta de Reunión *</label>
                <input
                  type="text"
                  required
                  value={copasstActa}
                  onChange={(e) => setCopasstActa(e.target.value)}
                  placeholder="Ej: Acta Ordinaria No. 04-2026"
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Fecha de Sesión *</label>
                <input
                  type="date"
                  required
                  value={copasstMeetingDate}
                  onChange={(e) => setCopasstMeetingDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Veredicto del Comité *</label>
                <select
                  value={copasstVerdict}
                  onChange={(e) => setCopasstVerdict(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-300 p-2 bg-white font-semibold"
                >
                  <option value="FAVORABLE_SIN_OBSERVACIONES">Favorable Sin Observaciones</option>
                  <option value="FAVORABLE_CON_RECOMENDACIONES">Favorable Con Recomendaciones</option>
                  <option value="REQUIERE_AJUSTES_PREVIOS">Requiere Ajustes Previos</option>
                  <option value="DESFAVORABLE">Desfavorable / No Viable</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Recomendaciones y Observaciones *</label>
                <textarea
                  required
                  rows={3}
                  value={copasstRecommendations}
                  onChange={(e) => setCopasstRecommendations(e.target.value)}
                  placeholder="Recomendaciones preventivas acordadas por el comité paritario..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Presidente COPASST</label>
                  <input
                    type="text"
                    value={copasstPresidentName}
                    onChange={(e) => setCopasstPresidentName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Secretaria COPASST</label>
                  <input
                    type="text"
                    value={copasstSecretaryName}
                    onChange={(e) => setCopasstSecretaryName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCopasstModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  Registrar Concepto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: AGREGAR TAREA DE TRANSICIÓN                                        */}
      {/* ========================================================================= */}
      {isTransitionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-purple-600" />
                <span>Nueva Tarea de Transición</span>
              </h3>
              <button onClick={() => setIsTransitionModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransitionSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción de la Tarea *</label>
                <textarea
                  required
                  rows={2}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Ej: Capacitación a 6 operarios en parada de emergencia y telemando..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Categoría</label>
                  <select
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                  >
                    <option value="CAPACITACION">Capacitación / Inducción</option>
                    <option value="POE_PROCEDIMIENTO">Procedimiento POE</option>
                    <option value="CONTROL_INGENIERIA">Control de Ingeniería</option>
                    <option value="SENALIZACION">Señalización / Demarcación</option>
                    <option value="EPP">Dotación EPP Especial</option>
                    <option value="MEDICO">Examen Médico / Aptitud</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha Límite</label>
                  <input
                    type="date"
                    required
                    value={taskDeadline}
                    onChange={(e) => setTaskDeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Responsable</label>
                <input
                  type="text"
                  required
                  value={taskResponsible}
                  onChange={(e) => setTaskResponsible(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Referencia Documental / Evidencia</label>
                <input
                  type="text"
                  value={taskEvidenceRef}
                  onChange={(e) => setTaskEvidenceRef(e.target.value)}
                  placeholder="Ej: ACTA-CAPACITACION-TELEMANDO.pdf"
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTransitionModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold cursor-pointer"
                >
                  Agregar Tarea
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: VERIFICACIÓN POST-IMPLEMENTACIÓN                                   */}
      {/* ========================================================================= */}
      {isVerificationModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>Verificación Post-Implementación y Cierre</span>
              </h3>
              <button onClick={() => setIsVerificationModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVerificationSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha Inspección</label>
                  <input
                    type="date"
                    required
                    value={verifDate}
                    onChange={(e) => setVerifDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Efectividad (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={verifScore}
                    onChange={(e) => setVerifScore(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Incidentes Reportados</label>
                <input
                  type="number"
                  min={0}
                  value={verifIncidents}
                  onChange={(e) => setVerifIncidents(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Desviaciones Observadas</label>
                <textarea
                  rows={2}
                  value={verifDeviations}
                  onChange={(e) => setVerifDeviations(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notas de Cierre Definitivo</label>
                <textarea
                  rows={2}
                  value={verifNotes}
                  onChange={(e) => setVerifNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifIpecUpdated}
                    onChange={(e) => setVerifIpecUpdated(e.target.checked)}
                    className="rounded text-teal-600"
                  />
                  <span className="font-semibold text-slate-700">Matriz de Peligros IPEC actualizada formalmente</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifAnnualPlanUpdated}
                    onChange={(e) => setVerifAnnualPlanUpdated(e.target.checked)}
                    className="rounded text-teal-600"
                  />
                  <span className="font-semibold text-slate-700">Plan de Trabajo Anual en SST actualizado</span>
                </label>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsVerificationModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  Guardar y Cerrar Cambio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DISPARAR ACCIÓN CORRECTIVA (ACPM)                                  */}
      {/* ========================================================================= */}
      {isAcpmModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Generar Acción Correctiva / Preventiva (ACPM)</span>
              </h3>
              <button onClick={() => setIsAcpmModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAcpmSubmit} className="space-y-3 text-xs">
              <p className="text-slate-500 text-[11px]">
                Se creará una acción en el módulo central de ACPM vinculada al cambio para corregir desvíos o fallas detectadas en los controles.
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descripción de la Acción Correctiva *</label>
                <textarea
                  required
                  rows={3}
                  value={acpmDescription}
                  onChange={(e) => setAcpmDescription(e.target.value)}
                  placeholder="Detalle la medida correctiva para subsanar la falla de control o incidente..."
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Prioridad</label>
                  <select
                    value={acpmPriority}
                    onChange={(e) => setAcpmPriority(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-300 p-2 bg-white"
                  >
                    <option value="ALTA">Alta</option>
                    <option value="CRITICA">Crítica</option>
                    <option value="MEDIA">Media</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha Límite</label>
                  <input
                    type="date"
                    required
                    value={acpmDueDate}
                    onChange={(e) => setAcpmDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Responsable</label>
                <input
                  type="text"
                  required
                  value={acpmResponsible}
                  onChange={(e) => setAcpmResponsible(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAcpmModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Vincular y Abrir ACPM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
