'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Flame,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
  ZoomIn
} from 'lucide-react';
import {
  BrigadeMember,
  EmergencyDirectoryContact,
  EmergencyOperationProcedure,
  EmergencyPonStep,
  EmergencyResourceItem,
  ThreatIdentificationItem
} from '@/types/emergency-management';
import { PonFlowNode, PonFlowchartGraph, PonRouteCategory } from '@/types/pon-flowchart';
import {
  buildDefaultQuestionnaireForThreat,
  buildDynamicPonFlowchart,
  buildFlowchartFromExistingPon
} from '@/lib/pon-flowchart-builder';
import { PonSvgFlowchart } from './PonSvgFlowchart';
import {
  buildPonOfficialPdf,
  exportPonToWord,
  getAdaptiveScenarioQuestions
} from '@/lib/pon-adaptive-questions';
import { EmergencyDirectoryPanel } from './EmergencyDirectoryPanel';

interface ArmaTuPonWizardProps {
  threat: ThreatIdentificationItem;
  existingPon?: EmergencyOperationProcedure | null;
  organization: { name?: string; nit?: string; logoUrl?: string };
  sites: Array<{ id: string; name: string; city?: string; address?: string }>;
  resources: EmergencyResourceItem[];
  brigadeMembers: BrigadeMember[];
  directoryContacts: EmergencyDirectoryContact[];
  onSaveDirectoryContact: (c: EmergencyDirectoryContact) => void;
  onDeleteDirectoryContact: (id: string) => void;
  onSavePon: (pon: EmergencyOperationProcedure, isDraft: boolean) => void;
  onClose: () => void;
  inlineMode?: boolean;
}

const STAGES = [
  { num: 1, title: '1. Identificación y características', sub: 'Información general de la amenaza' },
  { num: 2, title: '2. Escenario y consecuencias', sub: 'Condiciones del evento y posibles impactos' },
  { num: 3, title: '3. Recursos y responsables', sub: 'Equipos, elementos y roles de actuación' },
  { num: 4, title: '4. Acciones y flujo de respuesta', sub: 'Definición del procedimiento y diagrama' },
  { num: 5, title: '5. Revisión y aprobación', sub: 'Validación y generación del documento' }
];

const DEFAULT_SWIMLANES = [
  'Persona que detecta',
  'Brigada de Emergencia',
  'Coordinador SST',
  'Apoyo Externo'
];

export const ArmaTuPonWizard: React.FC<ArmaTuPonWizardProps> = ({
  threat,
  existingPon,
  organization,
  sites,
  resources,
  brigadeMembers,
  directoryContacts,
  onSaveDirectoryContact,
  onDeleteDirectoryContact,
  onSavePon,
  onClose,
  inlineMode = false
}) => {
  const siteOptions = useMemo(() => {
    const names = sites.map(s => s.name).filter(Boolean);
    return names.length > 0 ? names : ['Sede Principal'];
  }, [sites]);

  const [stage, setStage] = useState<number>(existingPon ? 4 : 1);
  const [ponCode, setPonCode] = useState(
    existingPon?.code || `PON-${(threat.code || 'EMG').replace('AMN-', '')}`
  );
  const [ponTitle, setPonTitle] = useState(
    existingPon?.title || `PON — ${threat.name}`
  );
  const [siteName, setSiteName] = useState(existingPon?.siteName || siteOptions[0]);
  const [objective, setObjective] = useState(
    existingPon?.objective ||
      `Establecer el procedimiento operativo normalizado para prevenir, detectar y responder oportunamente ante ${threat.name} en ${existingPon?.siteName || siteOptions[0]}.`
  );
  const [scope, setScope] = useState(
    existingPon?.scope ||
      `Aplica a todo el personal, brigadistas, contratistas y visitantes de ${existingPon?.siteName || siteOptions[0]}.`
  );
  const [activationCriteria, setActivationCriteria] = useState(
    existingPon?.activationCriteria ||
      buildDefaultQuestionnaireForThreat(threat.name, ponCode).activationCriteria
  );

  // Etapa 2: Preguntas adaptativas
  const adaptive = useMemo(() => getAdaptiveScenarioQuestions(threat.name), [threat.name]);
  const [scenarioDetails, setScenarioDetails] = useState<Record<string, string>>(
    existingPon?.scenarioDetails || {}
  );

  // Etapa 3: Recursos y responsables reales
  const [selectedResources, setSelectedResources] = useState<string[]>(
    existingPon?.resourcesAvailable || []
  );
  const [customResourceInput, setCustomResourceInput] = useState('');
  const [responsibleRoles, setResponsibleRoles] = useState<string[]>(
    existingPon?.responsibleRoles || DEFAULT_SWIMLANES
  );
  const [showDirEditor, setShowDirEditor] = useState(false);

  // Etapa 4: Diagrama de flujo protagonista
  const initialGraph = useMemo<PonFlowchartGraph>(() => {
    if (existingPon?.flowchart && existingPon.flowchart.nodes?.length > 0) {
      return {
        ...existingPon.flowchart,
        useSwimlanes: false,
        layoutOrientation: existingPon.flowchart.layoutOrientation || 'HORIZONTAL'
      };
    }
    if (existingPon && existingPon.steps?.length > 0) {
      const g = buildFlowchartFromExistingPon(existingPon);
      return { ...g, useSwimlanes: false, layoutOrientation: 'HORIZONTAL' };
    }
    const q = buildDefaultQuestionnaireForThreat(threat.name, ponCode);
    q.detectorRole = DEFAULT_SWIMLANES[0];
    q.controlResponsible = DEFAULT_SWIMLANES[1];
    q.evacuationResponsible = DEFAULT_SWIMLANES[2];
    q.recoveryResponsible = DEFAULT_SWIMLANES[2];
    q.medicalResponsible = DEFAULT_SWIMLANES[3];
    const g = buildDynamicPonFlowchart(q);
    return { ...g, useSwimlanes: false, layoutOrientation: 'HORIZONTAL' };
  }, [existingPon, threat.name, ponCode]);

  const [graph, setGraph] = useState<PonFlowchartGraph>(initialGraph);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialGraph.nodes[0]?.id || null
  );
  const [isEditingFlow, setIsEditingFlow] = useState(false);
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pdfPreview, setPdfPreview] = useState<{ uri: string; fileName: string } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const pdfSvgRef = useRef<SVGSVGElement | null>(null);

  const siteContacts = useMemo(
    () => directoryContacts.filter(c => c.siteName === siteName),
    [directoryContacts, siteName]
  );

  const selectedNode = useMemo(
    () => graph.nodes.find(n => n.id === selectedNodeId) || null,
    [graph.nodes, selectedNodeId]
  );

  const pendingValidations = useMemo(() => {
    const warnings: string[] = [];
    if (!activationCriteria.trim()) warnings.push('Falta definir el criterio de activación en Etapa 1.');
    const answeredScenario = Object.values(scenarioDetails).filter(v => String(v || '').trim().length > 0).length;
    if (answeredScenario === 0) warnings.push('Falta completar las preguntas de escenario en Etapa 2.');
    if (selectedResources.length === 0) warnings.push('No se han seleccionado recursos disponibles en Etapa 3.');
    if (siteContacts.length === 0) warnings.push(`El Directorio de Emergencias de "${siteName}" no tiene contactos.`);
    if (siteContacts.some(c => !c.verifiedByProfessional || !c.phone)) {
      warnings.push(`Hay contactos en "${siteName}" pendientes de verificar teléfono por el profesional.`);
    }
    return warnings;
  }, [activationCriteria, scenarioDetails, selectedResources, siteContacts, siteName]);

  const buildPonObject = (isDraft: boolean): EmergencyOperationProcedure => {
    const sortedNodes = [...graph.nodes].sort((a, b) => a.order - b.order);
    const steps: EmergencyPonStep[] = sortedNodes
      .filter(n => n.type !== 'START' && n.type !== 'END')
      .map((n, idx) => ({
        phase:
          n.routeCategory === 'DETECCION_ALERTA'
            ? 'ANTES_PREVENCION'
            : n.routeCategory === 'RECUPERACION'
            ? 'DESPUES_RECUPERACION'
            : 'DURANTE_RESPUESTA',
        actionOrder: idx + 1,
        actionTitle: n.title,
        instruction: n.description,
        responsibleRole: n.responsibleRole
      }));

    const prevVer = existingPon?.version || 'V000';
    const nextNum = existingPon
      ? isDraft
        ? Number(existingPon.version.replace(/\D/g, '') || 1)
        : Number(existingPon.version.replace(/\D/g, '') || 0) + 1
      : 1;
    const versionStr = `V${String(Math.max(1, nextNum)).padStart(3, '0')}`;
    const nowIso = new Date().toISOString();

    return {
      id: existingPon?.id || `pon-${Date.now()}`,
      code: ponCode.trim() || 'PON-001',
      title: ponTitle.trim() || `PON — ${threat.name}`,
      threatRef: `${threat.code} - ${threat.name}`,
      threatId: threat.id,
      threatCode: threat.code,
      siteName,
      objective,
      scope,
      activationCriteria,
      scenarioDetails,
      resourcesAvailable: selectedResources,
      responsibleRoles,
      flowchart: { ...graph, updatedAt: nowIso },
      version: existingPon && isDraft ? existingPon.version : versionStr,
      approvedDate: isDraft ? existingPon?.approvedDate || '' : nowIso.slice(0, 10),
      updatedAt: nowIso,
      versionHistory: [
        ...(existingPon?.versionHistory || []),
        {
          version: existingPon && isDraft ? existingPon.version : versionStr,
          updatedAt: nowIso.slice(0, 16).replace('T', ' '),
          status: isDraft ? 'BORRADOR' : 'APROBADO',
          summary: isDraft
            ? 'Guardado de borrador en constructor Arma tu PON'
            : `Aprobación oficial (${prevVer} → ${versionStr})`
        }
      ],
      steps,
      emergencyContacts: siteContacts.map(c => ({
        entity: c.entityName,
        phone: c.phone || 'Pendiente validar',
        address: c.address
      })),
      status: isDraft ? 'BORRADOR' : 'APROBADO'
    };
  };

  const updateNode = (id: string, patch: Partial<PonFlowNode>) => {
    setGraph(prev => ({
      ...prev,
      nodes: prev.nodes.map(n => (n.id === id ? { ...n, ...patch } : n)),
      updatedAt: new Date().toISOString()
    }));
  };

  const addFlowNode = (type: PonFlowNode['type']) => {
    const newId = `n-${Date.now()}`;
    const maxOrder = graph.nodes.reduce((acc, n) => Math.max(acc, n.order), 0);
    const newNode: PonFlowNode = {
      id: newId,
      type,
      title: type === 'DECISION' ? '¿Nueva decisión de seguridad?' : 'Nueva actividad operativa',
      description: 'Describa la acción concreta y responsable.',
      responsibleRole: responsibleRoles[1] || 'Brigada de Emergencia',
      routeCategory: type === 'ALERT' ? 'DETECCION_ALERTA' : 'CONTROL',
      order: maxOrder + 1
    };
    setGraph(prev => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
      updatedAt: new Date().toISOString()
    }));
    setSelectedNodeId(newId);
    setIsEditingFlow(true);
  };

  const deleteFlowNode = (id: string) => {
    setGraph(prev => ({
      ...prev,
      nodes: prev.nodes
        .filter(n => n.id !== id)
        .map(n => ({
          ...n,
          nextTargetId: n.nextTargetId === id ? undefined : n.nextTargetId,
          yesTargetId: n.yesTargetId === id ? undefined : n.yesTargetId,
          noTargetId: n.noTargetId === id ? undefined : n.noTargetId
        })),
      updatedAt: new Date().toISOString()
    }));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const moveNodeOrder = (id: string, dir: -1 | 1) => {
    const sorted = [...graph.nodes].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex(n => n.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;
    const tempOrder = sorted[idx].order;
    sorted[idx] = { ...sorted[idx], order: sorted[swapIdx].order };
    sorted[swapIdx] = { ...sorted[swapIdx], order: tempOrder };
    setGraph(prev => ({ ...prev, nodes: sorted, updatedAt: new Date().toISOString() }));
  };

  const handlePreviewPdf = async () => {
    const ponObj = buildPonObject(true);
    const res = await buildPonOfficialPdf({
      pon: ponObj,
      organization,
      directoryContacts: siteContacts,
      svgElement: pdfSvgRef.current || svgRef.current
    });
    setPdfPreview({ uri: res.dataUri, fileName: res.fileName });
  };

  const handleDownloadPdf = async () => {
    const ponObj = buildPonObject(false);
    const res = await buildPonOfficialPdf({
      pon: ponObj,
      organization,
      directoryContacts: siteContacts,
      svgElement: pdfSvgRef.current || svgRef.current
    });
    res.doc.save(res.fileName);
  };

  const handleDownloadWord = () => {
    const ponObj = buildPonObject(true);
    exportPonToWord({ pon: ponObj, organization, directoryContacts: siteContacts });
  };

  const containerClass = isFullscreen
    ? 'fixed inset-0 z-50 bg-slate-100 flex flex-col overflow-hidden'
    : inlineMode
    ? 'bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col'
    : 'fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5';

  const innerClass =
    isFullscreen || inlineMode
      ? 'w-full h-full flex flex-col bg-white'
      : 'bg-white rounded-2xl border border-slate-200 w-full max-w-7xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl';

  return (
    <div className={containerClass}>
      <div className={innerClass}>
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-black text-slate-900 truncate">
                  Arma tu PON – {threat.name}
                </h2>
                <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-mono font-bold">
                  {ponCode}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  Sede: {siteName}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Constructor guiado en 5 etapas sin IA • Diagrama operativo y directorio verificado por sede
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer"
              title="Pantalla completa"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 cursor-pointer"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Left 5-stage sidebar + Right protagonist workspace */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Sidebar de 5 Etapas */}
          <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/50 p-3.5 space-y-2 shrink-0 overflow-y-auto">
            {STAGES.map(st => {
              const isDone = st.num < stage;
              const isCurrent = st.num === stage;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => setStage(st.num)}
                  className={`w-full p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-indigo-50/80 border-indigo-300 shadow-2xs'
                      : isDone
                      ? 'bg-white border-emerald-200 hover:bg-emerald-50/30'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-indigo-700 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" /> : st.num}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold ${isCurrent ? 'text-indigo-950' : 'text-slate-900'}`}>
                      {st.title}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{st.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Panel Principal */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
            {/* ETAPA 1 */}
            {stage === 1 && (
              <div className="space-y-4 max-w-4xl">
                <div>
                  <h3 className="text-sm font-black text-slate-900">1. Identificación y características de la amenaza</h3>
                  <p className="text-xs text-slate-500">Asocia el PON a la sede y define el objetivo, alcance y criterio de activación.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Código PON</label>
                    <input
                      type="text"
                      value={ponCode}
                      onChange={e => setPonCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Título del PON</label>
                    <input
                      type="text"
                      value={ponTitle}
                      onChange={e => setPonTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Amenaza Vinculada</div>
                    <div className="font-bold text-slate-900 mt-0.5">{threat.code} — {threat.name}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Origen / Calificación</div>
                    <div className="font-bold text-slate-900 mt-0.5">{threat.origin} • {threat.rating}</div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Sede Aplicable</label>
                    <select
                      value={siteName}
                      onChange={e => setSiteName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold"
                    >
                      {siteOptions.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Objetivo del PON</label>
                  <textarea
                    rows={2}
                    value={objective}
                    onChange={e => setObjective(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Alcance</label>
                  <textarea
                    rows={2}
                    value={scope}
                    onChange={e => setScope(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Criterio de activación (¿Cuándo se activa este PON?)</label>
                  <textarea
                    rows={2}
                    value={activationCriteria}
                    onChange={e => setActivationCriteria(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            )}

            {/* ETAPA 2 */}
            {stage === 2 && (
              <div className="space-y-4 max-w-4xl">
                <div>
                  <h3 className="text-sm font-black text-slate-900">2. Escenario y posibles consecuencias</h3>
                  <p className="text-xs text-slate-500">
                    Preguntas adaptadas específicamente a <strong>{threat.name}</strong> ({adaptive.categoryLabel}).
                  </p>
                </div>

                <div className="space-y-3">
                  {adaptive.questions.map(q => (
                    <div key={q.key} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
                      <label className="block font-bold text-slate-800">{q.label}</label>
                      {q.options && (
                        <div className="flex flex-wrap gap-1.5 pb-1">
                          {q.options.map(opt => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setScenarioDetails(prev => ({ ...prev, [q.key]: opt }))
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                scenarioDetails[q.key] === opt
                                  ? 'bg-indigo-700 text-white border-indigo-700'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                      <textarea
                        rows={2}
                        value={scenarioDetails[q.key] || ''}
                        onChange={e =>
                          setScenarioDetails(prev => ({ ...prev, [q.key]: e.target.value }))
                        }
                        placeholder={q.placeholder}
                        className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ETAPA 3 */}
            {stage === 3 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-black text-slate-900">3. Recursos, equipos y responsables disponibles</h3>
                  <p className="text-xs text-slate-500">
                    Selecciona únicamente los recursos reales existentes en la empresa y verifica los contactos de emergencia de <strong>{siteName}</strong>.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Recursos reales registrados */}
                  <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="font-black text-slate-900">Equipos y Recursos Reales Registrados ({resources.length})</div>
                    {resources.length === 0 ? (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                        No hay recursos registrados en el inventario de emergencias. Agrega los equipos reales disponibles abajo.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {resources.map(r => {
                          const label = `${r.code} — ${r.technicalSpecs || r.type} (${r.location})`;
                          const checked = selectedResources.includes(label);
                          return (
                            <label key={r.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50/70 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={e => {
                                  if (e.target.checked) setSelectedResources(prev => [...prev, label]);
                                  else setSelectedResources(prev => prev.filter(x => x !== label));
                                }}
                              />
                              <span className="font-semibold text-slate-800">{label}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customResourceInput}
                        onChange={e => setCustomResourceInput(e.target.value)}
                        placeholder="Agregar equipo/recurso verificado (ej: Extintor PQS 20 lb Pasillo A)"
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!customResourceInput.trim()) return;
                          setSelectedResources(prev => [...prev, customResourceInput.trim()]);
                          setCustomResourceInput('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                      >
                        Agregar
                      </button>
                    </div>

                    {selectedResources.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedResources.map(res => (
                          <span key={res} className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold inline-flex items-center gap-1">
                            {res}
                            <button
                              type="button"
                              onClick={() => setSelectedResources(prev => prev.filter(x => x !== res))}
                              className="text-emerald-700 hover:text-rose-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Brigada y Carriles de Responsables */}
                  <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="font-black text-slate-900">Brigadistas y Carriles de Responsables</div>
                    <div className="text-[11px] text-slate-600">
                      Brigadistas activos registrados en el módulo: <strong>{brigadeMembers.length}</strong>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-bold text-slate-700">Carriles del Diagrama de Flujo:</div>
                      {responsibleRoles.map((role, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-5 text-center font-bold text-slate-400">{idx + 1}.</span>
                          <input
                            type="text"
                            value={role}
                            onChange={e =>
                              setResponsibleRoles(prev => prev.map((r, i) => (i === idx ? e.target.value : r)))
                            }
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <div className="text-[11px] font-bold text-slate-700">
                        Contactos en Directorio ({siteName}): {siteContacts.length}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowDirEditor(!showDirEditor)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold cursor-pointer"
                      >
                        {showDirEditor ? 'Ocultar Directorio' : 'Gestionar Directorio de Sede'}
                      </button>
                    </div>
                  </div>
                </div>

                {showDirEditor && (
                  <EmergencyDirectoryPanel
                    sites={sites}
                    contacts={directoryContacts}
                    selectedSiteName={siteName}
                    onSelectSiteName={setSiteName}
                    onSaveContact={onSaveDirectoryContact}
                    onDeleteContact={onDeleteDirectoryContact}
                    compact
                  />
                )}
              </div>
            )}

            {/* ETAPA 4: DIAGRAMA DE FLUJO PROTAGONISTA */}
            {stage === 4 && (
              <div className="space-y-3 h-full flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">4. Acciones y flujo de respuesta</h3>
                    <p className="text-[11px] text-slate-500">
                      Arrastra cualquier cuadro para moverlo libremente o haz clic para editarlo. El diagrama se incluye automáticamente al descargar el PDF.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() =>
                          setGraph(prev => ({
                            ...prev,
                            layoutOrientation: 'HORIZONTAL',
                            nodes: prev.nodes.map(n => ({ ...n, x: undefined, y: undefined }))
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          (graph.layoutOrientation || 'HORIZONTAL') === 'HORIZONTAL'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        Horizontal
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGraph(prev => ({
                            ...prev,
                            layoutOrientation: 'VERTICAL',
                            nodes: prev.nodes.map(n => ({ ...n, x: undefined, y: undefined }))
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md cursor-pointer ${
                          graph.layoutOrientation === 'VERTICAL'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        Vertical
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingFlow(!isEditingFlow)}
                      className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                        isEditingFlow
                          ? 'bg-indigo-950 text-white border-indigo-950'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isEditingFlow ? 'Cerrar editor' : 'Editar flujo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setZoom(100);
                        setGraph(prev => ({
                          ...prev,
                          nodes: prev.nodes.map(n => ({ ...n, x: undefined, y: undefined }))
                        }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      title="Centrar y restablecer posiciones"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Centrar</span>
                    </button>
                    <select
                      value={zoom}
                      onChange={e => setZoom(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-700"
                    >
                      <option value={75}>Zoom 75%</option>
                      <option value={100}>Zoom 100%</option>
                      <option value={125}>Zoom 125%</option>
                      <option value={150}>Zoom 150%</option>
                    </select>
                  </div>
                </div>

                {/* Editor rápido de nodos si está activo */}
                {isEditingFlow && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-slate-900">Agregar o reorganizar nodos del diagrama:</span>
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => addFlowNode('ACTION')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> Actividad
                        </button>
                        <button type="button" onClick={() => addFlowNode('DECISION')} className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> Decisión SÍ/NO
                        </button>
                        <button type="button" onClick={() => addFlowNode('ALERT')} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> Alerta
                        </button>
                      </div>
                    </div>

                    {selectedNode ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 rounded-xl bg-white border border-slate-200">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Título del nodo</label>
                          <input
                            type="text"
                            value={selectedNode.title}
                            onChange={e => updateNode(selectedNode.id, { title: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Carril / Responsable</label>
                          <select
                            value={selectedNode.responsibleRole}
                            onChange={e => updateNode(selectedNode.id, { responsibleRole: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300"
                          >
                            {Array.from(new Set([...responsibleRoles, selectedNode.responsibleRole])).map(r => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Tipo de Actuación (Color)</label>
                          <select
                            value={selectedNode.routeCategory}
                            onChange={e => updateNode(selectedNode.id, { routeCategory: e.target.value as PonRouteCategory })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300"
                          >
                            <option value="DETECCION_ALERTA">Alerta / Detección</option>
                            <option value="CONTROL">Control</option>
                            <option value="EVACUACION">Evacuación</option>
                            <option value="ATENCION_MEDICA">Atención Médica / Apoyo</option>
                            <option value="RECUPERACION">Recuperación</option>
                          </select>
                        </div>
                        <div className="flex items-end gap-1.5">
                          <button type="button" onClick={() => moveNodeOrder(selectedNode.id, -1)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold cursor-pointer">
                            Subir
                          </button>
                          <button type="button" onClick={() => moveNodeOrder(selectedNode.id, 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold cursor-pointer">
                            Bajar
                          </button>
                          {selectedNode.type !== 'START' && selectedNode.type !== 'END' && (
                            <button type="button" onClick={() => deleteFlowNode(selectedNode.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-bold cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="sm:col-span-2 lg:col-span-4">
                          <label className="block font-bold text-slate-700 mb-1">Descripción / Instrucción operativa</label>
                          <input
                            type="text"
                            value={selectedNode.description}
                            onChange={e => updateNode(selectedNode.id, { description: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">Haz clic en un nodo del diagrama para editarlo.</div>
                    )}
                  </div>
                )}

                {/* Contenedor Protagonista del Diagrama SVG (inicia centrado y permite mover cuadros) */}
                <div className="flex-1 min-h-[440px] rounded-2xl border border-slate-200 bg-white overflow-auto p-4 flex justify-center items-start">
                  <div
                    className="mx-auto"
                    style={{
                      width: `${zoom}%`,
                      maxWidth: zoom === 100 ? '1100px' : 'none',
                      transition: 'width 150ms ease'
                    }}
                  >
                    <PonSvgFlowchart
                      graph={graph}
                      selectedNodeId={selectedNodeId}
                      onSelectNode={id => setSelectedNodeId(id)}
                      onMoveNode={(id, x, y) => updateNode(id, { x, y })}
                      svgRef={svgRef}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ETAPA 5: REVISIÓN, APROBACIÓN Y EXPORTACIÓN */}
            {stage === 5 && (
              <div className="space-y-4 max-w-5xl">
                <div>
                  <h3 className="text-sm font-black text-slate-900">5. Revisión, aprobación y generación documental</h3>
                  <p className="text-xs text-slate-500">
                    Verifica la información pendiente, previsualiza el PON y expórtalo en Word editable o PDF final.
                  </p>
                </div>

                {pendingValidations.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                    <div className="font-black text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Información pendiente de validación profesional:</span>
                    </div>
                    <ul className="list-disc pl-5 text-amber-800 space-y-0.5">
                      {pendingValidations.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="font-black text-slate-900 text-sm">{ponTitle}</div>
                      <div className="text-[11px] text-slate-500">
                        {ponCode} • Sede: {siteName} • Amenaza: {threat.code} - {threat.name}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      {existingPon?.version || 'V001'} • {existingPon?.status || 'BORRADOR'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <div className="font-bold text-slate-800 mb-1">Objetivo y Alcance</div>
                      <p className="text-slate-600">{objective}</p>
                      <p className="text-slate-500 mt-1">{scope}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <div className="font-bold text-slate-800 mb-1">Directorio Verificado ({siteName})</div>
                      {siteContacts.length === 0 ? (
                        <p className="text-amber-700">Sin contactos registrados para esta sede.</p>
                      ) : (
                        <ul className="space-y-0.5 text-slate-700">
                          {siteContacts.map(c => (
                            <li key={c.id}>
                              <strong>{c.entityName}:</strong> {c.phone || 'Pendiente'}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePreviewPdf}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Vista Previa PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadWord}
                    className="px-4 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Exportar Word Editable (.doc)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar PDF Final</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            disabled={stage <= 1}
            onClick={() => setStage(s => Math.max(1, s - 1))}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSavePon(buildPonObject(true), true)}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar borrador</span>
            </button>

            {stage < 5 ? (
              <button
                type="button"
                onClick={() => setStage(s => Math.min(5, s + 1))}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Siguiente: {STAGES[stage]?.title.replace(/^\d+\.\s*/, '')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSavePon(buildPonObject(false), false)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aprobar y Publicar PON</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* SVG oculto siempre montado para garantizar exportación en PDF desde cualquier etapa */}
      <div style={{ position: 'fixed', left: -9999, top: 0, width: 1120, pointerEvents: 'none', opacity: 0 }} aria-hidden="true">
        <PonSvgFlowchart graph={graph} svgRef={pdfSvgRef} />
      </div>

      {/* Vista previa PDF Modal */}
      {pdfPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="font-black text-slate-900 text-sm">Vista Previa PON — {pdfPreview.fileName}</div>
              <button type="button" onClick={() => setPdfPreview(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe title="Vista previa PON PDF" src={pdfPreview.uri} className="w-full flex-1 bg-slate-100" />
          </div>
        </div>
      )}
    </div>
  );
};
