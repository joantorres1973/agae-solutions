// src/components/sst/emergency/PonFlowchartBuilderModal.tsx
'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  PonFlowNode,
  PonFlowchartGraph,
  PonNodeType,
  PonQuestionnaireInput,
  PonRouteCategory
} from '@/types/pon-flowchart';
import {
  EmergencyOperationProcedure,
  EvacuationRoutePlan,
  ThreatIdentificationItem
} from '@/types/emergency-management';
import {
  buildDefaultQuestionnaireForThreat,
  buildDynamicPonFlowchart,
  savePonFlowchart
} from '@/lib/pon-flowchart-builder';
import {
  PonSvgFlowchart,
  exportPonFlowchartPdf
} from '@/components/sst/emergency/PonSvgFlowchart';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileDown,
  GitBranch,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';

interface PonFlowchartBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  threats: ThreatIdentificationItem[];
  evacuationPlans: EvacuationRoutePlan[];
  existingPonsCount: number;
  initialPon?: EmergencyOperationProcedure | null;
  initialGraph?: PonFlowchartGraph | null;
  companyName: string;
  companyNit: string;
  companyLogo?: string;
  responsibleName: string;
  onSavePon: (params: {
    ponData: Omit<EmergencyOperationProcedure, 'id'>;
    existingPonId?: string;
    graph: PonFlowchartGraph;
  }) => void;
}

export const PonFlowchartBuilderModal: React.FC<PonFlowchartBuilderModalProps> = ({
  isOpen,
  onClose,
  threats,
  evacuationPlans,
  existingPonsCount,
  initialPon,
  initialGraph,
  companyName,
  companyNit,
  companyLogo,
  responsibleName,
  onSavePon
}) => {
  const defaultAssembly = evacuationPlans[0]?.assemblyPointName || 'Punto de Encuentro Principal';
  const defaultRoute = evacuationPlans[0]?.primaryRouteDescription || 'Ruta principal señalizada hacia salida de emergencia';
  const initialThreat = initialPon?.threatRef || threats[0]?.name || 'Incendio o Conato de Fuego';
  const nextCode = initialPon?.code || `PON-${String(existingPonsCount + 1).padStart(3, '0')}`;

  const [mode, setMode] = useState<'QUESTIONNAIRE' | 'NODES'>('QUESTIONNAIRE');
  const [questionnaire, setQuestionnaire] = useState<PonQuestionnaireInput>(() =>
    buildDefaultQuestionnaireForThreat(initialThreat, nextCode, defaultAssembly, defaultRoute)
  );
  const [graph, setGraph] = useState<PonFlowchartGraph>(() =>
    initialGraph || buildDynamicPonFlowchart(buildDefaultQuestionnaireForThreat(initialThreat, nextCode, defaultAssembly, defaultRoute))
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const selectedNode = useMemo(
    () => graph.nodes.find(n => n.id === selectedNodeId) || null,
    [graph.nodes, selectedNodeId]
  );

  if (!isOpen) return null;

  const handleThreatSelect = (threatName: string) => {
    const nextQ = buildDefaultQuestionnaireForThreat(
      threatName,
      questionnaire.ponCode,
      defaultAssembly,
      defaultRoute
    );
    setQuestionnaire(nextQ);
    setGraph(prev => ({
      ...buildDynamicPonFlowchart(nextQ),
      useSwimlanes: prev.useSwimlanes
    }));
  };

  const updateQuestionnaire = (patch: Partial<PonQuestionnaireInput>) => {
    const nextQ = { ...questionnaire, ...patch };
    setQuestionnaire(nextQ);
    setGraph(prev => ({
      ...buildDynamicPonFlowchart(nextQ),
      useSwimlanes: prev.useSwimlanes
    }));
  };

  const updateNode = (nodeId: string, patch: Partial<PonFlowNode>) => {
    setGraph(prev => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      nodes: prev.nodes.map(n => (n.id === nodeId ? { ...n, ...patch } : n))
    }));
  };

  const addCustomNode = (type: PonNodeType) => {
    const nextOrder = graph.nodes.length + 1;
    const newNode: PonFlowNode = {
      id: `n-${Date.now()}`,
      type,
      title: type === 'DECISION' ? '¿Condición segura verificada?' : type === 'ALERT' ? 'Nueva Alerta' : 'Nueva Actividad',
      description: 'Describa la acción o criterio operativo.',
      responsibleRole: 'Brigada de Emergencias',
      routeCategory: type === 'ALERT' ? 'DETECCION_ALERTA' : 'CONTROL',
      order: nextOrder
    };
    setGraph(prev => ({
      ...prev,
      nodes: [...prev.nodes, newNode]
    }));
    setSelectedNodeId(newNode.id);
    setMode('NODES');
  };

  const deleteNode = (nodeId: string) => {
    setGraph(prev => {
      const remaining = prev.nodes
        .filter(n => n.id !== nodeId)
        .map((n, idx) => ({
          ...n,
          order: idx + 1,
          nextTargetId: n.nextTargetId === nodeId ? undefined : n.nextTargetId,
          yesTargetId: n.yesTargetId === nodeId ? undefined : n.yesTargetId,
          noTargetId: n.noTargetId === nodeId ? undefined : n.noTargetId
        }));
      return { ...prev, nodes: remaining };
    });
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
  };

  const moveNode = (nodeId: string, dir: -1 | 1) => {
    setGraph(prev => {
      const sorted = [...prev.nodes].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex(n => n.id === nodeId);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const copy = [...sorted];
      [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
      return {
        ...prev,
        nodes: copy.map((n, i) => ({ ...n, order: i + 1 }))
      };
    });
  };

  const handleSave = () => {
    const steps = graph.nodes
      .filter(n => n.type !== 'START' && n.type !== 'END')
      .map((n, i) => ({
        actionOrder: i + 1,
        phase: (n.routeCategory === 'DETECCION_ALERTA'
          ? 'ANTES_PREVENCION'
          : n.routeCategory === 'RECUPERACION'
            ? 'DESPUES_RECUPERACION'
            : 'DURANTE_RESPUESTA') as 'ANTES_PREVENCION' | 'DURANTE_RESPUESTA' | 'DESPUES_RECUPERACION',
        actionTitle: n.title,
        instruction: n.description,
        responsibleRole: n.responsibleRole
      }));

    savePonFlowchart(graph.ponCode, graph);
    onSavePon({
      existingPonId: initialPon?.id,
      graph,
      ponData: {
        code: graph.ponCode,
        title: `PON: ${graph.threatName}`,
        threatRef: graph.threatName,
        version: initialPon?.version || '001',
        approvedDate: new Date().toISOString().slice(0, 10),
        steps,
        emergencyContacts: initialPon?.emergencyContacts || [
          { entity: 'Línea de Emergencias', phone: '123' },
          { entity: 'Bomberos', phone: '119' },
          { entity: 'Cruz Roja', phone: '132' }
        ],
        status: 'VIGENTE'
      }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-7xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Cabecera */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-[#25234A] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#167C80] text-white">
              <GitBranch className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black tracking-tight">
                ARMA TU PON — Generador Visual de Diagramas de Flujo
              </h3>
              <p className="text-[11px] text-slate-300">
                Responda el cuestionario o edite nodos y rutas: el diagrama se construye en tiempo real.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGraph(prev => ({ ...prev, useSwimlanes: !prev.useSwimlanes }))}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                graph.useSwimlanes
                  ? 'bg-[#167C80] text-white border-teal-400'
                  : 'bg-white/10 text-slate-200 border-white/20'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{graph.useSwimlanes ? 'Carriles: Activos' : 'Carriles: Desactivados'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportPonFlowchartPdf({
                  svgEl: svgRef.current,
                  graph,
                  companyName,
                  companyNit,
                  companyLogo,
                  responsibleName
                })
              }
              className="px-3 py-1.5 rounded-xl bg-white text-[#25234A] hover:bg-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Exportar PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Guardar PON</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cuerpo dividido: Cuestionario/Editor (Izquierda) + Vista Previa en Tiempo Real (Derecha) */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Izquierda */}
          <div className="lg:col-span-5 border-r border-slate-200 flex flex-col overflow-hidden bg-slate-50">
            <div className="p-3 border-b border-slate-200 bg-white flex gap-2">
              <button
                type="button"
                onClick={() => setMode('QUESTIONNAIRE')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  mode === 'QUESTIONNAIRE'
                    ? 'bg-[#25234A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                1. Cuestionario Dinámico
              </button>
              <button
                type="button"
                onClick={() => setMode('NODES')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  mode === 'NODES'
                    ? 'bg-[#167C80] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                2. Nodos y Rutas ({graph.nodes.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
              {mode === 'QUESTIONNAIRE' ? (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Amenaza del Inventario</label>
                    <select
                      value={questionnaire.threatName}
                      onChange={e => handleThreatSelect(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      {threats.map(t => (
                        <option key={t.id} value={t.name}>
                          {t.code} — {t.name}
                        </option>
                      ))}
                      {!threats.some(t => t.name === questionnaire.threatName) && (
                        <option value={questionnaire.threatName}>{questionnaire.threatName}</option>
                      )}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Código PON</label>
                      <input
                        type="text"
                        value={questionnaire.ponCode}
                        onChange={e => updateQuestionnaire({ ponCode: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Actor de Detección</label>
                      <input
                        type="text"
                        value={questionnaire.detectorRole}
                        onChange={e => updateQuestionnaire({ detectorRole: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Criterio de Activación (Inicio)</label>
                    <textarea
                      rows={2}
                      value={questionnaire.activationCriteria}
                      onChange={e => updateQuestionnaire({ activationCriteria: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-amber-800 mb-1">◆ Decisión Crítica 1 (Rombo SÍ / NO)</label>
                    <input
                      type="text"
                      value={questionnaire.decision1Question}
                      onChange={e => updateQuestionnaire({ decision1Question: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/40 font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-teal-800 mb-1">Acción de Control (Rama SÍ)</label>
                      <input
                        type="text"
                        value={questionnaire.controlActionTitle}
                        onChange={e => updateQuestionnaire({ controlActionTitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-teal-800 mb-1">Responsable Control</label>
                      <input
                        type="text"
                        value={questionnaire.controlResponsible}
                        onChange={e => updateQuestionnaire({ controlResponsible: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Detalle de Control Inicial</label>
                    <textarea
                      rows={2}
                      value={questionnaire.controlActionDesc}
                      onChange={e => updateQuestionnaire({ controlActionDesc: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-amber-800 mb-1">Ruta de Evacuación (Rama NO)</label>
                      <input
                        type="text"
                        value={questionnaire.evacuationRoute}
                        onChange={e => updateQuestionnaire({ evacuationRoute: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-amber-800 mb-1">Punto de Encuentro</label>
                      <input
                        type="text"
                        value={questionnaire.assemblyPoint}
                        onChange={e => updateQuestionnaire({ assemblyPoint: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-blue-800 mb-1">Atención Médica / Triage</label>
                      <input
                        type="text"
                        value={questionnaire.medicalCareDesc}
                        onChange={e => updateQuestionnaire({ medicalCareDesc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-emerald-800 mb-1">Recuperación y Cierre</label>
                      <input
                        type="text"
                        value={questionnaire.recoveryActionDesc}
                        onChange={e => updateQuestionnaire({ recoveryActionDesc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => addCustomNode('ACTION')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#167C80] text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Actividad
                    </button>
                    <button
                      type="button"
                      onClick={() => addCustomNode('DECISION')}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Decisión ◆
                    </button>
                    <button
                      type="button"
                      onClick={() => addCustomNode('ALERT')}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Alerta
                    </button>
                  </div>

                  {selectedNode && (
                    <div className="p-3 rounded-xl bg-white border-2 border-[#167C80] space-y-2">
                      <div className="font-black text-[#25234A]">
                        Editando Nodo #{selectedNode.order} ({selectedNode.type})
                      </div>
                      <input
                        type="text"
                        value={selectedNode.title}
                        onChange={e => updateNode(selectedNode.id, { title: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold"
                        placeholder="Título"
                      />
                      <textarea
                        rows={2}
                        value={selectedNode.description}
                        onChange={e => updateNode(selectedNode.id, { description: e.target.value })}
                        className="w-full p-2 rounded-lg border border-slate-200"
                        placeholder="Descripción"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={selectedNode.responsibleRole}
                          onChange={e => updateNode(selectedNode.id, { responsibleRole: e.target.value })}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                          placeholder="Responsable (Carril)"
                        />
                        <select
                          value={selectedNode.routeCategory}
                          onChange={e =>
                            updateNode(selectedNode.id, { routeCategory: e.target.value as PonRouteCategory })
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="DETECCION_ALERTA">Alerta</option>
                          <option value="CONTROL">Control</option>
                          <option value="EVACUACION">Evacuación</option>
                          <option value="ATENCION_MEDICA">Atención</option>
                          <option value="RECUPERACION">Recuperación</option>
                        </select>
                      </div>

                      {selectedNode.type === 'DECISION' ? (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-emerald-700">Conectar Rama SÍ</label>
                            <select
                              value={selectedNode.yesTargetId || ''}
                              onChange={e => updateNode(selectedNode.id, { yesTargetId: e.target.value || undefined })}
                              className="w-full px-2 py-1 rounded border border-slate-200 bg-white"
                            >
                              <option value="">-- Sin conexión --</option>
                              {graph.nodes
                                .filter(n => n.id !== selectedNode.id)
                                .map(n => (
                                  <option key={n.id} value={n.id}>
                                    #{n.order} {n.title.slice(0, 26)}
                                  </option>
                                ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-rose-700">Conectar Rama NO</label>
                            <select
                              value={selectedNode.noTargetId || ''}
                              onChange={e => updateNode(selectedNode.id, { noTargetId: e.target.value || undefined })}
                              className="w-full px-2 py-1 rounded border border-slate-200 bg-white"
                            >
                              <option value="">-- Sin conexión --</option>
                              {graph.nodes
                                .filter(n => n.id !== selectedNode.id)
                                .map(n => (
                                  <option key={n.id} value={n.id}>
                                    #{n.order} {n.title.slice(0, 26)}
                                  </option>
                                ))}
                            </select>
                          </div>
                        </div>
                      ) : (
                        selectedNode.type !== 'END' && (
                          <div>
                            <label className="text-[10px] font-bold text-slate-600">Conectar Siguiente Nodo</label>
                            <select
                              value={selectedNode.nextTargetId || ''}
                              onChange={e => updateNode(selectedNode.id, { nextTargetId: e.target.value || undefined })}
                              className="w-full px-2 py-1 rounded border border-slate-200 bg-white"
                            >
                              <option value="">-- Sin conexión --</option>
                              {graph.nodes
                                .filter(n => n.id !== selectedNode.id)
                                .map(n => (
                                  <option key={n.id} value={n.id}>
                                    #{n.order} {n.title.slice(0, 28)}
                                  </option>
                                ))}
                            </select>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {graph.nodes
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .map(n => (
                        <div
                          key={n.id}
                          onClick={() => setSelectedNodeId(n.id)}
                          className={`p-2.5 rounded-xl border bg-white flex items-center justify-between gap-2 cursor-pointer ${
                            selectedNodeId === n.id ? 'border-[#167C80] ring-1 ring-[#167C80]' : 'border-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              #{n.order} [{n.type}] {n.title}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">{n.responsibleRole}</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                            <button type="button" onClick={() => moveNode(n.id, -1)} className="p-1 rounded hover:bg-slate-100">
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => moveNode(n.id, 1)} className="p-1 rounded hover:bg-slate-100">
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            {n.type !== 'START' && n.type !== 'END' && (
                              <button type="button" onClick={() => deleteNode(n.id)} className="p-1 rounded text-rose-600 hover:bg-rose-50">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Derecha: Vista previa en tiempo real */}
          <div className="lg:col-span-7 overflow-y-auto p-4 bg-slate-100">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-black text-[#25234A]">
                Vista Previa en Tiempo Real — {graph.ponCode} ({graph.threatName})
              </span>
              <span className="text-[11px] text-slate-500">
                Haz clic en cualquier figura para editarla o conectar rutas
              </span>
            </div>
            <PonSvgFlowchart
              svgRef={svgRef}
              graph={graph}
              selectedNodeId={selectedNodeId}
              onSelectNode={id => {
                setSelectedNodeId(id);
                setMode('NODES');
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
