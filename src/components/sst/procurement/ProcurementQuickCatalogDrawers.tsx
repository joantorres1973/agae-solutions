'use client';

import React from 'react';
import {
  EppHomologationItem,
  ChemicalProductEvaluation,
  HighRiskWorkPermit
} from '@/types/procurement';
import {
  HardHat,
  FlaskConical,
  ShieldAlert,
  Plus,
  X,
  CheckCircle2,
  Clock
} from 'lucide-react';

interface ProcurementQuickCatalogDrawersProps {
  activeQuickPanel: 'NONE' | 'EPP' | 'CHEMICALS' | 'PERMITS';
  onClose: () => void;
  eppHomologations: EppHomologationItem[];
  chemicals: ChemicalProductEvaluation[];
  workPermits: HighRiskWorkPermit[];
  onOpenNewEpp: () => void;
  onOpenNewChemical: () => void;
  onOpenNewPermit: () => void;
  onClosePermit: (permit: HighRiskWorkPermit) => void;
}

export const ProcurementQuickCatalogDrawers: React.FC<ProcurementQuickCatalogDrawersProps> = ({
  activeQuickPanel,
  onClose,
  eppHomologations,
  chemicals,
  workPermits,
  onOpenNewEpp,
  onOpenNewChemical,
  onOpenNewPermit,
  onClosePermit
}) => {
  if (activeQuickPanel === 'NONE') return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {activeQuickPanel === 'EPP' && <HardHat className="w-5 h-5 text-teal-400" />}
            {activeQuickPanel === 'CHEMICALS' && <FlaskConical className="w-5 h-5 text-teal-400" />}
            {activeQuickPanel === 'PERMITS' && <ShieldAlert className="w-5 h-5 text-amber-400" />}
            <div>
              <h3 className="text-base font-black">
                {activeQuickPanel === 'EPP' && 'Catálogo de Homologación de EPP (Normas ANSI / NTC / ISO)'}
                {activeQuickPanel === 'CHEMICALS' && 'Inventario de Sustancias Químicas y FDS (16 Secciones SGA)'}
                {activeQuickPanel === 'PERMITS' && 'Permisos de Trabajo Seguro para Tareas de Alto Riesgo (PTS)'}
              </h3>
              <p className="text-xs text-slate-300">
                {activeQuickPanel === 'EPP' &&
                  'Especificaciones técnicas de referencia para requisiciones SST y evaluación de proveedores de bienes.'}
                {activeQuickPanel === 'CHEMICALS' &&
                  'Control de Fichas de Datos de Seguridad (Decreto 1496 de 2018 - SGA) para compras y contratistas.'}
                {activeQuickPanel === 'PERMITS' &&
                  'Autorización operacional en sitio para contratistas en alturas (Res. 4272/2021), energías peligrosas y espacios confinados.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeQuickPanel === 'EPP' && (
              <button
                onClick={onOpenNewEpp}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-500 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Homologar EPP
              </button>
            )}
            {activeQuickPanel === 'CHEMICALS' && (
              <button
                onClick={onOpenNewChemical}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-500 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Registrar FDS Química
              </button>
            )}
            {activeQuickPanel === 'PERMITS' && (
              <button
                onClick={onOpenNewPermit}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Emitir Permiso PTS
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-4">
          {activeQuickPanel === 'EPP' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {eppHomologations.map(item => (
                <div key={item.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[11px] font-black bg-teal-100 text-teal-800">
                      {item.code} • {item.protectionArea}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {item.status}
                    </span>
                  </div>
                  <div className="text-sm font-black text-slate-900">{item.eppName}</div>
                  <div className="text-xs text-teal-700 font-bold">Norma Técnica: {item.technicalNorm}</div>
                  <p className="text-xs text-slate-600">{item.technicalSpecs}</p>
                  <div className="text-[11px] text-slate-500">
                    <strong>Marcas Aprobadas:</strong> {item.approvedBrands.join(', ')} •{' '}
                    <strong>Vida útil máx:</strong> {item.maximumLifespanMonths} meses
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeQuickPanel === 'CHEMICALS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chemicals.map(chem => (
                <div key={chem.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[11px] font-black bg-indigo-100 text-indigo-800">
                      CAS: {chem.casNumber} • {chem.unNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      FDS 16 Secciones: {chem.sdsVersion}
                    </span>
                  </div>
                  <div className="text-sm font-black text-slate-900">{chem.commercialName}</div>
                  <div className="text-xs text-slate-600 font-semibold">{chem.chemicalName}</div>
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
                    <strong>Clasificación SGA:</strong> {chem.ghsClassification}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>EPP Requerido:</strong> {chem.requiredEpp.join(', ')}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    <strong>Incompatibilidades:</strong> {chem.storageIncompatibilities}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeQuickPanel === 'PERMITS' && (
            <div className="space-y-3">
              {workPermits.map(pts => (
                <div
                  key={pts.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded text-xs font-black bg-amber-100 text-amber-900">
                        {pts.consecutive}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-200 text-slate-800">
                        {pts.workType.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                          pts.status === 'VIGENTE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {pts.status === 'VIGENTE' ? (
                          <Clock className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {pts.status}
                      </span>
                    </div>
                    <div className="text-sm font-black text-slate-900">
                      {pts.contractorName} — {pts.location} ({pts.exactArea})
                    </div>
                    <div className="text-xs text-slate-600">
                      <strong>Vigencia:</strong> {pts.startDate} a {pts.endDate} •{' '}
                      <strong>Ejecutores:</strong> {pts.executorWorkers.join(', ')} •{' '}
                      <strong>Supervisor SST:</strong> {pts.sstSupervisorName}
                    </div>
                  </div>
                  {pts.status === 'VIGENTE' && (
                    <button
                      onClick={() => onClosePermit(pts)}
                      className="px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 shrink-0"
                    >
                      Cerrar Permiso PTS
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

