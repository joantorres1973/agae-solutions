'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FileCheck2,
  FileText,
  FolderArchive,
  GitBranch,
  History,
  ListChecks,
  Palette,
  Phone,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck
} from 'lucide-react';
import {
  EmergencyManagementGlobalState,
  EmergencyPlanDocument
} from '@/types/emergency-management';
import {
  buildEmergencyPlanSections,
  DEFAULT_DIAMOND_COLORS,
  EmergencyPlanSourceData,
  exportEmergencyPlanToPdf,
  exportEmergencyPlanToWord,
  renderVulnerabilityDiamondSvg,
  renderVulnerabilityLegendHtml,
  validateEmergencyPlanCompleteness
} from '@/lib/emergency-plan-builder';
import { PonSvgFlowchart } from '@/components/sst/emergency/PonSvgFlowchart';
import { buildFlowchartFromExistingPon } from '@/lib/pon-flowchart-builder';

interface EmergencyPlanGeneratorPanelProps {
  source: EmergencyPlanSourceData;
  onSavePlanDoc: (doc: EmergencyPlanDocument) => void;
  onArchive20Years: () => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const EmergencyPlanGeneratorPanel: React.FC<EmergencyPlanGeneratorPanelProps> = ({
  source,
  onSavePlanDoc,
  onArchive20Years,
  onNotify
}) => {
  const { emergencyState, organization, sstResponsible } = source;

  const validation = useMemo(() => validateEmergencyPlanCompleteness(source), [source]);

  const activeDoc: EmergencyPlanDocument = useMemo(() => {
    if (emergencyState.emergencyPlanDoc) {
      return emergencyState.emergencyPlanDoc;
    }
    const nowDate = new Date().toISOString().split('T')[0];
    return {
      code: 'PL-SGSST-EME-001',
      title: 'Plan de Prevención, Preparación y Respuesta ante Emergencias',
      version: 'V001',
      versionNumber: 1,
      status: 'BORRADOR',
      preparedBy: sstResponsible?.fullName || organization?.sstLeaderName || 'Responsable SG-SST (Pendiente)',
      reviewedBy: 'Líder de Brigada / COPASST',
      approvedBy: organization?.legalRepresentative || 'Representante Legal',
      diamondColors: DEFAULT_DIAMOND_COLORS,
      vulnerabilityMethodologyNote: 'Metodología de análisis de vulnerabilidad por 4 rombos (Amenaza, Personas, Recursos, Sistemas y Procesos).',
      sections: buildEmergencyPlanSections(source),
      versionHistory: [
        {
          version: 'V001',
          versionNumber: 1,
          savedAt: nowDate,
          savedBy: sstResponsible?.fullName || 'Profesional SST',
          reason: 'Generación inicial desde datos reales de AGAE',
          status: 'BORRADOR',
          sectionsSnapshot: []
        }
      ],
      lastSyncedAt: new Date().toLocaleString('es-CO')
    };
  }, [emergencyState.emergencyPlanDoc, organization?.legalRepresentative, organization?.sstLeaderName, source, sstResponsible?.fullName]);

  const [editingSecId, setEditingSecId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [newVersionReason, setNewVersionReason] = useState('Actualización de amenazas, PON o sedes');
  const [showColorEditor, setShowColorEditor] = useState(false);

  const handleSyncFromAgae = () => {
    const refreshedSections = buildEmergencyPlanSections(source, activeDoc.sections);
    onSavePlanDoc({
      ...activeDoc,
      sections: refreshedSections,
      lastSyncedAt: new Date().toLocaleString('es-CO')
    });
    onNotify('Plan de Emergencias sincronizado con los datos reales de AGAE (secciones personalizadas conservadas).', 'success');
  };

  const handleResetSection = (secNumber: number) => {
    const fresh = buildEmergencyPlanSections(source);
    const target = fresh.find(s => s.number === secNumber);
    if (!target) return;
    onSavePlanDoc({
      ...activeDoc,
      sections: activeDoc.sections.map(s => (s.number === secNumber ? { ...target, isCustomized: false } : s)),
      lastSyncedAt: new Date().toLocaleString('es-CO')
    });
    onNotify(`Sección ${secNumber} regenerada con los datos actuales de AGAE.`, 'info');
  };

  const handleCreateNewVersion = () => {
    const nextNum = (activeDoc.versionNumber || 1) + 1;
    const nextVer = `V${String(nextNum).padStart(3, '0')}`;
    const snapshot = {
      version: activeDoc.version,
      versionNumber: activeDoc.versionNumber,
      savedAt: new Date().toISOString().split('T')[0],
      savedBy: activeDoc.preparedBy,
      reason: newVersionReason.trim() || 'Actualización del Plan de Emergencias',
      status: activeDoc.status,
      sectionsSnapshot: activeDoc.sections
    };
    const refreshedSections = buildEmergencyPlanSections(source, activeDoc.sections);
    onSavePlanDoc({
      ...activeDoc,
      version: nextVer,
      versionNumber: nextNum,
      status: 'BORRADOR',
      sections: refreshedSections,
      versionHistory: [snapshot, ...(activeDoc.versionHistory || [])],
      lastSyncedAt: new Date().toLocaleString('es-CO')
    });
    setShowVersionModal(false);
    onNotify(`Nueva versión ${nextVer} creada conservando el historial de ${activeDoc.version}.`, 'success');
  };

  const handleToggleApproval = () => {
    const nextStatus = activeDoc.status === 'APROBADO' ? 'BORRADOR' : 'APROBADO';
    onSavePlanDoc({
      ...activeDoc,
      status: nextStatus,
      approvalDate: nextStatus === 'APROBADO' ? new Date().toISOString().split('T')[0] : activeDoc.approvalDate
    });
    onNotify(
      nextStatus === 'APROBADO'
        ? `Plan de Emergencias ${activeDoc.version} marcado como APROBADO.`
        : `Plan de Emergencias ${activeDoc.version} pasado a BORRADOR para edición.`,
      'success'
    );
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Principal del Plan */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                {activeDoc.code}
              </span>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800">
                Versión {activeDoc.version}
              </span>
              <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full ${
                activeDoc.status === 'APROBADO'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}>
                {activeDoc.status}
              </span>
              <span className="text-[11px] text-slate-500">
                Sincronizado: {activeDoc.lastSyncedAt}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
              {activeDoc.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Conforme al Decreto 1072 de 2015 Art. 2.2.4.6.25 • Sin dependencia de IA ni APIs externas • 100% editable y trazable.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncFromAgae}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
              <span>Sincronizar AGAE</span>
            </button>
            <button
              type="button"
              onClick={() => setShowVersionModal(true)}
              className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>Nueva Versión</span>
            </button>
            <button
              type="button"
              onClick={() => exportEmergencyPlanToWord(activeDoc, source)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Exportar Word Editable</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const ok = exportEmergencyPlanToPdf(activeDoc, source);
                if (!ok) onNotify('Habilita las ventanas emergentes para generar el PDF del Plan.', 'warning');
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar PDF</span>
            </button>
            <button
              type="button"
              onClick={onArchive20Years}
              className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>Archivar 20 Años</span>
            </button>
          </div>
        </div>

        {/* Panel de Validación, Completitud y Trazabilidad de Fuentes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Database className="w-4 h-4 text-emerald-700" />
                <span>Trazabilidad de Fuentes Reales Integradas</span>
              </div>
              <span className="text-xs font-black text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                {validation.completenessPercent}% Completo
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
              {validation.sourcesTrace.map(src => (
                <div key={src.module} className={`p-2 rounded-lg border ${src.status === 'INTEGRADO' ? 'bg-white border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                  <div className="font-bold text-slate-800 truncate">{src.module}</div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="font-mono font-black text-slate-900">{src.recordsCount}</span>
                    <span className={`text-[9px] font-bold ${src.status === 'INTEGRADO' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {src.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2">
            <div className="text-xs font-black text-amber-950 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Validación de Información Pendiente ({validation.pendingItems.length})</span>
            </div>
            {validation.pendingItems.length === 0 ? (
              <div className="text-xs text-emerald-800 font-semibold flex items-center gap-1.5 py-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Todas las fuentes requeridas están completas y validadas.</span>
              </div>
            ) : (
              <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-amber-900">
                {validation.pendingItems.map((p, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span className="font-mono font-bold">§{p.sectionNumber}</span>
                    <span>{p.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Responsables y Aprobación */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1 text-xs">
          <div>
            <label className="font-bold text-slate-600 block mb-1">Elaboró (SG-SST)</label>
            <input
              type="text"
              value={activeDoc.preparedBy}
              onChange={e => onSavePlanDoc({ ...activeDoc, preparedBy: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">Revisó (Brigada / COPASST)</label>
            <input
              type="text"
              value={activeDoc.reviewedBy}
              onChange={e => onSavePlanDoc({ ...activeDoc, reviewedBy: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="font-bold text-slate-600 block mb-1">Aprobó (Representante Legal)</label>
            <input
              type="text"
              value={activeDoc.approvedBy}
              onChange={e => onSavePlanDoc({ ...activeDoc, approvedBy: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleToggleApproval}
              className={`w-full py-2 px-3 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                activeDoc.status === 'APROBADO'
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{activeDoc.status === 'APROBADO' ? 'Aprobado ✓ (Pasar a Borrador)' : 'Aprobar Versión Vigente'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Índice Automático */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
        <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
          <ListChecks className="w-4 h-4 text-emerald-700" />
          <span>Índice Automático del Plan (16 Capítulos — Haz clic para ir a la sección)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
          {activeDoc.sections.map(sec => (
            <a
              key={sec.id}
              href={`#plan-${sec.id}`}
              className="p-2 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="font-bold text-slate-800 truncate">{sec.number}. {sec.title}</span>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                sec.missingFields.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {sec.missingFields.length > 0 ? 'Pend.' : 'OK'}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Capítulos Editables (1 al 16) */}
      <div className="space-y-4">
        {activeDoc.sections.map(sec => (
          <div key={sec.id} id={`plan-${sec.id}`} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Capítulo {sec.number}
                  </span>
                  <h3 className="text-sm font-black text-slate-900">{sec.title}</h3>
                  {sec.isCustomized && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Editado manualmente
                    </span>
                  )}
                  {sec.missingFields.length > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Pendiente de completar
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Fuente: <strong>{sec.dataSource}</strong> • {sec.legalBasis}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {sec.isCustomized && (
                  <button
                    type="button"
                    onClick={() => handleResetSection(sec.number)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-600 inline-flex items-center gap-1 cursor-pointer"
                    title="Regenerar desde los datos de AGAE"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Regenerar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingSecId(sec.id);
                    setEditTitle(sec.title);
                    setEditContent(sec.content);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Editar</span>
                </button>
              </div>
            </div>

            {editingSecId === sec.id ? (
              <div className="space-y-2.5 text-xs">
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
                <textarea
                  rows={6}
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  className="w-full p-3 rounded-xl border border-emerald-500 font-sans text-xs leading-relaxed"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSecId(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-600 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSavePlanDoc({
                        ...activeDoc,
                        sections: activeDoc.sections.map(s =>
                          s.id === sec.id
                            ? { ...s, title: editTitle.trim() || s.title, content: editContent, isCustomized: true }
                            : s
                        )
                      });
                      setEditingSecId(null);
                      onNotify(`Capítulo ${sec.number} guardado.`, 'success');
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar Capítulo</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{sec.content}</div>
            )}

            {/* Visualización Interactiva para Capítulo 4: Rombos de Vulnerabilidad */}
            {sec.number === 4 && (
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-black text-slate-900">
                    Matriz Visual de Rombos de Vulnerabilidad y Nivel de Riesgo
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowColorEditor(!showColorEditor)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Personalizar Colores de Rombos</span>
                  </button>
                </div>

                {showColorEditor && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
                    {(
                      [
                        { key: 'bueno', label: 'Bueno (Verde)' },
                        { key: 'regular', label: 'Regular (Amarillo)' },
                        { key: 'malo', label: 'Malo (Rojo)' },
                        { key: 'bajo', label: 'Riesgo Bajo' },
                        { key: 'medio', label: 'Riesgo Medio' },
                        { key: 'alto', label: 'Riesgo Alto' }
                      ] as const
                    ).map(c => (
                      <label key={c.key} className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <input
                          type="color"
                          value={activeDoc.diamondColors[c.key]}
                          onChange={e =>
                            onSavePlanDoc({
                              ...activeDoc,
                              diamondColors: { ...activeDoc.diamondColors, [c.key]: e.target.value }
                            })
                          }
                          className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                        />
                        <span>{c.label}</span>
                      </label>
                    ))}
                  </div>
                )}

                <div dangerouslySetInnerHTML={{ __html: renderVulnerabilityLegendHtml(activeDoc.diamondColors) }} />

                {(emergencyState.vulnerabilityMatrix || []).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {emergencyState.vulnerabilityMatrix.map(v => {
                      const fmt = (c: string) =>
                        c.includes('VERDE') ? 'Bueno (Verde)' : c.includes('AMARILLO') ? 'Regular (Amarillo)' : 'Malo (Rojo)';
                      return (
                        <div key={v.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center gap-3">
                          <div
                            className="shrink-0"
                            dangerouslySetInnerHTML={{ __html: renderVulnerabilityDiamondSvg(v, activeDoc.diamondColors) }}
                          />
                          <div className="text-[11px] space-y-1 min-w-0">
                            <div className="font-black text-slate-900 truncate">{v.threatName}</div>
                            <div className="text-slate-500">{v.threatCode} • Amenaza: <strong>{v.threatRating}</strong></div>
                            <div className="text-slate-700">Personas: <strong>{fmt(v.vulnerabilityPeople)}</strong></div>
                            <div className="text-slate-700">Recursos: <strong>{fmt(v.vulnerabilityResources)}</strong></div>
                            <div className="text-slate-700">Sistemas: <strong>{fmt(v.vulnerabilitySystems)}</strong></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Visualización Vectorial para Capítulo 8: PONs de ARMA TU PON */}
            {sec.number === 8 && (emergencyState.pons || []).length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-4">
                <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-indigo-700" />
                  <span>Diagramas de Flujo Vectoriales Integrados desde ARMA TU PON</span>
                </div>
                {emergencyState.pons.map(pon => {
                  const graph = pon.flowchart || buildFlowchartFromExistingPon(pon);
                  return (
                    <div key={pon.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-black text-slate-900">{pon.code} — {pon.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          {pon.version} • {pon.status}
                        </span>
                      </div>
                      <PonSvgFlowchart graph={graph} />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tabla Real para Capítulo 10: Directorio por Sede */}
            {sec.number === 10 && (emergencyState.emergencyDirectory || []).length > 0 && (
              <div className="pt-3 border-t border-slate-100 overflow-x-auto">
                <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700">
                    <tr>
                      <th className="p-2.5">Sede</th>
                      <th className="p-2.5">Categoría</th>
                      <th className="p-2.5">Entidad / Responsable</th>
                      <th className="p-2.5">Teléfono</th>
                      <th className="p-2.5">Verificación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(emergencyState.emergencyDirectory || []).map(d => (
                      <tr key={d.id}>
                        <td className="p-2.5 font-bold text-slate-900">{d.siteName}</td>
                        <td className="p-2.5 text-slate-600">{d.category.replace(/_/g, ' ')}</td>
                        <td className="p-2.5 text-slate-800">{d.entityName}</td>
                        <td className="p-2.5 font-mono font-bold text-emerald-800 inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {d.phone}
                        </td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            d.verifiedByProfessional ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {d.verifiedByProfessional ? 'Verificado ✓' : 'Pendiente'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Historial de Versiones */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
        <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
          <FileCheck2 className="w-4 h-4 text-slate-700" />
          <span>Control de Versiones del Plan de Emergencias</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
              <tr>
                <th className="p-2.5">Versión</th>
                <th className="p-2.5">Fecha</th>
                <th className="p-2.5">Responsable</th>
                <th className="p-2.5">Motivo del Cambio</th>
                <th className="p-2.5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(activeDoc.versionHistory || []).map((v, idx) => (
                <tr key={idx}>
                  <td className="p-2.5 font-mono font-bold text-slate-900">{v.version}</td>
                  <td className="p-2.5 text-slate-600">{v.savedAt}</td>
                  <td className="p-2.5 text-slate-800">{v.savedBy}</td>
                  <td className="p-2.5 text-slate-600">{v.reason}</td>
                  <td className="p-2.5 font-bold">{v.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nueva Versión */}
      {showVersionModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-2xl text-xs">
            <h3 className="text-sm font-black text-slate-900">Crear Nueva Versión del Plan de Emergencias</h3>
            <p className="text-slate-600">
              Se guardará una copia de respaldo de la versión actual ({activeDoc.version}) en el historial y se generará la siguiente versión sincronizada con AGAE.
            </p>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Motivo de la actualización</label>
              <input
                type="text"
                value={newVersionReason}
                onChange={e => setNewVersionReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowVersionModal(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCreateNewVersion}
                className="px-4 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold cursor-pointer"
              >
                Generar Nueva Versión
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
