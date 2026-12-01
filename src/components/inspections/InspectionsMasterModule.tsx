// src/components/inspections/InspectionsMasterModule.tsx
// Módulo Maestro de Inspecciones de Seguridad, Salud y Ambiente de Trabajo
// Totalmente independiente del módulo Activos
// AGAE SOLUTIONS

'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  ClipboardCheck,
  Plus,
  Search,
  Filter,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Camera,
  Users,
  Building2,
  ShieldAlert,
  ArrowRight,
  Eye,
  FileText,
  Printer,
  Sparkles,
  ChevronRight,
  Check,
  X,
  SlidersHorizontal,
  Layers,
  Wrench,
  Car,
  Flame,
  Zap,
  HardHat,
  Share2,
  Boxes,
  FlaskConical,
  Trees,
  Cross,
  DoorOpen,
  Monitor,
  Smartphone,
  Laptop,
  CheckSquare,
  ChevronDown,
  Trash2,
  Copy,
  Edit3,
  ExternalLink,
  ChevronLeft,
  Upload,
  Image as ImageIcon,
  QrCode,
  MapPin,
  PenTool,
  RefreshCw,
  Cloud
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  InspectionTemplate,
  InspectionRecord,
  InspectionExecutionItem,
  InspectionTemplateCategory,
  InspectionSystemType,
  InspectionPeriodicity,
  ChecklistResponse,
  FindingCriticality,
  INSPECTION_CATEGORIES_CONFIG
} from '@/types/inspections';
import {
  INITIAL_INSPECTION_TEMPLATES,
  INITIAL_INSPECTION_RECORDS
} from '@/lib/inspections-library-mock';
import {
  getStoredInspectionRecords,
  getStoredInspectionTemplates,
  saveStoredInspectionRecord,
  pushScheduledInspectionToServer,
  syncInspectionsWithServer,
  completeInspectionAndInjectFindings,
  syncInspectionRecordsToCoreState
} from '@/lib/inspections-storage';
import { InspectionTemplateDesignerModal } from './InspectionTemplateDesignerModal';
import { InspectionDetailReportModal } from './InspectionDetailReportModal';
import { compressImageFile } from '@/lib/image-compressor';
import { saveSingleAgendaEvent, getColombiaNow, extractTimeFromText } from '@/lib/user-agenda-storage';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';

type InspectionMasterTab =
  | 'OVERVIEW'        // Vista general
  | 'SCHEDULE'        // Programación
  | 'EXECUTE'         // Ejecutar inspección
  | 'TEMPLATES'       // Biblioteca de plantillas
  | 'HISTORY'         // Mis inspecciones
  | 'INDICATORS';     // Indicadores

export const InspectionsMasterModule: React.FC = () => {
  const {
    organization,
    tasks,
    acpmActions,
    setActiveTab,
    showNotification,
    addTask,
    addAnnualPlanActivity,
    linkModuleActivityToAnnualPlan,
    syncModuleExecutionToAnnualPlan
  } = useApp();

  const { user } = useAuth();
  const { defaultSstLeader, defaultCopasstRep } = useMasterWorkerDefaults();
  const userName = user?.nombre || defaultSstLeader || 'Responsable SST';
  const userRole = user?.cargo || 'Profesional SST';

  // 1. Navigation State
  const [activeTab, setActiveMasterTab] = useState<InspectionMasterTab>('OVERVIEW');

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
        if (data.code === 'FT-SGSST-INS-009' || (data.targetTab === 'inspecciones' && data.subView === 'TEMPLATES')) {
          setActiveMasterTab('TEMPLATES');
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

  // 2. Persistent Templates State
  const TEMPLATES_KEY = 'agae_inspection_templates_v2';
  const [templates, setTemplates] = useState<InspectionTemplate[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(TEMPLATES_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_INSPECTION_TEMPLATES;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
      } catch (e) {
        console.error(e);
      }
    }
  }, [templates]);

  // 3. Persistent Inspection Records State
  const RECORDS_KEY = 'agae_inspection_records_v2';
  const [records, setRecords] = useState<InspectionRecord[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const isCleanEnv = localStorage.getItem('agae_is_clean_client_env') === 'true';
        const saved = localStorage.getItem(RECORDS_KEY);
        if (saved !== null) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) return parsed;
        }
        if (isCleanEnv) return [];
      } catch (e) {
        console.error(e);
      }
    }
    return INITIAL_INSPECTION_RECORDS;
  });

  useEffect(() => {
    const handleInspectionsUpdate = () => {
      try {
        const isCleanEnv = localStorage.getItem('agae_is_clean_client_env') === 'true';
        const saved = localStorage.getItem(RECORDS_KEY);
        if (saved !== null) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setRecords(parsed);
            return;
          }
        }
        if (isCleanEnv) {
          setRecords([]);
        }
      } catch (e) {}
    };

    window.addEventListener('agae-inspections-updated', handleInspectionsUpdate);
    window.addEventListener('storage', handleInspectionsUpdate);
    return () => {
      window.removeEventListener('agae-inspections-updated', handleInspectionsUpdate);
      window.removeEventListener('storage', handleInspectionsUpdate);
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
        window.dispatchEvent(new CustomEvent('agae-inspections-updated', { detail: records }));
      } catch (e) {
        console.error(e);
      }
    }
  }, [records]);

  // Reconciliar inspecciones programadas en Tareas (si fueron creadas y no estaban en records)
  useEffect(() => {
    if (!Array.isArray(tasks) || tasks.length === 0) return;
    const inspTasks = tasks.filter(
      t =>
        t.type === 'INSPECCION' &&
        !t.id?.startsWith('task-00') &&
        !t.id?.startsWith('task-onb-')
    );
    if (inspTasks.length === 0) return;

    setRecords(prev => {
      let added = false;
      const next = [...prev];
      inspTasks.forEach((t, idx) => {
        const recId = t.linkedId || `rec-ins-task-${t.id}`;
        const exists = next.some(
          r =>
            r.id === recId ||
            (r.scheduledDate === t.dueDate &&
              (t.title || '').toLowerCase().includes((r.templateName || '').toLowerCase()))
        );
        if (!exists) {
          const cleanName = t.title
            .replace(/^Inspección Programada:\s*/i, '')
            .replace(/\s*\(\d{2}:\d{2}\)\s*$/, '')
            .trim();
          const matchedTpl =
            templates.find(tp => (tp.name || '').toLowerCase() === cleanName.toLowerCase()) ||
            templates[0];
          if (matchedTpl) {
            added = true;
            next.unshift({
              id: recId,
              code: `INS-${new Date().getFullYear()}-${String(next.length + idx + 1).padStart(4, '0')}`,
              templateId: matchedTpl.id,
              templateName: cleanName || matchedTpl.name,
              category: matchedTpl.category,
              system: matchedTpl.system,
              status: t.status === 'COMPLETADA' ? 'REALIZADA' : 'PROGRAMADA',
              scheduledDate: t.dueDate,
              areaLocation: `${t.siteName || 'Sede Principal'} - Instalaciones Generales`,
              inspectorSst: t.responsible || userName,
              items: matchedTpl.sections.flatMap(sec =>
                sec.criteria.map(c => ({
                  criterionId: c.id,
                  section: sec.name,
                  sectionName: sec.name,
                  code: c.code,
                  criterionCode: c.code,
                  question: c.question,
                  response: 'PENDIENTE',
                  criticality: c.criticality
                }))
              ),
              totalCriteria: matchedTpl.criteriaCount,
              conformingCount: 0,
              nonConformingCount: 0,
              notApplicableCount: 0,
              complianceScore: 0,
              findingsCount: 0,
              criticalFindings: 0,
              highFindings: 0,
              mediumFindings: 0,
              lowFindings: 0,
              acpmActionsGenerated: 0,
              createdAt: t.dueDate,
              updatedAt: t.dueDate,
              ...(extractTimeFromText(t.title) ? { scheduledTime: extractTimeFromText(t.title) } : {})
            } as any);
          }
        }
      });
      return added ? next : prev;
    });
  }, [tasks, templates, userName]);

  const [highlightedInspectionId, setHighlightedInspectionId] = useState<string | null>(null);

  // 4. Designer Modal State
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<InspectionTemplate | null>(null);
  const [designerMode, setDesignerMode] = useState<'CREATE' | 'EDIT' | 'DUPLICATE' | 'VERSION'>('CREATE');

  // 5. Report Detail Modal State
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<InspectionRecord | null>(null);

  // 6. Active Execution State
  const [executingTemplate, setExecutingTemplate] = useState<InspectionTemplate | null>(null);
  const [executingRecordId, setExecutingRecordId] = useState<string | null>(null);
  const [executionArea, setExecutionArea] = useState('Área de Producción - Nave Principal');
  const [executionOptionalAsset, setExecutionOptionalAsset] = useState('');
  const [executionResponses, setExecutionResponses] = useState<
    Record<
      string,
      {
        response: ChecklistResponse;
        observations?: string;
        photoUrl?: string;
        findingCriticality?: FindingCriticality;
        generatedAcpm?: boolean;
      }
    >
  >({});
  const [executionStepSection, setExecutionStepSection] = useState(0);
  const [executionViewMode, setExecutionViewMode] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');

  const handleExecutionPhotoUpload = (critId: string, file: File) => {
    compressImageFile(file, 1200, 1200, 0.75)
      .then(dataUrl => {
        setExecutionResponses(prev => ({
          ...prev,
          [critId]: {
            ...prev[critId],
            photoUrl: dataUrl
          }
        }));
        showNotification('Fotografía adjuntada con éxito', 'success');
      })
      .catch(() => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setExecutionResponses(prev => ({
              ...prev,
              [critId]: {
                ...prev[critId],
                photoUrl: reader.result as string
              }
            }));
            showNotification('Fotografía adjuntada', 'success');
          }
        };
        reader.readAsDataURL(file);
      });
  };

  // Schedule Modal State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleTemplateId, setScheduleTemplateId] = useState<string>('');
  const [scheduleTitle, setScheduleTitle] = useState<string>('');
  const [scheduleSite, setScheduleSite] = useState<string>('Sede Principal');
  const [scheduleArea, setScheduleArea] = useState<string>('');
  const [scheduleDate, setScheduleDate] = useState<string>(() => {
    return getColombiaNow().dateStr;
  });
  const [scheduleTime, setScheduleTime] = useState<string>('08:30');
  const [schedulePeriodicity, setSchedulePeriodicity] = useState<InspectionPeriodicity>('MENSUAL');
  const [scheduleInspector, setScheduleInspector] = useState<string>(defaultSstLeader);
  const [scheduleCopasst, setScheduleCopasst] = useState<string>(defaultCopasstRep);
  const [scheduleLinkToPat, setScheduleLinkToPat] = useState<boolean>(true);
  const [scheduleLinkToCalendar, setScheduleLinkToCalendar] = useState<boolean>(true);

  // Mobile execution QR modal state
  const [mobileExecutionModalRecord, setMobileExecutionModalRecord] = useState<InspectionRecord | null>(null);
  const [mobileQrDataUrl, setMobileQrDataUrl] = useState<string>('');
  const [mobileCopiedFeedback, setMobileCopiedFeedback] = useState<boolean>(false);

  // Cloud & Mobile Live Synchronization States
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [manualSyncModalOpen, setManualSyncModalOpen] = useState<boolean>(false);
  const [manualSyncCodeInput, setManualSyncCodeInput] = useState<string>('');

  const triggerCloudSync = async (silent: boolean = false) => {
    setIsSyncing(true);
    try {
      const res = await syncInspectionsWithServer();
      if (res.updated) {
        setRecords(res.records);
        if (!silent) {
          showNotification(`✓ Sincronización exitosa: ${res.count} inspección(es) actualizada(s) desde el celular.`, 'success');
        }
      } else if (!silent) {
        showNotification('✓ Inspecciones al día con la nube DonWeb.', 'info');
      }
    } catch {
      if (!silent) {
        showNotification('No se pudo conectar con el servidor de sincronización.', 'warning');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  // Listen to mobile inspection events across tabs and mobile devices
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Sincronización inicial con la nube DonWeb
    triggerCloudSync(true);

    const handleUpdated = (e: any) => {
      const rec = e.detail;
      if (rec) {
        setRecords(prev => {
          const idx = prev.findIndex(r => r.id === rec.id || r.code === rec.code);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = rec;
            return next;
          }
          return [rec, ...prev];
        });
      }
    };

    const handleCompleted = (e: any) => {
      const { record: rec } = e.detail || {};
      if (rec) {
        setRecords(prev => {
          const idx = prev.findIndex(r => r.id === rec.id || r.code === rec.code);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = rec;
            return next;
          }
          return [rec, ...prev];
        });
        showNotification(`✓ Inspección ${rec.code} completada desde dispositivo móvil (${rec.complianceScore}% conforme).`, 'success');
      }
    };

    const handleSyncCompleted = (e: any) => {
      const synced = e.detail?.records;
      if (Array.isArray(synced)) {
        setRecords(synced);
      }
    };

    window.addEventListener('agae-inspection-updated', handleUpdated);
    window.addEventListener('agae-inspection-completed', handleCompleted);
    window.addEventListener('agae-inspections-sync-completed', handleSyncCompleted);

    // Polling en segundo plano cada 6 segundos para detectar cuando el celular termina la inspección
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && !document.hidden) {
        syncInspectionsWithServer().then(res => {
          if (res.updated) {
            setRecords(res.records);
            showNotification(`✓ Inspección en celular detectada y cargada en la plataforma.`, 'success');
          }
        }).catch(() => {});
      }
    }, 6000);

    return () => {
      window.removeEventListener('agae-inspection-updated', handleUpdated);
      window.removeEventListener('agae-inspection-completed', handleCompleted);
      window.removeEventListener('agae-inspections-sync-completed', handleSyncCompleted);
      clearInterval(pollInterval);
    };
  }, []);

  // Polling intensivo mientras el modal QR esté abierto en pantalla (cada 2.5 seg)
  useEffect(() => {
    if (!mobileExecutionModalRecord) return;
    let cancelled = false;

    const interval = setInterval(async () => {
      try {
        const res = await syncInspectionsWithServer();
        if (cancelled) return;
        if (res.updated) {
          setRecords(res.records);
        }
        const updated = res.records.find(
          r => r.id === mobileExecutionModalRecord.id || r.code === mobileExecutionModalRecord.code
        );
        if (updated && updated.status === 'REALIZADA') {
          setMobileExecutionModalRecord(updated);
          const execDate = updated.executionDate || getColombiaNow().dateStr;
          const execMonth = Math.max(1, Math.min(12, parseInt(execDate.split('-')[1] || '1', 10) || 1));
          syncModuleExecutionToAnnualPlan({
            originId: updated.id,
            originCode: updated.code,
            category: 'INSPECCIONES_SEGURIDAD',
            moduleCode: 'INSPECTIONS',
            titleMatch: updated.templateName,
            executionDate: execDate,
            targetMonth: execMonth,
            targetStatus: 'EJECUTADA_PENDIENTE_VERIFICACION',
            responsibleName: updated.inspectorSst,
            evidenceFileName: `Informe_Inspeccion_${updated.code}.pdf`,
            description: `Inspección ${updated.code} (${updated.templateName}) ejecutada con ${updated.complianceScore}% de conformidad.`
          });
          const nextCreated = scheduleNextRecurringInspection(updated);
          if (nextCreated) {
            showNotification(
              `🎉 ¡Inspección ${updated.code} finalizada en celular! Próxima (${updated.periodicity}) programada para ${nextCreated.scheduledDate}.`,
              'success'
            );
          } else {
            showNotification(`🎉 ¡Inspección ${updated.code} finalizada en celular y sincronizada en vivo!`, 'success');
          }
        }
      } catch {}
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [mobileExecutionModalRecord]);

  const handleProcessManualSyncCode = (codeStr: string) => {
    try {
      const clean = codeStr.trim().replace(/^AGAE-SYNC:/, '');
      const json = decodeURIComponent(escape(atob(clean)));
      const payload = JSON.parse(json);
      if (!payload.r || !payload.r.id) {
        showNotification('Código de sincronización inválido', 'warning');
        return;
      }
      const r = payload.r;
      const completedRecord: InspectionRecord = {
        id: r.id,
        code: r.c,
        templateId: r.t,
        templateName: r.tn || 'Inspección Móvil',
        category: r.cat || 'INSTALACIONES_LOCATIVAS',
        system: r.sys || 'SG_SST',
        status: 'REALIZADA',
        scheduledDate: r.ed || new Date().toISOString().substring(0, 10),
        executionDate: r.ed || new Date().toISOString().substring(0, 10),
        areaLocation: r.ar || 'Instalaciones',
        inspectorSst: r.in || 'Inspector SST',
        items: [],
        totalCriteria: (r.co || 0) + (r.nc || 0) + (r.na || 0),
        conformingCount: r.co || 0,
        nonConformingCount: r.nc || 0,
        notApplicableCount: r.na || 0,
        complianceScore: r.s || 0,
        findingsCount: r.nc || 0,
        criticalFindings: r.cf || 0,
        highFindings: r.hf || 0,
        mediumFindings: r.mf || 0,
        lowFindings: r.lf || 0,
        acpmActionsGenerated: (r.cf || 0) + (r.hf || 0) > 0 ? 1 : 0,
        signatures: r.sg || { sstSigned: true, copasstSigned: false, supervisorSigned: false },
        generalObservations: r.ob,
        createdAt: r.ed || new Date().toISOString().substring(0, 10),
        updatedAt: new Date().toISOString().substring(0, 10)
      };

      const findings = (payload.f || []).map((f: any) => ({
        id: `find-ins-${Date.now()}-${f.c}`,
        code: f.c,
        title: f.t,
        originModule: 'SST' as const,
        originType: 'INSPECTION' as const,
        originDetail: `Inspección ${r.c}`,
        siteName: r.ar,
        processName: 'Inspecciones Técnicas',
        severity: f.s === 'CRITICA' ? 'CRITICA' : f.s === 'ALTO' ? 'MAYOR' : 'MENOR',
        description: f.d,
        reportedBy: r.in,
        createdAt: f.dt,
        status: 'ABIERTO' as const,
        legalCriterion: 'Decreto 1072/15',
        photos: []
      }));

      completeInspectionAndInjectFindings(completedRecord, findings);
      const manualExecDate = completedRecord.executionDate || getColombiaNow().dateStr;
      const manualExecMonth = Math.max(1, Math.min(12, parseInt(manualExecDate.split('-')[1] || '1', 10) || 1));
      syncModuleExecutionToAnnualPlan({
        originId: completedRecord.id,
        originCode: completedRecord.code,
        category: 'INSPECCIONES_SEGURIDAD',
        moduleCode: 'INSPECTIONS',
        titleMatch: completedRecord.templateName,
        executionDate: manualExecDate,
        targetMonth: manualExecMonth,
        targetStatus: 'EJECUTADA_PENDIENTE_VERIFICACION',
        responsibleName: completedRecord.inspectorSst,
        evidenceFileName: `Informe_Inspeccion_${completedRecord.code}.pdf`,
        description: `Inspección ${completedRecord.code} (${completedRecord.templateName}) ejecutada con ${completedRecord.complianceScore}% de conformidad.`
      });
      setRecords(prev => {
        const idx = prev.findIndex(item => item.id === completedRecord.id || item.code === completedRecord.code);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = completedRecord;
          return next;
        }
        return [completedRecord, ...prev];
      });
      showNotification(`✓ ¡Inspección ${completedRecord.code} cargada exitosamente en la plataforma!`, 'success');
      setManualSyncModalOpen(false);
      setManualSyncCodeInput('');
      if (mobileExecutionModalRecord) {
        setMobileExecutionModalRecord(null);
      }
    } catch {
      showNotification('Error al descifrar el código de sincronización. Verifica que esté completo.', 'warning');
    }
  };

  const openScheduleModal = (templateId?: string) => {
    const tpl = templateId ? templates.find(t => t.id === templateId) : templates[0];
    if (tpl) {
      setScheduleTemplateId(tpl.id);
      setScheduleTitle(tpl.name);
      setSchedulePeriodicity(tpl.defaultPeriodicity || 'MENSUAL');
      setScheduleInspector(tpl.defaultResponsible || userName || 'Ing. Marcela Rincón (SST)');
    }
    const defaultSite = organization?.sites?.[0]?.name || 'Sede Principal';
    setScheduleSite(defaultSite);
    setScheduleArea('Área Operativa / Planta');
    setIsScheduleModalOpen(true);
  };

  const [patLinkConfig, setPatLinkConfig] = useState(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'MENSUAL',
      targetGoal: 'Cumplimiento >= 85% y cierre de hallazgos en ACPM'
    })
  );

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const tpl = templates.find(t => t.id === scheduleTemplateId) || templates[0];
    if (!tpl) {
      showNotification('Seleccione una plantilla válida', 'warning');
      return;
    }

    if (!scheduleDate) {
      showNotification('Ingrese la fecha programada', 'warning');
      return;
    }

    const nextNum = records.length + 1;
    const newCode = `INS-2026-${String(nextNum).padStart(4, '0')}`;
    const newRecordId = `rec-ins-${Date.now()}`;
    const fullArea = `${scheduleSite} - ${scheduleArea.trim() || 'Instalaciones Generales'}`;

    const newRecord: InspectionRecord = {
      id: newRecordId,
      code: newCode,
      templateId: tpl.id,
      templateName: scheduleTitle.trim() || tpl.name,
      category: tpl.category,
      system: tpl.system,
      status: 'PROGRAMADA',
      scheduledDate: scheduleDate,
      periodicity: schedulePeriodicity,
      tenantId: organization?.nit || undefined,
      templateSnapshot: tpl,
      areaLocation: fullArea,
      inspectorSst: scheduleInspector.trim() || 'Ing. Marcela Rincón (SST)',
      inspectorCopasst: scheduleCopasst.trim() || undefined,
      items: tpl.sections.flatMap(sec =>
        sec.criteria.map(c => ({
          criterionId: c.id,
          section: sec.name,
          sectionName: sec.name,
          code: c.code,
          criterionCode: c.code,
          question: c.question,
          response: 'PENDIENTE',
          criticality: c.criticality
        }))
      ),
      totalCriteria: tpl.criteriaCount,
      conformingCount: 0,
      nonConformingCount: 0,
      notApplicableCount: 0,
      complianceScore: 0,
      findingsCount: 0,
      criticalFindings: 0,
      highFindings: 0,
      mediumFindings: 0,
      lowFindings: 0,
      acpmActionsGenerated: 0,
      createdAt: getColombiaNow().dateStr,
      updatedAt: getColombiaNow().dateStr,
      ...(scheduleTime ? { scheduledTime: scheduleTime } : {})
    } as InspectionRecord;

    setRecords(prev => [newRecord, ...prev]);
    saveStoredInspectionRecord(newRecord);
    pushScheduledInspectionToServer(newRecord).catch(() => {});

    // 1. Vincular al Calendario / Agenda de actividades con alarma real 15m antes (Hora Colombia)
    if (scheduleLinkToCalendar) {
      saveSingleAgendaEvent({
        id: `evt-ins-${newRecord.id}`,
        title: `Inspección Programada: ${newRecord.templateName}`,
        description: `Inspección técnica (${newRecord.code}) en ${fullArea}. Inspector: ${newRecord.inspectorSst}.`,
        eventType: 'VISITA',
        date: scheduleDate,
        startTime: scheduleTime || '08:30',
        location: fullArea,
        responsibleName: newRecord.inspectorSst,
        participants: newRecord.inspectorCopasst
          ? `${newRecord.inspectorSst}, ${newRecord.inspectorCopasst}`
          : newRecord.inspectorSst,
        priority: 'ALTA',
        status: 'PROGRAMADA',
        alarmSetting: '15_MIN',
        linkedModule: 'INSPECCIONES',
        linkedId: newRecord.id,
        createdAt: new Date().toISOString()
      });

      if (addTask) {
        addTask({
          title: `Inspección Programada: ${newRecord.templateName} (${scheduleTime})`,
          module: 'SST',
          type: 'INSPECCION',
          dueDate: scheduleDate,
          responsible: newRecord.inspectorSst,
          priority: 'ALTA',
          status: 'PENDIENTE',
          siteName: scheduleSite,
          linkedId: newRecord.id,
          linkedSubTab: 'EXECUTE'
        });
      }
    }

    // 2. Vincular al Plan Anual de Trabajo (PAT) mediante el integrador inteligente
    if (patLinkConfig.enabled && linkModuleActivityToAnnualPlan) {
      linkModuleActivityToAnnualPlan({
        config: {
          ...patLinkConfig,
          startDate: scheduleDate || patLinkConfig.startDate,
          responsibleName: patLinkConfig.responsibleName || newRecord.inspectorSst
        },
        title: `Inspección de Seguridad: ${newRecord.templateName}`,
        description: `Inspección técnica programada en ${fullArea} (${scheduleTime || '08:30'}). Inspector: ${newRecord.inspectorSst}.`,
        objective: `Identificar desviaciones y verificar condiciones subestándar en ${fullArea} según Decreto 1072/15 y Res. 0312/19.`,
        category: 'INSPECCIONES_SEGURIDAD',
        legalBasis: 'Decreto 1072/15 Art. 2.2.4.6.24 y Res. 0312/19 Estándar 4.2.3',
        expectedEvidences: `Informe de inspección ${newRecord.code} firmado con registro fotográfico`,
        originRecordId: newRecord.id,
        originRecordCode: newRecord.code,
        linkedModule: {
          code: 'INSPECTIONS',
          label: 'Inspecciones Planeadas (4.2.3)'
        }
      });
    }

    showNotification(
      `✓ Inspección ${newCode} programada para el ${scheduleDate} (${scheduleTime}) y conectada al Plan Anual y Calendario.`,
      'success'
    );

    setIsScheduleModalOpen(false);
    setActiveMasterTab('SCHEDULE');
  };

  const openMobileExecutionModal = (rec: InspectionRecord) => {
    const matchedTemplate =
      rec.templateSnapshot ||
      templates.find(
        t =>
          t.id === rec.templateId ||
          t.code === rec.templateId ||
          (rec.templateName && t.name.toLowerCase().trim() === rec.templateName.toLowerCase().trim())
      );
    const enrichedRecord: InspectionRecord = {
      ...rec,
      tenantId: rec.tenantId || organization?.nit || undefined,
      ...(matchedTemplate ? { templateSnapshot: matchedTemplate } : {})
    };
    setMobileExecutionModalRecord(enrichedRecord);
    saveStoredInspectionRecord(enrichedRecord);
    pushScheduledInspectionToServer(enrichedRecord).catch(() => {});
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const params = new URLSearchParams({
      id: enrichedRecord.id,
      templateId: enrichedRecord.templateId,
      code: enrichedRecord.code,
      area: enrichedRecord.areaLocation || '',
      inspector: enrichedRecord.inspectorSst || '',
      date: enrichedRecord.scheduledDate || '',
      tplName: enrichedRecord.templateName || '',
      ...(organization?.nit ? { tenant: organization.nit } : {})
    });
    const mobileUrl = `${origin}/ejecutar-inspeccion/?${params.toString()}`;
    QRCode.toDataURL(mobileUrl, {
      width: 380,
      margin: 2,
      color: { dark: '#090d16', light: '#ffffff' },
      errorCorrectionLevel: 'H'
    })
      .then(url => setMobileQrDataUrl(url))
      .catch(err => console.error(err));
  };

  // 7. Filters
  const [templateSearchQuery, setTemplateSearchQuery] = useState('');
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<string>('ALL');
  const [templateSystemFilter, setTemplateSystemFilter] = useState<string>('ALL');

  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>('ALL');

  // 8. New Inspection Dropdown in Header
  const [showNewInspectionMenu, setShowNewInspectionMenu] = useState(false);

  // 9. Quick Preview Modal for Templates
  const [previewTemplate, setPreviewTemplate] = useState<InspectionTemplate | null>(null);

  // --- Dynamic Computations for Inspections KPIs and Charts ---
  const kpiStats = useMemo(() => {
    const total = records.length;
    const scheduled = records.filter(r => r.status === 'PROGRAMADA').length;
    const completed = records.filter(r => r.status === 'REALIZADA').length;
    const inProgress = records.filter(r => r.status === 'EN_EJECUCION').length;
    const overdue = records.filter(r => r.status === 'VENCIDA').length;

    const evaluable = scheduled + completed + overdue;
    const compliancePct = evaluable > 0 ? Math.round((completed / evaluable) * 100) : (completed > 0 ? 100 : 0);
    const withFindings = records.filter(r => (r.findingsCount || 0) > 0).length;
    const acpmGenerated = records.reduce((acc, r) => acc + (r.acpmActionsGenerated || 0), 0);

    // Donut percentages
    const pctCompleted = total > 0 ? Math.round((completed / total) * 100) : 0;
    const pctScheduled = total > 0 ? Math.round((scheduled / total) * 100) : 0;
    const pctInProgress = total > 0 ? Math.round((inProgress / total) * 100) : 0;
    const pctOverdue = total > 0 ? Math.max(0, 100 - (pctCompleted + pctScheduled + pctInProgress)) : 0;

    // Findings count by criticality
    let critCount = 0;
    let highCount = 0;
    let medCount = 0;
    let lowCount = 0;

    records.forEach(r => {
      critCount += r.criticalFindings || 0;
      highCount += r.highFindings || 0;
      medCount += r.mediumFindings || 0;
      lowCount += r.lowFindings || 0;
    });

    const totalFindings = critCount + highCount + medCount + lowCount;
    const maxCrit = Math.max(critCount, highCount, medCount, lowCount, 1);

    // Inspections by type / template category
    const catLabels: Record<string, string> = {
      SEGURIDAD_GENERAL: 'Orden y aseo / General',
      EQUIPOS_EMERGENCIA: 'Extintores y emergencias',
      EPP: 'EPP',
      INSTALACIONES_ELECTRICAS: 'Instalaciones eléctricas',
      MAQUINAS_HERRAMIENTAS: 'Maquinaria y equipos',
      ALMACENAMIENTO: 'Almacenamiento y bodegas',
      SUSTANCIAS_QUIMICAS: 'Sustancias químicas',
      VEHICULOS: 'Vehículos (PESV)',
      CONDICIONES_AMBIENTALES: 'Ambientales',
      BOTIQUINES: 'Botiquines',
      RUTAS_EVACUACION: 'Rutas de evacuación',
      ERGONOMIA: 'Puestos y ergonomía'
    };

    const typeCounts: Record<string, number> = {};
    records.forEach(r => {
      const catKey = r.category || 'SEGURIDAD_GENERAL';
      typeCounts[catKey] = (typeCounts[catKey] || 0) + 1;
    });

    const typeEntries = Object.entries(typeCounts).map(([cat, count]) => ({
      label: catLabels[cat] || cat,
      count
    }));

    typeEntries.sort((a, b) => b.count - a.count);
    const topTypes = typeEntries.length > 0 ? typeEntries.slice(0, 6) : [
      { label: 'Seguridad general', count: 0 },
      { label: 'Extintores', count: 0 },
      { label: 'EPP', count: 0 }
    ];
    const maxTypeCount = Math.max(...topTypes.map(t => t.count), 1);
    const typeBars = topTypes.map(t => ({
      label: t.label,
      count: t.count,
      pct: `${Math.max(8, Math.round((t.count / maxTypeCount) * 100))}%`
    }));

    // Average compliance among completed records
    const completedRecords = records.filter(r => r.status === 'REALIZADA');
    const avgScore = completedRecords.length > 0
      ? (completedRecords.reduce((acc, r) => acc + (r.complianceScore || 0), 0) / completedRecords.length).toFixed(1)
      : '0.0';

    // ACPM follow up
    const acpmEfficacy = acpmGenerated > 0 ? '100.0' : '0.0';

    return {
      total,
      scheduled,
      completed,
      inProgress,
      overdue,
      compliancePct,
      withFindings,
      acpmGenerated,
      totalFindings,
      pctCompleted,
      pctScheduled,
      pctInProgress,
      pctOverdue,
      critCount,
      highCount,
      medCount,
      lowCount,
      barCritHeight: `${critCount > 0 ? Math.max(15, Math.round((critCount / maxCrit) * 85)) : 8}%`,
      barHighHeight: `${highCount > 0 ? Math.max(15, Math.round((highCount / maxCrit) * 85)) : 8}%`,
      barMedHeight: `${medCount > 0 ? Math.max(15, Math.round((medCount / maxCrit) * 85)) : 8}%`,
      barLowHeight: `${lowCount > 0 ? Math.max(15, Math.round((lowCount / maxCrit) * 85)) : 8}%`,
      typeBars,
      avgScore,
      acpmEfficacy
    };
  }, [records]);

  // --- Handlers ---
  const handleStartExecutionFromTemplate = (tpl: InspectionTemplate) => {
    setExecutingTemplate(tpl);
    setExecutingRecordId(null);
    setExecutionArea('Área de Producción - Nave Principal');
    setExecutionOptionalAsset('');
    setExecutionStepSection(0);

    // Initialize all criteria as CONFORME by default or PENDIENTE
    const initialResponses: Record<string, any> = {};
    tpl.sections.forEach(sec => {
      sec.criteria.forEach(c => {
        initialResponses[c.id] = {
          response: 'CONFORME',
          observations: '',
          findingCriticality: c.criticality,
          generatedAcpm: false
        };
      });
    });
    setExecutionResponses(initialResponses);
    setActiveMasterTab('EXECUTE');
    showNotification(`Iniciando ejecución de: ${tpl.name}`, 'info');
  };

  const handleStartExecutionFromRecord = (record: InspectionRecord) => {
    const tpl = templates.find(t => t.id === record.templateId) || templates[0];
    setExecutingTemplate(tpl);
    setExecutingRecordId(record.id);
    setExecutionArea(record.areaLocation);
    setExecutionOptionalAsset(record.optionalAssetTag || '');
    setExecutionStepSection(0);

    const responses: Record<string, any> = {};
    if (record.items && record.items.length > 0) {
      record.items.forEach(item => {
        responses[item.criterionId] = {
          response: item.response,
          observations: item.observations || '',
          findingCriticality: item.findingCriticality || 'MEDIO',
          generatedAcpm: !!item.generatedAcpmCode
        };
      });
    } else {
      tpl.sections.forEach(sec => {
        sec.criteria.forEach(c => {
          responses[c.id] = {
            response: 'CONFORME',
            observations: '',
            findingCriticality: c.criticality,
            generatedAcpm: false
          };
        });
      });
    }
    setExecutionResponses(responses);
    setActiveMasterTab('EXECUTE');
    showNotification(`Continuando inspección ${record.code}`, 'info');
  };

  // Navegación directa desde la campanita de notificaciones o ventana de alerta 15m hacia la inspección pendiente
  useEffect(() => {
    const focusInspection = (targetRef?: string | null, openExecute?: boolean) => {
      if (!targetRef) {
        setActiveMasterTab('SCHEDULE');
        return;
      }
      const cleanRef = targetRef.replace(/^task-/, '').replace(/^insp-notif-/, '').replace(/^agenda-/, '');
      const matched =
        records.find(
          r =>
            r.id === cleanRef ||
            r.id === targetRef ||
            r.code === cleanRef ||
            r.scheduledDate === cleanRef ||
            (cleanRef.length > 4 && (r.templateName || '').toLowerCase().includes(cleanRef.toLowerCase()))
        ) || records.find(r => r.status === 'PROGRAMADA' || r.status === 'EN_EJECUCION');

      if (matched) {
        if (matched.status === 'REALIZADA') {
          setActiveMasterTab('HISTORY');
          setSelectedRecordForDetail(matched);
        } else if (openExecute) {
          handleStartExecutionFromRecord(matched);
        } else {
          setActiveMasterTab('SCHEDULE');
          setHighlightedInspectionId(matched.id);
          setTimeout(() => {
            const el = document.getElementById(`insp-card-${matched.id}`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 150);
        }
      } else {
        setActiveMasterTab('SCHEDULE');
      }
    };

    if (typeof window !== 'undefined') {
      const storedTarget = sessionStorage.getItem('agae_target_inspection_id');
      const storedExec = sessionStorage.getItem('agae_target_inspection_execute') === 'true';
      if (storedTarget) {
        sessionStorage.removeItem('agae_target_inspection_id');
        sessionStorage.removeItem('agae_target_inspection_execute');
        focusInspection(storedTarget, storedExec);
      }
    }

    const handleCustomTarget = (e: Event) => {
      const custom = e as CustomEvent<{ id?: string; openExecute?: boolean }>;
      focusInspection(custom.detail?.id || sessionStorage.getItem('agae_target_inspection_id'), custom.detail?.openExecute);
      sessionStorage.removeItem('agae_target_inspection_id');
      sessionStorage.removeItem('agae_target_inspection_execute');
    };

    window.addEventListener('agae-target-inspection', handleCustomTarget);
    return () => window.removeEventListener('agae-target-inspection', handleCustomTarget);
  }, [records]);

  const handleSaveDraftExecution = () => {
    if (!executingTemplate) return;
    showNotification('Borrador de inspección guardado localmente', 'success');
  };

  // Calcular la siguiente fecha programada según la periodicidad (Mensual, Trimestral, Semestral, Anual, etc.)
  const computeNextScheduledDate = (baseDateStr: string, periodicity?: InspectionPeriodicity): string | null => {
    if (!periodicity || periodicity === 'POR_DEMANDA') return null;
    const clean = (baseDateStr || '').slice(0, 10);
    const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const nowCol = getColombiaNow().dateStr;
    const refParts = match ? match : nowCol.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!refParts) return null;

    const year = Number(refParts[1]);
    const month = Number(refParts[2]) - 1;
    const day = Number(refParts[3]);
    const d = new Date(Date.UTC(year, month, day));

    const addMonthsSafe = (monthsToAdd: number) => {
      const targetMonthIndex = month + monthsToAdd;
      const targetYear = year + Math.floor(targetMonthIndex / 12);
      const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
      const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
      const clampedDay = Math.min(day, lastDayOfTargetMonth);
      return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
    };

    switch (periodicity) {
      case 'DIARIA':
        d.setUTCDate(d.getUTCDate() + 1);
        return d.toISOString().slice(0, 10);
      case 'SEMANAL':
        d.setUTCDate(d.getUTCDate() + 7);
        return d.toISOString().slice(0, 10);
      case 'QUINCENAL':
        d.setUTCDate(d.getUTCDate() + 15);
        return d.toISOString().slice(0, 10);
      case 'MENSUAL':
        return addMonthsSafe(1);
      case 'BIMENSUAL':
      case 'BIMESTRAL':
        return addMonthsSafe(2);
      case 'TRIMESTRAL':
        return addMonthsSafe(3);
      case 'SEMESTRAL':
        return addMonthsSafe(6);
      case 'ANUAL':
        return addMonthsSafe(12);
      default:
        return null;
    }
  };

  // Reprogramar automáticamente la siguiente ocurrencia al ejecutar una inspección periódica
  const scheduleNextRecurringInspection = (
    executedRecord: InspectionRecord,
    tplOverride?: InspectionTemplate | null
  ): InspectionRecord | null => {
    const matchedTemplate = tplOverride || templates.find(t => t.id === executedRecord.templateId) || null;
    const periodicity: InspectionPeriodicity | undefined =
      executedRecord.periodicity || matchedTemplate?.defaultPeriodicity;

    const baseDate = executedRecord.scheduledDate || executedRecord.executionDate || getColombiaNow().dateStr;
    const nextDate = computeNextScheduledDate(baseDate, periodicity);
    if (!nextDate) return null;

    const alreadyScheduled = records.some(
      r =>
        r.id !== executedRecord.id &&
        (r.status === 'PROGRAMADA' || r.status === 'EN_EJECUCION') &&
        r.templateId === executedRecord.templateId &&
        r.areaLocation === executedRecord.areaLocation &&
        r.scheduledDate === nextDate
    );
    if (alreadyScheduled) return null;

    const nextSeq = records.length + 2;
    const yearPrefix = nextDate.slice(0, 4) || String(new Date().getFullYear());
    const nextCode = `INS-${yearPrefix}-${String(nextSeq).padStart(4, '0')}`;
    const nextId = `rec-ins-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const freshItems: InspectionExecutionItem[] = matchedTemplate
      ? matchedTemplate.sections.flatMap(sec =>
          sec.criteria.map(c => ({
            criterionId: c.id,
            section: sec.name,
            sectionName: sec.name,
            code: c.code,
            criterionCode: c.code,
            question: c.question,
            response: 'PENDIENTE',
            criticality: c.criticality
          }))
        )
      : (executedRecord.items || []).map(it => ({
          ...it,
          response: 'PENDIENTE',
          observations: undefined,
          photos: [],
          photoUrl: undefined,
          immediateAction: undefined,
          generatedFindingId: undefined,
          generatedAcpmCode: undefined
        }));

    const nextRecord: InspectionRecord = {
      id: nextId,
      code: nextCode,
      templateId: executedRecord.templateId,
      templateName: executedRecord.templateName,
      category: executedRecord.category,
      system: executedRecord.system,
      status: 'PROGRAMADA',
      scheduledDate: nextDate,
      scheduledTime: executedRecord.scheduledTime || '08:30',
      periodicity,
      areaLocation: executedRecord.areaLocation,
      optionalAssetTag: executedRecord.optionalAssetTag,
      inspectorSst: executedRecord.inspectorSst,
      inspectorCopasst: executedRecord.inspectorCopasst,
      inspectorSupervisor: executedRecord.inspectorSupervisor,
      items: freshItems,
      totalCriteria: executedRecord.totalCriteria || freshItems.length,
      conformingCount: 0,
      nonConformingCount: 0,
      notApplicableCount: 0,
      complianceScore: 0,
      findingsCount: 0,
      criticalFindings: 0,
      highFindings: 0,
      mediumFindings: 0,
      lowFindings: 0,
      acpmActionsGenerated: 0,
      createdAt: getColombiaNow().dateStr,
      updatedAt: getColombiaNow().dateStr
    };

    setRecords(prev => {
      const exists = prev.some(
        r =>
          (r.status === 'PROGRAMADA' || r.status === 'EN_EJECUCION') &&
          r.templateId === nextRecord.templateId &&
          r.areaLocation === nextRecord.areaLocation &&
          r.scheduledDate === nextRecord.scheduledDate
      );
      return exists ? prev : [nextRecord, ...prev];
    });

    saveStoredInspectionRecord(nextRecord);
    pushScheduledInspectionToServer(nextRecord).catch(() => {});

    saveSingleAgendaEvent({
      id: `evt-ins-${nextRecord.id}`,
      title: `Inspección Programada (${periodicity}): ${nextRecord.templateName}`,
      description: `Próxima inspección periódica (${nextRecord.code}) en ${nextRecord.areaLocation}. Inspector: ${nextRecord.inspectorSst}.`,
      eventType: 'VISITA',
      date: nextDate,
      startTime: nextRecord.scheduledTime || '08:30',
      location: nextRecord.areaLocation,
      responsibleName: nextRecord.inspectorSst,
      participants: nextRecord.inspectorCopasst
        ? `${nextRecord.inspectorSst}, ${nextRecord.inspectorCopasst}`
        : nextRecord.inspectorSst,
      priority: 'ALTA',
      status: 'PROGRAMADA',
      alarmSetting: '15_MIN',
      linkedModule: 'INSPECCIONES',
      linkedId: nextRecord.id,
      createdAt: new Date().toISOString()
    });

    if (addTask) {
      addTask({
        title: `Inspección Programada (${periodicity}): ${nextRecord.templateName}`,
        module: 'SST',
        type: 'INSPECCION',
        dueDate: nextDate,
        responsible: nextRecord.inspectorSst,
        priority: 'ALTA',
        status: 'PENDIENTE',
        siteName: nextRecord.areaLocation.split(' - ')[0] || 'Sede Principal',
        linkedId: nextRecord.id,
        linkedSubTab: 'EXECUTE'
      });
    }

    return nextRecord;
  };

  const handleFinalizeExecution = () => {
    if (!executingTemplate) return;

    // Compile items
    let conforming = 0;
    let nonConforming = 0;
    let notApplicable = 0;
    let criticalFindings = 0;
    let highFindings = 0;
    let mediumFindings = 0;
    let lowFindings = 0;
    let acpmCount = 0;

    const items: any[] = [];

    executingTemplate.sections.forEach(sec => {
      sec.criteria.forEach(c => {
        const resp = executionResponses[c.id] || { response: 'CONFORME' };
        if (resp.response === 'CONFORME') conforming++;
        else if (resp.response === 'NO_CONFORME') {
          nonConforming++;
          const crit = resp.findingCriticality || c.criticality;
          if (crit === 'CRITICO') criticalFindings++;
          else if (crit === 'ALTO') highFindings++;
          else if (crit === 'MEDIO') mediumFindings++;
          else lowFindings++;

          if (resp.generatedAcpm) {
            acpmCount++;
          }
        } else if (resp.response === 'NO_APLICA') {
          notApplicable++;
        }

        items.push({
          criterionId: c.id,
          section: sec.name,
          code: c.code,
          question: c.question,
          response: resp.response,
          observations: resp.observations,
          photos: resp.photoUrl ? [resp.photoUrl] : [],
          photoUrl: resp.photoUrl,
          findingCriticality: resp.findingCriticality || c.criticality,
          generatedAcpmCode: resp.generatedAcpm ? `ACPM-INS-${Math.floor(100 + Math.random() * 900)}` : undefined
        });
      });
    });

    const total = conforming + nonConforming;
    const score = total > 0 ? Math.round((conforming / total) * 100) : 100;
    const findingsTotal = nonConforming;

    const existingScheduled = executingRecordId
      ? records.find(r => r.id === executingRecordId)
      : undefined;
    const effectivePeriodicity =
      existingScheduled?.periodicity || executingTemplate.defaultPeriodicity || 'MENSUAL';

    const newRecord: InspectionRecord = {
      id: executingRecordId || `ins-rec-${Date.now()}`,
      code: existingScheduled?.code || `INS-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      templateId: executingTemplate.id,
      templateName: executingTemplate.name,
      category: executingTemplate.category,
      system: executingTemplate.system,
      status: findingsTotal > 0 ? 'REALIZADA' : 'REALIZADA',
      scheduledDate: existingScheduled?.scheduledDate || new Date().toISOString().split('T')[0],
      scheduledTime: existingScheduled?.scheduledTime,
      periodicity: effectivePeriodicity,
      executionDate: new Date().toISOString().split('T')[0],
      areaLocation: executionArea,
      optionalAssetTag: executionOptionalAsset || undefined,
      inspectorSst: userName,
      inspectorCopasst: 'Representante COPASST',
      inspectorSupervisor: 'Supervisor de Área',
      items,
      totalCriteria: executingTemplate.criteriaCount,
      conformingCount: conforming,
      nonConformingCount: nonConforming,
      notApplicableCount: notApplicable,
      complianceScore: score,
      findingsCount: findingsTotal,
      criticalFindings,
      highFindings,
      mediumFindings,
      lowFindings,
      acpmActionsGenerated: acpmCount,
      signatures: { sstSigned: true, copasstSigned: true, supervisorSigned: true },
      generalObservations: `Inspección ejecutada con éxito. Cumplimiento del ${score}% con ${findingsTotal} hallazgos registrados.`,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0]
    };

    setRecords(prev => {
      const exists = prev.some(r => r.id === newRecord.id);
      return exists ? prev.map(r => (r.id === newRecord.id ? newRecord : r)) : [newRecord, ...prev];
    });

    // Guardar en almacenamiento e inyectar automáticamente hallazgos y acciones en Matriz ACPM
    completeInspectionAndInjectFindings(newRecord);
    syncInspectionRecordsToCoreState();

    // Sincronizar ejecución con el mes correspondiente en el Plan de Trabajo Anual (PAT) para validación
    const execDateStr = newRecord.executionDate || getColombiaNow().dateStr;
    const execMonthNum = Math.max(1, Math.min(12, parseInt(execDateStr.split('-')[1] || '1', 10) || 1));
    syncModuleExecutionToAnnualPlan({
      originId: newRecord.id,
      originCode: newRecord.code,
      category: 'INSPECCIONES_SEGURIDAD',
      moduleCode: 'INSPECTIONS',
      titleMatch: newRecord.templateName,
      executionDate: execDateStr,
      targetMonth: execMonthNum,
      targetStatus: 'EJECUTADA_PENDIENTE_VERIFICACION',
      responsibleName: newRecord.inspectorSst,
      evidenceFileName: `Informe_Inspeccion_${newRecord.code}.pdf`,
      description: `Inspección ${newRecord.code} (${newRecord.templateName}) ejecutada con ${score}% de conformidad (${findingsTotal} hallazgos).`
    });

    // Si tiene periodicidad recurrente (Mensual, Trimestral, Semestral, etc.), programar automáticamente la siguiente fecha
    const nextScheduled = scheduleNextRecurringInspection(newRecord, executingTemplate);

    showNotification(
      nextScheduled
        ? `Inspección ${newRecord.code} finalizada (${score}%). Se programó automáticamente la siguiente (${effectivePeriodicity}) para el ${nextScheduled.scheduledDate}.`
        : `Inspección ${newRecord.code} finalizada con éxito (${score}% de conformidad, ${findingsTotal} hallazgos)`,
      'success'
    );
    setSelectedRecordForDetail(newRecord);
    setActiveMasterTab('HISTORY');
  };

  // Template Save / Duplicate / Versioning
  const handleSaveTemplate = (savedTemplate: InspectionTemplate) => {
    setTemplates(prev => {
      const exists = prev.some(t => t.id === savedTemplate.id);
      return exists ? prev.map(t => (t.id === savedTemplate.id ? savedTemplate : t)) : [savedTemplate, ...prev];
    });
    showNotification(`Plantilla "${savedTemplate.name}" guardada con éxito`, 'success');
  };

  const handleDuplicateTemplate = (tpl: InspectionTemplate) => {
    setEditingTemplate(tpl);
    setDesignerMode('DUPLICATE');
    setIsDesignerOpen(true);
  };

  const handleVersionTemplate = (tpl: InspectionTemplate) => {
    setEditingTemplate(tpl);
    setDesignerMode('VERSION');
    setIsDesignerOpen(true);
  };

  const handleDeleteTemplate = (id: string) => {
    if (confirm('¿Está seguro de eliminar esta plantilla de inspección?')) {
      setTemplates(prev => prev.filter(t => t.id !== id));
      showNotification('Plantilla eliminada de la biblioteca', 'info');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      {/* ---------------------------------------------------------------- */}
      {/* 1. Header con Título, Subtítulo y Acción Principal               */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0 shadow-2xs">
            <ClipboardCheck className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black tracking-tight text-slate-900">
                Programa de Inspecciones de Seguridad
              </h1>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                Estándar 4.2.4 • Dec. 1072 Art. 2.2.4.6.24
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Inspecciones sistemáticas a instalaciones, maquinaria, equipos y elementos de emergencia con participación del COPASST
            </p>
          </div>
        </div>

        {/* Right Actions: Sincronizar Celular + Nueva Inspección */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => triggerCloudSync(false)}
            disabled={isSyncing}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100/90 text-teal-800 text-xs font-bold transition-all shadow-2xs hover:shadow-xs"
            title="Sincronizar en tiempo real las inspecciones realizadas desde el celular en campo"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-600 ${isSyncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sincronizar Celular</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowNewInspectionMenu(!showNewInspectionMenu)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs hover:shadow transition-all shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ Nueva inspección</span>
              <ChevronDown className="w-3.5 h-3.5 ml-1" />
            </button>

          {showNewInspectionMenu && (
            <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-white border border-slate-200 shadow-xl p-1.5 z-40 text-xs animate-in fade-in">
              <button
                onClick={() => {
                  setShowNewInspectionMenu(false);
                  setActiveMasterTab('TEMPLATES');
                }}
                className="w-full text-left px-3 py-2 rounded-lg font-bold text-slate-800 hover:bg-teal-50 hover:text-teal-900 flex items-center gap-2 transition-colors"
              >
                <Layers className="w-4 h-4 text-teal-600" />
                <span>Ejecutar desde plantilla</span>
              </button>

              <button
                onClick={() => {
                  setShowNewInspectionMenu(false);
                  setEditingTemplate(null);
                  setDesignerMode('CREATE');
                  setIsDesignerOpen(true);
                }}
                className="w-full text-left px-3 py-2 rounded-lg font-bold text-slate-800 hover:bg-teal-50 hover:text-teal-900 flex items-center gap-2 transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4 text-teal-600" />
                <span>Crear nueva plantilla</span>
              </button>

              <button
                onClick={() => {
                  setShowNewInspectionMenu(false);
                  openScheduleModal();
                }}
                className="w-full text-left px-3 py-2 rounded-lg font-bold text-slate-800 hover:bg-teal-50 hover:text-teal-900 flex items-center gap-2 transition-colors"
              >
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Programar en cronograma</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>

      {/* ---------------------------------------------------------------- */}
      {/* 2. Barra de Pestañas de Navegación                              */}
      {/* ---------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        {[
          { key: 'OVERVIEW', label: 'Vista general', icon: Layers },
          { key: 'SCHEDULE', label: 'Programación', icon: Calendar },
          { key: 'TEMPLATES', label: 'Biblioteca de plantillas', icon: Boxes },
          { key: 'HISTORY', label: 'Mis inspecciones', icon: FileText },
          { key: 'INDICATORS', label: 'Indicadores', icon: SlidersHorizontal }
        ].map(tab => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveMasterTab(tab.key as InspectionMasterTab)}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-2 transition-all ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <IconComp className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.key === 'TEMPLATES' && (
                <span className="text-[10px] bg-teal-100/30 px-1.5 py-0.2 rounded-full">
                  {templates.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* 3. VISTA 1: VISTA GENERAL (Dashboard Principal con 5 KPIs y Gráficos) */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === 'OVERVIEW' && (
        <div className="space-y-6 animate-in fade-in">
          {/* 3.1 5 Tarjetas KPI Superiores */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {/* KPI 1: Programadas */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Programadas</span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {kpiStats.scheduled}
                </span>
                <span className="text-[11px] text-slate-400 font-medium block mt-1">Este mes</span>
              </div>
            </div>

            {/* KPI 2: Realizadas */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Realizadas</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {kpiStats.completed}
                </span>
                <span className="text-[11px] text-emerald-600 font-bold block mt-1">
                  {kpiStats.compliancePct}% de cumplimiento
                </span>
              </div>
            </div>

            {/* KPI 3: En ejecución */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">En ejecución</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {kpiStats.inProgress}
                </span>
                <span className="text-[11px] text-amber-700 font-semibold block mt-1">
                  Inspecciones activas
                </span>
              </div>
            </div>

            {/* KPI 4: Con hallazgos */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Con hallazgos</span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {kpiStats.withFindings}
                </span>
                <span className="text-[11px] text-rose-600 font-semibold block mt-1">
                  Requieren gestión
                </span>
              </div>
            </div>

            {/* KPI 5: Acciones generadas */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Acciones generadas</span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {kpiStats.acpmGenerated}
                </span>
                <span className="text-[11px] text-purple-700 font-semibold block mt-1">
                  En el módulo ACPM
                </span>
              </div>
            </div>
          </div>

          {/* 3.2 Gráficos Estadísticos (3 Donas / Barras según Mockup) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Gráfico 1: Estado de las inspecciones (Dona Dinámica) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-slate-800">Estado de las inspecciones</h3>
                <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  En tiempo real
                </span>
              </div>

              <div className="flex items-center justify-center gap-6 my-auto py-2">
                {/* SVG Donut */}
                <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#f1f5f9" strokeWidth="4.5" />
                    {kpiStats.pctCompleted > 0 && (
                      <circle
                        cx="18"
                        cy="18"
                        r="15.9155"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="4.5"
                        strokeDasharray={`${kpiStats.pctCompleted} ${100 - kpiStats.pctCompleted}`}
                        strokeDashoffset="0"
                      />
                    )}
                    {kpiStats.pctScheduled > 0 && (
                      <circle
                        cx="18"
                        cy="18"
                        r="15.9155"
                        fill="none"
                        stroke="#0284c7"
                        strokeWidth="4.5"
                        strokeDasharray={`${kpiStats.pctScheduled} ${100 - kpiStats.pctScheduled}`}
                        strokeDashoffset={-kpiStats.pctCompleted}
                      />
                    )}
                    {kpiStats.pctInProgress > 0 && (
                      <circle
                        cx="18"
                        cy="18"
                        r="15.9155"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="4.5"
                        strokeDasharray={`${kpiStats.pctInProgress} ${100 - kpiStats.pctInProgress}`}
                        strokeDashoffset={-(kpiStats.pctCompleted + kpiStats.pctScheduled)}
                      />
                    )}
                    {kpiStats.pctOverdue > 0 && (
                      <circle
                        cx="18"
                        cy="18"
                        r="15.9155"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="4.5"
                        strokeDasharray={`${kpiStats.pctOverdue} ${100 - kpiStats.pctOverdue}`}
                        strokeDashoffset={-(kpiStats.pctCompleted + kpiStats.pctScheduled + kpiStats.pctInProgress)}
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-lg font-black text-slate-900 leading-none">{kpiStats.total}</span>
                    <span className="text-[9px] text-slate-500 font-semibold mt-0.5">Inspecciones</span>
                  </div>
                </div>

                {/* Legend list */}
                <div className="space-y-1.5 text-[11px] font-medium text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] shrink-0" />
                    <span className="text-slate-700">Realizadas</span>
                    <span className="text-slate-400 font-mono text-[10px]">{kpiStats.completed} ({kpiStats.pctCompleted}%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0284c7] shrink-0" />
                    <span className="text-slate-700">Programadas</span>
                    <span className="text-slate-400 font-mono text-[10px]">{kpiStats.scheduled} ({kpiStats.pctScheduled}%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] shrink-0" />
                    <span className="text-slate-700">En ejecución</span>
                    <span className="text-slate-400 font-mono text-[10px]">{kpiStats.inProgress} ({kpiStats.pctInProgress}%)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] shrink-0" />
                    <span className="text-slate-700">Vencidas</span>
                    <span className="text-slate-400 font-mono text-[10px]">{kpiStats.overdue} ({kpiStats.pctOverdue}%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Gráfico 2: Hallazgos por nivel de criticidad (Barras Dinámicas) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-800">Hallazgos por nivel de criticidad</h3>
                <span className="text-[10px] text-slate-400 font-semibold bg-slate-50 px-2 py-0.5 rounded border">
                  Total: {kpiStats.totalFindings} hallazgos
                </span>
              </div>

              <div className="h-36 flex items-end justify-between gap-4 pt-6 px-4">
                {/* Bar 1: Críticos */}
                <div className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{kpiStats.critCount}</span>
                  <div className="w-full bg-[#ef4444] rounded-t-lg transition-all duration-500 hover:opacity-90" style={{ height: kpiStats.barCritHeight }} />
                  <span className="text-[10px] font-semibold text-slate-500 text-center">Críticos</span>
                </div>

                {/* Bar 2: Altos */}
                <div className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{kpiStats.highCount}</span>
                  <div className="w-full bg-[#f97316] rounded-t-lg transition-all duration-500 hover:opacity-90" style={{ height: kpiStats.barHighHeight }} />
                  <span className="text-[10px] font-semibold text-slate-500 text-center">Altos</span>
                </div>

                {/* Bar 3: Medios */}
                <div className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{kpiStats.medCount}</span>
                  <div className="w-full bg-[#eab308] rounded-t-lg transition-all duration-500 hover:opacity-90" style={{ height: kpiStats.barMedHeight }} />
                  <span className="text-[10px] font-semibold text-slate-500 text-center">Medios</span>
                </div>

                {/* Bar 4: Bajos */}
                <div className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-700">{kpiStats.lowCount}</span>
                  <div className="w-full bg-[#10b981] rounded-t-lg transition-all duration-500 hover:opacity-90" style={{ height: kpiStats.barLowHeight }} />
                  <span className="text-[10px] font-semibold text-slate-500 text-center">Bajos</span>
                </div>
              </div>
            </div>

            {/* Gráfico 3: Inspecciones por tipo (Barras Horizontales Dinámicas) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-800">Inspecciones por tipo</h3>
                <span className="text-[10px] text-slate-400 font-semibold bg-slate-50 px-2 py-0.5 rounded border">
                  Top categorías
                </span>
              </div>

              <div className="space-y-2.5 my-auto">
                {kpiStats.typeBars.map(item => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-slate-700 truncate max-w-[170px]">{item.label}</span>
                      <span className="font-bold text-slate-900">{item.count}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0094b6] rounded-full transition-all duration-500" style={{ width: item.pct }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3.3 Tabla Rápida de Inspecciones Recientes / Prioritarias */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-800">Inspecciones Recientes y Prioritarias</h3>
                <p className="text-[11px] text-slate-500">Últimas verificaciones registradas en el sistema</p>
              </div>
              <button
                onClick={() => setActiveMasterTab('HISTORY')}
                className="text-xs text-teal-700 font-bold hover:underline flex items-center gap-1"
              >
                <span>Ver todas</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Código</th>
                    <th className="py-3 px-4">Plantilla / Tipo</th>
                    <th className="py-3 px-4">Ubicación / Área</th>
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Inspector</th>
                    <th className="py-3 px-4 text-center">Cumplimiento</th>
                    <th className="py-3 px-4 text-center">Hallazgos</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {records.slice(0, 6).map(rec => (
                    <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-teal-700">{rec.code}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{rec.templateName}</td>
                      <td className="py-3 px-4 text-slate-600">{rec.areaLocation}</td>
                      <td className="py-3 px-4 text-slate-500">{rec.executionDate || rec.scheduledDate}</td>
                      <td className="py-3 px-4 text-slate-600">{rec.inspectorSst}</td>
                      <td className="py-3 px-4 text-center font-bold">
                        {rec.status === 'REALIZADA' ? `${rec.complianceScore}%` : '-'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {rec.findingsCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            {rec.findingsCount} hallazgos
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.status === 'REALIZADA'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : rec.status === 'EN_EJECUCION'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : rec.status === 'VENCIDA'
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-blue-50 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {rec.status === 'REALIZADA' ? (
                          <button
                            onClick={() => setSelectedRecordForDetail(rec)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-teal-400 text-teal-700 font-bold text-[11px] shadow-2xs"
                          >
                            Ver reporte
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartExecutionFromRecord(rec)}
                            className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] shadow-2xs"
                          >
                            Ejecutar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* 4. VISTA 2: PROGRAMACIÓN (Cronograma Mensual / Periódico)        */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === 'SCHEDULE' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-5 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal-600" />
                <span>Cronograma y Programación de Inspecciones</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Periodicidad, frentes de trabajo y asignación de responsables para verificación en campo.
              </p>
            </div>
          </div>

          {/* Cards of Scheduled Inspections */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {records
              .filter(r => r.status === 'PROGRAMADA' || r.status === 'VENCIDA' || r.status === 'EN_EJECUCION')
              .map(item => (
                <div
                  key={item.id}
                  id={`insp-card-${item.id}`}
                  className={`p-4 rounded-2xl border transition-all space-y-3 flex flex-col justify-between ${
                    highlightedInspectionId === item.id
                      ? 'border-teal-500 ring-2 ring-teal-500/40 bg-teal-50/30 shadow-md'
                      : 'border-slate-200 hover:border-teal-300 bg-white hover:shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border">
                          {item.code}
                        </span>
                        {item.periodicity && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                            {item.periodicity}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          item.status === 'VENCIDA'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : item.status === 'EN_EJECUCION'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-blue-50 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 leading-snug">{item.templateName}</h4>

                    <div className="mt-2 space-y-1 text-[11px] text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{item.areaLocation}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Fecha: {item.scheduledDate}
                          {(item as any).scheduledTime ? ` • ${(item as any).scheduledTime} (Col)` : ''}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Inspector: {item.inspectorSst}</span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      onClick={() => openMobileExecutionModal(item)}
                      className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1 transition-colors"
                      title="Generar código QR y enlace para ejecutar desde el celular"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>📱 Celular / QR</span>
                    </button>
                    <button
                      onClick={() => handleStartExecutionFromRecord(item)}
                      className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1 transition-colors shadow-2xs"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Ejecutar (PC)</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* 5. VISTA 3: EJECUCIÓN ACTIVA DE INSPECCIÓN                       */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === 'EXECUTE' && executingTemplate && (
        <div className="space-y-4 animate-in fade-in">
          <div className="space-y-4">
            {/* Execution Top Bar Controls */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setExecutingTemplate(null);
                    setActiveMasterTab('TEMPLATES');
                  }}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
                  title="Volver a plantillas"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>{executingTemplate.name}</span>
                      <span className="text-[10px] bg-teal-50 text-teal-800 font-bold px-2 py-0.2 rounded border border-teal-200">
                        {executingTemplate.version}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                      <span>Ubicación: <strong className="text-slate-700">{executionArea}</strong></span>
                      {executionOptionalAsset && <span>• Ref: {executionOptionalAsset}</span>}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {/* Botón para pasar la inspección al celular y recorrer la planta */}
                  <button
                    onClick={() => {
                      let recToPass: InspectionRecord | undefined = executingRecordId
                        ? records.find(r => r.id === executingRecordId)
                        : undefined;

                      if (!recToPass && executingTemplate) {
                        const nextNum = records.length + 1;
                        const newCode = `INS-2026-${String(nextNum).padStart(4, '0')}`;
                        const newId = `rec-ins-${Date.now()}`;
                        recToPass = {
                          id: newId,
                          code: newCode,
                          templateId: executingTemplate.id,
                          templateName: executingTemplate.name,
                          category: executingTemplate.category,
                          system: executingTemplate.system,
                          status: 'EN_EJECUCION',
                          scheduledDate: new Date().toISOString().substring(0, 10),
                          areaLocation: executionArea || 'Planta Principal',
                          inspectorSst: userName || 'Inspector SST',
                          items: executingTemplate.sections.flatMap(sec =>
                            sec.criteria.map(c => ({
                              criterionId: c.id,
                              section: sec.name,
                              sectionName: sec.name,
                              code: c.code,
                              criterionCode: c.code,
                              question: c.question,
                              response: 'PENDIENTE',
                              criticality: c.criticality
                            }))
                          ),
                          totalCriteria: executingTemplate.criteriaCount,
                          conformingCount: 0,
                          nonConformingCount: 0,
                          notApplicableCount: 0,
                          complianceScore: 0,
                          findingsCount: 0,
                          criticalFindings: 0,
                          highFindings: 0,
                          mediumFindings: 0,
                          lowFindings: 0,
                          acpmActionsGenerated: 0,
                          createdAt: new Date().toISOString().substring(0, 10),
                          updatedAt: new Date().toISOString().substring(0, 10)
                        };
                        setRecords(prev => [recToPass!, ...prev]);
                        saveStoredInspectionRecord(recToPass!);
                        setExecutingRecordId(newId);
                      }

                      if (recToPass) {
                        openMobileExecutionModal(recToPass);
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-2xs"
                    title="Escanear QR para ejecutar caminando con el celular"
                  >
                    <QrCode className="w-3.5 h-3.5 text-teal-700" />
                    <span>📱 Pasar al Celular (QR)</span>
                  </button>

                  {/* View Mode Toggle: Desktop / Tablet vs Mobile Simulator */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs">
                    <button
                      onClick={() => setExecutionViewMode('DESKTOP')}
                      className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                        executionViewMode === 'DESKTOP'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Vista ampliada para computador y tablet"
                    >
                      <Laptop className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Desktop</span>
                    </button>
                    <button
                      onClick={() => setExecutionViewMode('MOBILE')}
                      className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 transition-all ${
                        executionViewMode === 'MOBILE'
                          ? 'bg-white text-teal-800 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title="Simulador para celular / smartphone táctil"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Móvil</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Dynamic View rendering: Mobile Simulator vs Standard Desktop */}
              {executionViewMode === 'MOBILE' ? (
                /* SMARTPHONE SIMULATOR FRAME (Exact to the screenshot!) */
                <div className="flex justify-center py-4">
                  <div className="w-[380px] max-w-full bg-slate-900 rounded-[48px] p-3.5 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-700 relative">
                    {/* Speaker & Dynamic Island */}
                    <div className="w-28 h-5 bg-black rounded-full mx-auto mb-2 flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full bg-slate-900/80 mr-3" />
                      <div className="w-2 h-2 rounded-full bg-blue-950/60" />
                    </div>

                    {/* Smartphone Screen Canvas */}
                    <div className="bg-white rounded-[36px] overflow-hidden text-slate-900 flex flex-col h-[680px]">
                      {/* App Header inside Phone */}
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setActiveMasterTab('OVERVIEW')}
                            className="text-slate-600 font-bold text-xs"
                          >
                            ←
                          </button>
                          <span className="font-bold text-xs text-slate-900">Ejecutar inspección</span>
                        </div>
                        <button
                          onClick={handleSaveDraftExecution}
                          className="text-[11px] text-teal-700 font-bold hover:underline"
                        >
                          Guardar
                        </button>
                      </div>

                      {/* Phone Body */}
                      <div className="p-4 overflow-y-auto flex-1 space-y-4 text-xs">
                        {/* Title banner */}
                        <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-2xl flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                            <ClipboardCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-900 text-xs leading-tight">
                              {executingTemplate.name}
                            </h4>
                            <p className="text-[10px] text-slate-500 mt-0.5">{executionArea}</p>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        {(() => {
                          const totalCrits = executingTemplate.criteriaCount;
                          const answered = Object.values(executionResponses).filter(
                            (r: any) => r.response && r.response !== 'PENDIENTE'
                          ).length;
                          const pct = totalCrits > 0 ? Math.round((answered / totalCrits) * 100) : 0;
                          return (
                            <div className="space-y-1">
                              <div className="flex justify-between text-[11px] font-bold">
                                <span className="text-teal-700">
                                  {answered} de {totalCrits} criterios
                                </span>
                                <span className="text-slate-500">{pct}%</span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })()}

                        {/* Current Section & Questions */}
                        {executingTemplate.sections[executionStepSection] && (
                          <div className="space-y-3.5">
                            <h5 className="font-black text-slate-900 text-xs border-b pb-1">
                              {executingTemplate.sections[executionStepSection].name}
                            </h5>

                            <div className="space-y-4">
                              {executingTemplate.sections[executionStepSection].criteria.map(crit => {
                                const currentResp = executionResponses[crit.id]?.response || 'CONFORME';
                                const obs = executionResponses[crit.id]?.observations || '';
                                const isNonConforming = currentResp === 'NO_CONFORME';

                                return (
                                  <div
                                    key={crit.id}
                                    className={`p-3 rounded-2xl border transition-all space-y-2.5 ${
                                      isNonConforming
                                        ? 'bg-rose-50/30 border-rose-300'
                                        : 'bg-white border-slate-200'
                                    }`}
                                  >
                                    <div className="flex items-start gap-2">
                                      <span className="font-mono text-[10px] font-bold bg-slate-100 px-1.5 py-0.2 rounded text-slate-700 shrink-0">
                                        {crit.code}
                                      </span>
                                      <p className="font-bold text-xs text-slate-800 leading-snug">
                                        {crit.question}
                                      </p>
                                    </div>

                                    {/* 3 Radio options */}
                                    <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                                      {[
                                        { val: 'CONFORME', label: 'Conforme', color: 'emerald' },
                                        { val: 'NO_CONFORME', label: 'No conforme', color: 'rose' },
                                        { val: 'NO_APLICA', label: 'No aplica', color: 'slate' }
                                      ].map(opt => (
                                        <button
                                          key={opt.val}
                                          type="button"
                                          onClick={() => {
                                            setExecutionResponses(prev => ({
                                              ...prev,
                                              [crit.id]: {
                                                ...prev[crit.id],
                                                response: opt.val as ChecklistResponse
                                              }
                                            }));
                                          }}
                                          className={`py-1.5 px-2 rounded-xl font-bold border text-center transition-all ${
                                            currentResp === opt.val
                                              ? opt.val === 'CONFORME'
                                                ? 'bg-emerald-500 text-white border-emerald-600 shadow-2xs'
                                                : opt.val === 'NO_CONFORME'
                                                ? 'bg-rose-500 text-white border-rose-600 shadow-2xs'
                                                : 'bg-slate-600 text-white border-slate-700 shadow-2xs'
                                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                          }`}
                                        >
                                          {opt.label}
                                        </button>
                                      ))}
                                    </div>

                                    {/* Comentarios field */}
                                    <div>
                                      <label className="text-[10px] font-bold text-slate-500 block mb-0.5">
                                        Comentarios:
                                      </label>
                                      <input
                                        type="text"
                                        value={obs}
                                        onChange={e => {
                                          const val = e.target.value;
                                          setExecutionResponses(prev => ({
                                            ...prev,
                                            [crit.id]: {
                                              ...prev[crit.id],
                                              observations: val
                                            }
                                          }));
                                        }}
                                        placeholder="Escribir observaciones..."
                                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] focus:outline-none focus:border-teal-500 bg-slate-50/50"
                                      />
                                    </div>

                                    {/* Evidencia fotográfica */}
                                    <div>
                                      <label className="text-[10px] font-bold text-slate-500 block mb-1">
                                        Evidencia fotográfica:
                                      </label>
                                      <div className="flex items-center gap-2">
                                        {executionResponses[crit.id]?.photoUrl ? (
                                          <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-300">
                                            <img
                                              src={executionResponses[crit.id]?.photoUrl}
                                              alt="Evidencia"
                                              className="w-full h-full object-cover"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setExecutionResponses(prev => ({
                                                  ...prev,
                                                  [crit.id]: {
                                                    ...prev[crit.id],
                                                    photoUrl: undefined
                                                  }
                                                }));
                                              }}
                                              className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-white rounded-full flex items-center justify-center text-[10px]"
                                            >
                                              ✕
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="flex items-center gap-1.5">
                                            <label className="px-3 py-2 rounded-xl border border-dashed border-slate-300 hover:border-teal-400 bg-slate-50 hover:bg-teal-50/40 text-slate-600 hover:text-teal-800 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer">
                                              <Camera className="w-3.5 h-3.5" />
                                              <span>Subir foto / Cámara</span>
                                              <input
                                                type="file"
                                                accept="image/*"
                                                capture="environment"
                                                className="hidden"
                                                onChange={e => {
                                                  const f = e.target.files?.[0];
                                                  if (f) handleExecutionPhotoUpload(crit.id, f);
                                                }}
                                              />
                                            </label>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setExecutionResponses(prev => ({
                                                  ...prev,
                                                  [crit.id]: {
                                                    ...prev[crit.id],
                                                    photoUrl:
                                                      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800'
                                                  }
                                                }));
                                                showNotification('Foto de muestra adjuntada', 'success');
                                              }}
                                              title="Usar imagen de prueba"
                                              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-700 text-[10px]"
                                            >
                                              <Sparkles className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    {/* Action to create ACPM directly if non-conforming */}
                                    {isNonConforming && (
                                      <div className="p-2 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between text-[10px]">
                                        <span className="text-purple-900 font-bold">Generar Acción ACPM</span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setExecutionResponses(prev => ({
                                              ...prev,
                                              [crit.id]: {
                                                ...prev[crit.id],
                                                generatedAcpm: !prev[crit.id]?.generatedAcpm
                                              }
                                            }));
                                            showNotification('Vinculación a matriz ACPM configurada', 'info');
                                          }}
                                          className={`px-2 py-0.5 rounded font-bold ${
                                            executionResponses[crit.id]?.generatedAcpm
                                              ? 'bg-purple-700 text-white'
                                              : 'bg-white text-purple-700 border border-purple-300'
                                          }`}
                                        >
                                          {executionResponses[crit.id]?.generatedAcpm ? '✓ Vinculada' : '+ Vincular'}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Phone Bottom Navigation Buttons */}
                      <div className="p-3 border-t border-slate-100 flex items-center justify-between bg-white">
                        <button
                          type="button"
                          disabled={executionStepSection === 0}
                          onClick={() => setExecutionStepSection(Math.max(0, executionStepSection - 1))}
                          className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs disabled:opacity-40"
                        >
                          ← Anterior
                        </button>

                        {executionStepSection < executingTemplate.sections.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => setExecutionStepSection(executionStepSection + 1)}
                            className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs"
                          >
                            Siguiente →
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleFinalizeExecution}
                            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                          >
                            Finalizar ✓
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* DESKTOP / TABLET WIDE VIEW */
                <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs space-y-6">
                  {/* Section Tabs */}
                  <div className="flex flex-wrap items-center gap-2 border-b pb-3">
                    {executingTemplate.sections.map((sec, idx) => (
                      <button
                        key={idx}
                        onClick={() => setExecutionStepSection(idx)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                          executionStepSection === idx
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {sec.name}
                      </button>
                    ))}
                  </div>

                  {/* Section Criteria Grid */}
                  {executingTemplate.sections[executionStepSection] && (
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-slate-900">
                        {executingTemplate.sections[executionStepSection].name}
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {executingTemplate.sections[executionStepSection].criteria.map(crit => {
                          const currentResp = executionResponses[crit.id]?.response || 'CONFORME';
                          const obs = executionResponses[crit.id]?.observations || '';
                          const isNonConforming = currentResp === 'NO_CONFORME';

                          return (
                            <div
                              key={crit.id}
                              className={`p-4 rounded-2xl border space-y-3 ${
                                isNonConforming
                                  ? 'bg-rose-50/20 border-rose-300'
                                  : 'bg-white border-slate-200/90'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 shrink-0">
                                  {crit.code}
                                </span>
                                <div>
                                  <h5 className="font-bold text-xs text-slate-900">{crit.question}</h5>
                                  {crit.helpText && (
                                    <p className="text-[11px] text-slate-500 mt-0.5">{crit.helpText}</p>
                                  )}
                                </div>
                              </div>

                              {/* Response selector */}
                              <div className="flex items-center gap-2 text-xs">
                                {['CONFORME', 'NO_CONFORME', 'NO_APLICA'].map(r => (
                                  <button
                                    key={r}
                                    type="button"
                                    onClick={() => {
                                      setExecutionResponses(prev => ({
                                        ...prev,
                                        [crit.id]: {
                                          ...prev[crit.id],
                                          response: r as ChecklistResponse
                                        }
                                      }));
                                    }}
                                    className={`flex-1 py-1.5 px-2 rounded-xl font-bold border text-center transition-all ${
                                      currentResp === r
                                        ? r === 'CONFORME'
                                          ? 'bg-emerald-600 text-white border-emerald-700'
                                          : r === 'NO_CONFORME'
                                          ? 'bg-rose-600 text-white border-rose-700'
                                          : 'bg-slate-600 text-white border-slate-700'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {r === 'CONFORME' ? 'Conforme' : r === 'NO_CONFORME' ? 'No conforme' : 'No aplica'}
                                  </button>
                                ))}
                              </div>

                              {/* Observations & Photo */}
                              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                                <input
                                  type="text"
                                  value={obs}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setExecutionResponses(prev => ({
                                      ...prev,
                                      [crit.id]: {
                                        ...prev[crit.id],
                                        observations: val
                                      }
                                    }));
                                  }}
                                  placeholder="Observaciones del hallazgo..."
                                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-teal-500"
                                />

                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <label className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
                                      <Camera className="w-3.5 h-3.5" />
                                      <span>
                                        {executionResponses[crit.id]?.photoUrl ? 'Foto cargada ✓' : 'Adjuntar foto / Cámara'}
                                      </span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        className="hidden"
                                        onChange={e => {
                                          const f = e.target.files?.[0];
                                          if (f) handleExecutionPhotoUpload(crit.id, f);
                                        }}
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExecutionResponses(prev => ({
                                          ...prev,
                                          [crit.id]: {
                                            ...prev[crit.id],
                                            photoUrl:
                                              'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800'
                                          }
                                        }));
                                        showNotification('Foto de muestra adjuntada', 'success');
                                      }}
                                      title="Usar imagen de prueba"
                                      className="p-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-400 text-[10px]"
                                    >
                                      <Sparkles className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {isNonConforming && (
                                    <label className="flex items-center gap-1.5 text-purple-700 font-bold text-[11px] cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={executionResponses[crit.id]?.generatedAcpm || false}
                                        onChange={e => {
                                          setExecutionResponses(prev => ({
                                            ...prev,
                                            [crit.id]: {
                                              ...prev[crit.id],
                                              generatedAcpm: e.target.checked
                                            }
                                          }));
                                        }}
                                        className="rounded text-purple-600 focus:ring-purple-500"
                                      />
                                      <span>Generar Acción ACPM</span>
                                    </label>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Desktop Footer Actions */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      disabled={executionStepSection === 0}
                      onClick={() => setExecutionStepSection(Math.max(0, executionStepSection - 1))}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs disabled:opacity-40"
                    >
                      ← Sección Anterior
                    </button>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSaveDraftExecution}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs"
                      >
                        Guardar Borrador
                      </button>

                      {executionStepSection < executingTemplate.sections.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setExecutionStepSection(executionStepSection + 1)}
                          className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs"
                        >
                          Siguiente Sección →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleFinalizeExecution}
                          className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Finalizar y Firmar Inspección</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

      {/* ---------------------------------------------------------------- */}
      {/* 6. VISTA 4: BIBLIOTECA DE PLANTILLAS (Sidebar + Tarjetas Según Mockup) */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === 'TEMPLATES' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Header Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Biblioteca de plantillas de inspección
                </h3>
                <p className="text-xs text-slate-500">
                  Plantillas listas para usar o personalizar según las necesidades de tu empresa.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={templateSearchQuery}
                  onChange={e => setTemplateSearchQuery(e.target.value)}
                  placeholder="Buscar plantillas..."
                  className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-500 w-48 sm:w-56"
                />
              </div>

              {/* System Filter */}
              <select
                value={templateSystemFilter}
                onChange={e => setTemplateSystemFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-teal-500 bg-white"
              >
                <option value="ALL">Todos los sistemas</option>
                <option value="SST">SG-SST</option>
                <option value="AMBIENTAL">Gestión Ambiental</option>
                <option value="PESV">Seguridad Vial</option>
                <option value="ISO">Sistemas ISO</option>
              </select>
            </div>
          </div>

          {/* 2 Columns: Category Sidebar (Left) + Template Cards Grid (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Sidebar: Categories */}
            <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs space-y-1">
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider px-2 block mb-2">
                Categorías
              </span>

              {[
                { key: 'ALL', label: 'Todas', count: templates.length },
                { key: 'SEGURIDAD_GENERAL', label: 'Seguridad general', count: templates.filter(t => t.category === 'SEGURIDAD_GENERAL').length },
                { key: 'EQUIPOS_EMERGENCIA', label: 'Equipos de emergencia', count: templates.filter(t => t.category === 'EQUIPOS_EMERGENCIA').length },
                { key: 'EPP', label: 'EPP', count: templates.filter(t => t.category === 'EPP').length },
                { key: 'ELECTRICAS', label: 'Eléctricas', count: templates.filter(t => t.category === 'ELECTRICAS').length },
                { key: 'MAQUINAS_HERRAMIENTAS', label: 'Máquinas y herramientas', count: templates.filter(t => t.category === 'MAQUINAS_HERRAMIENTAS').length },
                { key: 'ERGONOMIA', label: 'Ergonomía', count: templates.filter(t => t.category === 'ERGONOMIA').length },
                { key: 'ALMACENAMIENTO', label: 'Almacenamiento', count: templates.filter(t => t.category === 'ALMACENAMIENTO').length },
                { key: 'SUSTANCIAS_QUIMICAS', label: 'Sustancias químicas', count: templates.filter(t => t.category === 'SUSTANCIAS_QUIMICAS').length },
                { key: 'VEHICULOS', label: 'Vehículos (PESV)', count: templates.filter(t => t.category === 'VEHICULOS').length },
                { key: 'CONDICIONES_AMBIENTALES', label: 'Condiciones ambientales', count: templates.filter(t => t.category === 'CONDICIONES_AMBIENTALES').length },
                { key: 'BOTIQUINES', label: 'Botiquines primeros auxilios', count: templates.filter(t => t.category === 'BOTIQUINES').length },
                { key: 'RUTAS_EVACUACION', label: 'Rutas de evacuación', count: templates.filter(t => t.category === 'RUTAS_EVACUACION').length }
              ].map(cat => (
                <button
                  key={cat.key}
                  onClick={() => setTemplateCategoryFilter(cat.key)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between ${
                    templateCategoryFilter === cat.key
                      ? 'bg-teal-50 text-teal-800 border border-teal-200/90 shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span
                    className={`text-[10px] px-2 py-0.2 rounded-full ${
                      templateCategoryFilter === cat.key
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Template Cards Grid (Right) */}
            <div className="lg:col-span-9">
              {(() => {
                const filteredTemplates = templates.filter(t => {
                  if (templateCategoryFilter !== 'ALL' && t.category !== templateCategoryFilter) return false;
                  if (templateSystemFilter !== 'ALL' && t.system !== templateSystemFilter) return false;
                  if (
                    templateSearchQuery &&
                    !(t.name || '').toLowerCase().includes(templateSearchQuery.toLowerCase()) &&
                    !(t.description || '').toLowerCase().includes(templateSearchQuery.toLowerCase())
                  ) {
                    return false;
                  }
                  return true;
                });

                if (filteredTemplates.length === 0) {
                  return (
                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-700">No se encontraron plantillas para este filtro</p>
                      <button
                        onClick={() => {
                          setTemplateCategoryFilter('ALL');
                          setTemplateSearchQuery('');
                          setTemplateSystemFilter('ALL');
                        }}
                        className="text-xs text-teal-700 font-bold underline"
                      >
                        Restablecer filtros
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredTemplates.map(tpl => {
                      const catConfig = INSPECTION_CATEGORIES_CONFIG[tpl.category] || INSPECTION_CATEGORIES_CONFIG.SEGURIDAD_GENERAL;

                      return (
                        <div
                          key={tpl.id}
                          className="bg-white rounded-2xl border border-slate-200/90 hover:border-teal-300 p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4"
                        >
                          <div>
                            {/* Card Top: Icon & Category & Version */}
                            <div className="flex items-start justify-between gap-3 mb-2.5">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${catConfig.bgClass} ${catConfig.textClass} ${catConfig.borderClass}`}>
                                  {tpl.category === 'EQUIPOS_EMERGENCIA' && <Flame className="w-5 h-5" />}
                                  {tpl.category === 'SEGURIDAD_GENERAL' && <Building2 className="w-5 h-5" />}
                                  {tpl.category === 'EPP' && <HardHat className="w-5 h-5" />}
                                  {tpl.category === 'ELECTRICAS' && <Zap className="w-5 h-5" />}
                                  {tpl.category === 'MAQUINAS_HERRAMIENTAS' && <Wrench className="w-5 h-5" />}
                                  {tpl.category === 'ERGONOMIA' && <Monitor className="w-5 h-5" />}
                                  {tpl.category === 'ALMACENAMIENTO' && <Boxes className="w-5 h-5" />}
                                  {tpl.category === 'SUSTANCIAS_QUIMICAS' && <FlaskConical className="w-5 h-5" />}
                                  {tpl.category === 'VEHICULOS' && <Car className="w-5 h-5" />}
                                  {tpl.category === 'CONDICIONES_AMBIENTALES' && <Trees className="w-5 h-5" />}
                                  {tpl.category === 'BOTIQUINES' && <Cross className="w-5 h-5" />}
                                  {tpl.category === 'RUTAS_EVACUACION' && <DoorOpen className="w-5 h-5" />}
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-900 leading-snug">
                                    {tpl.name}
                                  </h4>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {tpl.code} • {tpl.version}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleDuplicateTemplate(tpl)}
                                  className="p-1 rounded text-slate-400 hover:text-teal-700 hover:bg-slate-100"
                                  title="Duplicar plantilla"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingTemplate(tpl);
                                    setDesignerMode('EDIT');
                                    setIsDesignerOpen(true);
                                  }}
                                  className="p-1 rounded text-slate-400 hover:text-teal-700 hover:bg-slate-100"
                                  title="Editar plantilla"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                              {tpl.description}
                            </p>

                            <div className="mt-3 flex items-center gap-2">
                              <span className="font-bold text-[10px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200">
                                {tpl.criteriaCount} criterios
                              </span>
                              <span className="text-[10px] font-semibold text-slate-500">
                                {tpl.sections.length} secciones
                              </span>
                              <span className="text-[10px] text-slate-400 ml-auto">
                                {tpl.defaultPeriodicity}
                              </span>
                            </div>
                          </div>

                          {/* Bottom Action Buttons: [Programar] [Usar] [Detalles] */}
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                            <button
                              onClick={() => openScheduleModal(tpl.id)}
                              className="py-1.5 px-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1 transition-colors"
                              title="Programar con fecha, hora, PAT y calendario"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Programar</span>
                            </button>

                            <button
                              onClick={() => handleStartExecutionFromTemplate(tpl)}
                              className="flex-1 py-1.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs text-center shadow-2xs transition-colors"
                            >
                              Usar
                            </button>

                            <button
                              onClick={() => setPreviewTemplate(tpl)}
                              className="py-1.5 px-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
                            >
                              Detalles
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* 7. VISTA 5: MIS INSPECCIONES (Historial, Resultados y Exportación) */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === 'HISTORY' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden animate-in fade-in space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Historial de Inspecciones y Resultados</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Consulta registros, porcentajes de conformidad, hallazgos identificados y descarga informes.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={historyStatusFilter}
                onChange={e => setHistoryStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none"
              >
                <option value="ALL">Todos los estados</option>
                <option value="REALIZADA">Realizadas</option>
                <option value="EN_EJECUCION">En ejecución</option>
                <option value="PROGRAMADA">Programadas</option>
                <option value="VENCIDA">Vencidas</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Plantilla / Título</th>
                  <th className="py-3 px-4">Ubicación / Área</th>
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Inspector</th>
                  <th className="py-3 px-4 text-center">Conformidad</th>
                  <th className="py-3 px-4 text-center">Hallazgos</th>
                  <th className="py-3 px-4 text-center">ACPM</th>
                  <th className="py-3 px-4 text-center">Estado</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {records
                  .filter(r => {
                    if (historyStatusFilter !== 'ALL' && r.status !== historyStatusFilter) return false;
                    return true;
                  })
                  .map(rec => (
                    <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-teal-700">{rec.code}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{rec.templateName}</td>
                      <td className="py-3 px-4 text-slate-600">{rec.areaLocation}</td>
                      <td className="py-3 px-4 text-slate-500">{rec.executionDate || rec.scheduledDate}</td>
                      <td className="py-3 px-4 text-slate-600">{rec.inspectorSst}</td>
                      <td className="py-3 px-4 text-center font-bold">
                        {rec.status === 'REALIZADA' ? (
                          <span
                            className={`px-2 py-0.5 rounded ${
                              rec.complianceScore >= 90
                                ? 'bg-emerald-50 text-emerald-800'
                                : rec.complianceScore >= 75
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-rose-50 text-rose-800'
                            }`}
                          >
                            {rec.complianceScore}%
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {rec.findingsCount > 0 ? (
                          <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            {rec.findingsCount}
                          </span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-purple-700">
                        {rec.acpmActionsGenerated || 0}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.status === 'REALIZADA'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : rec.status === 'EN_EJECUCION'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : rec.status === 'VENCIDA'
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-blue-50 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {rec.status === 'REALIZADA' ? (
                          <button
                            onClick={() => setSelectedRecordForDetail(rec)}
                            className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-[11px] border border-teal-200"
                          >
                            Ver reporte
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartExecutionFromRecord(rec)}
                            className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px]"
                          >
                            Continuar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* 8. VISTA 6: INDICADORES TÉCNICOS DE INSPECCIÓN                   */}
      {/* ---------------------------------------------------------------- */}
      {activeTab === 'INDICATORS' && (
        <div className="space-y-5 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-teal-600" />
              <span>Indicadores de Gestión de Inspecciones</span>
            </h3>
            <p className="text-xs text-slate-500">
              Métricas consolidadas de cobertura, cumplimiento del cronograma y efectividad en cierre de hallazgos.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200">
                <span className="text-[10px] font-bold text-teal-800 block">Cumplimiento del Cronograma</span>
                <span className="text-2xl font-black text-teal-900 mt-1 block">{kpiStats.compliancePct}%</span>
                <span className="text-[10px] text-teal-700 mt-0.5 block">{kpiStats.completed} ejecutadas de {kpiStats.scheduled + kpiStats.completed} programadas</span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-800 block">Conformidad Promedio</span>
                <span className="text-2xl font-black text-emerald-900 mt-1 block">{kpiStats.avgScore}%</span>
                <span className="text-[10px] text-emerald-700 mt-0.5 block">En {kpiStats.completed} inspecciones ejecutadas</span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
                <span className="text-[10px] font-bold text-amber-900 block">Hallazgos Registrados</span>
                <span className="text-2xl font-black text-amber-950 mt-1 block">{kpiStats.totalFindings}</span>
                <span className="text-[10px] text-amber-800 mt-0.5 block">{kpiStats.critCount} críticos, {kpiStats.highCount} altos, {kpiStats.medCount} medios</span>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200">
                <span className="text-[10px] font-bold text-purple-900 block">Eficacia Cierre ACPM</span>
                <span className="text-2xl font-black text-purple-950 mt-1 block">{kpiStats.acpmEfficacy}%</span>
                <span className="text-[10px] text-purple-700 mt-0.5 block">{kpiStats.acpmGenerated} acciones preventivas/correctivas</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* 9. Modales de Apoyo: Diseñador, Reporte y Previsualización        */}
      {/* ---------------------------------------------------------------- */}
      {/* Modal Diseñador de Plantillas (Wizard 3 Pasos) */}
      <InspectionTemplateDesignerModal
        isOpen={isDesignerOpen}
        onClose={() => {
          setIsDesignerOpen(false);
          setEditingTemplate(null);
        }}
        onSaveTemplate={handleSaveTemplate}
        initialTemplate={editingTemplate}
        mode={designerMode}
      />

      {/* Modal Reporte Técnico / Impresión */}
      <InspectionDetailReportModal
        isOpen={!!selectedRecordForDetail}
        onClose={() => setSelectedRecordForDetail(null)}
        record={selectedRecordForDetail}
        onNavigateToAcpm={(code, item, rec) => {
          const currentRec = rec || selectedRecordForDetail;
          if (currentRec && item) {
            item.generatedAcpmCode = code || item.generatedAcpmCode;
            saveStoredInspectionRecord(currentRec);
          }
          syncInspectionRecordsToCoreState();

          try {
            sessionStorage.setItem('agae_target_acpm_code', code);
          } catch {}

          window.dispatchEvent(
            new CustomEvent('agae-target-acpm', {
              detail: { code }
            })
          );

          setSelectedRecordForDetail(null);
          setActiveTab('acpm');
          showNotification(`Acción ${code} vinculada y cargada en Matriz ACPM`, 'info');
        }}
      />

      {/* Modal Rápido de Previsualización de Criterios de Plantilla */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{previewTemplate.name}</h3>
                <span className="text-[11px] text-slate-500 font-mono">
                  {previewTemplate.code} • {previewTemplate.criteriaCount} criterios en {previewTemplate.sections.length} secciones
                </span>
              </div>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                {previewTemplate.description}
              </p>

              <div className="space-y-4">
                {previewTemplate.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-2">
                    <h4 className="font-bold text-slate-900 text-xs border-b pb-1 text-teal-800">
                      {sec.name} ({sec.criteria.length} criterios)
                    </h4>
                    <div className="space-y-1.5 pl-2">
                      {sec.criteria.map(c => (
                        <div key={c.id} className="p-2 rounded-lg bg-slate-50 flex items-start gap-2">
                          <span className="font-mono text-[10px] font-bold text-teal-700 bg-white px-1.5 py-0.2 rounded border">
                            {c.code}
                          </span>
                          <span className="text-slate-700 text-[11px]">{c.question}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50/60">
              <button
                onClick={() => setPreviewTemplate(null)}
                className="px-4 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs"
              >
                Cerrar
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const t = previewTemplate;
                    setPreviewTemplate(null);
                    openScheduleModal(t.id);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Programar con fecha/hora</span>
                </button>
                <button
                  onClick={() => {
                    const t = previewTemplate;
                    setPreviewTemplate(null);
                    handleStartExecutionFromTemplate(t);
                  }}
                  className="px-5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs"
                >
                  Usar esta plantilla ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* Modal de Programación de Inspección (Fecha, Hora, PAT, Calendario)*/}
      {/* ---------------------------------------------------------------- */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-100/80 text-teal-700 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Programar Inspección de Seguridad</h3>
                  <p className="text-[11px] text-slate-500">
                    Asigna fecha, hora, responsable y conecta automáticamente con el Plan Anual (PAT) y el Calendario.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsScheduleModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleConfirmSchedule} className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
              {/* Plantilla seleccionada */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Plantilla de Inspección <span className="text-rose-500">*</span>
                </label>
                <select
                  value={scheduleTemplateId}
                  onChange={e => {
                    const selId = e.target.value;
                    setScheduleTemplateId(selId);
                    const tpl = templates.find(t => t.id === selId);
                    if (tpl) {
                      setScheduleTitle(tpl.name);
                      setSchedulePeriodicity(tpl.defaultPeriodicity || 'MENSUAL');
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 bg-white font-medium text-slate-800 text-xs"
                  required
                >
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.criteriaCount} criterios - {t.system})
                    </option>
                  ))}
                </select>
              </div>

              {/* Título personalizado */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Título de la Inspección / Objeto de verificación
                </label>
                <input
                  type="text"
                  value={scheduleTitle}
                  onChange={e => setScheduleTitle(e.target.value)}
                  placeholder="Ej: Inspección periódica de extintores y gabinetes"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 text-xs"
                  required
                />
              </div>

              {/* Sede y Área */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sede de la Empresa <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={scheduleSite}
                    onChange={e => setScheduleSite(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 bg-white text-xs"
                  >
                    {organization?.sites && organization.sites.length > 0 ? (
                      organization.sites.map(s => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.city})
                        </option>
                      ))
                    ) : (
                      <option value="Sede Principal">Sede Principal</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Área o Frente de Trabajo <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={scheduleArea}
                    onChange={e => setScheduleArea(e.target.value)}
                    placeholder="Ej: Bodega materias primas / Taller / Oficinas"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 text-xs"
                    required
                  />
                </div>
              </div>

              {/* Fecha y Hora */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fecha de Ejecución <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={e => setScheduleDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 text-xs font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hora Programada <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={e => setScheduleTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 text-xs font-medium"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Periodicidad
                  </label>
                  <select
                    value={schedulePeriodicity}
                    onChange={e => setSchedulePeriodicity(e.target.value as InspectionPeriodicity)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 bg-white text-xs"
                  >
                    <option value="DIARIA">Diaria</option>
                    <option value="SEMANAL">Semanal</option>
                    <option value="QUINCENAL">Quincenal</option>
                    <option value="MENSUAL">Mensual</option>
                    <option value="BIMENSUAL">Bimensual</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="SEMESTRAL">Semestral</option>
                    <option value="ANUAL">Anual</option>
                    <option value="POR_DEMANDA">Por Demanda / Evento</option>
                  </select>
                </div>
              </div>

              {/* Inspector y COPASST */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Inspector SST Responsable <span className="text-rose-500">*</span>
                  </label>
                  <MasterWorkerDropdown
                    value={scheduleInspector}
                    onChange={setScheduleInspector}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Acompañante COPASST / Vigía
                  </label>
                  <MasterWorkerDropdown
                    value={scheduleCopasst}
                    onChange={setScheduleCopasst}
                    allowEmpty
                    emptyLabel="-- Sin acompañante / Seleccionar --"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-teal-500 text-xs"
                  />
                </div>
              </div>

              {/* Conexión con Plan Anual de Trabajo y Calendario */}
              <LinkToAnnualPlanWidget
                defaultCategory="INSPECCIONES_SEGURIDAD"
                activityTitle={scheduleTitle}
                defaultStartDate={scheduleDate}
                defaultResponsible={scheduleInspector}
                value={patLinkConfig}
                onChange={setPatLinkConfig}
              />

              <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200/80">
                <label className="flex items-start gap-2.5 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={scheduleLinkToCalendar}
                    onChange={e => setScheduleLinkToCalendar(e.target.checked)}
                    className="mt-0.5 rounded text-teal-600 focus:ring-teal-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">
                      Vincular a Calendario / Agenda con Alarma de Vencimiento (15m antes)
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-tight">
                      Registra la tarea con fecha límite y hora en el módulo Calendario, activando recordatorios automáticos.
                    </span>
                  </div>
                </label>
              </div>

              {/* Botones de acción */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmar y Programar Inspección</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* Modal de Ejecución Móvil con Código QR y Enlace Directo          */}
      {/* ---------------------------------------------------------------- */}
      {/* Mobile Execution QR Modal */}
      {mobileExecutionModalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md flex flex-col overflow-hidden my-auto text-center p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-teal-700">
                <Smartphone className="w-5 h-5" />
                <h3 className="text-sm font-bold text-slate-900">
                  {mobileExecutionModalRecord.status === 'REALIZADA'
                    ? 'Inspección Completada en Celular'
                    : 'Ejecutar Inspección en Celular'}
                </h3>
              </div>
              <button
                onClick={() => setMobileExecutionModalRecord(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {mobileExecutionModalRecord.status === 'REALIZADA' ? (
              /* Pantalla de confirmación de inspección recibida y sincronizada */
              <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-5 text-center space-y-4 animate-in zoom-in-95">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {mobileExecutionModalRecord.code}
                  </span>
                  <h4 className="font-black text-base text-slate-900 mt-2">
                    ¡Inspección Recibida y Procesada!
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    La inspección fue completada con éxito en el celular y se ha sincronizado en tiempo real con la plataforma.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-white rounded-xl p-3 border border-emerald-200/60 shadow-2xs">
                  <div>
                    <span className="text-xl font-black text-emerald-600 block">
                      {mobileExecutionModalRecord.complianceScore}%
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Cumplimiento</span>
                  </div>
                  <div>
                    <span className="text-xl font-black text-slate-800 block">
                      {mobileExecutionModalRecord.conformingCount}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Conformes</span>
                  </div>
                  <div>
                    <span className="text-xl font-black text-rose-600 block">
                      {mobileExecutionModalRecord.findingsCount || 0}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Hallazgos</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      setMobileExecutionModalRecord(null);
                      setActiveMasterTab('HISTORY');
                    }}
                    className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition-all"
                  >
                    Ver en Mis Inspecciones
                  </button>
                  <button
                    onClick={() => setMobileExecutionModalRecord(null)}
                    className="w-full py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              /* Pantalla activa con QR y sincronización en vivo */
              <>
                <p className="text-xs text-slate-600 leading-relaxed text-left">
                  Escanea el código con la cámara de tu celular para realizar la inspección en campo. La plataforma detectará el resultado automáticamente:
                </p>

                {/* QR Code Container */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 inline-block mx-auto shadow-inner">
                  {mobileQrDataUrl ? (
                    <img
                      src={mobileQrDataUrl}
                      alt="QR Inspección Móvil"
                      className="w-48 h-48 mx-auto rounded-lg shadow-xs"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center text-slate-400">
                      <QrCode className="w-12 h-12 animate-pulse text-teal-600" />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    {mobileExecutionModalRecord.code}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900 mt-1">
                    {mobileExecutionModalRecord.templateName}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {mobileExecutionModalRecord.areaLocation}
                  </p>
                </div>

                {/* Live Synchronization Status Badge */}
                <div className="bg-teal-50/90 border border-teal-200 rounded-xl p-2.5 flex items-center justify-between text-left">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-600"></span>
                    </span>
                    <div>
                      <div className="text-[11px] font-bold text-teal-900 leading-tight">
                        Sincronización en vivo activa
                      </div>
                      <div className="text-[10px] text-teal-700">
                        Esperando que el inspector finalice en el celular...
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerCloudSync(false)}
                    disabled={isSyncing}
                    title="Verificar ahora"
                    className="p-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-all shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* Copiar enlace */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={
                      typeof window !== 'undefined'
                        ? (() => {
                            const params = new URLSearchParams({
                              id: mobileExecutionModalRecord.id,
                              templateId: mobileExecutionModalRecord.templateId,
                              code: mobileExecutionModalRecord.code,
                              area: mobileExecutionModalRecord.areaLocation || '',
                              inspector: mobileExecutionModalRecord.inspectorSst || '',
                              date: mobileExecutionModalRecord.scheduledDate || '',
                              tplName: mobileExecutionModalRecord.templateName || ''
                            });
                            return `${window.location.origin}/ejecutar-inspeccion/?${params.toString()}`;
                          })()
                        : ''
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-[11px] font-mono text-slate-600 select-all"
                  />
                  <button
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        const params = new URLSearchParams({
                          id: mobileExecutionModalRecord.id,
                          templateId: mobileExecutionModalRecord.templateId,
                          code: mobileExecutionModalRecord.code,
                          area: mobileExecutionModalRecord.areaLocation || '',
                          inspector: mobileExecutionModalRecord.inspectorSst || '',
                          date: mobileExecutionModalRecord.scheduledDate || '',
                          tplName: mobileExecutionModalRecord.templateName || ''
                        });
                        const url = `${window.location.origin}/ejecutar-inspeccion/?${params.toString()}`;
                        navigator.clipboard.writeText(url);
                        setMobileCopiedFeedback(true);
                        setTimeout(() => setMobileCopiedFeedback(false), 2500);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                      mobileCopiedFeedback
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                    }`}
                  >
                    {mobileCopiedFeedback ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copiar Enlace</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="pt-2 flex flex-col gap-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => {
                        if (typeof window !== 'undefined') {
                          const params = new URLSearchParams({
                            id: mobileExecutionModalRecord.id,
                            templateId: mobileExecutionModalRecord.templateId,
                            code: mobileExecutionModalRecord.code,
                            area: mobileExecutionModalRecord.areaLocation || '',
                            inspector: mobileExecutionModalRecord.inspectorSst || '',
                            date: mobileExecutionModalRecord.scheduledDate || '',
                            tplName: mobileExecutionModalRecord.templateName || ''
                          });
                          const url = `${window.location.origin}/ejecutar-inspeccion/?${params.toString()}`;
                          window.open(url, '_blank');
                        }
                      }}
                      className="text-xs font-bold text-teal-700 hover:text-teal-900 hover:underline flex items-center gap-1"
                    >
                      <span>Probar en nueva pestaña</span>
                    </button>
                    <button
                      onClick={() => setMobileExecutionModalRecord(null)}
                      className="px-4 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs"
                    >
                      Cerrar
                    </button>
                  </div>

                  <button
                    onClick={() => setManualSyncModalOpen(true)}
                    className="text-[11px] font-bold text-slate-500 hover:text-teal-800 text-center underline pt-1"
                  >
                    ¿El celular no tiene internet? Ingresar código de sincronización manual
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Manual Sync Code Import Modal */}
      {manualSyncModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4 text-left">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-teal-600" />
                <span>Importar Código de Sincronización Manual</span>
              </h3>
              <button
                onClick={() => setManualSyncModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Si el celular no tenía internet en campo, pulsa <b>«Copiar código de sincronización»</b> en la pantalla final del celular y pégalo aquí:
            </p>

            <textarea
              value={manualSyncCodeInput}
              onChange={e => setManualSyncCodeInput(e.target.value)}
              rows={4}
              placeholder="AGAE-SYNC:eyJ..."
              className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono bg-slate-50 focus:outline-none focus:border-teal-500"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setManualSyncModalOpen(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleProcessManualSyncCode(manualSyncCodeInput)}
                disabled={!manualSyncCodeInput.trim()}
                className="px-4 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs shadow-xs"
              >
                Cargar e Importar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
