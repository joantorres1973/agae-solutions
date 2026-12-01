'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  SafeWorkDocKind,
  SafeWorkProcedure,
  SafeWorkProcedureDissemination,
  SafeWorkProcedureStep
} from '@/types/prevention-controls';
import { drawInstitutionalPdfHeader } from '@/lib/pdf-institutional-header';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Plus,
  Upload,
  FileText,
  Edit,
  CheckCircle2,
  Users,
  Download,
  Printer,
  Search,
  X,
  Trash2,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  FolderArchive,
  Layers
} from 'lucide-react';

interface Procedures423TabProps {
  onNavigateToDocumentManagement?: () => void;
  onNavigateToExternalModule?: (
    target: 'MATRIX' | 'INSPECTIONS' | 'TRAINING' | 'DOCUMENTS' | 'ASSETS' | 'ANNUAL_PLAN' | 'CALENDAR'
  ) => void;
}

const DOC_KIND_LABELS: Record<SafeWorkDocKind, string> = {
  PROCEDIMIENTO: 'Procedimiento SST',
  INSTRUCTIVO: 'Instructivo Operativo',
  PROTOCOLO_PTS: 'Protocolo de Trabajo Seguro',
  FICHA_TECNICA: 'Ficha Técnica SST'
};

const DOC_KIND_PREFIX: Record<SafeWorkDocKind, string> = {
  PROCEDIMIENTO: 'PR-SGSST',
  INSTRUCTIVO: 'IN-SGSST',
  PROTOCOLO_PTS: 'PT-SGSST',
  FICHA_TECNICA: 'FT-SGSST'
};

const TEMPLATE_DEFAULTS: Record<
  SafeWorkDocKind,
  { objective: string; scope: string; controls: string; steps: SafeWorkProcedureStep[] }
> = {
  PROCEDIMIENTO: {
    objective: 'Establecer la secuencia segura de trabajo para prevenir incidentes, accidentes laborales y enfermedades asociadas a la actividad.',
    scope: 'Aplica a todos los trabajadores propios, contratistas y personal vinculado que ejecute o supervise esta actividad.',
    controls: 'Inspección previa del área y herramientas, uso obligatorio de EPP definidos, señalización y verificación de condiciones seguras.',
    steps: [
      { stepNumber: 1, action: 'Preparación y verificación previa del área, equipos y EPP.', safetyControl: 'Checklist preoperacional conforme y área despejada.' },
      { stepNumber: 2, action: 'Ejecución controlada de la actividad siguiendo la secuencia técnica.', safetyControl: 'Aplicar controles de ingeniería, administrativos y EPP.' },
      { stepNumber: 3, action: 'Finalización, orden y aseo, y reporte de condiciones anormales.', safetyControl: 'Dejar el área segura y reportar novedades al área SST.' }
    ]
  },
  INSTRUCTIVO: {
    objective: 'Describir de forma práctica y paso a paso la operación segura de equipos, herramientas o tareas específicas.',
    scope: 'Personal operativo y de apoyo asignado al puesto de trabajo o equipo correspondiente.',
    controls: 'Verificación de guardas, paradas de emergencia, postura ergonómica y EPP específicos.',
    steps: [
      { stepNumber: 1, action: 'Inspeccionar el equipo o herramienta antes de encender o utilizar.', safetyControl: 'No operar si presenta fallas; reportar inmediatamente.' },
      { stepNumber: 2, action: 'Operar cumpliendo las instrucciones técnicas del fabricante.', safetyControl: 'Mantener manos y cuerpo fuera de puntos de atrapamiento.' }
    ]
  },
  PROTOCOLO_PTS: {
    objective: 'Definir los requisitos críticos de seguridad, roles y medidas de control antes, durante y después de la tarea.',
    scope: 'Trabajadores autorizados, supervisores de área y brigada / responsable SST.',
    controls: 'Verificación de aptitud, controles críticos en sitio, comunicación permanente y plan de respuesta ante emergencias.',
    steps: [
      { stepNumber: 1, action: 'Validar condiciones previas y controles críticos en el sitio de trabajo.', safetyControl: 'Suspender la actividad si no se cumplen los requisitos de seguridad.' },
      { stepNumber: 2, action: 'Ejecutar la tarea bajo supervisión y monitoreo continuo.', safetyControl: 'Mantener controles activos y comunicación constante.' }
    ]
  },
  FICHA_TECNICA: {
    objective: 'Consolidar especificaciones técnicas, peligros asociados, controles operacionales y actuaciones ante emergencias.',
    scope: 'Áreas operativas, almacén, mantenimiento y personal expuesto.',
    controls: 'Almacenamiento seguro, manipulación controlada, rotulación vigente y EPP adecuados.',
    steps: [
      { stepNumber: 1, action: 'Identificar la ficha o especificación antes de manipular o intervenir.', safetyControl: 'Verificar compatibilidad, rotulado y medidas preventivas.' },
      { stepNumber: 2, action: 'Aplicar medidas de control y disposición final segura.', safetyControl: 'Contar con kit de emergencia y EPP requeridos.' }
    ]
  }
};

type FollowUpFilter =
  | 'TODOS'
  | 'VIGENTE'
  | 'BORRADOR'
  | 'PENDIENTE_APROBACION'
  | 'PENDIENTE_ENTREGA'
  | 'DESACTUALIZADO';

function normalizeProcStatus(proc: SafeWorkProcedure): 'VIGENTE' | 'BORRADOR' | 'PENDIENTE_APROBACION' | 'DESACTUALIZADO' {
  if (proc.status === 'DESACTUALIZADO') return 'DESACTUALIZADO';
  if (proc.status === 'PENDIENTE_APROBACION' || proc.status === 'EN_REVISION') return 'PENDIENTE_APROBACION';
  if (proc.status === 'BORRADOR' || proc.status === 'BORRADOR_IA') return 'BORRADOR';
  return 'VIGENTE';
}

export const Procedures423Tab: React.FC<Procedures423TabProps> = ({
  onNavigateToDocumentManagement,
  onNavigateToExternalModule
}) => {
  const {
    organization,
    workers,
    hazardsGlobalState,
    preventionControlsGlobalState,
    documentManagementState,
    addSafeWorkProcedure,
    updateSafeWorkProcedure,
    approveAndPublishSafeWorkProcedure,
    recordSafeWorkProcedureDissemination,
    addControlledDocument,
    showNotification
  } = useApp();

  const { defaultSstLeader } = useMasterWorkerDefaults();
  const procedures = preventionControlsGlobalState?.safeWorkProcedures || [];
  const ipervHazards = hazardsGlobalState?.hazards || [];

  const [followFilter, setFollowFilter] = useState<FollowUpFilter>('TODOS');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal Crear / Editar Documento Guiado
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProcId, setEditingProcId] = useState<string | null>(null);
  const [docKind, setDocKind] = useState<SafeWorkDocKind>('PROCEDIMIENTO');
  const [code, setCode] = useState('');
  const [version, setVersion] = useState('V001');
  const [title, setTitle] = useState('');
  const [docDate, setDocDate] = useState(new Date().toISOString().slice(0, 10));
  const [responsible, setResponsible] = useState(defaultSstLeader || 'Responsable SG-SST');
  const [activityName, setActivityName] = useState('');
  const [objective, setObjective] = useState(TEMPLATE_DEFAULTS.PROCEDIMIENTO.objective);
  const [scope, setScope] = useState(TEMPLATE_DEFAULTS.PROCEDIMIENTO.scope);
  const [selectedHazardIds, setSelectedHazardIds] = useState<string[]>([]);
  const [hazardsSummary, setHazardsSummary] = useState('');
  const [controlsSummary, setControlsSummary] = useState(TEMPLATE_DEFAULTS.PROCEDIMIENTO.controls);
  const [steps, setSteps] = useState<SafeWorkProcedureStep[]>(TEMPLATE_DEFAULTS.PROCEDIMIENTO.steps);
  const [docStatus, setDocStatus] = useState<'BORRADOR' | 'PENDIENTE_APROBACION' | 'VIGENTE' | 'DESACTUALIZADO'>('BORRADOR');

  // Modal Cargar Documento Externo
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [upKind, setUpKind] = useState<SafeWorkDocKind>('PROCEDIMIENTO');
  const [upCode, setUpCode] = useState('');
  const [upVersion, setUpVersion] = useState('V001');
  const [upTitle, setUpTitle] = useState('');
  const [upDate, setUpDate] = useState(new Date().toISOString().slice(0, 10));
  const [upResponsible, setUpResponsible] = useState(defaultSstLeader || 'Responsable SG-SST');
  const [upActivity, setUpActivity] = useState('');
  const [upStatus, setUpStatus] = useState<'BORRADOR' | 'PENDIENTE_APROBACION' | 'VIGENTE'>('VIGENTE');
  const [upFileName, setUpFileName] = useState('');
  const [upFileUrl, setUpFileUrl] = useState('');

  // Modal Entrega a Trabajadores
  const [deliveryTarget, setDeliveryTarget] = useState<SafeWorkProcedure | null>(null);
  const [deliveryDate, setDeliveryDate] = useState(new Date().toISOString().slice(0, 10));
  const [deliveryMethod, setDeliveryMethod] = useState<SafeWorkProcedureDissemination['method']>('ENTREGA_FISICA_DIGITAL');
  const [deliveryInstructor, setDeliveryInstructor] = useState(defaultSstLeader || 'Responsable SG-SST');
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [workerSearch, setWorkerSearch] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryEvidenceName, setDeliveryEvidenceName] = useState('');
  const [deliveryEvidenceUrl, setDeliveryEvidenceUrl] = useState('');

  // Generar código consecutivo único evitando duplicados en Control Documental y 4.2.3
  const suggestNextCode = (kind: SafeWorkDocKind) => {
    const prefix = DOC_KIND_PREFIX[kind];
    const existingCodes = new Set<string>([
      ...procedures.map(p => (p.code || '').toUpperCase()),
      ...(documentManagementState?.documents || []).map(d => (d.code || '').toUpperCase())
    ]);
    let seq = 1;
    while (existingCodes.has(`${prefix}-${String(seq).padStart(3, '0')}`)) {
      seq++;
    }
    return `${prefix}-${String(seq).padStart(3, '0')}`;
  };

  // Sincronizar con Control Documental (2.2.1) evitando duplicados
  const syncToDocumentControl = (proc: SafeWorkProcedure) => {
    const existing = (documentManagementState?.documents || []).find(
      d => (d.code || '').toUpperCase() === (proc.code || '').toUpperCase()
    );
    if (existing) return;
    const todayStr = proc.approvedDate || new Date().toISOString().slice(0, 10);
    const respName = proc.approvedBy || proc.createdBy || defaultSstLeader || 'Responsable SG-SST';
    addControlledDocument({
      customCode: proc.code,
      title: proc.title,
      description: proc.objective || `Documento interno SST (${DOC_KIND_LABELS[proc.docKind || 'PROCEDIMIENTO']})`,
      system: 'SGSST',
      processCode: 'CTL',
      processName: proc.processName || proc.activityName || 'Control Operacional SST',
      typeCode: proc.docKind === 'INSTRUCTIVO' ? 'IN' : proc.docKind === 'FICHA_TECNICA' ? 'FT' : 'PR',
      typeName: DOC_KIND_LABELS[proc.docKind || 'PROCEDIMIENTO'],
      originModule: '4.2.3 Procedimientos e Instructivos SST',
      responsibleRole: respName,
      authorName: respName,
      approvedBy: respName,
      createdDate: todayStr,
      approvedDate: todayStr,
      lastUpdatedDate: todayStr,
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      digitalPath: `4.2.3/${proc.code}_${proc.version || 'V001'}`,
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 / Res. 0312 Estándar 4.2.3',
      retentionStartEvent: 'FECHA_EMISION',
      confidentiality: 'INTERNO',
      isControlledDocument: true,
      isExternalDocument: Boolean(proc.isExternalUpload),
      fileUrl: proc.externalFileUrl
    });
  };

  // Estadísticas reales de seguimiento
  const counts = useMemo(() => {
    let vigentes = 0;
    let borradores = 0;
    let pendAprob = 0;
    let pendEntrega = 0;
    let desactualizados = 0;
    procedures.forEach(p => {
      const st = normalizeProcStatus(p);
      if (st === 'VIGENTE') vigentes++;
      else if (st === 'BORRADOR') borradores++;
      else if (st === 'PENDIENTE_APROBACION') pendAprob++;
      else if (st === 'DESACTUALIZADO') desactualizados++;
      if ((p.disseminations || []).length === 0 && st !== 'DESACTUALIZADO') {
        pendEntrega++;
      }
    });
    return {
      total: procedures.length,
      vigentes,
      borradores,
      pendAprob,
      pendEntrega,
      desactualizados
    };
  }, [procedures]);

  const filteredProcedures = useMemo(() => {
    return procedures.filter(p => {
      const st = normalizeProcStatus(p);
      if (followFilter === 'VIGENTE' && st !== 'VIGENTE') return false;
      if (followFilter === 'BORRADOR' && st !== 'BORRADOR') return false;
      if (followFilter === 'PENDIENTE_APROBACION' && st !== 'PENDIENTE_APROBACION') return false;
      if (followFilter === 'DESACTUALIZADO' && st !== 'DESACTUALIZADO') return false;
      if (followFilter === 'PENDIENTE_ENTREGA' && ((p.disseminations || []).length > 0 || st === 'DESACTUALIZADO')) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (p.code || '').toLowerCase().includes(q) ||
          (p.title || '').toLowerCase().includes(q) ||
          (p.activityName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [procedures, followFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingProcId(null);
    const kind: SafeWorkDocKind = 'PROCEDIMIENTO';
    setDocKind(kind);
    setCode(suggestNextCode(kind));
    setVersion('V001');
    setTitle('');
    setDocDate(new Date().toISOString().slice(0, 10));
    setResponsible(defaultSstLeader || 'Responsable SG-SST');
    setActivityName('');
    setObjective(TEMPLATE_DEFAULTS[kind].objective);
    setScope(TEMPLATE_DEFAULTS[kind].scope);
    setSelectedHazardIds([]);
    setHazardsSummary('');
    setControlsSummary(TEMPLATE_DEFAULTS[kind].controls);
    setSteps(TEMPLATE_DEFAULTS[kind].steps.map(s => ({ ...s })));
    setDocStatus('BORRADOR');
    setShowCreateModal(true);
  };

  const openEditModal = (proc: SafeWorkProcedure) => {
    setEditingProcId(proc.id);
    const kind = proc.docKind || 'PROCEDIMIENTO';
    setDocKind(kind);
    setCode(proc.code);
    setVersion(proc.version || 'V001');
    setTitle(proc.title);
    setDocDate(proc.approvedDate || new Date().toISOString().slice(0, 10));
    setResponsible(proc.approvedBy || proc.createdBy || defaultSstLeader || 'Responsable SG-SST');
    setActivityName(proc.activityName || proc.processName || '');
    setObjective(proc.objective || '');
    setScope(proc.scope || '');
    setSelectedHazardIds(proc.linkedIpevrHazardIds || []);
    setHazardsSummary(proc.hazardsSummary || '');
    setControlsSummary(proc.controlsSummary || '');
    setSteps(
      proc.criticalSteps && proc.criticalSteps.length > 0
        ? proc.criticalSteps.map(s => ({ ...s }))
        : TEMPLATE_DEFAULTS[kind].steps.map(s => ({ ...s }))
    );
    setDocStatus(normalizeProcStatus(proc));
    setShowCreateModal(true);
  };

  const handleKindChange = (newKind: SafeWorkDocKind) => {
    setDocKind(newKind);
    if (!editingProcId) {
      setCode(suggestNextCode(newKind));
      setObjective(TEMPLATE_DEFAULTS[newKind].objective);
      setScope(TEMPLATE_DEFAULTS[newKind].scope);
      setControlsSummary(TEMPLATE_DEFAULTS[newKind].controls);
      setSteps(TEMPLATE_DEFAULTS[newKind].steps.map(s => ({ ...s })));
    }
  };

  const handleSaveGuidedDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) {
      showNotification('Ingresa el código y el título del documento.', 'warning');
      return;
    }
    const cleanSteps = steps
      .filter(s => s.action.trim())
      .map((s, idx) => ({ ...s, stepNumber: idx + 1 }));

    const ipervNames = ipervHazards
      .filter(h => selectedHazardIds.includes(h.id))
      .map(h => `${h.code}: ${h.hazardDescription}`);
    const combinedHazards = [hazardsSummary.trim(), ...ipervNames].filter(Boolean).join(' | ');

    const payload: Omit<SafeWorkProcedure, 'id'> = {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      docKind,
      taskType: 'OPERATIVA_GENERAL',
      version: version.trim() || 'V001',
      approvedDate: docDate,
      activityName: activityName.trim() || 'Actividad operativa',
      processName: activityName.trim() || 'Proceso operativo',
      objective: objective.trim(),
      scope: scope.trim(),
      responsibilities: [{ role: 'Responsable', responsibility: responsible.trim() }],
      criticalSteps: cleanSteps,
      mandatoryEpp: [],
      atmosphericTestingRequired: false,
      lockoutTagoutRequired: false,
      requiresSpecialPermit: false,
      rescuePlanSummary: 'Activar protocolo de emergencias de la sede y notificar al brigadista o responsable SST.',
      linkedIpevrHazardIds: selectedHazardIds,
      hazardsSummary: combinedHazards,
      controlsSummary: controlsSummary.trim(),
      status: docStatus,
      createdBy: responsible.trim(),
      approvedBy: docStatus === 'VIGENTE' ? responsible.trim() : undefined,
      disseminations: []
    };

    if (editingProcId) {
      updateSafeWorkProcedure(editingProcId, payload);
      if (docStatus === 'VIGENTE') {
        syncToDocumentControl({ ...payload, id: editingProcId });
      }
      showNotification(`Documento ${payload.code} actualizado correctamente.`, 'success');
    } else {
      const created = addSafeWorkProcedure(payload);
      if (docStatus === 'VIGENTE') {
        syncToDocumentControl(created);
      }
    }
    setShowCreateModal(false);
  };

  const handleUploadExternalDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!upTitle.trim() || !upCode.trim() || !upFileUrl) {
      showNotification('Completa código, título y selecciona el archivo a cargar.', 'warning');
      return;
    }
    const created = addSafeWorkProcedure({
      code: upCode.trim().toUpperCase(),
      title: upTitle.trim(),
      docKind: upKind,
      taskType: 'OPERATIVA_GENERAL',
      version: upVersion.trim() || 'V001',
      approvedDate: upDate,
      activityName: upActivity.trim() || 'Documento externo SST',
      processName: upActivity.trim() || 'Gestión SST',
      objective: `Documento externo cargado (${upFileName}).`,
      scope: 'Aplicable según alcance definido en el documento adjunto.',
      responsibilities: [{ role: 'Responsable', responsibility: upResponsible.trim() }],
      criticalSteps: [],
      mandatoryEpp: [],
      atmosphericTestingRequired: false,
      lockoutTagoutRequired: false,
      requiresSpecialPermit: false,
      rescuePlanSummary: '',
      status: upStatus,
      createdBy: upResponsible.trim(),
      approvedBy: upStatus === 'VIGENTE' ? upResponsible.trim() : undefined,
      externalFileUrl: upFileUrl,
      externalFileName: upFileName,
      isExternalUpload: true,
      disseminations: []
    });
    if (upStatus === 'VIGENTE') {
      syncToDocumentControl(created);
    }
    setShowUploadModal(false);
    setUpTitle('');
    setUpFileName('');
    setUpFileUrl('');
  };

  // Descargar documento en Word (.doc) con encabezado institucional AGAE / Empresa
  const handleDownloadWord = (proc: SafeWorkProcedure) => {
    const kindLabel = DOC_KIND_LABELS[proc.docKind || 'PROCEDIMIENTO'];
    const ipervMatched = ipervHazards.filter(h => (proc.linkedIpevrHazardIds || []).includes(h.id));
    const hazardsText =
      proc.hazardsSummary ||
      ipervMatched.map(h => `${h.code} (${h.classification}): ${h.hazardDescription}`).join('; ') ||
      'Según Matriz IPERV vigente.';
    const stepsRows = (proc.criticalSteps || [])
      .map(
        s => `<tr>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-weight:bold;">${s.stepNumber}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${s.action}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${s.safetyControl || ''}</td>
        </tr>`
      )
      .join('');

    const html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
      <head><meta charset='utf-8'><title>${proc.code} - ${proc.title}</title></head>
      <body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#1e293b;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          <tr>
            <td style="border:1px solid #0f766e;padding:10px;width:25%;text-align:center;background:#f0fdfa;">
              <strong style="font-size:12pt;color:#0f766e;">${organization?.name || 'EMPRESA'}</strong><br/>
              <span style="font-size:9pt;color:#475569;">NIT: ${organization?.nit || '—'}</span>
            </td>
            <td style="border:1px solid #0f766e;padding:10px;width:50%;text-align:center;">
              <div style="font-size:9pt;font-weight:bold;color:#0f766e;text-transform:uppercase;">Sistema de Gestión SST • Estándar 4.2.3</div>
              <div style="font-size:13pt;font-weight:bold;margin-top:4px;">${proc.title}</div>
              <div style="font-size:9pt;color:#475569;">${kindLabel}</div>
            </td>
            <td style="border:1px solid #0f766e;padding:8px;width:25%;font-size:9pt;">
              <strong>Código:</strong> ${proc.code}<br/>
              <strong>Versión:</strong> ${proc.version}<br/>
              <strong>Fecha:</strong> ${proc.approvedDate}<br/>
              <strong>Estado:</strong> ${normalizeProcStatus(proc)}
            </td>
          </tr>
        </table>

        <p><strong>1. Objetivo:</strong> ${proc.objective || '—'}</p>
        <p><strong>2. Alcance:</strong> ${proc.scope || '—'}</p>
        <p><strong>3. Actividad / Proceso:</strong> ${proc.activityName || proc.processName || '—'}</p>
        <p><strong>4. Responsable:</strong> ${proc.approvedBy || proc.createdBy || defaultSstLeader || 'Responsable SG-SST'}</p>
        <p><strong>5. Peligros Identificados (IPERV):</strong> ${hazardsText}</p>
        <p><strong>6. Medidas de Control:</strong> ${proc.controlsSummary || '—'}</p>

        <p><strong>7. Pasos de Ejecución Segura:</strong></p>
        <table style="width:100%;border-collapse:collapse;margin-top:6px;">
          <thead>
            <tr style="background:#0f766e;color:#ffffff;">
              <th style="border:1px solid #0f766e;padding:6px;width:10%;">Paso</th>
              <th style="border:1px solid #0f766e;padding:6px;width:45%;">Actividad / Ejecución</th>
              <th style="border:1px solid #0f766e;padding:6px;width:45%;">Medida de Control SST</th>
            </tr>
          </thead>
          <tbody>${stepsRows || '<tr><td colspan="3" style="border:1px solid #cbd5e1;padding:6px;">Sin pasos registrados.</td></tr>'}</tbody>
        </table>
      </body></html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proc.code}_${proc.version || 'V001'}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Descargar PDF profesional con encabezado institucional
  const handleDownloadPdf = (proc: SafeWorkProcedure) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
    const kindLabel = DOC_KIND_LABELS[proc.docKind || 'PROCEDIMIENTO'];
    const startY = drawInstitutionalPdfHeader(doc, {
      title: `${proc.title} (${kindLabel})`,
      code: proc.code,
      version: proc.version || 'V001',
      date: proc.approvedDate || new Date().toISOString().slice(0, 10),
      status: normalizeProcStatus(proc),
      responsible: proc.approvedBy || proc.createdBy || defaultSstLeader || 'Responsable SG-SST',
      companyName: organization?.name,
      companyNit: organization?.nit,
      companyLogo: organization?.logoUrl,
      legalBasisLabel: 'Resolución 0312 de 2019 • Estándar 4.2.3 Procedimientos e Instructivos SST'
    });

    const ipervMatched = ipervHazards.filter(h => (proc.linkedIpevrHazardIds || []).includes(h.id));
    const hazardsText =
      proc.hazardsSummary ||
      ipervMatched.map(h => `${h.code}: ${h.hazardDescription}`).join('; ') ||
      'Según Matriz IPERV vigente.';

    autoTable(doc, {
      startY: startY + 2,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 118, 110], textColor: 255 },
      head: [['Sección', 'Contenido']],
      body: [
        ['1. Objetivo', proc.objective || '—'],
        ['2. Alcance', proc.scope || '—'],
        ['3. Actividad / Proceso', proc.activityName || proc.processName || '—'],
        ['4. Responsable', proc.approvedBy || proc.createdBy || defaultSstLeader || 'Responsable SG-SST'],
        ['5. Peligros (IPERV)', hazardsText],
        ['6. Medidas de Control', proc.controlsSummary || '—']
      ]
    });

    const afterMetaY = (doc as any).lastAutoTable?.finalY || startY + 50;
    autoTable(doc, {
      startY: afterMetaY + 5,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 118, 110], textColor: 255 },
      head: [['Paso', 'Actividad / Ejecución', 'Medida de Control SST']],
      body:
        (proc.criticalSteps || []).length > 0
          ? proc.criticalSteps.map(s => [String(s.stepNumber), s.action, s.safetyControl || '—'])
          : [['—', 'Documento externo adjunto o sin pasos detallados.', '—']]
    });

    doc.save(`${proc.code}_${proc.version || 'V001'}.pdf`);
  };

  const handleSaveDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryTarget) return;
    if (selectedWorkerIds.length === 0) {
      showNotification('Selecciona al menos un trabajador de la Base Maestra.', 'warning');
      return;
    }
    const records: Omit<SafeWorkProcedureDissemination, 'id'>[] = selectedWorkerIds.map(wid => {
      const w = workers.find(wk => wk.id === wid);
      return {
        workerId: wid,
        workerName: w ? `${w.firstName} ${w.lastName}`.trim() : wid,
        workerDocId: w?.docNumber || '—',
        workerPosition: w?.position || 'Trabajador',
        workerArea: w?.area || '',
        deliveryDate,
        method: deliveryMethod,
        instructorOrIssuer: deliveryInstructor,
        acknowledged: true,
        signatureHash: `ENT-${deliveryTarget.code}-${w?.docNumber || wid}-${deliveryDate}`,
        observations: deliveryNotes.trim() || undefined,
        evidenceUrl: deliveryEvidenceUrl || undefined,
        evidenceName: deliveryEvidenceName || undefined
      };
    });
    recordSafeWorkProcedureDissemination(deliveryTarget.id, records);
    showNotification(`Entrega registrada para ${records.length} trabajador(es) en ${deliveryTarget.code}.`, 'success');
    setDeliveryTarget(null);
    setSelectedWorkerIds([]);
    setDeliveryNotes('');
    setDeliveryEvidenceName('');
    setDeliveryEvidenceUrl('');
  };

  const activeWorkers = useMemo(() => (workers || []).filter(w => w.status === 'ACTIVO'), [workers]);

  return (
    <div className="space-y-4">
      {/* Encabezado limpio y acciones principales */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-600" />
            <span>Procedimientos e Instructivos Internos SST (Estándar 4.2.3)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Resolución 0312 de 2019 • Elaboración según actividades y peligros reales en IPERV, Control Documental y Base Maestra.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Crear documento</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setUpKind('PROCEDIMIENTO');
              setUpCode(suggestNextCode('PROCEDIMIENTO'));
              setUpVersion('V001');
              setUpTitle('');
              setUpDate(new Date().toISOString().slice(0, 10));
              setUpResponsible(defaultSstLeader || 'Responsable SG-SST');
              setUpActivity('');
              setUpStatus('VIGENTE');
              setUpFileName('');
              setUpFileUrl('');
              setShowUploadModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-teal-600" />
            <span>Cargar documento</span>
          </button>
        </div>
      </div>

      {/* Barra de Seguimiento y Filtros */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
          {(
            [
              { id: 'TODOS', label: `Todos (${counts.total})` },
              { id: 'VIGENTE', label: `Vigentes (${counts.vigentes})` },
              { id: 'BORRADOR', label: `Borradores (${counts.borradores})` },
              { id: 'PENDIENTE_APROBACION', label: `Pend. aprobación (${counts.pendAprob})` },
              { id: 'PENDIENTE_ENTREGA', label: `Pend. entrega (${counts.pendEntrega})` },
              { id: 'DESACTUALIZADO', label: `Desactualizados (${counts.desactualizados})` }
            ] as { id: FollowUpFilter; label: string }[]
          ).map(pill => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFollowFilter(pill.id)}
              className={`px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                followFilter === pill.id
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Buscar código, título o actividad..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Listado de Documentos */}
      {filteredProcedures.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl border border-dashed border-slate-300 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">
            No hay documentos registrados en esta vista.
          </p>
          <p className="text-[11px] text-slate-500">
            Usa <strong>Crear documento</strong> para elaborar uno con plantilla guiada o <strong>Cargar documento</strong> para subir un archivo externo.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold text-slate-500 uppercase">
                  <th className="py-3 px-4">Código / Versión</th>
                  <th className="py-3 px-4">Documento y Tipo</th>
                  <th className="py-3 px-4">Responsable y Fecha</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Entrega</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProcedures.map(proc => {
                  const st = normalizeProcStatus(proc);
                  const dissCount = (proc.disseminations || []).length;
                  const statusBadge =
                    st === 'VIGENTE'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : st === 'BORRADOR'
                      ? 'bg-slate-100 text-slate-700 border-slate-300'
                      : st === 'PENDIENTE_APROBACION'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200';
                  const statusText =
                    st === 'VIGENTE'
                      ? 'Vigente'
                      : st === 'BORRADOR'
                      ? 'Borrador'
                      : st === 'PENDIENTE_APROBACION'
                      ? 'Pend. aprobación'
                      : 'Desactualizado';

                  return (
                    <tr key={proc.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono font-black text-teal-800">{proc.code}</div>
                        <div className="text-[10px] text-slate-500 font-semibold">{proc.version || 'V001'}</div>
                      </td>
                      <td className="py-3 px-4 align-top max-w-xs">
                        <div className="font-bold text-slate-900">{proc.title}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {DOC_KIND_LABELS[proc.docKind || 'PROCEDIMIENTO']}
                          {proc.activityName ? ` • ${proc.activityName}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-slate-800">
                          {proc.approvedBy || proc.createdBy || defaultSstLeader || 'Responsable SST'}
                        </div>
                        <div className="text-[10px] text-slate-500">{proc.approvedDate || '—'}</div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge}`}>
                          {statusText}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <button
                          type="button"
                          onClick={() => {
                            setDeliveryTarget(proc);
                            setSelectedWorkerIds([]);
                            setDeliveryDate(new Date().toISOString().slice(0, 10));
                            setDeliveryInstructor(defaultSstLeader || 'Responsable SG-SST');
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 cursor-pointer ${
                            dissCount > 0
                              ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                              : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          <Users className="w-3 h-3" />
                          <span>{dissCount > 0 ? `${dissCount} entregado(s)` : 'Entregar'}</span>
                        </button>
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          {!proc.isExternalUpload ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(proc)}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit className="w-3 h-3 text-teal-700" />
                              <span>Editar</span>
                            </button>
                          ) : proc.externalFileUrl ? (
                            <a
                              href={proc.externalFileUrl}
                              download={proc.externalFileName || `${proc.code}.pdf`}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              <Download className="w-3 h-3 text-teal-700" />
                              <span>Archivo</span>
                            </a>
                          ) : null}

                          {st !== 'VIGENTE' && (
                            <button
                              type="button"
                              onClick={() => {
                                approveAndPublishSafeWorkProcedure(proc.id, defaultSstLeader);
                                syncToDocumentControl({ ...proc, status: 'VIGENTE' });
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Aprobar</span>
                            </button>
                          )}

                          {st === 'VIGENTE' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateSafeWorkProcedure(proc.id, { status: 'DESACTUALIZADO' });
                                showNotification(`Documento ${proc.code} marcado como desactualizado.`, 'info');
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="Marcar como desactualizado para control de versiones"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span>Desact.</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDownloadWord(proc)}
                            className="px-2 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3 h-3 text-blue-600" />
                            <span>Word</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(proc)}
                            className="px-2 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Printer className="w-3 h-3 text-rose-600" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Accesos rápidos de integración */}
      <div className="flex flex-wrap items-center justify-end gap-2 text-[11px]">
        {onNavigateToExternalModule && (
          <button
            type="button"
            onClick={() => onNavigateToExternalModule('MATRIX')}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-amber-600" />
            <span>Consultar Matriz IPERV (4.1.1)</span>
          </button>
        )}
        {onNavigateToDocumentManagement && (
          <button
            type="button"
            onClick={onNavigateToDocumentManagement}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FolderArchive className="w-3.5 h-3.5 text-emerald-600" />
            <span>Ir a Control Documental (2.2.1)</span>
          </button>
        )}
      </div>

      {/* MODAL 1: CREAR / EDITAR DOCUMENTO CON PLANTILLA GUIADA */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <form
            onSubmit={handleSaveGuidedDocument}
            className="bg-white border border-slate-300 rounded-2xl max-w-3xl w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {editingProcId ? 'Editar Documento SST (4.2.3)' : 'Crear Documento SST con Plantilla Guiada'}
                </h3>
                <p className="text-xs text-slate-500">
                  Encabezado institucional automático • Exportable a Word y PDF • Sin consumo de IA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Tipo de documento *</label>
                <select
                  value={docKind}
                  onChange={e => handleKindChange(e.target.value as SafeWorkDocKind)}
                  className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50 font-semibold"
                >
                  <option value="PROCEDIMIENTO">Procedimiento SST</option>
                  <option value="INSTRUCTIVO">Instructivo Operativo</option>
                  <option value="PROTOCOLO_PTS">Protocolo de Trabajo Seguro</option>
                  <option value="FICHA_TECNICA">Ficha Técnica SST</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Código *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Versión *</label>
                <input
                  type="text"
                  required
                  value={version}
                  onChange={e => setVersion(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2 font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Título del documento *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Ej: Procedimiento seguro para operación de guillotina"
                  className="w-full border border-slate-300 rounded-xl p-2"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha *</label>
                <input
                  type="date"
                  required
                  value={docDate}
                  onChange={e => setDocDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Responsable (Base Maestra)</label>
                <MasterWorkerDropdown
                  value={responsible}
                  onChange={setResponsible}
                  className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Actividad / Proceso</label>
                <input
                  type="text"
                  value={activityName}
                  onChange={e => setActivityName(e.target.value)}
                  placeholder="Ej: Corte y doblado / Almacenamiento"
                  className="w-full border border-slate-300 rounded-xl p-2"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Estado</label>
                <select
                  value={docStatus}
                  onChange={e => setDocStatus(e.target.value as any)}
                  className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50 font-semibold"
                >
                  <option value="BORRADOR">Borrador</option>
                  <option value="PENDIENTE_APROBACION">Pendiente de aprobación</option>
                  <option value="VIGENTE">Aprobado / Vigente (2.2.1)</option>
                  <option value="DESACTUALIZADO">Desactualizado</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Objetivo</label>
                <textarea
                  rows={2}
                  value={objective}
                  onChange={e => setObjective(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Alcance</label>
                <textarea
                  rows={2}
                  value={scope}
                  onChange={e => setScope(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2"
                />
              </div>
            </div>

            {/* Peligros desde IPERV */}
            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2 text-xs">
              <div className="font-bold text-amber-950 flex items-center justify-between">
                <span>Peligros asociados (Matriz IPERV)</span>
                <span className="text-[10px] font-semibold text-amber-700">
                  {selectedHazardIds.length} seleccionado(s)
                </span>
              </div>
              {ipervHazards.length > 0 && (
                <div className="max-h-28 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {ipervHazards.map(h => {
                    const checked = selectedHazardIds.includes(h.id);
                    return (
                      <label
                        key={h.id}
                        className="flex items-start gap-1.5 p-1.5 rounded-lg bg-white border border-amber-200/80 cursor-pointer text-[11px]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedHazardIds(prev =>
                              checked ? prev.filter(id => id !== h.id) : [...prev, h.id]
                            )
                          }
                          className="mt-0.5"
                        />
                        <span className="leading-tight">
                          <strong>{h.code}</strong>: {h.hazardDescription}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
              <input
                type="text"
                value={hazardsSummary}
                onChange={e => setHazardsSummary(e.target.value)}
                placeholder="Peligros adicionales o resumen específico..."
                className="w-full border border-amber-200 rounded-xl p-2 bg-white text-xs"
              />
            </div>

            <div className="text-xs">
              <label className="font-bold text-slate-700 block mb-1">Medidas de control</label>
              <textarea
                rows={2}
                value={controlsSummary}
                onChange={e => setControlsSummary(e.target.value)}
                className="w-full border border-slate-300 rounded-xl p-2"
              />
            </div>

            {/* Pasos de ejecución */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700">Pasos de ejecución</label>
                <button
                  type="button"
                  onClick={() =>
                    setSteps(prev => [
                      ...prev,
                      { stepNumber: prev.length + 1, action: '', safetyControl: '' }
                    ])
                  }
                  className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Agregar paso</span>
                </button>
              </div>
              <div className="space-y-2">
                {steps.map((st, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-1 font-mono font-black text-teal-800 text-center">
                      #{idx + 1}
                    </div>
                    <input
                      type="text"
                      value={st.action}
                      onChange={e =>
                        setSteps(prev => prev.map((x, i) => (i === idx ? { ...x, action: e.target.value } : x)))
                      }
                      placeholder="Actividad a ejecutar..."
                      className="sm:col-span-5 border border-slate-300 rounded-lg p-1.5 bg-white"
                    />
                    <input
                      type="text"
                      value={st.safetyControl}
                      onChange={e =>
                        setSteps(prev => prev.map((x, i) => (i === idx ? { ...x, safetyControl: e.target.value } : x)))
                      }
                      placeholder="Medida de control..."
                      className="sm:col-span-4 border border-slate-300 rounded-lg p-1.5 bg-white"
                    />
                    <div className="sm:col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          setSteps(prev => {
                            const copy = [...prev];
                            [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                            return copy;
                          })
                        }
                        className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === steps.length - 1}
                        onClick={() =>
                          setSteps(prev => {
                            const copy = [...prev];
                            [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                            return copy;
                          })
                        }
                        className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSteps(prev => prev.filter((_, i) => i !== idx))}
                        className="p-1 rounded hover:bg-rose-100 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
              >
                {editingProcId ? 'Guardar cambios' : 'Guardar documento'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: CARGAR DOCUMENTO EXTERNO */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <form
            onSubmit={handleUploadExternalDocument}
            className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-900">Cargar Documento Externo SST (4.2.3)</h3>
              <button type="button" onClick={() => setShowUploadModal(false)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Tipo *</label>
                <select
                  value={upKind}
                  onChange={e => {
                    const k = e.target.value as SafeWorkDocKind;
                    setUpKind(k);
                    setUpCode(suggestNextCode(k));
                  }}
                  className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50 font-semibold"
                >
                  <option value="PROCEDIMIENTO">Procedimiento SST</option>
                  <option value="INSTRUCTIVO">Instructivo</option>
                  <option value="PROTOCOLO_PTS">Protocolo</option>
                  <option value="FICHA_TECNICA">Ficha Técnica SST</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Código *</label>
                <input type="text" required value={upCode} onChange={e => setUpCode(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2 font-mono font-bold" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Título *</label>
                <input type="text" required value={upTitle} onChange={e => setUpTitle(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Versión *</label>
                <input type="text" required value={upVersion} onChange={e => setUpVersion(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2 font-mono font-bold" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Responsable</label>
                <MasterWorkerDropdown value={upResponsible} onChange={setUpResponsible} className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha *</label>
                <input type="date" required value={upDate} onChange={e => setUpDate(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Actividad</label>
                <input type="text" value={upActivity} onChange={e => setUpActivity(e.target.value)} placeholder="Opcional..." className="w-full border border-slate-300 rounded-xl p-2" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Estado</label>
                <select value={upStatus} onChange={e => setUpStatus(e.target.value as any)} className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50 font-semibold">
                  <option value="VIGENTE">Vigente (Enviar a 2.2.1)</option>
                  <option value="PENDIENTE_APROBACION">Pendiente de aprobación</option>
                  <option value="BORRADOR">Borrador</option>
                </select>
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Archivo (PDF, Word, Imagen) *</label>
              <input
                type="file"
                required
                accept=".pdf,.doc,.docx,image/*"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUpFileName(file.name);
                  const reader = new FileReader();
                  reader.onload = () => setUpFileUrl(String(reader.result || ''));
                  reader.readAsDataURL(file);
                }}
                className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setShowUploadModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer">
                Cargar documento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: ENTREGA A TRABAJADORES (BASE MAESTRA) */}
      {deliveryTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <form
            onSubmit={handleSaveDelivery}
            className="bg-white border border-slate-300 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Entrega y Divulgación a Trabajadores ({deliveryTarget.code})
                </h3>
                <p className="text-[11px] text-slate-500">{deliveryTarget.title}</p>
              </div>
              <button type="button" onClick={() => setDeliveryTarget(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Fecha de entrega *</label>
                <input type="date" required value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} className="w-full border border-slate-300 rounded-xl p-2" />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Método</label>
                <select value={deliveryMethod} onChange={e => setDeliveryMethod(e.target.value as any)} className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50 font-semibold">
                  <option value="ENTREGA_FISICA_DIGITAL">Entrega Física / Digital</option>
                  <option value="CHARLA_OPERATIVA">Charla Operativa</option>
                  <option value="CAPACITACION_PRACTICA">Capacitación Práctica</option>
                  <option value="INDUCCION_REINDUCCION">Inducción / Reinducción</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Responsable entrega</label>
                <MasterWorkerDropdown value={deliveryInstructor} onChange={setDeliveryInstructor} className="w-full border border-slate-300 rounded-xl p-2 bg-slate-50" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-700">Seleccionar trabajadores (Base Maestra) *</label>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedWorkerIds(
                      selectedWorkerIds.length === activeWorkers.length ? [] : activeWorkers.map(w => w.id)
                    )
                  }
                  className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                >
                  {selectedWorkerIds.length === activeWorkers.length ? 'Desmarcar todos' : 'Seleccionar todos'}
                </button>
              </div>
              <input
                type="text"
                value={workerSearch}
                onChange={e => setWorkerSearch(e.target.value)}
                placeholder="Filtrar trabajador por nombre o cédula..."
                className="w-full border border-slate-200 rounded-xl p-2 bg-slate-50"
              />
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {activeWorkers
                  .filter(
                    w =>
                      !workerSearch.trim() ||
                      `${w.firstName} ${w.lastName} ${w.docNumber}`.toLowerCase().includes(workerSearch.toLowerCase())
                  )
                  .map(w => {
                    const checked = selectedWorkerIds.includes(w.id);
                    return (
                      <label key={w.id} className="flex items-center justify-between p-2 hover:bg-slate-50 cursor-pointer">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedWorkerIds(prev => (checked ? prev.filter(id => id !== w.id) : [...prev, w.id]))
                            }
                          />
                          <span className="font-bold text-slate-800">{w.firstName} {w.lastName}</span>
                          <span className="text-slate-500">({w.position})</span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400">{w.docNumber}</span>
                      </label>
                    );
                  })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Soporte / Constancia firmada (opcional)</label>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setDeliveryEvidenceName(file.name);
                    const reader = new FileReader();
                    reader.onload = () => setDeliveryEvidenceUrl(String(reader.result || ''));
                    reader.readAsDataURL(file);
                  }}
                  className="w-full border border-slate-300 rounded-xl p-1.5 bg-slate-50"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Observaciones</label>
                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={e => setDeliveryNotes(e.target.value)}
                  placeholder="Ej: Socializado en reunión de turno..."
                  className="w-full border border-slate-300 rounded-xl p-2"
                />
              </div>
            </div>

            {(deliveryTarget.disseminations || []).length > 0 && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-700">
                  Historial de entregas ({(deliveryTarget.disseminations || []).length})
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 text-[11px]">
                  {(deliveryTarget.disseminations || []).map(d => (
                    <div key={d.id} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                      <span>
                        <strong>{d.workerName}</strong> ({d.workerDocId}) • {d.deliveryDate}
                      </span>
                      <span className="text-emerald-700 font-bold">✓ Constancia</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setDeliveryTarget(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer">
                Cerrar
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer">
                Registrar entrega
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
