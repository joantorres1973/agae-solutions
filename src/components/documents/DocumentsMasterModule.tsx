'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import {
  FolderArchive,
  FileText,
  FileCheck2,
  Layers,
  Upload,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Sparkles,
  Tag
} from 'lucide-react';
import { DocumentManagementModule } from '@/components/sst/documents/DocumentManagementModule';
import { EvidenceEngine } from '@/components/evidences/EvidenceEngine';

export const DocumentsMasterModule: React.FC = () => {
  const { evidences, documentManagementState, setActiveTab: setGlobalActiveTab, setSstTargetSubTab } = useApp();
  const [activeTab, setActiveTab] = useState<'MASTER_LIST' | 'EVIDENCES'>('MASTER_LIST');

  const totalMasterDocs = documentManagementState?.documents?.length ?? 0;
  const totalEvidences = evidences?.length ?? 0;

  return (
    <div className="space-y-5">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              Estándar 2.5.1 • Dec. 1072 Art. 2.2.4.6.12
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Control Documental & Archivo Central
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Listado Maestro de Documentos
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Control de documentos oficiales, fichas técnicas, versiones vigentes, retención de 20 años y repositorio unificado de evidencias del SG-SST.
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shrink-0">
          <button
            onClick={() => setActiveTab('MASTER_LIST')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'MASTER_LIST'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-indigo-600" />
            Listado Maestro
          </button>
          <button
            onClick={() => setActiveTab('EVIDENCES')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'EVIDENCES'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            Repositorio de Evidencias ({totalEvidences})
          </button>
        </div>
      </div>

      {/* Render selected view */}
      {activeTab === 'MASTER_LIST' ? (
        <DocumentManagementModule
          hideHeader={true}
          onNavigateToModule={(targetTab, sstSub) => {
            if (sstSub) {
              setSstTargetSubTab?.(sstSub);
              setGlobalActiveTab?.('sst');
            } else if (targetTab) {
              setGlobalActiveTab?.(targetTab);
            }
          }}
        />
      ) : (
        <EvidenceEngine />
      )}
    </div>
  );
};
