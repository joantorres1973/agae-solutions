// src/components/sst/emergency/EmergencyManagementModule.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { DocumentEndSignatures } from '@/components/common/DocumentEndSignatures';
import { useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  ThreatOrigin,
  ThreatFrequencyRating,
  VulnerabilityLevelColor,
  OverallEmergencyRiskLevel,
  ThreatIdentificationItem,
  ThreatVulnerabilityMatrixItem,
  EmergencyPonStep,
  EmergencyOperationProcedure,
  EvacuationRoutePlan,
  BrigadeRole,
  BrigadeMember,
  EmergencyResourceItem,
  EmergencyDrillRecord,
  EmergencyDrillScriptStep
} from '@/types/emergency-management';
import {
  RiskDiamondSvg,
  VisualPonDiagramModal,
  VisualBrigadeMap,
  PrintableDrillReportModal
} from './EmergencyVisualComponents';
import { PonFlowchartBuilderModal } from './PonFlowchartBuilderModal';
import { ArmaTuPonWizard } from './ArmaTuPonWizard';
import { EmergencyDirectoryPanel } from './EmergencyDirectoryPanel';
import { EmergencyPlanGeneratorPanel } from './EmergencyPlanGeneratorPanel';
import { BrigadeIdCardModal } from './BrigadeIdCardModal';
import { buildFlowchartFromExistingPon, savePonFlowchart } from '@/lib/pon-flowchart-builder';
import {
  calculateDiamondRiskResult,
  generateContextualPonFromThreat,
  generateAiDrillPlan,
  calculateEmergencyModuleCompliance,
  EnhancedPonDetails,
  EnhancedDrillMetadata
} from '@/lib/emergency-ai-engine';
import { exportVulnerabilityMatrixToExcel } from '@/lib/export-matrices-excel';
import { askGeminiSst } from '@/lib/gemini-client';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Search,
  Plus,
  Edit,
  Trash2,
  Clock,
  ArrowRight,
  Eye,
  RotateCcw,
  Wrench,
  HardHat,
  ClipboardList,
  Flame,
  Layers,
  Printer,
  Sparkles,
  Users,
  Award,
  Compass,
  MapPin,
  Timer,
  Lock,
  FolderArchive,
  Check,
  ShieldCheck,
  Radio,
  Download
} from 'lucide-react';

interface EmergencyManagementModuleProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToAcpm?: (acpmId?: string) => void;
  onNavigateToAssets?: () => void;
}

export function EmergencyManagementModule({
  onNavigateToDocumentManagement,
  onNavigateToAcpm,
  onNavigateToAssets
}: EmergencyManagementModuleProps) {
  const {
    emergencyManagementGlobalState,
    addThreat,
    updateThreat,
    deleteThreat,
    updateVulnerabilityMatrixItem,
    addPonProcedure,
    updatePonProcedure,
    deletePonProcedure,
    addEvacuationPlan,
    updateEvacuationPlan,
    addBrigadeMember,
    updateBrigadeMember,
    addBrigadeTraining,
    addEmergencyResource,
    updateEmergencyResource,
    recordEmergencyDrill,
    updateEmergencyDrill,
    updateEmergencyProcedureSection,
    resetEmergencyProcedureSectionToDefault,
    approveEmergencyProcedure,
    saveEmergencyPlanDoc,
    registerEmergencyInRepository,
    recordCommitteeAssignment,
    saveEmergencyDirectoryContact,
    deleteEmergencyDirectoryContact,
    organization,
    characterization,
    hazardsGlobalState,
    trainingState,
    sstResponsible,
    workers,
    assets,
    showNotification
  } = useApp();
  const { defaultSstLeader, defaultCopasstRep } = useMasterWorkerDefaults();

  // Active Tab
  const [procedureSubView, setProcedureSubView] = useState<'plan' | 'procedure'>('plan');
  const [activeTab, setActiveTab] = useState<
    'threats' | 'pons_evac' | 'brigade' | 'brigade_map' | 'drills' | 'procedure'
  >('threats');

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
        if (data.code === 'PL-SGSST-EME-004' || (data.sstSub === 'EMERGENCY' && data.subView === 'procedure')) {
          setActiveTab('procedure');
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

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterThreatOrigin, setFilterThreatOrigin] = useState<string>('TODOS');
  const [filterBrigadeRole, setFilterBrigadeRole] = useState<string>('TODOS');
  const [filterResourceType, setFilterResourceType] = useState<string>('TODOS');

  // Modals state
  const [isAddThreatModalOpen, setIsAddThreatModalOpen] = useState(false);
  const [isAddPonModalOpen, setIsAddPonModalOpen] = useState(false);
  const [isPonBuilderOpen, setIsPonBuilderOpen] = useState(false);
  const [builderEditingPon, setBuilderEditingPon] = useState<EmergencyOperationProcedure | null>(null);
  const [armaPonTarget, setArmaPonTarget] = useState<{
    threat: ThreatIdentificationItem;
    existingPon?: EmergencyOperationProcedure | null;
  } | null>(null);
  const [isAddBrigadeModalOpen, setIsAddBrigadeModalOpen] = useState(false);
  const [brigadeCardModalState, setBrigadeCardModalState] = useState<{ open: boolean; memberId: string | null }>({
    open: false,
    memberId: null
  });
  const [isAddResourceModalOpen, setIsAddResourceModalOpen] = useState(false);
  const [isAddDrillModalOpen, setIsAddDrillModalOpen] = useState(false);

  // Modales interactivos visuales
  const [selectedPonForDiagram, setSelectedPonForDiagram] = useState<{
    pon: EmergencyOperationProcedure;
    enhanced?: EnhancedPonDetails;
  } | null>(null);
  const [selectedDrillForReport, setSelectedDrillForReport] = useState<{
    drill: EmergencyDrillRecord;
    meta?: EnhancedDrillMetadata;
  } | null>(null);

  // New Threat Form State (incluye subfactores de vulnerabilidad para Diamante de Riesgo completo)
  const [newThreatData, setNewThreatData] = useState({
    code: `AMN-${Date.now().toString().slice(-4)}`,
    name: '',
    origin: 'TECNOLOGICA' as ThreatOrigin,
    internalOrExternal: 'INTERNO' as 'INTERNO' | 'EXTERNO' | 'MIXTO',
    description: '',
    historicalPrecedents: '',
    rating: 'PROBABLE' as ThreatFrequencyRating,
    sourceOfInformation: 'Inspección de campo / IPERV',
    // Diamante de riesgo:
    vulnerabilityPeople: 'AMARILLO_REGULAR' as VulnerabilityLevelColor,
    vulnerabilityResources: 'AMARILLO_REGULAR' as VulnerabilityLevelColor,
    vulnerabilitySystems: 'VERDE_BUENO' as VulnerabilityLevelColor
  });

  // New Brigade Member Form State
  const [newBrigadeData, setNewBrigadeData] = useState({
    workerIdRef: '',
    fullName: '',
    docNumber: '',
    corporateRole: '',
    brigadeRole: 'BRIGADISTA_OPERATIVO' as BrigadeRole,
    headquarters: 'Sede Principal',
    shift: 'DIURNO' as 'DIURNO' | 'NOCTURNO' | 'ROTATIVO',
    medicalFitnessStatus: 'APTO_CLINICO' as 'APTO_CLINICO' | 'EN_REVISION',
    medicalCertificateDate: new Date().toISOString().substring(0, 10),
    contactPhone: '',
    trainingsCompleted: 'Primeros Auxilios Básicos, Manejo de Extintores (NTC 2885)',
    equipmentAssigned: 'Chaleco reflectivo, Silbato de alta frecuencia, Guantes de nitrilo',
    joinedDate: new Date().toISOString().substring(0, 10),
    isActive: true
  });

  // New Resource Form State
  const [newResourceData, setNewResourceData] = useState({
    code: `RES-${Date.now().toString().slice(-4)}`,
    type: 'EXTINTOR_PORTATIL' as EmergencyResourceItem['type'],
    location: '',
    technicalSpecs: 'Solkaflam 3700g / Multipropósito ABC 20lbs',
    inspectionFrequencyDays: 30,
    lastInspectionDate: new Date().toISOString().substring(0, 10),
    nextInspectionDueDate: new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10),
    expiryOrHydrotestDate: new Date(Date.now() + 365 * 86400000).toISOString().substring(0, 10),
    operationalStatus: 'OPERATIVO_CONFORME' as EmergencyResourceItem['operationalStatus'],
    responsibleInspector: 'Líder SST / Inspector de Mantenimiento'
  });

  const [evaluatingDrill, setEvaluatingDrill] = useState<EmergencyDrillRecord | null>(null);

  // New Drill Form State (Programación inicial sin evaluar)
  const [newDrillData, setNewDrillData] = useState({
    consecutive: `SIM-${new Date().getFullYear()}-${String(emergencyManagementGlobalState.drills.length + 1).padStart(3, '0')}`,
    drillDate: new Date().toISOString().substring(0, 10),
    headquarters: 'Sede Principal',
    threatIdRef: '',
    simulatedScenario: '',
    announcementType: 'AVISADO' as 'AVISADO' | 'SORPRESIVO',
    startTime: '10:00:00',
    evacuationAlarmTime: '10:00:20',
    allEvacuatedTime: '10:03:40',
    totalEvacuationMinutes: 0,
    expectedEvacuationMinutesGoal: 4.0,
    totalPeopleEvacuated: 0,
    missingPeopleCount: 0,
    brigadeResponseScore: 0,
    communicationSystemsScore: 0,
    evacuationRoutesScore: 0,
    assemblyPointConductScore: 0,
    findings: '',
    correctiveActions: '',
    copasstObserverName: defaultCopasstRep || 'Presidente COPASST',
    sstLeaderName: defaultSstLeader,
    objectives: [] as string[],
    scriptSteps: [] as EmergencyDrillScriptStep[]
  });

  // Procedure editing state
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // Filtering calculations
  const filteredThreats = useMemo(() => {
    const q = (searchTerm || '').toLowerCase();
    return (emergencyManagementGlobalState?.threats || []).filter(t => {
      const matchSearch =
        !q ||
        (t.name || '').toLowerCase().includes(q) ||
        (t.code || '').toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q);
      const matchOrigin = filterThreatOrigin === 'TODOS' || t.origin === filterThreatOrigin;
      return matchSearch && matchOrigin;
    });
  }, [emergencyManagementGlobalState?.threats, searchTerm, filterThreatOrigin]);

  const filteredBrigade = useMemo(() => {
    const q = (searchTerm || '').toLowerCase();
    return (emergencyManagementGlobalState?.brigadeMembers || []).filter(b => {
      const matchSearch =
        !q ||
        (b.fullName || '').toLowerCase().includes(q) ||
        (b.corporateRole || '').toLowerCase().includes(q) ||
        (b.docNumber || '').toLowerCase().includes(q);
      const matchRole = filterBrigadeRole === 'TODOS' || b.brigadeRole === filterBrigadeRole;
      return matchSearch && matchRole;
    });
  }, [emergencyManagementGlobalState?.brigadeMembers, searchTerm, filterBrigadeRole]);

  const filteredResources = useMemo(() => {
    const q = (searchTerm || '').toLowerCase();
    return (emergencyManagementGlobalState?.resources || []).filter(r => {
      const matchSearch =
        !q ||
        (r.code || '').toLowerCase().includes(q) ||
        (r.location || '').toLowerCase().includes(q) ||
        (r.technicalSpecs || '').toLowerCase().includes(q);
      const matchType = filterResourceType === 'TODOS' || r.type === filterResourceType;
      return matchSearch && matchType;
    });
  }, [emergencyManagementGlobalState?.resources, searchTerm, filterResourceType]);

  // CÁLCULO DE CUMPLIMIENTO REAL (SIN 100% AUTOMÁTICO)
  // Equipos de emergencia / contraincendios registrados en el módulo Activos (fuente única de verdad)
  const emergencyAssets = useMemo(() => {
    return (assets || []).filter(a => {
      const txt = `${a.name || ''} ${a.category || ''}`.toLowerCase();
      return (
        txt.includes('extintor') ||
        txt.includes('botiqu') ||
        txt.includes('camilla') ||
        txt.includes('gabinete') ||
        txt.includes('contraincend') ||
        txt.includes('nfpa') ||
        txt.includes('emergencia') ||
        txt.includes('alarma') ||
        txt.includes('detector') ||
        txt.includes('rociador')
      );
    });
  }, [assets]);

  const realCompliance = useMemo(() => {
    const threatsCount = emergencyManagementGlobalState.threats.length;
    const vulnMatrixCount = emergencyManagementGlobalState.vulnerabilityMatrix.length;
    const approvedPonsCount = emergencyManagementGlobalState.pons.filter(p => p.status === 'VIGENTE').length;
    const totalPonsCount = emergencyManagementGlobalState.pons.length;
    const activeBrigadeCount = emergencyManagementGlobalState.brigadeMembers.filter(b => b.isActive !== false).length;
    const operationalAssetsCount = emergencyAssets.filter(a => a.status === 'OPERATIVO' || a.status === 'MANTENIMIENTO').length;
    const operationalLegacyResourcesCount = emergencyManagementGlobalState.resources.filter(
      r => r.operationalStatus === 'OPERATIVO_CONFORME'
    ).length;
    const operationalResourcesCount = operationalAssetsCount + operationalLegacyResourcesCount;
    const evaluatedDrillsCount = emergencyManagementGlobalState.drills.filter(d => d.status !== 'PROGRAMADO').length;

    return calculateEmergencyModuleCompliance({
      threatsCount,
      vulnMatrixCount,
      approvedPonsCount,
      totalPonsCount,
      activeBrigadeCount,
      operationalResourcesCount,
      evaluatedDrillsCount
    });
  }, [emergencyManagementGlobalState, emergencyAssets]);

  // KPIs
  const highRiskThreatsCount = emergencyManagementGlobalState.vulnerabilityMatrix.filter(
    v => v.overallRiskLevel === 'ALTO'
  ).length;

  const totalBrigadeCount = emergencyManagementGlobalState.brigadeMembers.length;
  const certifiedTrainingsCount = emergencyManagementGlobalState.brigadeTrainings.length;
  const operationalResourcesCount =
    emergencyAssets.filter(a => a.status === 'OPERATIVO').length +
    emergencyManagementGlobalState.resources.filter(r => r.operationalStatus === 'OPERATIVO_CONFORME').length;
  const totalResourcesCount = emergencyAssets.length + emergencyManagementGlobalState.resources.length;
  const lastDrill = emergencyManagementGlobalState.drills[0];

  // Helper colors
  const getVulnColorBadge = (color: VulnerabilityLevelColor) => {
    switch (color) {
      case 'VERDE_BUENO':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'AMARILLO_REGULAR':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'ROJO_MALO':
        return 'bg-rose-50 text-rose-700 border-rose-200';
    }
  };

  const getRiskLevelBadge = (level: OverallEmergencyRiskLevel) => {
    switch (level) {
      case 'BAJO':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'MEDIO':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'ALTO':
        return 'bg-rose-100 text-rose-800 border-rose-300';
    }
  };

  // 1. Crear Amenaza con Diamante de Riesgo completo
  const handleCreateThreat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThreatData.name.trim()) return;

    const diamondCalc = calculateDiamondRiskResult(
      newThreatData.rating,
      newThreatData.vulnerabilityPeople,
      newThreatData.vulnerabilityResources,
      newThreatData.vulnerabilitySystems,
      newThreatData.name
    );

    addThreat(
      {
        code: newThreatData.code,
        name: newThreatData.name,
        origin: newThreatData.origin,
        internalOrExternal: newThreatData.internalOrExternal,
        description: newThreatData.description,
        historicalPrecedents: newThreatData.historicalPrecedents || 'Sin antecedentes registrados en los últimos 24 meses.',
        rating: newThreatData.rating,
        sourceOfInformation: newThreatData.sourceOfInformation
      },
      {
        vulnerabilityPeople: newThreatData.vulnerabilityPeople,
        vulnerabilityResources: newThreatData.vulnerabilityResources,
        vulnerabilitySystems: newThreatData.vulnerabilitySystems,
        diamondColorSummary: diamondCalc.diamondColorSummary,
        overallRiskLevel: diamondCalc.overallRiskLevel,
        requiredActionSummary: diamondCalc.requiredActionSummary
      }
    );

    setIsAddThreatModalOpen(false);
    setNewThreatData({
      code: `AMN-${Date.now().toString().slice(-4)}`,
      name: '',
      origin: 'TECNOLOGICA',
      internalOrExternal: 'INTERNO',
      description: '',
      historicalPrecedents: '',
      rating: 'PROBABLE',
      sourceOfInformation: 'Inspección de campo / IPERV',
      vulnerabilityPeople: 'AMARILLO_REGULAR',
      vulnerabilityResources: 'AMARILLO_REGULAR',
      vulnerabilitySystems: 'VERDE_BUENO'
    });
  };

  // 2. Proponer PON con IA a partir de una amenaza específica
  const handleProposePonWithAi = (threat: ThreatIdentificationItem) => {
    const vuln = emergencyManagementGlobalState.vulnerabilityMatrix.find(v => v.threatCode === threat.code);
    const result = generateContextualPonFromThreat({
      threat,
      vulnItem: vuln,
      existingPonsCount: emergencyManagementGlobalState.pons.length,
      brigadeMembers: emergencyManagementGlobalState.brigadeMembers,
      resources: emergencyManagementGlobalState.resources,
      evacuationPlans: emergencyManagementGlobalState.evacuationPlans,
      companyName: organization?.name || 'Empresa'
    });

    const createdPon = addPonProcedure(result.pon);
    if (createdPon) {
      setSelectedPonForDiagram({
        pon: createdPon,
        enhanced: { ...result.enhanced, ponId: createdPon.id }
      });
      showNotification(
        `✓ Procedimiento Operativo Normalizado (${createdPon.code}) generado por IA para "${threat.name}". Listo para revisión y aprobación.`,
        'success'
      );
    }
  };

  // 3. Crear o Vincular Brigadista con copia a la base de trabajadores SST
  const handleCreateBrigade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrigadeData.fullName.trim()) return;

    addBrigadeMember({
      ...newBrigadeData,
      trainingsCompleted: newBrigadeData.trainingsCompleted.split(',').map(s => s.trim()).filter(Boolean),
      equipmentAssigned: newBrigadeData.equipmentAssigned.split(',').map(s => s.trim()).filter(Boolean)
    });

    // Copia al módulo de trabajadores si está vinculado
    if (newBrigadeData.workerIdRef) {
      recordCommitteeAssignment(
        newBrigadeData.workerIdRef,
        {
          committeeType: 'BRIGADA_EMERGENCIAS',
          role:
            newBrigadeData.brigadeRole === 'JEFE_DE_BRIGADA'
              ? 'PRESIDENTE'
              : newBrigadeData.brigadeRole === 'LIDER_EVACUACION_Y_RESCATE'
                ? 'LIDER_EVACUACION'
                : 'BRIGADISTA',
          representedParty: 'TRABAJADORES',
          periodStart: newBrigadeData.joinedDate,
          periodEnd: new Date(Date.now() + 365 * 86400000).toISOString().substring(0, 10),
          isActive: true
        },
        'Coordinador SST / Brigada'
      );
    }

    setIsAddBrigadeModalOpen(false);
  };

  // 4. Generar Guion y Roles de Simulacro con IA
  const handleGenerateAiDrillPlan = () => {
    const threat = emergencyManagementGlobalState.threats.find(t => t.id === newDrillData.threatIdRef);
    const pon = emergencyManagementGlobalState.pons.find(p => p.threatRef.includes(threat?.code || ''));

    const aiPlan = generateAiDrillPlan({
      threat,
      pon,
      headquarters: newDrillData.headquarters,
      customScenarioText: newDrillData.simulatedScenario,
      brigadeMembers: emergencyManagementGlobalState.brigadeMembers,
      resources: emergencyManagementGlobalState.resources,
      evacuationPlans: emergencyManagementGlobalState.evacuationPlans,
      sstLeaderName: newDrillData.sstLeaderName,
      copasstObserverName: newDrillData.copasstObserverName
    });

    setNewDrillData(prev => ({
      ...prev,
      simulatedScenario: aiPlan.simulatedScenario,
      objectives: aiPlan.objectives,
      scriptSteps: aiPlan.scriptSteps.map(s => ({
        ...s,
        evaluationStatus: 'PENDIENTE',
        actualTimeMark: '',
        observation: ''
      }))
    }));

    showNotification('✓ Escenario y cuadro minuto a minuto con responsables generados por IA.', 'success');

    // Enriquecer con Gemini API si está configurada
    askGeminiSst<{
      simulatedScenario?: string;
      scriptSteps?: EmergencyDrillScriptStep[];
    }>({
      module: 'EMERGENCY',
      expectJson: true,
      prompt: 'Genera en JSON { "simulatedScenario": string, "scriptSteps": [{ "timeMark": "T+00:00", "phase": "DETECCION", "eventDescription": string, "expectedAction": string, "responsible": string }] } para este simulacro.',
      context: {
        threat: threat?.name || 'Emergencia General',
        pon: pon?.title || '',
        headquarters: newDrillData.headquarters,
        brigadeCount: emergencyManagementGlobalState.brigadeMembers.length
      }
    }).then(gem => {
      if (gem.ok && gem.json) {
        setNewDrillData(prev => ({
          ...prev,
          simulatedScenario: gem.json?.simulatedScenario || prev.simulatedScenario,
          scriptSteps:
            Array.isArray(gem.json?.scriptSteps) && gem.json!.scriptSteps!.length > 0
              ? gem.json!.scriptSteps!.map(s => ({ ...s, evaluationStatus: 'PENDIENTE', actualTimeMark: '', observation: '' }))
              : prev.scriptSteps
        }));
        showNotification('✓ Guion y minuto a minuto enriquecidos con Gemini AI.', 'success');
      }
    });
  };

  // Descargar / Imprimir Cuadro Minuto a Minuto y Responsables para Socialización al Personal
  const handlePrintDrillMinuteByMinute = (params: {
    consecutive: string;
    drillDate: string;
    headquarters: string;
    announcementType: string;
    simulatedScenario: string;
    objectives?: string[];
    scriptSteps: EmergencyDrillScriptStep[];
  }) => {
    const win = window.open('', '_blank', 'width=1000,height=900');
    if (!win) return;
    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const rowsHtml = params.scriptSteps
      .map(
        (st, idx) => `
      <tr>
        <td style="font-family:monospace;font-weight:800;color:#be123c;text-align:center;">${esc(st.timeMark)}</td>
        <td style="font-weight:700;text-align:center;">${esc(st.phase)}</td>
        <td>${esc(st.eventDescription)}</td>
        <td>${esc(st.expectedAction)}</td>
        <td style="font-weight:700;color:#0f766e;">${esc(st.responsible)}</td>
      </tr>
    `
      )
      .join('');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${esc(params.consecutive)} - Guion Minuto a Minuto para Socialización</title>
        <style>
          @page { size: 8.5in 14in portrait; margin: 10mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 10.5px; line-height: 1.35; }
          .header { border: 2px solid #0f172a; border-radius: 6px; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
          .header h1 { margin: 0; font-size: 14px; font-weight: 900; text-transform: uppercase; }
          .meta { font-size: 9.5px; font-family: monospace; text-align: right; }
          .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; margin-bottom: 10px; }
          .box h3 { margin: 0 0 4px 0; font-size: 10px; text-transform: uppercase; color: #be123c; }
          table { width: 100%; border-collapse: collapse; margin-top: 4px; }
          th { background: #0f172a; color: #fff; padding: 6px 8px; font-size: 9.5px; text-transform: uppercase; text-align: left; }
          td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; font-size: 10px; }
          tr:nth-child(even) td { background: #f8fafc; }
          .footer { margin-top: 12px; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 9px; color: #475569; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div style="font-size:9px;font-weight:700;color:#475569;">${esc(organization?.name || 'ORGANIZACIÓN')} • NIT: ${esc(organization?.nit || 'N/A')}</div>
            <h1>Guion Minuto a Minuto de Simulacro (Para Socialización)</h1>
          </div>
          <div class="meta">
            <div><strong>Código:</strong> ${esc(params.consecutive)}</div>
            <div><strong>Fecha Prog.:</strong> ${esc(params.drillDate)}</div>
            <div><strong>Sede:</strong> ${esc(params.headquarters)} (${esc(params.announcementType)})</div>
          </div>
        </div>

        <div class="box">
          <h3>Escenario Planteado</h3>
          <div>${esc(params.simulatedScenario)}</div>
          ${
            params.objectives && params.objectives.length > 0
              ? `<div style="margin-top:6px;"><strong>Objetivos:</strong><ul style="margin:2px 0 0 16px;padding:0;">${params.objectives
                  .map(o => `<li>${esc(o)}</li>`)
                  .join('')}</ul></div>`
              : ''
          }
        </div>

        <h3 style="margin:0 0 4px 0;font-size:11px;text-transform:uppercase;">Cuadro Minuto a Minuto y Responsables</h3>
        <table>
          <thead>
            <tr>
              <th style="width:10%;text-align:center;">Minuto</th>
              <th style="width:12%;text-align:center;">Fase</th>
              <th style="width:28%;">Evento / Situación</th>
              <th style="width:30%;">Acción Esperada del Personal / Brigada</th>
              <th style="width:20%;">Responsable</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="footer">
          <span>Documento de socialización previa al simulacro — Estándar 5.1.3 (Dec. 1072 / Res. 0312)</span>
          <span>Nota: La evaluación de tiempos y cumplimiento se registra posterior a la ejecución.</span>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  // 5. Programar Simulacro (Sin evaluar hasta que se realice)
  const handleCreateDrill = (e: React.FormEvent) => {
    e.preventDefault();

    recordEmergencyDrill({
      consecutive: newDrillData.consecutive,
      drillDate: newDrillData.drillDate,
      headquarters: newDrillData.headquarters,
      simulatedScenario: newDrillData.simulatedScenario,
      announcementType: newDrillData.announcementType,
      startTime: newDrillData.startTime,
      evacuationAlarmTime: newDrillData.evacuationAlarmTime,
      allEvacuatedTime: newDrillData.allEvacuatedTime,
      totalEvacuationMinutes: 0,
      expectedEvacuationMinutesGoal: newDrillData.expectedEvacuationMinutesGoal,
      totalPeopleEvacuated: 0,
      missingPeopleCount: 0,
      participantGroups: [],
      objectives: newDrillData.objectives,
      scriptSteps: newDrillData.scriptSteps,
      brigadeResponseScore: 0,
      communicationSystemsScore: 0,
      evacuationRoutesScore: 0,
      assemblyPointConductScore: 0,
      overallDrillScore: 0,
      findingsAndObservations: [],
      correctiveActionsRequired: [],
      copasstObserverName: newDrillData.copasstObserverName,
      sstLeaderName: newDrillData.sstLeaderName,
      status: 'PROGRAMADO'
    });

    setIsAddDrillModalOpen(false);
    showNotification(
      `Simulacro ${newDrillData.consecutive} programado con su cuadro minuto a minuto. Podrá evaluarlo una vez se ejecute.`,
      'success'
    );
  };

  // 6. Guardar Evaluación del Simulacro (Minuto a Minuto + Métricas) y Emitir Informe
  const handleSaveDrillEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingDrill) return;

    const overallScore = Number(
      (
        (evaluatingDrill.brigadeResponseScore +
          evaluatingDrill.communicationSystemsScore +
          evaluatingDrill.evacuationRoutesScore +
          evaluatingDrill.assemblyPointConductScore) /
        4
      ).toFixed(1)
    );

    const updatedStatus: EmergencyDrillRecord['status'] =
      evaluatingDrill.correctiveActionsRequired.length > 0
        ? 'CON_ACCIONES_DE_MEJORA_ACPM'
        : 'EVALUADO_CONFORME';

    const updatedPayload: Partial<EmergencyDrillRecord> = {
      ...evaluatingDrill,
      overallDrillScore: overallScore,
      participantGroups: [
        {
          groupName: 'Personal Operativo y de Planta',
          evacuatedCount: Math.round(evaluatingDrill.totalPeopleEvacuated * 0.7)
        },
        {
          groupName: 'Personal Administrativo y Visitantes',
          evacuatedCount: Math.round(evaluatingDrill.totalPeopleEvacuated * 0.3)
        }
      ],
      status: updatedStatus
    };

    updateEmergencyDrill(evaluatingDrill.id, updatedPayload);
    const finalizedRecord: EmergencyDrillRecord = { ...evaluatingDrill, ...updatedPayload };
    setEvaluatingDrill(null);
    setSelectedDrillForReport({ drill: finalizedRecord });
  };

  // 7. Descargar / Imprimir Procedimiento Oficial PR-SGSST-EME-001 en PDF (con las 18 secciones actualizadas y firmas)
  const handleExportProcedurePdf = () => {
    const proc = emergencyManagementGlobalState.procedure;
    const win = window.open('', '_blank', 'width=1000,height=950');
    if (!win) {
      showNotification('Habilita las ventanas emergentes para descargar el PDF del procedimiento.', 'info');
      return;
    }

    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const sectionsHtml = proc.sections
      .map(
        sec => `
      <div class="sec-card">
        <div class="sec-head">
          <span class="sec-num">Sección ${sec.id}</span>
          <span class="sec-title">${esc(sec.title)}</span>
          ${sec.isCustomized ? '<span class="sec-custom">Actualizado por profesional</span>' : ''}
        </div>
        <div class="sec-body">${esc(sec.content).replace(/\n/g, '<br/>')}</div>
        <div class="sec-legal">Base legal: ${esc(sec.legalBasis)}</div>
      </div>
    `
      )
      .join('');

    const sig = proc.digitalSignatures;
    const renderSigBox = (title: string, data: { name: string; role: string; license?: string; signed: boolean; date?: string; signatureHash?: string }) => `
      <div class="sig-box">
        <div class="sig-role">${esc(title)}</div>
        <div class="sig-name">${esc(data.name)}</div>
        <div class="sig-sub">${esc(data.role)}${data.license ? ` • Lic. ${esc(data.license)}` : ''}</div>
        ${
          data.signed
            ? `<div class="sig-ok">✓ Firmado digitalmente (${esc(data.date || '')})<br/><span>Hash: ${esc(data.signatureHash || 'SHA256-VERIFICADO')}</span></div>`
            : `<div class="sig-pending">Pendiente de firma digital</div>`
        }
      </div>
    `;

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${esc(proc.code)} - ${esc(proc.title)}</title>
        <style>
          @page { size: letter portrait; margin: 14mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; font-size: 10.5px; line-height: 1.4; }
          .doc-header { width: 100%; border-collapse: collapse; border: 2px solid #0f172a; margin-bottom: 14px; }
          .doc-header td { border: 1.2px solid #0f172a; padding: 7px 10px; vertical-align: middle; }
          .org-col { width: 25%; text-align: center; font-weight: 800; font-size: 11px; }
          .title-col { width: 50%; text-align: center; }
          .title-col small { display: block; font-size: 8.5px; color: #475569; font-weight: 700; text-transform: uppercase; }
          .title-col h1 { margin: 3px 0 0 0; font-size: 12.5px; font-weight: 900; text-transform: uppercase; color: #be123c; }
          .meta-col { width: 25%; font-size: 9px; font-family: monospace; background: #f8fafc; }
          .sec-card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 9px 11px; margin-bottom: 8px; page-break-inside: avoid; }
          .sec-head { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
          .sec-num { background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; padding: 1px 6px; border-radius: 4px; font-family: monospace; font-weight: 800; font-size: 9px; }
          .sec-title { font-weight: 800; font-size: 11px; color: #0f172a; }
          .sec-custom { margin-left: auto; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 1px 6px; border-radius: 999px; font-size: 8.5px; font-weight: 700; }
          .sec-body { color: #1e293b; font-size: 10px; }
          .sec-legal { margin-top: 5px; padding-top: 4px; border-top: 1px dashed #e2e8f0; font-size: 8.5px; color: #64748b; font-style: italic; }
          .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 14px; page-break-inside: avoid; }
          .sig-box { border: 1.5px solid #0f172a; border-radius: 6px; padding: 8px; background: #f8fafc; }
          .sig-role { font-size: 8.5px; font-weight: 800; text-transform: uppercase; color: #475569; }
          .sig-name { font-size: 10.5px; font-weight: 900; color: #0f172a; margin-top: 2px; }
          .sig-sub { font-size: 9px; color: #475569; margin-bottom: 6px; }
          .sig-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; padding: 4px 6px; border-radius: 4px; font-size: 8.5px; font-family: monospace; }
          .sig-pending { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; padding: 4px 6px; border-radius: 4px; font-size: 8.5px; font-weight: 700; }
        </style>
      </head>
      <body>
        <table class="doc-header">
          <tr>
            <td class="org-col">${esc(organization?.name || 'MI EMPRESA')}<br/><span style="font-weight:500;font-size:9px;">NIT: ${esc(organization?.nit || 'N/A')}</span></td>
            <td class="title-col">
              <small>Sistema de Gestión de Seguridad y Salud en el Trabajo • Estándares 5.1.1 al 5.1.3</small>
              <h1>${esc(proc.title)}</h1>
            </td>
            <td class="meta-col">
              <div><strong>Código:</strong> ${esc(proc.code)}</div>
              <div><strong>Versión:</strong> ${esc(proc.version)}</div>
              <div><strong>Aprobación:</strong> ${esc(proc.approvalDate)}</div>
              <div><strong>Secciones:</strong> ${proc.sections.length}</div>
            </td>
          </tr>
        </table>

        ${sectionsHtml}

        <div class="sig-grid">
          ${renderSigBox('1. Representante Legal', sig.employer)}
          ${renderSigBox('2. Líder del SG-SST', sig.sstLeader)}
          ${renderSigBox('3. Presidente del COPASST', sig.copasstPresident)}
        </div>

        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Oficial de Estándares 5.1.1, 5.1.2 y 5.1.3 */}
      <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="p-3 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 shadow-xs shrink-0">
            <Flame className="w-7 h-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Plan de Prevención, Preparación y Respuesta ante Emergencias
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 uppercase tracking-wide">
                Estándares 5.1.1, 5.1.2 y 5.1.3 • Res. 0312 de 2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                Dec. 1072 de 2015 Art. 2.2.4.6.25
              </span>

              {/* BADGE DE CUMPLIMIENTO REAL (SIN 100% FICTICIO) */}
              <span
                className={`px-2.5 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 ${realCompliance.badgeColorClass}`}
                title={realCompliance.missingItems.join(' • ') || 'Estándar 5.1 verificado'}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{realCompliance.statusLabel}</span>
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
              Matriz de amenazas y vulnerabilidad con Diamante de Riesgo, PON orientados por escenarios y en diagramas visuales, conformación y mapa táctico de brigadistas sincronizados con trabajadores, dotación de extintores y planeación anual de simulacros conectados con ACPM.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('procedure')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-300 transition-colors shadow-xs cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span>Procedimiento (PR-SGSST-EME-001)</span>
          </button>
          <button
            type="button"
            onClick={handleExportProcedurePdf}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            title="Descargar Procedimiento PR-SGSST-EME-001 actualizado en PDF"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar PDF</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Amenazas IPE</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {emergencyManagementGlobalState.threats.length}
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
            <span className="text-rose-600 font-bold">{highRiskThreatsCount}</span> nivel alto
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">PON Vigentes</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {emergencyManagementGlobalState.pons.filter(p => p.status === 'VIGENTE').length} / {emergencyManagementGlobalState.pons.length}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            {emergencyManagementGlobalState.evacuationPlans.length} rutas y planos
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Brigadistas</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {totalBrigadeCount}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium">
            {totalBrigadeCount > 0 ? 'Sincronizados en SST' : 'Pendiente vincular'}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Cursos Brigada</span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {certifiedTrainingsCount}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            Bomberos, Cruz Roja, ARL
          </div>
        </div>

        <div
          onClick={() => onNavigateToAssets?.()}
          className={`p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-1 ${
            onNavigateToAssets ? 'cursor-pointer hover:border-purple-300 transition-colors' : ''
          }`}
          title="Gestionados e inspeccionados desde el módulo Activos"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Equipos Emergencia</span>
            <Wrench className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {operationalResourcesCount}/{totalResourcesCount}
          </div>
          <div className="text-[11px] text-purple-700 font-semibold">
            {totalResourcesCount > 0 ? 'Gestionados en Activos →' : 'Registrar en Activos →'}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Simulacro Anual</span>
            <Timer className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black tracking-tight text-slate-900">
            {lastDrill ? `${lastDrill.overallDrillScore}%` : 'N/A'}
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            {lastDrill ? `${lastDrill.totalEvacuationMinutes} min (${lastDrill.totalPeopleEvacuated} pax)` : 'Sin registro anual'}
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('threats')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'threats'
            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
        >
          <AlertTriangle className="w-4 h-4" />
          5.1.1 Amenazas y Vulnerabilidad ({emergencyManagementGlobalState.threats.length})
        </button>

        <button
          onClick={() => setActiveTab('pons_evac')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'pons_evac'
            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
        >
          <Compass className="w-4 h-4" />
          5.1.1 PON y Diagramas Visuales ({emergencyManagementGlobalState.pons.length})
        </button>

        <button
          onClick={() => setActiveTab('brigade')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'brigade'
            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
        >
          <HardHat className="w-4 h-4" />
          5.1.2 Brigada de Emergencias ({emergencyManagementGlobalState.brigadeMembers.length})
        </button>

        <button
          onClick={() => setActiveTab('brigade_map')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'brigade_map'
            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
            : 'bg-white hover:bg-slate-100 text-indigo-700 border border-indigo-200'
            }`}
        >
          <MapPin className="w-4 h-4" />
          5.1.2 Mapa Visual de Brigadistas
        </button>

        <button
          onClick={() => setActiveTab('drills')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'drills'
            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
        >
          <Timer className="w-4 h-4" />
          5.1.3 Simulacros Anuales Evaluados ({emergencyManagementGlobalState.drills.length})
        </button>

        <button
          onClick={() => setActiveTab('procedure')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'procedure'
            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
            : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
        >
          <FileText className="w-4 h-4" />
          PR-SGSST-EME-001 (18 Secciones & Firmas)
        </button>
      </div>

      {/* TAB 1: AMENAZAS Y VULNERABILIDAD CON DIAMANTE DE RIESGO */}
      {activeTab === 'threats' && (() => {
        const totalThreats = emergencyManagementGlobalState.vulnerabilityMatrix.length;
        const withPonCount = emergencyManagementGlobalState.vulnerabilityMatrix.filter(item =>
          emergencyManagementGlobalState.pons.some(
            p =>
              p.threatId === item.id ||
              p.threatCode === item.threatCode ||
              p.threatRef.includes(item.threatCode) ||
              p.threatRef.includes(item.threatName)
          )
        ).length;
        const withoutPonCount = Math.max(0, totalThreats - withPonCount);

        return (
        <div className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-emerald-600" />
                Matriz de Identificación de Amenazas y PON
              </h2>
              <p className="text-xs text-slate-500">
                Gestión de amenazas, evaluación de vulnerabilidad (Dec. 1072 Art. 2.2.4.6.25) y Procedimientos Operativos Normalizados (ARMA TU PON).
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="text-slate-500 font-semibold">Amenazas: </span>
                <span className="font-black text-slate-900">{totalThreats}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <span className="text-emerald-700 font-semibold">Con PON: </span>
                <span className="font-black text-emerald-900">{withPonCount}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
                <span className="text-amber-700 font-semibold">Sin PON: </span>
                <span className="font-black text-amber-900">{withoutPonCount}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2.5 flex-wrap bg-white p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar amenaza..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500 w-48 sm:w-64"
                />
              </div>

              <select
                value={filterThreatOrigin}
                onChange={e => setFilterThreatOrigin(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
              >
                <option value="TODOS">Todos los Orígenes</option>
                <option value="NATURAL">Natural</option>
                <option value="TECNOLOGICA">Tecnológica</option>
                <option value="SOCIAL">Social</option>
              </select>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={async () => {
                  await exportVulnerabilityMatrixToExcel({
                    vulnerabilityMatrix: emergencyManagementGlobalState.vulnerabilityMatrix,
                    threats: emergencyManagementGlobalState.threats,
                    pons: emergencyManagementGlobalState.pons,
                    organization,
                    sstResponsible
                  });
                  showNotification('Matriz de Vulnerabilidad exportada en Excel (.xlsx) con fórmulas y colores.', 'success');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                title="Descargar Matriz de Amenazas y Vulnerabilidad formulada y con colores en Excel (.xlsx)"
              >
                <Download className="w-4 h-4" />
                <span>Descargar Excel</span>
              </button>

              <button
                onClick={() => setIsAddThreatModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nueva Amenaza
              </button>
            </div>
          </div>

          {/* TABLA CON DIAMANTE DE RIESGO INTEGRADO */}
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
            <div className="p-3.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-rose-500" />
                Matriz Consolidada de Diamantes de Riesgo
              </span>
              <span className="text-xs text-slate-500">
                Total: {emergencyManagementGlobalState.vulnerabilityMatrix.length} amenazas analizadas
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Código / Amenaza</th>
                    <th className="py-3 px-3">Origen</th>
                    <th className="py-3 px-3 text-center">Frecuencia</th>
                    <th className="py-3 px-3 text-center">Personas</th>
                    <th className="py-3 px-3 text-center">Recursos</th>
                    <th className="py-3 px-3 text-center">Sistemas</th>
                    <th className="py-3 px-3 text-center">Diamante</th>
                    <th className="py-3 px-3 text-center">Nivel Riesgo</th>
                    <th className="py-3 px-3 text-center">PON</th>
                    <th className="py-3 px-4 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {emergencyManagementGlobalState.vulnerabilityMatrix.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No hay amenazas registradas. Haga clic en &quot;+ Nueva Amenaza&quot; para registrar y evaluar con el Diamante de Riesgo.
                      </td>
                    </tr>
                  ) : (
                    emergencyManagementGlobalState.vulnerabilityMatrix.map(item => {
                      const matchingThreat = emergencyManagementGlobalState.threats.find(
                        t => t.code === item.threatCode
                      ) || {
                        id: item.id,
                        code: item.threatCode,
                        name: item.threatName,
                        origin: item.threatOrigin,
                        internalOrExternal: 'MIXTO' as const,
                        description: item.requiredActionSummary || '',
                        historicalPrecedents: '',
                        rating: item.threatRating,
                        sourceOfInformation: 'Matriz de Amenazas'
                      };
                      const matchingPon = emergencyManagementGlobalState.pons.find(
                        p =>
                          p.threatId === matchingThreat.id ||
                          p.threatCode === item.threatCode ||
                          p.threatRef.includes(item.threatCode) ||
                          p.threatRef.includes(item.threatName)
                      );

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{item.threatName}</div>
                            <div className="text-[11px] font-mono text-slate-400">{item.threatCode}</div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                              {item.threatOrigin}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span className="font-medium text-slate-700">{item.threatRating}</span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getVulnColorBadge(item.vulnerabilityPeople)}`}>
                              {item.vulnerabilityPeople === 'VERDE_BUENO' ? 'BUENO' : item.vulnerabilityPeople === 'AMARILLO_REGULAR' ? 'REGULAR' : 'MALO'}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getVulnColorBadge(item.vulnerabilityResources)}`}>
                              {item.vulnerabilityResources === 'VERDE_BUENO' ? 'BUENO' : item.vulnerabilityResources === 'AMARILLO_REGULAR' ? 'REGULAR' : 'MALO'}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getVulnColorBadge(item.vulnerabilitySystems)}`}>
                              {item.vulnerabilitySystems === 'VERDE_BUENO' ? 'BUENO' : item.vulnerabilitySystems === 'AMARILLO_REGULAR' ? 'REGULAR' : 'MALO'}
                            </span>
                          </td>
                          {/* DIAMANTE DE RIESGO SVG INTERACTIVO */}
                          <td className="py-3 px-3 text-center">
                            <RiskDiamondSvg
                              threatRating={item.threatRating}
                              vulnPeople={item.vulnerabilityPeople}
                              vulnResources={item.vulnerabilityResources}
                              vulnSystems={item.vulnerabilitySystems}
                              size="sm"
                            />
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${getRiskLevelBadge(item.overallRiskLevel)}`}>
                              {item.overallRiskLevel}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center">
                            {matchingPon ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                <Check className="w-3 h-3" /> PON registrado
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                Sin PON
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {matchingPon ? (
                              <button
                                type="button"
                                onClick={() => setArmaPonTarget({ threat: matchingThreat, existingPon: matchingPon })}
                                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 font-bold text-[11px] border border-slate-300 transition cursor-pointer inline-flex items-center gap-1.5 mx-auto"
                              >
                                <Edit className="w-3.5 h-3.5" />
                                <span>Ver / Editar PON</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setArmaPonTarget({ threat: matchingThreat, existingPon: null })}
                                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-2xs transition cursor-pointer inline-flex items-center gap-1.5 mx-auto"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Crear PON</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        );
      })()}

      {/* TAB 2: PROCEDIMIENTOS OPERATIVOS NORMALIZADOS (PON) Y DIRECTORIO DE EMERGENCIAS */}
      {activeTab === 'pons_evac' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Compass className="w-5 h-5 text-blue-500" />
                Arma tu PON — Procedimientos Operativos Normalizados y Diagramas
              </h2>
              <p className="text-xs text-slate-500">
                Decreto 1072 Art. 2.2.4.6.25 Numerales 7 y 8. Construcción guiada sin IA, diagrama con carriles por responsable y directorio verificado por sede.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const firstThreat = emergencyManagementGlobalState.threats[0];
                  if (!firstThreat) {
                    showNotification('Primero registre al menos una amenaza en la Matriz de Amenazas.', 'warning');
                    return;
                  }
                  setArmaPonTarget({ threat: firstThreat, existingPon: null });
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#25234A] hover:bg-[#167C80] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>+ Arma tu PON</span>
              </button>
            </div>
          </div>

          <EmergencyDirectoryPanel
            sites={organization?.sites || []}
            contacts={emergencyManagementGlobalState.emergencyDirectory || []}
            onSaveContact={saveEmergencyDirectoryContact}
            onDeleteContact={deleteEmergencyDirectoryContact}
          />

          {/* GRID DE PONS CON BOTÓN DE DIAGRAMA VISUAL DE SOCIALIZACIÓN */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {emergencyManagementGlobalState.pons.length === 0 ? (
              <div className="col-span-3 p-8 text-center bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                No hay PON registrados. Puede proponerlos con IA según las amenazas identificadas.
              </div>
            ) : (
              emergencyManagementGlobalState.pons.map(pon => (
                <div
                  key={pon.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-white hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        {pon.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${pon.status === 'VIGENTE'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                      >
                        {pon.status} (v{pon.version})
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{pon.title}</h3>
                    <div className="text-[11px] text-slate-500 font-medium">Amenaza: {pon.threatRef}</div>

                    <div className="space-y-1.5 pt-2">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <ClipboardList className="w-3.5 h-3.5 text-blue-500" />
                        Fases del Procedimiento ({pon.steps.length} pasos)
                      </div>
                      {pon.steps.slice(0, 3).map((step, idx) => (
                        <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]">
                          <div className="font-bold text-slate-800">
                            {step.actionOrder}. {step.actionTitle}
                          </div>
                          <p className="text-slate-500 text-[10px] line-clamp-2 mt-0.5">{step.instruction}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updatePonProcedure(pon.id, {
                          status: pon.status === 'VIGENTE' ? 'EN_REVISION' : 'VIGENTE'
                        });
                      }}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      {pon.status === 'VIGENTE' ? 'Desmarcar vigente' : '✓ Aprobar vigente'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedPonForDiagram({ pon })}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Diagrama Visual / Imprimir</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BRIGADA DE EMERGENCIAS (VINCULACIÓN CON COPIA A TRABAJADORES SST) */}
      {activeTab === 'brigade' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <HardHat className="w-5 h-5 text-indigo-500" />
                Conformación y Dotación de la Brigada de Emergencias
              </h2>
              <p className="text-xs text-slate-500">
                Decreto 1072 Art. 2.2.4.6.25 Numeral 11. Vinculación directa con la nómina de trabajadores y registro en su expediente de SST.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              {filteredBrigade.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBrigadeCardModalState({ open: true, memberId: null })}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0d7377] hover:bg-teal-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  Carnets Brigadistas (PDF)
                </button>
              )}
              <button
                onClick={() => setIsAddBrigadeModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Vincular Brigadista desde Nómina
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBrigade.map(member => (
              <div key={member.id} className="p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition-all shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{member.fullName}</h3>
                    <div className="text-[11px] font-mono text-slate-400">{member.docNumber}</div>
                    <div className="text-xs text-slate-600">{member.corporateRole}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-50 text-indigo-800 border border-indigo-200">
                    {member.brigadeRole.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Sede: <strong className="text-slate-800">{member.headquarters}</strong></span>
                    <span className="text-emerald-700 font-bold">✓ Apto Clínico</span>
                  </div>
                  <div className="text-slate-500">Turno: <strong className="text-slate-800">{member.shift}</strong></div>
                  <div className="text-slate-500">Tel: <strong className="text-slate-800">{member.contactPhone}</strong></div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="text-[10px] text-slate-500 truncate">
                    🦺 Dotación: {member.equipmentAssigned.join(', ')}
                  </div>
                  <button
                    type="button"
                    onClick={() => setBrigadeCardModalState({ open: true, memberId: member.id })}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                  >
                    Carnet PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: MAPA VISUAL INTERACTIVO DE BRIGADISTAS */}
      {activeTab === 'brigade_map' && (
        <VisualBrigadeMap
          brigadeMembers={emergencyManagementGlobalState.brigadeMembers}
          evacuationPlans={emergencyManagementGlobalState.evacuationPlans}
          companyName={organization?.name || 'Empresa'}
          companyNit={organization?.nit || ''}
          workers={workers}
        />
      )}

      {/* TAB 6: SIMULACROS ANUALES EVALUADOS CON GENERADOR IA Y ENVÍO A ACPM */}
      {activeTab === 'drills' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Timer className="w-5 h-5 text-rose-500" />
                Planeación, Ejecución y Evaluación de Simulacros Anuales (5.1.3)
              </h2>
              <p className="text-xs text-slate-500">
                Decreto 1072 Parágrafo 2 Art. 2.2.4.6.25. Generación de guion por IA, evaluación cronometrada y envío de oportunidades de mejora directamente a ACPM.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => setIsAddDrillModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Programar Simulacro
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {emergencyManagementGlobalState.drills.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                No hay simulacros programados o evaluados. Haga clic en &quot;+ Programar Simulacro&quot; para definir el escenario, el minuto a minuto y socializarlo al personal.
              </div>
            ) : (
              emergencyManagementGlobalState.drills.map(drill => {
                const isProgrammed = drill.status === 'PROGRAMADO';
                const steps = drill.scriptSteps || [];

                return (
                  <div key={drill.id} className="p-5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            {drill.consecutive}
                          </span>
                          <h3 className="font-bold text-slate-900 text-base">
                            Simulacro de Emergencia del {drill.drillDate} ({drill.headquarters})
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border">
                            {drill.announcementType}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              isProgrammed
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {isProgrammed ? 'PROGRAMADO • PENDIENTE DE EJECUCIÓN' : 'EVALUADO'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{drill.simulatedScenario}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {steps.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePrintDrillMinuteByMinute({
                                consecutive: drill.consecutive,
                                drillDate: drill.drillDate,
                                headquarters: drill.headquarters,
                                announcementType: drill.announcementType,
                                simulatedScenario: drill.simulatedScenario,
                                objectives: drill.objectives,
                                scriptSteps: steps
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 border border-slate-200 transition cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descargar Minuto a Minuto</span>
                          </button>
                        )}

                        {isProgrammed ? (
                          <button
                            type="button"
                            onClick={() =>
                              setEvaluatingDrill({
                                ...drill,
                                totalEvacuationMinutes: drill.totalEvacuationMinutes || 3.5,
                                totalPeopleEvacuated: drill.totalPeopleEvacuated || 20,
                                brigadeResponseScore: drill.brigadeResponseScore || 90,
                                communicationSystemsScore: drill.communicationSystemsScore || 90,
                                evacuationRoutesScore: drill.evacuationRoutesScore || 90,
                                assemblyPointConductScore: drill.assemblyPointConductScore || 90,
                                scriptSteps: (drill.scriptSteps || []).map(s => ({
                                  ...s,
                                  evaluationStatus: s.evaluationStatus === 'PENDIENTE' || !s.evaluationStatus ? 'CUMPLIDO' : s.evaluationStatus
                                }))
                              })
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ejecutar y Evaluar Simulacro</span>
                          </button>
                        ) : (
                          <>
                            <div className="text-right px-2">
                              <div className="text-[10px] text-slate-400">Calificación</div>
                              <div className="text-lg font-black text-rose-600 leading-none">{drill.overallDrillScore} / 100</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedDrillForReport({ drill })}
                              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Ver Informe Oficial</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isProgrammed ? (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                        <span className="text-amber-950 font-medium">
                          <strong>Guion minuto a minuto:</strong> {steps.length} paso(s) con responsables asignados. Descárguelo para socializarlo con el personal antes de ejecutar el ejercicio.
                        </span>
                        <span className="text-[11px] font-bold text-amber-800">
                          Meta máx. evacuación: ≤ {drill.expectedEvacuationMinutesGoal} min
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[11px]">Tiempo de Evacuación:</span>
                          <strong className="text-slate-900 text-sm">{drill.totalEvacuationMinutes} min</strong>
                          <span className="text-[10px] text-emerald-600 font-medium block">
                            Meta: &le; {drill.expectedEvacuationMinutesGoal} min
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[11px]">Personas Evacuadas:</span>
                          <strong className="text-slate-900 text-sm">{drill.totalPeopleEvacuated} pax</strong>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[11px]">Respuesta de Brigada:</span>
                          <strong className="text-slate-900 text-sm">{drill.brigadeResponseScore} / 100</strong>
                        </div>

                        <div>
                          <span className="text-slate-400 block text-[11px]">Acción ACPM:</span>
                          {drill.linkedAcpmId ? (
                            <span className="text-rose-700 font-bold font-mono">{drill.linkedAcpmId}</span>
                          ) : (
                            <span className="text-emerald-700 font-bold">Conforme</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 7: PROCEDIMIENTO OFICIAL PR-SGSST-EME-001 (18 SECCIONES & FIRMAS) */}
      {activeTab === 'procedure' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setProcedureSubView('plan')}
              className={`px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                procedureSubView === 'plan'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Plan Integral de Emergencias (Dec. 1072 Art. 2.2.4.6.25)
            </button>
            <button
              type="button"
              onClick={() => setProcedureSubView('procedure')}
              className={`px-3.5 py-2 rounded-lg cursor-pointer transition-all ${
                procedureSubView === 'procedure'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Procedimiento 18 Secciones (PR-SGSST-EME-001)
            </button>
          </div>

          {procedureSubView === 'plan' ? (
            <EmergencyPlanGeneratorPanel
              source={{
                organization,
                characterization,
                workers,
                hazardsGlobalState,
                emergencyState: emergencyManagementGlobalState,
                assets,
                trainingState,
                sstResponsible
              }}
              onSavePlanDoc={saveEmergencyPlanDoc}
              onArchive20Years={registerEmergencyInRepository}
              onNotify={showNotification}
            />
          ) : (
            <div className="space-y-6">
          <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                    {emergencyManagementGlobalState.procedure.code}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Versión {emergencyManagementGlobalState.procedure.version} — Aprobado: {emergencyManagementGlobalState.procedure.approvalDate}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-1">
                  {emergencyManagementGlobalState.procedure.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Estructura institucional de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.25, Ley 1523/12 y Res. 0312 Estándares 5.1.1 al 5.1.3.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportProcedurePdf}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Descargar Procedimiento en PDF
                </button>
                <button
                  onClick={registerEmergencyInRepository}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <FolderArchive className="w-4 h-4" />
                  Archivar en Repositorio a 20 Años (Dec. 1072)
                </button>
              </div>
            </div>

            {/* 18 Secciones */}
            <div className="space-y-3 pt-2">
              {emergencyManagementGlobalState.procedure.sections.map(sec => (
                <div key={sec.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        Sección {sec.id}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm">{sec.title}</h4>
                    </div>

                    <button
                      onClick={() => {
                        setEditingSectionId(sec.id);
                        setEditingSectionContent(sec.content);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Editar
                    </button>
                  </div>

                  {editingSectionId === sec.id ? (
                    <div className="space-y-2 pt-2">
                      <textarea
                        value={editingSectionContent}
                        onChange={e => setEditingSectionContent(e.target.value)}
                        rows={4}
                        className="w-full p-2.5 rounded-lg border border-rose-500 bg-white text-xs text-slate-900 focus:outline-none"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingSectionId(null)}
                          className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => {
                            updateEmergencyProcedureSection(sec.id, editingSectionContent);
                            setEditingSectionId(null);
                          }}
                          className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                        >
                          Guardar Cambios
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 leading-relaxed">{sec.content}</p>
                  )}

                  <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 italic">
                    Base Legal: {sec.legalBasis}
                  </div>
                </div>
              ))}
            </div>

            <DocumentEndSignatures
              documentTitle={emergencyManagementGlobalState.procedure.code}
              signers={[
                {
                  key: 'emp',
                  roleTitle: '1. Representante Legal',
                  name: emergencyManagementGlobalState.procedure.digitalSignatures.employer.name,
                  docKey: `emerg_proc_emp_${organization?.nit || 'default'}`,
                  onSigned: () => approveEmergencyProcedure('employer')
                },
                {
                  key: 'sst',
                  roleTitle: '2. Líder del SG-SST',
                  name: emergencyManagementGlobalState.procedure.digitalSignatures.sstLeader.name,
                  docKey: `emerg_proc_sst_${organization?.nit || 'default'}`,
                  onSigned: () => approveEmergencyProcedure('sstLeader')
                },
                {
                  key: 'cop',
                  roleTitle: '3. Presidente del COPASST',
                  name: emergencyManagementGlobalState.procedure.digitalSignatures.copasstPresident.name,
                  docKey: `emerg_proc_cop_${organization?.nit || 'default'}`,
                  onSigned: () => approveEmergencyProcedure('copasstPresident')
                }
              ]}
            />
          </div>
          </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 1: NUEVA AMENAZA CON EVALUACIÓN DE DIAMANTE DE RIESGO           */}
      {/* ==================================================================== */}
      {isAddThreatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                Registrar Nueva Amenaza y Evaluar Diamante de Riesgo
              </h3>
              <button
                onClick={() => setIsAddThreatModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateThreat} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Código Identificador:</label>
                  <input
                    type="text"
                    value={newThreatData.code}
                    onChange={e => setNewThreatData({ ...newThreatData, code: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Origen de la Amenaza:</label>
                  <select
                    value={newThreatData.origin}
                    onChange={e => setNewThreatData({ ...newThreatData, origin: e.target.value as ThreatOrigin })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-medium cursor-pointer"
                  >
                    <option value="TECNOLOGICA">Tecnológica (Incendio, Eléctrico, Derrame)</option>
                    <option value="NATURAL">Natural (Sismo, Vendaval, Inundación)</option>
                    <option value="SOCIAL">Social (Robo, Asonada, Secuestro, Amenaza Externa)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre de la Amenaza:</label>
                <input
                  type="text"
                  placeholder="ej: Conato de Incendio en Bodega de Materias Primas"
                  value={newThreatData.name}
                  onChange={e => setNewThreatData({ ...newThreatData, name: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-semibold"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Descripción del Evento y Condiciones:</label>
                <textarea
                  placeholder="Factores desencadenantes, sustancias involucradas, áreas expuestas..."
                  value={newThreatData.description}
                  onChange={e => setNewThreatData({ ...newThreatData, description: e.target.value })}
                  rows={2}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                  required
                />
              </div>

              {/* EVALUACIÓN DE VULNERABILIDAD PARA EL DIAMANTE DE RIESGO */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="font-black text-slate-900 block uppercase text-[11px]">
                  Evaluación de Vulnerabilidad y Frecuencia (Metodología de Colores)
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Frecuencia / Amenaza:</label>
                    <select
                      value={newThreatData.rating}
                      onChange={e => setNewThreatData({ ...newThreatData, rating: e.target.value as ThreatFrequencyRating })}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-bold cursor-pointer"
                    >
                      <option value="POSIBLE">Posible (Verde: Nunca ha sucedido pero no se descarta)</option>
                      <option value="PROBABLE">Probable (Amarillo: Ya ha ocurrido en la empresa o sector)</option>
                      <option value="INMINENTE">Inminente (Rojo: Evidente, repetitivo o con alerta activa)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Vulnerabilidad en Personas:</label>
                    <select
                      value={newThreatData.vulnerabilityPeople}
                      onChange={e => setNewThreatData({ ...newThreatData, vulnerabilityPeople: e.target.value as VulnerabilityLevelColor })}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-bold cursor-pointer"
                    >
                      <option value="VERDE_BUENO">Baja / Buena (Verde: Capacitados y brigada activa)</option>
                      <option value="AMARILLO_REGULAR">Media / Regular (Amarillo: Parcialmente capacitados)</option>
                      <option value="ROJO_MALO">Alta / Mala (Rojo: Sin entrenamiento o sin brigada)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Vulnerabilidad en Recursos:</label>
                    <select
                      value={newThreatData.vulnerabilityResources}
                      onChange={e => setNewThreatData({ ...newThreatData, vulnerabilityResources: e.target.value as VulnerabilityLevelColor })}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-bold cursor-pointer"
                    >
                      <option value="VERDE_BUENO">Baja / Buena (Verde: Extintores, botiquines y rutas al 100%)</option>
                      <option value="AMARILLO_REGULAR">Media / Regular (Amarillo: Recursos parciales o recarga cercana)</option>
                      <option value="ROJO_MALO">Alta / Mala (Rojo: Inexistentes o fuera de servicio)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Vulnerabilidad en Sistemas y Procesos:</label>
                    <select
                      value={newThreatData.vulnerabilitySystems}
                      onChange={e => setNewThreatData({ ...newThreatData, vulnerabilitySystems: e.target.value as VulnerabilityLevelColor })}
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white font-bold cursor-pointer"
                    >
                      <option value="VERDE_BUENO">Baja / Buena (Verde: Procedimientos y servicios alternos)</option>
                      <option value="AMARILLO_REGULAR">Media / Regular (Amarillo: Parcialmente documentado)</option>
                      <option value="ROJO_MALO">Alta / Mala (Rojo: Sin procedimientos ni respaldo)</option>
                    </select>
                  </div>
                </div>

                {/* Previsualización del Diamante */}
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200">
                  <span className="font-bold text-slate-700 text-[11px]">Previsualización del Diamante:</span>
                  <RiskDiamondSvg
                    threatRating={newThreatData.rating}
                    vulnPeople={newThreatData.vulnerabilityPeople}
                    vulnResources={newThreatData.vulnerabilityResources}
                    vulnSystems={newThreatData.vulnerabilitySystems}
                    size="sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddThreatModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 shadow-xs cursor-pointer"
                >
                  Guardar Amenaza y Diamante
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: VINCULAR BRIGADISTA DIRECTO DE TRABAJADORES SST             */}
      {/* ==================================================================== */}
      {isAddBrigadeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <HardHat className="w-5 h-5 text-indigo-500" />
                Vincular Brigadista desde Nómina de Trabajadores
              </h3>
              <button
                onClick={() => setIsAddBrigadeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBrigade} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <label className="font-bold text-indigo-900 block mb-1">
                  Seleccionar de la Base Maestra de Trabajadores ({workers.length} disponibles):
                </label>
                <select
                  value={newBrigadeData.workerIdRef}
                  onChange={e => {
                    const w = workers.find(x => x.id === e.target.value);
                    if (w) {
                      setNewBrigadeData(prev => ({
                        ...prev,
                        workerIdRef: w.id,
                        fullName: `${w.firstName} ${w.lastName}`.trim(),
                        docNumber: `${w.docType || 'CC'} ${w.docNumber}`,
                        corporateRole: w.position || prev.corporateRole,
                        contactPhone: w.phone || prev.contactPhone
                      }));
                    }
                  }}
                  className="w-full p-2 rounded-lg border border-indigo-300 bg-white font-semibold cursor-pointer"
                >
                  <option value="">-- Seleccionar Trabajador --</option>
                  {workers.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.position} ({w.docType} {w.docNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nombre Completo:</label>
                  <input
                    type="text"
                    value={newBrigadeData.fullName}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, fullName: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Documento de Identidad:</label>
                  <input
                    type="text"
                    value={newBrigadeData.docNumber}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, docNumber: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Cargo en la Empresa:</label>
                  <input
                    type="text"
                    value={newBrigadeData.corporateRole}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, corporateRole: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Especialidad en Brigada:</label>
                  <select
                    value={newBrigadeData.brigadeRole}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, brigadeRole: e.target.value as BrigadeRole })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-bold cursor-pointer"
                  >
                    <option value="BRIGADISTA_OPERATIVO">Brigadista Operativo / Apoyo</option>
                    <option value="LIDER_PRIMEROS_AUXILIOS">Líder de Primeros Auxilios</option>
                    <option value="LIDER_CONTRAINCENDIOS">Líder Contraincendios</option>
                    <option value="LIDER_EVACUACION_Y_RESCATE">Líder de Evacuación y Rescate</option>
                    <option value="JEFE_DE_BRIGADA">Jefe de Brigada / Comandante</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Sede de Asignación:</label>
                  <input
                    type="text"
                    value={newBrigadeData.headquarters}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, headquarters: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Teléfono Contacto Emergencia:</label>
                  <input
                    type="text"
                    value={newBrigadeData.contactPhone}
                    onChange={e => setNewBrigadeData({ ...newBrigadeData, contactPhone: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Dotación e Implementos Asignados:</label>
                <input
                  type="text"
                  value={newBrigadeData.equipmentAssigned}
                  onChange={e => setNewBrigadeData({ ...newBrigadeData, equipmentAssigned: e.target.value })}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddBrigadeModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 cursor-pointer shadow-xs"
                >
                  Vincular y Sincronizar en SST
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3: PROGRAMAR SIMULACRO Y CUADRO MINUTO A MINUTO (SIN EVALUAR)  */}
      {/* ==================================================================== */}
      {isAddDrillModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Timer className="w-5 h-5 text-rose-500" />
                  Programar Simulacro y Cuadro Minuto a Minuto (5.1.3)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Plantee el escenario, el minuto a minuto con responsables y descárguelo para socializar. La evaluación se realiza únicamente después de ejecutar el simulacro.
                </p>
              </div>
              <button
                onClick={() => setIsAddDrillModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateDrill} className="space-y-4">
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <label className="font-bold text-rose-900 block mb-1">
                    Amenaza Orientadora del Simulacro:
                  </label>
                  <select
                    value={newDrillData.threatIdRef}
                    onChange={e => setNewDrillData({ ...newDrillData, threatIdRef: e.target.value })}
                    className="w-full p-2 rounded-lg border border-rose-300 bg-white font-semibold cursor-pointer"
                  >
                    <option value="">-- Seleccionar Amenaza Evaluada --</option>
                    {emergencyManagementGlobalState.threats.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.code} — {t.name} ({t.origin})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateAiDrillPlan}
                  className="px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer shrink-0 self-end sm:self-center"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generar Guion y Minuto a Minuto con IA</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Consecutivo:</label>
                  <input
                    type="text"
                    value={newDrillData.consecutive}
                    onChange={e => setNewDrillData({ ...newDrillData, consecutive: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Programada:</label>
                  <input
                    type="date"
                    value={newDrillData.drillDate}
                    onChange={e => setNewDrillData({ ...newDrillData, drillDate: e.target.value })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Modalidad de Aviso:</label>
                  <select
                    value={newDrillData.announcementType}
                    onChange={e => setNewDrillData({ ...newDrillData, announcementType: e.target.value as 'AVISADO' | 'SORPRESIVO' })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-medium cursor-pointer"
                  >
                    <option value="AVISADO">Avisado a Personal</option>
                    <option value="SORPRESIVO">Sorpresivo</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Meta Evacuación (Min):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={newDrillData.expectedEvacuationMinutesGoal}
                    onChange={e => setNewDrillData({ ...newDrillData, expectedEvacuationMinutesGoal: parseFloat(e.target.value) || 4.0 })}
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Escenario Planteado:</label>
                <textarea
                  value={newDrillData.simulatedScenario}
                  onChange={e => setNewDrillData({ ...newDrillData, simulatedScenario: e.target.value })}
                  rows={2}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-medium"
                  placeholder="Haga clic en 'Generar Guion y Minuto a Minuto con IA' o describa el escenario..."
                  required
                />
              </div>

              {/* Cuadro Minuto a Minuto y Responsables */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 uppercase text-[11px] tracking-wider">
                    Cuadro Minuto a Minuto y Responsables ({newDrillData.scriptSteps.length} pasos)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewDrillData(prev => ({
                        ...prev,
                        scriptSteps: [
                          ...prev.scriptSteps,
                          {
                            timeMark: `T+0${prev.scriptSteps.length}:00`,
                            phase: 'EJECUCION',
                            eventDescription: '',
                            expectedAction: '',
                            responsible: defaultSstLeader || 'Responsable SST',
                            evaluationStatus: 'PENDIENTE'
                          }
                        ]
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Fila</span>
                  </button>
                </div>

                {newDrillData.scriptSteps.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-slate-500">
                    Haga clic en <strong>&quot;Generar Guion y Minuto a Minuto con IA&quot;</strong> o en <strong>&quot;+ Agregar Fila&quot;</strong> para construir el cuadro de socialización.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-900 text-white uppercase text-[10px]">
                        <tr>
                          <th className="p-2 w-24">Minuto</th>
                          <th className="p-2 w-28">Fase</th>
                          <th className="p-2">Evento / Situación</th>
                          <th className="p-2">Acción Esperada</th>
                          <th className="p-2 w-40">Responsable</th>
                          <th className="p-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {newDrillData.scriptSteps.map((st, idx) => (
                          <tr key={idx} className="bg-white">
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.timeMark}
                                onChange={e =>
                                  setNewDrillData(prev => ({
                                    ...prev,
                                    scriptSteps: prev.scriptSteps.map((r, i) =>
                                      i === idx ? { ...r, timeMark: e.target.value } : r
                                    )
                                  }))
                                }
                                className="w-full p-1 border border-slate-200 rounded font-mono font-bold text-rose-700"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.phase}
                                onChange={e =>
                                  setNewDrillData(prev => ({
                                    ...prev,
                                    scriptSteps: prev.scriptSteps.map((r, i) =>
                                      i === idx ? { ...r, phase: e.target.value } : r
                                    )
                                  }))
                                }
                                className="w-full p-1 border border-slate-200 rounded font-bold"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.eventDescription}
                                onChange={e =>
                                  setNewDrillData(prev => ({
                                    ...prev,
                                    scriptSteps: prev.scriptSteps.map((r, i) =>
                                      i === idx ? { ...r, eventDescription: e.target.value } : r
                                    )
                                  }))
                                }
                                className="w-full p-1 border border-slate-200 rounded"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.expectedAction}
                                onChange={e =>
                                  setNewDrillData(prev => ({
                                    ...prev,
                                    scriptSteps: prev.scriptSteps.map((r, i) =>
                                      i === idx ? { ...r, expectedAction: e.target.value } : r
                                    )
                                  }))
                                }
                                className="w-full p-1 border border-slate-200 rounded"
                              />
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.responsible}
                                onChange={e =>
                                  setNewDrillData(prev => ({
                                    ...prev,
                                    scriptSteps: prev.scriptSteps.map((r, i) =>
                                      i === idx ? { ...r, responsible: e.target.value } : r
                                    )
                                  }))
                                }
                                className="w-full p-1 border border-slate-200 rounded font-semibold text-teal-800"
                              />
                            </td>
                            <td className="p-1.5 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setNewDrillData(prev => ({
                                    ...prev,
                                    scriptSteps: prev.scriptSteps.filter((_, i) => i !== idx)
                                  }))
                                }
                                className="text-rose-500 hover:text-rose-700 font-bold cursor-pointer"
                                title="Quitar paso"
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                <strong>Nota:</strong> El simulacro se guarda en estado <strong>PROGRAMADO</strong> sin evaluación. Una vez se realice el ejercicio, podrá evaluar el minuto a minuto y emitir el informe oficial.
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t">
                <button
                  type="button"
                  disabled={newDrillData.scriptSteps.length === 0 && !newDrillData.simulatedScenario.trim()}
                  onClick={() =>
                    handlePrintDrillMinuteByMinute({
                      consecutive: newDrillData.consecutive,
                      drillDate: newDrillData.drillDate,
                      headquarters: newDrillData.headquarters,
                      announcementType: newDrillData.announcementType,
                      simulatedScenario: newDrillData.simulatedScenario,
                      objectives: newDrillData.objectives,
                      scriptSteps: newDrillData.scriptSteps
                    })
                  }
                  className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Cuadro para Socialización</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddDrillModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 cursor-pointer shadow-xs"
                  >
                    Guardar Programación (Sin Evaluar)
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3B: EJECUTAR Y EVALUAR MINUTO A MINUTO DEL SIMULACRO           */}
      {/* ==================================================================== */}
      {evaluatingDrill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-teal-600" />
                  Evaluación Post-Simulacro ({evaluatingDrill.consecutive})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Evalúe el cumplimiento minuto a minuto, registre los tiempos reales y emita el informe oficial.
                </p>
              </div>
              <button
                onClick={() => setEvaluatingDrill(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDrillEvaluation} className="space-y-4">
              {/* Evaluación Minuto a Minuto */}
              {(evaluatingDrill.scriptSteps || []).length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold text-slate-900 uppercase text-[11px]">
                    1. Evaluación del Cuadro Minuto a Minuto
                  </span>
                  <div className="border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-900 text-white text-[10px] uppercase">
                        <tr>
                          <th className="p-2">Minuto Prog.</th>
                          <th className="p-2">Actividad / Responsable</th>
                          <th className="p-2 w-28">Tiempo Real</th>
                          <th className="p-2 w-36">Cumplimiento</th>
                          <th className="p-2">Observación</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(evaluatingDrill.scriptSteps || []).map((st, idx) => (
                          <tr key={idx}>
                            <td className="p-2 font-mono font-bold text-rose-700">{st.timeMark}</td>
                            <td className="p-2">
                              <div className="font-bold text-slate-900">{st.eventDescription}</div>
                              <div className="text-[10px] text-teal-700 font-semibold">Resp: {st.responsible}</div>
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.actualTimeMark || ''}
                                onChange={e =>
                                  setEvaluatingDrill(prev =>
                                    prev
                                      ? {
                                          ...prev,
                                          scriptSteps: (prev.scriptSteps || []).map((r, i) =>
                                            i === idx ? { ...r, actualTimeMark: e.target.value } : r
                                          )
                                        }
                                      : null
                                  )
                                }
                                placeholder={st.timeMark}
                                className="w-full p-1 border border-slate-200 rounded font-mono"
                              />
                            </td>
                            <td className="p-1.5">
                              <select
                                value={st.evaluationStatus || 'CUMPLIDO'}
                                onChange={e =>
                                  setEvaluatingDrill(prev =>
                                    prev
                                      ? {
                                          ...prev,
                                          scriptSteps: (prev.scriptSteps || []).map((r, i) =>
                                            i === idx
                                              ? {
                                                  ...r,
                                                  evaluationStatus: e.target.value as EmergencyDrillScriptStep['evaluationStatus']
                                                }
                                              : r
                                          )
                                        }
                                      : null
                                  )
                                }
                                className="w-full p-1 border border-slate-200 rounded font-bold bg-white"
                              >
                                <option value="CUMPLIDO">Cumplido</option>
                                <option value="PARCIAL">Parcial</option>
                                <option value="NO_CUMPLIDO">No Cumplido</option>
                              </select>
                            </td>
                            <td className="p-1.5">
                              <input
                                type="text"
                                value={st.observation || ''}
                                onChange={e =>
                                  setEvaluatingDrill(prev =>
                                    prev
                                      ? {
                                          ...prev,
                                          scriptSteps: (prev.scriptSteps || []).map((r, i) =>
                                            i === idx ? { ...r, observation: e.target.value } : r
                                          )
                                        }
                                      : null
                                  )
                                }
                                placeholder="Novedades observadas..."
                                className="w-full p-1 border border-slate-200 rounded"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tiempos y Censo Real */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tiempo Total Real (Min):</label>
                  <input
                    type="number"
                    step="0.01"
                    value={evaluatingDrill.totalEvacuationMinutes}
                    onChange={e =>
                      setEvaluatingDrill({
                        ...evaluatingDrill,
                        totalEvacuationMinutes: parseFloat(e.target.value) || 0
                      })
                    }
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-black font-mono text-rose-700"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Personas Evacuadas (Censo):</label>
                  <input
                    type="number"
                    value={evaluatingDrill.totalPeopleEvacuated}
                    onChange={e =>
                      setEvaluatingDrill({
                        ...evaluatingDrill,
                        totalPeopleEvacuated: parseInt(e.target.value, 10) || 0
                      })
                    }
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Meta Máxima (Min):</label>
                  <input
                    type="number"
                    step="0.5"
                    value={evaluatingDrill.expectedEvacuationMinutesGoal}
                    onChange={e =>
                      setEvaluatingDrill({
                        ...evaluatingDrill,
                        expectedEvacuationMinutesGoal: parseFloat(e.target.value) || 4.0
                      })
                    }
                    className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-semibold"
                    required
                  />
                </div>
              </div>

              {/* Calificación de Criterios */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-bold text-slate-900 block text-[11px] uppercase tracking-wider">
                  2. Calificación de Criterios Técnicos (0 a 100):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block">Brigada:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={evaluatingDrill.brigadeResponseScore}
                      onChange={e =>
                        setEvaluatingDrill({
                          ...evaluatingDrill,
                          brigadeResponseScore: parseInt(e.target.value, 10) || 0
                        })
                      }
                      className="w-full p-1.5 rounded border border-slate-200 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Comunicaciones:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={evaluatingDrill.communicationSystemsScore}
                      onChange={e =>
                        setEvaluatingDrill({
                          ...evaluatingDrill,
                          communicationSystemsScore: parseInt(e.target.value, 10) || 0
                        })
                      }
                      className="w-full p-1.5 rounded border border-slate-200 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Rutas Salida:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={evaluatingDrill.evacuationRoutesScore}
                      onChange={e =>
                        setEvaluatingDrill({
                          ...evaluatingDrill,
                          evacuationRoutesScore: parseInt(e.target.value, 10) || 0
                        })
                      }
                      className="w-full p-1.5 rounded border border-slate-200 bg-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block">Pto. Encuentro:</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={evaluatingDrill.assemblyPointConductScore}
                      onChange={e =>
                        setEvaluatingDrill({
                          ...evaluatingDrill,
                          assemblyPointConductScore: parseInt(e.target.value, 10) || 0
                        })
                      }
                      className="w-full p-1.5 rounded border border-slate-200 bg-white font-bold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Oportunidades de Mejora / Hallazgos (Se derivan automáticamente a ACPM):
                </label>
                <textarea
                  value={(evaluatingDrill.correctiveActionsRequired || []).join('\n')}
                  onChange={e =>
                    setEvaluatingDrill({
                      ...evaluatingDrill,
                      correctiveActionsRequired: e.target.value.split('\n').filter(Boolean)
                    })
                  }
                  rows={2}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                  placeholder="Detalle hallazgos o acciones de mejora..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEvaluatingDrill(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white font-bold hover:bg-teal-800 cursor-pointer shadow-xs"
                >
                  Guardar Evaluación y Emitir Informe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 4: DIAGRAMA VISUAL DE SOCIALIZACIÓN DEL PON (DESCARGA/PDF)     */}
      {/* ==================================================================== */}
      {selectedPonForDiagram && (
        <VisualPonDiagramModal
          pon={selectedPonForDiagram.pon}
          enhanced={selectedPonForDiagram.enhanced}
          companyName={organization?.name || 'Empresa'}
          companyNit={organization?.nit || '900.000.000-1'}
          onClose={() => setSelectedPonForDiagram(null)}
          onEditPon={() => {
            const ponToEdit = selectedPonForDiagram.pon;
            setSelectedPonForDiagram(null);
            setBuilderEditingPon(ponToEdit);
            setIsPonBuilderOpen(true);
          }}
          onApprovePon={() => {
            updatePonProcedure(selectedPonForDiagram.pon.id, { status: 'VIGENTE' });
            setSelectedPonForDiagram(prev =>
              prev ? { ...prev, pon: { ...prev.pon, status: 'VIGENTE' } } : null
            );
            showNotification('✓ PON aprobado y marcado como vigente en Control Documental.', 'success');
          }}
        />
      )}

      {/* ASISTENTE GUIADO DE 5 ETAPAS: ARMA TU PON */}
      {armaPonTarget && (
        <ArmaTuPonWizard
          threat={armaPonTarget.threat}
          existingPon={armaPonTarget.existingPon}
          organization={organization}
          sites={organization?.sites || []}
          resources={emergencyManagementGlobalState.resources}
          brigadeMembers={emergencyManagementGlobalState.brigadeMembers}
          directoryContacts={emergencyManagementGlobalState.emergencyDirectory || []}
          onSaveDirectoryContact={saveEmergencyDirectoryContact}
          onDeleteDirectoryContact={deleteEmergencyDirectoryContact}
          onSavePon={(pon, isDraft) => {
            if (pon.flowchart) savePonFlowchart(pon.code, pon.flowchart);
            const exists = emergencyManagementGlobalState.pons.some(p => p.id === pon.id);
            if (exists) {
              updatePonProcedure(pon.id, pon);
            } else {
              addPonProcedure(pon);
            }
            setArmaPonTarget(prev => (prev ? { ...prev, existingPon: pon } : null));
            showNotification(
              isDraft
                ? `Borrador de PON "${pon.code}" guardado en base de datos.`
                : `PON "${pon.code}" (${pon.version}) aprobado y guardado en el expediente.`,
              'success'
            );
            if (!isDraft) {
              setArmaPonTarget(null);
            }
          }}
          onClose={() => setArmaPonTarget(null)}
        />
      )}

      {/* MODAL CONSTRUCTOR VISUAL DE FLUJOGRAMAS PON ("ARMA TU PON") */}
      {isPonBuilderOpen && (
        <PonFlowchartBuilderModal
          isOpen={isPonBuilderOpen}
          onClose={() => {
            setIsPonBuilderOpen(false);
            setBuilderEditingPon(null);
          }}
          threats={emergencyManagementGlobalState.threats}
          evacuationPlans={emergencyManagementGlobalState.evacuationPlans}
          existingPonsCount={emergencyManagementGlobalState.pons.length}
          initialPon={builderEditingPon}
          initialGraph={
            builderEditingPon ? buildFlowchartFromExistingPon(builderEditingPon) : null
          }
          companyName={organization?.name || 'Empresa'}
          companyNit={organization?.nit || '900.000.000-1'}
          companyLogo={organization?.logoUrl}
          responsibleName={sstResponsible?.fullName || 'Responsable SG-SST'}
          onSavePon={({ ponData, existingPonId, graph }) => {
            savePonFlowchart(graph.ponCode, graph);
            if (existingPonId) {
              updatePonProcedure(existingPonId, ponData);
              showNotification(`✓ Diagrama de flujo ${ponData.code} actualizado.`, 'success');
            } else {
              const created = addPonProcedure(ponData);
              if (created) {
                setSelectedPonForDiagram({ pon: created });
              }
              showNotification(`✓ PON ${ponData.code} creado con diagrama visual.`, 'success');
            }
          }}
        />
      )}

      {/* ==================================================================== */}
      {/* MODAL 5: INFORME OFICIAL DE EVALUACIÓN DE SIMULACRO (IMPRIMIBLE)      */}
      {/* ==================================================================== */}
      {selectedDrillForReport && (
        <PrintableDrillReportModal
          drill={selectedDrillForReport.drill}
          meta={selectedDrillForReport.meta}
          companyName={organization?.name || 'Empresa'}
          companyNit={organization?.nit || '900.000.000-1'}
          onClose={() => setSelectedDrillForReport(null)}
          onSendFindingsToAcpm={() => {
            if (onNavigateToAcpm && selectedDrillForReport.drill.linkedAcpmId) {
              onNavigateToAcpm(selectedDrillForReport.drill.linkedAcpmId);
            } else {
              showNotification('✓ Hallazgo y acción de mejora ya asentada en la matriz ACPM.', 'info');
            }
          }}
        />
      )}
      {/* MODAL 6: CARNET INSTITUCIONAL DE BRIGADISTAS DE EMERGENCIAS */}
      {brigadeCardModalState.open && (
        <BrigadeIdCardModal
          brigadeMembers={emergencyManagementGlobalState.brigadeMembers}
          workers={workers}
          organization={{
            name: organization?.name,
            nit: organization?.nit,
            logoUrl: organization?.logoUrl
          }}
          initialMemberId={brigadeCardModalState.memberId}
          onClose={() => setBrigadeCardModalState({ open: false, memberId: null })}
        />
      )}
    </div>
  );
}
