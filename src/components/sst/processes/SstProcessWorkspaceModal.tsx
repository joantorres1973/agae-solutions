'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  ArrowRight,
  Layers,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  FileText
} from 'lucide-react';
import { SstProcessDefinition, calculateProcessMetrics } from '@/types/sst-processes';
import { SstStandardDefinition } from '@/types/sst';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { getStandardDisplayInfo, isStandardApplicable } from '@/lib/sst-standards-data';

interface SstProcessWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  process: SstProcessDefinition | null;
  onOpenTool: (subTabKey: string) => void;
  onSelectStandardForDetail?: (standard: SstStandardDefinition) => void;
}

export const SstProcessWorkspaceModal: React.FC<SstProcessWorkspaceModalProps> = ({
  isOpen,
  onClose,
  process,
  onOpenTool,
  onSelectStandardForDetail
}) => {
  const { sstStandards, organization } = useApp();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'TOOLS' | 'STANDARDS'>('TOOLS');
  const [showAllCatalog, setShowAllCatalog] = useState(false);

  if (!isOpen || !process) return null;

  const orgAllowedTools = Array.isArray(organization.allowedSstTools)
    ? organization.allowedSstTools
    : null;
  const userAllowedTools =
    user?.modulosPermitidos?.mode === 'CUSTOM' && Array.isArray(user.modulosPermitidos.sstTools)
      ? user.modulosPermitidos.sstTools
      : null;

  const isToolAuthorized = (toolId: string) => {
    if (orgAllowedTools && !orgAllowedTools.includes(toolId)) return false;
    if (userAllowedTools && !userAllowedTools.includes(toolId)) return false;
    return true;
  };

  const hasExplicitToolAuthorization = orgAllowedTools !== null || userAllowedTools !== null;
  const metrics = calculateProcessMetrics(process, sstStandards, organization.sstStandardCount);
  const authorizedProcessTools = process.tools.filter(t => isToolAuthorized(t.id));
  const authorizedApplicableTools = metrics.applicableTools.filter(t => isToolAuthorized(t.id));
  const autoShowAllAuthorizedTools =
    hasExplicitToolAuthorization || authorizedApplicableTools.length === 0;
  const displayedTools =
    autoShowAllAuthorizedTools || showAllCatalog ? authorizedProcessTools : authorizedApplicableTools;
  const displayedStandards = showAllCatalog ? metrics.allProcessStandards : metrics.standards;
  const hasHiddenItems =
    activeTab === 'TOOLS'
      ? !autoShowAllAuthorizedTools && authorizedProcessTools.length > authorizedApplicableTools.length
      : metrics.allProcessStandards.length > metrics.standards.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Top Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-slate-50 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs ${process.colorTheme.bg} ${process.colorTheme.border} ${process.colorTheme.text}`}
              >
                <span className="text-xl font-black">{process.orderNumber}</span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#167C80]">
                    Proceso Integrado SG-SST
                  </span>
                </div>
                <h2 className="text-lg font-black text-[#25234A] mt-0.5">
                  {process.title}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 max-w-2xl">
                  {process.subtitle}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Cerrar ventana"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Process Progress Bar & Metrics */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-200/80 text-xs">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Avance del Proceso
                </span>
                <span className="text-base font-black text-slate-900">
                  {metrics.percentage}%
                </span>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Estándares Cumplidos
                </span>
                <span className="font-semibold text-slate-700">
                  {metrics.compliantCount} de {metrics.totalCount} ({metrics.compliantWeight} de {metrics.totalWeight} pts)
                </span>
              </div>
            </div>

            {metrics.totalCount > 0 && (
              <div className="w-full sm:w-64">
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${process.colorTheme.progress}`}
                    style={{ width: `${metrics.percentage}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Selector de catálogo completo cuando aplique */}
          {hasHiddenItems && (
            <div className="flex items-center justify-end mt-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAllCatalog(!showAllCatalog)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                  showAllCatalog
                    ? 'bg-[#E6F7F7] text-[#167C80] border-[#167C80]/30'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {showAllCatalog
                  ? `Ver solo habilitados en mi categoría (${
                      activeTab === 'TOOLS' ? authorizedApplicableTools.length : metrics.standards.length
                    })`
                  : `Ver catálogo completo del proceso (${
                      activeTab === 'TOOLS' ? authorizedProcessTools.length : metrics.allProcessStandards.length
                    })`}
              </button>
            </div>
          )}
        </div>

        {/* Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#f8fafc]">
          {activeTab === 'TOOLS' ? (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Herramientas operativas conectadas con este proceso:
                </span>
                <span className="text-[11px] text-slate-500">
                  Cada herramienta gestiona sus estándares y evidencias asociadas
                </span>
              </div>

              {displayedTools.length === 0 ? (
                <div className="p-8 text-center bg-white border border-dashed border-slate-200 rounded-2xl space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-700">
                    Sin herramientas exigidas en este proceso para su categoría ({organization.sstStandardCount} estándares)
                  </h4>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    Para su clasificación actual según la Resolución 0312 de 2019, los estándares de este proceso no son obligatorios. Sin embargo, todas las herramientas se conservan en la plataforma.
                  </p>
                  {authorizedProcessTools.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllCatalog(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      Mostrar todas las herramientas del proceso ({authorizedProcessTools.length})
                    </button>
                  ) : (
                    <p className="text-[11px] font-semibold text-amber-700">
                      El administrador aún no ha autorizado herramientas de este proceso para tu cuenta.
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {displayedTools.map(tool => {
                    const cleanTitle = tool.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
                    return (
                    <div
                      key={tool.id}
                      className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#167C80]/50 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-4 group"
                    >
                      <div className="space-y-1.5">
                        <h4 className="text-sm font-black text-[#25234A] group-hover:text-[#167C80] transition-colors leading-snug">
                          {cleanTitle}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
                          {tool.shortDesc}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenTool(tool.subTabKey);
                        }}
                        className="w-full max-w-[200px] py-2 px-4 rounded-xl bg-[#25234A] hover:bg-[#167C80] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <span>Ir al módulo</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Estándares mínimos de la Resolución 0312 articulados a este proceso:
                </span>
                <span className="text-[11px] text-slate-500">
                  Haz clic en cualquier estándar para ver su ficha técnica, evidencias y trazabilidad
                </span>
              </div>

              {displayedStandards.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-2xl space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-700">Sin estándares exigibles en este proceso para su categoría</h4>
                  <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                    De acuerdo con la Resolución 0312 de 2019, la clasificación normativa correspondiente a su organización no contempla estándares mínimos específicos dentro de este proceso.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAllCatalog(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Ver todos los estándares del proceso ({metrics.allProcessStandards.length})
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {displayedStandards.map(std => {
                    const isCompliant = std.status === 'CUMPLE';
                    const isInProgress = std.status === 'EN_PROCESO';
                    const displayInfo = getStandardDisplayInfo(std);

                    return (
                      <div
                        key={std.id}
                        className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-slate-300 hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200 shrink-0">
                            {displayInfo.codeBadge}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-slate-900 text-xs">
                                {std.title}
                              </span>
                              <span className="text-[10px] text-teal-700 font-medium bg-teal-50 px-1.5 py-0.2 rounded border border-teal-200">
                                {displayInfo.articleBadge}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                ({std.weight}% • {std.cycle})
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                              {std.criterion || std.decreto1072Article}
                            </p>
                          </div>
                        </div>

                      <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                            isCompliant
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isInProgress
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {isCompliant ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : isInProgress ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          <span>
                            {isCompliant
                              ? 'Cumple'
                              : isInProgress
                              ? 'En Proceso'
                              : std.status === 'NO_APLICA_JUSTIFICADO'
                              ? 'No Aplica'
                              : 'No Cumple'}
                          </span>
                        </span>

                        {['4.1.1', '4.1.2', '4.1.3', '4.1.4', '4.2.1', '4.2.2'].includes(std.code) && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              const mapCodeToTool: Record<string, string> = {
                                '4.1.1': 'MATRIX_GTC45',
                                '4.1.2': 'MATRIX_REPORTS',
                                '4.1.3': 'MATRIX_SGA',
                                '4.1.4': 'MATRIX_HYGIENE',
                                '4.2.1': 'MATRIX_CONTROLS',
                                '4.2.2': 'MATRIX_CONTROLS'
                              };
                              onOpenTool(mapCodeToTool[std.code] || 'MATRIX_GTC45');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                            title="Abrir directamente la pestaña de este estándar en la Matriz IPEVR"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Ir a Matriz IPEVR</span>
                          </button>
                        )}

                        {onSelectStandardForDetail && (
                          <button
                            type="button"
                            onClick={() => onSelectStandardForDetail(std)}
                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                          >
                            <FileText className="w-3 h-3 text-slate-500" />
                            <span>Ver Ficha</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between shrink-0 text-xs">
          <span className="text-slate-500 font-medium">
            Mapeo oficial de los 60 estándares hacia los 8 procesos sin duplicación de información.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Volver a SG-SST
          </button>
        </div>
      </div>
    </div>
  );
};
