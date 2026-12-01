// src/components/sst/verification/InternalAuditsWorkspace.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnnualAuditProgram,
  AuditChecklistStandard,
  AuditClientProfile,
  AuditCriterionResult,
  AuditKind,
  AuditMeetingAttendee,
  AuditModality,
  InternalAuditDossier
} from '@/types/internal-audits';
import { UniversalSignatureModal } from '@/components/common/UniversalSignatureModal';
import {
  AUDIT_NORMATIVE_CRITERIA,
  NORMATIVE_LIBRARY_VERSION,
  buildApplicableChecklistItems
} from '@/lib/audit-normative-library';
import {
  computeAuditMetrics,
  loadAuditClients,
  loadAuditDossiers,
  loadAuditPrograms,
  saveAuditClients,
  saveAuditDossiers,
  saveAuditPrograms,
  syncAuditWithMiAgenda
} from '@/lib/internal-audits-storage';
import {
  buildAuditFinalReportPdf,
  buildAuditPlanPdf,
  exportAuditStatisticsExcel
} from '@/lib/internal-audits-pdf';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  AlertTriangle,
  Plus,
  FileDown,
  Eye,
  Search,
  Building2,
  BarChart3,
  Link2,
  Upload,
  ShieldAlert,
  X,
  Check,
  Sparkles,
  Users
} from 'lucide-react';

export interface InternalAuditsWorkspaceProps {
  organization: {
    id: string;
    name: string;
    nit: string;
    economicActivity?: string;
    riskLevelArl?: 1 | 2 | 3 | 4 | 5;
    employeeCount?: number;
    logoUrl?: string;
    sites?: Array<{ id: string; name: string }>;
  };
  workers: Array<{ id: string; firstName: string; lastName: string; position?: string; area?: string; status?: string }>;
  acpmActions: Array<{ id: string; code: string; title: string; status: string; dueDate: string; responsibleName: string; originEntityCode?: string }>;
  createManualAcpm: (actionData: any) => void;
  onOpenAcpmModule: () => void;
  showNotification: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

const RESULT_BADGE: Record<AuditCriterionResult, string> = {
  CONFORME: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  NO_CONFORME: 'bg-rose-50 text-rose-800 border-rose-200',
  OPORTUNIDAD_MEJORA: 'bg-amber-50 text-amber-800 border-amber-200',
  OBSERVACION: 'bg-sky-50 text-sky-800 border-sky-200',
  NO_APLICA: 'bg-slate-100 text-slate-600 border-slate-200',
  PENDIENTE: 'bg-slate-50 text-slate-500 border-slate-200'
};

export const InternalAuditsWorkspace: React.FC<InternalAuditsWorkspaceProps> = ({
  organization,
  workers,
  acpmActions,
  createManualAcpm,
  onOpenAcpmModule,
  showNotification
}) => {
  const defaultClient: AuditClientProfile = useMemo(
    () => ({
      id: organization.id || 'org-default',
      name: organization.name || 'Empresa Principal',
      nit: organization.nit || 'Por registrar',
      economicActivity: organization.economicActivity || 'Actividad económica general',
      riskLevelArl: organization.riskLevelArl || 3,
      employeeCount: workers.filter(w => w.status !== 'INACTIVO').length || organization.employeeCount || 15,
      sites: (organization.sites || []).map(s => s.name).length > 0 ? (organization.sites || []).map(s => s.name) : ['Sede Principal'],
      subscriptionPlan: 'EMPRESARIAL'
    }),
    [organization, workers]
  );

  const [clients, setClients] = useState<AuditClientProfile[]>(() => loadAuditClients(defaultClient));
  const [selectedClientId, setSelectedClientId] = useState<string>(() => defaultClient.id);
  const [programs, setPrograms] = useState<AnnualAuditProgram[]>(() => loadAuditPrograms());
  const [dossiers, setDossiers] = useState<InternalAuditDossier[]>(() => loadAuditDossiers());

  const [subView, setSubView] = useState<'PROGRAM' | 'DOSSIER' | 'STATS' | 'CLIENTS'>('PROGRAM');
  const [selectedDossierId, setSelectedDossierId] = useState<string>('');
  const [dossierSection, setDossierSection] = useState<'PLAN' | 'CHECKLIST' | 'MEETINGS' | 'REPORT'>('CHECKLIST');

  // Persist automatically
  useEffect(() => saveAuditClients(clients), [clients]);
  useEffect(() => saveAuditPrograms(programs), [programs]);
  useEffect(() => saveAuditDossiers(dossiers), [dossiers]);

  const activeClient = useMemo(
    () => clients.find(c => c.id === selectedClientId) || clients[0] || defaultClient,
    [clients, selectedClientId, defaultClient]
  );

  const clientPrograms = useMemo(
    () => programs.filter(p => p.clientId === activeClient.id),
    [programs, activeClient.id]
  );

  const clientDossiers = useMemo(
    () => dossiers.filter(d => d.clientId === activeClient.id),
    [dossiers, activeClient.id]
  );

  const activeDossier = useMemo(
    () => clientDossiers.find(d => d.id === selectedDossierId) || clientDossiers[0] || null,
    [clientDossiers, selectedDossierId]
  );

  // =========================================================================
  // MODALS: PROGRAMA ANUAL, PROGRAMAR AUDITORÍA, NUEVO CLIENTE, VISTA PREVIA PDF
  // =========================================================================
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [progYear, setProgYear] = useState(new Date().getFullYear());
  const [progObjective, setProgObjective] = useState('Evaluar la conformidad, eficacia y mejora continua del SG-SST.');
  const [progScope, setProgScope] = useState('Todos los procesos, áreas y sedes aplicables.');
  const [progLead, setProgLead] = useState('');
  const [progPeriodicity, setProgPeriodicity] = useState('Anual con seguimientos semestrales');

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [audKind, setAudKind] = useState<AuditKind>('ORDINARIA');
  const [audModality, setAudModality] = useState<AuditModality>('PRESENCIAL');
  const [audStandard, setAudStandard] = useState<AuditChecklistStandard>('SG_SST_COLOMBIA');
  const [audSite, setAudSite] = useState(activeClient.sites[0] || 'Sede Principal');
  const [audDate, setAudDate] = useState(new Date().toISOString().slice(0, 10));
  const [audTime, setAudTime] = useState('08:00');
  const [audHours, setAudHours] = useState(4);
  const companyAreas = useMemo(() => {
    const set = new Set<string>();
    const orgAny = organization as unknown as { areas?: string[]; processes?: Array<{ name?: string }> };
    (orgAny.areas || []).forEach(a => a?.trim() && set.add(a.trim()));
    (workers || []).forEach(w => w.area?.trim() && set.add(w.area.trim()));
    (orgAny.processes || []).forEach(p => p.name?.trim() && set.add(p.name.trim()));
    if (set.size === 0) {
      ['Dirección', 'Talento Humano', 'Operaciones', 'SST'].forEach(a => set.add(a));
    }
    return Array.from(set);
  }, [organization, workers]);

  const [progSelectedAreas, setProgSelectedAreas] = useState<string[]>(() => companyAreas);
  const [progCustomArea, setProgCustomArea] = useState('');

  const [audProcesses, setAudProcesses] = useState('Dirección, Talento Humano, Operaciones y SST');
  const [audSelectedAreas, setAudSelectedAreas] = useState<string[]>(() => companyAreas);
  const [audCustomArea, setAudCustomArea] = useState('');
  const [audLead, setAudLead] = useState('');
  const [audQual, setAudQual] = useState('Auditor Interno SST / ISO 45001');
  const [audOwners, setAudOwners] = useState('');
  const [audScheduleDraft, setAudScheduleDraft] = useState<InternalAuditDossier['schedule']>([
    { id: 'sch-1', timeRange: '08:00 - 08:30', processOrArea: 'Dirección y SST', activity: 'Reunión de apertura', auditorName: 'Auditor Líder', areaResponsible: 'Gerencia / SG-SST' },
    { id: 'sch-2', timeRange: '08:30 - 11:00', processOrArea: 'Operaciones', activity: 'Revisión documental, entrevistas y verificación en campo', auditorName: 'Auditor Líder', areaResponsible: 'Responsable de área' },
    { id: 'sch-3', timeRange: '11:00 - 12:00', processOrArea: 'General', activity: 'Reunión de cierre y socialización preliminar', auditorName: 'Auditor Líder', areaResponsible: 'Dirección / COPASST' }
  ]);

  const generateScheduleFromAreas = (areasList: string[], startTimeStr: string, leadName: string) => {
    const baseHour = parseInt((startTimeStr || '08:00').split(':')[0], 10) || 8;
    const fmt = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const rows: InternalAuditDossier['schedule'] = [
      {
        id: `sch-open-${Date.now()}`,
        timeRange: `${fmt(baseHour, 0)} - ${fmt(baseHour, 30)}`,
        processOrArea: 'Dirección y SST',
        activity: 'Reunión de apertura y socialización de alcance',
        auditorName: leadName || 'Auditor Líder',
        areaResponsible: audOwners.split(',')[0]?.trim() || 'Gerencia / SG-SST'
      }
    ];
    let curMinutes = baseHour * 60 + 30;
    const targetAreas = areasList.length > 0 ? areasList : ['Operaciones'];
    targetAreas.forEach((area, idx) => {
      const startH = Math.floor(curMinutes / 60);
      const startM = curMinutes % 60;
      const endMinutes = curMinutes + 60;
      const endH = Math.floor(endMinutes / 60);
      const endM = endMinutes % 60;
      rows.push({
        id: `sch-area-${Date.now()}-${idx}`,
        timeRange: `${fmt(startH, startM)} - ${fmt(endH, endM)}`,
        processOrArea: area,
        activity: 'Revisión documental, entrevistas y verificación en campo',
        auditorName: leadName || 'Auditor Líder',
        areaResponsible: `Responsable ${area}`
      });
      curMinutes = endMinutes;
    });
    const closeStartH = Math.floor(curMinutes / 60);
    const closeStartM = curMinutes % 60;
    const closeEndMinutes = curMinutes + 30;
    rows.push({
      id: `sch-close-${Date.now()}`,
      timeRange: `${fmt(closeStartH, closeStartM)} - ${fmt(Math.floor(closeEndMinutes / 60), closeEndMinutes % 60)}`,
      processOrArea: 'General',
      activity: 'Reunión de cierre y socialización de hallazgos preliminares',
      auditorName: leadName || 'Auditor Líder',
      areaResponsible: 'Dirección / COPASST'
    });
    setAudScheduleDraft(rows);
  };

  const [pdfPreview, setPdfPreview] = useState<{ uri: string; fileName: string } | null>(null);

  // Nuevo cliente (Consultores / Multiempresa)
  const [cName, setCName] = useState('');
  const [cNit, setCNit] = useState('');
  const [cActivity, setCActivity] = useState('');
  const [cEmployees, setCEmployees] = useState(25);
  const [cRisk, setCRisk] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [cSite, setCSite] = useState('Sede Principal');

  // Filtros en ejecución de checklist
  const [critSearch, setCritSearch] = useState('');
  const [critNormFilter, setCritNormFilter] = useState<'ALL' | 'RES_0312' | 'DEC_1072' | 'ISO_45001'>('ALL');
  const [critResultFilter, setCritResultFilter] = useState<'ALL' | AuditCriterionResult>('ALL');

  const fileAttachInputRef = useRef<HTMLInputElement>(null);
  const [attachingCriterionId, setAttachingCriterionId] = useState<string | null>(null);
  const [meetingAttendeeDraft, setMeetingAttendeeDraft] = useState<{
    openingMeeting: { name: string; roleOrArea: string };
    closingMeeting: { name: string; roleOrArea: string };
  }>({
    openingMeeting: { name: '', roleOrArea: '' },
    closingMeeting: { name: '', roleOrArea: '' }
  });
  const [signingMeetingTarget, setSigningMeetingTarget] = useState<{
    meetingKey: 'openingMeeting' | 'closingMeeting';
    attendeeId?: string;
    signerName: string;
    signerRole: string;
  } | null>(null);

  const updateActiveDossier = (updater: (d: InternalAuditDossier) => InternalAuditDossier) => {
    if (!activeDossier) return;
    setDossiers(prev =>
      prev.map(d => {
        if (d.id !== activeDossier.id) return d;
        const next = updater({ ...d, updatedAt: new Date().toISOString() });
        syncAuditWithMiAgenda(next);
        return next;
      })
    );
  };

  const handleCreateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    const newProg: AnnualAuditProgram = {
      id: `prog-${Date.now()}`,
      clientId: activeClient.id,
      year: progYear,
      objective: progObjective.trim(),
      scope: progScope.trim(),
      norms: ['SG_SST_COLOMBIA', 'ISO_45001_2018'],
      processesAndSites: `${progSelectedAreas.join(', ') || 'Todas las áreas'} • ${activeClient.sites.join(', ')}`,
      leadAuditorName: progLead.trim() || 'Auditor Líder por asignar',
      auditTeam: '',
      resourcesAndMethodology: 'Muestreo documental, entrevistas y verificación en campo.',
      periodicity: progPeriodicity,
      status: 'APROBADO',
      approvedBy: 'Alta Dirección / Líder SG-SST',
      approvedAt: new Date().toISOString().slice(0, 10)
    };
    setPrograms(prev => [newProg, ...prev]);
    setIsProgramModalOpen(false);
    showNotification('Programa Anual de Auditorías creado y aprobado.', 'success');
  };

  const handleScheduleAudit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `aud-${Date.now()}`;
    const consecutive = `AUD-${new Date().getFullYear()}-${String(dossiers.length + 1).padStart(3, '0')}`;
    const items = buildApplicableChecklistItems({
      checklistType: audStandard,
      employeeCount: activeClient.employeeCount,
      riskLevelArl: activeClient.riskLevelArl
    });

    const draft: InternalAuditDossier = {
      id,
      consecutive,
      programId: clientPrograms[0]?.id,
      clientId: activeClient.id,
      companyName: activeClient.name,
      companyNit: activeClient.nit,
      siteName: audSite,
      auditedPeriod: String(new Date().getFullYear()),
      kind: audKind,
      modality: audModality,
      checklistType: audStandard,
      normativeSnapshotVersion: NORMATIVE_LIBRARY_VERSION,
      objective:
        audStandard === 'ISO_45001_2018'
          ? 'Verificar la conformidad e implementación del sistema de gestión bajo ISO 45001:2018.'
          : 'Evaluar el cumplimiento integral del SG-SST conforme a la Resolución 0312 de 2019 y Decreto 1072 de 2015.',
      scope: `${audSite} — ${audProcesses}`,
      criteriaSummary:
        audStandard === 'ISO_45001_2018'
          ? 'ISO 45001:2018 (Capítulos 4 al 10)'
          : `Resolución 0312 de 2019 (${activeClient.employeeCount} trab., Riesgo ${activeClient.riskLevelArl}) y Decreto 1072 de 2015 Art. 2.2.4.6.30`,
      processesAndAreas: audSelectedAreas.length > 0 ? audSelectedAreas : audProcesses.split(',').map(s => s.trim()).filter(Boolean),
      leadAuditorName: audLead.trim() || 'Auditor Líder SST',
      leadAuditorQualification: audQual.trim(),
      auditTeam: [],
      processOwners: audOwners.split(',').map(s => s.trim()).filter(Boolean),
      methodologyAndResources: 'Revisión documental, entrevistas, inspección en sitio y muestreo de registros en AGAE.',
      scheduledDate: audDate,
      startTime: audTime,
      durationHours: Number(audHours) || 4,
      status: 'PROGRAMADA',
      schedule: audScheduleDraft.length > 0 ? audScheduleDraft : [
        { id: 'sch-1', timeRange: `${audTime} - 08:30`, processOrArea: 'Dirección y SST', activity: 'Reunión de apertura', auditorName: audLead.trim() || 'Auditor Líder', areaResponsible: audOwners.split(',')[0]?.trim() || 'Líder SG-SST' }
      ],
      openingMeeting: {
        date: audDate,
        participants: '',
        objectiveAndScope: '',
        methodology: 'Muestreo aleatorio, entrevista y verificación objetiva',
        resultsSummary: '',
        findingsSummary: '',
        conclusionsAndRecommendations: '',
        commitments: '',
        observations: '',
        signed: false
      },
      closingMeeting: {
        date: audDate,
        participants: '',
        objectiveAndScope: '',
        methodology: '',
        resultsSummary: '',
        findingsSummary: '',
        conclusionsAndRecommendations: '',
        commitments: '',
        observations: '',
        signed: false
      },
      items,
      executiveSummary: '',
      conclusions: '',
      recommendations: '',
      reportVersion: 'V001',
      createdAt: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString()
    };

    const agendaId = syncAuditWithMiAgenda(draft);
    draft.agendaEventId = agendaId;

    setDossiers(prev => [draft, ...prev]);
    setSelectedDossierId(draft.id);
    setSubView('DOSSIER');
    setIsScheduleModalOpen(false);
    showNotification(`Auditoría ${draft.consecutive} programada y sincronizada en Mi Agenda.`, 'success');
  };

  const handleCriterionChange = (
    criterionId: string,
    patch: Partial<InternalAuditDossier['items'][number]>
  ) => {
    if (!activeDossier) return;
    if (patch.result === 'CONFORME') {
      const target = activeDossier.items.find(i => i.criterionId === criterionId);
      const ev = (patch.objectiveEvidence ?? target?.objectiveEvidence ?? '').trim();
      if (!ev) {
        showNotification(
          'Regla de auditoría: registre primero la evidencia objetiva verificada antes de marcar como Conforme.',
          'warning'
        );
        return;
      }
    }
    updateActiveDossier(d => ({
      ...d,
      status: d.status === 'PROGRAMADA' ? 'EN_EJECUCION' : d.status,
      items: d.items.map(i =>
        i.criterionId === criterionId ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i
      )
    }));
  };

  const handleGenerateFindingInAcpm = (item: InternalAuditDossier['items'][number]) => {
    if (!activeDossier) return;
    if (item.linkedAcpmCode) {
      showNotification(`Este criterio ya tiene un hallazgo vinculado en ACPM (${item.linkedAcpmCode}).`, 'info');
      return;
    }
    const actionType = item.result === 'NO_CONFORME' ? 'CORRECTIVA' : item.result === 'OPORTUNIDAD_MEJORA' ? 'MEJORA' : 'PREVENTIVA';
    const desc = `[${activeDossier.consecutive} • ${item.normVersion} Num. ${item.numeral}] ${item.question} — Evidencia: ${item.objectiveEvidence || item.observations || 'Verificada en auditoría'}`;

    createManualAcpm({
      findingId: `aud-find-${item.criterionId}-${Date.now()}`,
      findingCode: `${activeDossier.consecutive}-${item.numeral}`,
      title: `Hallazgo Auditoría ${activeDossier.consecutive} (${item.numeral})`,
      originModule: 'SST',
      originType: 'AUDITORIA',
      originEntityId: activeDossier.id,
      originEntityCode: activeDossier.consecutive,
      originEntityTitle: `${activeDossier.companyName} — ${activeDossier.siteName} (${activeDossier.modality})`,
      actionType,
      associatedRequirement: `${item.normVersion} • Numeral ${item.numeral}`,
      causeAnalysisMethod: '5_WHY',
      rootCauses: [item.observations || 'Por analizar en ACPM'],
      immediateAction: item.observations || 'Evaluar corrección inmediata en el área auditada.',
      correctiveAction: desc,
      responsibleName: activeDossier.processOwners[0] || activeDossier.leadAuditorName || 'Responsable de Proceso',
      responsibleEmail: '',
      openDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      status: 'ABIERTA',
      priority: item.result === 'NO_CONFORME' ? 'ALTA' : 'MEDIA',
      evidences: item.attachments.map(a => ({
        id: a.id,
        fileName: a.name,
        fileType: 'SOPORTE',
        url: a.url,
        uploadedAt: new Date().toISOString().slice(0, 10)
      }))
    });

    const acpmRef = `AUD-${activeDossier.consecutive}-${item.numeral}`;
    updateActiveDossier(d => ({
      ...d,
      items: d.items.map(i => (i.criterionId === item.criterionId ? { ...i, linkedAcpmCode: acpmRef } : i))
    }));
    showNotification('Hallazgo transferido a ACPM con origen Auditoría Interna.', 'success');
  };

  // Validación de independencia del auditor
  const independenceConflict = useMemo(() => {
    if (!activeDossier) return false;
    const lead = activeDossier.leadAuditorName.trim().toLowerCase();
    if (!lead) return false;
    return activeDossier.processOwners.some(po => po.trim().toLowerCase() === lead);
  }, [activeDossier]);

  const activeMetrics = useMemo(
    () => (activeDossier ? computeAuditMetrics(activeDossier.items) : null),
    [activeDossier]
  );

  return (
    <div className="space-y-5">
      {/* Barra Superior: Selector de Empresa/Cliente + Navegación Limpia (4 vistas) */}
      <div className="p-4 rounded-2xl border border-slate-200/80 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-500 flex items-center gap-1">
            <Building2 className="w-4 h-4 text-teal-700" /> Cliente / Empresa:
          </span>
          <select
            value={activeClient.id}
            onChange={e => {
              setSelectedClientId(e.target.value);
              setSelectedDossierId('');
            }}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-background font-bold text-slate-900"
          >
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} (NIT {c.nit})
              </option>
            ))}
          </select>
          <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-bold text-[10px]">
            {activeClient.employeeCount} trab. • Riesgo {activeClient.riskLevelArl}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          {[
            { key: 'PROGRAM' as const, label: '1. Programa y Programación', icon: Calendar },
            { key: 'DOSSIER' as const, label: '2. Expediente y Ejecución', icon: ClipboardList },
            { key: 'STATS' as const, label: '3. Estadísticas y Comparativos', icon: BarChart3 },
            { key: 'CLIENTS' as const, label: '4. Clientes y Consultor', icon: Users }
          ].map(tab => {
            const Icon = tab.icon;
            const active = subView === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubView(tab.key)}
                className={`px-3 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                  active ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================== */}
      {/* VISTA 1: PROGRAMA ANUAL Y PROGRAMACIÓN (SINCRONIZADA CON MI AGENDA) */}
      {/* =================================================================== */}
      {subView === 'PROGRAM' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl border border-slate-200/80 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Programa Anual y Programación de Auditorías Internas
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Checklists exclusivos: <strong>SG-SST Colombia (Res. 0312 + Dec. 1072)</strong> e <strong>ISO 45001:2018</strong>. Toda auditoría programada se sincroniza automáticamente con <strong>Mi Agenda</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIsProgramModalOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Programa Anual
              </button>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Programar Auditoría
              </button>
            </div>
          </div>

          {clientPrograms.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {clientPrograms.map(p => (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 bg-white text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-900">Programa Anual {p.year}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-slate-500">{p.objective}</p>
                  <div className="text-[11px] text-slate-500">
                    Auditor líder: <strong>{p.leadAuditorName}</strong> • {p.periodicity}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Lista de auditorías programadas */}
          <div className="space-y-3">
            {clientDossiers.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-500">
                No hay auditorías programadas para {activeClient.name}. Haga clic en «Programar Auditoría» para iniciar.
              </div>
            ) : (
              clientDossiers.map(d => {
                const m = computeAuditMetrics(d.items);
                return (
                  <div
                    key={d.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                          {d.consecutive}
                        </span>
                        <span className="font-bold text-slate-900">
                          {d.checklistType === 'ISO_45001_2018' ? 'ISO 45001:2018' : 'SG-SST Colombia (0312 + 1072)'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                          {d.kind} • {d.modality}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                          {d.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="text-slate-500">
                        Fecha: <strong>{d.scheduledDate} {d.startTime}</strong> ({d.durationHours}h) • Sede: {d.siteName} • Auditor: <strong>{d.leadAuditorName}</strong>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Avance checklist: <strong>{m.progressPercent}%</strong> • Cumplimiento:{' '}
                        <strong>{m.compliancePercent !== null ? `${m.compliancePercent}%` : 'Sin criterios verificados'}</strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const res = buildAuditPlanPdf(d, organization.logoUrl);
                          res.doc.save(res.fileName);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-background hover:bg-slate-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Plan PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDossierId(d.id);
                          setSubView('DOSSIER');
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer"
                      >
                        Abrir Expediente →
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VISTA 2: EXPEDIENTE INDIVIDUAL, CRONOGRAMA, CHECKLIST Y REUNIONES */}
      {/* =================================================================== */}
      {subView === 'DOSSIER' && activeDossier && activeMetrics && (
        <div className="space-y-4">
          {/* Header del expediente + Selector */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200">
                    {activeDossier.consecutive}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    {activeDossier.companyName} • {activeDossier.siteName}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Biblioteca Normativa v{activeDossier.normativeSnapshotVersion}
                  </span>
                </div>
                <div className="flex flex-wrap gap-4 text-xs mt-1.5">
                  <span>
                    Avance checklist: <strong className="text-teal-700">{activeMetrics.progressPercent}%</strong> ({activeMetrics.verifiedCount}/{activeMetrics.applicableCount})
                  </span>
                  <span>
                    Cumplimiento:{' '}
                    <strong className="text-emerald-600">
                      {activeMetrics.compliancePercent !== null ? `${activeMetrics.compliancePercent}%` : 'Pendiente verificar'}
                    </strong>
                  </span>
                  {activeDossier.checklistType === 'SG_SST_COLOMBIA' && (
                    <>
                      <span>
                        Res. 0312: <strong>{activeMetrics.byNorm.RES_0312.compliancePercent !== null ? `${activeMetrics.byNorm.RES_0312.compliancePercent}%` : 'N/D'}</strong>
                      </span>
                      <span>
                        Dec. 1072: <strong>{activeMetrics.byNorm.DEC_1072.compliancePercent !== null ? `${activeMetrics.byNorm.DEC_1072.compliancePercent}%` : 'N/D'}</strong>
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={activeDossier.id}
                  onChange={e => setSelectedDossierId(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-background text-xs font-semibold"
                >
                  {clientDossiers.map(d => (
                    <option key={d.id} value={d.id}>
                      {d.consecutive} ({d.scheduledDate})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const res = buildAuditPlanPdf(activeDossier, organization.logoUrl);
                    setPdfPreview({ uri: res.dataUri, fileName: res.fileName });
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-background text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> Plan PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = buildAuditFinalReportPdf(activeDossier, acpmActions, organization.logoUrl);
                    setPdfPreview({ uri: res.dataUri, fileName: res.fileName });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" /> Informe Final PDF
                </button>
              </div>
            </div>

            {independenceConflict && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center gap-2 font-semibold">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                Alerta de independencia: El auditor líder ({activeDossier.leadAuditorName}) figura también como responsable de proceso auditado. Reasigne un auditor independiente.
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/60 text-xs font-bold">
              {[
                { key: 'PLAN' as const, label: 'Plan y Cronograma' },
                { key: 'CHECKLIST' as const, label: `Ejecución Checklist (${activeDossier.items.length})` },
                { key: 'MEETINGS' as const, label: 'Reuniones Apertura y Cierre' },
                { key: 'REPORT' as const, label: 'Informe Final y Aprobación' }
              ].map(s => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setDossierSection(s.key)}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                    dossierSection === s.key ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {dossierSection === 'PLAN' && (
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold block mb-1">Fecha programada (actualiza Mi Agenda)</label>
                  <input
                    type="date"
                    value={activeDossier.scheduledDate}
                    onChange={e => updateActiveDossier(d => ({ ...d, scheduledDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-background"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Auditor Líder</label>
                  <input
                    type="text"
                    value={activeDossier.leadAuditorName}
                    onChange={e => updateActiveDossier(d => ({ ...d, leadAuditorName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-background"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Responsables de procesos (separados por coma)</label>
                  <input
                    type="text"
                    value={activeDossier.processOwners.join(', ')}
                    onChange={e =>
                      updateActiveDossier(d => ({
                        ...d,
                        processOwners: e.target.value.split(',').map(x => x.trim()).filter(Boolean)
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-background"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900">Cronograma Editable de Auditoría</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveDossier(d => ({
                        ...d,
                        schedule: [
                          ...d.schedule,
                          {
                            id: `sch-${Date.now()}`,
                            timeRange: '14:00 - 15:00',
                            processOrArea: 'Área / Proceso',
                            activity: 'Verificación en campo / Entrevista',
                            auditorName: d.leadAuditorName,
                            areaResponsible: 'Responsable'
                          }
                        ]
                      }))
                    }
                    className="px-3 py-1 rounded-lg bg-teal-50 text-teal-700 font-bold cursor-pointer"
                  >
                    + Agregar Bloque
                  </button>
                </div>
                {activeDossier.schedule.map((row, idx) => (
                  <div key={row.id} className="grid grid-cols-1 md:grid-cols-5 gap-2">
                    <input
                      value={row.timeRange}
                      onChange={e =>
                        updateActiveDossier(d => ({
                          ...d,
                          schedule: d.schedule.map((r, i) => (i === idx ? { ...r, timeRange: e.target.value } : r))
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-background"
                      placeholder="Hora"
                    />
                    <input
                      value={row.processOrArea}
                      onChange={e =>
                        updateActiveDossier(d => ({
                          ...d,
                          schedule: d.schedule.map((r, i) => (i === idx ? { ...r, processOrArea: e.target.value } : r))
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-background"
                      placeholder="Proceso/Área"
                    />
                    <input
                      value={row.activity}
                      onChange={e =>
                        updateActiveDossier(d => ({
                          ...d,
                          schedule: d.schedule.map((r, i) => (i === idx ? { ...r, activity: e.target.value } : r))
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-background md:col-span-2"
                      placeholder="Actividad"
                    />
                    <input
                      value={row.areaResponsible}
                      onChange={e =>
                        updateActiveDossier(d => ({
                          ...d,
                          schedule: d.schedule.map((r, i) => (i === idx ? { ...r, areaResponsible: e.target.value } : r))
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-background"
                      placeholder="Responsable"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {dossierSection === 'CHECKLIST' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center gap-2 text-xs">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={critSearch}
                    onChange={e => setCritSearch(e.target.value)}
                    placeholder="Buscar criterio, numeral o evidencia..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-background"
                  />
                </div>
                {activeDossier.checklistType === 'SG_SST_COLOMBIA' && (
                  <select
                    value={critNormFilter}
                    onChange={e => setCritNormFilter(e.target.value as typeof critNormFilter)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-background font-semibold"
                  >
                    <option value="ALL">Todas las normas (0312 + 1072)</option>
                    <option value="RES_0312">Solo Resolución 0312/2019</option>
                    <option value="DEC_1072">Solo Decreto 1072/2015</option>
                  </select>
                )}
                <select
                  value={critResultFilter}
                  onChange={e => setCritResultFilter(e.target.value as typeof critResultFilter)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-background font-semibold"
                >
                  <option value="ALL">Todos los estados</option>
                  <option value="PENDIENTE">Pendiente</option>
                  <option value="CONFORME">Conforme</option>
                  <option value="NO_CONFORME">No conforme</option>
                  <option value="OPORTUNIDAD_MEJORA">Oportunidad de mejora</option>
                  <option value="OBSERVACION">Observación</option>
                  <option value="NO_APLICA">No aplica</option>
                </select>
              </div>

              <input
                ref={fileAttachInputRef}
                type="file"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file || !attachingCriterionId) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const target = activeDossier.items.find(i => i.criterionId === attachingCriterionId);
                    if (target) {
                      handleCriterionChange(attachingCriterionId, {
                        attachments: [
                          ...target.attachments,
                          {
                            id: `att-${Date.now()}`,
                            name: file.name,
                            url: String(reader.result || ''),
                            size: `${Math.max(1, Math.round(file.size / 1024))} KB`
                          }
                        ]
                      });
                      showNotification(`Soporte "${file.name}" adjuntado al criterio.`, 'success');
                    }
                    setAttachingCriterionId(null);
                  };
                  reader.readAsDataURL(file);
                }}
              />

              {activeDossier.items
                .filter(i => (critNormFilter === 'ALL' ? true : i.norm === critNormFilter))
                .filter(i => (critResultFilter === 'ALL' ? true : i.result === critResultFilter))
                .filter(i =>
                  !critSearch.trim()
                    ? true
                    : `${i.numeral} ${i.chapterOrStandard} ${i.question} ${i.objectiveEvidence}`.toLowerCase().includes(critSearch.toLowerCase())
                )
                .map(item => (
                  <div key={item.criterionId} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[10px]">
                            {item.normVersion} • {item.numeral}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">{item.chapterOrStandard}</span>
                        </div>
                        <div className="font-bold text-slate-900 text-sm">{item.question}</div>
                        <div className="text-[11px] text-slate-500">
                          <strong>Evidencia esperada:</strong> {item.expectedEvidence} • <strong>Método:</strong> {item.verificationMethod}
                        </div>
                      </div>

                      <select
                        value={item.result}
                        onChange={e => handleCriterionChange(item.criterionId, { result: e.target.value as AuditCriterionResult })}
                        className={`px-3 py-1.5 rounded-xl border font-bold text-xs shrink-0 ${RESULT_BADGE[item.result]}`}
                      >
                        <option value="PENDIENTE">Pendiente de verificar</option>
                        <option value="CONFORME">Conforme</option>
                        <option value="NO_CONFORME">No conforme</option>
                        <option value="OPORTUNIDAD_MEJORA">Oportunidad de mejora</option>
                        <option value="OBSERVACION">Observación</option>
                        <option value="NO_APLICA">No aplica (justificado)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <textarea
                        rows={2}
                        value={item.objectiveEvidence}
                        onChange={e => handleCriterionChange(item.criterionId, { objectiveEvidence: e.target.value })}
                        placeholder="Evidencia objetiva verificada (requerida para marcar Conforme)..."
                        className="p-2.5 rounded-xl border border-slate-200 bg-background"
                      />
                      <textarea
                        rows={2}
                        value={item.observations}
                        onChange={e => handleCriterionChange(item.criterionId, { observations: e.target.value })}
                        placeholder={
                          item.result === 'NO_APLICA'
                            ? 'Justificación obligatoria de No Aplica...'
                            : 'Observaciones, entrevistas y documentos revisados...'
                        }
                        className="p-2.5 rounded-xl border border-slate-200 bg-background"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAttachingCriterionId(item.criterionId);
                            fileAttachInputRef.current?.click();
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-background hover:bg-slate-100 font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" /> Adjuntar soporte ({item.attachments.length})
                        </button>
                      </div>

                      {(item.result === 'NO_CONFORME' || item.result === 'OBSERVACION' || item.result === 'OPORTUNIDAD_MEJORA') && (
                        item.linkedAcpmCode ? (
                          <button
                            type="button"
                            onClick={onOpenAcpmModule}
                            className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" /> Vinculado a ACPM ({item.linkedAcpmCode}) →
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleGenerateFindingInAcpm(item)}
                            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Link2 className="w-3 h-3" /> Generar hallazgo en ACPM
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {dossierSection === 'MEETINGS' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {(
                [
                  { key: 'openingMeeting' as const, title: 'Reunión de Apertura' },
                  { key: 'closingMeeting' as const, title: 'Reunión de Cierre' }
                ]
              ).map(sec => {
                const m = activeDossier[sec.key];
                const attendeesList: AuditMeetingAttendee[] =
                  m.attendees && m.attendees.length > 0
                    ? m.attendees
                    : (m.participants || '')
                        .split(',')
                        .map(s => s.trim())
                        .filter(Boolean)
                        .map((name, idx) => ({ id: `legacy-${idx}`, name, roleOrArea: 'Participante' }));
                const draft = meetingAttendeeDraft[sec.key];

                return (
                  <div key={sec.key} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black text-sm text-slate-900">{sec.title}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const res = buildAuditFinalReportPdf(activeDossier, acpmActions, organization.logoUrl);
                            res.doc.save(res.fileName);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          Descargar para Firma Física
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSigningMeetingTarget({
                              meetingKey: sec.key,
                              signerName: activeDossier.leadAuditorName || 'Auditor Líder',
                              signerRole: `Acta ${sec.title}`
                            })
                          }
                          className={`px-3 py-1 rounded-lg font-bold text-[11px] cursor-pointer ${
                            m.signed ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-teal-700 hover:bg-teal-800 text-white'
                          }`}
                        >
                          {m.signed ? `Acta Firmada (${m.signedAt})` : 'Firmar Acta (Tablero / Físico)'}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">Fecha de reunión</label>
                      <input
                        type="date"
                        value={m.date}
                        onChange={e => updateActiveDossier(d => ({ ...d, [sec.key]: { ...d[sec.key], date: e.target.value } }))}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>

                    {/* Listado estructurado de participantes con firma individual */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-xs">
                          Listado de Participantes ({attendeesList.length})
                        </span>
                        <select
                          value=""
                          onChange={e => {
                            const w = workers.find(wk => wk.id === e.target.value);
                            if (!w) return;
                            const fullName = `${w.firstName} ${w.lastName}`.trim();
                            if (attendeesList.some(a => a.name.toLowerCase() === fullName.toLowerCase())) return;
                            const nextAttendees = [
                              ...attendeesList,
                              { id: `att-${Date.now()}`, name: fullName, roleOrArea: `${w.position || ''} • ${w.area || ''}` }
                            ];
                            updateActiveDossier(d => ({
                              ...d,
                              [sec.key]: {
                                ...d[sec.key],
                                attendees: nextAttendees,
                                participants: nextAttendees.map(a => a.name).join(', ')
                              }
                            }));
                          }}
                          className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[11px]"
                        >
                          <option value="">+ Agregar desde Base Maestra...</option>
                          {workers
                            .filter(w => w.status === 'ACTIVO')
                            .map(w => (
                              <option key={w.id} value={w.id}>
                                {w.firstName} {w.lastName} ({w.position})
                              </option>
                            ))}
                        </select>
                      </div>

                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={draft.name}
                          onChange={e =>
                            setMeetingAttendeeDraft(prev => ({ ...prev, [sec.key]: { ...prev[sec.key], name: e.target.value } }))
                          }
                          placeholder="Nombre del participante..."
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={draft.roleOrArea}
                          onChange={e =>
                            setMeetingAttendeeDraft(prev => ({ ...prev, [sec.key]: { ...prev[sec.key], roleOrArea: e.target.value } }))
                          }
                          placeholder="Cargo / Área..."
                          className="w-36 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!draft.name.trim()) return;
                            const nextAttendees = [
                              ...attendeesList,
                              {
                                id: `att-${Date.now()}`,
                                name: draft.name.trim(),
                                roleOrArea: draft.roleOrArea.trim() || 'Participante'
                              }
                            ];
                            updateActiveDossier(d => ({
                              ...d,
                              [sec.key]: {
                                ...d[sec.key],
                                attendees: nextAttendees,
                                participants: nextAttendees.map(a => a.name).join(', ')
                              }
                            }));
                            setMeetingAttendeeDraft(prev => ({ ...prev, [sec.key]: { name: '', roleOrArea: '' } }));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-teal-700 text-white font-bold text-xs cursor-pointer"
                        >
                          + Agregar
                        </button>
                      </div>

                      {attendeesList.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">
                          Agrega los participantes uno a uno para listarlos en el acta y capturar su firma digital o física.
                        </p>
                      ) : (
                        <div className="border border-slate-200 rounded-lg bg-white divide-y divide-slate-100 max-h-48 overflow-y-auto">
                          {attendeesList.map((att, idx) => (
                            <div key={att.id} className="p-2 flex items-center justify-between gap-2 text-[11px]">
                              <div className="min-w-0">
                                <span className="font-mono text-slate-400 mr-1.5">{idx + 1}.</span>
                                <strong className="text-slate-900">{att.name}</strong>
                                <span className="text-slate-500 ml-1.5">• {att.roleOrArea}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {att.signatureDataUrl ? (
                                  <img
                                    src={att.signatureDataUrl}
                                    alt={`Firma ${att.name}`}
                                    className="h-6 w-16 object-contain border border-emerald-200 bg-emerald-50/40 rounded px-1"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSigningMeetingTarget({
                                        meetingKey: sec.key,
                                        attendeeId: att.id,
                                        signerName: att.name,
                                        signerRole: att.roleOrArea
                                      })
                                    }
                                    className="px-2 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[10px] cursor-pointer"
                                  >
                                    Firmar (Tablero)
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextAttendees = attendeesList.filter(a => a.id !== att.id);
                                    updateActiveDossier(d => ({
                                      ...d,
                                      [sec.key]: {
                                        ...d[sec.key],
                                        attendees: nextAttendees,
                                        participants: nextAttendees.map(a => a.name).join(', ')
                                      }
                                    }));
                                  }}
                                  className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                  title="Quitar participante"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <textarea
                      rows={3}
                      value={m.conclusionsAndRecommendations}
                      onChange={e =>
                        updateActiveDossier(d => ({
                          ...d,
                          [sec.key]: { ...d[sec.key], conclusionsAndRecommendations: e.target.value }
                        }))
                      }
                      placeholder="Resultados, hallazgos, conclusiones y compromisos..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {dossierSection === 'REPORT' && (
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">Resumen Ejecutivo</label>
                  <textarea
                    rows={3}
                    value={activeDossier.executiveSummary}
                    onChange={e => updateActiveDossier(d => ({ ...d, executiveSummary: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-background"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Conclusiones y Recomendaciones</label>
                  <textarea
                    rows={3}
                    value={activeDossier.conclusions}
                    onChange={e => updateActiveDossier(d => ({ ...d, conclusions: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-background"
                  />
                </div>
              </div>
              <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-200">
                <div className="text-slate-500">
                  Estado actual: <strong>{activeDossier.status.replace(/_/g, ' ')}</strong> • Versión: <strong>{activeDossier.reportVersion}</strong>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateActiveDossier(d => ({
                        ...d,
                        status: 'APROBADA_Y_CERRADA',
                        approvedBy: d.leadAuditorName,
                        approvedAt: new Date().toISOString().slice(0, 10)
                      }));
                      showNotification('Informe aprobado y expediente cerrado conservando la versión normativa.', 'success');
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    Aprobar y Cerrar Auditoría
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = buildAuditFinalReportPdf(activeDossier, acpmActions, organization.logoUrl);
                      res.doc.save(res.fileName);
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-4 h-4" /> Descargar Informe Final (PDF)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* VISTA 3: ESTADÍSTICAS, GRÁFICAS Y EXPORTACIÓN EXCEL/PDF */}
      {/* =================================================================== */}
      {subView === 'STATS' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">Estadísticas y Comparativos de Auditorías</h3>
              <p className="text-xs text-slate-500">
                Cifras reales consolidadas por empresa, norma, capítulo y hallazgos en ACPM.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportAuditStatisticsExcel(clientDossiers, activeClient.name)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-4 h-4" /> Exportar Estadísticas a Excel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Auditorías del Cliente</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{clientDossiers.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Total Conformidades</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">
                {clientDossiers.reduce((a, d) => a + computeAuditMetrics(d.items).conformingCount, 0)}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Total No Conformidades</span>
              <div className="text-2xl font-black text-rose-600 mt-1">
                {clientDossiers.reduce((a, d) => a + computeAuditMetrics(d.items).nonConformingCount, 0)}
              </div>
            </div>
            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <span className="text-slate-500 font-bold uppercase text-[10px]">Hallazgos en ACPM (Auditoría)</span>
              <div className="text-2xl font-black text-teal-700 mt-1">
                {acpmActions.filter(a => a.originEntityCode?.startsWith('AUD-')).length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VISTA 4: GESTIÓN MULTIEMPRESA PARA PROFESIONALES Y CONSULTORES */}
      {/* =================================================================== */}
      {subView === 'CLIENTS' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
            <h3 className="text-sm font-black text-slate-900">
              Gestión Multiempresa para Auditores Independientes y Consultores
            </h3>
            <p className="text-slate-500">
              Cree empresas clientes con aislamiento de expedientes, sedes y aplicabilidad normativa independiente (Res. 0312 / ISO 45001).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
              <input value={cName} onChange={e => setCName(e.target.value)} placeholder="Razón social cliente *" className="px-3 py-2 rounded-xl border border-slate-200 bg-background" />
              <input value={cNit} onChange={e => setCNit(e.target.value)} placeholder="NIT *" className="px-3 py-2 rounded-xl border border-slate-200 bg-background" />
              <input value={cActivity} onChange={e => setCActivity(e.target.value)} placeholder="Actividad económica" className="px-3 py-2 rounded-xl border border-slate-200 bg-background" />
              <input type="number" min={1} value={cEmployees} onChange={e => setCEmployees(Number(e.target.value) || 1)} placeholder="Trabajadores" className="px-3 py-2 rounded-xl border border-slate-200 bg-background" />
              <button
                type="button"
                onClick={() => {
                  if (!cName.trim() || !cNit.trim()) return;
                  const newC: AuditClientProfile = {
                    id: `cli-${Date.now()}`,
                    name: cName.trim(),
                    nit: cNit.trim(),
                    economicActivity: cActivity.trim() || 'General',
                    riskLevelArl: cRisk,
                    employeeCount: cEmployees,
                    sites: [cSite.trim() || 'Sede Principal'],
                    subscriptionPlan: 'CONSULTOR_PRO'
                  };
                  setClients(prev => [...prev, newC]);
                  setSelectedClientId(newC.id);
                  setCName('');
                  setCNit('');
                  setCActivity('');
                  showNotification(`Cliente "${newC.name}" creado y seleccionado.`, 'success');
                }}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer"
              >
                + Crear Cliente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROGRAMA ANUAL */}
      {isProgramModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateProgram} className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <span className="font-black text-sm text-slate-900">Nuevo Programa Anual de Auditorías</span>
              <button type="button" onClick={() => setIsProgramModalOpen(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Vigencia (Año)</label>
                <input type="number" value={progYear} onChange={e => setProgYear(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Auditor líder responsable *</label>
                <input value={progLead} onChange={e => setProgLead(e.target.value)} placeholder="Auditor líder responsable" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" required />
              </div>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Áreas que participan en el Programa de Auditoría</label>
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                {Array.from(new Set([...companyAreas, ...progSelectedAreas])).map(area => {
                  const active = progSelectedAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() =>
                        setProgSelectedAreas(prev =>
                          active ? prev.filter(a => a !== area) : [...prev, area]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] cursor-pointer ${
                        active ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 mt-1.5">
                <input
                  type="text"
                  value={progCustomArea}
                  onChange={e => setProgCustomArea(e.target.value)}
                  placeholder="Agregar otra área o proceso..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!progCustomArea.trim()) return;
                    setProgSelectedAreas(prev => Array.from(new Set([...prev, progCustomArea.trim()])));
                    setProgCustomArea('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold cursor-pointer"
                >
                  + Agregar Área
                </button>
              </div>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Objetivo del Programa</label>
              <textarea rows={2} value={progObjective} onChange={e => setProgObjective(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white" />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Alcance</label>
              <textarea rows={2} value={progScope} onChange={e => setProgScope(e.target.value)} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white font-bold cursor-pointer">Guardar Programa</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PROGRAMAR AUDITORÍA (CON ÁREAS Y CRONOGRAMA HORARIO PARA CREAR PLAN) */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleScheduleAudit} className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] overflow-y-auto p-5 space-y-4 text-xs shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
              <div>
                <span className="font-black text-sm text-slate-900 block">Programar Auditoría Interna y Cronograma ({activeClient.name})</span>
                <span className="text-[11px] text-slate-500">Asigna las áreas participantes y organiza el cronograma con horarios para crear el Plan de Auditoría.</span>
              </div>
              <button type="button" onClick={() => setIsScheduleModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select value={audStandard} onChange={e => setAudStandard(e.target.value as AuditChecklistStandard)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold">
                <option value="SG_SST_COLOMBIA">Auditoría SG-SST Colombia (Res. 0312 + Dec. 1072)</option>
                <option value="ISO_45001_2018">Auditoría ISO 45001:2018</option>
              </select>
              <select value={audKind} onChange={e => setAudKind(e.target.value as AuditKind)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white">
                <option value="ORDINARIA">Ordinaria</option>
                <option value="EXTRAORDINARIA">Extraordinaria</option>
                <option value="SEGUIMIENTO">Seguimiento</option>
              </select>
              <select value={audModality} onChange={e => setAudModality(e.target.value as AuditModality)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white">
                <option value="PRESENCIAL">Presencial</option>
                <option value="VIRTUAL">Virtual</option>
                <option value="HIBRIDA">Híbrida</option>
              </select>
              <input value={audSite} onChange={e => setAudSite(e.target.value)} placeholder="Sede" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
              <input type="date" value={audDate} onChange={e => setAudDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white" required />
              <div className="flex gap-2">
                <input type="time" value={audTime} onChange={e => setAudTime(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white" />
                <input type="number" min={1} value={audHours} onChange={e => setAudHours(Number(e.target.value) || 1)} className="w-20 px-2 py-2 rounded-xl border border-slate-200 bg-white" title="Duración horas" />
              </div>
              <input value={audLead} onChange={e => setAudLead(e.target.value)} placeholder="Auditor líder *" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" required />
              <input value={audQual} onChange={e => setAudQual(e.target.value)} placeholder="Calificación / Licencia" className="px-3 py-2 rounded-xl border border-slate-200 bg-white" />
            </div>

            {/* Asignación de Áreas Participantes */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800">Áreas que participan en la Auditoría ({audSelectedAreas.length})</label>
                <button
                  type="button"
                  onClick={() => generateScheduleFromAreas(audSelectedAreas, audTime, audLead)}
                  className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px] cursor-pointer"
                >
                  Generar Bloques Horarios desde Áreas
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...companyAreas, ...audSelectedAreas])).map(area => {
                  const active = audSelectedAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        const next = active ? audSelectedAreas.filter(a => a !== area) : [...audSelectedAreas, area];
                        setAudSelectedAreas(next);
                        setAudProcesses(next.join(', '));
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold border text-[11px] cursor-pointer ${
                        active ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={audCustomArea}
                  onChange={e => setAudCustomArea(e.target.value)}
                  placeholder="Agregar otra área participante..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!audCustomArea.trim()) return;
                    const next = Array.from(new Set([...audSelectedAreas, audCustomArea.trim()]));
                    setAudSelectedAreas(next);
                    setAudProcesses(next.join(', '));
                    setAudCustomArea('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  + Agregar Área
                </button>
              </div>
            </div>

            <input value={audOwners} onChange={e => setAudOwners(e.target.value)} placeholder="Responsables de los procesos (para validar independencia)" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white" />

            {/* Organizador del Cronograma con Horarios */}
            <div className="p-3 rounded-xl border border-teal-200 bg-teal-50/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900">Cronograma de Auditoría (Horarios y Áreas para el Plan)</span>
                <button
                  type="button"
                  onClick={() =>
                    setAudScheduleDraft(prev => [
                      ...prev,
                      {
                        id: `sch-${Date.now()}`,
                        timeRange: '14:00 - 15:00',
                        processOrArea: audSelectedAreas[0] || 'Área / Proceso',
                        activity: 'Revisión documental y verificación en campo',
                        auditorName: audLead || 'Auditor Líder',
                        areaResponsible: 'Responsable de área'
                      }
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-teal-700 text-white font-bold text-[11px] cursor-pointer"
                >
                  + Agregar Bloque
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {audScheduleDraft.map((row, idx) => (
                  <div key={row.id} className="grid grid-cols-12 gap-1.5 items-center bg-white p-1.5 rounded-lg border border-slate-200">
                    <input
                      value={row.timeRange}
                      onChange={e =>
                        setAudScheduleDraft(prev => prev.map((r, i) => (i === idx ? { ...r, timeRange: e.target.value } : r)))
                      }
                      placeholder="08:00 - 09:00"
                      className="col-span-2 px-2 py-1 rounded border border-slate-200 font-mono text-[11px]"
                    />
                    <input
                      value={row.processOrArea}
                      onChange={e =>
                        setAudScheduleDraft(prev => prev.map((r, i) => (i === idx ? { ...r, processOrArea: e.target.value } : r)))
                      }
                      placeholder="Área"
                      className="col-span-3 px-2 py-1 rounded border border-slate-200 text-[11px] font-semibold"
                    />
                    <input
                      value={row.activity}
                      onChange={e =>
                        setAudScheduleDraft(prev => prev.map((r, i) => (i === idx ? { ...r, activity: e.target.value } : r)))
                      }
                      placeholder="Actividad"
                      className="col-span-4 px-2 py-1 rounded border border-slate-200 text-[11px]"
                    />
                    <input
                      value={row.areaResponsible}
                      onChange={e =>
                        setAudScheduleDraft(prev => prev.map((r, i) => (i === idx ? { ...r, areaResponsible: e.target.value } : r)))
                      }
                      placeholder="Responsable"
                      className="col-span-2 px-2 py-1 rounded border border-slate-200 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => setAudScheduleDraft(prev => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 text-rose-600 hover:bg-rose-50 rounded p-1 text-center font-bold cursor-pointer"
                      title="Eliminar bloque"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold cursor-pointer">
                Crear Plan de Auditoría y Sincronizar con Mi Agenda
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: FIRMA EN TABLERO DIGITAL O SOPORTE FÍSICO PARA REUNIONES DE AUDITORÍA */}
      {signingMeetingTarget && activeDossier && (
        <UniversalSignatureModal
          isOpen={Boolean(signingMeetingTarget)}
          title={signingMeetingTarget.attendeeId ? 'Firma de Participante en Reunión' : `Firma de Acta (${signingMeetingTarget.signerRole})`}
          signerName={signingMeetingTarget.signerName}
          signerRole={signingMeetingTarget.signerRole}
          docKey={`audit_meet_${activeDossier.id}_${signingMeetingTarget.meetingKey}_${signingMeetingTarget.attendeeId || 'act'}`}
          onClose={() => setSigningMeetingTarget(null)}
          onDownloadForPhysical={() => {
            const res = buildAuditFinalReportPdf(activeDossier, acpmActions, organization.logoUrl);
            res.doc.save(res.fileName);
          }}
          onConfirmDigital={sigUrl => {
            const today = new Date().toISOString().slice(0, 10);
            updateActiveDossier(d => {
              const cur = d[signingMeetingTarget.meetingKey];
              if (signingMeetingTarget.attendeeId) {
                const list = cur.attendees || [];
                return {
                  ...d,
                  [signingMeetingTarget.meetingKey]: {
                    ...cur,
                    attendees: list.map(a =>
                      a.id === signingMeetingTarget.attendeeId ? { ...a, signatureDataUrl: sigUrl, signedAt: today } : a
                    )
                  }
                };
              }
              return {
                ...d,
                [signingMeetingTarget.meetingKey]: { ...cur, signed: true, signedAt: today }
              };
            });
            showNotification('Firma digital registrada correctamente.', 'success');
          }}
          onConfirmPhysical={(file, dataUrl) => {
            const today = new Date().toISOString().slice(0, 10);
            updateActiveDossier(d => ({
              ...d,
              [signingMeetingTarget.meetingKey]: {
                ...d[signingMeetingTarget.meetingKey],
                signed: true,
                signedAt: today,
                physicalSignedFileName: file.name,
                physicalSignedFileUrl: dataUrl
              }
            }));
            showNotification(`Soporte firmado en físico "${file.name}" adjuntado al acta.`, 'success');
          }}
        />
      )}

      {/* MODAL: VISTA PREVIA PDF */}
      {pdfPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-black">Vista Previa — {pdfPreview.fileName}</span>
              <button type="button" onClick={() => setPdfPreview(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe title="Vista previa Auditoría PDF" src={pdfPreview.uri} className="w-full flex-1 bg-slate-100" />
          </div>
        </div>
      )}
    </div>
  );
};
