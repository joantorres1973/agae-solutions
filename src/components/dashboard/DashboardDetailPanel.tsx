'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Download,
  X,
  Eye,
  MoreVertical,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flame,
  ClipboardList,
  Layers,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Sparkles,
  ArrowUpDown
} from 'lucide-react';
import {
  CategorySelection,
  DashboardDetailRecord,
  getRecordsForCategory
} from '@/lib/dashboard-detail-data';
import { isStandardApplicable } from '@/lib/sst-standards-data';
import { isStarkingAccount } from '@/lib/starking-data';
import { useApp } from '@/lib/store';
import { exportDashboardDetailExcel } from '@/lib/export-matrices-excel';

interface DashboardDetailPanelProps {
  selection: CategorySelection;
  onClearSelection: () => void;
  onSelectRecord: (record: DashboardDetailRecord) => void;
  globalSiteFilter?: string;
  globalSeverityFilter?: string;
}

export const DashboardDetailPanel: React.FC<DashboardDetailPanelProps> = ({
  selection,
  onClearSelection,
  onSelectRecord,
  globalSiteFilter = 'ALL',
  globalSeverityFilter = 'ALL'
}) => {
  const {
    setActiveTab,
    showNotification,
    organization,
    sstStandards,
    evidences,
    findings,
    acpmActions,
    tasks,
    annualWorkPlanDocument,
    sstResponsible,
    isCleanClientEnvironment
  } = useApp();

  const isZeroClientAccount = isCleanClientEnvironment || !isStarkingAccount(organization.name);

  // Search and Local Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(6);

  // Active Row Menu Dropdown
  const [activeMenuRowId, setActiveMenuRowId] = useState<string | null>(null);

  // Raw records for this selection (dynamically connected to live standards, evidences, findings & ACPM)
  const rawRecords = useMemo(() => {
    const applicableStds = sstStandards.filter(s => isStandardApplicable(s, organization.sstStandardCount));
    const defaultSite = organization.sites?.[0]?.name || 'Sede Principal';
    const defaultResponsible = sstResponsible?.fullName || sstResponsible?.managerName || 'Sin asignar';
    const todayStr = new Date().toLocaleDateString('es-CO');

    const mapStdToRecord = (s: typeof applicableStds[number]): DashboardDetailRecord => {
      const mappedStatus: DashboardDetailRecord['status'] =
        s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO'
          ? 'CUMPLE'
          : s.status === 'EN_PROCESO'
          ? 'EN_PROCESO'
          : s.status === 'NO_CUMPLE'
          ? 'NO_CONFORME'
          : 'PENDIENTE';
      const mappedSeverity: DashboardDetailRecord['severity'] =
        s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO'
          ? 'BAJO'
          : s.status === 'EN_PROCESO'
          ? 'MEDIO'
          : s.status === 'NO_CUMPLE'
          ? 'CRITICO'
          : 'MEDIO';

      return {
        id: s.id,
        code: `EST-${s.code}`,
        title: s.officialStandardName || s.title,
        origin: s.normativeArticleLabel || 'Resolución 0312 de 2019',
        siteOrArea: defaultSite,
        date: todayStr,
        severity: mappedSeverity,
        status: mappedStatus,
        responsible: defaultResponsible,
        system: 'SST',
        cycle: s.cycle,
        legalRef: s.normativeReference || s.decreto1072Article,
        description: s.criterion,
        actionPlanSummary: s.modeOfVerification,
        evidenceNotes: s.notes || `${s.evidenceIds?.length || 0} soporte(s) vinculado(s)`,
        originalModule: 'sst'
      };
    };

    const realFindings = isZeroClientAccount
      ? findings.filter(f => !f.id?.startsWith('find-00') && !f.id?.startsWith('find-ins-'))
      : findings;
    const realActions = isZeroClientAccount
      ? acpmActions.filter(a => !a.id?.startsWith('acpm-0') && !a.id?.startsWith('acpm-ins-') && !a.code?.includes('ACPM-INS-'))
      : acpmActions;
    const realEvi = isZeroClientAccount
      ? evidences.filter(
          e =>
            !e.id?.startsWith('evi-demo') &&
            !e.id?.startsWith('evi-hv-') &&
            !e.id?.startsWith('evi-lic-') &&
            !e.id?.startsWith('evi-curso50-') &&
            !e.id?.startsWith('evi-00')
        )
      : evidences;

    const mapFindingToRecord = (f: typeof realFindings[number]): DashboardDetailRecord => ({
      id: f.id,
      code: f.code || `HAL-${f.id.slice(-4)}`,
      title: f.title || f.description,
      origin: f.originDetail || f.originType || 'Inspección / Evaluación',
      siteOrArea: f.siteName || defaultSite,
      date: f.createdAt || todayStr,
      severity: f.severity === 'CRITICA' ? 'CRITICO' : f.severity === 'MAYOR' ? 'ALTO' : 'MEDIO',
      status: f.status === 'RESUELTO' || f.status === 'CORREGIDO_INMEDIATO' ? 'CERRADO' : 'ABIERTO',
      responsible: f.reportedBy || defaultResponsible,
      system: 'SST',
      originalModule: 'inspecciones'
    });

    const mapAcpmToRecord = (a: typeof realActions[number]): DashboardDetailRecord => ({
      id: a.id,
      code: a.code,
      title: a.title,
      origin: a.originType || 'ACPM',
      siteOrArea: defaultSite,
      date: a.openDate || todayStr,
      severity: a.actionType === 'CORRECTIVA' ? 'ALTO' : 'MEDIO',
      status: a.status === 'CERRADA' ? 'CERRADO' : a.status === 'VENCIDA' ? 'VENCIDO' : 'EN_GESTION',
      dueDate: a.dueDate,
      responsible: a.responsibleName || defaultResponsible,
      system: 'SST',
      originalModule: 'acpm'
    });

    if (
      selection.type === 'STANDARD_STATUS' ||
      selection.type === 'PHVA' ||
      (selection.type === 'SYSTEM' && selection.id === 'SST') ||
      (selection.type === 'KPI' && (selection.id === 'KPI_CUMPLIMIENTO' || selection.id === 'KPI_ESTANDARES'))
    ) {
      let targetStds = applicableStds;
      if (selection.type === 'STANDARD_STATUS') {
        if (selection.id === 'CUMPLE') {
          targetStds = applicableStds.filter(s => s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO');
        } else if (selection.id === 'EN_PROCESO') {
          targetStds = applicableStds.filter(s => s.status === 'EN_PROCESO');
        } else if (selection.id === 'NO_CONFORME') {
          targetStds = applicableStds.filter(s => s.status === 'NO_CUMPLE');
        }
      } else if (selection.type === 'PHVA') {
        targetStds = applicableStds.filter(s => s.cycle === selection.id);
      } else if (selection.type === 'KPI' && selection.id === 'KPI_CUMPLIMIENTO') {
        targetStds = applicableStds.filter(s => s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO' || s.status === 'EN_PROCESO');
      }
      return targetStds.map(mapStdToRecord);
    }

    if (selection.type === 'ORIGIN') {
      if (selection.id === 'insp') {
        return realFindings.filter(f => f.originType === 'INSPECTION').map(mapFindingToRecord);
      }
      if (selection.id === 'qr') {
        return realFindings.filter(f => f.originType === 'REPORTE_QR').map(mapFindingToRecord);
      }
      if (selection.id === 'audit') {
        return realFindings.filter(f => f.originType === 'AUDIT').map(mapFindingToRecord);
      }
      if (selection.id === 'sst_eval') {
        return realFindings.filter(f => f.originType === 'EVALUACION_ESTANDARES').map(mapFindingToRecord);
      }
      return realFindings
        .filter(f => !['INSPECTION', 'REPORTE_QR', 'AUDIT', 'EVALUACION_ESTANDARES'].includes(f.originType))
        .map(mapFindingToRecord);
    }

    if (selection.type === 'ACPM_STATUS') {
      if (selection.id === 'EJECUCION') {
        return realActions.filter(a => a.status === 'EN_EJECUCION' || a.status === 'ABIERTA').map(mapAcpmToRecord);
      }
      if (selection.id === 'VENCIDAS') {
        return realActions.filter(a => a.status === 'VENCIDA').map(mapAcpmToRecord);
      }
      if (selection.id === 'VERIFICAR') {
        return realActions.filter(a => a.status === 'PENDIENTE_VERIFICACION').map(mapAcpmToRecord);
      }
      return realActions.map(mapAcpmToRecord);
    }

    if (selection.type === 'PAT') {
      const rawPatActs = annualWorkPlanDocument?.activities || [];
      const realPatActs = (isZeroClientAccount
        ? rawPatActs.filter(
            a =>
              !(
                /^pat-(2026|act)-\d{3}$/.test(a.id || '') &&
                (a.primaryResponsible?.includes('Marcela Rincón') ||
                  a.primaryResponsible?.includes('Fernando Ortiz Salazar'))
              )
          )
        : rawPatActs
      ).filter(a => a.isActive !== false);

      const currentMonth = new Date().getMonth() + 1;
      const monthNamesShort = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

      const mappedRecords: DashboardDetailRecord[] = [];

      realPatActs.forEach(act => {
        const occs = Array.isArray(act.monthlyOccurrences) ? act.monthlyOccurrences : [];
        const hasExecuted = occs.some(
          o => o.status === 'CUMPLIDA_VERIFICADA' || o.status === 'EJECUTADA_PENDIENTE_VERIFICACION'
        );
        const hasOverdue = occs.some(
          o => o.status === 'VENCIDA' || (o.month < currentMonth && o.status === 'PROGRAMADA')
        );
        const hasPending = occs.some(
          o =>
            (o.month >= currentMonth && o.status === 'PROGRAMADA') ||
            o.status === 'EN_EJECUCION' ||
            o.status === 'REPROGRAMADA'
        );

        if (selection.id === 'EJECUTADAS' && !hasExecuted) return;
        if (selection.id === 'VENCIDAS' && !hasOverdue) return;
        if (selection.id === 'PENDIENTES' && !hasPending && occs.length > 0) return;

        const monthsLabel =
          (act.scheduledMonths || occs.map(o => o.month))
            .map(m => monthNamesShort[(m || 1) - 1])
            .filter(Boolean)
            .join(', ') || todayStr;

        const recordStatus: DashboardDetailRecord['status'] =
          selection.id === 'EJECUTADAS' || (hasExecuted && !hasPending && !hasOverdue)
            ? 'EJECUTADA'
            : selection.id === 'VENCIDAS' || hasOverdue
            ? 'VENCIDA'
            : hasExecuted
            ? 'EN_PROCESO'
            : 'PROGRAMADA';

        mappedRecords.push({
          id: act.id,
          code: act.code || 'PAT',
          title: act.title,
          origin: `Plan Anual SG-SST (${act.legalBasis || 'Res. 0312 Est. 2.1.4'})`,
          siteOrArea: defaultSite,
          date: monthsLabel,
          severity: hasOverdue ? 'ALTO' : 'MEDIO',
          status: recordStatus,
          responsible: act.primaryResponsible || defaultResponsible,
          system: 'SST',
          originalModule: 'sst'
        });
      });

      return mappedRecords;
    }

    if (selection.type === 'KPI' && selection.id === 'KPI_EVIDENCIAS') {
      return realEvi.map((e): DashboardDetailRecord => ({
        id: e.id,
        code: `EVI-${e.id.slice(-4).toUpperCase()}`,
        title: e.title,
        origin: 'Gestión Documental SG-SST',
        siteOrArea: defaultSite,
        date: e.uploadedAt || todayStr,
        severity: 'BAJO',
        status: e.status === 'VALIDADO' ? 'CUMPLE' : 'EN_PROCESO',
        responsible: e.uploadedBy || defaultResponsible,
        system: 'SST',
        legalRef: 'Decreto 1072 de 2015 Art. 2.2.4.6.12',
        description: e.title,
        evidenceNotes: e.fileName || 'Documento adjunto',
        originalModule: 'documentos'
      }));
    }

    if (selection.type === 'KPI' && selection.id === 'KPI_ACPM') {
      return realActions.map(mapAcpmToRecord);
    }

    if (selection.type === 'KPI' && selection.id === 'KPI_HALLAZGOS') {
      return realFindings.map(mapFindingToRecord);
    }

    if (isZeroClientAccount) {
      return [];
    }

    return getRecordsForCategory(selection);
  }, [selection, sstStandards, organization, evidences, findings, acpmActions, tasks, annualWorkPlanDocument, sstResponsible, isZeroClientAccount]);

  // Apply Global Filters + Local Filters + Search
  const filteredRecords = useMemo(() => {
    return rawRecords.filter(r => {
      // Global Site Filter
      if (globalSiteFilter !== 'ALL') {
        const sUpper = (r.siteOrArea || '').toUpperCase();
        if (globalSiteFilter === 'BOGOTA' && !sUpper.includes('BOGOTÁ') && !sUpper.includes('FONTIBÓN') && !sUpper.includes('PRINCIPAL') && !sUpper.includes('BODEGA') && !sUpper.includes('PLANTA')) return false;
        if (globalSiteFilter === 'MEDELLIN' && !sUpper.includes('MEDELLÍN') && !sUpper.includes('GUAYABAL')) return false;
        if (globalSiteFilter === 'CALI' && !sUpper.includes('CALI') && !sUpper.includes('DISTRIBUCIÓN')) return false;
        if (globalSiteFilter === 'BARRANQUILLA' && !sUpper.includes('BARRANQUILLA') && !sUpper.includes('CARIBE')) return false;
      }

      // Global Severity Filter
      if (globalSeverityFilter !== 'ALL') {
        if (globalSeverityFilter === 'CRITICAL' && r.severity !== 'CRITICO' && r.status !== 'VENCIDO' && r.status !== 'VENCIDA') return false;
        if (globalSeverityFilter === 'IN_PROGRESS' && r.status !== 'EN_GESTION' && r.status !== 'EN_PROCESO' && r.status !== 'PROGRAMADA') return false;
        if (globalSeverityFilter === 'COMPLIANT' && r.status !== 'CUMPLE' && r.status !== 'CERRADO' && r.status !== 'EJECUTADA') return false;
      }

      // Local Status Filter
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'ABIERTO' && r.status !== 'ABIERTO') return false;
        if (statusFilter === 'EN_GESTION' && r.status !== 'EN_GESTION' && r.status !== 'EN_PROCESO') return false;
        if (statusFilter === 'VENCIDO' && r.status !== 'VENCIDO' && r.status !== 'VENCIDA') return false;
        if (statusFilter === 'EN_VERIFICACION' && r.status !== 'EN_VERIFICACION') return false;
        if (statusFilter === 'CERRADO' && r.status !== 'CERRADO' && r.status !== 'CERRADA' && r.status !== 'CUMPLE' && r.status !== 'EJECUTADA') return false;
        if (statusFilter === 'NO_CONFORME' && r.status !== 'NO_CONFORME') return false;
      }

      // Local Severity Filter
      if (severityFilter !== 'ALL' && r.severity !== severityFilter) {
        return false;
      }

      // Local Site Filter
      if (siteFilter !== 'ALL' && !(r.siteOrArea || '').toUpperCase().includes(siteFilter.toUpperCase())) {
        return false;
      }

      // Local Date Filter
      if (dateFilter !== 'ALL') {
        if (dateFilter === '2025' && !r.date.includes('2025')) return false;
        if (dateFilter === '2024' && !r.date.includes('2024')) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = (r.code || '').toLowerCase().includes(q);
        const matchTitle = (r.title || '').toLowerCase().includes(q);
        const matchOrigin = (r.origin || '').toLowerCase().includes(q);
        const matchSite = (r.siteOrArea || '').toLowerCase().includes(q);
        const matchResp = (r.responsible || '').toLowerCase().includes(q);
        const matchAcpm = r.linkedAcpmCode?.toLowerCase().includes(q) || false;
        if (!matchCode && !matchTitle && !matchOrigin && !matchSite && !matchResp && !matchAcpm) {
          return false;
        }
      }

      return true;
    });
  }, [rawRecords, globalSiteFilter, globalSeverityFilter, statusFilter, severityFilter, siteFilter, dateFilter, searchQuery]);

  // Compute Status Metrics Counts
  const statusCounts = useMemo(() => {
    let abiertos = 0;
    let enGestion = 0;
    let vencidos = 0;
    let enVerificacion = 0;
    let cerrados = 0;
    let noConformes = 0;

    rawRecords.forEach(r => {
      if (r.status === 'ABIERTO') abiertos++;
      else if (r.status === 'EN_GESTION' || r.status === 'EN_PROCESO' || r.status === 'PROGRAMADA') enGestion++;
      else if (r.status === 'VENCIDO' || r.status === 'VENCIDA') vencidos++;
      else if (r.status === 'EN_VERIFICACION') enVerificacion++;
      else if (r.status === 'CERRADO' || r.status === 'CERRADA' || r.status === 'CUMPLE' || r.status === 'EJECUTADA') cerrados++;
      else if (r.status === 'NO_CONFORME') noConformes++;
    });

    return {
      total: rawRecords.length,
      abiertos,
      enGestion,
      vencidos,
      enVerificacion,
      cerrados,
      noConformes
    };
  }, [rawRecords]);

  // Determine Category Titles & Descriptions
  const headerInfo = useMemo(() => {
    const total = rawRecords.length;
    let title = selection.label;
    let subtitle = `Total de registros: ${total}`;
    let desc = 'Registros detallados y trazabilidad asociados al indicador seleccionado.';

    if (selection.type === 'ORIGIN') {
      if (selection.id === 'insp') {
        title = 'Hallazgos originados en inspecciones';
        subtitle = `Total de hallazgos: ${total}`;
        desc = 'Registros de hallazgos identificados en inspecciones de seguridad, orden y limpieza, condiciones de trabajo, entre otras.';
      } else if (selection.id === 'qr') {
        title = 'Hallazgos originados en reportes QR';
        subtitle = `Total de hallazgos: ${total}`;
        desc = 'Reportes inmediatos de actos y condiciones inseguras generados por los trabajadores desde dispositivos móviles mediante código QR.';
      } else if (selection.id === 'audit') {
        title = 'Hallazgos procedentes de auditorías';
        subtitle = `Total de hallazgos: ${total}`;
        desc = 'No conformidades y observaciones levantadas durante las auditorías internas del SG-SST, ISO y evaluaciones de cumplimiento legal.';
      } else if (selection.id === 'sst_eval') {
        title = 'Hallazgos de la Evaluación SG-SST (Res. 0312)';
        subtitle = `Total de hallazgos: ${total}`;
        desc = 'Oportunidades de mejora identificadas en la autoevaluación inicial de estándares mínimos de Seguridad y Salud en el Trabajo.';
      } else if (selection.id === 'otros') {
        title = 'Hallazgos procedentes de otros canales';
        subtitle = `Total de hallazgos: ${total}`;
        desc = 'Solicitudes y reportes canalizados a través del COPASST, Comité de Convivencia Laboral, sugerencias y contratistas.';
      }
    } else if (selection.type === 'STANDARD_STATUS') {
      if (selection.id === 'CUMPLE') {
        title = 'Requisitos y Estándares Cumplidos (SG-SST)';
        subtitle = `${total} Estándares con evidencia verificada`;
        desc = 'Estándares mínimos de la Resolución 0312 de 2019 implementados satisfactoriamente con soporte documental y operativo.';
      } else if (selection.id === 'EN_PROCESO') {
        title = 'Requisitos y Estándares En Proceso';
        subtitle = `${total} Estándares en fase de consolidación`;
        desc = 'Requisitos que se encuentran en etapa de diseño, socialización o recopilación de registros para su cierre formal.';
      } else if (selection.id === 'NO_CONFORME') {
        title = 'Requisitos y Estándares No Conformes';
        subtitle = `${total} Estándares que requieren plan de mejora inmediato`;
        desc = 'Brechas normativas prioritarias que impactan el puntaje de cumplimiento y cuentan con plan de acción obligatorio.';
      }
    } else if (selection.type === 'PHVA') {
      title = `Requisitos y Actividades de la Fase ${selection.label} (Ciclo PHVA)`;
      subtitle = `${total} Requisitos normativos evaluados en esta fase`;
      desc = `Desglose de numerales del Decreto 1072 de 2015 y estándares mínimos correspondientes a la etapa de ${selection.label}.`;
    } else if (selection.type === 'ACPM_STATUS') {
      title = `Acciones ACPM - Estado: ${selection.label}`;
      subtitle = `${total} Acciones correctivas y de mejora en este estado`;
      desc = 'Planes de acción formulados con análisis de causa raíz, tareas asignadas, fechas límite y verificación de eficacia.';
    } else if (selection.type === 'PAT') {
      title = `Plan Anual de Trabajo - Actividades ${selection.label}`;
      subtitle = `${total} Actividades programadas en el cronograma HSEQ`;
      desc = 'Monitoreo de actividades de medicina del trabajo, higiene, seguridad industrial y capacitación del periodo actual.';
    } else if (selection.type === 'SYSTEM') {
      title = `Detalle de Indicadores del Sistema: ${selection.label}`;
      subtitle = `${total} Registros de control y gestión`;
      desc = `Trazabilidad de componentes, inspecciones y estándares del sistema ${selection.label}.`;
    } else if (selection.type === 'KPI') {
      title = `Detalle de Indicador: ${selection.label}`;
      subtitle = `${total} Registros que componen el valor de la tarjeta`;
      desc = 'Desglose detallado con trazabilidad directa a cada requisito o hallazgo componente del KPI gerencial.';
    }

    return { title, subtitle, desc };
  }, [selection, rawRecords.length]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / rowsPerPage));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredRecords.slice(start, start + rowsPerPage);
  }, [filteredRecords, currentPage, rowsPerPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Excel (.xlsx) Export Handler
  const handleExportCsv = async () => {
    if (filteredRecords.length === 0) {
      showNotification('No hay registros para exportar con los filtros actuales.', 'warning');
      return;
    }

    try {
      await exportDashboardDetailExcel({
        title: selection.label || selection.id,
        records: filteredRecords,
        organization,
        sstResponsible
      });
      showNotification(`Reporte exportado en Excel (.xlsx) con encabezado, fórmulas y firmas (${filteredRecords.length} registros).`, 'success');
    } catch (err) {
      console.error('Error al exportar Excel:', err);
      showNotification('Error al exportar los registros a Excel.', 'warning');
    }
  };

  return (
    <div
      id="dashboard-dynamic-detail-panel"
      className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-6 space-y-5 transition-all duration-300 animate-in fade-in slide-in-from-top-2"
    >
      {/* 1. Header with Icon, Title, Narrative and Summary Status Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="p-3 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 shrink-0 mt-0.5 shadow-2xs">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-snug">
              {headerInfo.title}
            </h2>
            <div className="text-xs font-bold text-slate-600 mt-0.5">
              {headerInfo.subtitle}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 max-w-2xl leading-relaxed">
              {headerInfo.desc}
            </p>
          </div>
        </div>

        {/* Status Pills & Clear Selection Button */}
        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center shrink-0">
          {/* Pill 1: Total */}
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              statusFilter === 'ALL'
                ? 'bg-slate-100 text-slate-900 border-slate-300 ring-1 ring-slate-300'
                : 'bg-slate-50/80 hover:bg-slate-100 text-slate-600 border-slate-200'
            }`}
            title="Mostrar todos los registros"
          >
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-black text-slate-900">{statusCounts.total}</span>
            <span>Total</span>
          </button>

          {/* Pill 2: Abiertos */}
          {statusCounts.abiertos > 0 && (
            <button
              onClick={() => setStatusFilter(statusFilter === 'ABIERTO' ? 'ALL' : 'ABIERTO')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                statusFilter === 'ABIERTO'
                  ? 'bg-rose-100 text-rose-800 border-rose-300 ring-1 ring-rose-400'
                  : 'bg-rose-50/80 hover:bg-rose-100 text-rose-700 border-rose-200'
              }`}
              title="Filtrar por Abiertos"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span className="font-black">{statusCounts.abiertos}</span>
              <span>Abiertos</span>
            </button>
          )}

          {/* Pill 3: En gestión */}
          {statusCounts.enGestion > 0 && (
            <button
              onClick={() => setStatusFilter(statusFilter === 'EN_GESTION' ? 'ALL' : 'EN_GESTION')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                statusFilter === 'EN_GESTION'
                  ? 'bg-amber-100 text-amber-800 border-amber-300 ring-1 ring-amber-400'
                  : 'bg-amber-50/80 hover:bg-amber-100 text-amber-700 border-amber-200'
              }`}
              title="Filtrar por En gestión"
            >
              <Clock className="w-3 h-3 text-amber-500 shrink-0" />
              <span className="font-black">{statusCounts.enGestion}</span>
              <span>En gestión</span>
            </button>
          )}

          {/* Pill 4: Vencidos */}
          {statusCounts.vencidos > 0 && (
            <button
              onClick={() => setStatusFilter(statusFilter === 'VENCIDO' ? 'ALL' : 'VENCIDO')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                statusFilter === 'VENCIDO'
                  ? 'bg-rose-100 text-rose-900 border-rose-300 ring-1 ring-rose-400'
                  : 'bg-rose-50/80 hover:bg-rose-100 text-rose-800 border-rose-200'
              }`}
              title="Filtrar por Vencidos"
            >
              <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
              <span className="font-black">{statusCounts.vencidos}</span>
              <span>Vencidos</span>
            </button>
          )}

          {/* Pill 5: En verificación */}
          {statusCounts.enVerificacion > 0 && (
            <button
              onClick={() => setStatusFilter(statusFilter === 'EN_VERIFICACION' ? 'ALL' : 'EN_VERIFICACION')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                statusFilter === 'EN_VERIFICACION'
                  ? 'bg-sky-100 text-sky-800 border-sky-300 ring-1 ring-sky-400'
                  : 'bg-sky-50/80 hover:bg-sky-100 text-sky-700 border-sky-200'
              }`}
              title="Filtrar por En verificación"
            >
              <CheckCircle2 className="w-3 h-3 text-sky-500 shrink-0" />
              <span className="font-black">{statusCounts.enVerificacion}</span>
              <span>En verificación</span>
            </button>
          )}

          {/* Pill 6: Cerrados / Conformes */}
          {statusCounts.cerrados > 0 && (
            <button
              onClick={() => setStatusFilter(statusFilter === 'CERRADO' ? 'ALL' : 'CERRADO')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                statusFilter === 'CERRADO'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 ring-1 ring-emerald-400'
                  : 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
              }`}
              title="Filtrar por Cerrados"
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="font-black">{statusCounts.cerrados}</span>
              <span>Cerrados</span>
            </button>
          )}

          {/* Pill 7: No conformes (si aplica) */}
          {statusCounts.noConformes > 0 && (
            <button
              onClick={() => setStatusFilter(statusFilter === 'NO_CONFORME' ? 'ALL' : 'NO_CONFORME')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                statusFilter === 'NO_CONFORME'
                  ? 'bg-rose-100 text-rose-900 border-rose-300 ring-1 ring-rose-400'
                  : 'bg-rose-50/80 hover:bg-rose-100 text-rose-800 border-rose-200'
              }`}
              title="Filtrar por No conformes"
            >
              <Flame className="w-3 h-3 text-rose-600 shrink-0" />
              <span className="font-black">{statusCounts.noConformes}</span>
              <span>No conformes</span>
            </button>
          )}

          {/* Botón «Limpiar selección» */}
          <button
            onClick={onClearSelection}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-rose-600 bg-white hover:bg-slate-50 border border-slate-200 shadow-2xs transition-all ml-1"
            title="Regresar al estado general del dashboard"
          >
            <X className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-500" />
            <span>Limpiar selección</span>
          </button>
        </div>
      </div>

      {/* 2. Filter Bar: Search + Specific Dropdowns + Export Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Buscar hallazgo, inspección, sede, responsable..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 font-medium text-slate-800 placeholder-slate-400 transition-all text-xs outline-hidden"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdown 1: Estado */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Estado:</span>
            <select
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent font-bold text-slate-800 text-xs focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">Todos</option>
              <option value="ABIERTO">Abierto</option>
              <option value="EN_GESTION">En gestión</option>
              <option value="VENCIDO">Vencido</option>
              <option value="EN_VERIFICACION">En verificación</option>
              <option value="CERRADO">Cerrado / Conforme</option>
              <option value="NO_CONFORME">No conforme</option>
            </select>
          </div>

          {/* Filter Dropdown 2: Criticidad */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Nivel de criticidad:</span>
            <select
              value={severityFilter}
              onChange={e => {
                setSeverityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent font-bold text-slate-800 text-xs focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">Todos</option>
              <option value="CRITICO">Crítico</option>
              <option value="ALTO">Alto</option>
              <option value="MEDIO">Medio</option>
              <option value="BAJO">Bajo</option>
            </select>
          </div>

          {/* Filter Dropdown 3: Sede */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Sede:</span>
            <select
              value={siteFilter}
              onChange={e => {
                setSiteFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent font-bold text-slate-800 text-xs focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">Todas</option>
              <option value="Bodega">Bodega</option>
              <option value="Planta 1">Planta 1</option>
              <option value="Planta 2">Planta 2</option>
              <option value="Zona de carga">Zona de carga</option>
              <option value="Taller">Taller</option>
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Fontibón">Sede Principal</option>
              <option value="Medellín">Medellín</option>
              <option value="Cali">Cali</option>
              <option value="Barranquilla">Barranquilla</option>
            </select>
          </div>

          {/* Filter Dropdown 4: Fecha */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
            <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Fecha de identificación:</span>
            <select
              value={dateFilter}
              onChange={e => {
                setDateFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent font-bold text-slate-800 text-xs focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">Todos</option>
              <option value="2025">Año 2025</option>
              <option value="2024">Año 2024</option>
            </select>
          </div>
        </div>

        {/* Export Button */}
        <button
          onClick={handleExportCsv}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl border border-slate-200 shadow-2xs transition-all shrink-0 self-start md:self-auto"
          title="Exportar tabla actual a formato CSV"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Exportar</span>
        </button>
      </div>

      {/* 3. Interactive Data Table matching user screenshot */}
      <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-3.5 font-bold">Código</th>
                <th className="py-3 px-3 font-bold min-w-[200px]">Hallazgo / Requisito</th>
                <th className="py-3 px-3 font-bold">Inspección de origen</th>
                <th className="py-3 px-3 font-bold">Sede / Área</th>
                <th className="py-3 px-3 font-bold">Fecha</th>
                <th className="py-3 px-3 font-bold">Criticidad</th>
                <th className="py-3 px-3 font-bold">Estado</th>
                <th className="py-3 px-3 font-bold">Acción ACPM</th>
                <th className="py-3 px-3 font-bold">Fecha límite</th>
                <th className="py-3 px-3 font-bold">Responsable</th>
                <th className="py-3 px-3 font-bold text-center w-20">Acciones</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <AlertTriangle className="w-8 h-8 text-slate-300" />
                      {rawRecords.length === 0 ? (
                        <p className="text-xs font-semibold text-slate-600">
                          Aún no se han ingresado registros en esta categoría. Los datos aparecerán aquí a medida que gestiones cada módulo.
                        </p>
                      ) : (
                        <>
                          <p className="text-xs font-semibold text-slate-600">
                            No se encontraron registros que coincidan con los filtros aplicados.
                          </p>
                          <button
                            onClick={() => {
                              setSearchQuery('');
                              setStatusFilter('ALL');
                              setSeverityFilter('ALL');
                              setSiteFilter('ALL');
                              setDateFilter('ALL');
                            }}
                            className="text-xs text-sky-600 font-bold hover:underline mt-1"
                          >
                            Restablecer filtros locales
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map(record => {
                  return (
                    <tr
                      key={record.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      {/* Código */}
                      <td className="py-3 px-3.5 font-mono whitespace-nowrap">
                        <button
                          onClick={() => onSelectRecord(record)}
                          className="px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs underline underline-offset-2 transition-colors cursor-pointer"
                          title="Clic para ver detalle completo del registro"
                        >
                          {record.code}
                        </button>
                      </td>

                      {/* Hallazgo / Título */}
                      <td className="py-3 px-3 font-medium text-slate-800">
                        <div
                          onClick={() => onSelectRecord(record)}
                          className="cursor-pointer hover:text-sky-700 transition-colors line-clamp-2"
                          title={record.title}
                        >
                          {record.title}
                        </div>
                      </td>

                      {/* Inspección de origen */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        <span className="text-[11px] font-medium">{record.origin}</span>
                      </td>

                      {/* Sede / Área */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        <span className="text-[11px] font-semibold">{record.siteOrArea}</span>
                      </td>

                      {/* Fecha */}
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap text-[11px]">
                        {record.date}
                      </td>

                      {/* Criticidad */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {record.severity === 'CRITICO' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <Flame className="w-3 h-3 text-rose-600" /> Crítico
                          </span>
                        )}
                        {record.severity === 'ALTO' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-600" /> Alto
                          </span>
                        )}
                        {record.severity === 'MEDIO' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-50 text-yellow-700 border border-yellow-200">
                            <Clock className="w-3 h-3 text-yellow-600" /> Medio
                          </span>
                        )}
                        {record.severity === 'BAJO' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            Bajo
                          </span>
                        )}
                      </td>

                      {/* Estado */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {record.status === 'ABIERTO' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800">
                            Abierto
                          </span>
                        )}
                        {(record.status === 'EN_GESTION' || record.status === 'EN_PROCESO') && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                            En gestión
                          </span>
                        )}
                        {(record.status === 'VENCIDO' || record.status === 'VENCIDA') && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                            Vencido
                          </span>
                        )}
                        {record.status === 'EN_VERIFICACION' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-800">
                            En verificación
                          </span>
                        )}
                        {(record.status === 'CERRADO' || record.status === 'CERRADA' || record.status === 'CUMPLE' || record.status === 'EJECUTADA') && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {record.status === 'CUMPLE' ? 'Cumple' : record.status === 'EJECUTADA' ? 'Ejecutada' : 'Cerrado'}
                          </span>
                        )}
                        {record.status === 'NO_CONFORME' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300">
                            No conforme
                          </span>
                        )}
                        {record.status === 'PROGRAMADA' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                            Programada
                          </span>
                        )}
                        {record.status === 'PENDIENTE' && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                            Pendiente
                          </span>
                        )}
                      </td>

                      {/* Acción ACPM */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {record.linkedAcpmCode && record.linkedAcpmCode !== '—' ? (
                          <button
                            onClick={() => setActiveTab('acpm')}
                            className="px-2 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 font-mono font-bold text-[11px] underline underline-offset-1 transition-colors"
                            title="Ver acción ACPM en el módulo ACPM"
                          >
                            {record.linkedAcpmCode}
                          </button>
                        ) : (
                          <span className="text-slate-300 font-mono">—</span>
                        )}
                      </td>

                      {/* Fecha límite */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap text-[11px] font-medium">
                        {record.dueDate || '—'}
                      </td>

                      {/* Responsable */}
                      <td className="py-3 px-3 text-slate-800 whitespace-nowrap text-[11px] font-medium">
                        {record.responsible}
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-3 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1 relative">
                          <button
                            onClick={() => onSelectRecord(record)}
                            className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                            title="Ver detalle del registro original"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <div className="relative">
                            <button
                              onClick={() => setActiveMenuRowId(activeMenuRowId === record.id ? null : record.id)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Más opciones"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {activeMenuRowId === record.id && (
                              <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl p-1 z-30 text-left text-xs animate-in fade-in zoom-in-95">
                                <button
                                  onClick={() => {
                                    setActiveMenuRowId(null);
                                    onSelectRecord(record);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-1.5"
                                >
                                  <Eye className="w-3.5 h-3.5 text-sky-500" />
                                  <span>Ver ficha completa</span>
                                </button>
                                <button
                                  onClick={() => {
                                    setActiveMenuRowId(null);
                                    if (record.originalModule) {
                                      setActiveTab(record.originalModule as any);
                                    }
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-1.5"
                                >
                                  <ExternalLink className="w-3.5 h-3.5 text-teal-500" />
                                  <span>Ir a {record.originalModule}</span>
                                </button>
                              </div>
                            )}
                          </div>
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

      {/* 4. Footer Pagination matching screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-slate-500 font-medium">
        <div>
          Mostrando{' '}
          <strong className="text-slate-800">
            {filteredRecords.length > 0 ? (currentPage - 1) * rowsPerPage + 1 : 0}
          </strong>{' '}
          a{' '}
          <strong className="text-slate-800">
            {Math.min(currentPage * rowsPerPage, filteredRecords.length)}
          </strong>{' '}
          de <strong className="text-slate-800">{filteredRecords.length}</strong>{' '}
          {selection.type === 'ORIGIN' ? 'hallazgos' : 'registros'}
        </div>

        <div className="flex items-center gap-4 self-end sm:self-center">
          {/* Filas por página selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Filas por página:</span>
            <select
              value={rowsPerPage}
              onChange={e => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 font-bold text-slate-800 focus:outline-hidden cursor-pointer"
            >
              <option value={6}>6</option>
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={20}>20</option>
            </select>
          </div>

          {/* Page Buttons `< 1 2 3 >` */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const page = idx + 1;
              if (
                page === 1 ||
                page === totalPages ||
                (page >= currentPage - 1 && page <= currentPage + 1)
              ) {
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                      currentPage === page
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {page}
                  </button>
                );
              } else if (page === currentPage - 2 || page === currentPage + 2) {
                return (
                  <span key={page} className="px-1 text-slate-300">
                    ...
                  </span>
                );
              }
              return null;
            })}

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              title="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
