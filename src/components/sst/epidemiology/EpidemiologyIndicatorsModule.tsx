// src/components/sst/epidemiology/EpidemiologyIndicatorsModule.tsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import {
  EpidemiologicalSurveillanceProgram,
  PveRiskCategory,
  PveMeasureType,
  PveStructuredDocumentSections
} from '@/types/epidemiology-indicators';
import {
  buildSuggestedPveSections,
  buildSuggestedPveActivities,
  resolvePveSections
} from '@/lib/pve-templates';
import {
  printPveReportPdf,
  printEpidemiologyProcedurePdf
} from './epidemiologyPdfHelper';
import {
  getStoredSociodemographicResponses,
  computeSociodemographicMetrics,
  printSociodemographicProfilePdf
} from '@/lib/sociodemographic-storage';
import {
  Activity,
  FileText,
  CheckCircle2,
  PlusCircle,
  FolderArchive,
  ShieldCheck,
  Stethoscope,
  BarChart3,
  Users,
  Upload,
  Printer,
  Edit3,
  Trash2,
  X,
  ClipboardCheck,
  Sparkles,
  RotateCcw,
  Save,
  BookOpen,
  Scale,
  Wrench,
  Target,
  Layers,
  ExternalLink
} from 'lucide-react';

const RISK_CATEGORY_LABELS: Record<PveRiskCategory, string> = {
  BIOMECANICO: 'Biomecánico / Osteomuscular (DME)',
  FISICO_RUIDO: 'Físico - Conservación Auditiva (Ruido)',
  FISICO_ILUMINACION: 'Físico - Iluminación y Confort Visual',
  PSICOSOCIAL: 'Riesgo Psicosocial (Res. 2764/22)',
  QUIMICO: 'Riesgo Químico / Toxicológico (SGA)',
  BIOLOGICO: 'Riesgo Biológico',
  VISUAL: 'Salud Visual Ocupacional',
  CARDIOVASCULAR_METABOLICO: 'Riesgo Cardiovascular y Metabólico',
  VOZ: 'Conservación de la Voz',
  OTRO: 'Otro Peligro Prioritario'
};

const MEASURE_TYPE_LABELS: Record<PveMeasureType, string> = {
  ADMINISTRATIVA_CAPACITACION: 'Capacitación / Medida Administrativa',
  INSPECCION_PUESTO_TRABAJO: 'Inspección / Estudio Puesto de Trabajo',
  SEGUIMIENTO_EXAMENES_MEDICOS: 'Seguimiento Exámenes Médicos',
  CONTROL_INGENIERIA_AMBIENTAL: 'Control de Ingeniería / Medición Ambiental',
  INTERVENCION_PSICOSOCIAL: 'Intervención Psicosocial',
  OTRA: 'Otra Medida Preventiva'
};

const PVE_SECTION_META: Array<{
  key: keyof PveStructuredDocumentSections;
  number: number;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'objectives',
    number: 1,
    title: 'Objetivos',
    subtitle: 'Objetivo general y objetivos específicos del PVE'
  },
  {
    key: 'scope',
    number: 2,
    title: 'Alcance',
    subtitle: 'Procesos, sedes, áreas y cobertura de trabajadores'
  },
  {
    key: 'responsibilities',
    number: 3,
    title: 'Responsabilidades',
    subtitle: 'Empleador, Responsable SG-SST, Médico Ocupacional / IPS, ARL, COPASST y Trabajadores'
  },
  {
    key: 'legalFramework',
    number: 4,
    title: 'Marco legal (normatividad legal vigente relacionada)',
    subtitle: 'Leyes, decretos, resoluciones y guías GATISO aplicables al riesgo'
  },
  {
    key: 'conceptualFramework',
    number: 5,
    title: 'Marco conceptual',
    subtitle: 'Definiciones técnicas, clínicas y epidemiológicas del factor de riesgo'
  },
  {
    key: 'methodology',
    number: 6,
    title: 'Metodología que se va a emplear',
    subtitle: 'Desarrollo bajo ciclo PHVA (Planear, Hacer, Verificar y Actuar)'
  },
  {
    key: 'targetPopulationCharacteristics',
    number: 7,
    title: 'Características de la población objeto de estudio',
    subtitle: 'Cargos expuestos, número de trabajadores y categorización epidemiológica'
  },
  {
    key: 'allocatedResources',
    number: 8,
    title: 'Recursos destinados para el PVE',
    subtitle: 'Recursos humanos, técnicos, locativos y financieros asignados'
  },
  {
    key: 'programEvaluation',
    number: 9,
    title: 'Evaluación del PVE',
    subtitle: 'Indicadores de cobertura, cumplimiento de actividades e impacto/morbilidad'
  }
];

export const EpidemiologyIndicatorsModule: React.FC = () => {
  const {
    organization,
    workers,
    epidemiologyGlobalState,
    occupationalHealthState,
    hazardsGlobalState,
    updateHealthDiagnostic,
    addPveProgram,
    updatePveProgram,
    deletePveProgram,
    addPveActivity,
    updatePveActivity,
    addPveEvolutionRecord,
    updateSociodemographicPdf,
    registerEpidemiologyInRepository,
    linkModuleActivityToAnnualPlan,
    showNotification,
    setActiveTab,
    sstResponsible
  } = useApp();

  const sociodemoSummary = useMemo(() => {
    const stored = getStoredSociodemographicResponses(organization.nit);
    return computeSociodemographicMetrics(workers, stored);
  }, [workers, organization.nit]);

  const openWorkersSociodemographicTab = () => {
    try {
      sessionStorage.setItem('agae_workers_subtab', 'SOCIODEMOGRAPHIC');
      window.dispatchEvent(new Event('agae-workers-subtab'));
    } catch {
      // ignore
    }
    setActiveTab('workers');
  };

  const { defaultSstLeader } = useMasterWorkerDefaults();

  const pvePrograms = useMemo(
    () => epidemiologyGlobalState.pvePrograms || [],
    [epidemiologyGlobalState.pvePrograms]
  );

  const activePrograms = useMemo(
    () => pvePrograms.filter((p) => p.status !== 'INACTIVO'),
    [pvePrograms]
  );

  const healthDiag = occupationalHealthState.diagnostic;
  const medicalExams = occupationalHealthState.exams || [];
  const companyHazards = hazardsGlobalState.hazards || [];

  // Vista activa: 'PVE_WORKSPACE' (por defecto, práctico y directo) o 'DIAGNOSTICO'
  const [viewMode, setViewMode] = useState<'PVE_WORKSPACE' | 'DIAGNOSTICO'>('PVE_WORKSPACE');
  const [selectedProgramId, setSelectedProgramId] = useState<string>(pvePrograms[0]?.id || '');

  useEffect(() => {
    if (!selectedProgramId && pvePrograms.length > 0) {
      setSelectedProgramId(pvePrograms[0].id);
    } else if (selectedProgramId && !pvePrograms.some((p) => p.id === selectedProgramId)) {
      setSelectedProgramId(pvePrograms[0]?.id || '');
    }
  }, [pvePrograms, selectedProgramId]);

  const selectedProgram = useMemo(
    () => pvePrograms.find((p) => p.id === selectedProgramId) || pvePrograms[0] || null,
    [pvePrograms, selectedProgramId]
  );

  // Distribución sociodemográfica real desde Base Maestra
  const workerDemographics = useMemo(() => {
    const activeWorkers = workers.filter((w) => w.status === 'ACTIVO');
    const totalActive = activeWorkers.length || organization.employeeCount || 15;
    const evaluatedIds = new Set(medicalExams.map((e) => e.workerId || e.documentNumber));
    const evaluatedCount =
      evaluatedIds.size > 0
        ? evaluatedIds.size
        : Math.min(totalActive, healthDiag.totalEvaluatedWorkers || totalActive);
    const coveragePct =
      totalActive > 0 ? Math.min(100, Math.round((evaluatedCount / totalActive) * 100)) : 0;

    const rolesSet = Array.from(
      new Set(activeWorkers.map((w) => w.position).filter(Boolean))
    );

    return {
      totalActive,
      evaluatedCount,
      coveragePct,
      rolesSummary:
        rolesSet.length > 0
          ? rolesSet.slice(0, 6).join(', ')
          : 'Personal operativo y administrativo expuesto'
    };
  }, [workers, organization.employeeCount, medicalExams, healthDiag.totalEvaluatedWorkers]);

  // Peligros prioritarios reales detectados en la Matriz GTC 45
  const priorityHazardsDetected = useMemo(() => {
    return companyHazards.filter(
      (h) =>
        h.riskInterpretation === 'I' ||
        h.riskInterpretation === 'II' ||
        ['BIOMECANICO', 'FISICO', 'PSICOSOCIAL', 'QUIMICO', 'BIOLOGICO'].includes(h.classification)
    );
  }, [companyHazards]);

  // =======================================================================
  // EDICIÓN PRÁCTICA DE LOS 9 CAPÍTULOS DEL PVE SELECCIONADO
  // =======================================================================
  const [editableSections, setEditableSections] = useState<PveStructuredDocumentSections | null>(null);
  const [editingHeader, setEditingHeader] = useState(false);
  const [headerName, setHeaderName] = useState('');
  const [headerResponsible, setHeaderResponsible] = useState('');
  const [headerTargetRoles, setHeaderTargetRoles] = useState('');
  const [headerTargetCount, setHeaderTargetCount] = useState(15);
  const [headerCoveredCount, setHeaderCoveredCount] = useState(15);
  const [headerStatus, setHeaderStatus] = useState<'ACTIVO' | 'EN_DISENO' | 'INACTIVO'>('ACTIVO');

  useEffect(() => {
    if (selectedProgram) {
      setEditableSections(resolvePveSections(selectedProgram, organization.name));
      setHeaderName(selectedProgram.name);
      setHeaderResponsible(selectedProgram.responsible);
      setHeaderTargetRoles((selectedProgram.targetPopulationRoles || []).join(', '));
      setHeaderTargetCount(selectedProgram.targetWorkersCount || workerDemographics.totalActive);
      setHeaderCoveredCount(selectedProgram.coveredWorkersCount || 0);
      setHeaderStatus(selectedProgram.status);
      setEditingHeader(false);
    } else {
      setEditableSections(null);
    }
  }, [selectedProgram, organization.name, workerDemographics.totalActive]);

  const handleSavePveChanges = () => {
    if (!selectedProgram || !editableSections) return;
    const rolesArr = headerTargetRoles
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    updatePveProgram(selectedProgram.id, {
      name: headerName.trim() || selectedProgram.name,
      responsible: headerResponsible || selectedProgram.responsible,
      targetPopulationRoles: rolesArr.length > 0 ? rolesArr : selectedProgram.targetPopulationRoles,
      targetWorkersCount: Number(headerTargetCount) || 1,
      coveredWorkersCount: Number(headerCoveredCount) || 0,
      status: headerStatus,
      objective: editableSections.objectives.split('\n')[1] || editableSections.objectives.slice(0, 260),
      pveSections: editableSections
    });
    setEditingHeader(false);
    showNotification('Plantilla y contenido del PVE guardados correctamente');
  };

  const handleRestoreSuggestedTemplate = () => {
    if (!selectedProgram) return;
    const fresh = buildSuggestedPveSections({
      category: selectedProgram.riskCategory,
      orgName: organization.name,
      hazardSummary: selectedProgram.priorityHazardSummary,
      targetRoles: headerTargetRoles || (selectedProgram.targetPopulationRoles || []).join(', '),
      targetWorkersCount: Number(headerTargetCount) || selectedProgram.targetWorkersCount,
      coveredWorkersCount: Number(headerCoveredCount) || selectedProgram.coveredWorkersCount,
      responsible: headerResponsible || selectedProgram.responsible
    });
    setEditableSections(fresh);
    updatePveProgram(selectedProgram.id, {
      pveSections: fresh
    });
    showNotification('Se aplicó la plantilla técnica sugerida con los 9 capítulos completos del PVE');
  };

  const handleLoadSuggestedActivitiesForSelected = () => {
    if (!selectedProgram) return;
    const suggested = buildSuggestedPveActivities({
      programId: selectedProgram.id,
      category: selectedProgram.riskCategory,
      responsible: selectedProgram.responsible || defaultSstLeader,
      targetWorkersCount: selectedProgram.targetWorkersCount || workerDemographics.totalActive,
      linkedHazardId: selectedProgram.linkedHazardIds?.[0]
    });
    suggested.forEach((act) => {
      addPveActivity(selectedProgram.id, {
        title: act.title,
        measureType: act.measureType,
        interventionDescription: act.interventionDescription,
        scheduledDate: act.scheduledDate,
        responsible: act.responsible,
        coveredWorkersCount: act.coveredWorkersCount,
        status: 'PENDIENTE',
        linkedHazardId: act.linkedHazardId
      });
    });
    showNotification('Actividades base sugeridas cargadas en el PVE');
  };

  // =======================================================================
  // CREACIÓN RÁPIDA EN 1 CLIC DE PVE CON PLANTILLA COMPLETA SEGÚN EL RIESGO
  // =======================================================================
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<PveRiskCategory>('BIOMECANICO');
  const [newName, setNewName] = useState('Programa de Vigilancia Epidemiológica Biomecánico (DME)');
  const [newHazardSummary, setNewHazardSummary] = useState(
    'Posturas prolongadas, movimientos repetitivos y manipulación de cargas'
  );
  const [newTargetRoles, setNewTargetRoles] = useState(workerDemographics.rolesSummary);
  const [newTargetCount, setNewTargetCount] = useState<number>(workerDemographics.totalActive);
  const [newCoveredCount, setNewCoveredCount] = useState<number>(workerDemographics.evaluatedCount);
  const [newResponsible, setNewResponsible] = useState(defaultSstLeader);
  const [newLinkedHazardId, setNewLinkedHazardId] = useState<string>('');
  const [newSectionsPreview, setNewSectionsPreview] = useState<PveStructuredDocumentSections>(() =>
    buildSuggestedPveSections({
      category: 'BIOMECANICO',
      orgName: organization.name,
      hazardSummary: 'Posturas prolongadas, movimientos repetitivos y manipulación de cargas',
      targetRoles: workerDemographics.rolesSummary,
      targetWorkersCount: workerDemographics.totalActive,
      coveredWorkersCount: workerDemographics.evaluatedCount,
      responsible: defaultSstLeader
    })
  );

  const applyTemplateToNewModal = (
    cat: PveRiskCategory,
    customHazardText?: string,
    customProgName?: string,
    hazardId?: string
  ) => {
    const defaultNames: Record<PveRiskCategory, string> = {
      BIOMECANICO: 'Programa de Vigilancia Epidemiológica Biomecánico (DME)',
      FISICO_RUIDO: 'Programa de Vigilancia Epidemiológica de Conservación Auditiva (Ruido)',
      FISICO_ILUMINACION: 'Programa de Vigilancia Epidemiológica de Iluminación y Confort Visual',
      PSICOSOCIAL: 'Programa de Vigilancia Epidemiológica de Riesgo Psicosocial',
      QUIMICO: 'Programa de Vigilancia Epidemiológica de Riesgo Químico',
      BIOLOGICO: 'Programa de Vigilancia Epidemiológica de Riesgo Biológico',
      VISUAL: 'Programa de Vigilancia Epidemiológica de Salud Visual',
      CARDIOVASCULAR_METABOLICO: 'Programa de Vigilancia Epidemiológica Cardiovascular y Metabólico',
      VOZ: 'Programa de Vigilancia Epidemiológica de Conservación de la Voz',
      OTRO: 'Programa de Vigilancia Epidemiológica Ocupacional'
    };

    const hazardText =
      customHazardText ||
      RISK_CATEGORY_LABELS[cat];
    const finalName = customProgName || defaultNames[cat];

    setNewCategory(cat);
    setNewName(finalName);
    setNewHazardSummary(hazardText);
    setNewLinkedHazardId(hazardId || '');
    const generated = buildSuggestedPveSections({
      category: cat,
      orgName: organization.name,
      hazardSummary: hazardText,
      targetRoles: newTargetRoles || workerDemographics.rolesSummary,
      targetWorkersCount: newTargetCount || workerDemographics.totalActive,
      coveredWorkersCount: newCoveredCount || workerDemographics.evaluatedCount,
      responsible: newResponsible || defaultSstLeader
    });
    setNewSectionsPreview(generated);
    setIsNewModalOpen(true);
  };

  const handleCreateProgramWithTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const rolesArr = newTargetRoles
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const tempProgId = `pve-${Date.now()}`;
    const initialActs = buildSuggestedPveActivities({
      programId: tempProgId,
      category: newCategory,
      responsible: newResponsible || defaultSstLeader,
      targetWorkersCount: Number(newTargetCount) || workerDemographics.totalActive,
      linkedHazardId: newLinkedHazardId || undefined
    });

    const examEmphasis =
      newCategory === 'FISICO_RUIDO'
        ? ['AUDIOMETRIA']
        : newCategory === 'VISUAL' || newCategory === 'FISICO_ILUMINACION'
        ? ['VISIOMETRIA']
        : newCategory === 'QUIMICO'
        ? ['ESPIROMETRIA', 'LABORATORIO_CLINICO']
        : ['OSTEOMUSCULAR'];

    addPveProgram({
      name: newName.trim(),
      riskCategory: newCategory,
      priorityHazardSummary: newHazardSummary.trim(),
      objective: newSectionsPreview.objectives,
      targetPopulationRoles: rolesArr.length > 0 ? rolesArr : ['Personal expuesto'],
      targetWorkersCount: Number(newTargetCount) || 1,
      coveredWorkersCount: Number(newCoveredCount) || 0,
      responsible: newResponsible || defaultSstLeader,
      status: 'ACTIVO',
      pveSections: newSectionsPreview,
      linkedHazardIds: newLinkedHazardId ? [newLinkedHazardId] : [],
      linkedExamEmphasis: examEmphasis,
      linkedHygieneIds: [],
      linkedAcpmIds: [],
      activities: initialActs,
      evolutionHistory: []
    });

    setIsNewModalOpen(false);
    setViewMode('PVE_WORKSPACE');
  };

  // =======================================================================
  // FORMULARIO RÁPIDO PARA AGREGAR ACTIVIDAD O EVALUACIÓN EN EL PVE ACTIVO
  // =======================================================================
  const [newActTitle, setNewActTitle] = useState('');
  const [newActType, setNewActType] = useState<PveMeasureType>('INSPECCION_PUESTO_TRABAJO');
  const [newActDate, setNewActDate] = useState(new Date().toISOString().slice(0, 10));

  const handleQuickAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgram || !newActTitle.trim()) return;
    addPveActivity(selectedProgram.id, {
      title: newActTitle.trim(),
      measureType: newActType,
      interventionDescription: `Actividad preventiva del ${selectedProgram.name}`,
      scheduledDate: newActDate,
      responsible: selectedProgram.responsible || defaultSstLeader,
      coveredWorkersCount: selectedProgram.targetWorkersCount || workerDemographics.totalActive,
      status: 'PENDIENTE'
    });
    if (pvePatLinkConfig.enabled && linkModuleActivityToAnnualPlan) {
      linkModuleActivityToAnnualPlan({
        config: {
          ...pvePatLinkConfig,
          startDate: newActDate || pvePatLinkConfig.startDate,
          responsibleName: pvePatLinkConfig.responsibleName || selectedProgram.responsible || defaultSstLeader
        },
        title: `PVE (${selectedProgram.code}): ${newActTitle.trim()}`,
        description: `Intervención de vigilancia epidemiológica (${MEASURE_TYPE_LABELS[newActType]}) del programa ${selectedProgram.name}.`,
        objective: selectedProgram.objective || `Ejecutar intervención del ${selectedProgram.name}`,
        category: 'MEDICINA_SALUD_PREVENCION',
        legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.24 y Res. 0312/19 Estándar 3.1.2',
        expectedEvidences: 'Registro de ejecución y soporte de intervención PVE.',
        originRecordId: `${selectedProgram.id}-${Date.now()}`,
        originRecordCode: selectedProgram.code,
        linkedModule: {
          code: 'EPIDEMIOLOGY',
          label: 'Vigilancia Epidemiológica (PVE)'
        }
      });
    }
    setNewActTitle('');
  };

  const [pvePatLinkConfig, setPvePatLinkConfig] = useState(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'TRIMESTRAL',
      targetGoal: '100% de población expuesta intervenida en el PVE'
    })
  );

  // Diagnóstico de salud (estados compactos)
  const [diagPeriod, setDiagPeriod] = useState(healthDiag.period || '2026');
  const [diagIps, setDiagIps] = useState(healthDiag.ipsName || '');
  const [diagDoctor, setDiagDoctor] = useState(healthDiag.evaluatingDoctor || '');
  const [diagLicense, setDiagLicense] = useState(healthDiag.medicalLicense || '');
  const [diagSummary, setDiagSummary] = useState(healthDiag.executiveSummary || '');

  const handleSaveDiagnostic = (e: React.FormEvent) => {
    e.preventDefault();
    updateHealthDiagnostic({
      period: diagPeriod,
      ipsName: diagIps,
      evaluatingDoctor: diagDoctor,
      medicalLicense: diagLicense,
      totalEvaluatedWorkers: workerDemographics.evaluatedCount,
      coveragePercentage: workerDemographics.coveragePct,
      executiveSummary: diagSummary
    });
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Compacto y Práctico */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
            <Activity className="w-6 h-6" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Programas de Vigilancia Epidemiológica (PVE)
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200 uppercase">
                Plantillas Editables • 9 Capítulos Normativos
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl">
              Seleccione un riesgo identificado para generar una plantilla inicial completa del PVE con <strong>Objetivos, Alcance, Responsabilidades, Marco Legal, Marco Conceptual, Metodología, Población Objeto, Recursos y Evaluación</strong> lista para editar y descargar en PDF.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => applyTemplateToNewModal('BIOMECANICO')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>+ Crear PVE con Plantilla Sugerida</span>
          </button>

          <button
            type="button"
            onClick={() =>
              printPveReportPdf({
                org: { name: organization.name, nit: organization.nit, logoUrl: organization.logoUrl },
                diagnostic: healthDiag,
                programs: activePrograms,
                selectedProgram: selectedProgram
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Descargar PVE en PDF</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setViewMode(viewMode === 'DIAGNOSTICO' ? 'PVE_WORKSPACE' : 'DIAGNOSTICO')
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
              viewMode === 'DIAGNOSTICO'
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
            <span>
              {viewMode === 'DIAGNOSTICO' ? '← Volver a Programas PVE' : 'Diagnóstico de Salud Base'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => registerEpidemiologyInRepository()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
            title="Sincronizar con el Listado Maestro de Documentos (2.2.1)"
          >
            <FolderArchive className="w-3.5 h-3.5 text-teal-600" />
            <span>Archivar (2.2.1)</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VISTA COMPACTA: DIAGNÓSTICO DE SALUD BASE                             */}
      {/* ===================================================================== */}
      {viewMode === 'DIAGNOSTICO' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Diagnóstico General de Condiciones de Salud y Perfil Sociodemográfico
              </h2>
              <p className="text-xs text-slate-500">
                Insumo base entregado por la IPS Ocupacional para justificar los Programas de Vigilancia Epidemiológica.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('PVE_WORKSPACE')}
              className="px-3 py-1.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 font-bold text-xs cursor-pointer"
            >
              Ir a los Programas PVE →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-800">1. Perfil Sociodemográfico Consolidado (3.1.1)</div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {sociodemoSummary.surveyedWorkers}/{sociodemoSummary.totalWorkers} encuestados ({sociodemoSummary.responseCoveragePct}%)
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Conectado con el <strong>Módulo de Trabajadores</strong> mediante enlace tipo Google Forms para que los trabajadores diligencien sus datos y el sistema calcule automáticamente rangos de edad ({sociodemoSummary.averageAge} años prom.), antigüedad, escolaridad, estrato y hábitos.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openWorkersSociodemographicTab}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer shadow-2xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ir a Encuesta y Perfil en Trabajadores</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printSociodemographicProfilePdf({
                      org: {
                        name: organization.name,
                        nit: organization.nit,
                        logoUrl: organization.logoUrl
                      },
                      metrics: sociodemoSummary,
                      workers,
                      responses: getStoredSociodemographicResponses(organization.nit),
                      responsibleName: sstResponsible?.fullName || defaultSstLeader
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Descargar PDF Consolidado</span>
                </button>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500 block mb-1">
                  Soporte PDF externo opcional: <strong>{epidemiologyGlobalState.sociodemographicPdfFileName || 'Generado en línea desde Trabajadores'}</strong>
                </span>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-teal-700 font-semibold text-[11px] cursor-pointer">
                  <Upload className="w-3 h-3" />
                  <span>Adjuntar PDF externo (opcional)</span>
                  <input
                    type="file"
                    accept=".pdf,.xlsx"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) updateSociodemographicPdf(f.name, URL.createObjectURL(f));
                    }}
                  />
                </label>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500 block mb-1">
                  2. Informe Condiciones de Salud IPS: <strong>{healthDiag.consolidatedPdfFileName || 'Diagnóstico_IPS.pdf'}</strong>
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-emerald-700 font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Subir Informe IPS (PDF)</span>
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) updateHealthDiagnostic({ consolidatedPdfFileName: f.name });
                    }}
                  />
                </label>
              </div>
            </div>

            <form onSubmit={handleSaveDiagnostic} className="lg:col-span-2 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Periodo</label>
                  <input
                    type="text"
                    value={diagPeriod}
                    onChange={(e) => setDiagPeriod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">IPS Evaluadora</label>
                  <input
                    type="text"
                    value={diagIps}
                    onChange={(e) => setDiagIps(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Médico Especialista</label>
                  <input
                    type="text"
                    value={diagDoctor}
                    onChange={(e) => setDiagDoctor(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Licencia SST</label>
                  <input
                    type="text"
                    value={diagLicense}
                    onChange={(e) => setDiagLicense(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Resumen Ejecutivo Colectivo del Diagnóstico de Condiciones de Salud
                </label>
                <textarea
                  rows={3}
                  value={diagSummary}
                  onChange={(e) => setDiagSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold cursor-pointer"
                >
                  Guardar Diagnóstico Base
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VISTA PRINCIPAL PRÁCTICA: SUGERENCIA DE PLANTILLAS Y DOCUMENTO PVE    */}
      {/* ===================================================================== */}
      {viewMode === 'PVE_WORKSPACE' && (
        <>
          {/* 1. SUGERIDOR DE PLANTILLAS PVE SEGÚN RIESGOS IDENTIFICADOS */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>
                    Sugerencia de Plantillas Iniciales de PVE según los Riesgos Identificados en la Empresa
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  Haga clic en un riesgo identificado en su Matriz GTC 45 o elija una plantilla por factor de riesgo para crear el PVE pre-diligenciado con sus 9 capítulos obligatorios.
                </p>
              </div>
            </div>

            {/* Riesgos detectados en la Matriz de Peligros GTC 45 */}
            {priorityHazardsDetected.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {priorityHazardsDetected.slice(0, 3).map((h) => {
                  const mappedCategory: PveRiskCategory =
                    h.classification === 'BIOMECANICO'
                      ? 'BIOMECANICO'
                      : h.classification === 'PSICOSOCIAL'
                      ? 'PSICOSOCIAL'
                      : h.classification === 'QUIMICO'
                      ? 'QUIMICO'
                      : h.classification === 'BIOLOGICO'
                      ? 'BIOLOGICO'
                      : h.classification === 'FISICO' &&
                        (h.hazardDescription || '').toLowerCase().includes('ilumin')
                      ? 'FISICO_ILUMINACION'
                      : h.classification === 'FISICO'
                      ? 'FISICO_RUIDO'
                      : 'OTRO';

                  return (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl bg-teal-50/50 border border-teal-200/80 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white text-teal-800 border border-teal-200">
                            Matriz GTC 45 • {h.classification}
                          </span>
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                            Riesgo {h.riskInterpretation}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
                          {h.hazardDescription}
                        </div>
                        <div className="text-[11px] text-slate-600 line-clamp-1">
                          Proceso: {h.process}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          applyTemplateToNewModal(
                            mappedCategory,
                            `${h.hazardDescription} (${h.process})`,
                            `PVE para ${h.classification} - ${h.hazardDescription.slice(0, 42)}`,
                            h.id
                          )
                        }
                        className="w-full py-1.5 px-2.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Usar Plantilla PVE para este Riesgo</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Botones rápidos de plantillas estándar por factor de riesgo */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-slate-500 mr-1">
                Plantillas rápidas por riesgo:
              </span>
              {(
                [
                  { cat: 'BIOMECANICO', label: 'Biomecánico / DME' },
                  { cat: 'FISICO_RUIDO', label: 'Conservación Auditiva (Ruido)' },
                  { cat: 'PSICOSOCIAL', label: 'Riesgo Psicosocial' },
                  { cat: 'VISUAL', label: 'Salud Visual / Iluminación' },
                  { cat: 'QUIMICO', label: 'Riesgo Químico' },
                  { cat: 'BIOLOGICO', label: 'Riesgo Biológico' },
                  { cat: 'CARDIOVASCULAR_METABOLICO', label: 'Cardiovascular' }
                ] as Array<{ cat: PveRiskCategory; label: string }>
              ).map((item) => (
                <button
                  key={item.cat}
                  type="button"
                  onClick={() => applyTemplateToNewModal(item.cat)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200 hover:border-teal-300 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  + Plantilla {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. BARRA DE SELECCIÓN DE PROGRAMAS PVE CREADOS */}
          {pvePrograms.length === 0 ? (
            <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center space-y-3">
              <ShieldCheck className="w-10 h-10 text-teal-600 mx-auto" />
              <div className="text-sm font-black text-slate-900">
                Aún no hay Programas de Vigilancia Epidemiológica creados
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Seleccione uno de los riesgos identificados arriba para generar automáticamente la plantilla inicial del PVE con sus 9 secciones normativas.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Pestañas de los PVE existentes */}
              <div className="flex flex-wrap items-center gap-2">
                {pvePrograms.map((prog) => {
                  const isSelected = selectedProgram?.id === prog.id;
                  return (
                    <button
                      key={prog.id}
                      type="button"
                      onClick={() => setSelectedProgramId(prog.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-teal-50 text-teal-800'
                        }`}
                      >
                        {prog.code}
                      </span>
                      <span className="truncate max-w-[240px]">{prog.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* DOCUMENTO Y GESTIÓN INTEGRAL DEL PVE SELECCIONADO */}
              {selectedProgram && editableSections && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  {/* Cabecera del Programa Seleccionado */}
                  <div className="p-5 bg-slate-50 border-b border-slate-200 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-black bg-teal-700 text-white">
                            {selectedProgram.code}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-white border border-slate-200 text-slate-700">
                            {RISK_CATEGORY_LABELS[selectedProgram.riskCategory]}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            Estado: {selectedProgram.status}
                          </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
                          {selectedProgram.name}
                        </h2>
                        <p className="text-xs text-slate-600">
                          Responsable: <strong>{selectedProgram.responsible}</strong> • Población objeto:{' '}
                          <strong>
                            {selectedProgram.coveredWorkersCount} / {selectedProgram.targetWorkersCount} trabajadores cubiertos
                          </strong>{' '}
                          ({(selectedProgram.targetPopulationRoles || []).join(', ')})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingHeader(!editingHeader)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{editingHeader ? 'Ocultar datos básicos' : 'Editar datos básicos'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleRestoreSuggestedTemplate}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold cursor-pointer"
                          title="Vuelve a cargar la plantilla sugerida de los 9 capítulos según el riesgo"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Cargar Plantilla Sugerida</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleSavePveChanges}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Guardar Cambios del PVE</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            printPveReportPdf({
                              org: {
                                name: organization.name,
                                nit: organization.nit,
                                logoUrl: organization.logoUrl
                              },
                              diagnostic: healthDiag,
                              programs: pvePrograms,
                              selectedProgram
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Descargar PDF de este PVE</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => deletePveProgram(selectedProgram.id)}
                          className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 cursor-pointer"
                          title="Eliminar programa PVE"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Edición rápida de datos básicos del encabezado */}
                    {editingHeader && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-200 text-xs">
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Nombre del PVE</label>
                          <input
                            type="text"
                            value={headerName}
                            onChange={(e) => setHeaderName(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Responsable PVE</label>
                          <MasterWorkerDropdown
                            value={headerResponsible}
                            onChange={(val) => setHeaderResponsible(val)}
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Trab. Expuestos / Cubiertos</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              value={headerTargetCount}
                              onChange={(e) => setHeaderTargetCount(Number(e.target.value))}
                              className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              title="Trabajadores expuestos objeto"
                            />
                            <input
                              type="number"
                              min={0}
                              value={headerCoveredCount}
                              onChange={(e) => setHeaderCoveredCount(Number(e.target.value))}
                              className="w-1/2 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                              title="Trabajadores cubiertos"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Cargos Expuestos</label>
                          <input
                            type="text"
                            value={headerTargetRoles}
                            onChange={(e) => setHeaderTargetRoles(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CUERPO PRINCIPAL: LOS 9 CAPÍTULOS MÍNIMOS OBLIGATORIOS DEL PVE (EDITABLES) */}
                  <div className="p-5 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="text-sm font-black text-slate-900">
                          Estructura Técnica del PVE (9 Secciones Mínimas Obligatorias - Editables)
                        </h3>
                        <p className="text-xs text-slate-500">
                          El sistema sugiere esta plantilla inicial según el riesgo identificado. El profesional puede editar y complementar libremente cada numeral y hacer clic en <strong>Guardar Cambios del PVE</strong>.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSavePveChanges}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold cursor-pointer self-start"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Guardar Todo</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {PVE_SECTION_META.map((sec) => (
                        <div
                          key={sec.key}
                          className={`p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2 ${
                            sec.key === 'methodology' ? 'lg:col-span-2' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-black text-teal-900 uppercase">
                                {sec.number}. {sec.title}
                              </span>
                              <p className="text-[11px] text-slate-500">{sec.subtitle}</p>
                            </div>
                          </div>
                          <textarea
                            rows={sec.key === 'methodology' ? 6 : 5}
                            value={editableSections[sec.key]}
                            onChange={(e) =>
                              setEditableSections({
                                ...editableSections,
                                [sec.key]: e.target.value
                              })
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-800 leading-relaxed focus:outline-none focus:border-teal-600"
                          />
                        </div>
                      ))}
                    </div>

                    {/* SECCIÓN 10 INTEGRADA: ACTIVIDADES PRÁCTICAS Y SEGUIMIENTO DEL PVE */}
                    <div className="pt-4 border-t border-slate-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-black text-slate-900">
                            Plan de Actividades y Seguimiento del PVE ({(selectedProgram.activities || []).length})
                          </h3>
                          <p className="text-xs text-slate-500">
                            Gestione aquí mismo las actividades preventivas del programa, su estado de ejecución y soporte de evidencia.
                          </p>
                        </div>

                        {(selectedProgram.activities || []).length === 0 && (
                          <button
                            type="button"
                            onClick={handleLoadSuggestedActivitiesForSelected}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>+ Cargar Actividades Sugeridas según este Riesgo</span>
                          </button>
                        )}
                      </div>

                      {/* Formulario en línea para agregar actividad en 1 paso */}
                      <form
                        onSubmit={handleQuickAddActivity}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200 items-end text-xs"
                      >
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            Nueva Actividad del PVE
                          </label>
                          <input
                            type="text"
                            value={newActTitle}
                            onChange={(e) => setNewActTitle(e.target.value)}
                            placeholder="Ej: Inspección ergonómica / Capacitación / Seguimiento exámenes..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            Tipo de Intervención
                          </label>
                          <select
                            value={newActType}
                            onChange={(e) => setNewActType(e.target.value as PveMeasureType)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                          >
                            {Object.entries(MEASURE_TYPE_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            Fecha Programada
                          </label>
                          <input
                            type="date"
                            value={newActDate}
                            onChange={(e) => setNewActDate(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="submit"
                            className="w-full py-1.5 px-3 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold cursor-pointer"
                          >
                            + Agregar
                          </button>
                        </div>
                        <div className="sm:col-span-12 pt-1">
                          <LinkToAnnualPlanWidget
                            defaultCategory="MEDICINA_SALUD_PREVENCION"
                            activityTitle={newActTitle}
                            defaultStartDate={newActDate}
                            defaultResponsible={selectedProgram.responsible || defaultSstLeader}
                            value={pvePatLinkConfig}
                            onChange={setPvePatLinkConfig}
                            compact
                          />
                        </div>
                      </form>

                      {/* Tabla de actividades */}
                      <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                            <tr>
                              <th className="py-2.5 px-3">Actividad / Medida</th>
                              <th className="py-2.5 px-3">Tipo</th>
                              <th className="py-2.5 px-3">Fecha</th>
                              <th className="py-2.5 px-3">Responsable</th>
                              <th className="py-2.5 px-3">Estado</th>
                              <th className="py-2.5 px-3">Evidencia</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(selectedProgram.activities || []).length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-6 text-center text-slate-500">
                                  Sin actividades registradas. Haga clic en{' '}
                                  <button
                                    type="button"
                                    onClick={handleLoadSuggestedActivitiesForSelected}
                                    className="text-teal-700 font-bold underline cursor-pointer"
                                  >
                                    Cargar Actividades Sugeridas según este Riesgo
                                  </button>{' '}
                                  para poblar el cronograma base automáticamente.
                                </td>
                              </tr>
                            ) : (
                              (selectedProgram.activities || []).map((act) => (
                                <tr key={act.id} className="hover:bg-slate-50/70">
                                  <td className="py-2.5 px-3">
                                    <div className="font-bold text-slate-900">{act.title}</div>
                                    <div className="text-[11px] text-slate-500">
                                      {act.interventionDescription}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600">
                                    {MEASURE_TYPE_LABELS[act.measureType]}
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-[11px]">
                                    {act.scheduledDate}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-700">{act.responsible}</td>
                                  <td className="py-2.5 px-3">
                                    <select
                                      value={act.status}
                                      onChange={(e) => {
                                        const nextStatus = e.target.value as
                                          | 'PENDIENTE'
                                          | 'EN_EJECUCION'
                                          | 'EJECUTADA';
                                        updatePveActivity(selectedProgram.id, act.id, {
                                          status: nextStatus,
                                          executedDate:
                                            nextStatus === 'EJECUTADA'
                                              ? new Date().toISOString().slice(0, 10)
                                              : undefined
                                        });
                                      }}
                                      className={`rounded-lg px-2 py-1 text-[11px] font-bold border cursor-pointer ${
                                        act.status === 'EJECUTADA'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                          : act.status === 'EN_EJECUCION'
                                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                                          : 'bg-slate-100 text-slate-700 border-slate-300'
                                      }`}
                                    >
                                      <option value="PENDIENTE">Pendiente</option>
                                      <option value="EN_EJECUCION">En ejecución</option>
                                      <option value="EJECUTADA">Ejecutada</option>
                                    </select>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <label className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 hover:underline cursor-pointer">
                                      <Upload className="w-3 h-3" />
                                      <span>{act.evidenceFileName || 'Adjuntar soporte'}</span>
                                      <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                          const f = e.target.files?.[0];
                                          if (f) {
                                            updatePveActivity(selectedProgram.id, act.id, {
                                              evidenceFileName: f.name,
                                              status: 'EJECUTADA',
                                              executedDate: new Date().toISOString().slice(0, 10)
                                            });
                                          }
                                        }}
                                      />
                                    </label>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* MODAL PRÁCTICO: CREAR PVE DESDE PLANTILLA SUGERIDA SEGÚN EL RIESGO    */}
      {/* ===================================================================== */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full p-6 space-y-4 my-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-teal-50 text-teal-800 border border-teal-200">
                  Plantilla Inicial Inteligente PVE
                </span>
                <h2 className="text-base font-black text-slate-900 mt-1">
                  Crear Programa de Vigilancia Epidemiológica (PVE)
                </h2>
                <p className="text-xs text-slate-500">
                  Al seleccionar el factor de riesgo se carga automáticamente la plantilla con los 9 capítulos mínimos obligatorios para que pueda revisarla, ajustarla y crear el programa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProgramWithTemplate} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    1. Factor de Riesgo Identificado *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      const cat = e.target.value as PveRiskCategory;
                      applyTemplateToNewModal(cat);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                  >
                    {Object.entries(RISK_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    2. Nombre del Programa PVE *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Responsable del PVE
                  </label>
                  <MasterWorkerDropdown
                    value={newResponsible}
                    onChange={(val) => setNewResponsible(val)}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Cargos / Población Objeto
                  </label>
                  <input
                    type="text"
                    value={newTargetRoles}
                    onChange={(e) => setNewTargetRoles(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    N° Trabajadores Expuestos / Cubiertos
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={newTargetCount}
                      onChange={(e) => setNewTargetCount(Number(e.target.value))}
                      className="w-1/2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      title="Expuestos"
                    />
                    <input
                      type="number"
                      min={0}
                      value={newCoveredCount}
                      onChange={(e) => setNewCoveredCount(Number(e.target.value))}
                      className="w-1/2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                      title="Cubiertos"
                    />
                  </div>
                </div>
              </div>

              {/* Vista previa editable de los 9 capítulos de la plantilla */}
              <div className="space-y-3 max-h-[48vh] overflow-y-auto pr-1">
                {PVE_SECTION_META.map((sec) => (
                  <div
                    key={sec.key}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                  >
                    <div className="font-black text-teal-900">
                      {sec.number}. {sec.title}{' '}
                      <span className="font-normal text-slate-500 text-[11px]">
                        — {sec.subtitle}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={newSectionsPreview[sec.key]}
                      onChange={(e) =>
                        setNewSectionsPreview({
                          ...newSectionsPreview,
                          [sec.key]: e.target.value
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-800"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold shadow-xs cursor-pointer"
                >
                  Crear PVE con Plantilla y Cronograma Base
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
