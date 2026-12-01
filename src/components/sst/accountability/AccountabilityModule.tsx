'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import {
  FileCheck,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Printer,
  Download,
  ShieldCheck,
  ArrowRight,
  Send,
  Check,
  X,
  Info,
  BadgeCheck,
  BarChart3,
  Award,
  History,
  FolderArchive,
  RefreshCw,
  Search,
  UserCheck,
  AlertCircle,
  Eye,
  CheckSquare,
  Paperclip,
  Save,
  Plus,
  Trash2,
  Upload
} from 'lucide-react';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { ManagementReviewWorkspace } from '@/components/sst/verification/ManagementReviewWorkspace';
import {
  AccountabilityReport,
  AccountabilityStatus,
  AccountabilityRoleCategory,
  AccountabilityChecklistItem,
  AccountabilityChecklistEvidence,
  ResponsibilityComplianceStatus
} from '@/types/accountability';
import {
  generateRoleChecklistForWorker,
  calculateChecklistMetrics
} from '@/lib/accountability-mock';

interface AccountabilityModuleProps {
  initialReportId?: string;
  onNavigateToModule?: (targetTab?: string, sstSub?: string) => void;
}

export const AccountabilityModule: React.FC<AccountabilityModuleProps> = ({
  initialReportId
}) => {
  const {
    organization,
    sstResponsible,
    isCleanClientEnvironment,
    accountabilityState,
    setCurrentAccountabilityPeriod,
    updateAccountabilityReport,
    submitAccountabilityForReview,
    reviewAndFinalizeAccountability,
    generateConsolidatedAccountabilityReport,
    syncWorkersToAccountability,
    workers,
    sstStandards,
    updateStandardStatus,
    showNotification
  } = useApp();

  // Tres secciones enfocadas y sin duplicar el Plan Anual de Trabajo:
  // 1. ANNUAL_SUMMARY: Resumen anual corporativo, indicadores automáticos, tabla de responsables y seguimiento de pendientes
  // 2. INDIVIDUAL_REVIEWS: Checklist inteligente por responsable y cargo, observaciones obligatorias en Parcial/No cumple, evidencias, guardado de avance y validación SST
  // 3. REPORT_EVIDENCES: Informes individuales y consolidados en PDF por vigencia y repositorio de evidencias del checklist
  const [activeTab, setActiveTab] = useState<'ANNUAL_SUMMARY' | 'INDIVIDUAL_REVIEWS' | 'REPORT_EVIDENCES' | 'PPTX_REVIEW'>('ANNUAL_SUMMARY');

  useEffect(() => {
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
        if (data.code === 'FT-SGSST-GEN-003' || (data.sstSub === 'ACCOUNTABILITY' && data.subView === 'INDIVIDUAL_REVIEWS')) {
          setActiveTab('INDIVIDUAL_REVIEWS');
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

  const [selectedReportId, setSelectedReportId] = useState<string>(
    initialReportId || accountabilityState.reports[0]?.id || ''
  );

  // Filtros en Resumen Anual
  const [roleFilter, setRoleFilter] = useState<'ALL' | AccountabilityRoleCategory>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AccountabilityStatus>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Filtro rápido dentro del Checklist Individual
  const [checklistFilter, setChecklistFilter] = useState<'ALL' | 'PENDING_EVAL' | 'WITH_ISSUES' | 'WITH_EVIDENCE'>('ALL');

  // Estado para agregar una responsabilidad adicional personalizada al cargo
  const [isAddingCustomResp, setIsAddingCustomResp] = useState(false);
  const [newCustomRespText, setNewCustomRespText] = useState('');

  // Banner de confirmación de guardado de avance
  const [saveBannerMessage, setSaveBannerMessage] = useState<string | null>(null);

  // Modal de Validación por el Responsable del SG-SST
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewReportTarget, setReviewReportTarget] = useState<AccountabilityReport | null>(null);
  const [reviewObservations, setReviewObservations] = useState('');
  const [reviewApproved, setReviewApproved] = useState(true);
  const [reviewerCustomName, setReviewerCustomName] = useState('');
  const [reviewerCustomPosition, setReviewerCustomPosition] = useState('Responsable del SG-SST');

  // Modal de cargue de evidencia para un ítem del checklist
  const [evidenceModalItem, setEvidenceModalItem] = useState<AccountabilityChecklistItem | null>(null);
  const [evidenceTitleInput, setEvidenceTitleInput] = useState('');
  const [evidenceFileNameInput, setEvidenceFileNameInput] = useState('');
  const [evidenceFileDataUrl, setEvidenceFileDataUrl] = useState<string | undefined>(undefined);
  const [evidenceFileSize, setEvidenceFileSize] = useState<string | undefined>(undefined);
  const [evidenceNotesInput, setEvidenceNotesInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Modal de previsualización de evidencia adjunta
  const [previewChecklistEvidence, setPreviewChecklistEvidence] = useState<{
    item: AccountabilityChecklistItem;
    evidence: AccountabilityChecklistEvidence;
    workerName: string;
    workerPosition: string;
    period: string;
  } | null>(null);

  // Modo de impresión PDF ('NONE' | 'INDIVIDUAL' | 'CONSOLIDATED')
  const [printMode, setPrintMode] = useState<'NONE' | 'INDIVIDUAL' | 'CONSOLIDATED'>('NONE');

  // Enmascaramiento Habeas Data en tabla general
  const maskDocNumber = (doc?: string) => {
    if (!doc) return 'No registrado';
    const clean = doc.replace(/\D/g, '');
    if (clean.length <= 4) return `CC ***${clean}`;
    return `CC ***.***.${clean.slice(-3)}`;
  };

  // Sincronización automática de trabajadores activos con rol SST al montar o cambiar trabajadores
  useEffect(() => {
    syncWorkersToAccountability(true);
  }, [workers, accountabilityState.currentPeriod]);

  // Reportes del periodo actual (exclusivamente trabajadores reales activos con rol SST definido en su perfil)
  const periodReports = useMemo(() => {
    const demoDocs = new Set([
      '1.020.784.952',
      '79.482.115',
      '1.020.334.890',
      '79.334.881',
      '80.412.998',
      '52.889.432',
      '1.015.442.110',
      '1.032.456.789'
    ]);

    return accountabilityState.reports
      .filter(r => {
        if (r.period !== accountabilityState.currentPeriod) return false;
        if (r.id?.startsWith('rep-00') || r.id?.startsWith('rep-2026-00') || r.workerId?.startsWith('wrk-00')) return false;
        const worker = workers.find(
          w => w.id === r.workerId || (r.workerDocNumber && w.docNumber === r.workerDocNumber)
        );
        if (
          !worker ||
          worker.id?.startsWith('wrk-00') ||
          worker.id?.startsWith('worker-00') ||
          (worker.docNumber && demoDocs.has(worker.docNumber.trim()))
        ) {
          return false;
        }
        return Boolean(worker.status === 'ACTIVO' && worker.hasSstResponsibilities);
      })
      .map(r => {
        const worker = workers.find(
          w => w.id === r.workerId || (r.workerDocNumber && w.docNumber === r.workerDocNumber)
        );
        if (!worker) return r;
        const roleCat = worker.sstRoleCategory || r.roleCategory || 'TRABAJADORES_FUNCIONES_SST';
        const checklistItems = generateRoleChecklistForWorker(
          worker.id,
          roleCat,
          worker.sstResponsibilitiesNotes,
          r.checklistItems
        );
        return {
          ...r,
          workerId: worker.id,
          workerName: `${worker.firstName} ${worker.lastName}`.trim(),
          workerDocNumber: worker.docNumber,
          workerPosition: worker.position,
          workerArea: worker.area,
          roleCategory: roleCat,
          sstRoleTitle: worker.sstRoleTitle || r.sstRoleTitle || `${worker.position} (Funciones SST)`,
          checklistItems,
          assignedResponsibilities: checklistItems.map(c => c.responsibilityText)
        };
      });
  }, [accountabilityState.reports, accountabilityState.currentPeriod, workers]);

  // Reporte individual seleccionado
  const currentReport = useMemo(() => {
    return periodReports.find(r => r.id === selectedReportId) || periodReports[0] || null;
  }, [periodReports, selectedReportId]);

  // Checklist e indicadores del responsable seleccionado
  const currentChecklist = useMemo(() => {
    return currentReport?.checklistItems || [];
  }, [currentReport]);

  const currentChecklistMetrics = useMemo(() => {
    return calculateChecklistMetrics(currentChecklist);
  }, [currentChecklist]);

  // Filtrado de ítems dentro del checklist individual
  const filteredChecklistItems = useMemo(() => {
    return currentChecklist.filter(item => {
      if (checklistFilter === 'PENDING_EVAL') return item.complianceStatus === 'SIN_EVALUAR';
      if (checklistFilter === 'WITH_ISSUES') {
        return item.complianceStatus === 'PARCIAL' || item.complianceStatus === 'NO_CUMPLIDO';
      }
      if (checklistFilter === 'WITH_EVIDENCE') {
        return Array.isArray(item.evidences) && item.evidences.length > 0;
      }
      return true;
    });
  }, [currentChecklist, checklistFilter]);

  // Indicadores globales automáticos del periodo
  const globalKpis = useMemo(() => {
    const total = periodReports.length;
    const completed = periodReports.filter(r => r.status === 'FINALIZADA').length;
    const inReview = periodReports.filter(r => r.status === 'PENDIENTE_REVISION').length;
    const inProgress = periodReports.filter(r => r.status === 'EN_ELABORACION').length;
    const pending = periodReports.filter(r => r.status === 'PENDIENTE').length;

    const metricsList = periodReports.map(r => calculateChecklistMetrics(r.checklistItems));
    const avgCompliance =
      total > 0
        ? Math.round((metricsList.reduce((acc, m) => acc + m.compliancePercentage, 0) / total) * 10) / 10
        : 0;
    const totalEvidences = metricsList.reduce((acc, m) => acc + m.evidenceCount, 0);
    const totalPendingFollowUps = metricsList.reduce((acc, m) => acc + m.pendingFollowUpCount, 0);
    const isGlobalComplete = total > 0 && completed === total;

    return {
      total,
      completed,
      inReview,
      inProgress,
      pending,
      avgCompliance,
      totalEvidences,
      totalPendingFollowUps,
      isGlobalComplete
    };
  }, [periodReports]);

  // Lista consolidada de actividades/responsabilidades pendientes de seguimiento (Parcial / No cumplido)
  const allPendingFollowUpItems = useMemo(() => {
    const list: {
      report: AccountabilityReport;
      item: AccountabilityChecklistItem;
    }[] = [];
    periodReports.forEach(rep => {
      (rep.checklistItems || []).forEach(it => {
        if (it.complianceStatus === 'PARCIAL' || it.complianceStatus === 'NO_CUMPLIDO') {
          list.push({ report: rep, item: it });
        }
      });
    });
    return list;
  }, [periodReports]);

  // Lista de todas las evidencias cargadas en los checklists del periodo
  const allChecklistEvidences = useMemo(() => {
    const list: {
      report: AccountabilityReport;
      item: AccountabilityChecklistItem;
      evidence: AccountabilityChecklistEvidence;
    }[] = [];
    periodReports.forEach(rep => {
      (rep.checklistItems || []).forEach(it => {
        (it.evidences || []).forEach(ev => {
          list.push({ report: rep, item: it, evidence: ev });
        });
      });
    });
    return list;
  }, [periodReports]);

  // Conexión automática con Estándar 2.3.1 del Dashboard principal
  useEffect(() => {
    if (periodReports.length === 0) return;
    const std231 = sstStandards.find(s => s.code === '2.3.1' || s.id === 'std-2.3.1');
    if (!std231) return;

    if (globalKpis.isGlobalComplete && std231.status !== 'CUMPLE') {
      updateStandardStatus(
        std231.id,
        'CUMPLE',
        `Rendición de cuentas anual (${accountabilityState.currentPeriod}) validada al 100% con cumplimiento promedio de ${globalKpis.avgCompliance}%.`
      );
    } else if (!globalKpis.isGlobalComplete) {
      const hasAnyProgress = periodReports.some(
        r =>
          r.status !== 'PENDIENTE' ||
          (r.checklistItems || []).some(i => i.complianceStatus !== 'SIN_EVALUAR')
      );
      if (hasAnyProgress && std231.status === 'NO_EVALUADO') {
        updateStandardStatus(
          std231.id,
          'EN_PROCESO',
          `Rendición de cuentas vigencia ${accountabilityState.currentPeriod} en diligenciamiento (${globalKpis.completed}/${globalKpis.total} validadas).`
        );
      }
    }
  }, [globalKpis.isGlobalComplete, globalKpis.avgCompliance, globalKpis.completed, globalKpis.total, periodReports]);

  // Reportes filtrados para la tabla de la Sección 1
  const filteredReports = useMemo(() => {
    return periodReports.filter(r => {
      if (roleFilter !== 'ALL' && r.roleCategory !== roleFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (searchTerm) {
        const query = searchTerm.toLowerCase();
        const matchName = (r.workerName || '').toLowerCase().includes(query);
        const matchPosition = (r.workerPosition || '').toLowerCase().includes(query);
        const matchRole = (r.sstRoleTitle || '').toLowerCase().includes(query);
        if (!matchName && !matchPosition && !matchRole) return false;
      }
      return true;
    });
  }, [periodReports, roleFilter, statusFilter, searchTerm]);

  // Último informe consolidado anual de la vigencia
  const latestConsolidated = useMemo(() => {
    const validConsolidated = isCleanClientEnvironment
      ? accountabilityState.consolidatedReports.filter(c => !c.id?.startsWith('cons-202'))
      : accountabilityState.consolidatedReports;
    return (
      validConsolidated.find(c => c.period === accountabilityState.currentPeriod) ||
      null
    );
  }, [accountabilityState.consolidatedReports, accountabilityState.currentPeriod, isCleanClientEnvironment]);

  // Total de trabajadores activos con funciones SST en el módulo de trabajadores
  const eligibleSstWorkersCount = useMemo(() => {
    const demoDocs = new Set([
      '1.020.784.952',
      '79.482.115',
      '1.020.334.890',
      '79.334.881',
      '80.412.998',
      '52.889.432',
      '1.015.442.110',
      '1.032.456.789'
    ]);
    return workers.filter(
      w =>
        w.status === 'ACTIVO' &&
        w.hasSstResponsibilities &&
        !w.id?.startsWith('wrk-00') &&
        !w.id?.startsWith('worker-00') &&
        !(w.docNumber && demoDocs.has(w.docNumber.trim()))
    ).length;
  }, [workers]);

  // ==============================================================
  // MANEJADORES INTERACTIVOS DEL CHECKLIST INTELIGENTE
  // ==============================================================

  const updateChecklistItem = (
    itemId: string,
    updater: (item: AccountabilityChecklistItem) => AccountabilityChecklistItem,
    targetReport: AccountabilityReport | null = currentReport
  ) => {
    if (!targetReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const updatedChecklist = (targetReport.checklistItems || []).map(it =>
      it.id === itemId ? updater(it) : it
    );
    const metrics = calculateChecklistMetrics(updatedChecklist);

    // Sincronizar resumen automático para trazabilidad documental
    const autoAchieved = updatedChecklist
      .filter(i => i.complianceStatus === 'CUMPLIDO')
      .map(i => `• [${i.code}] ${i.responsibilityText}${i.observations ? ` (${i.observations})` : ''}`)
      .join('\n');

    const autoCauses = updatedChecklist
      .filter(i => i.complianceStatus === 'PARCIAL' || i.complianceStatus === 'NO_CUMPLIDO')
      .map(
        i =>
          `• [${i.code} - ${i.complianceStatus}] ${i.responsibilityText}: ${i.observations || 'En revisión'}${
            i.pendingActionPlan ? ` | Plan de acción: ${i.pendingActionPlan}` : ''
          }`
      )
      .join('\n');

    updateAccountabilityReport(targetReport.id, {
      checklistItems: updatedChecklist,
      assignedResponsibilities: updatedChecklist.map(c => c.responsibilityText),
      achievedResults: autoAchieved || targetReport.achievedResults,
      unexecutedCauses: autoCauses || targetReport.unexecutedCauses,
      lastSavedAt: nowStr,
      status:
        targetReport.status === 'PENDIENTE' && metrics.evaluatedCount > 0
          ? 'EN_ELABORACION'
          : targetReport.status
    });
  };

  // Cambiar el estado de cumplimiento de una responsabilidad (Cumplido, Parcial, No cumplido, No aplica)
  const handleSelectComplianceStatus = (
    item: AccountabilityChecklistItem,
    status: ResponsibilityComplianceStatus
  ) => {
    if (!currentReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    updateChecklistItem(item.id, prev => ({
      ...prev,
      complianceStatus: status,
      respondedAt: nowStr,
      respondedBy: currentReport.workerName,
      pendingFollowUpStatus:
        status === 'PARCIAL' || status === 'NO_CUMPLIDO'
          ? prev.pendingFollowUpStatus || 'PENDIENTE'
          : 'CERRADA'
    }));
  };

  // Actualizar observaciones o plan de seguimiento de un ítem
  const handleItemFieldChange = (
    itemId: string,
    field: 'observations' | 'pendingActionPlan' | 'pendingDueDate' | 'pendingFollowUpStatus',
    value: string,
    targetReport: AccountabilityReport | null = currentReport
  ) => {
    if (!targetReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    updateChecklistItem(
      itemId,
      prev => ({
        ...prev,
        [field]: value,
        respondedAt: prev.respondedAt || nowStr,
        respondedBy: prev.respondedBy || targetReport.workerName
      }),
      targetReport
    );
  };

  // Validación individual de un ítem por el Responsable del SG-SST
  const handleToggleSstVerification = (item: AccountabilityChecklistItem) => {
    if (!currentReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const verifier = sstResponsible?.fullName || 'Responsable del SG-SST';
    const nextVerified = !item.verifiedBySst;

    updateChecklistItem(item.id, prev => ({
      ...prev,
      verifiedBySst: nextVerified,
      verifiedAt: nextVerified ? nowStr : undefined,
      verifierName: nextVerified ? verifier : undefined
    }));

    showNotification(
      nextVerified
        ? `Responsabilidad ${item.code} verificada por ${verifier}`
        : `Verificación removida en ${item.code}`,
      nextVerified ? 'success' : 'info'
    );
  };

  // Validar todos los ítems evaluados del responsable actual con un clic
  const handleVerifyAllEvaluatedItems = () => {
    if (!currentReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const verifier = sstResponsible?.fullName || 'Responsable del SG-SST';

    const updatedChecklist = (currentReport.checklistItems || []).map(it => {
      if (it.complianceStatus === 'SIN_EVALUAR') return it;
      return {
        ...it,
        verifiedBySst: true,
        verifiedAt: it.verifiedAt || nowStr,
        verifierName: it.verifierName || verifier
      };
    });

    updateAccountabilityReport(currentReport.id, {
      checklistItems: updatedChecklist,
      lastSavedAt: nowStr,
      historyLog: [
        ...currentReport.historyLog,
        {
          id: `h-ver-${Date.now()}`,
          timestamp: nowStr,
          action: 'Verificación de ítems del checklist por el Responsable del SG-SST',
          author: verifier,
          note: `${updatedChecklist.filter(i => i.verifiedBySst).length} responsabilidades verificadas.`
        }
      ]
    });

    showNotification(`Todas las responsabilidades evaluadas fueron verificadas por ${verifier}`, 'success');
  };

  // Agregar una nueva responsabilidad específica al checklist del trabajador actual
  const handleAddCustomResponsibility = () => {
    if (!currentReport || !newCustomRespText.trim()) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const nextIdx = (currentReport.checklistItems || []).length + 1;
    const newItem: AccountabilityChecklistItem = {
      id: `chk-custom-${Date.now()}`,
      code: `RESP-${String(nextIdx).padStart(2, '0')}`,
      responsibilityText: newCustomRespText.trim(),
      legalReference: 'Responsabilidad específica asignada al cargo (Dec. 1072/2015 Art. 2.2.4.6.8 Num. 2)',
      complianceStatus: 'SIN_EVALUAR',
      observations: '',
      pendingActionPlan: '',
      pendingDueDate: '',
      pendingFollowUpStatus: 'PENDIENTE',
      evidences: []
    };

    const updatedChecklist = [...(currentReport.checklistItems || []), newItem];
    updateAccountabilityReport(currentReport.id, {
      checklistItems: updatedChecklist,
      assignedResponsibilities: updatedChecklist.map(c => c.responsibilityText),
      lastSavedAt: nowStr,
      historyLog: [
        ...currentReport.historyLog,
        {
          id: `h-add-${Date.now()}`,
          timestamp: nowStr,
          action: `Responsabilidad específica agregada al checklist (${newItem.code})`,
          author: sstResponsible?.fullName || currentReport.workerName,
          note: newItem.responsibilityText
        }
      ]
    });

    setNewCustomRespText('');
    setIsAddingCustomResp(false);
    showNotification(`Responsabilidad ${newItem.code} agregada al checklist de ${currentReport.workerName}`, 'success');
  };

  // Guardar avance explícito con confirmación y trazabilidad
  const handleSaveProgress = () => {
    if (!currentReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const m = currentChecklistMetrics;

    updateAccountabilityReport(currentReport.id, {
      checklistItems: currentChecklist,
      lastSavedAt: nowStr,
      status: currentReport.status === 'PENDIENTE' ? 'EN_ELABORACION' : currentReport.status,
      historyLog: [
        ...currentReport.historyLog,
        {
          id: `h-save-${Date.now()}`,
          timestamp: nowStr,
          action: 'Avance de rendición de cuentas guardado',
          author: currentReport.workerName,
          note: `Evaluadas: ${m.evaluatedCount}/${m.totalItems} responsabilidades • Cumplimiento actual: ${m.compliancePercentage}%`
        }
      ]
    });

    const msg = `✓ Avances guardados con éxito (${nowStr}). Cumplimiento registrado: ${m.compliancePercentage}% (${m.evaluatedCount}/${m.totalItems} responsabilidades evaluadas).`;
    setSaveBannerMessage(msg);
    showNotification('Avances de la rendición de cuentas guardados exitosamente', 'success');
    setTimeout(() => {
      setSaveBannerMessage(prev => (prev === msg ? null : prev));
    }, 6000);
  };

  // Firmar y enviar rendición de cuentas validando comentarios obligatorios en Parcial / No cumple
  const handleSignAndSubmit = () => {
    if (!currentReport) return;

    const unevaluated = currentChecklist.filter(i => i.complianceStatus === 'SIN_EVALUAR');
    if (unevaluated.length > 0) {
      showNotification(
        `Faltan ${unevaluated.length} responsabilidades por calificar (${unevaluated.map(u => u.code).join(', ')}). Si prefieres continuar luego, usa "Guardar Avance".`,
        'warning'
      );
      return;
    }

    const missingComments = currentChecklist.filter(
      i =>
        (i.complianceStatus === 'PARCIAL' || i.complianceStatus === 'NO_CUMPLIDO') &&
        (!i.observations || i.observations.trim().length < 5)
    );
    if (missingComments.length > 0) {
      showNotification(
        `Debes registrar un comentario obligatorio de justificación en las responsabilidades con cumplimiento Parcial o No cumplido: ${missingComments.map(m => m.code).join(', ')}`,
        'warning'
      );
      setChecklistFilter('WITH_ISSUES');
      return;
    }

    // Guardar resumen consolidado antes de enviar a revisión
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    updateAccountabilityReport(currentReport.id, {
      checklistItems: currentChecklist,
      lastSavedAt: nowStr
    });
    submitAccountabilityForReview(currentReport.id);
    setSaveBannerMessage(`✓ Rendición firmada electrónicamente por ${currentReport.workerName} y lista para validación del Responsable del SG-SST.`);
  };

  // Abrir modal para adjuntar evidencia a un ítem del checklist
  const handleOpenEvidenceModal = (item: AccountabilityChecklistItem) => {
    setEvidenceModalItem(item);
    setEvidenceTitleInput(`Soporte ${item.code} - ${item.responsibilityText.substring(0, 45)}...`);
    setEvidenceFileNameInput('');
    setEvidenceFileDataUrl(undefined);
    setEvidenceFileSize(undefined);
    setEvidenceNotesInput('');
  };

  // Selección de archivo real desde el computador del usuario
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEvidenceFileNameInput(file.name);
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    setEvidenceFileSize(sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEvidenceFileDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Confirmar adjunto de evidencia en el ítem del checklist
  const handleConfirmAttachEvidence = () => {
    if (!evidenceModalItem || !currentReport) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const cleanFileName =
      evidenceFileNameInput.trim() ||
      `Soporte_${evidenceModalItem.code}_${currentReport.period}.pdf`;

    const newEvidence: AccountabilityChecklistEvidence = {
      id: `ev-chk-${Date.now()}`,
      fileName: cleanFileName,
      fileUrl: evidenceFileDataUrl,
      fileSize: evidenceFileSize || '120 KB',
      title: evidenceTitleInput.trim() || `Soporte ${evidenceModalItem.code}`,
      uploadedAt: nowStr,
      uploadedBy: currentReport.workerName,
      notes: evidenceNotesInput.trim() || undefined
    };

    const updatedChecklist = (currentReport.checklistItems || []).map(it => {
      if (it.id !== evidenceModalItem.id) return it;
      return {
        ...it,
        evidences: [...(it.evidences || []), newEvidence],
        respondedAt: it.respondedAt || nowStr,
        respondedBy: it.respondedBy || currentReport.workerName
      };
    });

    updateAccountabilityReport(currentReport.id, {
      checklistItems: updatedChecklist,
      lastSavedAt: nowStr,
      historyLog: [
        ...currentReport.historyLog,
        {
          id: `h-evi-${Date.now()}`,
          timestamp: nowStr,
          action: `Evidencia adjuntada en ${evidenceModalItem.code}: ${cleanFileName}`,
          author: currentReport.workerName,
          note: evidenceNotesInput.trim() || newEvidence.title
        }
      ]
    });

    setEvidenceModalItem(null);
    showNotification(`Evidencia "${cleanFileName}" adjuntada a ${evidenceModalItem.code}`, 'success');
  };

  // Eliminar una evidencia de un ítem del checklist
  const handleRemoveEvidence = (itemId: string, evidenceId: string) => {
    if (!currentReport) return;
    updateChecklistItem(itemId, prev => ({
      ...prev,
      evidences: (prev.evidences || []).filter(e => e.id !== evidenceId)
    }));
    showNotification('Evidencia removida del ítem', 'info');
  };

  // Descargar evidencia adjunta
  const handleDownloadChecklistEvidence = (
    evidence: AccountabilityChecklistEvidence,
    item: AccountabilityChecklistItem,
    workerName: string,
    workerPosition: string,
    period: string
  ) => {
    if (evidence.fileUrl && evidence.fileUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = evidence.fileUrl;
      link.download = evidence.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showNotification(`Descargando archivo: ${evidence.fileName}`, 'info');
      return;
    }

    const content = `EMPRESA: ${organization?.name || 'EMPRESA SG-SST'}
NIT: ${organization?.nit || 'N/A'}
SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
SOPORTE DE CUMPLIMIENTO DE RESPONSABILIDADES SST (DECRETO 1072 DE 2015 ART. 2.2.4.6.8 NUM. 3)
========================================================================
Vigencia Evaluada: ${period}
Responsable: ${workerName}
Cargo: ${workerPosition}
Responsabilidad Evaluada: [${item.code}] ${item.responsibilityText}
Calificación de Cumplimiento: ${item.complianceStatus}
Observaciones Registradas: ${item.observations || 'Cumplimiento conforme.'}
Archivo Soporte: ${evidence.fileName}
Fecha de Cargue: ${evidence.uploadedAt}
Cargado por: ${evidence.uploadedBy}
Validación Responsable SG-SST: ${item.verifiedBySst ? `Verificado por ${item.verifierName} (${item.verifiedAt})` : 'En revisión'}
========================================================================`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = evidence.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification(`Descargando soporte: ${evidence.fileName}`, 'info');
  };

  // Apertura del modal de Validación por parte del Responsable del SG-SST
  const handleOpenReviewModal = (report: AccountabilityReport) => {
    const metrics = calculateChecklistMetrics(report.checklistItems);
    if (metrics.missingMandatoryCommentsCount > 0) {
      showNotification(
        `El responsable aún tiene ${metrics.missingMandatoryCommentsCount} ítem(s) en Parcial o No cumplido sin comentario obligatorio.`,
        'warning'
      );
      setSelectedReportId(report.id);
      setActiveTab('INDIVIDUAL_REVIEWS');
      setChecklistFilter('WITH_ISSUES');
      return;
    }

    setReviewReportTarget(report);
    setReviewObservations(
      report.reviewerObservations ||
        `Se valida la rendición de cuentas del cargo ${report.workerPosition} con un cumplimiento del ${metrics.compliancePercentage}% sobre las responsabilidades SST asignadas en la vigencia ${report.period}.`
    );
    setReviewerCustomName(
      sstResponsible?.fullName || sstResponsible?.managerName || 'Responsable del SG-SST'
    );
    setReviewerCustomPosition(
      sstResponsible?.fullName ? 'Responsable del SG-SST' : 'Representante Legal / Alta Dirección'
    );
    setReviewApproved(true);
    setIsReviewModalOpen(true);
  };

  // Confirmar validación del Responsable del SG-SST
  const handleConfirmReview = () => {
    if (!reviewReportTarget) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const finalReviewerName =
      reviewerCustomName.trim() ||
      sstResponsible?.fullName ||
      sstResponsible?.managerName ||
      'Responsable del SG-SST';

    // Si aprueba, marcar todos los ítems evaluados como verificados por el Responsable del SG-SST
    if (reviewApproved && Array.isArray(reviewReportTarget.checklistItems)) {
      const verifiedItems = reviewReportTarget.checklistItems.map(it =>
        it.complianceStatus !== 'SIN_EVALUAR'
          ? {
              ...it,
              verifiedBySst: true,
              verifiedAt: it.verifiedAt || nowStr,
              verifierName: it.verifierName || finalReviewerName
            }
          : it
      );
      updateAccountabilityReport(reviewReportTarget.id, {
        checklistItems: verifiedItems,
        lastSavedAt: nowStr
      });
    }

    reviewAndFinalizeAccountability(reviewReportTarget.id, {
      reviewerObservations: reviewObservations,
      approved: reviewApproved,
      reviewerName: finalReviewerName,
      reviewerPosition: reviewerCustomPosition.trim() || 'Responsable del SG-SST'
    });
    setIsReviewModalOpen(false);
  };

  // Impresión de PDF Individual o Consolidado por Vigencia
  const handlePrint = (mode: 'INDIVIDUAL' | 'CONSOLIDATED', targetReport?: AccountabilityReport) => {
    if (targetReport) {
      setSelectedReportId(targetReport.id);
    }
    if (mode === 'CONSOLIDATED' && !latestConsolidated) {
      generateConsolidatedAccountabilityReport(
        accountabilityState.currentPeriod,
        sstResponsible?.managerName || sstResponsible?.fullName || 'Representante Legal'
      );
    }
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 200);
  };

  // Etiquetas visuales de Rol SST
  const getRoleCategoryBadge = (cat: AccountabilityRoleCategory) => {
    switch (cat) {
      case 'ALTA_DIRECCION':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">Alta Dirección</span>;
      case 'RESPONSABLE_SST':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">Responsable SG-SST</span>;
      case 'LIDERES_PROCESO':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Líder de Proceso</span>;
      case 'SUPERVISORES_MANDOS_MEDIOS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-50 text-cyan-700 border border-cyan-200">Supervisor Operativo</span>;
      case 'COMITES_BRIGADAS':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">Comité / Brigada</span>;
      case 'TRABAJADORES_FUNCIONES_SST':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">Funciones SST</span>;
    }
  };

  const getStatusBadge = (status: AccountabilityStatus) => {
    switch (status) {
      case 'FINALIZADA':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Check className="w-3 h-3" />
            <span>Validada SG-SST</span>
          </span>
        );
      case 'PENDIENTE_REVISION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" />
            <span>Pendiente Validación SST</span>
          </span>
        );
      case 'EN_ELABORACION':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3" />
            <span>En Diligenciamiento</span>
          </span>
        );
      case 'PENDIENTE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3 h-3" />
            <span>Pendiente / Sin Iniciar</span>
          </span>
        );
    }
  };

  const getComplianceStatusLabel = (status: ResponsibilityComplianceStatus) => {
    switch (status) {
      case 'CUMPLIDO':
        return 'Cumplido';
      case 'PARCIAL':
        return 'Parcial';
      case 'NO_CUMPLIDO':
        return 'No cumplido';
      case 'NO_APLICA':
        return 'No aplica';
      default:
        return 'Sin evaluar';
    }
  };

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* CABECERA PRINCIPAL Y SELECTOR DE VIGENCIA (DECRETO 1072 ART. 2.2.4.6.8 NUM. 3) */}
      {/* ============================================================== */}
      <div className="glass-card p-6 rounded-2xl border border-slate-200 print:hidden space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/20 shrink-0">
              <FileCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Rendición de Cuentas del SG-SST
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                  Estándar 2.3.1 (Res. 0312/2019)
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-600 bg-slate-100 border border-slate-200">
                  Dec. 1072/2015 Art. 2.2.4.6.8 Num. 3
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-3xl">
                Checklist inteligente por responsable y cargo para evaluar las responsabilidades específicas asignadas en el SG-SST, 
                con registro de cumplimiento, observaciones, evidencias adjuntas, seguimiento de pendientes y validación por el Responsable del SG-SST.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white shadow-sm text-xs font-semibold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-orange-600" />
              <span>Vigencia:</span>
              <select
                value={accountabilityState.currentPeriod}
                onChange={e => setCurrentAccountabilityPeriod(e.target.value)}
                className="bg-transparent font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                {accountabilityState.availablePeriods.map(p => (
                  <option key={p} value={p}>
                    {p} {p === '2026' ? '(Actual)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => handlePrint('CONSOLIDATED')}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              title="Generar e imprimir el Informe Consolidado Anual en PDF por vigencia"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Informe Consolidado PDF</span>
            </button>
          </div>
        </div>

        {/* NAVEGACIÓN PRINCIPAL EN 3 SECCIONES ÁGILES */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-200 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('ANNUAL_SUMMARY')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'ANNUAL_SUMMARY'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>1. Resumen y Seguimiento ({periodReports.length} Responsables)</span>
          </button>

          <button
            onClick={() => setActiveTab('INDIVIDUAL_REVIEWS')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'INDIVIDUAL_REVIEWS'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>2. Checklist por Responsable ({currentReport ? currentReport.workerName : 'Seleccionar'})</span>
          </button>

          <button
            onClick={() => setActiveTab('REPORT_EVIDENCES')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'REPORT_EVIDENCES'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FolderArchive className="w-4 h-4" />
            <span>3. Informes PDF y Evidencias ({allChecklistEvidences.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('PPTX_REVIEW')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'PPTX_REVIEW'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>4. Presentación PPTX y Alta Dirección</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* SECCIÓN 4: PRESENTACIÓN PPTX Y REVISIÓN POR LA ALTA DIRECCIÓN */}
      {/* ============================================================== */}
      {activeTab === 'PPTX_REVIEW' && (
        <div className="print:hidden">
          <ManagementReviewWorkspace />
        </div>
      )}

      {/* ============================================================== */}
      {/* SECCIÓN 1: RESUMEN ANUAL, INDICADORES Y SEGUIMIENTO DE PENDIENTES */}
      {/* ============================================================== */}
      {activeTab === 'ANNUAL_SUMMARY' && (
        <div className="space-y-6 print:hidden">
          {/* INDICADORES AUTOMÁTICOS DE CUMPLIMIENTO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="glass-card p-4 rounded-xl border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Responsables con Rol SST
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-slate-900">{globalKpis.total}</span>
                <span className="text-xs text-slate-500">cargos activos</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Sincronizados desde Trabajadores</p>
            </div>

            <div className="glass-card p-4 rounded-xl border border-orange-200 bg-orange-50/40">
              <span className="text-[10px] font-bold text-orange-800 uppercase tracking-wider block">
                Indicador de Cumplimiento
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-orange-700 font-mono">
                  {globalKpis.avgCompliance}%
                </span>
                <span className="text-xs text-orange-600">promedio vigencia</span>
              </div>
              <div className="w-full bg-orange-200/70 rounded-full h-1.5 mt-2">
                <div
                  className="bg-orange-600 h-1.5 rounded-full transition-all"
                  style={{ width: `${Math.min(100, globalKpis.avgCompliance)}%` }}
                />
              </div>
            </div>

            <div className="glass-card p-4 rounded-xl border border-emerald-200 bg-emerald-50/30">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                Validadas por Resp. SG-SST
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-emerald-800">{globalKpis.completed}</span>
                <span className="text-xs text-emerald-600">de {globalKpis.total} cargos</span>
              </div>
              <p className="text-[11px] text-emerald-600 mt-1">Con firma y verificación SST</p>
            </div>

            <div className="glass-card p-4 rounded-xl border border-blue-200 bg-blue-50/30">
              <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                En Avance / Por Validar
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-blue-800">
                  {globalKpis.inProgress + globalKpis.inReview}
                </span>
                <span className="text-xs text-blue-600">
                  ({globalKpis.inReview} listas para validar)
                </span>
              </div>
              <p className="text-[11px] text-blue-600 mt-1">Guardado de avances activo</p>
            </div>

            <div className="glass-card p-4 rounded-xl border border-amber-200 bg-amber-50/30">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                Actividades Pendientes
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-amber-900">
                  {globalKpis.totalPendingFollowUps}
                </span>
                <span className="text-xs text-amber-700">en seguimiento</span>
              </div>
              <p className="text-[11px] text-amber-700 mt-1">Ítems en Parcial o No cumplido</p>
            </div>
          </div>

          {/* BANNER DE ESTADO DEL ESTÁNDAR 2.3.1 Y GENERACIÓN CONSOLIDADA */}
          <div
            className={`p-4 rounded-2xl border transition-all ${
              globalKpis.isGlobalComplete
                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                : 'bg-amber-50/90 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                {globalKpis.isGlobalComplete ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm">
                      {globalKpis.isGlobalComplete
                        ? `ESTÁNDAR 2.3.1 CUMPLIDO — Rendición Anual ${accountabilityState.currentPeriod} Validada (${globalKpis.avgCompliance}%)`
                        : `RENDICIÓN ANUAL ${accountabilityState.currentPeriod} EN PROCESO — ${globalKpis.completed} de ${globalKpis.total} cargos validados por el Responsable del SG-SST`}
                    </span>
                  </div>
                  <p className="text-xs mt-1 text-slate-700 leading-relaxed">
                    Cada responsable registra el cumplimiento de sus responsabilidades asignadas (<strong>Cumplido, Parcial, No cumplido o No aplica</strong>), adjunta evidencias y el <strong>Responsable del SG-SST</strong> valida la evaluación para actualizar el Dashboard principal.
                  </p>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <button
                  onClick={() => {
                    generateConsolidatedAccountabilityReport(
                      accountabilityState.currentPeriod,
                      sstResponsible?.managerName || sstResponsible?.fullName || 'Representante Legal'
                    );
                    setActiveTab('REPORT_EVIDENCES');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Generar Informe Consolidado {accountabilityState.currentPeriod}</span>
                </button>
              </div>
            </div>
          </div>

          {/* FILTROS Y SINCRONIZACIÓN CON BASE DE TRABAJADORES */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full md:w-auto flex-1 flex-wrap">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por nombre, cargo o rol SST..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
              >
                <option value="ALL">Todos los Niveles Organizacionales</option>
                <option value="ALTA_DIRECCION">Alta Dirección</option>
                <option value="RESPONSABLE_SST">Responsable SG-SST</option>
                <option value="LIDERES_PROCESO">Líderes de Proceso</option>
                <option value="SUPERVISORES_MANDOS_MEDIOS">Supervisores Operativos</option>
                <option value="COMITES_BRIGADAS">Comités / Brigada</option>
                <option value="TRABAJADORES_FUNCIONES_SST">Funciones Específicas SST</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="FINALIZADA">Validada SG-SST</option>
                <option value="PENDIENTE_REVISION">Pendiente Validación SST</option>
                <option value="EN_ELABORACION">En Diligenciamiento</option>
                <option value="PENDIENTE">Pendiente / Sin Iniciar</option>
              </select>
            </div>

            <div className="shrink-0">
              <button
                onClick={() => syncWorkersToAccountability()}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-orange-50 text-orange-700 border border-orange-300 font-bold text-xs flex items-center gap-2 shadow-sm transition"
                title="Sincronizar trabajadores activos que tengan rol SST asignado en su perfil"
              >
                <Users className="w-3.5 h-3.5 text-orange-600" />
                <span>Sincronizar desde Base de Trabajadores</span>
                <span className="px-1.5 py-0.2 rounded-full bg-orange-100 text-orange-800 text-[10px] font-mono">
                  {eligibleSstWorkersCount} con rol SST
                </span>
              </button>
            </div>
          </div>

          {/* TABLA DE RESPONSABLES Y ESTADO DE SU CHECKLIST */}
          <div className="glass-card rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                  <tr>
                    <th className="p-3.5">Responsable & Nivel</th>
                    <th className="p-3.5">Cargo / Rol en el SG-SST</th>
                    <th className="p-3.5 text-center">Cumplimiento Checklist</th>
                    <th className="p-3.5 text-center">Evidencias & Pendientes</th>
                    <th className="p-3.5 text-center">Estado / Validación SST</th>
                    <th className="p-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        {periodReports.length === 0
                          ? 'Aún no hay trabajadores con un Rol SST asignado en el módulo de Trabajadores. Asigna un Rol SST desde el perfil del trabajador para habilitar su checklist inteligente.'
                          : 'No se encontraron responsables con los filtros seleccionados.'}
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map(report => {
                      const m = calculateChecklistMetrics(report.checklistItems);
                      return (
                        <tr key={report.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 font-bold text-xs flex items-center justify-center shrink-0">
                                {report.workerName.charAt(0)}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{report.workerName}</div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  {getRoleCategoryBadge(report.roleCategory)}
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    {maskDocNumber(report.workerDocNumber)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="p-3.5">
                            <span className="font-bold text-slate-900 block">{report.workerPosition}</span>
                            <span className="text-[11px] text-orange-700 font-semibold block">
                              {report.sstRoleTitle}
                            </span>
                            <span className="text-[10px] text-slate-500">{report.workerArea}</span>
                          </td>

                          <td className="p-3.5 text-center">
                            <div className="max-w-[170px] mx-auto space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className="text-slate-600">
                                  {m.evaluatedCount}/{m.totalItems} eval.
                                </span>
                                <span className="font-mono text-orange-700">
                                  {m.compliancePercentage}%
                                </span>
                              </div>
                              <div className="w-full bg-slate-200 rounded-full h-1.5">
                                <div
                                  className={`h-1.5 rounded-full transition-all ${
                                    m.compliancePercentage >= 85
                                      ? 'bg-emerald-600'
                                      : m.compliancePercentage >= 60
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${Math.min(100, m.compliancePercentage)}%` }}
                                />
                              </div>
                              <span className="text-[10px] text-slate-500 block">
                                {m.fulfilledCount} cumpl. • {m.partialCount} parc. • {m.notFulfilledCount} no cumpl.
                              </span>
                            </div>
                          </td>

                          <td className="p-3.5 text-center">
                            <div className="inline-flex flex-col items-center gap-1">
                              <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">
                                {m.evidenceCount} evidencia(s)
                              </span>
                              {m.pendingFollowUpCount > 0 ? (
                                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                  {m.pendingFollowUpCount} pendiente(s)
                                </span>
                              ) : (
                                <span className="text-[10px] text-slate-400">Sin pendientes</span>
                              )}
                            </div>
                          </td>

                          <td className="p-3.5 text-center">
                            <div className="space-y-1">
                              {getStatusBadge(report.status)}
                              {report.reviewedAt ? (
                                <span className="block text-[10px] text-emerald-700 font-mono">
                                  Validado: {report.reviewedAt.substring(0, 10)}
                                </span>
                              ) : report.lastSavedAt ? (
                                <span className="block text-[10px] text-slate-500 font-mono">
                                  Avance: {report.lastSavedAt.substring(0, 10)}
                                </span>
                              ) : null}
                            </div>
                          </td>

                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {(report.status === 'PENDIENTE_REVISION' ||
                                (m.evaluatedCount > 0 && report.status !== 'FINALIZADA')) && (
                                <button
                                  onClick={() => handleOpenReviewModal(report)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1 shadow-sm transition"
                                  title="Validar y aprobar como Responsable del SG-SST"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>Validar SST</span>
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  setSelectedReportId(report.id);
                                  setActiveTab('INDIVIDUAL_REVIEWS');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-[11px] flex items-center gap-1 transition"
                                title="Abrir el checklist inteligente asignado a este responsable"
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                                <span>Abrir Checklist</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>

                              <button
                                onClick={() => handlePrint('INDIVIDUAL', report)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                                title="Imprimir / Descargar Informe Individual PDF"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* PANEL DE SEGUIMIENTO DE ACTIVIDADES Y RESPONSABILIDADES PENDIENTES (PARCIAL / NO CUMPLIDO) */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>
                    Seguimiento de Actividades y Responsabilidades Pendientes ({allPendingFollowUpItems.length})
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Control automático de responsabilidades calificadas en <strong>Parcial</strong> o <strong>No cumplido</strong> con sus comentarios obligatorios y compromisos de cierre.
                </p>
              </div>
            </div>

            {allPendingFollowUpItems.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200/80 text-center text-xs text-slate-500">
                No hay responsabilidades en estado <strong>Parcial</strong> o <strong>No cumplido</strong> pendientes de seguimiento en la vigencia {accountabilityState.currentPeriod}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {allPendingFollowUpItems.map(({ report, item }) => (
                  <div
                    key={`${report.id}-${item.id}`}
                    className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-white border border-amber-300 text-amber-900">
                          {item.code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.complianceStatus === 'PARCIAL'
                              ? 'bg-amber-200 text-amber-900'
                              : 'bg-rose-200 text-rose-900'
                          }`}
                        >
                          {item.complianceStatus === 'PARCIAL' ? 'Cumplimiento Parcial' : 'No Cumplido'}
                        </span>
                        <span className="font-bold text-slate-900">
                          {report.workerName} ({report.workerPosition})
                        </span>
                      </div>

                      <p className="font-semibold text-slate-800">{item.responsibilityText}</p>
                      <p className="text-slate-600">
                        <strong>Justificación / Comentario:</strong>{' '}
                        {item.observations || (
                          <span className="text-rose-600 font-bold">
                            * Falta registrar comentario obligatorio
                          </span>
                        )}
                      </p>
                      {(item.pendingActionPlan || item.pendingDueDate) && (
                        <p className="text-[11px] text-amber-900 font-medium">
                          <strong>Compromiso de seguimiento:</strong> {item.pendingActionPlan || 'En gestión'}{' '}
                          {item.pendingDueDate ? `• Fecha límite: ${item.pendingDueDate}` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={item.pendingFollowUpStatus || 'PENDIENTE'}
                        onChange={e =>
                          handleItemFieldChange(
                            item.id,
                            'pendingFollowUpStatus',
                            e.target.value,
                            report
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-[11px] font-bold text-slate-800 focus:outline-none"
                      >
                        <option value="PENDIENTE">Pendiente</option>
                        <option value="EN_GESTION">En Gestión</option>
                        <option value="CERRADA">Subsanada / Cerrada</option>
                      </select>

                      <button
                        onClick={() => {
                          setSelectedReportId(report.id);
                          setActiveTab('INDIVIDUAL_REVIEWS');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-orange-700 border border-orange-200 font-bold text-[11px] transition"
                      >
                        Ir al Checklist
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECCIÓN 2: CHECKLIST INTELIGENTE POR RESPONSABLE Y CARGO */}
      {/* ============================================================== */}
      {activeTab === 'INDIVIDUAL_REVIEWS' && !currentReport && (
        <div className="glass-card p-10 rounded-2xl border border-slate-200 text-center space-y-3 print:hidden">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">
            No hay trabajadores con Rol SST asignado
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Para diligenciar el checklist inteligente de rendición de cuentas, primero asigna un Rol SST desde el perfil del trabajador en el módulo <strong>Trabajadores</strong>.
          </p>
        </div>
      )}

      {activeTab === 'INDIVIDUAL_REVIEWS' && currentReport && (
        <div className="space-y-5 print:hidden">
          {/* BARRA SUPERIOR: SELECTOR DE RESPONSABLE Y ACCIONES RÁPIDAS */}
          <div className="glass-card p-4 rounded-2xl border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
              <span className="text-xs font-bold text-slate-700 shrink-0">
                Responsable Evaluado:
              </span>
              <select
                value={currentReport.id}
                onChange={e => {
                  setSelectedReportId(e.target.value);
                  setChecklistFilter('ALL');
                  setSaveBannerMessage(null);
                }}
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer min-w-[290px]"
              >
                {periodReports.map(r => {
                  const m = calculateChecklistMetrics(r.checklistItems);
                  return (
                    <option key={r.id} value={r.id}>
                      {r.workerName} — {r.workerPosition} ({m.compliancePercentage}%)
                    </option>
                  );
                })}
              </select>
              {getStatusBadge(currentReport.status)}
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={handleSaveProgress}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
                title="Guardar avances actuales del checklist sin cerrar la evaluación"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar Avance</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenReviewModal(currentReport)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
                title="Validar y aprobar la rendición de cuentas por parte del Responsable del SG-SST"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Validar (Resp. SG-SST)</span>
              </button>

              <button
                type="button"
                onClick={() => handlePrint('INDIVIDUAL', currentReport)}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
                title="Generar e imprimir el Informe Individual en PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Informe Individual PDF</span>
              </button>
            </div>
          </div>

          {/* BANNER DE CONFIRMACIÓN DE GUARDADO DE AVANCE */}
          {saveBannerMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2 animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveBannerMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setSaveBannerMessage(null)}
                className="text-emerald-700 hover:text-emerald-950 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* FICHA DEL RESPONSABLE + INDICADOR AUTOMÁTICO DE CUMPLIMIENTO */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-black text-slate-900">{currentReport.workerName}</h2>
                  {getRoleCategoryBadge(currentReport.roleCategory)}
                  <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    Documento: {currentReport.workerDocNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  <strong>Cargo:</strong> {currentReport.workerPosition} &bull;{' '}
                  <strong>Área / Proceso:</strong> {currentReport.workerArea} &bull;{' '}
                  <strong>Rol Asignado en SST:</strong>{' '}
                  <span className="text-orange-700 font-bold">{currentReport.sstRoleTitle}</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Código Documental: <span className="font-mono font-bold text-slate-700">{currentReport.code}</span> &bull; Vigencia:{' '}
                  <span className="font-mono font-bold">{currentReport.period}</span>
                  {currentReport.lastSavedAt && (
                    <>
                      {' '}&bull; Último avance guardado:{' '}
                      <span className="font-mono text-emerald-700 font-semibold">
                        {currentReport.lastSavedAt}
                      </span>
                    </>
                  )}
                </p>
              </div>

              {/* INDICADOR AUTOMÁTICO DEL CHECKLIST DEL RESPONSABLE */}
              <div className="p-4 rounded-xl bg-orange-50/80 border border-orange-200 lg:min-w-[340px]">
                <div className="flex items-center justify-between text-xs font-bold text-orange-950 mb-1.5">
                  <span>Cumplimiento de Responsabilidades SST</span>
                  <span className="font-mono text-base font-black text-orange-700">
                    {currentChecklistMetrics.compliancePercentage}%
                  </span>
                </div>
                <div className="w-full bg-orange-200/80 rounded-full h-2">
                  <div
                    className="bg-orange-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, currentChecklistMetrics.compliancePercentage)}%`
                    }}
                  />
                </div>
                <div className="grid grid-cols-5 gap-1.5 mt-2.5 pt-2 border-t border-orange-200/60 text-[10px] text-center">
                  <div>
                    <span className="block font-black text-emerald-700">
                      {currentChecklistMetrics.fulfilledCount}
                    </span>
                    <span className="text-slate-600">Cumplido</span>
                  </div>
                  <div>
                    <span className="block font-black text-amber-700">
                      {currentChecklistMetrics.partialCount}
                    </span>
                    <span className="text-slate-600">Parcial</span>
                  </div>
                  <div>
                    <span className="block font-black text-rose-700">
                      {currentChecklistMetrics.notFulfilledCount}
                    </span>
                    <span className="text-slate-600">No cumple</span>
                  </div>
                  <div>
                    <span className="block font-black text-slate-600">
                      {currentChecklistMetrics.notApplicableCount}
                    </span>
                    <span className="text-slate-600">No aplica</span>
                  </div>
                  <div>
                    <span className="block font-black text-teal-700">
                      {currentChecklistMetrics.evidenceCount}
                    </span>
                    <span className="text-slate-600">Evidencias</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* CHECKLIST INTELIGENTE DE RESPONSABILIDADES ASIGNADAS AL CARGO */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200 uppercase">
                    Checklist Inteligente por Cargo
                  </span>
                  <h3 className="text-sm font-black text-slate-900">
                    Responsabilidades Específicas Asignadas ({currentChecklist.length})
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Califique cada responsabilidad asignada a su rol. Si selecciona <strong>Parcial</strong> o <strong>No cumplido</strong>, es obligatorio registrar el comentario justificativo y la acción de seguimiento.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleVerifyAllEvaluatedItems}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 transition"
                  title="Marcar todos los ítems calificados como verificados por el Responsable del SG-SST"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verificar Ítems Evaluados (SG-SST)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAddingCustomResp(prev => !prev)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Responsabilidad</span>
                </button>
              </div>
            </div>

            {/* FORMULARIO RÁPIDO PARA AGREGAR UNA RESPONSABILIDAD ESPECÍFICA AL CARGO */}
            {isAddingCustomResp && (
              <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={newCustomRespText}
                  onChange={e => setNewCustomRespText(e.target.value)}
                  placeholder="Escriba la nueva responsabilidad específica en SST asignada a este cargo..."
                  className="flex-1 px-3 py-2 rounded-lg border border-orange-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleAddCustomResponsibility}
                    className="px-3 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition"
                  >
                    Guardar Ítem
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingCustomResp(false);
                      setNewCustomRespText('');
                    }}
                    className="px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* PÍLDORAS DE FILTRO DEL CHECKLIST */}
            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <button
                type="button"
                onClick={() => setChecklistFilter('ALL')}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  checklistFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todas ({currentChecklist.length})
              </button>
              <button
                type="button"
                onClick={() => setChecklistFilter('PENDING_EVAL')}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  checklistFilter === 'PENDING_EVAL'
                    ? 'bg-orange-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Sin Evaluar ({currentChecklist.filter(i => i.complianceStatus === 'SIN_EVALUAR').length})
              </button>
              <button
                type="button"
                onClick={() => setChecklistFilter('WITH_ISSUES')}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  checklistFilter === 'WITH_ISSUES'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                Parcial / No Cumple (
                {
                  currentChecklist.filter(
                    i => i.complianceStatus === 'PARCIAL' || i.complianceStatus === 'NO_CUMPLIDO'
                  ).length
                }
                )
              </button>
              <button
                type="button"
                onClick={() => setChecklistFilter('WITH_EVIDENCE')}
                className={`px-3 py-1 rounded-lg font-bold transition ${
                  checklistFilter === 'WITH_EVIDENCE'
                    ? 'bg-teal-600 text-white'
                    : 'bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100'
                }`}
              >
                Con Evidencia (
                {currentChecklist.filter(i => Array.isArray(i.evidences) && i.evidences.length > 0).length}
                )
              </button>
            </div>

            {/* LISTA DE ÍTEMS DEL CHECKLIST */}
            <div className="space-y-3.5">
              {filteredChecklistItems.map(item => {
                const requiresMandatoryComment =
                  item.complianceStatus === 'PARCIAL' || item.complianceStatus === 'NO_CUMPLIDO';
                const isCommentMissing =
                  requiresMandatoryComment && (!item.observations || item.observations.trim().length < 5);

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all space-y-3 ${
                      item.complianceStatus === 'CUMPLIDO'
                        ? 'bg-emerald-50/25 border-emerald-200'
                        : item.complianceStatus === 'PARCIAL'
                        ? 'bg-amber-50/40 border-amber-300'
                        : item.complianceStatus === 'NO_CUMPLIDO'
                        ? 'bg-rose-50/40 border-rose-300'
                        : item.complianceStatus === 'NO_APLICA'
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-white border-slate-200 hover:border-orange-200'
                    }`}
                  >
                    {/* FILA SUPERIOR: DESCRIPCIÓN DE LA RESPONSABILIDAD Y BOTONES DE CALIFICACIÓN */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                            {item.code}
                          </span>
                          {item.legalReference && (
                            <span className="text-[10px] text-slate-500 font-medium">
                              {item.legalReference}
                            </span>
                          )}
                          {item.verifiedBySst && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Verificado SST ({item.verifierName})</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {item.responsibilityText}
                        </p>
                      </div>

                      {/* BOTONES DE CUMPLIMIENTO: CUMPLIDO | PARCIAL | NO CUMPLIDO | NO APLICA */}
                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSelectComplianceStatus(item, 'CUMPLIDO')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1 ${
                            item.complianceStatus === 'CUMPLIDO'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Cumplido</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectComplianceStatus(item, 'PARCIAL')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1 ${
                            item.complianceStatus === 'PARCIAL'
                              ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Parcial</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectComplianceStatus(item, 'NO_CUMPLIDO')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1 ${
                            item.complianceStatus === 'NO_CUMPLIDO'
                              ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-800'
                          }`}
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>No cumplido</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectComplianceStatus(item, 'NO_APLICA')}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                            item.complianceStatus === 'NO_APLICA'
                              ? 'bg-slate-700 text-white border-slate-700 shadow-sm'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          No aplica
                        </button>
                      </div>
                    </div>

                    {/* ALERTA CUANDO ESTÁ EN PARCIAL O NO CUMPLIDO */}
                    {requiresMandatoryComment && (
                      <div
                        className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                          isCommentMissing
                            ? 'bg-rose-100/80 border-rose-300 text-rose-900 font-bold'
                            : 'bg-amber-100/70 border-amber-300 text-amber-900'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          {isCommentMissing
                            ? '* Comentario obligatorio requerido: Por favor explique el motivo por el cual esta responsabilidad se encuentra en estado Parcial o No cumplido.'
                            : 'Justificación registrada. Verifique el compromiso y fecha de seguimiento para subsanar la actividad pendiente.'}
                        </span>
                      </div>
                    )}

                    {/* OBSERVACIONES Y EVIDENCIAS DEL ÍTEM */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                      {/* OBSERVACIONES Y SEGUIMIENTO */}
                      <div className="lg:col-span-8 space-y-2">
                        <input
                          type="text"
                          value={item.observations || ''}
                          onChange={e => handleItemFieldChange(item.id, 'observations', e.target.value)}
                          placeholder={
                            requiresMandatoryComment
                              ? '* Obligatorio: Explique la causa de cumplimiento parcial o no cumplimiento...'
                              : 'Observaciones, resultados obtenidos o comentarios de soporte (opcional)...'
                          }
                          className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 ${
                            isCommentMissing
                              ? 'border-rose-400 bg-white focus:ring-rose-500 placeholder:text-rose-500 font-medium'
                              : 'border-slate-200 bg-white focus:ring-orange-500'
                          }`}
                        />

                        {/* CAMPOS ADICIONALES DE SEGUIMIENTO DE PENDIENTES SI ES PARCIAL O NO CUMPLIDO */}
                        {requiresMandatoryComment && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                            <input
                              type="text"
                              value={item.pendingActionPlan || ''}
                              onChange={e =>
                                handleItemFieldChange(item.id, 'pendingActionPlan', e.target.value)
                              }
                              placeholder="Acción o compromiso para subsanar pendiente..."
                              className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <div className="flex items-center gap-1.5">
                              <input
                                type="date"
                                value={item.pendingDueDate || ''}
                                onChange={e =>
                                  handleItemFieldChange(item.id, 'pendingDueDate', e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs focus:outline-none"
                                title="Fecha compromiso de seguimiento"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* EVIDENCIAS ADJUNTAS Y VALIDACIÓN SST DEL ÍTEM */}
                      <div className="lg:col-span-4 flex flex-col justify-between gap-2">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenEvidenceModal(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold inline-flex items-center gap-1 transition"
                          >
                            <Paperclip className="w-3.5 h-3.5 text-teal-600" />
                            <span>+ Adjuntar Evidencia</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleSstVerification(item)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1 transition ${
                              item.verifiedBySst
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-800'
                            }`}
                            title="Validar este ítem por parte del Responsable del SG-SST"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{item.verifiedBySst ? 'Validado SST' : 'Validar SST'}</span>
                          </button>
                        </div>

                        {/* LISTA DE ARCHIVOS ADJUNTOS AL ÍTEM */}
                        {Array.isArray(item.evidences) && item.evidences.length > 0 && (
                          <div className="space-y-1">
                            {item.evidences.map(ev => (
                              <div
                                key={ev.id}
                                className="flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-[11px]"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewChecklistEvidence({
                                      item,
                                      evidence: ev,
                                      workerName: currentReport.workerName,
                                      workerPosition: currentReport.workerPosition,
                                      period: currentReport.period
                                    })
                                  }
                                  className="flex items-center gap-1.5 truncate text-teal-800 hover:underline font-medium text-left"
                                  title={`Ver evidencia: ${ev.fileName}`}
                                >
                                  <FileText className="w-3 h-3 shrink-0 text-teal-600" />
                                  <span className="truncate max-w-[160px]">{ev.fileName}</span>
                                </button>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadChecklistEvidence(
                                        ev,
                                        item,
                                        currentReport.workerName,
                                        currentReport.workerPosition,
                                        currentReport.period
                                      )
                                    }
                                    className="p-0.5 text-teal-700 hover:text-teal-950"
                                    title="Descargar evidencia"
                                  >
                                    <Download className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveEvidence(item.id, ev.id)}
                                    className="p-0.5 text-rose-500 hover:text-rose-700"
                                    title="Quitar evidencia"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* PIE DE TRAZABILIDAD DEL ÍTEM */}
                    {(item.respondedAt || item.verifiedAt) && (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500 flex-wrap gap-2">
                        {item.respondedAt && (
                          <span>
                            Registrado por <strong>{item.respondedBy || currentReport.workerName}</strong> el{' '}
                            <span className="font-mono">{item.respondedAt}</span>
                          </span>
                        )}
                        {item.verifiedAt && (
                          <span className="text-emerald-700 font-semibold">
                            ✓ Verificado por {item.verifierName} el{' '}
                            <span className="font-mono">{item.verifiedAt}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* BARRA INFERIOR DE GUARDADO DE AVANCES, ENVÍO Y VALIDACIÓN DEL RESPONSABLE SG-SST */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-600 space-y-0.5">
                <div className="font-bold text-slate-900">
                   Avance del Checklist: {currentChecklistMetrics.evaluatedCount} de {currentChecklistMetrics.totalItems} responsabilidades evaluadas ({currentChecklistMetrics.compliancePercentage}%)
                </div>
                {currentChecklistMetrics.missingMandatoryCommentsCount > 0 && (
                  <div className="text-rose-600 font-semibold text-[11px]">
                    * Hay {currentChecklistMetrics.missingMandatoryCommentsCount} responsabilidad(es) en Parcial o No cumplido que requieren comentario obligatorio antes de enviar.
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {currentReport.status !== 'FINALIZADA' && (
                  <button
                    type="button"
                    onClick={handleSignAndSubmit}
                    className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Firmar y Enviar a Validación SST</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* CONCEPTO DE VALIDACIÓN DEL RESPONSABLE SG-SST (SI YA FUE VALIDADO) */}
          {currentReport.reviewedAt && (
            <div className="glass-card p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
              <div className="flex items-center justify-between font-bold text-emerald-900">
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span>Validación Oficial del Responsable del SG-SST / Dirección</span>
                </span>
                <span className="font-mono text-[11px]">{currentReport.reviewedAt}</span>
              </div>
              <p className="text-slate-700 italic">&quot;{currentReport.reviewerObservations}&quot;</p>
              <span className="text-[10px] text-slate-600 block pt-1 border-t border-emerald-200/60">
                Validado por: <strong>{currentReport.reviewerName}</strong> ({currentReport.reviewerPosition}) • Token: <span className="font-mono">{currentReport.reviewerSignatureToken}</span>
              </span>
            </div>
          )}

          {/* TRAZABILIDAD INMUTABLE (DECRETO 1072/2015 ART. 2.2.4.6.8 NUM. 3) */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-orange-600" />
              <span>Trazabilidad de Respuestas, Guardados, Evidencias y Verificaciones</span>
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {currentReport.historyLog.map(h => (
                <div
                  key={h.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="font-bold text-slate-900 block">{h.action}</span>
                    <span className="text-[11px] text-slate-500">
                      {h.author} {h.note ? `• ${h.note}` : ''}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">{h.timestamp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SECCIÓN 3: INFORMES INDIVIDUALES Y CONSOLIDADOS EN PDF Y EVIDENCIAS */}
      {/* ============================================================== */}
      {activeTab === 'REPORT_EVIDENCES' && (
        <div className="space-y-6 print:hidden">
          {/* BARRA DE GENERACIÓN DE INFORMES OFICIALES EN PDF POR VIGENCIA */}
          <div className="glass-card p-5 rounded-2xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900">
                Informes Individuales y Consolidado en PDF — Vigencia {accountabilityState.currentPeriod}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Generación de reportes auditables conforme al Decreto 1072 de 2015, Art. 2.2.4.6.8, numeral 3.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() =>
                  generateConsolidatedAccountabilityReport(
                    accountabilityState.currentPeriod,
                    sstResponsible?.managerName || sstResponsible?.fullName || 'Representante Legal'
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-xs flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Actualizar Consolidado {accountabilityState.currentPeriod}</span>
              </button>
            </div>
          </div>

          {/* RESUMEN CONSOLIDADO DE LA VIGENCIA */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <span className="font-mono text-xs text-orange-600 font-bold block">
                  {latestConsolidated?.code || `IF-SGSST-GEN-${accountabilityState.currentPeriod}`}
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Consolidado Anual de Rendición de Cuentas del SG-SST — Vigencia {accountabilityState.currentPeriod}
                </h3>
                <p className="text-xs text-slate-500">
                  Responsable SG-SST: {sstResponsible?.fullName || 'Asignado'} &bull; Representante Legal:{' '}
                  {sstResponsible?.managerName || 'Gerencia General'}
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Cumplimiento Consolidado
                </span>
                <span className="text-2xl font-black font-mono text-orange-600">
                  {globalKpis.avgCompliance}%
                </span>
              </div>
            </div>

            {/* MATRIZ CONSOLIDADA POR RESPONSABLE Y CARGO */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                  <tr>
                    <th className="p-3">Responsable</th>
                    <th className="p-3">Cargo & Rol SST</th>
                    <th className="p-3 text-center">Cumplidas</th>
                    <th className="p-3 text-center">Parcial</th>
                    <th className="p-3 text-center">No Cumple</th>
                    <th className="p-3 text-center">Evidencias</th>
                    <th className="p-3 text-center">% Cumplimiento</th>
                    <th className="p-3 text-center">Estado</th>
                    <th className="p-3 text-right">Informe PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {periodReports.map(r => {
                    const m = calculateChecklistMetrics(r.checklistItems);
                    return (
                      <tr key={r.id}>
                        <td className="p-3 font-bold text-slate-900">{r.workerName}</td>
                        <td className="p-3 text-slate-600">
                          {r.workerPosition} ({r.sstRoleTitle})
                        </td>
                        <td className="p-3 text-center font-mono text-emerald-700 font-bold">
                          {m.fulfilledCount}
                        </td>
                        <td className="p-3 text-center font-mono text-amber-700 font-bold">
                          {m.partialCount}
                        </td>
                        <td className="p-3 text-center font-mono text-rose-700 font-bold">
                          {m.notFulfilledCount}
                        </td>
                        <td className="p-3 text-center font-mono">{m.evidenceCount}</td>
                        <td className="p-3 text-center font-mono font-bold text-slate-900">
                          {m.compliancePercentage}%
                        </td>
                        <td className="p-3 text-center">{getStatusBadge(r.status)}</td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handlePrint('INDIVIDUAL', r)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3" />
                            <span>PDF</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* REPOSITORIO DE EVIDENCIAS ADJUNTAS EN LOS CHECKLISTS */}
          <div className="glass-card p-6 rounded-2xl border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-orange-600" />
                <span>
                  Evidencias Adjuntas por Responsabilidad ({allChecklistEvidences.length})
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Soportes cargados directamente por cada responsable en su checklist de rendición de cuentas.
              </p>
            </div>

            {allChecklistEvidences.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                Aún no se han adjuntado evidencias en los checklists de la vigencia {accountabilityState.currentPeriod}. Puedes adjuntarlas desde la pestaña <strong>2. Checklist por Responsable</strong>.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {allChecklistEvidences.map(({ report, item, evidence }) => (
                  <div
                    key={evidence.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white hover:border-orange-300 transition space-y-2.5 text-xs flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">
                          {item.code}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {evidence.uploadedAt}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 line-clamp-2">
                        {item.responsibilityText}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        <strong>Responsable:</strong> {report.workerName} ({report.workerPosition})
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-teal-800 truncate">
                        {evidence.fileName}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewChecklistEvidence({
                              item,
                              evidence,
                              workerName: report.workerName,
                              workerPosition: report.workerPosition,
                              period: report.period
                            })
                          }
                          className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700"
                          title="Ver soporte"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDownloadChecklistEvidence(
                              evidence,
                              item,
                              report.workerName,
                              report.workerPosition,
                              report.period
                            )
                          }
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                          title="Descargar soporte"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL DE VALIDACIÓN POR PARTE DEL RESPONSABLE DEL SG-SST */}
      {/* ============================================================== */}
      {isReviewModalOpen && reviewReportTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-sm text-slate-900">
                  Validación por parte del Responsable del SG-SST
                </h3>
              </div>
              <button
                onClick={() => setIsReviewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <p>
                  <strong>Evaluado:</strong> {reviewReportTarget.workerName}
                </p>
                <p>
                  <strong>Cargo / Rol SST:</strong> {reviewReportTarget.workerPosition} (
                  {reviewReportTarget.sstRoleTitle})
                </p>
                <p>
                  <strong>Cumplimiento del Checklist:</strong>{' '}
                  <span className="font-mono font-bold text-orange-700">
                    {calculateChecklistMetrics(reviewReportTarget.checklistItems).complianceDisplay}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Nombre de quien valida (SG-SST):
                  </label>
                  <input
                    type="text"
                    value={reviewerCustomName}
                    onChange={e => setReviewerCustomName(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Cargo del validador:
                  </label>
                  <input
                    type="text"
                    value={reviewerCustomPosition}
                    onChange={e => setReviewerCustomPosition(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Resultado de la Validación:
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={reviewApproved}
                      onChange={() => setReviewApproved(true)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="font-bold text-emerald-800">
                      Validar y Aprobar Rendición (Conforme)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      checked={!reviewApproved}
                      onChange={() => setReviewApproved(false)}
                      className="text-rose-600 focus:ring-rose-500"
                    />
                    <span className="font-bold text-rose-800">
                      Devolver para Ajustes
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Observaciones de Verificación del Responsable del SG-SST:
                </label>
                <textarea
                  rows={3}
                  value={reviewObservations}
                  onChange={e => setReviewObservations(e.target.value)}
                  placeholder="Registre el concepto de verificación de evidencias, cumplimiento y seguimiento..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-orange-500 focus:outline-none text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReview}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow"
              >
                Confirmar Validación y Firmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL PARA ADJUNTAR EVIDENCIA A UN ÍTEM DEL CHECKLIST */}
      {/* ============================================================== */}
      {evidenceModalItem && currentReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Paperclip className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-sm text-slate-900">
                  Adjuntar Evidencia a Responsabilidad ({evidenceModalItem.code})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEvidenceModalItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-mono text-[10px] text-orange-600 font-bold block">
                  {evidenceModalItem.code} • {currentReport.workerName}
                </span>
                <p className="font-bold text-slate-900">{evidenceModalItem.responsibilityText}</p>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Seleccionar Archivo desde tu Equipo (PDF, Excel, Word, Imagen):
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Examinar archivo...</span>
                  </button>
                  <span className="text-[11px] text-slate-500 font-mono truncate">
                    {evidenceFileNameInput || 'Ningún archivo seleccionado'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Nombre del Documento Soporte:
                </label>
                <input
                  type="text"
                  value={evidenceFileNameInput}
                  onChange={e => setEvidenceFileNameInput(e.target.value)}
                  placeholder={`Ej: Evidencia_${evidenceModalItem.code}_${currentReport.period}.pdf`}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Observación / Descripción de la Evidencia (Opcional):
                </label>
                <textarea
                  rows={2}
                  value={evidenceNotesInput}
                  onChange={e => setEvidenceNotesInput(e.target.value)}
                  placeholder="Detalle breve del soporte adjunto..."
                  className="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEvidenceModalItem(null)}
                className="px-3.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 text-xs font-semibold transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmAttachEvidence}
                className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition shadow"
              >
                Adjuntar Evidencia
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL DE PREVISUALIZACIÓN DE EVIDENCIA ADJUNTA */}
      {/* ============================================================== */}
      {previewChecklistEvidence && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="font-mono text-xs text-orange-400 font-bold block">
                  {previewChecklistEvidence.item.code} • Vigencia {previewChecklistEvidence.period}
                </span>
                <h3 className="font-bold text-sm truncate">
                  {previewChecklistEvidence.evidence.fileName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewChecklistEvidence(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Responsable
                  </span>
                  <span className="font-bold text-slate-900">
                    {previewChecklistEvidence.workerName} ({previewChecklistEvidence.workerPosition})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Fecha de Cargue
                  </span>
                  <span className="font-mono text-slate-800">
                    {previewChecklistEvidence.evidence.uploadedAt}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Responsabilidad Soportada
                </span>
                <p className="font-bold text-slate-900">
                  {previewChecklistEvidence.item.responsibilityText}
                </p>
                {previewChecklistEvidence.item.observations && (
                  <p className="text-slate-600 mt-1">
                    <strong>Observaciones:</strong> {previewChecklistEvidence.item.observations}
                  </p>
                )}
              </div>

              {previewChecklistEvidence.evidence.fileUrl &&
                previewChecklistEvidence.evidence.fileUrl.startsWith('data:image/') && (
                  <div className="border rounded-xl p-2 bg-slate-50 flex justify-center">
                    <img
                      src={previewChecklistEvidence.evidence.fileUrl}
                      alt={previewChecklistEvidence.evidence.fileName}
                      className="max-h-72 object-contain rounded"
                    />
                  </div>
                )}

              {previewChecklistEvidence.evidence.fileUrl &&
                previewChecklistEvidence.evidence.fileUrl.startsWith('data:application/pdf') && (
                  <iframe
                    src={previewChecklistEvidence.evidence.fileUrl}
                    title={previewChecklistEvidence.evidence.fileName}
                    className="w-full h-80 border rounded-xl"
                  />
                )}
            </div>

            <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewChecklistEvidence(null)}
                className="px-4 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownloadChecklistEvidence(
                    previewChecklistEvidence.evidence,
                    previewChecklistEvidence.item,
                    previewChecklistEvidence.workerName,
                    previewChecklistEvidence.workerPosition,
                    previewChecklistEvidence.period
                  )
                }
                className="px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Soporte</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VISTA DE IMPRESIÓN / GENERACIÓN DE PDF: INFORME INDIVIDUAL */}
      {/* ============================================================== */}
      <div
        className={`hidden ${
          printMode === 'INDIVIDUAL' ? 'print:block' : ''
        } p-8 max-w-4xl mx-auto bg-white text-slate-900 font-sans`}
      >
        {currentReport && (
          <div className="space-y-5">
            {/* MEMBRETE OFICIAL */}
            <div className="border border-slate-300 p-4 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-4">
                <CompanyDocumentLogo showCompanyName={false} align="left" size="md" />
                <div>
                  <h1 className="font-black text-sm uppercase tracking-tight">
                    {organization.name}
                  </h1>
                  <p className="text-[10px] text-slate-600 font-mono">NIT: {organization.nit}</p>
                  <p className="text-[10px] text-slate-600">
                    Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST)
                  </p>
                </div>
              </div>

              <div className="text-right text-[10px] font-mono border-l pl-4 border-slate-200">
                <p>
                  <strong>CÓDIGO:</strong> {currentReport.code}
                </p>
                <p>
                  <strong>VERSIÓN:</strong> 001
                </p>
                <p>
                  <strong>VIGENCIA:</strong> {currentReport.period}
                </p>
                <p>
                  <strong>NORMA:</strong> Dec. 1072 Art. 2.2.4.6.8 Num. 3
                </p>
              </div>
            </div>

            <div className="text-center py-2 border-b border-slate-300">
              <h2 className="text-base font-black uppercase text-slate-900">
                INFORME INDIVIDUAL DE RENDICIÓN DE CUENTAS DEL SG-SST
              </h2>
              <p className="text-[11px] text-slate-600">
                Checklist de Evaluación de Responsabilidades por Cargo — Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Res. 0312 de 2019 (Estándar 2.3.1)
              </p>
            </div>

            {/* DATOS DEL RESPONSABLE E INDICADOR */}
            <div className="grid grid-cols-2 gap-4 text-xs border border-slate-200 p-3 rounded bg-slate-50">
              <div>
                <p>
                  <strong>Responsable:</strong> {currentReport.workerName}
                </p>
                <p>
                  <strong>Documento:</strong> {currentReport.workerDocNumber}
                </p>
                <p>
                  <strong>Cargo:</strong> {currentReport.workerPosition}
                </p>
                <p>
                  <strong>Área / Proceso:</strong> {currentReport.workerArea}
                </p>
              </div>
              <div>
                <p>
                  <strong>Rol en el SG-SST:</strong> {currentReport.sstRoleTitle}
                </p>
                <p>
                  <strong>Vigencia Evaluada:</strong> {currentReport.period}
                </p>
                <p>
                  <strong>Indicador de Cumplimiento:</strong>{' '}
                  <span className="font-mono font-bold">
                    {currentChecklistMetrics.compliancePercentage}%
                  </span>{' '}
                  ({currentChecklistMetrics.fulfilledCount} cumplidas, {currentChecklistMetrics.partialCount} parciales, {currentChecklistMetrics.notFulfilledCount} no cumplidas)
                </p>
                <p>
                  <strong>Estado:</strong> {currentReport.status}
                </p>
              </div>
            </div>

            {/* TABLA DEL CHECKLIST DE RESPONSABILIDADES */}
            <div className="space-y-2 text-xs">
              <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-1">
                1. CHECKLIST DE RESPONSABILIDADES ASIGNADAS EN EL SG-SST
              </h3>
              <table className="w-full text-left text-[10px] border border-slate-300">
                <thead className="bg-slate-100 font-bold border-b border-slate-300">
                  <tr>
                    <th className="p-1.5 w-14">Código</th>
                    <th className="p-1.5">Responsabilidad Asignada</th>
                    <th className="p-1.5 text-center w-24">Cumplimiento</th>
                    <th className="p-1.5">Observaciones / Seguimiento</th>
                    <th className="p-1.5">Evidencias</th>
                    <th className="p-1.5 text-center w-24">Verificación SST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {currentChecklist.map(item => (
                    <tr key={item.id}>
                      <td className="p-1.5 font-mono font-bold">{item.code}</td>
                      <td className="p-1.5">
                        <div className="font-medium text-slate-900">{item.responsibilityText}</div>
                        {item.respondedAt && (
                          <div className="text-[9px] text-slate-500 font-mono">
                            Fecha resp.: {item.respondedAt}
                          </div>
                        )}
                      </td>
                      <td className="p-1.5 text-center font-bold">
                        {getComplianceStatusLabel(item.complianceStatus)}
                      </td>
                      <td className="p-1.5">
                        <div>{item.observations || '—'}</div>
                        {item.pendingActionPlan && (
                          <div className="text-[9px] text-slate-700 mt-0.5">
                            <strong>Seguimiento:</strong> {item.pendingActionPlan}{' '}
                            {item.pendingDueDate ? `(${item.pendingDueDate})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="p-1.5 font-mono text-[9px]">
                        {(item.evidences || []).map(e => e.fileName).join(', ') || 'Sin adjunto'}
                      </td>
                      <td className="p-1.5 text-center text-[9px]">
                        {item.verifiedBySst ? `Verificado (${item.verifiedAt || ''})` : 'Pendiente'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {currentReport.reviewerObservations && (
              <div className="space-y-1 text-xs">
                <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-1">
                  2. VALIDACIÓN Y CONCEPTO DEL RESPONSABLE DEL SG-SST
                </h3>
                <p className="text-[11px] text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                  {currentReport.reviewerObservations}
                </p>
              </div>
            )}

            {/* FIRMAS CON TRAZABILIDAD */}
            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-300 text-xs">
              <div className="space-y-1">
                <div className="border-b border-slate-400 pb-6 text-center text-slate-400 italic">
                  {currentReport.workerSignedAt ? (
                    <div className="text-emerald-700 font-mono text-[10px] font-bold not-italic">
                      FIRMADO ELECTRÓNICAMENTE POR EL RESPONSABLE<br />
                      TOKEN: {currentReport.workerSignatureToken || 'TOKEN-VERIFICADO'}<br />
                      FECHA: {currentReport.workerSignedAt}
                    </div>
                  ) : (
                    '[Firma del Responsable Evaluado]'
                  )}
                </div>
                <p className="font-bold text-slate-900">{currentReport.workerName}</p>
                <p className="text-[11px] text-slate-600">
                  {currentReport.workerPosition} — {currentReport.sstRoleTitle}
                </p>
              </div>

              <div className="space-y-1">
                <div className="border-b border-slate-400 pb-6 text-center text-slate-400 italic">
                  {currentReport.reviewerSignedAt ? (
                    <div className="text-emerald-700 font-mono text-[10px] font-bold not-italic">
                      VALIDADO POR RESPONSABLE DEL SG-SST<br />
                      TOKEN: {currentReport.reviewerSignatureToken || 'TOKEN-APROBADO'}<br />
                      FECHA: {currentReport.reviewerSignedAt}
                    </div>
                  ) : (
                    '[Firma de Validación Responsable del SG-SST]'
                  )}
                </div>
                <p className="font-bold text-slate-900">
                  {currentReport.reviewerName ||
                    sstResponsible?.fullName ||
                    sstResponsible?.managerName ||
                    'Responsable del SG-SST'}
                </p>
                <p className="text-[11px] text-slate-600">
                  {currentReport.reviewerPosition || 'Responsable del SG-SST'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* VISTA DE IMPRESIÓN / GENERACIÓN DE PDF: INFORME CONSOLIDADO */}
      {/* ============================================================== */}
      <div
        className={`hidden ${
          printMode === 'CONSOLIDATED' ? 'print:block' : ''
        } p-8 max-w-4xl mx-auto bg-white text-slate-900 font-sans`}
      >
        <div className="space-y-6">
          <div className="border border-slate-300 p-4 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-4">
              <CompanyDocumentLogo showCompanyName={false} align="left" size="md" />
              <div>
                <h1 className="font-black text-sm uppercase tracking-tight">
                  {organization.name}
                </h1>
                <p className="text-[10px] text-slate-600 font-mono">NIT: {organization.nit}</p>
                <p className="text-[10px] text-slate-600">
                  Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST)
                </p>
              </div>
            </div>

            <div className="text-right text-[10px] font-mono border-l pl-4 border-slate-200">
              <p>
                <strong>CÓDIGO:</strong>{' '}
                {latestConsolidated?.code || `IF-SGSST-GEN-${accountabilityState.currentPeriod}`}
              </p>
              <p>
                <strong>VIGENCIA:</strong> {accountabilityState.currentPeriod}
              </p>
              <p>
                <strong>CUMPLIMIENTO GLOBAL:</strong> {globalKpis.avgCompliance}%
              </p>
            </div>
          </div>

          <div className="text-center py-2 border-b border-slate-300">
            <h2 className="text-base font-black uppercase text-slate-900">
              INFORME CONSOLIDADO ANUAL DE RENDICIÓN DE CUENTAS DEL SG-SST
            </h2>
            <p className="text-[11px] text-slate-600">
              Decreto 1072 de 2015, Artículo 2.2.4.6.8, Numeral 3 — Resolución 0312 de 2019 (Estándar 2.3.1)
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-1">
              1. RESULTADOS DE CUMPLIMIENTO POR RESPONSABLE Y CARGO (VIGENCIA {accountabilityState.currentPeriod})
            </h3>
            <table className="w-full text-left text-[10px] border border-slate-300">
              <thead className="bg-slate-100 font-bold border-b border-slate-300">
                <tr>
                  <th className="p-1.5">Responsable</th>
                  <th className="p-1.5">Cargo / Rol en SST</th>
                  <th className="p-1.5 text-center">Cumplidas</th>
                  <th className="p-1.5 text-center">Parcial</th>
                  <th className="p-1.5 text-center">No Cumple</th>
                  <th className="p-1.5 text-center">Evidencias</th>
                  <th className="p-1.5 text-center">% Cumplimiento</th>
                  <th className="p-1.5 text-center">Estado / Verificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {periodReports.map(r => {
                  const m = calculateChecklistMetrics(r.checklistItems);
                  return (
                    <tr key={r.id}>
                      <td className="p-1.5 font-bold">{r.workerName}</td>
                      <td className="p-1.5">
                        {r.workerPosition} ({r.sstRoleTitle})
                      </td>
                      <td className="p-1.5 text-center font-mono">{m.fulfilledCount}</td>
                      <td className="p-1.5 text-center font-mono">{m.partialCount}</td>
                      <td className="p-1.5 text-center font-mono">{m.notFulfilledCount}</td>
                      <td className="p-1.5 text-center font-mono">{m.evidenceCount}</td>
                      <td className="p-1.5 text-center font-mono font-bold">
                        {m.compliancePercentage}%
                      </td>
                      <td className="p-1.5 text-center">
                        {r.status} {r.reviewedAt ? `(${r.reviewedAt.substring(0, 10)})` : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-1">
              2. SEGUIMIENTO DE RESPONSABILIDADES PENDIENTES (PARCIAL / NO CUMPLIDO)
            </h3>
            {allPendingFollowUpItems.length === 0 ? (
              <p className="text-[11px] text-slate-700 bg-slate-50 p-2.5 rounded border border-slate-200">
                El 100% de las responsabilidades evaluadas registran cumplimiento sin pendientes abiertos.
              </p>
            ) : (
              <ul className="list-disc pl-5 space-y-1 text-[11px] text-slate-700">
                {allPendingFollowUpItems.map(({ report, item }) => (
                  <li key={`${report.id}-${item.id}`}>
                    <strong>{report.workerName} ({report.workerPosition})</strong> — [{item.code} -{' '}
                    {getComplianceStatusLabel(item.complianceStatus)}] {item.responsibilityText}.{' '}
                    <em>Justificación:</em> {item.observations || 'Sin comentario'}.{' '}
                    {item.pendingActionPlan ? `Compromiso: ${item.pendingActionPlan}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-300 text-xs">
            <div className="text-center space-y-1">
              <div className="border-b border-slate-400 pb-6 text-emerald-700 font-mono text-[10px] font-bold">
                VALIDADO POR RESPONSABLE DEL SG-SST
              </div>
              <p className="font-bold text-slate-900">
                {sstResponsible?.fullName || 'Responsable del SG-SST'}
              </p>
              <p className="text-[11px] text-slate-600">Responsable del SG-SST</p>
            </div>

            <div className="text-center space-y-1">
              <div className="border-b border-slate-400 pb-6 text-emerald-700 font-mono text-[10px] font-bold">
                APROBADO POR REPRESENTANTE LEGAL
              </div>
              <p className="font-bold text-slate-900">
                {latestConsolidated?.managerName ||
                  sstResponsible?.managerName ||
                  'Representante Legal'}
              </p>
              <p className="text-[11px] text-slate-600">Representante Legal / Alta Dirección</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
