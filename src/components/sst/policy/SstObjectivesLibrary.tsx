'use client';

import React, { useMemo, useState } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileText,
  History,
  Layers,
  Plus,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
  User,
  Users,
  X
} from 'lucide-react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown } from '@/components/workers/MasterWorkerDropdown';
import type {
  SstObjectiveDocumentVersion,
  SstObjectiveItem,
  SstObjectiveLifecycleStatus,
  SstObjectiveRevisionEntry,
  SstObjectivesDocumentMeta,
  SstPolicyDocument
} from '@/types/policy-objectives';

interface SstObjectivesLibraryProps {
  policy: SstPolicyDocument;
  objectives: SstObjectiveItem[];
  docMeta?: SstObjectivesDocumentMeta;
  onAddObjective: (
    data: Omit<SstObjectiveItem, 'id' | 'createdAt' | 'updatedAt' | 'followUps' | 'deviations'>
  ) => SstObjectiveItem;
  onUpdateObjective: (id: string, updates: Partial<SstObjectiveItem>) => void;
  onUpdateDocMeta: (updates: Partial<SstObjectivesDocumentMeta>) => void;
  onNavigateToModule?: (tab: string, sstSub?: string) => void;
  showNotification: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

const LIFECYCLE_LABELS: Record<SstObjectiveLifecycleStatus, string> = {
  BORRADOR: 'Borrador',
  VIGENTE: 'Vigente',
  EN_REVISION: 'En revisión',
  INACTIVO: 'Inactivo'
};

const LIFECYCLE_BADGE: Record<SstObjectiveLifecycleStatus, string> = {
  BORRADOR: 'bg-slate-100 text-slate-700 border-slate-200',
  VIGENTE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EN_REVISION: 'bg-amber-50 text-amber-700 border-amber-200',
  INACTIVO: 'bg-rose-50 text-rose-700 border-rose-200'
};

export function resolveObjectiveLifecycle(obj: SstObjectiveItem): SstObjectiveLifecycleStatus {
  if (obj.lifecycleStatus) return obj.lifecycleStatus;
  if (obj.status === 'CERRADO') return 'INACTIVO';
  if (obj.status === 'SIN_INICIAR') return 'BORRADOR';
  if (obj.status === 'EN_RIESGO') return 'EN_REVISION';
  return 'VIGENTE';
}

function nextVersionString(current?: string): string {
  const num = parseInt(current || '1', 10);
  const next = Number.isNaN(num) ? 2 : num + 1;
  return String(next).padStart(2, '0');
}

export const SstObjectivesLibrary: React.FC<SstObjectivesLibraryProps> = ({
  policy,
  objectives,
  docMeta,
  onAddObjective,
  onUpdateObjective,
  onUpdateDocMeta,
  onNavigateToModule,
  showNotification
}) => {
  const { organization, annualWorkPlanDocument, verificationGlobalState, setSelectedIndicatorObjectiveCode } = useApp();

  const currentYear = String(new Date().getFullYear());
  const effectiveMeta: SstObjectivesDocumentMeta = {
    vigencia: docMeta?.vigencia || currentYear,
    status: docMeta?.status || 'VIGENTE',
    version: docMeta?.version || '01',
    approvedAt: docMeta?.approvedAt || policy.signedAt?.split(' ')[0] || policy.issuedDate,
    approvedBy: docMeta?.approvedBy || policy.legalRepName || 'Alta Dirección',
    lastReviewDate: docMeta?.lastReviewDate || policy.lastRevisionDate || new Date().toISOString().split('T')[0],
    documentVersions: docMeta?.documentVersions || []
  };

  // List & filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [lifecycleFilter, setLifecycleFilter] = useState<'ACTIVES' | SstObjectiveLifecycleStatus | 'ALL'>('ACTIVES');

  // Workspace view states ('LIBRARY' | 'DETAIL' | 'FORM')
  const [viewMode, setViewMode] = useState<'LIBRARY' | 'DETAIL' | 'FORM'>('LIBRARY');
  const [selectedObjective, setSelectedObjective] = useState<SstObjectiveItem | null>(null);
  const [isEditingExisting, setIsEditingExisting] = useState(false);

  // Modals: Official PDF & Document Version History
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<SstObjectiveDocumentVersion | null>(null);
  const [isDocHistoryOpen, setIsDocHistoryOpen] = useState(false);

  // Form states
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formJustification, setFormJustification] = useState('');
  const [formPolicyCommitmentId, setFormPolicyCommitmentId] = useState('');
  const [formLifecycleStatus, setFormLifecycleStatus] = useState<SstObjectiveLifecycleStatus>('VIGENTE');

  const [formExpectedOutcome, setFormExpectedOutcome] = useState('');
  const [formTargetDescription, setFormTargetDescription] = useState('');
  const [formPeriod, setFormPeriod] = useState(effectiveMeta.vigencia);
  const [formDeadline, setFormDeadline] = useState(`${effectiveMeta.vigencia}-12-31`);
  const [formResponsible, setFormResponsible] = useState(policy.leaderSstName || 'Responsable SG-SST');
  const [formResourcesHuman, setFormResourcesHuman] = useState('');
  const [formResourcesTechnical, setFormResourcesTechnical] = useState('');
  const [formResourcesFinancial, setFormResourcesFinancial] = useState('');
  const [formStrategies, setFormStrategies] = useState('');
  const [formRelatedAreas, setFormRelatedAreas] = useState('');

  const [formLinkedPatIds, setFormLinkedPatIds] = useState<string[]>([]);
  const [formLinkedIndicatorIds, setFormLinkedIndicatorIds] = useState<string[]>([]);
  const [patSearch, setPatSearch] = useState('');
  const [indSearch, setIndSearch] = useState('');
  const [formChangeJustification, setFormChangeJustification] = useState('');

  const patActivities = annualWorkPlanDocument?.activities || [];
  const allIndicators = verificationGlobalState?.indicators || [];

  const activeObjectivesCount = useMemo(
    () => objectives.filter(o => resolveObjectiveLifecycle(o) === 'VIGENTE').length,
    [objectives]
  );

  const filteredObjectives = useMemo(() => {
    return objectives.filter(obj => {
      const life = resolveObjectiveLifecycle(obj);
      if (lifecycleFilter === 'ACTIVES') {
        if (life === 'INACTIVO') return false;
      } else if (lifecycleFilter !== 'ALL' && life !== lifecycleFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        obj.code.toLowerCase().includes(q) ||
        obj.name.toLowerCase().includes(q) ||
        obj.description.toLowerCase().includes(q) ||
        obj.responsible.toLowerCase().includes(q)
      );
    });
  }, [objectives, lifecycleFilter, searchQuery]);

  const computeNextCode = () => {
    const nums = objectives
      .map(o => {
        const m = o.code.match(/(\d+)$/);
        return m ? parseInt(m[1], 10) : 0;
      })
      .filter(n => !Number.isNaN(n));
    const nextNum = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
    return `OBJ-${String(nextNum).padStart(2, '0')}`;
  };

  const openCreateForm = () => {
    setIsEditingExisting(false);
    setSelectedObjective(null);
    setFormCode(computeNextCode());
    setFormName('');
    setFormDescription('');
    setFormJustification('');
    setFormPolicyCommitmentId(policy.commitments[0]?.id || '');
    setFormLifecycleStatus('VIGENTE');
    setFormExpectedOutcome('');
    setFormTargetDescription('');
    setFormPeriod(effectiveMeta.vigencia);
    setFormDeadline(`${effectiveMeta.vigencia}-12-31`);
    setFormResponsible(policy.leaderSstName || 'Responsable SG-SST');
    setFormResourcesHuman('Líder SG-SST, COPASST y responsables de proceso');
    setFormResourcesTechnical('Plataforma AGAE 360+, equipos de medición e inspección');
    setFormResourcesFinancial('Presupuesto anual asignado al SG-SST');
    setFormStrategies('');
    setFormRelatedAreas('Toda la organización');
    setFormLinkedPatIds([]);
    setFormLinkedIndicatorIds([]);
    setPatSearch('');
    setIndSearch('');
    setFormChangeJustification('');
    setViewMode('FORM');
  };

  const openEditForm = (obj: SstObjectiveItem) => {
    setIsEditingExisting(true);
    setSelectedObjective(obj);
    setFormCode(obj.code);
    setFormName(obj.name);
    setFormDescription(obj.description);
    setFormJustification(obj.justification || '');
    setFormPolicyCommitmentId(obj.policyCommitmentId || policy.commitments[0]?.id || '');
    setFormLifecycleStatus(resolveObjectiveLifecycle(obj));
    setFormExpectedOutcome(obj.expectedOutcome || '');
    setFormTargetDescription(obj.targetDescription || '');
    setFormPeriod(obj.period || effectiveMeta.vigencia);
    setFormDeadline(obj.targetDeadline || `${effectiveMeta.vigencia}-12-31`);
    setFormResponsible(obj.responsible || policy.leaderSstName || 'Responsable SG-SST');
    setFormResourcesHuman(obj.resourcesHuman || '');
    setFormResourcesTechnical(obj.resourcesTechnical || '');
    setFormResourcesFinancial(obj.resourcesFinancial || '');
    setFormStrategies(obj.strategies || '');
    setFormRelatedAreas((obj.relatedAreas || []).join(', '));
    setFormLinkedPatIds(obj.linkedPatActivityIds || []);
    setFormLinkedIndicatorIds(
      obj.linkedIndicatorIds && obj.linkedIndicatorIds.length > 0
        ? obj.linkedIndicatorIds
        : (obj.indicators || []).map(i => i.id)
    );
    setPatSearch('');
    setIndSearch('');
    setFormChangeJustification('');
    setViewMode('FORM');
  };

  const openDetailView = (obj: SstObjectiveItem) => {
    setSelectedObjective(obj);
    setViewMode('DETAIL');
  };

  const archiveCurrentDocumentVersion = (justification: string) => {
    const vigenteObjs = objectives.filter(o => resolveObjectiveLifecycle(o) === 'VIGENTE');
    const snapshot: SstObjectiveDocumentVersion = {
      id: `docver-${Date.now()}`,
      version: effectiveMeta.version,
      vigencia: effectiveMeta.vigencia,
      status: effectiveMeta.status,
      approvedAt: effectiveMeta.approvedAt,
      lastReviewDate: effectiveMeta.lastReviewDate,
      approvedBy: effectiveMeta.approvedBy,
      justification,
      objectivesCount: vigenteObjs.length,
      snapshotObjectives: vigenteObjs.map(o => ({
        code: o.code,
        name: o.name,
        description: o.description,
        targetDescription: o.targetDescription,
        responsible: o.responsible,
        period: o.period,
        resourcesSummary: [o.resourcesHuman, o.resourcesTechnical, o.resourcesFinancial].filter(Boolean).join(' | '),
        strategies: o.strategies,
        lifecycleStatus: resolveObjectiveLifecycle(o)
      }))
    };

    const nextVer = nextVersionString(effectiveMeta.version);
    const today = new Date().toISOString().split('T')[0];
    onUpdateDocMeta({
      version: nextVer,
      lastReviewDate: today,
      documentVersions: [snapshot, ...(effectiveMeta.documentVersions || [])]
    });
    return nextVer;
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formDescription.trim()) {
      showNotification('Ingresa al menos el nombre y la descripción del objetivo.', 'warning');
      return;
    }
    if (isEditingExisting && selectedObjective && !formChangeJustification.trim()) {
      showNotification('Registra la justificación de la modificación para conservar la trazabilidad.', 'warning');
      return;
    }

    const commitment = policy.commitments.find(c => c.id === formPolicyCommitmentId);
    const selectedIndicators = allIndicators.filter(ind => formLinkedIndicatorIds.includes(ind.id));
    const indicatorRefs = selectedIndicators.map(ind => ({
      id: ind.id,
      name: `${ind.code} - ${ind.name}`,
      type: ind.category,
      formula: ind.mathematicalFormula,
      target: `${ind.targetGoal} ${ind.unitOfMeasurement}`,
      currentResult: ind.latestCalculatedValue !== undefined ? String(ind.latestCalculatedValue) : undefined
    }));

    const areasArray = formRelatedAreas
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const legacyStatus =
      formLifecycleStatus === 'INACTIVO'
        ? 'CERRADO'
        : formLifecycleStatus === 'BORRADOR'
        ? 'SIN_INICIAR'
        : formLifecycleStatus === 'EN_REVISION'
        ? 'EN_RIESGO'
        : 'ACTIVO';

    const today = new Date().toISOString().split('T')[0];

    if (isEditingExisting && selectedObjective) {
      const nextVer = archiveCurrentDocumentVersion(formChangeJustification.trim());
      const revEntry: SstObjectiveRevisionEntry = {
        id: `rev-${Date.now()}`,
        version: nextVer,
        date: today,
        responsible: formResponsible || policy.leaderSstName || 'Responsable SG-SST',
        justification: formChangeJustification.trim(),
        changeSummary: `Actualización de ficha (${LIFECYCLE_LABELS[formLifecycleStatus]})`
      };

      const updatedPayload: Partial<SstObjectiveItem> = {
        name: formName.trim(),
        description: formDescription.trim(),
        justification: formJustification.trim(),
        policyCommitmentId: formPolicyCommitmentId,
        policyCommitmentTitle: commitment?.title || 'Compromiso de la Política de SST',
        lifecycleStatus: formLifecycleStatus,
        status: legacyStatus,
        expectedOutcome: formExpectedOutcome.trim(),
        targetDescription: formTargetDescription.trim() || undefined,
        period: formPeriod.trim() || effectiveMeta.vigencia,
        targetDeadline: formDeadline,
        responsible: formResponsible.trim() || 'Responsable SG-SST',
        resourcesHuman: formResourcesHuman.trim(),
        resourcesTechnical: formResourcesTechnical.trim(),
        resourcesFinancial: formResourcesFinancial.trim(),
        strategies: formStrategies.trim(),
        relatedAreas: areasArray,
        linkedPatActivityIds: formLinkedPatIds,
        linkedIndicatorIds: formLinkedIndicatorIds,
        indicators: indicatorRefs,
        lastRevisedBy: policy.leaderSstName || formResponsible,
        lastRevisedAt: today,
        revisionHistory: [revEntry, ...(selectedObjective.revisionHistory || [])]
      };

      onUpdateObjective(selectedObjective.id, updatedPayload);
      setSelectedObjective({ ...selectedObjective, ...updatedPayload });
      setViewMode('DETAIL');
    } else {
      const created = onAddObjective({
        code: formCode.trim() || computeNextCode(),
        name: formName.trim(),
        description: formDescription.trim(),
        justification: formJustification.trim(),
        policyCommitmentId: formPolicyCommitmentId,
        policyCommitmentTitle: commitment?.title || 'Compromiso de la Política de SST',
        responsible: formResponsible.trim() || 'Responsable SG-SST',
        period: formPeriod.trim() || effectiveMeta.vigencia,
        expectedOutcome: formExpectedOutcome.trim(),
        baseline: 'Definida en Evaluación Inicial',
        targetValue: 100,
        targetUnit: '%',
        targetDescription: formTargetDescription.trim() || undefined,
        targetDeadline: formDeadline,
        targetCriteria: 'SUPERAR_VALOR',
        frequency: 'TRIMESTRAL',
        status: legacyStatus,
        lifecycleStatus: formLifecycleStatus,
        resourcesHuman: formResourcesHuman.trim(),
        resourcesTechnical: formResourcesTechnical.trim(),
        resourcesFinancial: formResourcesFinancial.trim(),
        strategies: formStrategies.trim(),
        relatedAreas: areasArray,
        linkedPatActivityIds: formLinkedPatIds,
        linkedIndicatorIds: formLinkedIndicatorIds,
        indicators: indicatorRefs,
        relatedPrograms: [],
        observations: '',
        revisionHistory: [
          {
            id: `rev-${Date.now()}`,
            version: effectiveMeta.version,
            date: today,
            responsible: formResponsible.trim() || policy.leaderSstName || 'Responsable SG-SST',
            justification: 'Formulación inicial del objetivo estratégico del SG-SST',
            changeSummary: 'Creación de ficha de objetivo'
          }
        ]
      });
      setSelectedObjective(created);
      setViewMode('DETAIL');
    }
  };

  const generateOfficialPdf = (versionSnap?: SstObjectiveDocumentVersion | null) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const companyName = organization.name || policy.companyName || 'Empresa SG-SST';
    const nit = organization.nit || policy.nit || 'N/A';
    const vigencia = versionSnap?.vigencia || effectiveMeta.vigencia;
    const version = versionSnap?.version || effectiveMeta.version;
    const approvedDate = versionSnap?.approvedAt || effectiveMeta.approvedAt || 'Pendiente';
    const rowsSource = versionSnap
      ? versionSnap.snapshotObjectives
      : objectives
          .filter(o => resolveObjectiveLifecycle(o) === 'VIGENTE')
          .map(o => ({
            code: o.code,
            name: o.name,
            description: o.description,
            targetDescription: o.targetDescription,
            responsible: o.responsible,
            period: o.period,
            resourcesSummary: [o.resourcesHuman, o.resourcesTechnical, o.resourcesFinancial].filter(Boolean).join(' | '),
            strategies: o.strategies,
            lifecycleStatus: resolveObjectiveLifecycle(o)
          }));

    if (rowsSource.length === 0) {
      showNotification('No hay objetivos vigentes para generar el documento oficial.', 'warning');
      return;
    }

    // Policy reference block
    doc.setTextColor(30, 41, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Referencia a la Política de SST (Estándar 2.1.1):', 14, 41);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const policyIntro = doc.splitTextToSize(
      `Política de SST v${policy.version} (${policy.signedByLegalRep ? `Aprobada el ${policy.signedAt?.split(' ')[0] || policy.issuedDate}` : 'En revisión'}). ${policy.scope || ''}`,
      268
    );
    doc.text(policyIntro, 14, 46);

    autoTable(doc, {
      startY: 55,
      margin: { left: 12, right: 12, top: 38, bottom: 16 },
      head: [[
        'Código',
        'Objetivo y Descripción',
        'Meta (cuando aplique)',
        'Responsable',
        'Recursos',
        'Estrategias',
        'Periodo'
      ]],
      body: rowsSource.map(r => [
        r.code,
        `${r.name}\n${r.description}`,
        r.targetDescription || 'Según seguimiento en Indicadores',
        r.responsible,
        r.resourcesSummary || 'Asignados en presupuesto SG-SST',
        r.strategies || 'Articulado al Plan Anual de Trabajo',
        r.period
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.5, overflow: 'linebreak', textColor: [30, 41, 59] },
      headStyles: { fillColor: [15, 118, 110], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 18, fontStyle: 'bold' },
        1: { cellWidth: 68 },
        2: { cellWidth: 38 },
        3: { cellWidth: 34 },
        4: { cellWidth: 46 },
        5: { cellWidth: 45 },
        6: { cellWidth: 20 }
      }
    });

    const finalY = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 140) + 12;
    const signY = finalY > 175 ? 175 : finalY;

    doc.setDrawColor(148, 163, 184);
    doc.line(25, signY + 12, 115, signY + 12);
    doc.line(170, signY + 12, 260, signY + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(policy.legalRepName || 'Representante Legal / Alta Dirección', 25, signY + 17);
    doc.text(policy.leaderSstName || 'Responsable del SG-SST', 170, signY + 17);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text('Aprobación Alta Dirección', 25, signY + 21);
    doc.text(`Licencia SST: ${policy.leaderSstLicense || 'Vigente'}`, 170, signY + 21);

    const { applyInstitutionalPdfChrome } = require('@/lib/pdf-institutional-header');
    applyInstitutionalPdfChrome(doc, {
      title: 'OBJETIVOS DEL SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)',
      code: 'FT-SGSST-OBJ-001',
      version: `V${String(version).replace(/^V/i, '').padStart(3, '0')}`,
      date: approvedDate !== 'Pendiente' ? approvedDate : new Date().toISOString().slice(0, 10),
      status: approvedDate !== 'Pendiente' ? 'APROBADO' : 'EN REVISIÓN',
      responsible: policy.leaderSstName || 'Responsable del SG-SST',
      companyName,
      companyNit: nit,
      companyLogo: organization.logoUrl
    });

    doc.save(`Objetivos_SGSST_${vigencia}_v${version}.pdf`);
    showNotification(`Documento oficial Objetivos_SGSST_${vigencia}_v${version}.pdf descargado`, 'success');
  };

  // =========================================================================
  // VISTA DETALLE / EXPEDIENTE AMPLIO DE OBJETIVO
  // =========================================================================
  if (viewMode === 'DETAIL' && selectedObjective) {
    const life = resolveObjectiveLifecycle(selectedObjective);
    const linkedPat = patActivities.filter(a => (selectedObjective.linkedPatActivityIds || []).includes(a.id));
    const linkedInds = allIndicators.filter(i =>
      (selectedObjective.linkedIndicatorIds || []).includes(i.id) ||
      (selectedObjective.indicators || []).some(ref => ref.id === i.id)
    );

    return (
      <div className="space-y-4">
        {/* Top Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewMode('LIBRARY')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver a la Matriz de Objetivos</span>
            </button>
            <span className="px-2.5 py-1 rounded-md text-xs font-black bg-teal-50 text-teal-800 border border-teal-200">
              {selectedObjective.code}
            </span>
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${LIFECYCLE_BADGE[life]}`}>
              {LIFECYCLE_LABELS[life]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {life !== 'INACTIVO' && (
              <button
                type="button"
                onClick={() => {
                  const reason = window.prompt('Justificación para marcar este objetivo como INACTIVO (se conservará en el historial):');
                  if (reason && reason.trim()) {
                    const nextVer = archiveCurrentDocumentVersion(`Inactivación de ${selectedObjective.code}: ${reason.trim()}`);
                    const today = new Date().toISOString().split('T')[0];
                    const updated: Partial<SstObjectiveItem> = {
                      lifecycleStatus: 'INACTIVO',
                      status: 'CERRADO',
                      lastRevisedAt: today,
                      revisionHistory: [
                        {
                          id: `rev-${Date.now()}`,
                          version: nextVer,
                          date: today,
                          responsible: policy.leaderSstName || 'Responsable SG-SST',
                          justification: reason.trim(),
                          changeSummary: 'Objetivo marcado como Inactivo'
                        },
                        ...(selectedObjective.revisionHistory || [])
                      ]
                    };
                    onUpdateObjective(selectedObjective.id, updated);
                    setSelectedObjective({ ...selectedObjective, ...updated });
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
              >
                Inactivar objetivo
              </button>
            )}
            <button
              type="button"
              onClick={() => openEditForm(selectedObjective)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Editar / Revisar Ficha</span>
            </button>
          </div>
        </div>

        {/* Wide Dossier Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            {/* Identificación y Política */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Ficha Estratégica • Identificación
                  </span>
                  <h2 className="text-lg font-black text-slate-900 mt-0.5">{selectedObjective.name}</h2>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{selectedObjective.description}</p>
              {selectedObjective.justification && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong className="text-slate-900 block mb-0.5">Justificación estratégica:</strong>
                  {selectedObjective.justification}
                </div>
              )}
              <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200 text-xs text-teal-900 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block">Alineación con la Política de SST (2.1.1):</strong>
                  <span>{selectedObjective.policyCommitmentTitle || 'Compromiso general de la Política de SST'}</span>
                </div>
              </div>
            </div>

            {/* Planificación */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Target className="w-4 h-4 text-teal-700" />
                <span>Planificación Estratégica</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Resultado esperado</span>
                  <p className="text-slate-800 mt-1">
                    {selectedObjective.expectedOutcome || selectedObjective.description}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Meta esperada (cuando aplique)</span>
                  <p className="text-slate-800 mt-1">
                    {selectedObjective.targetDescription || 'Definida en la ficha del indicador asociado'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Estrategias</span>
                  <p className="text-slate-800 mt-1">
                    {selectedObjective.strategies || 'Ejecución mediante actividades del Plan Anual de Trabajo.'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Áreas o procesos relacionados</span>
                  <p className="text-slate-800 mt-1">
                    {(selectedObjective.relatedAreas && selectedObjective.relatedAreas.length > 0)
                      ? selectedObjective.relatedAreas.join(', ')
                      : 'Toda la organización'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Recursos Humanos</span>
                  <p className="text-slate-700 mt-1">{selectedObjective.resourcesHuman || 'Líder SG-SST y líderes de proceso'}</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Recursos Técnicos</span>
                  <p className="text-slate-700 mt-1">{selectedObjective.resourcesTechnical || 'Herramientas AGAE 360+ y registros'}</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Recursos Financieros</span>
                  <p className="text-slate-700 mt-1">{selectedObjective.resourcesFinancial || 'Presupuesto anual SG-SST'}</p>
                </div>
              </div>
            </div>

            {/* Integraciones sin duplicidad */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Plan Anual */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <ClipboardList className="w-4 h-4 text-teal-700" />
                    <span>Plan Anual de Trabajo ({linkedPat.length})</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => onNavigateToModule?.('sst', 'ANNUAL_PLAN')}
                    className="text-[11px] font-bold text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ir al Plan Anual</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                {linkedPat.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin actividades vinculadas aún. Edita la ficha para asociar actividades existentes del Plan Anual.</p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {linkedPat.map(act => (
                      <div key={act.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-teal-800">{act.code}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 font-semibold text-slate-700">
                            {act.isActive ? act.periodicity : 'Inactiva'}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800 mt-1">{act.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Resp: {act.primaryResponsible}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Indicadores */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-teal-700" />
                    <span>Indicadores Asociados ({linkedInds.length})</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIndicatorObjectiveCode(selectedObjective.code);
                      onNavigateToModule?.('sst', 'INDICATORS');
                    }}
                    className="text-[11px] font-bold text-teal-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Consultar en Indicadores</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                {linkedInds.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin indicadores asociados aún. Edita la ficha para vincular indicadores existentes.</p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {linkedInds.map(ind => (
                      <div key={ind.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-teal-800">{ind.code} • {ind.category}</span>
                          <span className="font-mono text-[11px] font-bold text-slate-800">
                            Resultado: {ind.latestCalculatedValue ?? 'N/D'} ({ind.unitOfMeasurement})
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800 mt-1">{ind.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Meta en Indicadores: {ind.targetGoal} • {ind.periodicity}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Summary & Revision History */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
              <h4 className="font-black text-slate-900 text-sm">Datos de Vigencia y Responsable</h4>
              <div className="space-y-2">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Responsable:</span>
                  <span className="font-bold text-slate-800 text-right">{selectedObjective.responsible}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Vigencia / Periodo:</span>
                  <span className="font-bold text-slate-800">{selectedObjective.period}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Plazo de cumplimiento:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedObjective.targetDeadline}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Última actualización:</span>
                  <span className="font-mono text-slate-700">{selectedObjective.updatedAt}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
              <h4 className="font-black text-slate-900 text-sm flex items-center gap-1.5">
                <History className="w-4 h-4 text-teal-700" />
                <span>Historial de Revisiones ({(selectedObjective.revisionHistory || []).length})</span>
              </h4>
              {(!selectedObjective.revisionHistory || selectedObjective.revisionHistory.length === 0) ? (
                <p className="text-slate-500">Sin modificaciones posteriores registradas.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {selectedObjective.revisionHistory.map(rev => (
                    <div key={rev.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-teal-800">v{rev.version}</span>
                        <span className="font-mono text-[10px] text-slate-500">{rev.date}</span>
                      </div>
                      <p className="font-semibold text-slate-800">{rev.justification}</p>
                      <p className="text-[11px] text-slate-500">{rev.responsible}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // FORMULARIO AMPLIO PARA CREAR / EDITAR OBJETIVO
  // =========================================================================
  if (viewMode === 'FORM') {
    const filteredPat = patActivities.filter(a => {
      if (!patSearch.trim()) return true;
      const q = patSearch.toLowerCase();
      return a.code.toLowerCase().includes(q) || a.title.toLowerCase().includes(q);
    });
    const filteredInds = allIndicators.filter(i => {
      if (!indSearch.trim()) return true;
      const q = indSearch.toLowerCase();
      return i.code.toLowerCase().includes(q) || i.name.toLowerCase().includes(q);
    });

    return (
      <form onSubmit={handleSaveForm} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewMode(selectedObjective ? 'DETAIL' : 'LIBRARY')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Cancelar</span>
            </button>
            <div>
              <h2 className="text-base font-black text-slate-900">
                {isEditingExisting ? `Editar Objetivo ${formCode}` : `Nuevo Objetivo del SG-SST (${formCode})`}
              </h2>
              <p className="text-xs text-slate-500">Ficha de planificación estratégica • Sin duplicar indicadores ni actividades</p>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isEditingExisting ? 'Guardar Cambios y Versionar' : 'Crear Objetivo'}</span>
          </button>
        </div>

        {/* Sección 1: Identificación */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2">1. Identificación</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Código automático</label>
              <input
                type="text"
                value={formCode}
                readOnly
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold text-teal-800"
              />
            </div>
            <div className="md:col-span-2">
              <label className="font-bold text-slate-700 block mb-1">Nombre del objetivo *</label>
              <input
                type="text"
                required
                value={formName}
                onChange={e => setFormName(e.target.value)}
                placeholder="Ej. Reducir la accidentalidad y prevenir enfermedades laborales"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Estado</label>
              <select
                value={formLifecycleStatus}
                onChange={e => setFormLifecycleStatus(e.target.value as SstObjectiveLifecycleStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 bg-white"
              >
                <option value="BORRADOR">Borrador</option>
                <option value="VIGENTE">Vigente</option>
                <option value="EN_REVISION">En revisión</option>
                <option value="INACTIVO">Inactivo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Descripción *</label>
              <textarea
                rows={3}
                required
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="Describe el alcance estratégico del objetivo..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Justificación</label>
              <textarea
                rows={3}
                value={formJustification}
                onChange={e => setFormJustification(e.target.value)}
                placeholder="Por qué es necesario este objetivo según peligros, riesgos o requisitos..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="font-bold text-slate-700 block mb-1">Relación con la Política de SST (Estándar 2.1.1)</label>
            <select
              value={formPolicyCommitmentId}
              onChange={e => setFormPolicyCommitmentId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-800 bg-white"
            >
              {policy.commitments.map(c => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sección 2: Planificación */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2">2. Planificación</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Resultado que se pretende alcanzar</label>
              <textarea
                rows={2}
                value={formExpectedOutcome}
                onChange={e => setFormExpectedOutcome(e.target.value)}
                placeholder="Resultado estratégico esperado al finalizar la vigencia..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Meta esperada (cuando aplique)</label>
              <textarea
                rows={2}
                value={formTargetDescription}
                onChange={e => setFormTargetDescription(e.target.value)}
                placeholder="Opcional: meta referencial (la medición formal se realiza en Indicadores)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Vigencia / Periodo</label>
              <input
                type="text"
                value={formPeriod}
                onChange={e => setFormPeriod(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Fecha límite de cumplimiento</label>
              <input
                type="date"
                value={formDeadline}
                onChange={e => setFormDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Responsable</label>
              <MasterWorkerDropdown
                value={formResponsible}
                onChange={(val) => setFormResponsible(val)}
                placeholder="Seleccionar responsable..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Recursos humanos</label>
              <input
                type="text"
                value={formResourcesHuman}
                onChange={e => setFormResourcesHuman(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Recursos técnicos</label>
              <input
                type="text"
                value={formResourcesTechnical}
                onChange={e => setFormResourcesTechnical(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Recursos financieros</label>
              <input
                type="text"
                value={formResourcesFinancial}
                onChange={e => setFormResourcesFinancial(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Estrategias para alcanzar el objetivo</label>
              <textarea
                rows={2}
                value={formStrategies}
                onChange={e => setFormStrategies(e.target.value)}
                placeholder="Líneas de acción y estrategias principales..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Áreas o procesos relacionados (separados por coma)</label>
              <textarea
                rows={2}
                value={formRelatedAreas}
                onChange={e => setFormRelatedAreas(e.target.value)}
                placeholder="Operaciones, Mantenimiento, Talento Humano..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Sección 3: Integración */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-2">
            3. Integración con Plan Anual de Trabajo e Indicadores (sin duplicar registros)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Actividades PAT */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800">Actividades del Plan Anual ({formLinkedPatIds.length} vinculadas)</label>
              </div>
              <input
                type="text"
                value={patSearch}
                onChange={e => setPatSearch(e.target.value)}
                placeholder="Buscar actividad del Plan Anual..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
              />
              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {filteredPat.length === 0 ? (
                  <p className="p-3 text-slate-400 text-center">No hay actividades disponibles en el Plan Anual.</p>
                ) : (
                  filteredPat.map(act => {
                    const checked = formLinkedPatIds.includes(act.id);
                    return (
                      <label key={act.id} className="flex items-start gap-2 p-2.5 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setFormLinkedPatIds(prev =>
                              checked ? prev.filter(id => id !== act.id) : [...prev, act.id]
                            )
                          }
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-teal-800">{act.code}</span>{' '}
                          <span className="font-semibold text-slate-800">{act.title}</span>
                          <p className="text-[10px] text-slate-500">{act.primaryResponsible} • {act.isActive ? act.periodicity : 'Inactiva'}</p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Indicadores */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800">Indicadores del SG-SST ({formLinkedIndicatorIds.length} asociados)</label>
              </div>
              <input
                type="text"
                value={indSearch}
                onChange={e => setIndSearch(e.target.value)}
                placeholder="Buscar indicador existente..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200"
              />
              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {filteredInds.length === 0 ? (
                  <p className="p-3 text-slate-400 text-center">No hay indicadores registrados en el módulo de Indicadores.</p>
                ) : (
                  filteredInds.map(ind => {
                    const checked = formLinkedIndicatorIds.includes(ind.id);
                    return (
                      <label key={ind.id} className="flex items-start gap-2 p-2.5 hover:bg-slate-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setFormLinkedIndicatorIds(prev =>
                              checked ? prev.filter(id => id !== ind.id) : [...prev, ind.id]
                            )
                          }
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-teal-800">{ind.code}</span>{' '}
                          <span className="font-semibold text-slate-800">{ind.name}</span>
                          <p className="text-[10px] text-slate-500">
                            {ind.category} • Meta: {ind.targetGoal} ({ind.unitOfMeasurement})
                          </p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Justificación de cambio al editar */}
        {isEditingExisting && (
          <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 text-xs space-y-2">
            <label className="font-black text-amber-950 block">
              Justificación de la modificación / revisión * (Genera nueva versión del documento)
            </label>
            <input
              type="text"
              required
              value={formChangeJustification}
              onChange={e => setFormChangeJustification(e.target.value)}
              placeholder="Ej. Actualización de estrategias y vinculación de indicadores Q2 según revisión gerencial..."
              className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-slate-900"
            />
          </div>
        )}
      </form>
    );
  }

  // =========================================================================
  // BIBLIOTECA PRINCIPAL: MATRIZ DE OBJETIVOS DEL SG-SST (FICHAS)
  // =========================================================================
  return (
    <div className="space-y-4">
      {/* Encabezado Documental de la Matriz */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black text-slate-900">Matriz de Objetivos del SG-SST</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                Versión {effectiveMeta.version}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {effectiveMeta.status === 'VIGENTE' ? 'Documento Vigente' : effectiveMeta.status === 'EN_REVISION' ? 'En Revisión' : 'Borrador'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Fichas de planificación estratégica alineadas a la Política de SST. Las actividades se ejecutan en el Plan Anual y la medición se realiza en Indicadores.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDocHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <History className="w-4 h-4" />
              <span>Versiones ({effectiveMeta.documentVersions?.length || 0})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewVersion(null);
                setIsPdfPreviewOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Generar documento PDF</span>
            </button>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Crear objetivo</span>
            </button>
          </div>
        </div>

        {/* Metadatos del Documento */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Vigencia de los objetivos</span>
            <div className="flex items-center gap-2 mt-1">
              <Calendar className="w-3.5 h-3.5 text-teal-700" />
              <input
                type="text"
                value={effectiveMeta.vigencia}
                onChange={e => onUpdateDocMeta({ vigencia: e.target.value })}
                className="w-20 font-black text-slate-900 bg-transparent border-b border-dashed border-slate-300 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Estado del documento</span>
            <select
              value={effectiveMeta.status}
              onChange={e =>
                onUpdateDocMeta({
                  status: e.target.value as SstObjectivesDocumentMeta['status'],
                  approvedAt: e.target.value === 'VIGENTE' ? new Date().toISOString().split('T')[0] : effectiveMeta.approvedAt
                })
              }
              className="mt-1 font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="BORRADOR">Borrador</option>
              <option value="EN_REVISION">En revisión</option>
              <option value="VIGENTE">Vigente (Aprobado)</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Aprobación y última revisión</span>
            <span className="font-mono font-bold text-slate-900 block mt-1">
              {effectiveMeta.approvedAt || 'Pendiente'} • Rev: {effectiveMeta.lastReviewDate || 'N/A'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/80">
            <span className="text-[10px] font-bold uppercase text-teal-800 block">Objetivos vigentes</span>
            <span className="text-base font-black text-teal-900 block mt-0.5">
              {activeObjectivesCount} {activeObjectivesCount === 1 ? 'objetivo vigente' : 'objetivos vigentes'}
            </span>
          </div>
        </div>
      </div>

      {/* Buscador y filtro de estado */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Buscar ficha por código, nombre, descripción o responsable..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
          />
        </div>
        <select
          value={lifecycleFilter}
          onChange={e => setLifecycleFilter(e.target.value as typeof lifecycleFilter)}
          className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold cursor-pointer"
        >
          <option value="ACTIVES">Vigentes, Borradores y En revisión</option>
          <option value="VIGENTE">Solo Vigentes</option>
          <option value="BORRADOR">Borradores</option>
          <option value="EN_REVISION">En revisión</option>
          <option value="INACTIVO">Inactivos (Historial)</option>
          <option value="ALL">Todos</option>
        </select>
      </div>

      {/* Biblioteca de Fichas Documentales */}
      {filteredObjectives.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">No hay fichas de objetivos para mostrar</p>
          <p className="text-xs text-slate-500">Crea un nuevo objetivo estratégico o ajusta los filtros de búsqueda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredObjectives.map(obj => {
            const life = resolveObjectiveLifecycle(obj);
            const patCount = (obj.linkedPatActivityIds || []).length;
            const indCount = Math.max((obj.linkedIndicatorIds || []).length, (obj.indicators || []).length);

            return (
              <div
                key={obj.id}
                onClick={() => openDetailView(obj)}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-teal-400 hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-md text-xs font-black bg-teal-50 text-teal-800 border border-teal-200">
                      {obj.code}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${LIFECYCLE_BADGE[life]}`}>
                      {LIFECYCLE_LABELS[life]}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-slate-900 group-hover:text-teal-800 transition-colors line-clamp-2">
                      {obj.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">
                      {obj.description}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      {obj.responsible.toLowerCase().includes('comité') || obj.responsible.toLowerCase().includes('copasst') ? (
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate font-medium">{obj.responsible}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 shrink-0">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {obj.period}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{patCount} act. Plan Anual • {indCount} indicadores</span>
                    <span className="font-bold text-teal-700 group-hover:underline">Abrir ficha →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Vista previa y descarga del Documento Oficial PDF */}
      {isPdfPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Vista Previa • Objetivos del SG-SST (v{previewVersion?.version || effectiveMeta.version})
                </h3>
                <p className="text-xs text-slate-500">
                  {organization.name || policy.companyName} • NIT: {organization.nit || policy.nit} • Vigencia: {previewVersion?.vigencia || effectiveMeta.vigencia}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => generateOfficialPdf(previewVersion)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar PDF Oficial</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPdfPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200">
                <strong className="text-teal-900 block">Referencia a la Política de SST (v{policy.version}):</strong>
                <p className="text-teal-800 mt-1">{policy.scope || 'Aplica a todos los centros de trabajo y colaboradores.'}</p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[10px] font-bold uppercase text-slate-600 border-b border-slate-200">
                      <th className="p-2.5">Código</th>
                      <th className="p-2.5">Objetivo y Descripción</th>
                      <th className="p-2.5">Meta (cuando aplique)</th>
                      <th className="p-2.5">Responsable</th>
                      <th className="p-2.5">Recursos</th>
                      <th className="p-2.5">Estrategias</th>
                      <th className="p-2.5">Periodo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(previewVersion
                      ? previewVersion.snapshotObjectives
                      : objectives.filter(o => resolveObjectiveLifecycle(o) === 'VIGENTE')
                    ).map((item, i) => (
                      <tr key={i}>
                        <td className="p-2.5 font-bold text-teal-800 align-top">{item.code}</td>
                        <td className="p-2.5 align-top">
                          <strong className="text-slate-900 block">{item.name}</strong>
                          <span className="text-slate-600">{item.description}</span>
                        </td>
                        <td className="p-2.5 text-slate-700 align-top">{item.targetDescription || 'Según Indicadores'}</td>
                        <td className="p-2.5 text-slate-700 align-top">{item.responsible}</td>
                        <td className="p-2.5 text-slate-600 align-top">
                          {'resourcesSummary' in item
                            ? item.resourcesSummary
                            : [(item as SstObjectiveItem).resourcesHuman, (item as SstObjectiveItem).resourcesTechnical, (item as SstObjectiveItem).resourcesFinancial].filter(Boolean).join(' | ') || 'Presupuesto SG-SST'}
                        </td>
                        <td className="p-2.5 text-slate-600 align-top">{item.strategies || 'Plan Anual de Trabajo'}</td>
                        <td className="p-2.5 font-mono text-slate-700 align-top">{item.period}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-200 text-center">
                <div>
                  <div className="border-b border-slate-400 w-56 mx-auto mb-1.5" />
                  <strong className="text-slate-900 block">{policy.legalRepName || 'Representante Legal'}</strong>
                  <span className="text-[11px] text-slate-500">Aprobación Alta Dirección</span>
                </div>
                <div>
                  <div className="border-b border-slate-400 w-56 mx-auto mb-1.5" />
                  <strong className="text-slate-900 block">{policy.leaderSstName || 'Responsable SG-SST'}</strong>
                  <span className="text-[11px] text-slate-500">Licencia SST: {policy.leaderSstLicense || 'Vigente'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Historial de Versiones del Documento */}
      {isDocHistoryOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-teal-700" />
                <span>Historial de Versiones — Matriz de Objetivos</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsDocHistoryOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2 text-xs">
              {(effectiveMeta.documentVersions || []).length === 0 ? (
                <p className="text-slate-500 text-center py-8">
                  Aún no hay versiones anteriores archivadas. Se generarán automáticamente al modificar objetivos.
                </p>
              ) : (
                (effectiveMeta.documentVersions || []).map(ver => (
                  <div key={ver.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-teal-800">Versión {ver.version}</span>
                        <span className="text-slate-500">• Vigencia {ver.vigencia}</span>
                        <span className="text-slate-500">• {ver.objectivesCount} objetivos</span>
                      </div>
                      <p className="text-slate-700 mt-0.5">{ver.justification || 'Revisión documental'}</p>
                      <span className="text-[10px] text-slate-400 font-mono">Revisión: {ver.lastReviewDate || 'N/A'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDocHistoryOpen(false);
                        setPreviewVersion(ver);
                        setIsPdfPreviewOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-teal-200 bg-white text-teal-800 font-bold hover:bg-teal-50 shrink-0 cursor-pointer"
                    >
                      Ver / Descargar
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
