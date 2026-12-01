'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  SafeWorkProcedure,
  SafeWorkDocKind,
  SafeWorkTaskCategory,
  SafeWorkProcedureStep,
  SafeWorkNewHazardProposal,
  SafeWorkComplementaryTools,
  HighRiskTaskType
} from '@/types/prevention-controls';
import { Gtc45HazardItem, HazardClassificationType } from '@/types/hazards-identification';
import {
  Sparkles,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  X,
  Search,
  Layers,
  Wrench,
  HardHat,
  Flame,
  Zap,
  Beaker,
  Lock,
  Check,
  ClipboardCheck,
  FolderArchive,
  BookOpen,
  HelpCircle,
  ExternalLink
} from 'lucide-react';

interface SafeWorkProcedureAiGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProcedure?: SafeWorkProcedure | null;
  onSaved?: (procedure: SafeWorkProcedure) => void;
  onNavigateToModule?: (target: 'MATRIX' | 'INSPECTIONS' | 'PERMITS' | 'EPP' | 'TRAINING' | 'DOCUMENTS') => void;
}

interface ExecutionConditionFlags {
  standardWorkstation: boolean;
  manualLoadHandling: boolean;
  machineryOrPowerTools: boolean;
  chemicalSubstances: boolean;
  electricalOrHazardousEnergy: boolean;
  workAtHeights: boolean;
  confinedSpaces: boolean;
  hotWork: boolean;
  mechanicalLifting: boolean;
  roadSafetyDriving: boolean;
}

export const SafeWorkProcedureAiGeneratorModal: React.FC<SafeWorkProcedureAiGeneratorModalProps> = ({
  isOpen,
  onClose,
  initialProcedure = null,
  onSaved,
  onNavigateToModule
}) => {
  const {
    organization,
    workers,
    hazardsGlobalState,
    sstResponsible,
    addSafeWorkProcedure,
    updateSafeWorkProcedure,
    approveAndPublishSafeWorkProcedure,
    addGtc45Hazard,
    showNotification
  } = useApp();
  const { defaultSstLeader, defaultSupervisor } = useMasterWorkerDefaults();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Paso 1: Tipo de documento y actividad
  const [docKind, setDocKind] = useState<SafeWorkDocKind>('PROCEDIMIENTO');
  const [activityName, setActivityName] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [selectedIpevrActivityKey, setSelectedIpevrActivityKey] = useState('');

  // Paso 2: Preguntas dinámicas de contexto
  const [processName, setProcessName] = useState('');
  const [areaLocation, setAreaLocation] = useState('');
  const [targetRolesInput, setTargetRolesInput] = useState('');
  const [targetRoles, setTargetRoles] = useState<string[]>([]);
  const [supervisorRole, setSupervisorRole] = useState('');
  const [routineType, setRoutineType] = useState<'RUTINARIA' | 'NO_RUTINARIA' | 'ESPORADICA'>('RUTINARIA');
  const [equipmentsText, setEquipmentsText] = useState('');
  const [toolsText, setToolsText] = useState('');
  const [materialsText, setMaterialsText] = useState('');

  const [conditions, setConditions] = useState<ExecutionConditionFlags>({
    standardWorkstation: true,
    manualLoadHandling: false,
    machineryOrPowerTools: false,
    chemicalSubstances: false,
    electricalOrHazardousEnergy: false,
    workAtHeights: false,
    confinedSpaces: false,
    hotWork: false,
    mechanicalLifting: false,
    roadSafetyDriving: false
  });

  // Paso 3: IPERV vinculada, preguntas adicionales dinámicas y peligros nuevos
  const [selectedHazardIds, setSelectedHazardIds] = useState<string[]>([]);
  const [dynamicAnswers, setDynamicAnswers] = useState<Record<string, string>>({});
  const [newHazards, setNewHazards] = useState<SafeWorkNewHazardProposal[]>([]);
  const [newHazClass, setNewHazClass] = useState<HazardClassificationType>('CONDICIONES_SEGURIDAD');
  const [newHazDesc, setNewHazDesc] = useState('');
  const [newHazSource, setNewHazSource] = useState('');
  const [newHazEffect, setNewHazEffect] = useState('');
  const [newHazControl, setNewHazControl] = useState('');

  // Paso 4: Borrador estructurado editable y validación profesional
  const [objective, setObjective] = useState('');
  const [scope, setScope] = useState('');
  const [responsibilities, setResponsibilities] = useState<{ role: string; responsibility: string }[]>([]);
  const [preExecutionChecks, setPreExecutionChecks] = useState<string[]>([]);
  const [criticalSteps, setCriticalSteps] = useState<SafeWorkProcedureStep[]>([]);
  const [mandatoryEpp, setMandatoryEpp] = useState<string[]>([]);
  const [newEppItem, setNewEppItem] = useState('');
  const [prohibitionsAndRules, setProhibitionsAndRules] = useState<string[]>([]);
  const [rescuePlanSummary, setRescuePlanSummary] = useState('');
  const [legalReferences, setLegalReferences] = useState<string[]>([]);
  const [complementaryTools, setComplementaryTools] = useState<SafeWorkComplementaryTools>({
    requiresAts: false,
    requiresWorkPermit: false,
    requiresPreInspection: true,
    requiresLoto: false,
    requiresSpecificEppDelivery: true,
    requiresTraining: true,
    rationale: ''
  });
  const [approverName, setApproverName] = useState('');
  const [professionalValidated, setProfessionalValidated] = useState(false);

  // Catálogos reales de la organización
  const allIpevrHazards = useMemo(() => hazardsGlobalState?.hazards || [], [hazardsGlobalState?.hazards]);
  const allChemicals = useMemo(() => hazardsGlobalState?.chemicals || [], [hazardsGlobalState?.chemicals]);

  const distinctIpevrActivities = useMemo(() => {
    const map = new Map<string, { activity: string; process: string; zone: string; roles: string[]; routine: boolean; count: number }>();
    allIpevrHazards.forEach(h => {
      const key = `${h.process}::${h.activity}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          activity: h.activity,
          process: h.process,
          zone: h.zone,
          roles: h.exposedRole ? [h.exposedRole] : [],
          routine: h.isRoutine,
          count: 1
        });
      }
    });
    return Array.from(map.entries()).map(([key, val]) => ({ key, ...val }));
  }, [allIpevrHazards]);

  const distinctWorkerPositions = useMemo(() => {
    const set = new Set<string>();
    (workers || []).filter(w => w.status === 'ACTIVO').forEach(w => {
      if (w.position) set.add(w.position.trim());
    });
    allIpevrHazards.forEach(h => {
      if (h.exposedRole) set.add(h.exposedRole.trim());
    });
    return Array.from(set).slice(0, 18);
  }, [workers, allIpevrHazards]);

  // Precargar si estamos editando un procedimiento existente
  useEffect(() => {
    if (!isOpen) return;
    const defaultApprover = sstResponsible?.fullName
      ? `${sstResponsible.fullName} (Profesional SG-SST)`
      : defaultSstLeader || 'Profesional SST Competente';
    setApproverName(defaultApprover);

    if (initialProcedure) {
      setDocKind(initialProcedure.docKind || 'PROCEDIMIENTO');
      setActivityName(initialProcedure.activityName || initialProcedure.title);
      setDocTitle(initialProcedure.title);
      setProcessName(initialProcedure.processName || 'Operaciones y Producción');
      setAreaLocation(initialProcedure.areaLocation || 'Planta / Área Operativa');
      setTargetRoles(initialProcedure.targetRoles || ['Personal Operativo']);
      setRoutineType(initialProcedure.routineType || 'RUTINARIA');
      setEquipmentsText((initialProcedure.resourcesAndTools?.equipments || []).join(', '));
      setToolsText((initialProcedure.resourcesAndTools?.tools || []).join(', '));
      setMaterialsText((initialProcedure.resourcesAndTools?.materialsAndChemicals || []).join(', '));
      setSelectedHazardIds(initialProcedure.linkedIpevrHazardIds || []);
      setNewHazards(initialProcedure.newIdentifiedHazards || []);
      setObjective(initialProcedure.objective || '');
      setScope(initialProcedure.scope || '');
      setResponsibilities(initialProcedure.responsibilities || []);
      setPreExecutionChecks(initialProcedure.preExecutionChecks || []);
      setCriticalSteps(initialProcedure.criticalSteps || []);
      setMandatoryEpp(initialProcedure.mandatoryEpp || []);
      setProhibitionsAndRules(initialProcedure.prohibitionsAndRules || []);
      setRescuePlanSummary(initialProcedure.rescuePlanSummary || '');
      setLegalReferences(initialProcedure.legalReferences || []);
      if (initialProcedure.complementaryTools) {
        setComplementaryTools(initialProcedure.complementaryTools);
      }
      setProfessionalValidated(initialProcedure.status === 'VIGENTE');
      setStep(4);
    } else {
      setStep(1);
      setDocKind('PROCEDIMIENTO');
      setActivityName('');
      setDocTitle('');
      setSelectedIpevrActivityKey('');
      setProcessName(organization?.processes?.[0]?.name || 'Operaciones y Producción');
      setAreaLocation(organization?.areas?.[0] || 'Área Operativa Principal');
      setTargetRoles([]);
      setSupervisorRole(defaultSupervisor || 'Jefe de Área / Supervisor');
      setRoutineType('RUTINARIA');
      setEquipmentsText('');
      setToolsText('');
      setMaterialsText('');
      setConditions({
        standardWorkstation: true,
        manualLoadHandling: false,
        machineryOrPowerTools: false,
        chemicalSubstances: false,
        electricalOrHazardousEnergy: false,
        workAtHeights: false,
        confinedSpaces: false,
        hotWork: false,
        mechanicalLifting: false,
        roadSafetyDriving: false
      });
      setSelectedHazardIds([]);
      setDynamicAnswers({});
      setNewHazards([]);
      setProfessionalValidated(false);
    }
  }, [isOpen, initialProcedure, sstResponsible?.fullName, defaultSstLeader, defaultSupervisor, organization]);

  // Al seleccionar una actividad de la IPERV en el Paso 1, autocompletar contexto y peligros
  const handleSelectIpevrActivity = (key: string) => {
    setSelectedIpevrActivityKey(key);
    const found = distinctIpevrActivities.find(x => x.key === key);
    if (!found) return;

    setActivityName(found.activity);
    const prefixLabel =
      docKind === 'INSTRUCTIVO'
        ? 'Instructivo de Seguridad para'
        : docKind === 'PROTOCOLO_PTS'
        ? 'Protocolo de Trabajo Seguro para'
        : 'Procedimiento de Trabajo Seguro para';
    setDocTitle(`${prefixLabel} ${found.activity}`);
    setProcessName(found.process);
    setAreaLocation(found.zone);
    if (found.roles.length > 0) {
      setTargetRoles(found.roles);
    }
    setRoutineType(found.routine ? 'RUTINARIA' : 'NO_RUTINARIA');

    // Buscar peligros de la IPERV que correspondan a esta actividad
    const matchingHazards = allIpevrHazards.filter(
      h =>
        (h.activity || '').toLowerCase() === (found.activity || '').toLowerCase() ||
        (h.process || '').toLowerCase() === (found.process || '').toLowerCase()
    );
    setSelectedHazardIds(matchingHazards.map(h => h.id));

    // Inferir condiciones reales a partir de los peligros de esa actividad en la IPERV
    const textBlob = matchingHazards
      .map(h => `${h.classification} ${h.hazardDescription} ${h.task} ${h.activity}`)
      .join(' ')
      .toLowerCase();

    setConditions({
      standardWorkstation: true,
      manualLoadHandling: textBlob.includes('carga') || textBlob.includes('levantamiento') || textBlob.includes('esfuerzo') || textBlob.includes('biomecanico'),
      machineryOrPowerTools: textBlob.includes('mecanico') || textBlob.includes('maquina') || textBlob.includes('herramienta') || textBlob.includes('corte') || textBlob.includes('atrapamiento'),
      chemicalSubstances: textBlob.includes('quimico') || textBlob.includes('vapor') || textBlob.includes('solvente') || textBlob.includes('polvo') || textBlob.includes('gases'),
      electricalOrHazardousEnergy: textBlob.includes('electrico') || textBlob.includes('tablero') || textBlob.includes('tension') || textBlob.includes('energia'),
      workAtHeights: textBlob.includes('altura') || textBlob.includes('cubierta') || textBlob.includes('andamio') || textBlob.includes('escalera'),
      confinedSpaces: textBlob.includes('confinado') || textBlob.includes('tanque') || textBlob.includes('silo') || textBlob.includes('pozo'),
      hotWork: textBlob.includes('soldadura') || textBlob.includes('caliente') || textBlob.includes('esmeril') || textBlob.includes('chispa') || textBlob.includes('oxiacetileno'),
      mechanicalLifting: textBlob.includes('izaje') || textBlob.includes('grua') || textBlob.includes('polipasto') || textBlob.includes('montacarga'),
      roadSafetyDriving: textBlob.includes('transito') || textBlob.includes('conduccion') || textBlob.includes('vehiculo') || textBlob.includes('vial')
    });
  };

  // Peligros de la IPERV relacionados automáticamente con la actividad/proceso/área
  const matchedIpevrHazards = useMemo(() => {
    const actLower = activityName.trim().toLowerCase();
    const procLower = processName.trim().toLowerCase();
    const areaLower = areaLocation.trim().toLowerCase();

    const scored = allIpevrHazards.map(h => {
      let score = 0;
      if (actLower && (h.activity || '').toLowerCase().includes(actLower)) score += 5;
      if (actLower && actLower.includes((h.activity || '').toLowerCase())) score += 4;
      if (procLower && (h.process || '').toLowerCase().includes(procLower)) score += 3;
      if (areaLower && (h.zone || '').toLowerCase().includes(areaLower)) score += 2;
      if (conditions.chemicalSubstances && h.classification === 'QUIMICO') score += 2;
      if (conditions.manualLoadHandling && h.classification === 'BIOMECANICO') score += 2;
      if (
        (conditions.machineryOrPowerTools ||
          conditions.workAtHeights ||
          conditions.electricalOrHazardousEnergy ||
          conditions.hotWork ||
          conditions.confinedSpaces) &&
        h.classification === 'CONDICIONES_SEGURIDAD'
      ) {
        score += 2;
      }
      return { hazard: h, score };
    });

    const filtered = scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score).map(s => s.hazard);
    return filtered.length > 0 ? filtered : allIpevrHazards.slice(0, 6);
  }, [allIpevrHazards, activityName, processName, areaLocation, conditions]);

  // Asegurar que al entrar al Paso 3 haya peligros preseleccionados si coinciden
  useEffect(() => {
    if (step === 3 && selectedHazardIds.length === 0 && matchedIpevrHazards.length > 0) {
      setSelectedHazardIds(matchedIpevrHazards.slice(0, 4).map(h => h.id));
    }
  }, [step, selectedHazardIds.length, matchedIpevrHazards]);

  const activeSelectedHazards = useMemo(
    () => allIpevrHazards.filter(h => selectedHazardIds.includes(h.id)),
    [allIpevrHazards, selectedHazardIds]
  );

  // Motor de detección de información faltante y preguntas adicionales según riesgos detectados
  const dynamicGapQuestions = useMemo(() => {
    const questions: { id: string; badge: string; question: string; placeholder: string }[] = [];

    const hasBiomech =
      conditions.manualLoadHandling ||
      activeSelectedHazards.some(h => h.classification === 'BIOMECANICO');
    if (hasBiomech) {
      questions.push({
        id: 'gap_biomech',
        badge: 'Riesgo Biomecánico / Cargas',
        question: '¿Cuál es el peso máximo aproximado a manipular y qué ayudas mecánicas o pausas aplican en esta tarea?',
        placeholder: 'Ej: Cajas hasta 20 kg (hombres) / 12.5 kg (mujeres), uso de carretilla hidráulica y pausas cada 2 horas.'
      });
    }

    const hasMachinery =
      conditions.machineryOrPowerTools ||
      activeSelectedHazards.some(h => (h.hazardDescription || '').toLowerCase().includes('mecánico') || (h.hazardDescription || '').toLowerCase().includes('herramienta'));
    if (hasMachinery) {
      questions.push({
        id: 'gap_machinery',
        badge: 'Riesgo Mecánico / Equipos',
        question: '¿Qué guardas de protección, paradas de emergencia o inspecciones preoperacionales deben verificarse antes de operar el equipo/herramienta?',
        placeholder: 'Ej: Verificar guarda protectora instalada, botón de parada de emergencia operativo y estado de cables/mangueras.'
      });
    }

    const hasChemical =
      conditions.chemicalSubstances ||
      activeSelectedHazards.some(h => h.classification === 'QUIMICO');
    if (hasChemical) {
      questions.push({
        id: 'gap_chemical',
        badge: 'Riesgo Químico / SGA (Res. 0773/2021)',
        question: '¿Con qué ventilación, etiquetado SGA, Ficha de Datos de Seguridad (FDS) y elementos de contención de derrames cuenta el puesto?',
        placeholder: 'Ej: FDS disponible en sitio, envases rotulados con pictogramas SGA, ventilación cruzada y kit antiderrames en el área.'
      });
    }

    if (conditions.electricalOrHazardousEnergy) {
      questions.push({
        id: 'gap_loto',
        badge: 'Energías Peligrosas / Eléctrico (RETIE / LOTO)',
        question: '¿Qué fuentes de energía (eléctrica, neumática, hidráulica, térmica) deben bloquearse, etiquetarse y probarse con ausencia de tensión/energía residual?',
        placeholder: 'Ej: Corte en breaker principal, instalación de candado y tarjeta personal LOTO, y verificación de ausencia de tensión con multímetro.'
      });
    }

    if (conditions.workAtHeights) {
      questions.push({
        id: 'gap_heights',
        badge: 'Trabajo en Alturas (Res. 4272 de 2021)',
        question: '¿A qué altura se realiza la labor y qué sistema de acceso y protección contra caídas certificado se empleará?',
        placeholder: 'Ej: Altura de 3.5 m usando andamio multidireccional certificado, arnés multipropósito, eslinga con absorbente y punto de anclaje ≥ 5000 lb.'
      });
    }

    if (conditions.confinedSpaces) {
      questions.push({
        id: 'gap_confined',
        badge: 'Espacios Confinados (Res. 0491 de 2020)',
        question: '¿Cómo se realizará la medición atmosférica previa (O₂, LEL, CO, H₂S), la ventilación y el acompañamiento de vigía externo?',
        placeholder: 'Ej: Monitoreo multigas 15 min antes de ingresar, ventilación mecánica continua y vigía permanente en boca de acceso con trípode de rescate.'
      });
    }

    if (conditions.hotWork) {
      questions.push({
        id: 'gap_hotwork',
        badge: 'Trabajo en Caliente / Chispa',
        question: '¿Qué radio de despeje de materiales inflamables, mamparas ignífugas y extintor en sitio se exigirán?',
        placeholder: 'Ej: Radio libre de inflamables de 11 metros, mamparas ignífugas, extintor multipropósito ABC de 20 lb y guardia de chispas 30 min post-tarea.'
      });
    }

    if (questions.length === 0) {
      questions.push({
        id: 'gap_general',
        badge: 'Condiciones Operativas de Seguridad',
        question: '¿Existe alguna condición crítica particular del puesto (iluminación, orden y aseo, tránsito interno, ergonomía) que deba verificarse antes y durante la actividad?',
        placeholder: 'Ej: Pasillos despejados, iluminación adecuada en estación de trabajo, calzado antideslizante y reporte inmediato de condiciones inseguras.'
      });
    }

    return questions;
  }, [conditions, activeSelectedHazards]);

  // Determinar categoría de tarea real (sin asumir que todas requieren permiso de alto riesgo)
  const resolvedTaskCategory = useMemo<SafeWorkTaskCategory>(() => {
    if (conditions.workAtHeights) return 'ALTURAS';
    if (conditions.confinedSpaces) return 'ESPACIOS_CONFINADOS';
    if (conditions.hotWork) return 'CALIENTE_SOLDADURA';
    if (conditions.electricalOrHazardousEnergy) return 'ENERGIA_PELIGROSA_LOTO';
    if (conditions.mechanicalLifting) return 'IZAJE_CARGAS';
    if (conditions.chemicalSubstances) return 'RIESGO_QUIMICO';
    if (conditions.machineryOrPowerTools) return 'MAQUINARIA_HERRAMIENTAS';
    if (conditions.manualLoadHandling) return 'MANIPULACION_CARGAS';
    if (conditions.roadSafetyDriving) return 'SEGURIDAD_VIAL';
    return 'OPERATIVA_GENERAL';
  }, [conditions]);

  // Agregar nuevo peligro no registrado en IPERV y opcionalmente incorporarlo a la Matriz GTC 45
  const handleAddNewHazardProposal = (incorporateImmediately: boolean) => {
    if (!newHazDesc.trim() || !newHazSource.trim()) {
      showNotification('Complete la descripción y la fuente del nuevo peligro identificado', 'warning');
      return;
    }

    const proposalId = `new-haz-${Date.now()}`;
    const proposal: SafeWorkNewHazardProposal = {
      id: proposalId,
      classification: newHazClass,
      description: newHazDesc.trim(),
      source: newHazSource.trim(),
      possibleEffects: newHazEffect.trim() || 'Lesiones osteomusculares, traumáticas o afectación a la salud según exposición',
      proposedControl: newHazControl.trim() || 'Aplicar controles operativos definidos en el presente procedimiento',
      incorporatedToIpevr: incorporateImmediately
    };

    if (incorporateImmediately) {
      const todayIso = new Date().toISOString().split('T')[0];
      const activeCount = Math.max(1, (workers || []).filter(w => w.status === 'ACTIVO').length);
      addGtc45Hazard({
        code: `PEL-${String(allIpevrHazards.length + 1).padStart(3, '0')}`,
        process: processName || 'Operaciones',
        zone: areaLocation || 'Área Operativa',
        activity: activityName || 'Actividad documentada en 4.2.3',
        task: `${docTitle || activityName} (${proposal.source})`,
        isRoutine: routineType === 'RUTINARIA',
        exposedRole: targetRoles.length > 0 ? targetRoles.join(', ') : 'Personal Operativo',
        classification: newHazClass,
        hazardDescription: `${proposal.description} (Fuente: ${proposal.source})`,
        possibleEffects: proposal.possibleEffects,
        existingControls: {
          source: 'En implementación según procedimiento 4.2.3',
          medium: 'Señalización y verificación preoperacional',
          worker: proposal.proposedControl
        },
        deficiencyLevel: 2,
        exposureLevel: 2,
        probabilityLevel: 4,
        probabilityInterpretation: 'BAJO',
        consequenceLevel: 25,
        riskLevel: 100,
        riskInterpretation: 'III',
        acceptability: 'MEJORABLE',
        exposedCount: {
          plant: activeCount,
          contractors: 0,
          temporary: 0,
          total: activeCount
        },
        worstConsequence: proposal.possibleEffects,
        hasSpecificLegalRequirement: true,
        associatedLegalRequirement: 'Decreto 1072 de 2015 Art. 2.2.4.6.15 y Art. 2.2.4.6.24',
        interventionMeasures: {
          elimination: 'No aplica eliminación directa',
          substitution: 'Evaluar sustitución progresiva',
          engineeringControls: 'Verificación técnica de equipos y entorno',
          administrativeControls: `Aplicación estricta de ${docTitle || activityName} (Estándar 4.2.3)`,
          epp: 'Uso de EPP acorde a la actividad'
        },
        evaluatorName: sstResponsible?.fullName || 'Responsable SG-SST',
        evaluationDate: todayIso,
        lastReviewDate: todayIso,
        status: 'ACTIVO'
      });
    }

    setNewHazards(prev => [...prev, proposal]);
    setNewHazDesc('');
    setNewHazSource('');
    setNewHazEffect('');
    setNewHazControl('');
  };

  // Motor IA de generación de borrador estructurado adaptado a la actividad y riesgos reales
  const generateStructuredDraftWithAi = () => {
    const cleanAct = activityName.trim() || 'Ejecución de la Actividad Operativa';
    const docTypeLabel =
      docKind === 'INSTRUCTIVO'
        ? 'Instructivo Operativo de Seguridad'
        : docKind === 'PROTOCOLO_PTS'
        ? 'Protocolo de Trabajo Seguro'
        : 'Procedimiento de Trabajo Seguro';

    if (!docTitle.trim()) {
      setDocTitle(`${docTypeLabel}: ${cleanAct}`);
    }

    const rolesList = targetRoles.length > 0 ? targetRoles : ['Personal Operativo asignado al proceso'];
    const equips = equipmentsText.split(',').map(s => s.trim()).filter(Boolean);
    const tools = toolsText.split(',').map(s => s.trim()).filter(Boolean);
    const mats = materialsText.split(',').map(s => s.trim()).filter(Boolean);

    // 1. Objetivo y Alcance
    setObjective(
      `Establecer los lineamientos técnicos y operativos de seguridad y salud en el trabajo para ejecutar de manera segura la actividad "${cleanAct}" en el proceso de ${processName || 'Operaciones'}, previniendo accidentes de trabajo y enfermedades laborales mediante la aplicación de controles verificables sobre los peligros identificados en la Matriz IPERV.`
    );
    setScope(
      `Aplica obligatoriamente a los cargos (${rolesList.join(', ')}) y supervisores que intervienen en la actividad "${cleanAct}" dentro del área "${areaLocation || 'Instalaciones de la empresa'}", así como a contratistas autorizados cuando corresponda.`
    );

    // 2. Responsables
    setResponsibilities([
      {
        role: 'Alta Dirección / Empleador',
        responsibility: 'Garantizar la disponibilidad de recursos técnicos, equipos seguros, elementos de protección personal y tiempo para la capacitación y aplicación de este documento.'
      },
      {
        role: `Responsable del SG-SST (${sstResponsible?.fullName || 'Líder SST'})`,
        responsibility: 'Asesorar técnicamente la estructuración del documento, verificar su coherencia con la Matriz IPERV, liderar su divulgación y auditar su cumplimiento en campo.'
      },
      {
        role: supervisorRole || 'Jefe de Área / Supervisor Inmediato',
        responsibility: 'Asegurar que el personal conozca este documento antes de iniciar la tarea, verificar las condiciones previas de seguridad y suspender la labor si se presentan condiciones inseguras no controladas.'
      },
      {
        role: `Trabajadores Ejecutantes (${rolesList.join(', ')})`,
        responsibility: 'Cumplir cabalmente cada paso de seguridad aquí descrito, realizar la verificación previa de sus herramientas/equipos, usar los EPP asignados y reportar de inmediato cualquier condición o acto inseguro.'
      }
    ]);

    // 3. Verificaciones previas de seguridad (adaptadas a las condiciones reales)
    const checks: string[] = [
      `Verificar que el área de trabajo (${areaLocation || 'puesto de trabajo'}) se encuentre en condiciones de orden, aseo, iluminación y demarcación adecuadas.`,
      `Confirmar que el trabajador ejecutante haya recibido la socialización/divulgación de este ${docTypeLabel.toLowerCase()} y porte los EPP requeridos en buen estado.`
    ];
    if (equips.length > 0 || tools.length > 0 || conditions.machineryOrPowerTools) {
      checks.push(
        `Ejecutar inspección preoperacional visual y funcional de equipos/herramientas (${[...equips, ...tools].join(', ') || 'asignados'}), verificando guardas, aislamiento y paradas de emergencia.`
      );
    }
    if (conditions.chemicalSubstances || mats.length > 0) {
      checks.push(
        `Verificar etiquetado SGA de los productos a emplear (${mats.join(', ') || 'sustancias químicas'}), disponibilidad de las Fichas de Datos de Seguridad (FDS) y ventilación del área.`
      );
    }
    if (conditions.electricalOrHazardousEnergy) {
      checks.push(
        'Aplicar protocolo de Bloqueo y Etiquetado (LOTO): corte de fuentes de energía, colocación de candado/tarjeta personal y verificación de ausencia de tensión/energía residual.'
      );
    }
    if (conditions.workAtHeights) {
      checks.push(
        'Diligenciar y aprobar el Permiso de Trabajo en Alturas (Res. 4272 de 2021), verificando aptitud médica vigente, certificado de alturas, inspección de arnés/eslingas y punto de anclaje certificado.'
      );
    }
    if (conditions.confinedSpaces) {
      checks.push(
        'Diligenciar Permiso de Espacios Confinados (Res. 0491 de 2020), realizar medición atmosférica multigas (O₂ 19.5%-23.5%, LEL < 10%, CO < 25 ppm, H₂S < 10 ppm) y asegurar vigía externo.'
      );
    }
    if (conditions.hotWork) {
      checks.push(
        'Verificar despeje de materiales inflamables/combustibles en un radio mínimo de 11 metros, instalar mamparas ignífugas y disponer de extintor multipropósito cargado en el punto.'
      );
    }
    Object.values(dynamicAnswers).forEach(ans => {
      if (ans && ans.trim()) {
        checks.push(`Control específico verificado: ${ans.trim()}`);
      }
    });
    setPreExecutionChecks(checks);

    // 4. Secuencia de trabajo paso a paso integrando peligros y controles reales de la IPERV
    const hazardSummaries = [
      ...activeSelectedHazards.map(h => ({
        hazard: `${h.classification}: ${h.hazardDescription} (${h.task || h.activity})`,
        consequence: h.possibleEffects || h.worstConsequence || 'Lesión o afectación a la salud',
        control: [
          h.existingControls?.source,
          h.existingControls?.medium,
          h.existingControls?.worker,
          h.interventionMeasures?.engineeringControls,
          h.interventionMeasures?.administrativeControls
        ]
          .filter(c => c && c !== 'Ninguno' && c !== 'No aplica')
          .join(' • ') || 'Aplicar controles preventivos y uso de EPP'
      })),
      ...newHazards.map(nh => ({
        hazard: `${nh.classification} (Nuevo): ${nh.description} (${nh.source})`,
        consequence: nh.possibleEffects,
        control: nh.proposedControl
      }))
    ];

    const primaryHazardText =
      hazardSummaries.map(h => h.hazard).join(' | ') ||
      'Condiciones de seguridad y biomecánicas propias de la actividad';
    const primaryConsequenceText =
      hazardSummaries.map(h => h.consequence).join(' | ') ||
      'Golpes, sobreesfuerzos, caídas al mismo nivel o incidentes operativos';
    const primaryControlText =
      hazardSummaries.map(h => h.control).join(' • ') ||
      'Verificación previa del puesto, higiene postural y seguimiento del estándar operativo';

    const generatedSteps: SafeWorkProcedureStep[] = [
      {
        stepNumber: 1,
        action: `Alistamiento del puesto de trabajo en "${areaLocation || 'el área asignada'}" y verificación previa de equipos, herramientas (${[...equips, ...tools].join(', ') || 'requeridos'}) e insumos.`,
        hazardsIdentified: 'Locativo (superficies, orden y aseo) y condiciones de herramientas/equipos',
        potentialConsequences: 'Caídas al mismo nivel, tropiezos o fallas por herramienta defectuosa',
        safetyControl: 'Inspección visual preoperacional, retiro de herramientas en mal estado, despeje de zonas de tránsito y colocación completa de EPP antes de iniciar.'
      },
      {
        stepNumber: 2,
        action: conditions.workAtHeights || conditions.confinedSpaces || conditions.electricalOrHazardousEnergy || conditions.hotWork
          ? `Aseguramiento de controles críticos previos (${[
              conditions.electricalOrHazardousEnergy ? 'Aislamiento y bloqueo LOTO' : '',
              conditions.workAtHeights ? 'Instalación y verificación de sistema contra caídas' : '',
              conditions.confinedSpaces ? 'Monitoreo atmosférico y ventilación' : '',
              conditions.hotWork ? 'Control de chispas y extintor en sitio' : ''
            ].filter(Boolean).join(', ')}) antes de intervenir.`
          : `Posicionamiento seguro del trabajador y preparación ergonómica/operativa para ejecutar "${cleanAct}".`,
        hazardsIdentified: primaryHazardText,
        potentialConsequences: primaryConsequenceText,
        safetyControl: dynamicGapQuestions.map(q => dynamicAnswers[q.id]).filter(Boolean).join(' • ') || primaryControlText
      },
      {
        stepNumber: 3,
        action: `Ejecución controlada de la actividad "${cleanAct}" aplicando los parámetros técnicos del proceso "${processName || 'Operativo'}" y manteniendo atención continua en la línea de peligro.`,
        hazardsIdentified: primaryHazardText,
        potentialConsequences: primaryConsequenceText,
        safetyControl: `${primaryControlText}. Mantener postura ergonómica neutra, no retirar guardas ni dispositivos de seguridad y respetar los límites de capacidad operativa.`
      },
      {
        stepNumber: 4,
        action: `Finalización de la labor, apagado/desconexión segura de equipos, disposición clasificada de residuos generados y entrega del área "${areaLocation || 'operativa'}" en completo orden y aseo.`,
        hazardsIdentified: 'Riesgo locativo, contacto residual con superficies/materiales o energías remanentes',
        potentialConsequences: 'Incidentes post-operación a terceros, tropiezos o contaminación del puesto',
        safetyControl: 'Verificar apagado total, almacenamiento seguro de herramientas/sustancias, retiro de señalización temporal y reporte al supervisor de cualquier novedad técnica.'
      }
    ];
    setCriticalSteps(generatedSteps);

    // 5. EPP requeridos según riesgos reales (sin inventar EPP que no correspondan)
    const eppSet = new Set<string>();
    // Extraer de los peligros IPERV seleccionados si especifican EPP
    activeSelectedHazards.forEach(h => {
      if (h.interventionMeasures?.epp && h.interventionMeasures.epp !== 'No aplica') {
        eppSet.add(h.interventionMeasures.epp);
      } else if (h.existingControls?.worker && h.existingControls.worker !== 'Ninguno') {
        eppSet.add(h.existingControls.worker);
      }
    });

    if (conditions.machineryOrPowerTools || conditions.manualLoadHandling) {
      eppSet.add('Guantes de seguridad acordes a la tarea (antideslizantes / resistencia mecánica)');
      eppSet.add('Calzado de seguridad con puntera de protección y suela antideslizante');
      eppSet.add('Gafas de seguridad con protección lateral ANSI Z87.1');
    }
    if (conditions.chemicalSubstances) {
      eppSet.add('Guantes de nitrilo/neopreno resistentes a sustancias químicas');
      eppSet.add('Protección respiratoria acorde a la Ficha de Datos de Seguridad (FDS)');
      eppSet.add('Monogafas de seguridad contra salpicaduras');
    }
    if (conditions.electricalOrHazardousEnergy) {
      eppSet.add('Guantes dieléctricos certificados según nivel de tensión y calzado dieléctrico');
      eppSet.add('Careta o gafas de protección contra arco/proyección');
    }
    if (conditions.workAtHeights) {
      eppSet.add('Casco de seguridad tipo II con barbuquejo de tres puntos (ANSI Z89.1)');
      eppSet.add('Arnés de cuerpo completo certificado ANSI Z359.11 y eslinga con absorbente de energía');
    }
    if (conditions.hotWork) {
      eppSet.add('Careta para soldar / esmerilar, peto, mangas y guantes de carnaza e indumentaria ignífuga');
    }
    if (eppSet.size === 0) {
      eppSet.add('Dotación laboral reglamentaria y calzado cerrado antideslizante acorde al área');
    }
    setMandatoryEpp(Array.from(eppSet));

    // 6. Prohibiciones y reglas críticas
    const rules: string[] = [
      'Prohibido iniciar o continuar la actividad si se detecta una condición insegura crítica sin controlar.',
      'Prohibido operar equipos, maquinaria o herramientas sin haber recibido capacitación previa o retirando sus guardas de protección.',
      'Prohibido el uso de elementos distractores (celular personal, audífonos musicales) durante las maniobras operativas críticas.'
    ];
    if (conditions.chemicalSubstances) {
      rules.push('Prohibido reenvasar sustancias químicas en recipientes de bebidas/alimentos o sin rotulado SGA.');
    }
    if (conditions.workAtHeights || conditions.confinedSpaces || conditions.hotWork || conditions.electricalOrHazardousEnergy || conditions.mechanicalLifting) {
      rules.push('Prohibido ejecutar esta tarea de alto riesgo en solitario o sin la verificación preoperacional / permiso aplicable vigente.');
    }
    setProhibitionsAndRules(rules);

    // 7. Actuación ante emergencias
    setRescuePlanSummary(
      conditions.workAtHeights || conditions.confinedSpaces
        ? 'Suspender inmediatamente la maniobra, activar la alarma y brigada de emergencias / rescatista en sitio, aplicar el plan de rescate técnico vertical/confinado sin improvisar maniobras individuales, prestar primeros auxilios y trasladar al centro asistencial reportando a la ARL.'
        : conditions.chemicalSubstances
        ? 'Suspender la fuente del derrame o exposición, consultar inmediatamente la sección 4 y 6 de la Ficha de Datos de Seguridad (FDS), usar ducha/lavaojos o kit de contención según aplique, activar la Brigada de Emergencias y reportar al área SST.'
        : 'Detener de inmediato el equipo o la actividad (accionar parada de emergencia si aplica), asegurar el área para evitar nuevos lesionados, notificar al supervisor y a la Brigada de Emergencias para primeros auxilios, y reportar el evento al área de SST.'
    );

    // 8. Referencias normativas reales según riesgos (sin inventar normas)
    const norms: string[] = [
      'Decreto 1072 de 2015 — Libro 2, Parte 2, Título 4, Capítulo 6 (Sistema de Gestión de la Seguridad y Salud en el Trabajo, Art. 2.2.4.6.12, 2.2.4.6.15 y 2.2.4.6.24).',
      'Resolución 0312 de 2019 — Estándares Mínimos del SG-SST (Estándar 4.2.3: Aplicación de procedimientos, instructivos y fichas técnicas de seguridad).',
      'Resolución 2400 de 1979 — Estatuto de Seguridad Industrial (Disposiciones sobre vivienda, higiene y seguridad en los establecimientos de trabajo).'
    ];
    if (conditions.workAtHeights) {
      norms.push('Resolución 4272 de 2021 — Requisitos mínimos de seguridad para el desarrollo de trabajo en alturas.');
    }
    if (conditions.confinedSpaces) {
      norms.push('Resolución 0491 de 2020 — Requisitos mínimos de seguridad para el desarrollo de trabajos en espacios confinados.');
    }
    if (conditions.chemicalSubstances) {
      norms.push('Decreto 1496 de 2018 y Resolución 0773 de 2021 — Aplicación del Sistema Globalmente Armonizado (SGA) de clasificación y etiquetado de productos químicos.');
    }
    if (conditions.electricalOrHazardousEnergy) {
      norms.push('Resolución 5018 de 2019 y Reglamento Técnico de Instalaciones Eléctricas (RETIE) — Lineamientos de seguridad eléctrica y control de energías peligrosas.');
    }
    if (conditions.roadSafetyDriving) {
      norms.push('Resolución 40595 de 2022 — Metodología para el diseño, implementación y verificación de los Planes Estratégicos de Seguridad Vial (PESV).');
    }
    setLegalReferences(norms);

    // 9. Integración inteligente de herramientas adicionales (sin asumir que todo requiere permiso)
    const requiresPermit =
      conditions.workAtHeights ||
      conditions.confinedSpaces ||
      conditions.hotWork ||
      conditions.electricalOrHazardousEnergy ||
      conditions.mechanicalLifting;

    const permitType: HighRiskTaskType | undefined = conditions.workAtHeights
      ? 'ALTURAS'
      : conditions.confinedSpaces
      ? 'ESPACIOS_CONFINADOS'
      : conditions.hotWork
      ? 'CALIENTE_SOLDADURA'
      : conditions.electricalOrHazardousEnergy
      ? 'ENERGIA_PELIGROSA_LOTO'
      : conditions.mechanicalLifting
      ? 'IZAJE_CARGAS'
      : undefined;

    const requiresAts =
      routineType !== 'RUTINARIA' ||
      requiresPermit ||
      activeSelectedHazards.some(h => h.riskLevel >= 600);

    const requiresPreInspection =
      conditions.machineryOrPowerTools ||
      equips.length > 0 ||
      tools.length > 0 ||
      requiresPermit ||
      conditions.roadSafetyDriving;

    const requiresLoto = conditions.electricalOrHazardousEnergy;

    setComplementaryTools({
      requiresAts,
      requiresWorkPermit: requiresPermit,
      permitType,
      requiresPreInspection,
      requiresLoto,
      requiresSpecificEppDelivery: eppSet.size > 0,
      requiresTraining: true,
      rationale: requiresPermit
        ? `Por involucrar ${permitType?.replace(/_/g, ' ')}, esta actividad requiere obligatoriamente Permiso de Trabajo previo, verificación preoperacional y personal con competencia vigente.`
        : `Esta es una actividad operativa (${routineType.toLowerCase()}) que NO requiere permiso especial de alto riesgo, pero sí exige control mediante este ${docTypeLabel.toLowerCase()}${requiresPreInspection ? ', verificación preoperacional de equipos/herramientas' : ''}${requiresAts ? ' y Análisis de Trabajo Seguro (ATS) cuando cambien las condiciones del entorno' : ''}.`
    });

    setStep(4);
  };

  const handleSaveProcedure = (approveAndPublish: boolean) => {
    if (!docTitle.trim() || !activityName.trim()) {
      showNotification('Ingrese el título y la actividad del documento', 'warning');
      return;
    }
    if (approveAndPublish && !professionalValidated) {
      showNotification('Marque la casilla de validación y aprobación del profesional competente antes de publicar', 'warning');
      return;
    }

    const prefix = docKind === 'INSTRUCTIVO' ? 'IN' : docKind === 'PROTOCOLO_PTS' ? 'PT' : 'PR';
    const fallbackCode = initialProcedure?.code || `${prefix}-SGSST-CTL-${String(Date.now()).slice(-3)}`;

    const payload: Omit<SafeWorkProcedure, 'id'> = {
      code: fallbackCode,
      title: docTitle.trim(),
      docKind,
      taskType: resolvedTaskCategory,
      version: initialProcedure?.version || '001',
      approvedDate: new Date().toISOString().split('T')[0],
      activityName: activityName.trim(),
      processName: processName.trim() || 'Operaciones',
      areaLocation: areaLocation.trim() || 'Área Operativa',
      targetRoles: targetRoles.length > 0 ? targetRoles : ['Personal Operativo'],
      routineType,
      objective: objective.trim(),
      scope: scope.trim(),
      responsibilities,
      resourcesAndTools: {
        equipments: equipmentsText.split(',').map(s => s.trim()).filter(Boolean),
        tools: toolsText.split(',').map(s => s.trim()).filter(Boolean),
        materialsAndChemicals: materialsText.split(',').map(s => s.trim()).filter(Boolean)
      },
      preExecutionChecks,
      criticalSteps: criticalSteps.map((s, idx) => ({ ...s, stepNumber: idx + 1 })),
      mandatoryEpp,
      prohibitionsAndRules,
      atmosphericTestingRequired: conditions.confinedSpaces,
      lockoutTagoutRequired: conditions.electricalOrHazardousEnergy || complementaryTools.requiresLoto,
      requiresSpecialPermit: complementaryTools.requiresWorkPermit,
      rescuePlanSummary: rescuePlanSummary.trim(),
      legalReferences,
      linkedIpevrHazardIds: selectedHazardIds,
      newIdentifiedHazards: newHazards,
      complementaryTools,
      status: approveAndPublish ? 'VIGENTE' : 'EN_REVISION',
      createdBy: sstResponsible?.fullName || defaultSstLeader || 'Profesional SST',
      approvedBy: approveAndPublish ? approverName : undefined,
      controlledDocumentId: initialProcedure?.controlledDocumentId,
      controlledDocumentCode: initialProcedure?.controlledDocumentCode,
      disseminations: initialProcedure?.disseminations || []
    };

    if (initialProcedure) {
      updateSafeWorkProcedure(initialProcedure.id, payload);
      if (approveAndPublish) {
        approveAndPublishSafeWorkProcedure(initialProcedure.id, approverName);
      }
      if (onSaved) onSaved({ ...payload, id: initialProcedure.id });
    } else {
      const created = addSafeWorkProcedure(payload, approveAndPublish);
      if (onSaved) onSaved(created);
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-blue-950 via-slate-900 to-blue-950 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-300">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30">
                  Estándar 4.2.3 • Asistente Inteligente SST
                </span>
                <span className="text-[10px] font-semibold text-slate-300">
                  Conectado con Matriz IPERV (4.1.1) y Control Documental (2.2.1)
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black tracking-tight mt-0.5">
                {initialProcedure
                  ? `Editar / Validar Documento: ${initialProcedure.title}`
                  : 'Generador Inteligente de Procedimientos, Instructivos y Protocolos SST'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { num: 1, label: '1. Tipo y Actividad' },
              { num: 2, label: '2. Contexto, Equipos y Condiciones' },
              { num: 3, label: '3. Cruce Matriz IPERV y Brechas' },
              { num: 4, label: '4. Borrador Estructurado, Validación y Aprobación' }
            ].map(item => (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num === 4 && criticalSteps.length === 0) {
                    generateStructuredDraftWithAi();
                  } else {
                    setStep(item.num as 1 | 2 | 3 | 4);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                  step === item.num
                    ? 'bg-blue-600 text-white shadow-xs'
                    : step > item.num
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {step > item.num && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <span className="text-[11px] text-slate-500 font-medium">
            La IA estructura el borrador; el profesional SST edita, valida y aprueba.
          </span>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* ============================================================== */}
          {/* PASO 1: SELECCIÓN DEL TIPO DE DOCUMENTO Y ACTIVIDAD             */}
          {/* ============================================================== */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                  1. Seleccione el Tipo de Documento SST a Elaborar *
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    {
                      kind: 'PROCEDIMIENTO' as SafeWorkDocKind,
                      codePrefix: 'PR-SGSST',
                      title: 'Procedimiento de Trabajo Seguro (PR)',
                      desc: 'Documento integral que define objetivo, alcance, responsables, secuencia detallada, controles y actuación ante emergencias de un proceso o actividad.'
                    },
                    {
                      kind: 'INSTRUCTIVO' as SafeWorkDocKind,
                      codePrefix: 'IN-SGSST',
                      title: 'Instructivo Operativo de Seguridad (IN)',
                      desc: 'Guía práctica y puntual paso a paso para operar de forma segura una máquina, equipo, herramienta o tarea específica en el puesto de trabajo.'
                    },
                    {
                      kind: 'PROTOCOLO_PTS' as SafeWorkDocKind,
                      codePrefix: 'PT-SGSST',
                      title: 'Protocolo / Estándar de Seguridad (PTS)',
                      desc: 'Estándar técnico de prevención y control para tareas críticas, manejo seguro de sustancias, bioseguridad o maniobras operativas especiales.'
                    }
                  ].map(card => (
                    <button
                      key={card.kind}
                      type="button"
                      onClick={() => {
                        setDocKind(card.kind);
                        if (activityName.trim()) {
                          const prefixLabel =
                            card.kind === 'INSTRUCTIVO'
                              ? 'Instructivo de Seguridad para'
                              : card.kind === 'PROTOCOLO_PTS'
                              ? 'Protocolo de Trabajo Seguro para'
                              : 'Procedimiento de Trabajo Seguro para';
                          setDocTitle(`${prefixLabel} ${activityName}`);
                        }
                      }}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        docKind === card.kind
                          ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 text-blue-800">
                          Código: {card.codePrefix}
                        </span>
                        {docKind === card.kind && (
                          <CheckCircle2 className="w-4 h-4 text-blue-600" />
                        )}
                      </div>
                      <div className="font-bold text-slate-900 text-sm">{card.title}</div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{card.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Selección de actividad desde Matriz IPERV o entrada libre */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-blue-600" />
                    2. Actividad u Operación que desea documentar *
                  </label>
                  <span className="text-[11px] text-blue-700 font-semibold">
                    {distinctIpevrActivities.length} actividades detectadas en su Matriz IPERV GTC 45
                  </span>
                </div>

                {distinctIpevrActivities.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Opción A — Seleccionar una actividad ya existente en la Matriz IPERV de la empresa (precarga proceso, área, cargos y peligros):
                    </label>
                    <select
                      value={selectedIpevrActivityKey}
                      onChange={e => handleSelectIpevrActivity(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold"
                    >
                      <option value="">-- Seleccionar actividad de la Matriz IPERV o escribir abajo --</option>
                      {distinctIpevrActivities.map(item => (
                        <option key={item.key} value={item.key}>
                          [{item.process}] {item.activity} — Zona: {item.zone} ({item.count} peligro(s) en IPERV)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nombre de la Actividad / Tarea a Documentar *
                    </label>
                    <input
                      type="text"
                      value={activityName}
                      onChange={e => {
                        const val = e.target.value;
                        setActivityName(val);
                        const prefixLabel =
                          docKind === 'INSTRUCTIVO'
                            ? 'Instructivo de Seguridad para'
                            : docKind === 'PROTOCOLO_PTS'
                            ? 'Protocolo de Trabajo Seguro para'
                            : 'Procedimiento de Trabajo Seguro para';
                        setDocTitle(val ? `${prefixLabel} ${val}` : '');
                      }}
                      placeholder="Ej: Operación de guillotina y corte, Cargue y descargue en bodega, Limpieza de equipos..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Título Oficial del Documento Controlado *
                    </label>
                    <input
                      type="text"
                      value={docTitle}
                      onChange={e => setDocTitle(e.target.value)}
                      placeholder="Ej: Procedimiento de Trabajo Seguro para..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PASO 2: PREGUNTAS DINÁMICAS SOBRE PROCESO, CARGO, EQUIPOS Y CONDICIONES */}
          {/* ============================================================== */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Proceso Asociado *
                  </label>
                  <input
                    type="text"
                    value={processName}
                    onChange={e => setProcessName(e.target.value)}
                    placeholder="Ej: Producción, Logística, Mantenimiento..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Área / Centro o Zona de Ejecución *
                  </label>
                  <input
                    type="text"
                    value={areaLocation}
                    onChange={e => setAreaLocation(e.target.value)}
                    placeholder="Ej: Planta Principal, Bodega, Taller, Oficinas..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Frecuencia / Rutinariedad de la Tarea
                  </label>
                  <select
                    value={routineType}
                    onChange={e => setRoutineType(e.target.value as 'RUTINARIA' | 'NO_RUTINARIA' | 'ESPORADICA')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold"
                  >
                    <option value="RUTINARIA">Rutinaria (Operación habitual diaria/semanal)</option>
                    <option value="NO_RUTINARIA">No Rutinaria (Eventual o variable)</option>
                    <option value="ESPORADICA">Esporádica / Mantenimiento o Intervención</option>
                  </select>
                </div>
              </div>

              {/* Selección de Cargos Ejecutantes y Supervisor */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Cargo(s) que ejecutan la actividad (seleccione de su base de trabajadores o agregue):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {distinctWorkerPositions.map(pos => {
                      const active = targetRoles.includes(pos);
                      return (
                        <button
                          key={pos}
                          type="button"
                          onClick={() =>
                            setTargetRoles(prev =>
                              prev.includes(pos) ? prev.filter(r => r !== pos) : [...prev, pos]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                            active
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {pos}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={targetRolesInput}
                      onChange={e => setTargetRolesInput(e.target.value)}
                      placeholder="Agregar otro cargo..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (targetRolesInput.trim() && !targetRoles.includes(targetRolesInput.trim())) {
                          setTargetRoles(prev => [...prev, targetRolesInput.trim()]);
                          setTargetRolesInput('');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-bold"
                    >
                      Añadir
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Responsable de Supervisión / Verificación en Campo
                  </label>
                  <MasterWorkerDropdown
                    value={supervisorRole}
                    onChange={setSupervisorRole}
                    placeholder="Seleccionar jefe de área o supervisor..."
                  />
                  <p className="text-[11px] text-slate-500">
                    Se incluirá en la matriz de responsabilidades del documento y en la verificación preoperacional.
                  </p>
                </div>
              </div>

              {/* Equipos, Herramientas y Materiales */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Equipos o Maquinaria Empleada
                  </label>
                  <input
                    type="text"
                    value={equipmentsText}
                    onChange={e => setEquipmentsText(e.target.value)}
                    placeholder="Ej: Impresora industrial, montacargas, compresor..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Herramientas Utilizadas
                  </label>
                  <input
                    type="text"
                    value={toolsText}
                    onChange={e => setToolsText(e.target.value)}
                    placeholder="Ej: Bisturí industrial, llaves, pulidora, carretilla..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Materiales o Sustancias Químicas
                  </label>
                  <input
                    type="text"
                    value={materialsText}
                    onChange={e => setMaterialsText(e.target.value)}
                    placeholder="Ej: Tintas, solventes, alcohol isopropílico, cajas..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  />
                  {allChemicals.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {allChemicals.slice(0, 4).map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setMaterialsText(prev =>
                              prev ? `${prev}, ${c.commercialName}` : c.commercialName
                            )
                          }
                          className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                        >
                          + {c.commercialName} (SGA)
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Condiciones de Ejecución (Sin asumir que todas las tareas requieren permiso especial) */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                    Condiciones Reales de Ejecución de la Actividad
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Seleccione únicamente las condiciones que realmente aplican (no todas las actividades requieren permisos especiales)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {[
                    { key: 'standardWorkstation', label: 'Operación en puesto / piso habitual (Sin permiso especial)' },
                    { key: 'manualLoadHandling', label: 'Manipulación manual o mecánica de cargas (Biomecánico)' },
                    { key: 'machineryOrPowerTools', label: 'Operación de maquinaria, partes móviles o herramientas de poder' },
                    { key: 'chemicalSubstances', label: 'Uso o manipulación de productos químicos (SGA / FDS)' },
                    { key: 'roadSafetyDriving', label: 'Conducción de vehículos o desplazamiento vial operativo' },
                    { key: 'electricalOrHazardousEnergy', label: 'Intervención eléctrica / Energías peligrosas (Requiere LOTO)' },
                    { key: 'workAtHeights', label: 'Trabajo en Alturas ≥ 2.0 m (Res. 4272/21 - Requiere Permiso)' },
                    { key: 'confinedSpaces', label: 'Espacios Confinados (Res. 0491/20 - Requiere Permiso)' },
                    { key: 'hotWork', label: 'Trabajo en Caliente / Soldadura / Chispa (Requiere Permiso)' },
                    { key: 'mechanicalLifting', label: 'Izaje mecánico crítico de cargas (Requiere Permiso)' }
                  ].map(item => {
                    const checked = conditions[item.key as keyof ExecutionConditionFlags];
                    return (
                      <label
                        key={item.key}
                        className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
                          checked
                            ? 'bg-blue-50 border-blue-400 text-blue-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e =>
                            setConditions(prev => ({
                              ...prev,
                              [item.key]: e.target.checked
                            }))
                          }
                          className="mt-0.5 rounded border-slate-300 text-blue-600"
                        />
                        <span className="text-[11px] leading-snug">{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PASO 3: CONSULTA AUTOMÁTICA IPERV + PREGUNTAS DE BRECHAS + PELIGROS NUEVOS */}
          {/* ============================================================== */}
          {step === 3 && (
            <div className="space-y-5">
              {/* 3.1 Peligros recuperados automáticamente de la Matriz IPERV */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-600" />
                      1. Peligros, Riesgos y Controles Recuperados de la Matriz IPERV GTC 45
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      AGAE consultó automáticamente la Matriz IPERV de la empresa para traer los peligros y controles existentes asociados a la actividad.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    {selectedHazardIds.length} peligro(s) vinculado(s)
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {matchedIpevrHazards.map(h => {
                    const isSelected = selectedHazardIds.includes(h.id);
                    return (
                      <div
                        key={h.id}
                        onClick={() =>
                          setSelectedHazardIds(prev =>
                            prev.includes(h.id) ? prev.filter(id => id !== h.id) : [...prev, h.id]
                          )
                        }
                        className={`p-3 rounded-xl border cursor-pointer transition ${
                          isSelected
                            ? 'bg-amber-50/60 border-amber-400 shadow-2xs'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800">
                            {h.classification} • {h.riskInterpretation}
                          </span>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded border-amber-400 text-amber-600"
                          />
                        </div>
                        <div className="font-bold text-slate-900 mt-1">{h.hazardDescription}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          <strong>Tarea/Fuente:</strong> {h.task || h.activity} • <strong>Efecto:</strong> {h.possibleEffects}
                        </div>
                        <div className="text-[10px] text-emerald-800 bg-emerald-50/80 px-2 py-1 rounded mt-1.5 border border-emerald-200">
                          <strong>Controles IPERV:</strong>{' '}
                          {[
                            h.existingControls?.source,
                            h.existingControls?.medium,
                            h.existingControls?.worker
                          ]
                            .filter(c => c && c !== 'Ninguno')
                            .join(' | ') || 'Ver medidas de intervención'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3.2 Información faltante y preguntas adicionales según riesgos detectados */}
              <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-200 space-y-3">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-950 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-blue-600" />
                    2. Información Complementaria según los Riesgos Detectados ({dynamicGapQuestions.length} pregunta(s))
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Para personalizar los controles operativos sin inventar requisitos, precise las siguientes condiciones específicas detectadas:
                  </p>
                </div>

                <div className="space-y-3">
                  {dynamicGapQuestions.map(q => (
                    <div key={q.id} className="bg-white p-3 rounded-lg border border-blue-200 space-y-1.5">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                        {q.badge}
                      </span>
                      <label className="block font-bold text-slate-800">{q.question}</label>
                      <input
                        type="text"
                        value={dynamicAnswers[q.id] || ''}
                        onChange={e =>
                          setDynamicAnswers(prev => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={q.placeholder}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* 3.3 Identificar peligros nuevos NO registrados en la Matriz IPERV y proponer su incorporación */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-orange-600" />
                      3. ¿Identificó algún Peligro Nuevo que aún NO esté en la Matriz IPERV? (Opcional)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Si al documentar la actividad detecta un peligro no registrado en la IPERV, regístrelo aquí para incluirlo en el procedimiento e incorporarlo a la Matriz GTC 45.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                  <select
                    value={newHazClass}
                    onChange={e => setNewHazClass(e.target.value as HazardClassificationType)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                  >
                    <option value="CONDICIONES_SEGURIDAD">Condiciones de Seguridad</option>
                    <option value="BIOMECANICO">Biomecánico</option>
                    <option value="FISICO">Físico</option>
                    <option value="QUIMICO">Químico</option>
                    <option value="BIOLOGICO">Biológico</option>
                    <option value="PSICOSOCIAL">Psicosocial</option>
                    <option value="FENOMENOS_NATURALES">Fenómenos Naturales</option>
                  </select>
                  <input
                    type="text"
                    value={newHazDesc}
                    onChange={e => setNewHazDesc(e.target.value)}
                    placeholder="Peligro (ej: Superficie caliente)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    value={newHazSource}
                    onChange={e => setNewHazSource(e.target.value)}
                    placeholder="Fuente (ej: Rodillo térmico)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    value={newHazEffect}
                    onChange={e => setNewHazEffect(e.target.value)}
                    placeholder="Consecuencia (ej: Quemadura)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    value={newHazControl}
                    onChange={e => setNewHazControl(e.target.value)}
                    placeholder="Control propuesto (ej: Guante térmico)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddNewHazardProposal(true)}
                    className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar al Procedimiento e Incorporar a Matriz IPERV (Validado)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddNewHazardProposal(false)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                  >
                    Solo proponer en borrador para revisión posterior
                  </button>
                </div>

                {newHazards.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {newHazards.map(nh => (
                      <div
                        key={nh.id}
                        className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-orange-200"
                      >
                        <div>
                          <span className="font-bold text-orange-900">[{nh.classification}] {nh.description}</span>
                          <span className="text-slate-600 ml-2">
                            • Fuente: {nh.source} • Control: {nh.proposedControl}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            nh.incorporatedToIpevr
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {nh.incorporatedToIpevr ? 'Incorporado a IPERV' : 'Propuesto para validación'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* PASO 4: BORRADOR ESTRUCTURADO, EDICIÓN Y APROBACIÓN PROFESIONAL */}
          {/* ============================================================== */}
          {step === 4 && (
            <div className="space-y-5">
              {/* Banner de gobernanza IA */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-extrabold text-amber-950">
                      Borrador Estructurado Generado con Asistencia de IA • Revisión del Profesional SST
                    </div>
                    <p className="text-[11px] text-amber-900 mt-0.5">
                      Este documento fue estructurado con base en la actividad seleccionada, sus respuestas operativas y los peligros reales de la Matriz IPERV. Revise, edite o complemente cualquier sección antes de aprobarlo y enviarlo a Control Documental.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={generateStructuredDraftWithAi}
                  className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 shrink-0"
                >
                  Regenerar con IA
                </button>
              </div>

              {/* 1. Objetivo y Alcance */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-slate-700 mb-1">
                    1. Objetivo del Documento *
                  </label>
                  <textarea
                    rows={3}
                    value={objective}
                    onChange={e => setObjective(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-slate-700 mb-1">
                    2. Alcance y Campo de Aplicación *
                  </label>
                  <textarea
                    rows={3}
                    value={scope}
                    onChange={e => setScope(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>

              {/* 2. Verificaciones de seguridad previas */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-extrabold uppercase text-slate-800">
                    3. Verificaciones Previas de Seguridad (Antes de Iniciar la Labor)
                  </label>
                  <button
                    type="button"
                    onClick={() => setPreExecutionChecks(prev => [...prev, 'Nueva verificación previa de seguridad...'])}
                    className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Añadir verificación
                  </button>
                </div>
                <div className="space-y-1.5">
                  {preExecutionChecks.map((chk, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="font-bold text-blue-700 w-5">{idx + 1}.</span>
                      <input
                        type="text"
                        value={chk}
                        onChange={e =>
                          setPreExecutionChecks(prev =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setPreExecutionChecks(prev => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Secuencia de trabajo paso a paso con peligros, consecuencias y controles */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-[11px] font-extrabold uppercase text-slate-800 block">
                      4. Secuencia de Trabajo Seguro Paso a Paso (Peligros, Consecuencias y Controles)
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Edite o agregue pasos operativos específicos de la actividad.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCriticalSteps(prev => [
                        ...prev,
                        {
                          stepNumber: prev.length + 1,
                          action: 'Describa el paso operativo...',
                          hazardsIdentified: 'Peligro asociado...',
                          potentialConsequences: 'Consecuencia potencial...',
                          safetyControl: 'Medida de control obligatoria...'
                        }
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar Paso
                  </button>
                </div>

                <div className="space-y-3">
                  {criticalSteps.map((st, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold text-[10px]">
                          PASO #{idx + 1}
                        </span>
                        {criticalSteps.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setCriticalSteps(prev => prev.filter((_, i) => i !== idx))}
                            className="text-rose-600 hover:underline text-[11px] flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" /> Eliminar paso
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-0.5">
                            Descripción del Paso / Maniobra
                          </label>
                          <textarea
                            rows={2}
                            value={st.action}
                            onChange={e =>
                              setCriticalSteps(prev =>
                                prev.map((item, i) => (i === idx ? { ...item, action: e.target.value } : item))
                              )
                            }
                            className="w-full p-2 rounded border border-slate-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-emerald-700 uppercase mb-0.5">
                            Controles Preventivos y Operativos de Seguridad
                          </label>
                          <textarea
                            rows={2}
                            value={st.safetyControl}
                            onChange={e =>
                              setCriticalSteps(prev =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, safetyControl: e.target.value } : item
                                )
                              )
                            }
                            className="w-full p-2 rounded border border-emerald-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-amber-700 uppercase mb-0.5">
                            Peligros Asociados al Paso
                          </label>
                          <input
                            type="text"
                            value={st.hazardsIdentified || ''}
                            onChange={e =>
                              setCriticalSteps(prev =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, hazardsIdentified: e.target.value } : item
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-rose-700 uppercase mb-0.5">
                            Consecuencias Potenciales
                          </label>
                          <input
                            type="text"
                            value={st.potentialConsequences || ''}
                            onChange={e =>
                              setCriticalSteps(prev =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, potentialConsequences: e.target.value } : item
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. EPP y Actuación ante Emergencias */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                  <label className="block text-[11px] font-extrabold uppercase text-slate-800">
                    5. Elementos de Protección Personal (EPP) Requeridos
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {mandatoryEpp.map((epp, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 text-purple-900 border border-purple-200 font-semibold"
                      >
                        <HardHat className="w-3 h-3 text-purple-600" />
                        {epp}
                        <button
                          type="button"
                          onClick={() => setMandatoryEpp(prev => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newEppItem}
                      onChange={e => setNewEppItem(e.target.value)}
                      placeholder="Añadir EPP específico..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newEppItem.trim()) {
                          setMandatoryEpp(prev => [...prev, newEppItem.trim()]);
                          setNewEppItem('');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 text-white font-bold"
                    >
                      + EPP
                    </button>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                  <label className="block text-[11px] font-extrabold uppercase text-slate-800">
                    6. Actuación en Caso de Emergencia / Rescate
                  </label>
                  <textarea
                    rows={4}
                    value={rescuePlanSummary}
                    onChange={e => setRescuePlanSummary(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>

              {/* 5. Integración Inteligente de Herramientas Adicionales */}
              <div className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      7. Integración Inteligente con Herramientas Operativas de AGAE
                    </h4>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      {complementaryTools.rationale}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { key: 'requiresPreInspection', label: 'Inspección Previa (4.2.4)' },
                    { key: 'requiresAts', label: 'Requiere ATS (Tarea No Rutinaria/Crítica)' },
                    { key: 'requiresWorkPermit', label: 'Permiso de Trabajo Especial (PTAR)' },
                    { key: 'requiresLoto', label: 'Bloqueo y Etiquetado (LOTO)' },
                    { key: 'requiresSpecificEppDelivery', label: 'Verificación de Entrega EPP (4.2.6)' }
                  ].map(item => {
                    const active = Boolean(complementaryTools[item.key as keyof SafeWorkComplementaryTools]);
                    return (
                      <label
                        key={item.key}
                        className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${
                          active
                            ? 'bg-white border-emerald-500 text-emerald-950 font-bold shadow-2xs'
                            : 'bg-white/60 border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={e =>
                            setComplementaryTools(prev => ({
                              ...prev,
                              [item.key]: e.target.checked
                            }))
                          }
                          className="rounded border-emerald-400 text-emerald-600"
                        />
                        <span className="text-[11px]">{item.label}</span>
                      </label>
                    );
                  })}
                </div>

                {onNavigateToModule && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-700">Accesos directos a módulos existentes:</span>
                    {complementaryTools.requiresPreInspection && (
                      <button
                        type="button"
                        onClick={() => onNavigateToModule('INSPECTIONS')}
                        className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold text-[11px] hover:bg-emerald-100 flex items-center gap-1"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" /> Ir a Inspecciones (4.2.4)
                      </button>
                    )}
                    {complementaryTools.requiresWorkPermit && (
                      <button
                        type="button"
                        onClick={() => onNavigateToModule('PERMITS')}
                        className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-[11px] hover:bg-amber-100 flex items-center gap-1"
                      >
                        <Flame className="w-3.5 h-3.5" /> Abrir Permisos de Trabajo (PTAR)
                      </button>
                    )}
                    {complementaryTools.requiresSpecificEppDelivery && (
                      <button
                        type="button"
                        onClick={() => onNavigateToModule('EPP')}
                        className="px-2.5 py-1 rounded-lg bg-white border border-purple-300 text-purple-900 font-bold text-[11px] hover:bg-purple-100 flex items-center gap-1"
                      >
                        <HardHat className="w-3.5 h-3.5" /> Ir a Entrega de EPP (4.2.6)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigateToModule('MATRIX')}
                      className="px-2.5 py-1 rounded-lg bg-white border border-blue-300 text-blue-800 font-bold text-[11px] hover:bg-blue-100 flex items-center gap-1"
                    >
                      <Layers className="w-3.5 h-3.5" /> Consultar Matriz IPERV (4.1.1)
                    </button>
                  </div>
                )}
              </div>

              {/* 6. Validación y Aprobación por el Profesional Competente */}
              <div className="bg-slate-900 text-white p-4 rounded-xl space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={professionalValidated}
                      onChange={e => setProfessionalValidated(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-emerald-400 text-emerald-500"
                    />
                    <div>
                      <span className="font-bold text-sm text-emerald-300 block">
                        He revisado, validado y apruebo técnicamente este documento como Profesional / Responsable del SG-SST
                      </span>
                      <span className="text-[11px] text-slate-300">
                        Al aprobarlo, se enviará automáticamente a Control Documental (2.2.1) asignando código oficial, versión, fecha de vigencia y trazabilidad a 20 años.
                      </span>
                    </div>
                  </label>

                  <div className="w-full md:w-72 shrink-0">
                    <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                      Profesional que Valida y Aprueba:
                    </label>
                    <input
                      type="text"
                      value={approverName}
                      onChange={e => setApproverName(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-semibold text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Anterior
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-100"
            >
              Cancelar
            </button>

            {step < 3 && (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !activityName.trim()) {
                    showNotification('Seleccione o escriba la actividad que desea documentar', 'warning');
                    return;
                  }
                  setStep((step + 1) as 1 | 2 | 3 | 4);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <span>Siguiente Paso</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={generateStructuredDraftWithAi}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generar Borrador Estructurado con IA</span>
              </button>
            )}

            {step === 4 && (
              <>
                <button
                  type="button"
                  onClick={() => handleSaveProcedure(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  <span>Guardar como Borrador en Revisión</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveProcedure(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
                >
                  <FolderArchive className="w-4 h-4" />
                  <span>Aprobar y Enviar a Control Documental (2.2.1)</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
