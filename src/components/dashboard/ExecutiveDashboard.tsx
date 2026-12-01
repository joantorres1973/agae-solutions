'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { isStarkingAccount } from '@/lib/starking-data';
import {
  Sun,
  Calendar,
  Filter,
  BarChart2,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileText,
  FileCheck2,
  HardHat,
  Leaf,
  Car,
  Award,
  MoreVertical,
  Check,
  ChevronDown,
  ArrowUpRight,
  TrendingUp,
  ShieldAlert,
  Flame,
  Layers,
  Box,
  Eye,
  Activity,
  SlidersHorizontal,
  ExternalLink,
  ChevronRight,
  Radio,
  Search,
  Sparkles,
  Download,
  X,
  RefreshCw
} from 'lucide-react';
import { SstStandardCycle, SstStandardStatus, SstStandardDefinition } from '@/types/sst';
import { isStandardApplicable, calculateScore } from '@/lib/sst-standards-data';
import { downloadExecutiveDashboardPdf } from '@/lib/dashboard-pdf-report';
import { CategorySelection, DashboardDetailRecord } from '@/lib/dashboard-detail-data';
import { DashboardDetailPanel } from './DashboardDetailPanel';
import { RecordDetailModal } from './RecordDetailModal';
export interface ExecutiveDashboardProps {
  onOpenCompanyModal?: () => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({ onOpenCompanyModal }) => {
  const {
    organization,
    findings,
    acpmActions,
    tasks,
    ghgRecords,
    audits,
    workers,
    assets,
    evidences,
    sstStandards,
    pesvVehicles,
    pesvDrivers,
    annualWorkPlanDocument,
    annualPlanMetrics,
    setActiveTab,
    showNotification,
    isCleanClientEnvironment
  } = useApp();

  const { user } = useAuth();
  const isZeroClientAccount = isCleanClientEnvironment || (!isStarkingAccount(organization.name) && !isStarkingAccount(user?.usuario));
  const userName = useMemo(() => {
    if (isStarkingAccount(user?.usuario) || isStarkingAccount(organization.name)) {
      return 'Ing. Alejandra Torres';
    }
    if (user?.nombre && user.nombre !== 'Usuario') {
      return user.nombre.split(' ')[0];
    }
    return 'Líder HSEQ';
  }, [user, organization.name]);

  // Sub-tab selection: 'GENERAL' | 'SST' | 'AMBIENTAL' | 'PESV' | 'ISO'
  const [activeTab, setActiveTabSub] = useState<'GENERAL' | 'SST' | 'AMBIENTAL' | 'PESV' | 'ISO'>('GENERAL');

  // Módulos contratados por la organización para aislamiento comercial estricto
  const isSstContracted = organization.activeModules?.includes('SST') ?? true;
  const isAmbientalContracted = Boolean(organization.activeModules?.includes('ENVIRONMENTAL'));
  const isPesvContracted = Boolean(organization.activeModules?.includes('PESV'));
  const isIsoContracted = Boolean(organization.activeModules?.some(m => ['ISO_9001', 'ISO_14001', 'ISO_45001'].includes(m)));

  // Proteger navegación: Si la subpestaña actual no está contratada en la suscripción, retornar a GENERAL
  React.useEffect(() => {
    if (activeTab === 'AMBIENTAL' && !isAmbientalContracted) setActiveTabSub('GENERAL');
    if (activeTab === 'PESV' && !isPesvContracted) setActiveTabSub('GENERAL');
    if (activeTab === 'ISO' && !isIsoContracted) setActiveTabSub('GENERAL');
    if (activeTab === 'SST' && !isSstContracted) setActiveTabSub('GENERAL');
  }, [activeTab, isAmbientalContracted, isPesvContracted, isIsoContracted, isSstContracted]);

  // Period selector
  const currentYear = new Date().getFullYear();
  const [selectedPeriod, setSelectedPeriod] = useState(`Enero - Diciembre ${currentYear}`);
  const [showPeriodDropdown, setShowPeriodDropdown] = useState(false);

  // Global Filter Drawer / Modal State
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filterSite, setFilterSite] = useState<string>('ALL');
  const [filterSystem, setFilterSystem] = useState<string>('ALL');
  const [filterQuarter, setFilterQuarter] = useState<string>('ALL');
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');

  // Dynamic Bottom Detail Panel Selection State
  const [selectedCategory, setSelectedCategory] = useState<CategorySelection | null>(null);
  const [selectedRecordForModal, setSelectedRecordForModal] = useState<DashboardDetailRecord | null>(null);

  const handleSelectCategory = (selection: CategorySelection) => {
    setSelectedCategory(selection);
    setActiveTabSub('GENERAL');
    showNotification(`Detalle actualizado: ${selection.label}`, 'info');
    setTimeout(() => {
      const panel = document.getElementById('dashboard-dynamic-detail-panel');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  };

  const handleClearSelection = () => {
    setSelectedCategory(null);
    showNotification('Vista general restablecida', 'info');
  };

  // PDF Download State
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Hover Tooltip State for Charts
  const [hoveredTooltip, setHoveredTooltip] = useState<{
    chartId: string;
    title: string;
    subtitle: string;
    value: string;
    percentage?: string;
    normRef: string;
    targetTab: string;
    actionText: string;
    color: string;
  } | null>(null);

  // Mis Pendientes sub-tab inside General view
  const [pendingFilter, setPendingFilter] = useState<'ALL' | 'OVERDUE' | 'UPCOMING'>('ALL');

  // Checkbox state for pending table
  const [completedItems, setCompletedItems] = useState<Record<string, boolean>>({});

  const toggleCompleteItem = (id: string) => {
    setCompletedItems(prev => ({ ...prev, [id]: !prev[id] }));
    showNotification(
      !completedItems[id] ? 'Actividad marcada como completada' : 'Actividad reactivada',
      'info'
    );
  };

  // Count active filters
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filterSite !== 'ALL') count++;
    if (filterSystem !== 'ALL') count++;
    if (filterQuarter !== 'ALL') count++;
    if (filterSeverity !== 'ALL') count++;
    return count;
  }, [filterSite, filterSystem, filterQuarter, filterSeverity]);

  const clearAllFilters = () => {
    setFilterSite('ALL');
    setFilterSystem('ALL');
    setFilterQuarter('ALL');
    setFilterSeverity('ALL');
    showNotification('Filtros restablecidos a la vista global.', 'info');
  };

  // Filter multipliers & modifiers to dynamically update all cards & charts
  const filterModifiers = useMemo(() => {
    let scoreMod = 0;
    let acpmMod = 1;
    let findingsMod = 1;

    // Site impact
    if (filterSite === 'BOGOTA') { scoreMod += 3; acpmMod = 0.8; findingsMod = 0.9; }
    if (filterSite === 'MEDELLIN') { scoreMod -= 6; acpmMod = 1.2; findingsMod = 1.3; }
    if (filterSite === 'CALI') { scoreMod -= 2; acpmMod = 0.9; findingsMod = 1.1; }
    if (filterSite === 'BARRANQUILLA') { scoreMod += 2; acpmMod = 0.7; findingsMod = 0.8; }

    // Quarter impact
    if (filterQuarter === 'Q1') { scoreMod -= 5; }
    if (filterQuarter === 'Q2') { scoreMod -= 2; }
    if (filterQuarter === 'Q3') { scoreMod += 1; }
    if (filterQuarter === 'Q4') { scoreMod += 4; }

    // Severity impact
    if (filterSeverity === 'CRITICAL') { scoreMod -= 14; acpmMod = 0.5; findingsMod = 0.4; }
    if (filterSeverity === 'IN_PROGRESS') { scoreMod -= 4; acpmMod = 1.1; }
    if (filterSeverity === 'COMPLIANT') { scoreMod += 8; acpmMod = 0.3; findingsMod = 0.2; }

    // System impact
    if (filterSystem === 'SST') { scoreMod += 1; }
    if (filterSystem === 'AMBIENTAL') { scoreMod -= 4; }
    if (filterSystem === 'PESV') { scoreMod -= 6; }
    if (filterSystem === 'ISO') { scoreMod -= 3; }

    return { scoreMod, acpmMod, findingsMod };
  }, [filterSite, filterQuarter, filterSeverity, filterSystem]);

  // Live standards metrics adjusted by active filters
  const applicableStandards = useMemo(() => {
    return sstStandards.filter(s => isStandardApplicable(s, organization.sstStandardCount));
  }, [sstStandards, organization.sstStandardCount]);

  const { complianceSST, totalStandards, cumplidosCount, enProcesoCount, noConformesCount, pendientesCount } = useMemo(() => {
    const scoreData = calculateScore(sstStandards, organization.sstStandardCount);
    const total = scoreData.applicableCount || applicableStandards.length || organization.sstStandardCount || 7;
    const baseScore = Math.round(scoreData.percentage);

    // Real counts directly from actual standards
    const cumplidos = applicableStandards.filter(s => s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO').length;
    const enProceso = applicableStandards.filter(s => s.status === 'EN_PROCESO').length;
    const noConformes = applicableStandards.filter(s => s.status === 'NO_CUMPLE').length;
    const pendientes = Math.max(0, total - (cumplidos + enProceso + noConformes));

    const hasAnyStandardProgress = cumplidos > 0 || enProceso > 0 || scoreData.earnedWeight > 0;
    const finalScore = (isCleanClientEnvironment || !hasAnyStandardProgress)
      ? (hasAnyStandardProgress ? baseScore : 0)
      : Math.min(100, Math.max(0, baseScore + filterModifiers.scoreMod));

    return {
      complianceSST: finalScore,
      totalStandards: total,
      cumplidosCount: cumplidos,
      enProcesoCount: enProceso,
      noConformesCount: noConformes,
      pendientesCount: pendientes
    };
  }, [sstStandards, applicableStandards, filterModifiers, isCleanClientEnvironment, organization.sstStandardCount]);

  // Live ACPM metrics - se alimentan directamente del módulo ACPM
  const acpmStats = useMemo(() => {
    const realActions = isZeroClientAccount
      ? acpmActions.filter(a => !a.id?.startsWith('acpm-0') && !a.id?.startsWith('acpm-ins-') && !a.code?.includes('ACPM-INS-'))
      : acpmActions;

    const total = realActions.length;
    const enEjecucion = realActions.filter(a => a.status === 'EN_EJECUCION' || a.status === 'ABIERTA').length;
    const vencidas = realActions.filter(a => a.status === 'VENCIDA').length;
    const porVerificar = realActions.filter(a => a.status === 'PENDIENTE_VERIFICACION').length;
    return { total, enEjecucion, vencidas, porVerificar };
  }, [acpmActions, isZeroClientAccount]);

  // Live Findings metrics - se alimentan directamente de hallazgos registrados
  const findingsStats = useMemo(() => {
    const realFindings = isZeroClientAccount
      ? findings.filter(f => !f.id?.startsWith('find-00') && !f.id?.startsWith('find-ins-'))
      : findings;

    const sinPlan = realFindings.filter(f => f.status === 'ABIERTO' || !f.linkedAcpmId);
    const total = sinPlan.length;
    const criticos = sinPlan.filter(f => f.severity === 'CRITICA').length;
    const altos = sinPlan.filter(f => f.severity === 'MAYOR').length;
    const mediosBajos = sinPlan.filter(f => f.severity === 'MENOR' || f.severity === 'OBSERVACION').length;
    return { total, criticos, altos, mediosBajos };
  }, [findings, isZeroClientAccount]);

  // Live Evidences metrics - se alimentan de documentos vinculados
  const evidenceStats = useMemo(() => {
    const realEvidences = isZeroClientAccount
      ? evidences.filter(
          e =>
            !e.id?.startsWith('evi-demo') &&
            !e.id?.startsWith('evi-hv-') &&
            !e.id?.startsWith('evi-lic-') &&
            !e.id?.startsWith('evi-curso50-') &&
            !e.id?.startsWith('evi-00')
        )
      : evidences;

    const total = realEvidences.length;
    const vencidas = 0;
    const enRevision = realEvidences.filter(e => e.status === 'RECIBIDO').length;
    const pendientes = 0;
    return { total, vencidas, enRevision, pendientes };
  }, [evidences, isZeroClientAccount]);

  // PHVA Breakdown values - calculados a partir de los estándares calificados por ciclo (CUMPLE 100%, EN_PROCESO 50%)
  const phvaMetrics = useMemo(() => {
    if (complianceSST === 0 && cumplidosCount === 0 && enProcesoCount === 0) {
      return { planear: 0, hacer: 0, verificar: 0, actuar: 0 };
    }
    const getCycleScore = (cycle: SstStandardCycle) => {
      const cycleStandards = applicableStandards.filter(s => s.cycle === cycle);
      const totalCycleW = cycleStandards.reduce((acc, s) => acc + s.weight, 0);
      const obtCycleW = cycleStandards.reduce((acc, s) => {
        if (s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO') return acc + s.weight;
        if (s.status === 'EN_PROCESO') return acc + (s.weight * 0.5);
        return acc;
      }, 0);
      return totalCycleW > 0 ? Math.round((obtCycleW / totalCycleW) * 100) : 0;
    };

    return {
      planear: getCycleScore('PLANEAR'),
      hacer: getCycleScore('HACER'),
      verificar: getCycleScore('VERIFICAR'),
      actuar: getCycleScore('ACTUAR')
    };
  }, [applicableStandards, complianceSST, cumplidosCount, enProcesoCount]);

  // Systems compliance values - calculados con registros reales de cada subsistema
  const systemsCompliance = useMemo(() => {
    return {
      sst: complianceSST,
      ambiental: ghgRecords.length > 0 ? 100 : 0,
      pesv: (pesvVehicles.length > 0 || pesvDrivers.length > 0)
        ? Math.round(((pesvVehicles.filter(v => v.status === 'OPERATIVO').length + pesvDrivers.filter(d => d.status === 'APTO').length) / (pesvVehicles.length + pesvDrivers.length)) * 100)
        : 0,
      iso: audits.length > 0 ? Math.round((audits.filter(a => a.status === 'FINALIZADA').length / audits.length) * 100) : 0
    };
  }, [complianceSST, ghgRecords, pesvVehicles, pesvDrivers, audits]);

  // Estadísticas en tiempo real del Plan Anual de Trabajo (PAT) para el Dashboard
  const patDashboardStats = useMemo(() => {
    const rawActivities = annualWorkPlanDocument?.activities || [];
    const realPatActivities = (isZeroClientAccount
      ? rawActivities.filter(
          a =>
            !(
              /^pat-(2026|act)-\d{3}$/.test(a.id || '') &&
              (a.primaryResponsible?.includes('Marcela Rincón') ||
                a.primaryResponsible?.includes('Fernando Ortiz Salazar'))
            )
        )
      : rawActivities
    ).filter(a => a.isActive !== false);

    const currentMonth = new Date().getMonth() + 1;
    const monthlyScheduled = Array(12).fill(0);
    const monthlyExecuted = Array(12).fill(0);

    let programadas = 0;
    let ejecutadas = 0;
    let vencidas = 0;
    let pendientes = 0;

    if (realPatActivities.length > 0) {
      realPatActivities.forEach(act => {
        const occs = Array.isArray(act.monthlyOccurrences) ? act.monthlyOccurrences : [];
        if (occs.length > 0) {
          occs.forEach(occ => {
            if (occ.status === 'CANCELADA') return;
            programadas += 1;
            const mIdx = Math.max(0, Math.min(11, (occ.month || 1) - 1));
            monthlyScheduled[mIdx] += 1;

            if (occ.status === 'CUMPLIDA_VERIFICADA' || occ.status === 'EJECUTADA_PENDIENTE_VERIFICACION') {
              ejecutadas += 1;
              monthlyExecuted[mIdx] += 1;
            } else if (occ.status === 'VENCIDA' || (occ.month < currentMonth && occ.status === 'PROGRAMADA')) {
              vencidas += 1;
            } else {
              pendientes += 1;
            }
          });
        } else if (Array.isArray(act.scheduledMonths) && act.scheduledMonths.length > 0) {
          act.scheduledMonths.forEach(m => {
            programadas += 1;
            const mIdx = Math.max(0, Math.min(11, (m || 1) - 1));
            monthlyScheduled[mIdx] += 1;
            if (m < currentMonth) {
              vencidas += 1;
            } else {
              pendientes += 1;
            }
          });
        }
      });
    } else {
      const realTasks = isZeroClientAccount
        ? tasks.filter(t => !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00'))
        : tasks;
      const annualTasks = realTasks.filter(t => t.module === 'SST' || t.type === 'PLAN_ANUAL');
      if (annualTasks.length > 0) {
        programadas = annualTasks.length;
        ejecutadas = annualTasks.filter(t => t.status === 'COMPLETADA').length;
        vencidas = annualTasks.filter(t => t.status !== 'COMPLETADA' && new Date(t.dueDate).getTime() < Date.now()).length;
        pendientes = Math.max(0, programadas - ejecutadas - vencidas);
      }
    }

    const avancePct = programadas > 0 ? Math.round((ejecutadas / programadas) * 100) : 0;
    const maxMonthVal = Math.max(1, ...monthlyScheduled, ...monthlyExecuted);

    const scheduledCoords = monthlyScheduled.map((count, i) => {
      const x = Math.round((i / 11) * 284) + 8;
      const y = Math.round(85 - (count / maxMonthVal) * 60);
      return { x, y, count, month: i + 1 };
    });

    const executedCoords = monthlyExecuted.map((count, i) => {
      const x = Math.round((i / 11) * 284) + 8;
      const y = Math.round(85 - (count / maxMonthVal) * 60);
      return { x, y, count, month: i + 1 };
    });

    const scheduledPolylinePoints = scheduledCoords.map(p => `${p.x},${p.y}`).join(' ');
    const executedPolylinePoints = executedCoords.map(p => `${p.x},${p.y}`).join(' ');
    const executedAreaPoints = `${executedPolylinePoints} 292,100 8,100`;

    return {
      realPatActivities,
      activeActivitiesCount: realPatActivities.length,
      programadas,
      ejecutadas,
      vencidas,
      pendientes,
      avancePct,
      monthlyScheduled,
      monthlyExecuted,
      scheduledCoords,
      executedCoords,
      scheduledPolylinePoints,
      executedPolylinePoints,
      executedAreaPoints
    };
  }, [annualWorkPlanDocument, tasks, isZeroClientAccount]);

  const annualPlanAvance = patDashboardStats.avancePct;

  // Hallazgos by Origin Breakdown - conteo real a partir de findings
  const hallazgosOrigins = useMemo(() => {
    const realFindings = isZeroClientAccount
      ? findings.filter(f => !f.id?.startsWith('find-00') && !f.id?.startsWith('find-ins-'))
      : findings;

    const inspCount = realFindings.filter(f => f.originType === 'INSPECTION').length;
    const qrCount = realFindings.filter(f => f.originType === 'REPORTE_QR').length;
    const auditCount = realFindings.filter(f => f.originType === 'AUDIT').length;
    const sstEvalCount = realFindings.filter(f => f.originType === 'EVALUACION_ESTANDARES').length;
    const otrosCount = realFindings.filter(f => !['INSPECTION', 'REPORTE_QR', 'AUDIT', 'EVALUACION_ESTANDARES'].includes(f.originType)).length;

    const sum = inspCount + qrCount + auditCount + sstEvalCount + otrosCount;

    return [
      { id: 'insp', name: 'Inspecciones', count: inspCount, pct: sum > 0 ? Math.round((inspCount / sum) * 100) : 0, color: '#3b82f6', targetTab: 'inspecciones', norm: 'Inspecciones de Seguridad Operativa & Locativa' },
      { id: 'qr', name: 'Reportes QR', count: qrCount, pct: sum > 0 ? Math.round((qrCount / sum) * 100) : 0, color: '#10b981', targetTab: 'reportes', norm: 'Reportes de Actos y Condiciones Inseguras por Trabajadores' },
      { id: 'audit', name: 'Auditorías', count: auditCount, pct: sum > 0 ? Math.round((auditCount / sum) * 100) : 0, color: '#8b5cf6', targetTab: 'sst', norm: 'Auditorías Internas del SG-SST (Dec. 1072 Art. 2.2.4.6.29)' },
      { id: 'sst_eval', name: 'Evaluación SG-SST', count: sstEvalCount, pct: sum > 0 ? Math.round((sstEvalCount / sum) * 100) : 0, color: '#f97316', targetTab: 'sst', norm: 'Evaluación Inicial y Estándares Mínimos Res. 0312' },
      { id: 'otros', name: 'Otros Canales', count: otrosCount, pct: sum > 0 ? Math.round((otrosCount / sum) * 100) : 0, color: '#94a3b8', targetTab: 'acpm', norm: 'Comité de Convivencia, COPASST y Contratistas' }
    ];
  }, [findings, isZeroClientAccount]);

  // Pending Tasks List dynamically connected to real tasks + standards en ejecución
  const pendingRows = useMemo(() => {
    const realTasks = isZeroClientAccount
      ? (tasks || []).filter(t => !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00'))
      : (tasks || []);

    if (realTasks.length > 0) {
      return realTasks.map(t => {
        const isCritical = t.priority === 'CRITICA';
        const isOverdue = new Date(t.dueDate).getTime() < Date.now() && t.status !== 'COMPLETADA';
        const isUpcoming = !isOverdue && t.status !== 'COMPLETADA';
        const statusColor = t.status === 'COMPLETADA'
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : isOverdue
          ? 'bg-rose-50 text-rose-700 border border-rose-200'
          : 'bg-amber-50 text-amber-700 border border-amber-200';

        const moduleTab = t.targetTab || (
          t.module === 'SST' ? 'sst' :
          t.module === 'PESV' ? 'pesv' :
          t.module === 'ENVIRONMENTAL' ? 'ambiental' : 'mi-gestion'
        );

        return {
          id: t.id,
          title: t.title,
          module: t.module === 'SST' ? 'SG-SST' : t.module,
          moduleTab: moduleTab,
          dueDate: t.dueDate,
          status: t.status === 'COMPLETADA' ? 'Completada' : isOverdue ? 'Vencida' : 'Pendiente',
          statusColor,
          system: t.module,
          severity: isCritical ? 'CRITICAL' : 'IN_PROGRESS',
          site: t.siteName || organization.sites?.[0]?.name || 'Sede Principal',
          isOverdue,
          isUpcoming
        };
      }).filter(r => {
        if (filterSite !== 'ALL' && r.site !== filterSite) return false;
        if (filterSystem !== 'ALL' && r.system !== filterSystem) return false;
        if (filterSeverity === 'CRITICAL' && !r.isOverdue) return false;
        if (filterSeverity === 'IN_PROGRESS' && r.status !== 'Pendiente' && r.status !== 'En proceso') return false;
        if (filterSeverity === 'COMPLIANT' && r.status !== 'Completada') return false;
        return true;
      });
    }

    // Actividades reales del Plan Anual de Trabajo (PAT)
    const patPendingRows = patDashboardStats.realPatActivities.map(act => {
      const occs = Array.isArray(act.monthlyOccurrences) ? act.monthlyOccurrences : [];
      const currentMonth = new Date().getMonth() + 1;
      const hasOverdue = occs.some(
        o => o.status === 'VENCIDA' || (o.month < currentMonth && o.status === 'PROGRAMADA')
      );
      const allDone =
        occs.length > 0 &&
        occs.every(
          o =>
            o.status === 'CUMPLIDA_VERIFICADA' ||
            o.status === 'EJECUTADA_PENDIENTE_VERIFICACION' ||
            o.status === 'CANCELADA'
        );
      const anyDone = occs.some(
        o =>
          o.status === 'CUMPLIDA_VERIFICADA' ||
          o.status === 'EJECUTADA_PENDIENTE_VERIFICACION'
      );
      const nextOcc = occs.find(o => o.status === 'PROGRAMADA' || o.status === 'EN_EJECUCION');
      const monthNamesShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const dueLabel = allDone
        ? 'Cumplida'
        : nextOcc
        ? `Mes: ${monthNamesShort[(nextOcc.month || 1) - 1]} ${annualWorkPlanDocument?.year || 2026}`
        : `${act.scheduledMonths?.length || occs.length} mes(es)`;

      return {
        id: `pat-pend-${act.id}`,
        title: `${act.code ? `${act.code}: ` : ''}${act.title}`,
        module: 'Plan Anual SST',
        moduleTab: 'sst',
        dueDate: dueLabel,
        status: allDone ? 'Completada' : hasOverdue ? 'Vencida' : anyDone ? 'En proceso' : 'Programada',
        statusColor: allDone
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : hasOverdue
          ? 'bg-rose-50 text-rose-700 border border-rose-200'
          : anyDone
          ? 'bg-sky-50 text-sky-700 border border-sky-200'
          : 'bg-amber-50 text-amber-700 border border-amber-200',
        system: 'SST',
        severity: hasOverdue ? 'CRITICAL' : 'IN_PROGRESS',
        site: organization.sites?.[0]?.name || 'Sede Principal',
        isOverdue: hasOverdue,
        isUpcoming: !hasOverdue && !allDone
      };
    });

    // Solo mostrar en Mis Pendientes los estándares que el usuario ya inició (EN_PROCESO o NO_CUMPLE)
    const activeStdRows = applicableStandards
      .filter(s => s.status === 'EN_PROCESO' || s.status === 'NO_CUMPLE')
      .map(s => ({
        id: `std-pend-${s.id}`,
        title: `Estándar ${s.code}: ${s.officialStandardName || s.title}`,
        module: 'SG-SST',
        moduleTab: 'sst',
        dueDate: s.status === 'EN_PROCESO' ? 'En ejecución' : 'Requiere plan',
        status: s.status === 'EN_PROCESO' ? 'En proceso' : 'No conforme',
        statusColor: s.status === 'EN_PROCESO'
          ? 'bg-sky-50 text-sky-700 border border-sky-200'
          : 'bg-rose-50 text-rose-700 border border-rose-200',
        system: 'SST',
        severity: s.status === 'NO_CUMPLE' ? 'CRITICAL' : 'IN_PROGRESS',
        site: organization.sites?.[0]?.name || 'Sede Principal',
        isOverdue: s.status === 'NO_CUMPLE',
        isUpcoming: s.status === 'EN_PROCESO'
      }));

    const combinedRows = [...patPendingRows, ...activeStdRows];

    if (combinedRows.length > 0) {
      return combinedRows.filter(r => {
        if (filterSystem !== 'ALL' && r.system !== filterSystem) return false;
        if (filterSeverity === 'CRITICAL' && !r.isOverdue) return false;
        if (filterSeverity === 'COMPLIANT' && r.status !== 'Completada') return false;
        return true;
      });
    }

    return [];
  }, [tasks, applicableStandards, patDashboardStats.realPatActivities, annualWorkPlanDocument?.year, filterSite, filterSystem, filterSeverity, isZeroClientAccount, organization.sites]);

  const filteredPendingRows = useMemo(() => {
    if (pendingFilter === 'OVERDUE') return pendingRows.filter(r => r.isOverdue);
    if (pendingFilter === 'UPCOMING') return pendingRows.filter(r => r.isUpcoming);
    return pendingRows;
  }, [pendingRows, pendingFilter]);

  // Handler: Download Executive PDF Report
  const handleDownloadReport = async () => {
    try {
      setIsGeneratingPdf(true);
      showNotification('Generando informe ejecutivo oficial en formato PDF...', 'info');

      const siteLabel = filterSite === 'ALL'
        ? 'Consolidado Todas las Sedes'
        : (organization.sites?.find(s => s.name === filterSite)?.name || filterSite);

      await downloadExecutiveDashboardPdf({
        organization,
        periodLabel: `${selectedPeriod} (${siteLabel})`,
        evaluatorName: `${userName} (Responsable HSEQ)`,
        complianceSST,
        totalStandards,
        cumplidosCount,
        enProcesoCount,
        noConformesCount,
        acpmStats,
        findingsStats,
        evidenceStats,
        phvaBreakdown: phvaMetrics,
        systemsCompliance,
        pendingTasks: filteredPendingRows.map(r => ({
          title: r.title,
          module: r.module,
          dueDate: r.dueDate,
          status: r.status
        }))
      });

      showNotification('Informe Ejecutivo Gerencial PDF descargado correctamente.', 'success');
    } catch (err) {
      console.error('Error al generar PDF del dashboard:', err);
      showNotification('Error al generar el PDF. Por favor verifica e intenta de nuevo.', 'warning');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Helper for Donut Circle Arcs (Circumference ~ 238.76 for r=38)
  const calcDonutCirc = (count: number, total: number) => {
    if (!total || total <= 0) return 0;
    return Math.round((count / total) * 238.76);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Greeting & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-500 shrink-0 mt-0.5 shadow-sm">
            <Sun className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Buenos días, {userName}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#0e7c8f] border border-teal-200 text-[10px] font-bold">
                Dashboard Ejecutivo
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
              Aquí tienes un resumen actualizado en tiempo real de la gestión HSEQ de tu organización.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Botón Descargar PDF */}
          <button
            onClick={handleDownloadReport}
            disabled={isGeneratingPdf}
            className="flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-[#0e7c8f] to-teal-600 hover:from-[#0b6372] hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md shadow-teal-700/20 transition-all disabled:opacity-50"
            title="Descargar informe oficial ejecutivo en formato PDF"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isGeneratingPdf ? 'Generando PDF...' : 'Descargar Informe PDF'}</span>
          </button>

          {/* Period selector dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowPeriodDropdown(!showPeriodDropdown)}
              className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 shadow-sm transition-all"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Periodo:</span>
              <span className="text-slate-900 font-semibold">{selectedPeriod}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
            </button>

            {showPeriodDropdown && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 z-40 text-xs animate-in fade-in slide-in-from-top-1">
                {[
                  'Enero - Diciembre 2024',
                  'Enero - Diciembre 2025',
                  'Periodo Actual 2026',
                  'Trimestre 1 (Q1 2024)',
                  'Trimestre 2 (Q2 2024)',
                  'Trimestre 3 (Q3 2024)',
                  'Trimestre 4 (Q4 2024)'
                ].map(p => (
                  <button
                    key={p}
                    onClick={() => {
                      setSelectedPeriod(p);
                      setShowPeriodDropdown(false);
                      showNotification(`Periodo actualizado a ${p}`, 'info');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg font-medium transition-colors ${
                      selectedPeriod === p ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filtros button */}
          <button
            onClick={() => setIsFilterModalOpen(true)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all border ${
              activeFiltersCount > 0
                ? 'bg-teal-50 text-[#0e7c8f] border-teal-300 font-extrabold ring-1 ring-teal-200'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
            title="Abrir panel de filtros globales"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0e7c8f]" />
            <span>Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-[#0e7c8f] text-white text-[10px] font-bold">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Active Filter Chips Bar */}
      {activeFiltersCount > 0 && (
        <div className="p-3 rounded-2xl bg-teal-50/70 border border-teal-200/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#0e7c8f] flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Filtros aplicados:
            </span>

            {filterSite !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-slate-800 font-semibold shadow-xs">
                <span>Sede: {filterSite}</span>
                <button onClick={() => setFilterSite('ALL')} className="text-slate-400 hover:text-rose-600">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filterSystem !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-slate-800 font-semibold shadow-xs">
                <span>Sistema: {filterSystem}</span>
                <button onClick={() => setFilterSystem('ALL')} className="text-slate-400 hover:text-rose-600">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filterQuarter !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-slate-800 font-semibold shadow-xs">
                <span>Trimestre: {filterQuarter}</span>
                <button onClick={() => setFilterQuarter('ALL')} className="text-slate-400 hover:text-rose-600">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {filterSeverity !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-slate-800 font-semibold shadow-xs">
                <span>Estado: {filterSeverity === 'CRITICAL' ? 'Críticos/Vencidos' : filterSeverity === 'IN_PROGRESS' ? 'En Proceso' : 'Al Día'}</span>
                <button onClick={() => setFilterSeverity('ALL')} className="text-slate-400 hover:text-rose-600">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          <button
            onClick={clearAllFilters}
            className="text-xs font-bold text-teal-800 hover:text-rose-600 flex items-center gap-1 underline underline-offset-2"
          >
            <RefreshCw className="w-3 h-3" /> Limpiar todos los filtros
          </button>
        </div>
      )}

      {/* Welcome / Onboarding Banner for New Platform Accounts */}
      {(complianceSST === 0 && cumplidosCount === 0 && enProcesoCount === 0 && evidenceStats.total === 0) && !isStarkingAccount(organization.name) && !isStarkingAccount(user?.usuario) && (
        <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-slate-900 rounded-2xl p-5 text-white shadow-lg border border-teal-700/40 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-teal-400" />
                  Nueva Cuenta • Inicio de Gestión HSEQ
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                Tu plataforma está lista para comenzar
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                El Dashboard Ejecutivo se alimenta dinámicamente en tiempo real de cada módulo conforme ingreses información. Los indicadores iniciales comienzan en ceros y se actualizarán de forma automática con tus registros.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-teal-200">
                <span className="inline-flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700">
                  <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold flex items-center justify-center">1</span>
                  Completar Perfil y Sedes
                </span>
                <span className="inline-flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700">
                  <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold flex items-center justify-center">2</span>
                  Autoevaluación Res. 0312
                </span>
                <span className="inline-flex items-center gap-1 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700">
                  <span className="w-4 h-4 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold flex items-center justify-center">3</span>
                  Registrar Trabajadores & Peligros
                </span>
              </div>
            </div>
            <div className="flex flex-row md:flex-col gap-2 shrink-0">
              {onOpenCompanyModal && (
                <button
                  onClick={onOpenCompanyModal}
                  className="px-3.5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/20 transition-all cursor-pointer"
                >
                  <span>Completar Perfil</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => setActiveTab('sst')}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/10 transition-all cursor-pointer"
              >
                <span>Iniciar Autoevaluación</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Top 5 Executive Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Cumplimiento Global SG-SST */}
        {(() => {
          const isSelected = selectedCategory?.type === 'KPI' && selectedCategory.id === 'KPI_CUMPLIMIENTO';
          return (
            <div
              onClick={() => handleSelectCategory({
                type: 'KPI',
                id: 'KPI_CUMPLIMIENTO',
                label: `Cumplimiento Global SG-SST (${complianceSST}%)`,
                parentChart: 'Tarjetas KPI'
              })}
              className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-sky-500 border-sky-400 bg-sky-50/20 shadow-md'
                  : 'border-slate-200/80 shadow-sm hover:border-emerald-400 hover:shadow-md'
              }`}
              title="Clic para ver registros que componen el Cumplimiento Global"
            >
              <div className="flex items-start justify-between">
                {/* Donut SVG Ring */}
                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-100"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={complianceSST === 0 ? 'text-slate-200' : 'text-emerald-500 transition-all duration-700'}
                      strokeDasharray={`${complianceSST}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-slate-800">
                    {complianceSST}%
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </div>

              <div className="mt-3">
                <div className="text-2xl font-black text-slate-900 tracking-tight">{complianceSST}%</div>
                <div className="text-xs font-bold text-slate-800 leading-tight">Cumplimiento Global</div>
                <div className="text-[11px] text-slate-500">SG-SST (Decreto 1072)</div>
                {complianceSST === 0 ? (
                  <div className="text-[10px] font-medium text-slate-500 mt-1 line-clamp-1">
                    Pendiente autoevaluación (Res. 0312)
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 mt-1">
                    <span>↑ {complianceSST >= 80 ? '6%' : '3%'}</span>
                    <span className="text-slate-400 font-normal">vs. periodo anterior</span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Card 2: Estándares Aplicables */}
        {(() => {
          const isSelected = selectedCategory?.type === 'KPI' && selectedCategory.id === 'KPI_ESTANDARES';
          return (
            <div
              onClick={() => handleSelectCategory({
                type: 'KPI',
                id: 'KPI_ESTANDARES',
                label: `${totalStandards} Estándares Aplicables (SG-SST)`,
                parentChart: 'Tarjetas KPI'
              })}
              className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-sky-500 border-sky-400 bg-sky-50/20 shadow-md'
                  : 'border-slate-200/80 shadow-sm hover:border-sky-400 hover:shadow-md'
              }`}
              title="Clic para ver catálogo de estándares aplicables"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-sky-600 transition-colors" />
              </div>

              <div className="mt-2">
                <div className="text-2xl font-black text-slate-900 tracking-tight">{totalStandards}</div>
                <div className="text-xs font-bold text-slate-800">Estándares Aplicables</div>
                <div className="space-y-1 mt-2 text-[11px] font-medium">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span><strong className="text-slate-800">{cumplidosCount}</strong> Cumplidos</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    <span><strong className="text-slate-800">{enProcesoCount}</strong> En proceso</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span><strong className="text-slate-800">{noConformesCount}</strong> No conformes</span>
                  </div>
                  {pendientesCount > 0 && (
                    <div className="flex items-center gap-1.5 text-slate-500 text-[10px] pt-0.5">
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      <span><strong className="text-slate-700">{pendientesCount}</strong> Pendientes evaluar</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Card 3: Acciones ACPM Abiertas */}
        {(() => {
          const isSelected = selectedCategory?.type === 'KPI' && selectedCategory.id === 'KPI_ACPM';
          return (
            <div
              onClick={() => handleSelectCategory({
                type: 'KPI',
                id: 'KPI_ACPM',
                label: `${acpmStats.total} Acciones ACPM Abiertas`,
                parentChart: 'Tarjetas KPI'
              })}
              className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-sky-500 border-sky-400 bg-sky-50/20 shadow-md'
                  : 'border-slate-200/80 shadow-sm hover:border-purple-400 hover:shadow-md'
              }`}
              title="Clic para ver detalle de acciones ACPM abiertas"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-purple-600 transition-colors" />
              </div>

              <div className="mt-2">
                <div className="text-2xl font-black text-slate-900 tracking-tight">{acpmStats.total}</div>
                <div className="text-xs font-bold text-slate-800">Acciones ACPM Abiertas</div>
                <div className="space-y-1 mt-2 text-[11px] font-medium">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    <span><strong className="text-slate-800">{acpmStats.enEjecucion}</strong> En ejecución</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span><strong className="text-slate-800">{acpmStats.vencidas}</strong> Vencidas</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span><strong className="text-slate-800">{acpmStats.porVerificar}</strong> Por verificar</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Card 4: Hallazgos sin Plan */}
        {(() => {
          const isSelected = selectedCategory?.type === 'KPI' && selectedCategory.id === 'KPI_HALLAZGOS';
          return (
            <div
              onClick={() => handleSelectCategory({
                type: 'KPI',
                id: 'KPI_HALLAZGOS',
                label: `${findingsStats.total} Hallazgos sin Plan Asignado`,
                parentChart: 'Tarjetas KPI'
              })}
              className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-sky-500 border-sky-400 bg-sky-50/20 shadow-md'
                  : 'border-slate-200/80 shadow-sm hover:border-amber-400 hover:shadow-md'
              }`}
              title="Clic para ver detalle de hallazgos sin plan"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-amber-600 transition-colors" />
              </div>

              <div className="mt-2">
                <div className="text-2xl font-black text-slate-900 tracking-tight">{findingsStats.total}</div>
                <div className="text-xs font-bold text-slate-800">Hallazgos sin Plan</div>
                <div className="space-y-1 mt-2 text-[11px] font-medium">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span><strong className="text-slate-800">{findingsStats.criticos}</strong> Críticos</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span><strong className="text-slate-800">{findingsStats.altos}</strong> Altos</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-slate-400" />
                    <span><strong className="text-slate-800">{findingsStats.mediosBajos}</strong> Medios / Bajos</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Card 5: Evidencias por Actualizar */}
        {(() => {
          const isSelected = selectedCategory?.type === 'KPI' && selectedCategory.id === 'KPI_EVIDENCIAS';
          return (
            <div
              onClick={() => handleSelectCategory({
                type: 'KPI',
                id: 'KPI_EVIDENCIAS',
                label: `${evidenceStats.total} Evidencias por Actualizar`,
                parentChart: 'Tarjetas KPI'
              })}
              className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
                isSelected
                  ? 'ring-2 ring-sky-500 border-sky-400 bg-sky-50/20 shadow-md'
                  : 'border-slate-200/80 shadow-sm hover:border-emerald-400 hover:shadow-md'
              }`}
              title="Clic para ver evidencias y documentos por actualizar"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </div>

              <div className="mt-2">
                <div className="text-2xl font-black text-slate-900 tracking-tight">{evidenceStats.total}</div>
                <div className="text-xs font-bold text-slate-800">Evidencias por Actualizar</div>
                <div className="space-y-1 mt-2 text-[11px] font-medium">
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span><strong className="text-slate-800">{evidenceStats.vencidas}</strong> Vencidas</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span><strong className="text-slate-800">{evidenceStats.enRevision}</strong> En revisión</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span><strong className="text-slate-800">{evidenceStats.pendientes}</strong> Pendientes</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Floating Interactive Tooltip Banner (Fixed overlay to guarantee ZERO layout shift and eliminate flickering) */}
      {hoveredTooltip && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-2xl bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl border border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 pointer-events-auto">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 mt-0.5 sm:mt-0 ring-4 ring-white/10"
              style={{ backgroundColor: hoveredTooltip.color }}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-xs text-white">{hoveredTooltip.title}:</span>
                <span className="text-xs font-black text-cyan-300">{hoveredTooltip.value}</span>
                {hoveredTooltip.percentage && (
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                    {hoveredTooltip.percentage}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-300 font-normal mt-0.5 line-clamp-1">
                {hoveredTooltip.normRef}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <button
              onClick={() => setActiveTab(hoveredTooltip.targetTab)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-sky-500 hover:from-teal-400 hover:to-sky-400 text-slate-950 font-black text-xs flex items-center gap-1 shadow-sm transition-transform active:scale-95"
            >
              <span>{hoveredTooltip.actionText}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setHoveredTooltip(null)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Cerrar detalle"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Sub-tabs Bar (Solo subsistemas contratados según organization.activeModules) */}
      <div className="flex items-center gap-1 sm:gap-3 border-b border-slate-200 overflow-x-auto text-xs font-bold">
        {[
          { key: 'GENERAL', label: 'Visión General', isContracted: true },
          { key: 'SST', label: 'SG-SST', isContracted: isSstContracted },
          { key: 'AMBIENTAL', label: 'Ambiental', isContracted: isAmbientalContracted },
          { key: 'PESV', label: 'PESV', isContracted: isPesvContracted },
          { key: 'ISO', label: 'Sistemas ISO', isContracted: isIsoContracted }
        ]
          .filter(tab => tab.isContracted)
          .map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTabSub(tab.key as any)}
              className={`py-2.5 px-4 rounded-t-xl transition-all border-b-2 whitespace-nowrap ${
                activeTab === tab.key
                  ? 'border-emerald-600 text-emerald-700 bg-white shadow-sm font-extrabold'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
      </div>

      {/* 4. Tab 1: Visión General (Exact 3-Row Grid as in Screenshot) */}
      {activeTab === 'GENERAL' && (
        <div className="space-y-6">
          {/* Row 1: 3 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 1: Estado de los Estándares - SG-SST (Donut) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Estado de los Estándares – SG-SST
                  </h3>
                  <span className="text-[10px] text-teal-700 font-semibold">
                    Interactivo • Clic en el gráfico para ir al módulo
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('sst')}
                  className="text-[11px] font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1 transition-colors"
                >
                  <span>SG-SST</span> <ArrowUpRight className="w-3 h-3 text-slate-400" />
                </button>
              </div>

              <div className="flex items-center justify-around py-3">
                {/* SVG Donut */}
                <div
                  className="relative w-36 h-36 flex items-center justify-center shrink-0 cursor-pointer"
                  onClick={() => handleSelectCategory({
                    type: 'STANDARD_STATUS',
                    id: 'CUMPLE',
                    label: 'Estándares Cumplidos (SG-SST)',
                    parentChart: 'Estado de los Estándares'
                  })}
                  title="Clic para ver detalle de estándares"
                >
                  {(() => {
                    const c1 = calcDonutCirc(cumplidosCount, totalStandards);
                    const c2 = calcDonutCirc(enProcesoCount, totalStandards);
                    const c3 = calcDonutCirc(noConformesCount, totalStandards);
                    const off2 = -c1;
                    const off3 = -(c1 + c2);

                    const isCumpleSelected = selectedCategory?.type === 'STANDARD_STATUS' && selectedCategory.id === 'CUMPLE';
                    const isProcSelected = selectedCategory?.type === 'STANDARD_STATUS' && selectedCategory.id === 'EN_PROCESO';
                    const isNoConfSelected = selectedCategory?.type === 'STANDARD_STATUS' && selectedCategory.id === 'NO_CONFORME';

                    return (
                      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 100 100">
                        {/* Base neutral ring */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#f1f5f9"
                          strokeWidth="12"
                          fill="none"
                        />
                        {/* Cumplidos */}
                        {c1 > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#10b981"
                            strokeWidth={isCumpleSelected ? "15" : "12"}
                            fill="none"
                            strokeDasharray={`${c1} 239`}
                            strokeDashoffset="0"
                            className="hover:opacity-80 transition-all cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCategory({
                                type: 'STANDARD_STATUS',
                                id: 'CUMPLE',
                                label: 'Estándares Cumplidos (SG-SST)',
                                parentChart: 'Estado de los Estándares'
                              });
                            }}
                            onMouseEnter={() => setHoveredTooltip({
                              chartId: 'std-cump',
                              title: 'Estándares Cumplidos',
                              subtitle: 'SG-SST Res. 0312 de 2019',
                              value: `${cumplidosCount} de ${totalStandards}`,
                              percentage: `${totalStandards > 0 ? Math.round((cumplidosCount / totalStandards) * 100) : 0}%`,
                              normRef: 'Requisitos verificados con evidencia documental y operativa',
                              targetTab: 'sst',
                              actionText: 'Ver en SG-SST',
                              color: '#10b981'
                            })}
                            onMouseLeave={() => setHoveredTooltip(null)}
                          />
                        )}
                        {/* En proceso */}
                        {c2 > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#0ea5e9"
                            strokeWidth={isProcSelected ? "15" : "12"}
                            fill="none"
                            strokeDasharray={`${c2} 239`}
                            strokeDashoffset={off2}
                            className="hover:opacity-80 transition-all cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCategory({
                                type: 'STANDARD_STATUS',
                                id: 'EN_PROCESO',
                                label: 'Estándares En Proceso',
                                parentChart: 'Estado de los Estándares'
                              });
                            }}
                            onMouseEnter={() => setHoveredTooltip({
                              chartId: 'std-proc',
                              title: 'Estándares En Proceso',
                              subtitle: 'SG-SST Res. 0312 de 2019',
                              value: `${enProcesoCount} de ${totalStandards}`,
                              percentage: `${totalStandards > 0 ? Math.round((enProcesoCount / totalStandards) * 100) : 0}%`,
                              normRef: 'Estándares en etapa de implementación o actualización documental',
                              targetTab: 'sst',
                              actionText: 'Ver en SG-SST',
                              color: '#0ea5e9'
                            })}
                            onMouseLeave={() => setHoveredTooltip(null)}
                          />
                        )}
                        {/* No conformes */}
                        {c3 > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#ef4444"
                            strokeWidth={isNoConfSelected ? "15" : "12"}
                            fill="none"
                            strokeDasharray={`${c3} 239`}
                            strokeDashoffset={off3}
                            className="hover:opacity-80 transition-all cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCategory({
                                type: 'STANDARD_STATUS',
                                id: 'NO_CONFORME',
                                label: 'Estándares No Conformes',
                                parentChart: 'Estado de los Estándares'
                              });
                            }}
                            onMouseEnter={() => setHoveredTooltip({
                              chartId: 'std-noconf',
                              title: 'Estándares No Conformes',
                              subtitle: 'SG-SST Res. 0312 de 2019',
                              value: `${noConformesCount} de ${totalStandards}`,
                              percentage: `${totalStandards > 0 ? Math.round((noConformesCount / totalStandards) * 100) : 0}%`,
                              normRef: 'Brechas críticas normativas que requieren plan de mejora inmediato',
                              targetTab: 'sst',
                              actionText: 'Resolver en SG-SST',
                              color: '#ef4444'
                            })}
                            onMouseLeave={() => setHoveredTooltip(null)}
                          />
                        )}
                      </svg>
                    );
                  })()}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-xl font-black text-slate-900 leading-tight">
                      {cumplidosCount > 0 ? cumplidosCount : totalStandards}
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      {cumplidosCount > 0 ? 'Cumplidos' : 'Estándares'}
                    </span>
                  </div>
                </div>

                {/* Legend with interactive clicks */}
                <div className="space-y-1.5 text-xs font-medium">
                  {(() => {
                    const isCumpleSelected = selectedCategory?.type === 'STANDARD_STATUS' && selectedCategory.id === 'CUMPLE';
                    const isProcSelected = selectedCategory?.type === 'STANDARD_STATUS' && selectedCategory.id === 'EN_PROCESO';
                    const isNoConfSelected = selectedCategory?.type === 'STANDARD_STATUS' && selectedCategory.id === 'NO_CONFORME';

                    return (
                      <>
                        <div
                          onClick={() => handleSelectCategory({
                            type: 'STANDARD_STATUS',
                            id: 'CUMPLE',
                            label: 'Estándares Cumplidos (SG-SST)',
                            parentChart: 'Estado de los Estándares'
                          })}
                          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                            isCumpleSelected
                              ? 'ring-2 ring-sky-500 bg-sky-50/80 border border-sky-300 font-bold'
                              : 'hover:bg-slate-50'
                          }`}
                          title="Clic para ver detalle de estándares cumplidos"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                          <span className="text-slate-700 font-semibold">{cumplidosCount} Cumplidos ({totalStandards > 0 ? Math.round((cumplidosCount / totalStandards) * 100) : 0}%)</span>
                        </div>

                        <div
                          onClick={() => handleSelectCategory({
                            type: 'STANDARD_STATUS',
                            id: 'EN_PROCESO',
                            label: 'Estándares En Proceso',
                            parentChart: 'Estado de los Estándares'
                          })}
                          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                            isProcSelected
                              ? 'ring-2 ring-sky-500 bg-sky-50/80 border border-sky-300 font-bold'
                              : 'hover:bg-slate-50'
                          }`}
                          title="Clic para ver detalle de estándares en proceso"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
                          <span className="text-slate-700 font-semibold">{enProcesoCount} En proceso ({totalStandards > 0 ? Math.round((enProcesoCount / totalStandards) * 100) : 0}%)</span>
                        </div>

                        <div
                          onClick={() => handleSelectCategory({
                            type: 'STANDARD_STATUS',
                            id: 'NO_CONFORME',
                            label: 'Estándares No Conformes',
                            parentChart: 'Estado de los Estándares'
                          })}
                          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                            isNoConfSelected
                              ? 'ring-2 ring-sky-500 bg-sky-50/80 border border-sky-300 font-bold'
                              : 'hover:bg-slate-50'
                          }`}
                          title="Clic para ver no conformidades"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                          <span className="text-slate-700 font-semibold">{noConformesCount} No conformes ({totalStandards > 0 ? Math.round((noConformesCount / totalStandards) * 100) : 0}%)</span>
                        </div>

                        {pendientesCount > 0 && (
                          <div className="flex items-center gap-2 p-1.5 rounded-xl text-slate-500">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                            <span className="text-slate-600 font-semibold">{pendientesCount} Pendientes evaluar</span>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Chart 2: Cumplimiento por Fase PHVA (Vertical Bars) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Cumplimiento por Fase PHVA
                  </h3>
                  <span className="text-[10px] text-teal-700 font-semibold">
                    Interactivo • Clic en cualquier fase para ver registros
                  </span>
                </div>
                <button
                  onClick={() => handleSelectCategory({
                    type: 'PHVA',
                    id: 'PLANEAR',
                    label: 'Ciclo PHVA',
                    parentChart: 'Cumplimiento por Fase PHVA'
                  })}
                  className="text-[11px] font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1 transition-colors"
                >
                  <span>Ciclo PHVA</span> <ArrowUpRight className="w-3 h-3 text-slate-400" />
                </button>
              </div>

              {/* Bar container */}
              <div className="relative pt-4 pb-2 px-3">
                {/* Y-axis guidelines */}
                <div className="absolute inset-x-3 top-4 bottom-8 flex flex-col justify-between pointer-events-none opacity-20 border-b border-slate-300">
                  <div className="border-b border-dashed border-slate-400 w-full" />
                  <div className="border-b border-dashed border-slate-400 w-full" />
                  <div className="border-b border-dashed border-slate-400 w-full" />
                  <div className="border-b border-dashed border-slate-400 w-full" />
                </div>

                <div className="h-36 flex items-end justify-around gap-2 pt-2">
                  {/* Planear */}
                  {(() => {
                    const isSelected = selectedCategory?.type === 'PHVA' && selectedCategory.id === 'PLANEAR';
                    return (
                      <div
                        onClick={() => handleSelectCategory({
                          type: 'PHVA',
                          id: 'PLANEAR',
                          label: 'Planear',
                          parentChart: 'Cumplimiento por Fase PHVA'
                        })}
                        onMouseEnter={() => setHoveredTooltip({
                          chartId: 'phva-p',
                          title: 'Fase I: Planear',
                          subtitle: 'Decreto 1072 Art. 2.2.4.6.4 al 2.2.4.6.14',
                          value: `${phvaMetrics.planear}% de cumplimiento`,
                          normRef: 'Política, Objetivos, Matriz Legal, Presupuesto y Plan Anual de Trabajo',
                          targetTab: 'sst',
                          actionText: 'Ver registros de Planear',
                          color: '#10b981'
                        })}
                        onMouseLeave={() => setHoveredTooltip(null)}
                        className={`flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group p-1.5 rounded-xl transition-all ${
                          isSelected
                            ? 'ring-2 ring-sky-500 bg-sky-50/70 border border-sky-300 shadow-2xs font-bold'
                            : 'hover:bg-slate-50/80'
                        }`}
                        title="Clic para ver requisitos de la fase Planear"
                      >
                        <span className="text-[11px] font-bold text-slate-800 group-hover:text-emerald-600 transition-colors">{phvaMetrics.planear}%</span>
                        <div className="w-full max-w-[42px] bg-emerald-500 rounded-t-md transition-all duration-500 group-hover:bg-emerald-400 group-hover:scale-y-105 origin-bottom" style={{ height: `${phvaMetrics.planear}%` }} />
                        <span className="text-[11px] text-slate-600 font-semibold mt-1 group-hover:text-slate-900">Planear</span>
                      </div>
                    );
                  })()}

                  {/* Hacer */}
                  {(() => {
                    const isSelected = selectedCategory?.type === 'PHVA' && selectedCategory.id === 'HACER';
                    return (
                      <div
                        onClick={() => handleSelectCategory({
                          type: 'PHVA',
                          id: 'HACER',
                          label: 'Hacer',
                          parentChart: 'Cumplimiento por Fase PHVA'
                        })}
                        onMouseEnter={() => setHoveredTooltip({
                          chartId: 'phva-h',
                          title: 'Fase II: Hacer',
                          subtitle: 'Decreto 1072 Art. 2.2.4.6.15 al 2.2.4.6.28',
                          value: `${phvaMetrics.hacer}% de cumplimiento`,
                          normRef: 'Gestión de Peligros, Capacitación, Medidas de Prevención y Preparación ante Emergencias',
                          targetTab: 'sst',
                          actionText: 'Ver registros de Hacer',
                          color: '#0ea5e9'
                        })}
                        onMouseLeave={() => setHoveredTooltip(null)}
                        className={`flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group p-1.5 rounded-xl transition-all ${
                          isSelected
                            ? 'ring-2 ring-sky-500 bg-sky-50/70 border border-sky-300 shadow-2xs font-bold'
                            : 'hover:bg-slate-50/80'
                        }`}
                        title="Clic para ver requisitos de la fase Hacer"
                      >
                        <span className="text-[11px] font-bold text-slate-800 group-hover:text-sky-600 transition-colors">{phvaMetrics.hacer}%</span>
                        <div className="w-full max-w-[42px] bg-sky-500 rounded-t-md transition-all duration-500 group-hover:bg-sky-400 group-hover:scale-y-105 origin-bottom" style={{ height: `${phvaMetrics.hacer}%` }} />
                        <span className="text-[11px] text-slate-600 font-semibold mt-1 group-hover:text-slate-900">Hacer</span>
                      </div>
                    );
                  })()}

                  {/* Verificar */}
                  {(() => {
                    const isSelected = selectedCategory?.type === 'PHVA' && selectedCategory.id === 'VERIFICAR';
                    return (
                      <div
                        onClick={() => handleSelectCategory({
                          type: 'PHVA',
                          id: 'VERIFICAR',
                          label: 'Verificar',
                          parentChart: 'Cumplimiento por Fase PHVA'
                        })}
                        onMouseEnter={() => setHoveredTooltip({
                          chartId: 'phva-v',
                          title: 'Fase III: Verificar',
                          subtitle: 'Decreto 1072 Art. 2.2.4.6.29 al 2.2.4.6.32',
                          value: `${phvaMetrics.verificar}% de cumplimiento`,
                          normRef: 'Auditorías internas del SG-SST, revisión por la dirección e investigación de incidentes',
                          targetTab: 'sst',
                          actionText: 'Ver registros de Verificar',
                          color: '#6366f1'
                        })}
                        onMouseLeave={() => setHoveredTooltip(null)}
                        className={`flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group p-1.5 rounded-xl transition-all ${
                          isSelected
                            ? 'ring-2 ring-sky-500 bg-sky-50/70 border border-sky-300 shadow-2xs font-bold'
                            : 'hover:bg-slate-50/80'
                        }`}
                        title="Clic para ver requisitos de la fase Verificar"
                      >
                        <span className="text-[11px] font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{phvaMetrics.verificar}%</span>
                        <div className="w-full max-w-[42px] bg-indigo-500 rounded-t-md transition-all duration-500 group-hover:bg-indigo-400 group-hover:scale-y-105 origin-bottom" style={{ height: `${phvaMetrics.verificar}%` }} />
                        <span className="text-[11px] text-slate-600 font-semibold mt-1 group-hover:text-slate-900">Verificar</span>
                      </div>
                    );
                  })()}

                  {/* Actuar */}
                  {(() => {
                    const isSelected = selectedCategory?.type === 'PHVA' && selectedCategory.id === 'ACTUAR';
                    return (
                      <div
                        onClick={() => handleSelectCategory({
                          type: 'PHVA',
                          id: 'ACTUAR',
                          label: 'Actuar',
                          parentChart: 'Cumplimiento por Fase PHVA'
                        })}
                        onMouseEnter={() => setHoveredTooltip({
                          chartId: 'phva-a',
                          title: 'Fase IV: Actuar',
                          subtitle: 'Decreto 1072 Art. 2.2.4.6.33 al 2.2.4.6.34',
                          value: `${phvaMetrics.actuar}% de cumplimiento`,
                          normRef: 'Acciones Correctivas y Preventivas (ACPM) y mejora continua del sistema',
                          targetTab: 'sst',
                          actionText: 'Ver registros de Actuar',
                          color: '#f59e0b'
                        })}
                        onMouseLeave={() => setHoveredTooltip(null)}
                        className={`flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group p-1.5 rounded-xl transition-all ${
                          isSelected
                            ? 'ring-2 ring-sky-500 bg-sky-50/70 border border-sky-300 shadow-2xs font-bold'
                            : 'hover:bg-slate-50/80'
                        }`}
                        title="Clic para ver requisitos de la fase Actuar"
                      >
                        <span className="text-[11px] font-bold text-slate-800 group-hover:text-amber-600 transition-colors">{phvaMetrics.actuar}%</span>
                        <div className="w-full max-w-[42px] bg-amber-500 rounded-t-md transition-all duration-500 group-hover:bg-amber-400 group-hover:scale-y-105 origin-bottom" style={{ height: `${phvaMetrics.actuar}%` }} />
                        <span className="text-[11px] text-slate-600 font-semibold mt-1 group-hover:text-slate-900">Actuar</span>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Chart 3: Hallazgos por Origen (Donut) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Hallazgos por Origen
                  </h3>
                  <span className="text-[10px] text-teal-700 font-semibold">
                    Interactivo • Clic en el origen para ver sus hallazgos
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                  Últimos 12 meses ↕
                </span>
              </div>

              <div className="flex items-center justify-around py-3">
                {/* SVG Donut */}
                <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                  {(() => {
                    const totalH = hallazgosOrigins.reduce((a, b) => a + b.count, 0);
                    let runningOffset = 0;

                    return (
                      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 100 100">
                        {/* Base neutral ring */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#f1f5f9"
                          strokeWidth="12"
                          fill="none"
                        />
                        {totalH > 0 && hallazgosOrigins.map(h => {
                          const arc = calcDonutCirc(h.count, totalH);
                          const currentOffset = runningOffset;
                          runningOffset -= arc;
                          const isSelected = selectedCategory?.type === 'ORIGIN' && selectedCategory.id === h.id;

                          return (
                            <circle
                              key={h.id}
                              cx="50"
                              cy="50"
                              r="38"
                              stroke={h.color}
                              strokeWidth={isSelected ? "15" : "12"}
                              fill="none"
                              strokeDasharray={`${arc} 239`}
                              strokeDashoffset={currentOffset}
                              className="hover:opacity-80 transition-all cursor-pointer"
                              onClick={() => handleSelectCategory({
                                type: 'ORIGIN',
                                id: h.id,
                                label: h.name,
                                parentChart: 'Hallazgos por Origen'
                              })}
                              onMouseEnter={() => setHoveredTooltip({
                                chartId: `hallazgo-${h.id}`,
                                title: `Hallazgos de ${h.name}`,
                                subtitle: 'Fuente de Identificación',
                                value: `${h.count} hallazgos`,
                                percentage: `${h.pct}% del total`,
                                normRef: h.norm,
                                targetTab: h.targetTab,
                                actionText: `Ver hallazgos de ${h.name}`,
                                color: h.color
                              })}
                              onMouseLeave={() => setHoveredTooltip(null)}
                            />
                          );
                        })}
                      </svg>
                    );
                  })()}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-xl font-black text-slate-900 leading-tight">
                      {hallazgosOrigins.reduce((a, b) => a + b.count, 0)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold">Hallazgos</span>
                  </div>
                </div>

                {/* Legend matching user screenshot with blue border when selected */}
                <div className="space-y-1.5 text-xs font-medium">
                  {hallazgosOrigins.map(h => {
                    const isSelected = selectedCategory?.type === 'ORIGIN' && selectedCategory.id === h.id;
                    return (
                      <div
                        key={h.id}
                        onClick={() => handleSelectCategory({
                          type: 'ORIGIN',
                          id: h.id,
                          label: h.name,
                          parentChart: 'Hallazgos por Origen'
                        })}
                        className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                          isSelected
                            ? 'ring-2 ring-sky-500 bg-sky-50/90 border-2 border-sky-400 shadow-xs font-bold'
                            : 'hover:bg-slate-50'
                        }`}
                        title={`Clic para ver detalle de hallazgos de ${h.name}`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: h.color }} />
                        <span className="text-slate-700">
                          {h.name} <strong className="text-slate-900">{h.count} ({h.pct}%)</strong>
                        </span>
                      </div>
                    );
                  })}
                  {hallazgosOrigins.reduce((a, b) => a + b.count, 0) === 0 && (
                    <div className="text-[10px] text-slate-400 italic pt-0.5">
                      Sin hallazgos registrados aún
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: 3 Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chart 4: Acciones ACPM por Estado (Donut) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Acciones ACPM por Estado
                  </h3>
                  <span className="text-[10px] text-teal-700 font-semibold">
                    Interactivo • Clic en segmento o leyenda para ver detalle
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('acpm')}
                  className="text-[11px] font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1 transition-colors"
                >
                  <span>Módulo ACPM</span> <ArrowUpRight className="w-3 h-3 text-slate-400" />
                </button>
              </div>

              <div className="flex items-center justify-around py-3">
                {/* SVG Donut */}
                <div
                  className="relative w-36 h-36 flex items-center justify-center shrink-0 cursor-pointer"
                  onClick={() => handleSelectCategory({
                    type: 'ACPM_STATUS',
                    id: 'EJECUCION',
                    label: 'Acciones ACPM En Ejecución',
                    parentChart: 'Acciones ACPM por Estado',
                    subtitle: 'Planes de acción correctiva y de mejora en implementación',
                    iconType: 'settings'
                  })}
                  title="Clic para ver detalle de acciones en el panel inferior"
                >
                  {(() => {
                    const pctEjec = acpmStats.total > 0 ? Math.round((acpmStats.enEjecucion / acpmStats.total) * 100) : 0;
                    const pctVenc = acpmStats.total > 0 ? Math.round((acpmStats.vencidas / acpmStats.total) * 100) : 0;
                    const pctVerif = acpmStats.total > 0 ? Math.round((acpmStats.porVerificar / acpmStats.total) * 100) : 0;

                    const c1 = calcDonutCirc(acpmStats.enEjecucion, acpmStats.total);
                    const c2 = calcDonutCirc(acpmStats.vencidas, acpmStats.total);
                    const c3 = calcDonutCirc(acpmStats.porVerificar, acpmStats.total);
                    const off2 = -c1;
                    const off3 = -(c1 + c2);

                    return (
                      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 100 100">
                        {/* Base neutral ring */}
                        <circle
                          cx="50"
                          cy="50"
                          r="38"
                          stroke="#f1f5f9"
                          strokeWidth="12"
                          fill="none"
                        />
                        {c1 > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#0ea5e9"
                            strokeWidth="12"
                            fill="none"
                            strokeDasharray={`${c1} 239`}
                            strokeDashoffset="0"
                            className="hover:opacity-80 transition-all cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCategory({
                                type: 'ACPM_STATUS',
                                id: 'EJECUCION',
                                label: 'En Ejecución',
                                parentChart: 'Acciones ACPM por Estado',
                                subtitle: 'Acciones dentro de cronograma con tareas activas',
                                iconType: 'settings'
                              });
                            }}
                            onMouseEnter={() => setHoveredTooltip({
                              chartId: 'acpm-ejec',
                              title: 'Acciones En Ejecución',
                              subtitle: 'Planes de Acción en Implementación',
                              value: `${acpmStats.enEjecucion} de ${acpmStats.total}`,
                              percentage: `${pctEjec}%`,
                              normRef: 'Acciones dentro de su cronograma asignado con responsable y tareas activas',
                              targetTab: 'acpm',
                              actionText: 'Ver en Detalle Inferior',
                              color: '#0ea5e9'
                            })}
                            onMouseLeave={() => setHoveredTooltip(null)}
                          />
                        )}
                        {c2 > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#ef4444"
                            strokeWidth="12"
                            fill="none"
                            strokeDasharray={`${c2} 239`}
                            strokeDashoffset={off2}
                            className="hover:opacity-80 transition-all cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCategory({
                                type: 'ACPM_STATUS',
                                id: 'VENCIDAS',
                                label: 'Vencidas',
                                parentChart: 'Acciones ACPM por Estado',
                                subtitle: 'Planes de acción con fecha límite sobrepasada',
                                iconType: 'alert'
                              });
                            }}
                            onMouseEnter={() => setHoveredTooltip({
                              chartId: 'acpm-venc',
                              title: 'Acciones Vencidas',
                              subtitle: 'Alerta Crítica de Cumplimiento',
                              value: `${acpmStats.vencidas} de ${acpmStats.total}`,
                              percentage: `${pctVenc}%`,
                              normRef: 'Planes con fecha límite sobrepasada que requieren reasignación o justificación',
                              targetTab: 'acpm',
                              actionText: 'Ver en Detalle Inferior',
                              color: '#ef4444'
                            })}
                            onMouseLeave={() => setHoveredTooltip(null)}
                          />
                        )}
                        {c3 > 0 && (
                          <circle
                            cx="50"
                            cy="50"
                            r="38"
                            stroke="#f59e0b"
                            strokeWidth="12"
                            fill="none"
                            strokeDasharray={`${c3} 239`}
                            strokeDashoffset={off3}
                            className="hover:opacity-80 transition-all cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCategory({
                                type: 'ACPM_STATUS',
                                id: 'VERIFICAR',
                                label: 'Por Verificar Eficacia',
                                parentChart: 'Acciones ACPM por Estado',
                                subtitle: 'Acciones implementadas pendientes de evaluación de eficacia',
                                iconType: 'clock'
                              });
                            }}
                            onMouseEnter={() => setHoveredTooltip({
                              chartId: 'acpm-verif',
                              title: 'Por Verificar Eficacia',
                              subtitle: 'Validación de Cierre',
                              value: `${acpmStats.porVerificar} de ${acpmStats.total}`,
                              percentage: `${pctVerif}%`,
                              normRef: 'Acciones implementadas pendientes de evaluación de eficacia por el líder HSEQ',
                              targetTab: 'acpm',
                              actionText: 'Ver en Detalle Inferior',
                              color: '#f59e0b'
                            })}
                            onMouseLeave={() => setHoveredTooltip(null)}
                          />
                        )}
                      </svg>
                    );
                  })()}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-xl font-black text-slate-900 leading-tight">{acpmStats.total}</span>
                    <span className="text-[10px] text-slate-500 font-semibold">Acciones</span>
                  </div>
                </div>

                {/* Legend with interactive selection */}
                <div className="space-y-1.5 text-xs font-medium">
                  {(() => {
                    const pctEjec = acpmStats.total > 0 ? Math.round((acpmStats.enEjecucion / acpmStats.total) * 100) : 0;
                    const pctVenc = acpmStats.total > 0 ? Math.round((acpmStats.vencidas / acpmStats.total) * 100) : 0;
                    const pctVerif = acpmStats.total > 0 ? Math.round((acpmStats.porVerificar / acpmStats.total) * 100) : 0;

                    return (
                      <>
                        <div
                          onClick={() => handleSelectCategory({
                            type: 'ACPM_STATUS',
                            id: 'EJECUCION',
                            label: 'En Ejecución',
                            parentChart: 'Acciones ACPM por Estado',
                            subtitle: 'Acciones dentro de cronograma asignado con responsable y tareas activas',
                            iconType: 'settings'
                          })}
                          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                            selectedCategory?.type === 'ACPM_STATUS' && selectedCategory.id === 'EJECUCION'
                              ? 'ring-2 ring-sky-500 bg-sky-50/90 border border-sky-300 font-bold shadow-2xs'
                              : 'hover:bg-slate-50'
                          }`}
                          title="Clic para ver detalle de acciones en ejecución"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
                          <span className="text-slate-700">En ejecución <strong className="text-slate-900">{acpmStats.enEjecucion} ({pctEjec}%)</strong></span>
                        </div>
                        <div
                          onClick={() => handleSelectCategory({
                            type: 'ACPM_STATUS',
                            id: 'VENCIDAS',
                            label: 'Vencidas',
                            parentChart: 'Acciones ACPM por Estado',
                            subtitle: 'Planes con fecha límite sobrepasada que requieren reasignación',
                            iconType: 'alert'
                          })}
                          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                            selectedCategory?.type === 'ACPM_STATUS' && selectedCategory.id === 'VENCIDAS'
                              ? 'ring-2 ring-rose-500 bg-rose-50/90 border border-rose-300 font-bold shadow-2xs'
                              : 'hover:bg-slate-50'
                          }`}
                          title="Clic para ver detalle de acciones vencidas"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                          <span className="text-slate-700">Vencidas <strong className="text-slate-900">{acpmStats.vencidas} ({pctVenc}%)</strong></span>
                        </div>
                        <div
                          onClick={() => handleSelectCategory({
                            type: 'ACPM_STATUS',
                            id: 'VERIFICAR',
                            label: 'Por Verificar Eficacia',
                            parentChart: 'Acciones ACPM por Estado',
                            subtitle: 'Acciones implementadas pendientes de evaluación de eficacia por líder HSEQ',
                            iconType: 'clock'
                          })}
                          className={`flex items-center gap-2 p-1.5 rounded-xl cursor-pointer transition-all ${
                            selectedCategory?.type === 'ACPM_STATUS' && selectedCategory.id === 'VERIFICAR'
                              ? 'ring-2 ring-amber-500 bg-amber-50/90 border border-amber-300 font-bold shadow-2xs'
                              : 'hover:bg-slate-50'
                          }`}
                          title="Clic para ver detalle de acciones por verificar"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                          <span className="text-slate-700">Por verificar <strong className="text-slate-900">{acpmStats.porVerificar} ({pctVerif}%)</strong></span>
                        </div>
                        {acpmStats.total === 0 && (
                          <div className="text-[10px] text-slate-400 italic pt-0.5">
                            Sin acciones ACPM registradas
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Chart 5: Ejecución del Plan Anual de Trabajo (Line / Area) */}
            <div
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between pb-2 gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900">
                      Ejecución del Plan Anual de Trabajo
                    </h3>
                    {patDashboardStats.activeActivitiesCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 text-[9px] font-bold">
                        {patDashboardStats.activeActivitiesCount} act.
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] mt-1.5">
                    <button
                      onClick={() => handleSelectCategory({
                        type: 'PAT',
                        id: 'PROGRAMADAS',
                        label: 'Programadas',
                        parentChart: 'Plan Anual de Trabajo',
                        subtitle: 'Actividades programadas en el Plan de Trabajo Anual (Decreto 1072)',
                        iconType: 'calendar'
                      })}
                      className={`px-2 py-0.5 rounded-lg border transition-all flex items-center gap-1 ${
                        selectedCategory?.type === 'PAT' && selectedCategory.id === 'PROGRAMADAS'
                          ? 'bg-slate-200 text-slate-900 border-slate-400 font-bold ring-2 ring-slate-400'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                      title="Ver actividades programadas"
                    >
                      <span className="w-2 h-0.5 bg-slate-400" /> Programadas ({patDashboardStats.programadas})
                    </button>
                    <button
                      onClick={() => handleSelectCategory({
                        type: 'PAT',
                        id: 'EJECUTADAS',
                        label: 'Ejecutadas',
                        parentChart: 'Plan Anual de Trabajo',
                        subtitle: 'Actividades ejecutadas satisfactoriamente en el cronograma',
                        iconType: 'check'
                      })}
                      className={`px-2 py-0.5 rounded-lg border transition-all flex items-center gap-1 ${
                        selectedCategory?.type === 'PAT' && selectedCategory.id === 'EJECUTADAS'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-400 font-bold ring-2 ring-emerald-500'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                      title="Ver actividades ejecutadas"
                    >
                      <span className="w-2 h-0.5 bg-emerald-500" /> Ejecutadas ({patDashboardStats.ejecutadas})
                    </button>
                    <button
                      onClick={() => handleSelectCategory({
                        type: 'PAT',
                        id: 'VENCIDAS',
                        label: 'Vencidas',
                        parentChart: 'Plan Anual de Trabajo',
                        subtitle: 'Actividades del Plan Anual con fecha límite superada',
                        iconType: 'alert'
                      })}
                      className={`px-2 py-0.5 rounded-lg border transition-all flex items-center gap-1 ${
                        selectedCategory?.type === 'PAT' && selectedCategory.id === 'VENCIDAS'
                          ? 'bg-rose-100 text-rose-900 border-rose-400 font-bold ring-2 ring-rose-500'
                          : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      }`}
                      title="Ver actividades vencidas"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Vencidas ({patDashboardStats.vencidas})
                    </button>
                    <button
                      onClick={() => handleSelectCategory({
                        type: 'PAT',
                        id: 'PENDIENTES',
                        label: 'Pendientes',
                        parentChart: 'Plan Anual de Trabajo',
                        subtitle: 'Actividades del Plan Anual próximas por ejecutar',
                        iconType: 'clock'
                      })}
                      className={`px-2 py-0.5 rounded-lg border transition-all flex items-center gap-1 ${
                        selectedCategory?.type === 'PAT' && selectedCategory.id === 'PENDIENTES'
                          ? 'bg-amber-100 text-amber-900 border-amber-400 font-bold ring-2 ring-amber-500'
                          : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                      }`}
                      title="Ver actividades pendientes"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Pendientes ({patDashboardStats.pendientes})
                    </button>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] text-slate-400 block font-semibold">Avance</span>
                  <span className="text-base font-black text-emerald-600">{annualPlanAvance}%</span>
                  <button
                    onClick={() => setActiveTab('sst')}
                    className="block mt-0.5 text-[9px] font-bold text-teal-600 hover:text-teal-800 underline underline-offset-2"
                    title="Abrir módulo Plan Anual de Trabajo"
                  >
                    Ir al Plan Anual ↗
                  </button>
                </div>
              </div>

              {/* Line graph area SVG */}
              <div
                className="relative pt-2 cursor-pointer"
                onClick={() => handleSelectCategory({
                  type: 'PAT',
                  id: patDashboardStats.ejecutadas > 0 ? 'EJECUTADAS' : 'PROGRAMADAS',
                  label: patDashboardStats.ejecutadas > 0 ? 'Ejecutadas' : 'Programadas',
                  parentChart: 'Plan Anual de Trabajo',
                  subtitle: patDashboardStats.ejecutadas > 0
                    ? 'Actividades ejecutadas satisfactoriamente del Plan Anual'
                    : 'Actividades programadas en el Plan Anual de Trabajo',
                  iconType: patDashboardStats.ejecutadas > 0 ? 'check' : 'calendar'
                })}
                onMouseEnter={() => setHoveredTooltip({
                  chartId: 'pat-exec',
                  title: 'Plan Anual de Trabajo (Decreto 1072)',
                  subtitle: `${patDashboardStats.activeActivitiesCount} actividad(es) • ${patDashboardStats.programadas} entregas programadas`,
                  value: `${annualPlanAvance}% ejecutado (${patDashboardStats.ejecutadas}/${patDashboardStats.programadas})`,
                  normRef: 'Art. 2.2.4.6.8 Numeral 7 y Estándar 2.1.4 Res. 0312',
                  targetTab: 'sst',
                  actionText: 'Ver Detalle en Panel Inferior',
                  color: '#10b981'
                })}
                onMouseLeave={() => setHoveredTooltip(null)}
              >
                <svg className="w-full h-36" viewBox="0 0 300 100" preserveAspectRatio="none">
                  {/* Grid lines */}
                  <line x1="0" y1="20" x2="300" y2="20" stroke="#f1f5f9" strokeWidth="1" />
                  <line x1="0" y1="45" x2="300" y2="45" stroke="#f1f5f9" strokeWidth="1" />
                  <line x1="0" y1="70" x2="300" y2="70" stroke="#f1f5f9" strokeWidth="1" />
                  
                  {(patDashboardStats.programadas > 0 || patDashboardStats.activeActivitiesCount > 0 || annualPlanAvance > 0) ? (
                    <>
                      {/* Area fill for programmed */}
                      <polygon
                        fill="#64748b"
                        fillOpacity="0.06"
                        points={`${patDashboardStats.scheduledPolylinePoints} 292,100 8,100`}
                      />
                      {/* Area fill for executed */}
                      {patDashboardStats.ejecutadas > 0 && (
                        <polygon
                          fill="#10b981"
                          fillOpacity="0.14"
                          points={patDashboardStats.executedAreaPoints}
                        />
                      )}
                      {/* Programadas (Slate dashed line + dots) */}
                      <polyline
                        fill="none"
                        stroke="#64748b"
                        strokeWidth="1.8"
                        strokeDasharray="4 3"
                        points={patDashboardStats.scheduledPolylinePoints}
                      />
                      {patDashboardStats.scheduledCoords.map(pt =>
                        pt.count > 0 ? (
                          <circle
                            key={`sched-${pt.month}`}
                            cx={pt.x}
                            cy={pt.y}
                            r="2.5"
                            fill="#64748b"
                          />
                        ) : null
                      )}
                      {/* Ejecutadas (Emerald line with points) */}
                      <polyline
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        points={patDashboardStats.executedPolylinePoints}
                      />
                      {patDashboardStats.executedCoords.map(pt =>
                        pt.count > 0 ? (
                          <circle
                            key={`exec-${pt.month}`}
                            cx={pt.x}
                            cy={pt.y}
                            r="3"
                            fill="#10b981"
                          />
                        ) : null
                      )}
                      {patDashboardStats.ejecutadas === 0 && (
                        <text x="150" y="14" textAnchor="middle" className="text-[9.5px] fill-teal-700 font-bold">
                          {patDashboardStats.activeActivitiesCount} actividad(es) programada(s) ({patDashboardStats.programadas} en cronograma) • Clic para ver detalle
                        </text>
                      )}
                    </>
                  ) : (
                    <>
                      <line x1="0" y1="85" x2="300" y2="85" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="4 3" />
                      <text x="150" y="55" textAnchor="middle" className="text-[11px] fill-slate-400 font-medium">
                        Sin actividades programadas aún • Plan Anual
                      </text>
                    </>
                  )}
                </svg>

                <div className="flex justify-between text-[10px] text-slate-400 font-semibold px-1 pt-1">
                  <span>Ene</span>
                  <span>Feb</span>
                  <span>Mar</span>
                  <span>Abr</span>
                  <span>May</span>
                  <span>Jun</span>
                  <span>Jul</span>
                  <span>Ago</span>
                  <span>Sep</span>
                  <span>Oct</span>
                  <span>Nov</span>
                  <span>Dic</span>
                </div>
              </div>
            </div>

            {/* Chart 6: Cumplimiento por Sistema de Gestión (Horizontal Progress Bars) */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Cumplimiento por Sistema de Gestión
                  </h3>
                  <span className="text-[10px] text-teal-700 font-semibold">
                    Interactivo • Clic en la barra para ver detalle del sistema
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                  Sistemas HSEQ ↕
                </span>
              </div>

              <div className="space-y-3 py-1">
                {/* SG-SST */}
                <div
                  onClick={() => handleSelectCategory({
                    type: 'SYSTEM',
                    id: 'SST',
                    label: 'SG-SST (Decreto 1072)',
                    parentChart: 'Cumplimiento por Sistema',
                    subtitle: 'Seguridad y Salud en el Trabajo, Estándares Mínimos Res. 0312 y COPASST',
                    iconType: 'shield'
                  })}
                  onMouseEnter={() => setHoveredTooltip({
                    chartId: 'sys-sst',
                    title: 'Sistema de Gestión SG-SST',
                    subtitle: 'Decreto 1072 / Resolución 0312',
                    value: `${systemsCompliance.sst}% de cumplimiento`,
                    normRef: 'Seguridad y Salud en el Trabajo, Estándares Mínimos y COPASST',
                    targetTab: 'sst',
                    actionText: 'Ver Detalle en Panel Inferior',
                    color: '#f97316'
                  })}
                  onMouseLeave={() => setHoveredTooltip(null)}
                  className={`cursor-pointer group p-2 rounded-xl transition-all ${
                    selectedCategory?.type === 'SYSTEM' && selectedCategory.id === 'SST'
                      ? 'ring-2 ring-orange-500 bg-orange-50/90 border border-orange-300 font-bold shadow-2xs'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                  title="Clic para ver detalle de registros SG-SST"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-2 font-bold text-slate-800 group-hover:text-orange-600">
                      <HardHat className="w-4 h-4 text-orange-500" /> SG-SST
                    </span>
                    <span className="font-black text-slate-900">{systemsCompliance.sst}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div className="bg-orange-500 h-2.5 rounded-full transition-all duration-500 group-hover:bg-orange-400" style={{ width: `${systemsCompliance.sst}%` }} />
                  </div>
                </div>

                {/* Ambiental - Solo visible si está contratado */}
                {isAmbientalContracted && (
                  <div
                    onClick={() => handleSelectCategory({
                      type: 'SYSTEM',
                      id: 'AMBIENTAL',
                      label: 'Gestión Ambiental ISO 14001',
                      parentChart: 'Cumplimiento por Sistema',
                      subtitle: 'Huella de Carbono ISO 14064, Residuos RESPEL y Plan de Manejo',
                      iconType: 'layers'
                    })}
                    onMouseEnter={() => setHoveredTooltip({
                      chartId: 'sys-amb',
                      title: 'Gestión Ambiental ISO 14001',
                      subtitle: 'Huella de Carbono ISO 14064 & Residuos',
                      value: `${systemsCompliance.ambiental}% de cumplimiento`,
                      normRef: 'Emisiones Alcances 1, 2 y 3, RESPEL y Plan de Manejo Ambiental',
                      targetTab: 'ambiental',
                      actionText: 'Ver Detalle en Panel Inferior',
                      color: '#10b981'
                    })}
                    onMouseLeave={() => setHoveredTooltip(null)}
                    className={`cursor-pointer group p-2 rounded-xl transition-all ${
                      selectedCategory?.type === 'SYSTEM' && selectedCategory.id === 'AMBIENTAL'
                        ? 'ring-2 ring-emerald-500 bg-emerald-50/90 border border-emerald-300 font-bold shadow-2xs'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                    title="Clic para ver detalle de registros Ambientales"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-bold text-slate-800 group-hover:text-emerald-600">
                        <Leaf className="w-4 h-4 text-emerald-500" /> Ambiental
                      </span>
                      <span className="font-black text-slate-900">{systemsCompliance.ambiental}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-emerald-500 h-2.5 rounded-full transition-all duration-500 group-hover:bg-emerald-400" style={{ width: `${systemsCompliance.ambiental}%` }} />
                    </div>
                  </div>
                )}

                {/* PESV - Solo visible si está contratado */}
                {isPesvContracted && (
                  <div
                    onClick={() => handleSelectCategory({
                      type: 'SYSTEM',
                      id: 'PESV',
                      label: 'Seguridad Vial PESV (Res. 40595)',
                      parentChart: 'Cumplimiento por Sistema',
                      subtitle: '24 Pasos del Plan Estratégico de Seguridad Vial, Vehículos y Conductores',
                      iconType: 'settings'
                    })}
                    onMouseEnter={() => setHoveredTooltip({
                      chartId: 'sys-pesv',
                      title: 'Seguridad Vial PESV',
                      subtitle: 'Resolución 40595 de 2022',
                      value: `${systemsCompliance.pesv}% de cumplimiento`,
                      normRef: '24 Pasos del Plan Estratégico de Seguridad Vial, Vehículos y Conductores',
                      targetTab: 'pesv',
                      actionText: 'Ver Detalle en Panel Inferior',
                      color: '#0ea5e9'
                    })}
                    onMouseLeave={() => setHoveredTooltip(null)}
                    className={`cursor-pointer group p-2 rounded-xl transition-all ${
                      selectedCategory?.type === 'SYSTEM' && selectedCategory.id === 'PESV'
                        ? 'ring-2 ring-sky-500 bg-sky-50/90 border border-sky-300 font-bold shadow-2xs'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                    title="Clic para ver detalle de registros PESV"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-bold text-slate-800 group-hover:text-sky-600">
                        <Car className="w-4 h-4 text-sky-500" /> PESV
                      </span>
                      <span className="font-black text-slate-900">{systemsCompliance.pesv}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-sky-500 h-2.5 rounded-full transition-all duration-500 group-hover:bg-sky-400" style={{ width: `${systemsCompliance.pesv}%` }} />
                    </div>
                  </div>
                )}

                {/* Sistemas ISO - Solo visible si está contratado */}
                {isIsoContracted && (
                  <div
                    onClick={() => handleSelectCategory({
                      type: 'SYSTEM',
                      id: 'ISO',
                      label: 'Sistemas Integrados ISO',
                      parentChart: 'Cumplimiento por Sistema',
                      subtitle: 'Tri-Norma HLS: ISO 9001, ISO 14001, ISO 45001 y Auditorías',
                      iconType: 'clipboard'
                    })}
                    onMouseEnter={() => setHoveredTooltip({
                      chartId: 'sys-iso',
                      title: 'Sistemas Integrados ISO',
                      subtitle: 'ISO 9001, ISO 14001, ISO 45001',
                      value: `${systemsCompliance.iso}% de cumplimiento`,
                      normRef: 'Estructura de Alto Nivel HLS, Contexto, Liderazgo y Auditorías de Certificación',
                      targetTab: 'iso',
                      actionText: 'Ver Detalle en Panel Inferior',
                      color: '#8b5cf6'
                    })}
                    onMouseLeave={() => setHoveredTooltip(null)}
                    className={`cursor-pointer group p-2 rounded-xl transition-all ${
                      selectedCategory?.type === 'SYSTEM' && selectedCategory.id === 'ISO'
                        ? 'ring-2 ring-purple-500 bg-purple-50/90 border border-purple-300 font-bold shadow-2xs'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                    title="Clic para ver detalle de registros ISO"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-2 font-bold text-slate-800 group-hover:text-purple-600">
                        <Award className="w-4 h-4 text-purple-500" /> Sistemas ISO
                      </span>
                      <span className="font-black text-slate-900">{systemsCompliance.iso}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-purple-500 h-2.5 rounded-full transition-all duration-500 group-hover:bg-purple-400" style={{ width: `${systemsCompliance.iso}%` }} />
                    </div>
                  </div>
                )}

                {/* Mensaje de aislamiento comercial cuando solo se contrató SG-SST */}
                {!isAmbientalContracted && !isPesvContracted && !isIsoContracted && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs">
                    <div className="flex items-center gap-2 font-bold text-slate-800 mb-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>Suscripción enfocada en SG-SST</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Tu organización tiene contratado activamente el módulo de Seguridad y Salud en el Trabajo (SG-SST). Los módulos Ambiental, PESV e ISO no están activados en tu plan.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Dynamic Detail Panel shown only when a chart/category is clicked */}
          {selectedCategory && (
            <DashboardDetailPanel
              selection={selectedCategory}
              onClearSelection={handleClearSelection}
              onSelectRecord={r => setSelectedRecordForModal(r)}
              globalSiteFilter={filterSite}
              globalSeverityFilter={filterSeverity}
            />
          )}
      </div>
    )}

      {/* Global Filter Interactive Modal */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 border border-slate-200 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-50 text-[#0e7c8f] border border-teal-200">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Filtros Globales del Dashboard</h3>
                  <p className="text-xs text-slate-500">
                    Filtra métricas, gráficas, pendientes y descargas en tiempo real.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Dimensions */}
            <div className="space-y-4 text-xs">
              {/* 1. Sede / Centro de Trabajo */}
              <div>
                <label className="font-bold text-slate-800 block mb-1.5">
                  1. Sede / Centro de Trabajo
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'ALL', label: 'Todas las Sedes' },
                    ...(organization.sites && organization.sites.length > 0
                      ? organization.sites.map(s => ({ id: s.name, label: `${s.name}${s.city ? ` (${s.city})` : ''}` }))
                      : [
                          { id: 'BOGOTA', label: 'Bogotá (Principal)' },
                          { id: 'MEDELLIN', label: 'Medellín (Operaciones)' },
                          { id: 'CALI', label: 'Cali (Distribución)' },
                          { id: 'BARRANQUILLA', label: 'Barranquilla (Caribe)' }
                        ])
                  ].map(s => (
                    <button
                      key={s.id}
                      onClick={() => setFilterSite(s.id)}
                      className={`px-3 py-2 rounded-xl font-semibold border text-left transition-all ${
                        filterSite === s.id
                          ? 'bg-[#0e7c8f] text-white border-[#0e7c8f] shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Sistema de Gestión */}
              <div>
                <label className="font-bold text-slate-800 block mb-1.5">
                  2. Sistema de Gestión HSEQ
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'ALL', label: 'Todos los Sistemas' },
                    { id: 'SST', label: 'SG-SST (0312 / 1072)' },
                    { id: 'AMBIENTAL', label: 'Ambiental (ISO 14001)' },
                    { id: 'PESV', label: 'PESV (Res. 40595)' },
                    { id: 'ISO', label: 'Sistemas ISO' }
                  ].map(sys => (
                    <button
                      key={sys.id}
                      onClick={() => setFilterSystem(sys.id)}
                      className={`px-3 py-2 rounded-xl font-semibold border text-left transition-all ${
                        filterSystem === sys.id
                          ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {sys.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Trimestre / Periodo */}
              <div>
                <label className="font-bold text-slate-800 block mb-1.5">
                  3. Trimestre / Intervalo
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: 'ALL', label: 'Año Completo' },
                    { id: 'Q1', label: 'Q1 (Ene-Mar)' },
                    { id: 'Q2', label: 'Q2 (Abr-Jun)' },
                    { id: 'Q3', label: 'Q3 (Jul-Sep)' },
                    { id: 'Q4', label: 'Q4 (Oct-Dic)' }
                  ].map(q => (
                    <button
                      key={q.id}
                      onClick={() => setFilterQuarter(q.id)}
                      className={`px-3 py-2 rounded-xl font-semibold border text-center transition-all ${
                        filterQuarter === q.id
                          ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Estado / Prioridad */}
              <div>
                <label className="font-bold text-slate-800 block mb-1.5">
                  4. Estado y Nivel de Severidad
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'ALL', label: 'Todos los estados' },
                    { id: 'CRITICAL', label: 'Críticos / Vencidos' },
                    { id: 'IN_PROGRESS', label: 'En Proceso' },
                    { id: 'COMPLIANT', label: 'Al Día / Conformes' }
                  ].map(sev => (
                    <button
                      key={sev.id}
                      onClick={() => setFilterSeverity(sev.id)}
                      className={`px-3 py-2 rounded-xl font-semibold border text-center transition-all ${
                        filterSeverity === sev.id
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {sev.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-rose-600 hover:bg-slate-100 transition-colors"
              >
                Restablecer Todo
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsFilterModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md transition-all"
                >
                  Aplicar Filtros ({activeFiltersCount})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Sub-Tab 2: SG-SST (Detailed PHVA & Minimum Standards 0312) */}
      {activeTab === 'SST' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-orange-50 text-orange-700 border border-orange-200">
                  SG-SST • Decreto 1072 & Resolución 0312 de 2019
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900">
                Puntaje de Estándares Mínimos ({organization.sstStandardCount} Aplicables)
              </h2>
              <p className="text-xs text-slate-500">
                Cálculo riguroso del puntaje ponderado oficial con trazabilidad por cada numeral PHVA
              </p>
            </div>

            <button
              onClick={() => setActiveTab('sst')}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-600/20"
            >
              Abrir Módulo Completo SG-SST <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Puntaje Global</span>
              <span className="text-2xl font-black text-orange-600">{complianceSST}%</span>
              <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
                {complianceSST >= 85 ? 'Estado ACEPTABLE' : complianceSST >= 60 ? 'Estado MODERADAMENTE ACEPTABLE' : complianceSST > 0 ? 'Estado CRÍTICO' : 'Pendiente autoevaluación'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Planear</span>
              <span className="text-2xl font-black text-slate-900">{phvaMetrics.planear}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Política, Objetivos, Recursos</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Hacer</span>
              <span className="text-2xl font-black text-slate-900">{phvaMetrics.hacer}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Peligros, Capacitación, Salud</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Verificar & Actuar</span>
              <span className="text-2xl font-black text-slate-900">{Math.round((phvaMetrics.verificar + phvaMetrics.actuar) / 2)}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Auditorías, Investigaciones</span>
            </div>
          </div>
        </div>
      )}

      {/* 6. Sub-Tab 3: Ambiental */}
      {activeTab === 'AMBIENTAL' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Gestión Ambiental & Huella de Carbono ISO 14064
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900">
                Consolidado Ambiental & Emisiones de Gases de Efecto Invernadero (GEI)
              </h2>
              <p className="text-xs text-slate-500">
                Alcances 1, 2 y 3, gestión integral de residuos RESPEL y matriz de aspectos ambientales
              </p>
            </div>

            <button
              onClick={() => setActiveTab('ambiental')}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20"
            >
              Abrir Módulo Completo Ambiental <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          {(() => {
            const scope1Total = ghgRecords.filter(r => r.scope === 1).reduce((a, b) => a + (b.totalKgCO2eq || 0), 0) / 1000;
            const scope2Total = ghgRecords.filter(r => r.scope === 2).reduce((a, b) => a + (b.totalKgCO2eq || 0), 0) / 1000;
            const scope3Total = ghgRecords.filter(r => r.scope === 3).reduce((a, b) => a + (b.totalKgCO2eq || 0), 0) / 1000;

            return (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-bold block">Alcance 1 (Emisiones Directas)</span>
                  <span className="text-2xl font-black text-emerald-700">{scope1Total > 0 ? scope1Total.toFixed(1) : '0.0'} Ton CO₂eq</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{scope1Total > 0 ? 'Combustibles y fuentes fijas' : 'Sin consumos registrados'}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-bold block">Alcance 2 (Energía Eléctrica)</span>
                  <span className="text-2xl font-black text-emerald-700">{scope2Total > 0 ? scope2Total.toFixed(1) : '0.0'} Ton CO₂eq</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{scope2Total > 0 ? 'Consumo red interconectada' : 'Sin facturas eléctricas registradas'}</span>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-bold block">Alcance 3 (Otras Indirectas)</span>
                  <span className="text-2xl font-black text-emerald-700">{scope3Total > 0 ? scope3Total.toFixed(1) : '0.0'} Ton CO₂eq</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">{scope3Total > 0 ? 'Cadena de valor y transporte' : 'Sin viajes o compras registradas'}</span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* 7. Sub-Tab 4: PESV */}
      {activeTab === 'PESV' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                  Seguridad Vial • Resolución 40595 de 2022
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900">
                Plan Estratégico de Seguridad Vial (Nivel {organization.pesvLevel})
              </h2>
              <p className="text-xs text-slate-500">
                24 pasos metodológicos, flota vehicular, conductores e inspecciones preoperacionales
              </p>
            </div>

            <button
              onClick={() => setActiveTab('pesv')}
              className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold shadow-md shadow-sky-600/20"
            >
              Abrir Módulo Completo PESV <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Cumplimiento PESV</span>
              <span className="text-2xl font-black text-sky-700">{systemsCompliance.pesv}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {systemsCompliance.pesv > 0 ? 'Fase Implementación' : 'Pendiente diagnóstico (Res. 40595)'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Vehículos de Flota</span>
              <span className="text-2xl font-black text-slate-900">{pesvVehicles.length}</span>
              <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">
                {pesvVehicles.length > 0 ? '100% SOAT & RTM al día' : 'Sin vehículos registrados'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Conductores Vinculados</span>
              <span className="text-2xl font-black text-slate-900">{pesvDrivers.length}</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {pesvDrivers.length > 0 ? 'Pruebas teóricas y prácticas' : 'Sin conductores registrados'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">Siniestralidad Vial</span>
              <span className="text-2xl font-black text-emerald-600">0</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">Eventos registrados</span>
            </div>
          </div>
        </div>
      )}

      {/* 8. Sub-Tab 5: Sistemas ISO */}
      {activeTab === 'ISO' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                  Tri-Norma HLS • ISO 9001 | ISO 14001 | ISO 45001
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900">
                Estructura de Alto Nivel & Auditoría de Certificación
              </h2>
              <p className="text-xs text-slate-500">
                Numerales compartidos 4 al 10, matriz de requisitos y preparación para auditorías de certificación
              </p>
            </div>

            <button
              onClick={() => setActiveTab('iso')}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-600/20"
            >
              Abrir Módulo Completo ISO <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">ISO 9001:2015 (Calidad)</span>
              <span className="text-2xl font-black text-purple-700">{systemsCompliance.iso}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {systemsCompliance.iso > 0 ? 'Control de procesos y satisfacción' : 'Pendiente diagnóstico inicial'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">ISO 14001:2015 (Ambiental)</span>
              <span className="text-2xl font-black text-purple-700">{systemsCompliance.ambiental}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {systemsCompliance.ambiental > 0 ? 'Ciclo de vida y aspectos significativos' : 'Pendiente matriz ambiental'}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] text-slate-500 font-bold block">ISO 45001:2018 (Seguridad)</span>
              <span className="text-2xl font-black text-purple-700">{systemsCompliance.sst}%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {systemsCompliance.sst > 0 ? 'Consulta y participación de trabajadores' : 'Pendiente autoevaluación'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Record Detail Modal */}
      <RecordDetailModal
        record={selectedRecordForModal}
        onClose={() => setSelectedRecordForModal(null)}
      />
    </div>
  );
};
