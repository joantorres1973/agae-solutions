'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Eye,
  Calendar,
  Layers,
  FileText,
  ShieldCheck,
  Building,
  UserCheck,
  X,
  Check,
  Sparkles,
  Link as LinkIcon,
  ChevronRight,
  Gauge,
  Clock,
  Users,
  GraduationCap,
  ListTodo,
  ExternalLink,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Printer,
  Info,
  Activity,
  HeartPulse,
  Flame,
  Target,
  Settings,
  Database,
  Download,
  SlidersHorizontal,
  Power
} from 'lucide-react';
import { determineSstCategory } from '@/lib/applicability-engine';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { exportIndicatorsBatteryExcel } from '@/lib/export-matrices-excel';
import {
  IndicatorCalculationState,
  IndicatorComplianceStatus as EngineComplianceStatus,
  IndicatorNormativePeriodicity,
  IndicatorTraceabilityItem,
  IndicatorPeriodCalculation,
  IndicatorAnalysisEntry,
  IndicatorConfigOverride,
  AbsenteeismCalculationBreakdown,
  ADDITIONAL_PROCESS_INDICATORS_CATALOG,
  IndicatorsEngineContext,
  calculateIndicatorForPeriod,
  buildIndicatorHistoricalSeries,
  evaluateIndicatorCompliance
} from '@/lib/sst-indicators-engine';

// ============================================================================
// TIPOS Y MODELOS
// ============================================================================

export type IndicatorComplianceStatus = EngineComplianceStatus;

export interface CustomIndicatorItem {
  id: string;
  code: string;
  name: string;
  category: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
  associatedObjectiveCode?: string;
  associatedObjectiveTitle?: string;
  definition: string;
  mathematicalFormula: string;
  unitOfMeasurement: string;
  targetGoal: number;
  targetOperator: '<=' | '>=' | '=';
  periodicity: 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL';
  responsibleRole: string;
  lastResult?: number | null;
  lastPeriod?: string;
  measurements: {
    period: string;
    calculatedValue: number;
    numeratorValue?: number;
    denominatorValue?: number;
    observations?: string;
  }[];
  createdAt: string;
}

export interface UnifiedIndicatorView {
  id: string;
  code: string;
  name: string;
  normativeReference: string;
  isAutomatic: boolean;
  isAdditionalProcess?: boolean;
  category: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
  periodicity: IndicatorNormativePeriodicity;
  additionalPeriodicity?: IndicatorNormativePeriodicity | 'NINGUNA';
  lastPeriodKey: string;
  lastPeriodLabel: string;
  calculatedValue: number | null;
  calcState: IndicatorCalculationState;
  calcStateLabel: 'Calculado' | 'Información incompleta' | 'Sin registros' | 'No aplica';
  calcStateReason: string;
  isCompliant: boolean;
  unitLabel: string;
  targetText: string;
  targetGoal: number;
  targetOperator: '<=' | '>=' | '=';
  status: IndicatorComplianceStatus;
  statusLabel: string;
  missingDataReason?: string;
  trendValues: number[];
  formula: string;
  definition: string;
  interpretation: string;
  sourceModules: string[];
  responsibleRole: string;
  numeratorLabel?: string;
  numeratorValue?: number | null;
  denominatorLabel?: string;
  denominatorValue?: number | null;
  constantMultiplier?: number;
  traceabilityItems: IndicatorTraceabilityItem[];
  absenteeismBreakdown?: AbsenteeismCalculationBreakdown;
  measurementsHistory: {
    period: string;
    periodLabel?: string;
    value: number | null;
    calcState?: IndicatorCalculationState;
    calcStateLabel?: string;
    status: IndicatorComplianceStatus;
    observations?: string;
    numeratorValue?: number | null;
    denominatorValue?: number | null;
  }[];
  customData?: CustomIndicatorItem;
}

// Sparkline SVG Component
const Sparkline: React.FC<{
  data: number[];
  status: IndicatorComplianceStatus;
  width?: number;
  height?: number;
}> = ({ data, status, width = 68, height = 24 }) => {
  if (!data || data.length < 2) {
    return (
      <div className="flex items-center gap-1 text-slate-300" title="Se requieren al menos 2 períodos calculados para graficar tendencia">
        <span className="w-12 h-0.5 bg-slate-200 rounded-full" />
      </div>
    );
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min === 0 ? 1 : max - min;
  const paddingY = 4;
  const usableHeight = height - paddingY * 2;

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * (width - 8) + 4;
    const y = height - paddingY - ((val - min) / range) * usableHeight;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const pathD = `M ${points.join(' L ')}`;
  const lastPoint = points[points.length - 1].split(',');
  const lastX = Number(lastPoint[0]);
  const lastY = Number(lastPoint[1]);

  const strokeColor =
    status === 'EN_META'
      ? '#059669' // emerald-600
      : status === 'EN_ALERTA'
        ? '#d97706' // amber-600
        : status === 'CRITICO'
          ? '#e11d48' // rose-600
          : '#94a3b8'; // slate-400

  return (
    <svg width={width} height={height} className="overflow-visible shrink-0">
      <path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastX} cy={lastY} r="3" fill={strokeColor} />
    </svg>
  );
};

// ============================================================================
// CATÁLOGO MAESTRO DE LOS 8 INDICADORES BASE (6 ART. 30 RES. 0312 + 2 GESTIÓN)
// ============================================================================
interface CoreIndicatorDefinition {
  id: string;
  code: string;
  name: string;
  normativeReference: string;
  category: 'RESULTADO' | 'PROCESO' | 'ESTRUCTURA';
  normativePeriodicity: IndicatorNormativePeriodicity;
  defaultTargetGoal: number;
  defaultTargetOperator: '<=' | '>=' | '=';
  unitLabel: string;
  formula: string;
  numeratorLabel: string;
  denominatorLabel: string;
  constantMultiplier: number;
  definition: string;
  sourceModules: string[];
  defaultResponsible: string;
}

const CORE_INDICATORS_DEFINITIONS: CoreIndicatorDefinition[] = [
  {
    id: 'ind-auto-01',
    code: 'IND-0312-01',
    name: 'Frecuencia de accidentalidad',
    normativeReference: 'Res. 0312 de 2019 Art. 30',
    category: 'RESULTADO',
    normativePeriodicity: 'MENSUAL',
    defaultTargetGoal: 2.0,
    defaultTargetOperator: '<=',
    unitLabel: '(por cada 100 trabajadores)',
    formula: '(Número de accidentes de trabajo que se presentaron en el mes / Número de trabajadores en el mes) × 100',
    numeratorLabel: 'Número de accidentes de trabajo que se presentaron en el mes',
    denominatorLabel: 'Número de trabajadores activos en el mes',
    constantMultiplier: 100,
    definition: 'Número de veces que ocurre un accidente de trabajo en el mes por cada 100 trabajadores que laboraron en el mes.',
    sourceModules: ['Módulo de Accidentes e Incidentes (ATEL)', 'Base Maestra de Trabajadores'],
    defaultResponsible: 'Responsable del SG-SST'
  },
  {
    id: 'ind-auto-02',
    code: 'IND-0312-02',
    name: 'Severidad de accidentalidad',
    normativeReference: 'Res. 0312 de 2019 Art. 30',
    category: 'RESULTADO',
    normativePeriodicity: 'MENSUAL',
    defaultTargetGoal: 20,
    defaultTargetOperator: '<=',
    unitLabel: '(días perdidos x 100 trab.)',
    formula: '(Número de días de incapacidad por accidente de trabajo en el mes + número de días cargados en el mes / Número de trabajadores en el mes) × 100',
    numeratorLabel: 'Días de incapacidad por AT en el mes + días cargados en el mes',
    denominatorLabel: 'Número de trabajadores activos en el mes',
    constantMultiplier: 100,
    definition: 'Número de días perdidos y cargados por accidentes de trabajo en el mes por cada 100 trabajadores.',
    sourceModules: ['Módulo de Accidentes e Incidentes (ATEL)', 'Incapacidades Médicas', 'Base Maestra de Trabajadores'],
    defaultResponsible: 'Responsable del SG-SST'
  },
  {
    id: 'ind-auto-03',
    code: 'IND-0312-03',
    name: 'Proporción de accidentes de trabajo mortales',
    normativeReference: 'Res. 0312 de 2019 Art. 30',
    category: 'RESULTADO',
    normativePeriodicity: 'ANUAL',
    defaultTargetGoal: 0,
    defaultTargetOperator: '=',
    unitLabel: '%',
    formula: '(Número de accidentes de trabajo mortales que se presentaron en el año / Total de accidentes de trabajo que se presentaron en el año) × 100',
    numeratorLabel: 'Número de accidentes de trabajo mortales en el año',
    denominatorLabel: 'Total de accidentes de trabajo que se presentaron en el año',
    constantMultiplier: 100,
    definition: 'Número de accidentes de trabajo mortales en el año en relación con el total de accidentes de trabajo ocurridos en el año.',
    sourceModules: ['Módulo de Accidentes e Incidentes (ATEL)'],
    defaultResponsible: 'Gerencia General / Responsable del SG-SST'
  },
  {
    id: 'ind-auto-04',
    code: 'IND-0312-04',
    name: 'Prevalencia de la enfermedad laboral',
    normativeReference: 'Res. 0312 de 2019 Art. 30',
    category: 'RESULTADO',
    normativePeriodicity: 'ANUAL',
    defaultTargetGoal: 10,
    defaultTargetOperator: '<=',
    unitLabel: '(por cada 100.000 trabajadores)',
    formula: '(Número de casos nuevos y antiguos de enfermedad laboral en el período «Z» / Promedio de trabajadores en el período «Z») × 100.000',
    numeratorLabel: 'Número de casos nuevos y antiguos de enfermedad laboral en el período',
    denominatorLabel: 'Promedio de trabajadores en el período anual',
    constantMultiplier: 100000,
    definition: 'Número de casos de enfermedad laboral (nuevos y antiguos) presentes en una población en un período de tiempo por cada 100.000 trabajadores.',
    sourceModules: ['Módulo de Medicina Laboral / ATEL', 'Base Maestra de Trabajadores'],
    defaultResponsible: 'Médico Especialista SST / Responsable del SG-SST'
  },
  {
    id: 'ind-auto-05',
    code: 'IND-0312-05',
    name: 'Incidencia de la enfermedad laboral',
    normativeReference: 'Res. 0312 de 2019 Art. 30',
    category: 'RESULTADO',
    normativePeriodicity: 'ANUAL',
    defaultTargetGoal: 5,
    defaultTargetOperator: '<=',
    unitLabel: '(por cada 100.000 trabajadores)',
    formula: '(Número de casos nuevos de enfermedad laboral en el período «Z» / Promedio de trabajadores en el período «Z») × 100.000',
    numeratorLabel: 'Número de casos nuevos de enfermedad laboral en el período',
    denominatorLabel: 'Promedio de trabajadores en el período anual',
    constantMultiplier: 100000,
    definition: 'Número de casos nuevos de enfermedad laboral en una población determinada en un período de tiempo por cada 100.000 trabajadores.',
    sourceModules: ['Módulo de Medicina Laboral / ATEL', 'Base Maestra de Trabajadores'],
    defaultResponsible: 'Médico Especialista SST / Responsable del SG-SST'
  },
  {
    id: 'ind-auto-06',
    code: 'IND-0312-06',
    name: 'Ausentismo por causa médica',
    normativeReference: 'Res. 0312 de 2019 Art. 30',
    category: 'RESULTADO',
    normativePeriodicity: 'MENSUAL',
    defaultTargetGoal: 3.0,
    defaultTargetOperator: '<=',
    unitLabel: '%',
    formula: '(Número de días de ausencia por incapacidad laboral o común en el mes / Número de días de trabajo programados en el mes) × 100',
    numeratorLabel: 'Número de días de ausencia por incapacidad laboral o común en el mes',
    denominatorLabel: 'Número de días de trabajo programados en el mes',
    constantMultiplier: 100,
    definition: 'Inasistencia al trabajo, con incapacidad médica, en relación con los días de trabajo programados en el mes.',
    sourceModules: ['Módulo de Ausentismo e Incapacidades Médicas', 'Base Maestra de Trabajadores'],
    defaultResponsible: 'Responsable del SG-SST / Gestión Humana'
  },
  {
    id: 'ind-auto-07',
    code: 'IND-GES-01',
    name: 'Cumplimiento del plan de capacitación',
    normativeReference: 'Decreto 1072 de 2015 Art. 2.2.4.6.11 / 2.2.4.6.20',
    category: 'PROCESO',
    normativePeriodicity: 'TRIMESTRAL',
    defaultTargetGoal: 90,
    defaultTargetOperator: '>=',
    unitLabel: '%',
    formula: '(Número de capacitaciones ejecutadas en el período / Número de capacitaciones programadas en el período) × 100',
    numeratorLabel: 'Capacitaciones ejecutadas con soporte de asistencia en el período',
    denominatorLabel: 'Capacitaciones programadas en el Plan de Capacitación para el período',
    constantMultiplier: 100,
    definition: 'Mide el porcentaje de ejecución efectiva de las actividades del Programa de Capacitación en SST programadas.',
    sourceModules: ['Módulo de Capacitación, Inducción y Entrenamiento'],
    defaultResponsible: 'Responsable del SG-SST'
  },
  {
    id: 'ind-auto-08',
    code: 'IND-GES-02',
    name: 'Ejecución del plan de trabajo',
    normativeReference: 'Decreto 1072 de 2015 Art. 2.2.4.6.17 / 2.2.4.6.20',
    category: 'PROCESO',
    normativePeriodicity: 'TRIMESTRAL',
    defaultTargetGoal: 90,
    defaultTargetOperator: '>=',
    unitLabel: '%',
    formula: '(Número de actividades ejecutadas y verificadas del Plan Anual en el período / Número de actividades programadas en el período) × 100',
    numeratorLabel: 'Actividades del Plan Anual ejecutadas y verificadas en el período',
    denominatorLabel: 'Actividades del Plan Anual programadas en el período',
    constantMultiplier: 100,
    definition: 'Evalúa el grado de cumplimiento oportuno de las actividades planificadas en el Plan de Trabajo Anual del SG-SST.',
    sourceModules: ['Módulo de Plan Anual de Trabajo (2.4.1)'],
    defaultResponsible: 'Responsable del SG-SST / Alta Dirección'
  }
];

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export const IndicatorsMasterModule: React.FC = () => {
  const {
    organization,
    characterization,
    sstResponsible,
    workers,
    atelGlobalState,
    epidemiologyGlobalState,
    occupationalHealthState,
    trainingState,
    annualWorkPlanDocument,
    annualPlanMetrics,
    preventionControlsGlobalState,
    acpmActions,
    policyObjectivesState,
    setActiveTab,
    showNotification
  } = useApp();

  // 1. Indicadores Personalizados en localStorage
  const [customIndicators, setCustomIndicators] = useState<CustomIndicatorItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_custom_indicators_v1');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error cargando indicadores personalizados:', e);
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_custom_indicators_v1', JSON.stringify(customIndicators));
      } catch (e) {
        console.error('Error guardando indicadores personalizados:', e);
      }
    }
  }, [customIndicators]);

  // Clasificación normativa según tamaño de la organización (Res. 0312 de 2019)
  const orgClassification = useMemo(() => {
    return determineSstCategory(characterization);
  }, [characterization]);

  const orgNit = (organization?.nit || characterization?.identification?.nit || 'default').trim() || 'default';
  const orgStandardsCount = orgClassification.standardsCount;
  const orgWorkersCount = characterization?.size?.totalTrabajadores || workers.length || 0;

  const getRecommendedDisabledIdsForSize = (standardsCount: number): string[] => {
    if (standardsCount <= 7) {
      // Microempresa / UPA (3 o 7 Estándares, <=10 trab. Riesgo I-III):
      // Mantiene los 6 Art. 30 Res. 0312 + Plan de Trabajo + Inv. ATEL; desactiva por defecto los de 21/60 Est.
      return ['ind-auto-07', 'ind-proc-mant', 'ind-proc-insp', 'ind-proc-acpm'];
    }
    if (standardsCount <= 21) {
      // Pequeña / Mediana empresa (21 Estándares, 11-50 trab. Riesgo I-III):
      return ['ind-proc-mant', 'ind-proc-acpm'];
    }
    // 60 Estándares (>50 trab. o Riesgo IV/V): todos activos
    return [];
  };

  // 2. Indicadores desactivados por la empresa (persistidos por NIT, con perfil inicial según tamaño)
  const disabledStorageKey = `agae_disabled_indicators_v1_${orgNit}`;
  const [disabledIndicatorIds, setDisabledIndicatorIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(disabledStorageKey);
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error cargando indicadores desactivados:', e);
      }
    }
    return getRecommendedDisabledIdsForSize(orgStandardsCount);
  });

  // Recargar configuración al cambiar de empresa/NIT
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(disabledStorageKey);
      if (saved) {
        setDisabledIndicatorIds(JSON.parse(saved));
      } else {
        setDisabledIndicatorIds(getRecommendedDisabledIdsForSize(orgStandardsCount));
      }
    } catch (e) {
      console.error('Error sincronizando indicadores por empresa:', e);
    }
  }, [disabledStorageKey, orgStandardsCount]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(disabledStorageKey, JSON.stringify(disabledIndicatorIds));
      } catch (e) {
        console.error('Error guardando indicadores desactivados:', e);
      }
    }
  }, [disabledIndicatorIds, disabledStorageKey]);

  const toggleIndicatorActive = (indicatorId: string, indicatorName?: string) => {
    setDisabledIndicatorIds(prev => {
      const isCurrentlyDisabled = prev.includes(indicatorId);
      const next = isCurrentlyDisabled ? prev.filter(id => id !== indicatorId) : [...prev, indicatorId];
      showNotification(
        isCurrentlyDisabled
          ? `Indicador "${indicatorName || indicatorId}" activado.`
          : `Indicador "${indicatorName || indicatorId}" desactivado para este tamaño de organización.`,
        'info'
      );
      return next;
    });
  };

  const applyRecommendedProfile = (targetStandardsCount: number, label: string) => {
    const recommendedDisabled = getRecommendedDisabledIdsForSize(targetStandardsCount);
    setDisabledIndicatorIds(recommendedDisabled);
    showNotification(
      `Perfil de indicadores aplicado para ${label} (${12 - recommendedDisabled.length} de 12 automáticos activos).`,
      'success'
    );
  };

  // 3. Config Overrides por Indicador (Meta, Operador, Periodicidad Adicional, Responsable, Días Laborales/Mes)
  const [configOverrides, setConfigOverrides] = useState<Record<string, IndicatorConfigOverride>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_indicator_config_overrides_v1');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_indicator_config_overrides_v1', JSON.stringify(configOverrides));
      } catch (e) {
        console.error(e);
      }
    }
  }, [configOverrides]);

  // 4. Confirmaciones explícitas de "Cero Eventos en el Período" (para no inventar ceros sin validación)
  const [zeroEventsValidations, setZeroEventsValidations] = useState<
    Record<string, { confirmedBy: string; confirmedAt: string; notes?: string }>
  >(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_indicator_zero_validations_v1');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_indicator_zero_validations_v1', JSON.stringify(zeroEventsValidations));
      } catch (e) {
        console.error(e);
      }
    }
  }, [zeroEventsValidations]);

  // 5. Análisis Cualitativo por Indicador y Período
  const [analysisEntries, setAnalysisEntries] = useState<Record<string, IndicatorAnalysisEntry>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_indicator_analysis_entries_v1');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return {};
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_indicator_analysis_entries_v1', JSON.stringify(analysisEntries));
      } catch (e) {
        console.error(e);
      }
    }
  }, [analysisEntries]);

  // Filtros
  const [tableFilter, setTableFilter] = useState<
    'TODOS' | 'NORMATIVOS' | 'GESTION' | 'PERSONALIZADOS' | 'EN_META' | 'EN_ALERTA' | 'SIN_DATOS' | 'DESACTIVADOS' | 'TODOS_CATALOGO'
  >('TODOS');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026');
  const [selectedEvaluationPeriod, setSelectedEvaluationPeriod] = useState<
    'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANUAL'
  >('Q4');
  const [selectedMonthNumber, setSelectedMonthNumber] = useState<number>(() => new Date().getMonth() + 1);

  // Modales
  const [selectedSheetDetail, setSelectedSheetDetail] = useState<UnifiedIndicatorView | null>(null);
  const [selectedHistoryModal, setSelectedHistoryModal] = useState<UnifiedIndicatorView | null>(null);
  const [isCreateCustomModalOpen, setIsCreateCustomModalOpen] = useState(false);
  const [editingCustomIndicator, setEditingCustomIndicator] = useState<CustomIndicatorItem | null>(null);
  const [deletingCustomId, setDeletingCustomId] = useState<string | null>(null);
  const [isPrintSummaryView, setIsPrintSummaryView] = useState(false);
  const [isSizeConfigModalOpen, setIsSizeConfigModalOpen] = useState(false);

  // Estado de análisis cualitativo dentro de la Ficha Técnica / Histórico
  const [analysisTextDraft, setAnalysisTextDraft] = useState('');
  const [analysisActionDraft, setAnalysisActionDraft] = useState('');
  const [analysisResponsibleDraft, setAnalysisResponsibleDraft] = useState('Responsable del SG-SST');

  // Estado de configuración de meta y periodicidad adicional dentro de la Ficha Técnica
  const [overrideGoalDraft, setOverrideGoalDraft] = useState<number>(0);
  const [overrideOperatorDraft, setOverrideOperatorDraft] = useState<'<=' | '>=' | '='>('>=');
  const [overrideAddPeriodicityDraft, setOverrideAddPeriodicityDraft] = useState<IndicatorNormativePeriodicity | 'NINGUNA'>('NINGUNA');
  const [overrideResponsibleDraft, setOverrideResponsibleDraft] = useState<string>('');
  const [showAbsenteeismCalcDetail, setShowAbsenteeismCalcDetail] = useState<boolean>(false);
  const [manualDaysDraft, setManualDaysDraft] = useState<number>(0);
  const [manualJustificationDraft, setManualJustificationDraft] = useState<string>('');
  const [manualResponsibleDraft, setManualResponsibleDraft] = useState<string>('');

  // Formulario de medición manual para el modal de histórico
  const [newMeasurementForm, setNewMeasurementForm] = useState({
    period: '2026-Q4',
    calculatedValue: 0,
    numeratorValue: 0,
    denominatorValue: 0,
    observations: ''
  });

  // Formulario de creación/edición de indicador personalizado
  const [customForm, setCustomForm] = useState<{
    code: string;
    name: string;
    category: 'ESTRUCTURA' | 'PROCESO' | 'RESULTADO';
    associatedObjectiveCode: string;
    definition: string;
    mathematicalFormula: string;
    unitOfMeasurement: string;
    targetGoal: number;
    targetOperator: '<=' | '>=' | '=';
    periodicity: 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL';
    responsibleRole: string;
    initialResult: string;
  }>({
    code: `IND-PERS-${(customIndicators.length + 1).toString().padStart(2, '0')}`,
    name: '',
    category: 'PROCESO',
    associatedObjectiveCode: 'OBJ-SST-01',
    definition: '',
    mathematicalFormula: '',
    unitOfMeasurement: '%',
    targetGoal: 90,
    targetOperator: '>=',
    periodicity: 'TRIMESTRAL',
    responsibleRole: 'Líder del SG-SST',
    initialResult: ''
  });

  const openCreateCustomModal = () => {
    setEditingCustomIndicator(null);
    setCustomForm({
      code: `IND-PERS-${(customIndicators.length + 1).toString().padStart(2, '0')}`,
      name: '',
      category: 'PROCESO',
      associatedObjectiveCode: policyObjectivesState?.objectives?.[0]?.code || 'OBJ-SST-01',
      definition: '',
      mathematicalFormula: '',
      unitOfMeasurement: '%',
      targetGoal: 90,
      targetOperator: '>=',
      periodicity: 'TRIMESTRAL',
      responsibleRole: 'Líder del SG-SST',
      initialResult: ''
    });
    setIsCreateCustomModalOpen(true);
  };

  const openEditCustomModal = (item: CustomIndicatorItem) => {
    setEditingCustomIndicator(item);
    setCustomForm({
      code: item.code,
      name: item.name,
      category: item.category,
      associatedObjectiveCode: item.associatedObjectiveCode || 'OBJ-SST-01',
      definition: item.definition,
      mathematicalFormula: item.mathematicalFormula,
      unitOfMeasurement: item.unitOfMeasurement,
      targetGoal: item.targetGoal,
      targetOperator: item.targetOperator,
      periodicity: item.periodicity,
      responsibleRole: item.responsibleRole,
      initialResult: item.lastResult !== null && item.lastResult !== undefined ? String(item.lastResult) : ''
    });
    setIsCreateCustomModalOpen(true);
  };

  const handleSaveCustomIndicator = () => {
    if (!customForm.name.trim()) {
      showNotification('Ingrese el nombre del indicador', 'warning');
      return;
    }
    if (!customForm.mathematicalFormula.trim()) {
      showNotification('Ingrese la fórmula de cálculo', 'warning');
      return;
    }

    const obj = policyObjectivesState?.objectives?.find(o => o.code === customForm.associatedObjectiveCode);
    const parsedInitialVal = customForm.initialResult.trim() !== '' ? Number(customForm.initialResult) : null;

    if (editingCustomIndicator) {
      setCustomIndicators(prev =>
        prev.map(ind =>
          ind.id === editingCustomIndicator.id
            ? {
              ...ind,
              code: customForm.code,
              name: customForm.name,
              category: customForm.category,
              associatedObjectiveCode: customForm.associatedObjectiveCode,
              associatedObjectiveTitle: obj?.name,
              definition: customForm.definition,
              mathematicalFormula: customForm.mathematicalFormula,
              unitOfMeasurement: customForm.unitOfMeasurement,
              targetGoal: Number(customForm.targetGoal),
              targetOperator: customForm.targetOperator,
              periodicity: customForm.periodicity,
              responsibleRole: customForm.responsibleRole,
              lastResult: parsedInitialVal ?? ind.lastResult,
              lastPeriod: parsedInitialVal !== null ? `${selectedPeriod}-${selectedEvaluationPeriod}` : ind.lastPeriod
            }
            : ind
        )
      );
      showNotification('Indicador personalizado actualizado correctamente', 'success');
    } else {
      const newIndicator: CustomIndicatorItem = {
        id: `cust-ind-${Date.now()}`,
        code: customForm.code,
        name: customForm.name,
        category: customForm.category,
        associatedObjectiveCode: customForm.associatedObjectiveCode,
        associatedObjectiveTitle: obj?.name,
        definition: customForm.definition,
        mathematicalFormula: customForm.mathematicalFormula,
        unitOfMeasurement: customForm.unitOfMeasurement,
        targetGoal: Number(customForm.targetGoal),
        targetOperator: customForm.targetOperator,
        periodicity: customForm.periodicity,
        responsibleRole: customForm.responsibleRole,
        lastResult: parsedInitialVal,
        lastPeriod: parsedInitialVal !== null ? `${selectedPeriod}-${selectedEvaluationPeriod}` : 'Sin mediciones',
        measurements:
          parsedInitialVal !== null
            ? [
              {
                period: `${selectedPeriod}-${selectedEvaluationPeriod}`,
                calculatedValue: parsedInitialVal,
                observations: 'Medición registrada al crear el indicador.'
              }
            ]
            : [],
        createdAt: new Date().toISOString()
      };
      setCustomIndicators(prev => [...prev, newIndicator]);
      showNotification('Indicador personalizado creado exitosamente (Estado: Sin registros hasta ingresar medición)', 'success');
    }

    setIsCreateCustomModalOpen(false);
    setEditingCustomIndicator(null);
  };

  const handleDeleteCustomIndicator = (id: string) => {
    setCustomIndicators(prev => prev.filter(i => i.id !== id));
    setDeletingCustomId(null);
    showNotification('Indicador personalizado eliminado', 'info');
  };

  // Contexto unificado para el motor de cálculo automático
  const engineContext: IndicatorsEngineContext = useMemo(
    () => ({
      workers,
      atelGlobalState,
      epidemiologyGlobalState,
      occupationalHealthState,
      trainingState,
      annualWorkPlanDocument,
      annualPlanMetrics,
      preventionControlsGlobalState,
      acpmActions,
      configOverrides,
      zeroEventsValidations
    }),
    [
      workers,
      atelGlobalState,
      epidemiologyGlobalState,
      occupationalHealthState,
      trainingState,
      annualWorkPlanDocument,
      annualPlanMetrics,
      preventionControlsGlobalState,
      acpmActions,
      configOverrides,
      zeroEventsValidations
    ]
  );

  // ============================================================================
  // MOTOR DE CÁLCULO AUTOMÁTICO (6 ART. 30 RES. 0312 + 2 GESTIÓN + PROCESO)
  // ============================================================================
  const automatedIndicators: UnifiedIndicatorView[] = useMemo(() => {
    const list: UnifiedIndicatorView[] = [];
    const monthPadded = String(selectedMonthNumber).padStart(2, '0');

    // Resolver la clave de período según la periodicidad normativa de cada indicador
    const resolvePeriodKey = (normativePeriodicity: IndicatorNormativePeriodicity): string => {
      if (selectedEvaluationPeriod === 'ANUAL') {
        return selectedPeriod;
      }
      if (normativePeriodicity === 'MENSUAL') {
        return `${selectedPeriod}-${monthPadded}`;
      }
      if (normativePeriodicity === 'TRIMESTRAL' || normativePeriodicity === 'BIMESTRAL' || normativePeriodicity === 'SEMESTRAL') {
        return `${selectedPeriod}-${selectedEvaluationPeriod}`;
      }
      return selectedPeriod;
    };

    // 1. Procesar los 8 indicadores base (6 Res. 0312 Art. 30 + Capacitación + Plan Anual)
    CORE_INDICATORS_DEFINITIONS.forEach(def => {
      const override = configOverrides[def.id];
      const targetGoal = override?.targetGoal ?? def.defaultTargetGoal;
      const targetOperator = override?.targetOperator ?? def.defaultTargetOperator;
      const periodKey = resolvePeriodKey(def.normativePeriodicity);

      const currentCalc = calculateIndicatorForPeriod(def.id, periodKey, engineContext);
      const historySeries = buildIndicatorHistoricalSeries(
        def.id,
        def.normativePeriodicity,
        selectedPeriod,
        engineContext
      );

      const calculatedHistoryValues = historySeries
        .filter(h => h.calcState === 'CALCULADO' && h.calculatedValue !== null)
        .map(h => h.calculatedValue as number);

      const unitSuffix = def.unitLabel === '%' ? '%' : ` ${def.unitLabel}`;
      const targetText = `${targetOperator === '<=' ? '≤' : targetOperator === '>=' ? '≥' : '='} ${targetGoal}${def.unitLabel === '%' ? '%' : ''
        }`;

      const interpretation =
        currentCalc.calcState === 'CALCULADO' && currentCalc.calculatedValue !== null
          ? `En ${currentCalc.periodLabel}, el resultado calculado es ${currentCalc.calculatedValue}${def.unitLabel === '%' ? '%' : ` ${def.unitLabel}`
          } (Numerador: ${currentCalc.numeratorValue ?? 0} / Denominador: ${currentCalc.denominatorValue ?? 0} × ${def.constantMultiplier
          }). ${currentCalc.calcStateReason}`
          : currentCalc.calcStateReason;

      list.push({
        id: def.id,
        code: def.code,
        name: def.name,
        normativeReference: def.normativeReference,
        isAutomatic: true,
        isAdditionalProcess: false,
        category: def.category,
        periodicity: def.normativePeriodicity,
        additionalPeriodicity: override?.additionalPeriodicity || 'NINGUNA',
        lastPeriodKey: currentCalc.periodKey,
        lastPeriodLabel: currentCalc.periodLabel,
        calculatedValue: currentCalc.calculatedValue,
        calcState: currentCalc.calcState,
        calcStateLabel: currentCalc.calcStateLabel,
        calcStateReason: currentCalc.calcStateReason,
        isCompliant: currentCalc.isCompliant,
        unitLabel: def.unitLabel,
        targetText,
        targetGoal,
        targetOperator,
        status: currentCalc.complianceStatus,
        statusLabel:
          currentCalc.calcState === 'CALCULADO'
            ? currentCalc.complianceLabel
            : currentCalc.calcStateLabel,
        missingDataReason: currentCalc.calcState !== 'CALCULADO' ? currentCalc.calcStateReason : undefined,
        trendValues: calculatedHistoryValues,
        formula: def.formula,
        definition: def.definition,
        interpretation,
        sourceModules: def.sourceModules,
        responsibleRole: override?.responsibleRole || def.defaultResponsible,
        numeratorLabel: `${def.numeratorLabel} (${currentCalc.periodLabel})`,
        numeratorValue: currentCalc.numeratorValue,
        denominatorLabel: `${def.denominatorLabel} (${currentCalc.periodLabel})`,
        denominatorValue: currentCalc.denominatorValue,
        constantMultiplier: def.constantMultiplier,
        traceabilityItems: currentCalc.traceabilityItems,
        absenteeismBreakdown: currentCalc.absenteeismBreakdown,
        measurementsHistory: historySeries.map(h => {
          const savedAnalysis = analysisEntries[`${def.id}__${h.periodKey}`];
          return {
            period: h.periodKey,
            periodLabel: h.periodLabel,
            value: h.calculatedValue,
            calcState: h.calcState,
            calcStateLabel: h.calcStateLabel,
            status: h.complianceStatus,
            numeratorValue: h.numeratorValue,
            denominatorValue: h.denominatorValue,
            observations: savedAnalysis
              ? `[Análisis de ${savedAnalysis.responsibleName}]: ${savedAnalysis.analysisText}`
              : h.calcStateReason
          };
        })
      });
    });

    // 2. Procesar los indicadores de proceso adicionales (Mantenimiento 4.2.5, Inspecciones 4.2.4, ACPM 7.1.1, Inv. ATEL 3.2.2)
    ADDITIONAL_PROCESS_INDICATORS_CATALOG.forEach(cat => {
      const override = configOverrides[cat.id];
      const targetGoal = override?.targetGoal ?? cat.defaultTargetGoal;
      const targetOperator = override?.targetOperator ?? cat.defaultTargetOperator;
      const periodKey = resolvePeriodKey(cat.normativePeriodicity);

      const currentCalc = calculateIndicatorForPeriod(cat.id, periodKey, engineContext);
      const historySeries = buildIndicatorHistoricalSeries(
        cat.id,
        cat.normativePeriodicity,
        selectedPeriod,
        engineContext
      );

      const calculatedHistoryValues = historySeries
        .filter(h => h.calcState === 'CALCULADO' && h.calculatedValue !== null)
        .map(h => h.calculatedValue as number);

      const targetText = `${targetOperator === '<=' ? '≤' : targetOperator === '>=' ? '≥' : '='} ${targetGoal}${cat.unitLabel === '%' ? '%' : ''
        }`;

      const interpretation =
        currentCalc.calcState === 'CALCULADO' && currentCalc.calculatedValue !== null
          ? cat.interpretationTemplate
            .replace('{VAL}', String(currentCalc.calculatedValue))
            .replace('{NUM}', String(currentCalc.numeratorValue ?? 0))
            .replace('{DEN}', String(currentCalc.denominatorValue ?? 0))
          : currentCalc.calcStateReason;

      list.push({
        id: cat.id,
        code: cat.code,
        name: cat.name,
        normativeReference: cat.normativeReference,
        isAutomatic: true,
        isAdditionalProcess: true,
        category: cat.category,
        periodicity: cat.normativePeriodicity,
        additionalPeriodicity: override?.additionalPeriodicity || 'NINGUNA',
        lastPeriodKey: currentCalc.periodKey,
        lastPeriodLabel: currentCalc.periodLabel,
        calculatedValue: currentCalc.calculatedValue,
        calcState: currentCalc.calcState,
        calcStateLabel: currentCalc.calcStateLabel,
        calcStateReason: currentCalc.calcStateReason,
        isCompliant: currentCalc.isCompliant,
        unitLabel: cat.unitLabel,
        targetText,
        targetGoal,
        targetOperator,
        status: currentCalc.complianceStatus,
        statusLabel:
          currentCalc.calcState === 'CALCULADO'
            ? currentCalc.complianceLabel
            : currentCalc.calcStateLabel,
        missingDataReason: currentCalc.calcState !== 'CALCULADO' ? currentCalc.calcStateReason : undefined,
        trendValues: calculatedHistoryValues,
        formula: cat.formula,
        definition: cat.definition,
        interpretation,
        sourceModules: cat.sourceModules,
        responsibleRole: override?.responsibleRole || cat.defaultResponsible,
        numeratorLabel: `${cat.numeratorLabel} (${currentCalc.periodLabel})`,
        numeratorValue: currentCalc.numeratorValue,
        denominatorLabel: `${cat.denominatorLabel} (${currentCalc.periodLabel})`,
        denominatorValue: currentCalc.denominatorValue,
        constantMultiplier: cat.constantMultiplier,
        traceabilityItems: currentCalc.traceabilityItems,
        absenteeismBreakdown: currentCalc.absenteeismBreakdown,
        measurementsHistory: historySeries.map(h => {
          const savedAnalysis = analysisEntries[`${cat.id}__${h.periodKey}`];
          return {
            period: h.periodKey,
            periodLabel: h.periodLabel,
            value: h.calculatedValue,
            calcState: h.calcState,
            calcStateLabel: h.calcStateLabel,
            status: h.complianceStatus,
            numeratorValue: h.numeratorValue,
            denominatorValue: h.denominatorValue,
            observations: savedAnalysis
              ? `[Análisis de ${savedAnalysis.responsibleName}]: ${savedAnalysis.analysisText}`
              : h.calcStateReason
          };
        })
      });
    });

    return list;
  }, [
    engineContext,
    selectedPeriod,
    selectedEvaluationPeriod,
    selectedMonthNumber,
    configOverrides,
    analysisEntries
  ]);

  // ============================================================================
  // MAPEO DE INDICADORES PERSONALIZADOS A LA VISTA UNIFICADA (SIN INVENTAR DATOS)
  // ============================================================================
  const customIndicatorsView: UnifiedIndicatorView[] = useMemo(() => {
    return customIndicators.map(ci => {
      const hasMeasurements = Array.isArray(ci.measurements) && ci.measurements.length > 0;
      const val =
        hasMeasurements && ci.lastResult !== undefined && ci.lastResult !== null
          ? ci.lastResult
          : null;

      const calcState: IndicatorCalculationState = val !== null ? 'CALCULADO' : 'SIN_REGISTROS';
      const calcStateLabel = val !== null ? 'Calculado' : 'Sin registros';
      const comp = evaluateIndicatorCompliance(calcState, val, ci.targetGoal, ci.targetOperator);

      const history = (ci.measurements || []).map(m => {
        const mComp = evaluateIndicatorCompliance('CALCULADO', m.calculatedValue, ci.targetGoal, ci.targetOperator);
        return {
          period: m.period,
          periodLabel: m.period,
          value: m.calculatedValue,
          calcState: 'CALCULADO' as IndicatorCalculationState,
          calcStateLabel: 'Calculado',
          status: mComp.complianceStatus,
          numeratorValue: m.numeratorValue ?? null,
          denominatorValue: m.denominatorValue ?? null,
          observations: m.observations || 'Medición periódica registrada.'
        };
      });

      const trend = history.length >= 2 ? history.map(h => h.value as number) : [];
      const lastMeasurement = hasMeasurements ? ci.measurements[ci.measurements.length - 1] : undefined;

      return {
        id: ci.id,
        code: ci.code,
        name: ci.name,
        normativeReference: 'Personalizado SG-SST',
        isAutomatic: false,
        category: ci.category,
        periodicity: ci.periodicity,
        lastPeriodKey: ci.lastPeriod || `${selectedPeriod}-${selectedEvaluationPeriod}`,
        lastPeriodLabel: ci.lastPeriod || 'Sin mediciones registradas',
        calculatedValue: val,
        calcState,
        calcStateLabel,
        calcStateReason:
          val !== null
            ? `Calculado según última medición registrada (${ci.lastPeriod}).`
            : 'Sin registros: el indicador está creado pero aún no tiene mediciones periódicas registradas.',
        isCompliant: comp.isCompliant,
        unitLabel: ci.unitOfMeasurement,
        targetText: `${ci.targetOperator} ${ci.targetGoal} ${ci.unitOfMeasurement}`,
        targetGoal: ci.targetGoal,
        targetOperator: ci.targetOperator,
        status: comp.complianceStatus,
        statusLabel: val !== null ? comp.complianceLabel : 'Sin registros',
        missingDataReason: val === null ? 'Sin registros: pendiente registrar medición del período' : undefined,
        trendValues: trend,
        formula: ci.mathematicalFormula,
        definition: ci.definition || 'Indicador de proceso/resultado personalizado definido por la organización.',
        interpretation:
          val !== null
            ? `Resultado actual: ${val} ${ci.unitOfMeasurement} frente a la meta ${ci.targetOperator} ${ci.targetGoal} ${ci.unitOfMeasurement}.`
            : 'Indicador sin registros de medición para el período actual.',
        sourceModules: ['Registro manual de mediciones periódicas'],
        responsibleRole: ci.responsibleRole || 'Responsable del SG-SST',
        numeratorLabel: 'Numerador registrado',
        numeratorValue: lastMeasurement?.numeratorValue ?? null,
        denominatorLabel: 'Denominador registrado',
        denominatorValue: lastMeasurement?.denominatorValue ?? null,
        traceabilityItems: history.map((h, idx) => ({
          id: `tr-cust-${ci.id}-${idx}`,
          code: `${ci.code}-${h.period}`,
          date: h.period,
          moduleName: 'Medición Personalizada',
          description: h.observations || 'Medición registrada',
          valueContributed: `Resultado: ${h.value} ${ci.unitOfMeasurement}`,
          roleInFormula: 'NUMERADOR'
        })),
        measurementsHistory: history,
        customData: ci
      };
    });
  }, [customIndicators, selectedPeriod, selectedEvaluationPeriod]);

  // Lista completa del catálogo (activos + desactivados)
  const allCatalogIndicators = useMemo(() => {
    return [...automatedIndicators, ...customIndicatorsView];
  }, [automatedIndicators, customIndicatorsView]);

  // Lista de indicadores ACTIVOS según tamaño de la organización / configuración
  const allIndicators = useMemo(() => {
    return allCatalogIndicators.filter(ind => !disabledIndicatorIds.includes(ind.id));
  }, [allCatalogIndicators, disabledIndicatorIds]);

  const disabledIndicators = useMemo(() => {
    return allCatalogIndicators.filter(ind => disabledIndicatorIds.includes(ind.id));
  }, [allCatalogIndicators, disabledIndicatorIds]);

  // Lista filtrada según selector
  const filteredIndicators = useMemo(() => {
    if (tableFilter === 'DESACTIVADOS') return disabledIndicators;
    if (tableFilter === 'TODOS_CATALOGO') return allCatalogIndicators;
    return allIndicators.filter(ind => {
      if (tableFilter === 'TODOS') return true;
      if (tableFilter === 'NORMATIVOS') return ind.isAutomatic && ind.normativeReference.includes('0312') && !ind.isAdditionalProcess;
      if (tableFilter === 'GESTION') return ind.isAutomatic && (ind.normativeReference.includes('1072') || ind.isAdditionalProcess);
      if (tableFilter === 'PERSONALIZADOS') return !ind.isAutomatic;
      if (tableFilter === 'EN_META') return ind.calcState === 'CALCULADO' && ind.status === 'EN_META';
      if (tableFilter === 'EN_ALERTA') return ind.calcState === 'CALCULADO' && (ind.status === 'EN_ALERTA' || ind.status === 'CRITICO');
      if (tableFilter === 'SIN_DATOS') return ind.calcState !== 'CALCULADO';
      return true;
    });
  }, [allIndicators, disabledIndicators, allCatalogIndicators, tableFilter]);

  // Métricas de las 4 tarjetas superiores (NUNCA asumir 100% si no hay indicadores calculados)
  const summaryKpis = useMemo(() => {
    const total = allIndicators.length;
    const calculados = allIndicators.filter(i => i.calcState === 'CALCULADO').length;
    const enMeta = allIndicators.filter(i => i.calcState === 'CALCULADO' && i.isCompliant).length;
    const enAlerta = allIndicators.filter(
      i => i.calcState === 'CALCULADO' && (i.status === 'EN_ALERTA' || i.status === 'CRITICO')
    ).length;
    const sinCalcular = total - calculados;

    // El cumplimiento global se mide sobre el total de indicadores activos (no es 100% por el solo hecho de existir)
    const enMetaPct = calculados > 0 ? Math.round((enMeta / calculados) * 100) : 0;
    const enAlertaPct = calculados > 0 ? Math.round((enAlerta / calculados) * 100) : 0;
    const globalCompliance = total > 0 ? Math.round((enMeta / total) * 100) : 0;

    return {
      total,
      calculados,
      sinCalcular,
      enMeta,
      enMetaPct,
      enAlerta,
      enAlertaPct,
      globalCompliance
    };
  }, [allIndicators]);

  // Confirmar "Cero Eventos en el Período" para un indicador mensual sin registros
  const handleConfirmZeroEvents = (indicator: UnifiedIndicatorView) => {
    const key = `${indicator.id}__${indicator.lastPeriodKey}`;
    const nowStr = new Date().toISOString().split('T')[0];
    setZeroEventsValidations(prev => ({
      ...prev,
      [key]: {
        confirmedBy: indicator.responsibleRole || 'Responsable del SG-SST',
        confirmedAt: nowStr,
        notes: `Certificación de 0 eventos ocurridos en ${indicator.lastPeriodLabel}`
      }
    }));
    showNotification(
      `✓ Cero eventos certificados para "${indicator.name}" en ${indicator.lastPeriodLabel}. Estado actualizado a Calculado (0).`,
      'success'
    );
  };

  // Guardar análisis cualitativo del indicador para el período
  const handleSaveIndicatorAnalysis = (indicator: UnifiedIndicatorView) => {
    if (!analysisTextDraft.trim()) {
      showNotification('Escriba el análisis técnico e interpretación del indicador para este período.', 'warning');
      return;
    }
    const key = `${indicator.id}__${indicator.lastPeriodKey}`;
    const entry: IndicatorAnalysisEntry = {
      indicatorId: indicator.id,
      periodKey: indicator.lastPeriodKey,
      analysisText: analysisTextDraft.trim(),
      actionRequired: analysisActionDraft.trim() || undefined,
      responsibleName: analysisResponsibleDraft.trim() || indicator.responsibleRole,
      updatedAt: new Date().toISOString().split('T')[0]
    };
    setAnalysisEntries(prev => ({
      ...prev,
      [key]: entry
    }));
    showNotification(`✓ Análisis del indicador guardado para el período ${indicator.lastPeriodLabel}.`, 'success');
  };

  // Guardar configuración de meta y periodicidad adicional sin alterar la exigencia normativa
  const handleSaveConfigOverride = (indicator: UnifiedIndicatorView) => {
    setConfigOverrides(prev => ({
      ...prev,
      [indicator.id]: {
        ...(prev[indicator.id] || {}),
        indicatorId: indicator.id,
        targetGoal: Number(overrideGoalDraft),
        targetOperator: overrideOperatorDraft,
        additionalPeriodicity: overrideAddPeriodicityDraft,
        responsibleRole: overrideResponsibleDraft.trim() || indicator.responsibleRole
      }
    }));
    showNotification(
      `✓ Meta (${overrideOperatorDraft} ${overrideGoalDraft}) y periodicidad adicional actualizadas sin alterar la periodicidad normativa (${indicator.periodicity}).`,
      'success'
    );
  };

  // Exportar batería completa de indicadores en Excel (.xlsx) formulado con Resumen + pestaña por indicador
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const handleExportIndicatorsExcel = async () => {
    if (isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      await exportIndicatorsBatteryExcel({
        indicators: allIndicators.map(ind => {
          const saved = analysisEntries[`${ind.id}__${ind.lastPeriodKey}`];
          return {
            id: ind.id,
            code: ind.code,
            name: ind.name,
            normativeReference: ind.normativeReference,
            category: ind.category,
            periodicity: ind.periodicity,
            lastPeriodKey: ind.lastPeriodKey,
            lastPeriodLabel: ind.lastPeriodLabel,
            calculatedValue: ind.calculatedValue,
            calcStateLabel: ind.calcStateLabel,
            calcStateReason: ind.calcStateReason,
            unitLabel: ind.unitLabel,
            targetText: ind.targetText,
            targetGoal: ind.targetGoal,
            targetOperator: ind.targetOperator,
            status: ind.status,
            statusLabel: ind.statusLabel,
            formula: ind.formula,
            definition: ind.definition,
            interpretation: ind.interpretation,
            numeratorLabel: ind.numeratorLabel,
            numeratorValue: ind.numeratorValue,
            denominatorLabel: ind.denominatorLabel,
            denominatorValue: ind.denominatorValue,
            constantMultiplier: ind.constantMultiplier || 100,
            responsibleRole: ind.responsibleRole,
            measurementsHistory: ind.measurementsHistory,
            analysisText: saved?.analysisText,
            actionRequired: saved?.actionRequired,
            analysisResponsible: saved?.responsibleName
          };
        }),
        selectedYear: selectedPeriod,
        selectedEvaluationPeriod,
        organization,
        sstResponsible
      });
      showNotification('✓ Libro Excel (.xlsx) formulado con Resumen General y ficha por indicador descargado.', 'success');
    } catch (err) {
      console.error('Error exportando Excel de indicadores:', err);
      showNotification('No se pudo generar el archivo Excel (.xlsx).', 'warning');
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Guardar nueva medición periódica en modal de histórico
  const handleAddMeasurementToHistory = () => {
    if (!selectedHistoryModal) return;

    if (!selectedHistoryModal.isAutomatic && selectedHistoryModal.customData) {
      const newEntry = {
        period: newMeasurementForm.period,
        calculatedValue: Number(newMeasurementForm.calculatedValue),
        numeratorValue: Number(newMeasurementForm.numeratorValue),
        denominatorValue: Number(newMeasurementForm.denominatorValue),
        observations: newMeasurementForm.observations || 'Medición periódica manual.'
      };

      setCustomIndicators(prev =>
        prev.map(ind =>
          ind.id === selectedHistoryModal.id
            ? {
              ...ind,
              lastResult: newEntry.calculatedValue,
              lastPeriod: newEntry.period,
              measurements: [...ind.measurements, newEntry]
            }
            : ind
        )
      );

      showNotification('Medición periódica registrada exitosamente', 'success');
      setSelectedHistoryModal(null);
    } else {
      showNotification('Los indicadores automáticos se calculan desde los módulos fuente del sistema', 'info');
      setSelectedHistoryModal(null);
    }
  };

  // Helper de ícono por indicador
  const getIndicatorIcon = (code: string, category: string, isAutomatic: boolean) => {
    if (!isAutomatic) {
      return (
        <span className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4" />
        </span>
      );
    }
    switch (code) {
      case 'IND-0312-01': // Frecuencia
        return (
          <span className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5" />
          </span>
        );
      case 'IND-0312-02': // Severidad
        return (
          <span className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="w-4.5 h-4.5" />
          </span>
        );
      case 'IND-0312-03': // Mortales
        return (
          <span className="w-9 h-9 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <Flame className="w-4.5 h-4.5" />
          </span>
        );
      case 'IND-0312-04': // Prevalencia
      case 'IND-0312-05': // Incidencia
        return (
          <span className="w-9 h-9 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
            <HeartPulse className="w-4.5 h-4.5" />
          </span>
        );
      case 'IND-0312-06': // Ausentismo
        return (
          <span className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5" />
          </span>
        );
      case 'IND-GES-01': // Capacitaciones
        return (
          <span className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4.5 h-4.5" />
          </span>
        );
      case 'IND-GES-02': // Plan Anual
        return (
          <span className="w-9 h-9 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
            <ListTodo className="w-4.5 h-4.5" />
          </span>
        );
      default:
        return (
          <span className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Activity className="w-4.5 h-4.5" />
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* ==================================================================== */}
      {/* 1. TOP HEADER & BREADCRUMBS (Estilo minimalista referencia)           */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 pt-1">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="hover:text-slate-800 transition cursor-pointer" onClick={() => setActiveTab('inicio')}>
            Inicio
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="hover:text-slate-800 transition cursor-pointer" onClick={() => setActiveTab('sst')}>
            SG-SST
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-900">Indicadores</span>
        </div>

        {/* Selectores de Empresa, Periodo, Corte de Periodicidad y Usuario */}
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 shadow-2xs font-semibold text-xs">
            <Building className="w-3.5 h-3.5 text-slate-500" />
            <span className="max-w-[160px] truncate">{organization?.name || 'Empresa Principal'}</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 shadow-2xs font-semibold text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedPeriod}
              onChange={e => setSelectedPeriod(e.target.value)}
              className="bg-transparent border-none outline-none font-semibold text-xs cursor-pointer"
            >
              <option value="2026">Periodo 2026</option>
              <option value="2025">Periodo 2025</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 shadow-2xs font-semibold text-xs">
            <Clock className="w-3.5 h-3.5 text-teal-700" />
            <span className="text-teal-700/80 font-normal">Corte:</span>
            <select
              value={selectedEvaluationPeriod}
              onChange={e => setSelectedEvaluationPeriod(e.target.value as 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANUAL')}
              className="bg-transparent border-none outline-none font-bold text-xs cursor-pointer text-teal-950"
              title="Corte de medición trimestral/anual"
            >
              <option value="Q1">Trimestre 1 (Q1)</option>
              <option value="Q2">Trimestre 2 (Q2)</option>
              <option value="Q3">Trimestre 3 (Q3)</option>
              <option value="Q4">Trimestre 4 (Q4)</option>
              <option value="ANUAL">Consolidado Anual</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 shadow-2xs font-semibold text-xs">
            <Calendar className="w-3.5 h-3.5 text-blue-700" />
            <span className="text-blue-700/80 font-normal">Mes:</span>
            <select
              value={selectedMonthNumber}
              onChange={e => setSelectedMonthNumber(Number(e.target.value))}
              className="bg-transparent border-none outline-none font-bold text-xs cursor-pointer text-blue-950"
              title="Mes de corte para indicadores de periodicidad mensual"
            >
              <option value={1}>Enero</option>
              <option value={2}>Febrero</option>
              <option value={3}>Marzo</option>
              <option value={4}>Abril</option>
              <option value={5}>Mayo</option>
              <option value={6}>Junio</option>
              <option value={7}>Julio</option>
              <option value={8}>Agosto</option>
              <option value={9}>Septiembre</option>
              <option value={10}>Octubre</option>
              <option value={11}>Noviembre</option>
              <option value={12}>Diciembre</option>
            </select>
          </div>

          <div className="w-8 h-8 rounded-full bg-teal-800 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
            JP
          </div>
        </div>
      </div>

      {/* Titulo principal y botón + Crear Indicador */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-100 via-teal-50 to-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-2xs shrink-0">
            <BarChart3 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Indicadores del SG-SST</h1>
            <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
              Motor de cálculo automático conectado con ATEL, Trabajadores, Incapacidades, Capacitación, Plan Anual, Mantenimiento, Inspecciones y ACPM.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center flex-wrap">
          <button
            type="button"
            onClick={() => setIsSizeConfigModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-teal-50 text-slate-800 border border-slate-200/90 hover:border-teal-300 font-bold text-xs flex items-center gap-2 shadow-2xs transition cursor-pointer"
            title="Activar o desactivar indicadores según el tamaño de la organización (Res. 0312 de 2019)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
            <span>Activar / Desactivar ({allIndicators.length}/{allCatalogIndicators.length})</span>
          </button>

          <button
            type="button"
            onClick={openCreateCustomModal}
            className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>+ Crear indicador</span>
          </button>

          <button
            type="button"
            disabled={isExportingExcel}
            onClick={handleExportIndicatorsExcel}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer disabled:opacity-60"
            title="Descargar libro Excel (.xlsx) formulado con Resumen General y una pestaña por indicador"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden md:inline">{isExportingExcel ? 'Generando .xlsx...' : 'Exportar Excel (.xlsx)'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPrintSummaryView(true)}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
            title="Imprimir informe en formato PDF"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden md:inline">Informe PDF</span>
          </button>
        </div>
      </div>

      {/* Barra de Configuración según Tamaño de la Organización + Indicadores Adicionales */}
      <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <Building className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-900">
                  Tamaño de la Organización: {orgStandardsCount} Estándares
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                  {orgWorkersCount} trabajadores • {orgClassification.categoryTitle}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Activa o desactiva cualquier indicador del catálogo según el tamaño de tu empresa ({allIndicators.length} activos, {disabledIndicators.length} desactivados).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => applyRecommendedProfile(orgStandardsCount, `${orgStandardsCount} Estándares`)}
              className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5"
              title="Restablecer la selección recomendada para el tamaño actual de la organización"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Aplicar perfil recomendado ({orgStandardsCount} Est.)</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSizeConfigModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Configurar todos ({allCatalogIndicators.length})</span>
            </button>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-100 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-500">
            Indicadores Adicionales de Proceso:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {ADDITIONAL_PROCESS_INDICATORS_CATALOG.map(proc => {
              const isEnabled = !disabledIndicatorIds.includes(proc.id);
              return (
                <button
                  key={proc.id}
                  type="button"
                  onClick={() => toggleIndicatorActive(proc.id, proc.name)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer flex items-center gap-1.5 ${isEnabled
                    ? 'bg-teal-50 text-teal-800 border-teal-300 shadow-2xs'
                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 line-through'
                    }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isEnabled ? 'bg-teal-600' : 'bg-slate-300'}`} />
                  <span>{proc.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. TARJETAS COMPACTAS DE RESUMEN (Exactas a la referencia)          */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Indicadores activos */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 block leading-tight">Indicadores activos</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black text-slate-900 leading-none">{summaryKpis.total}</span>
              <span className="text-[11px] font-medium text-slate-400">
                de {allCatalogIndicators.length} ({disabledIndicators.length} desact.){customIndicators.length > 0 && ` (+${customIndicators.length} pers.)`}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: En meta */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 block leading-tight">En meta</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-slate-900 leading-none">{summaryKpis.enMeta}</span>
              <span className="text-xs font-bold text-emerald-600">{summaryKpis.enMetaPct}%</span>
            </div>
          </div>
        </div>

        {/* Card 3: En alerta */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-500 block leading-tight">En alerta</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-slate-900 leading-none">{summaryKpis.enAlerta}</span>
              <span className="text-xs font-bold text-amber-600">{summaryKpis.enAlertaPct}%</span>
            </div>
          </div>
        </div>

        {/* Card 4: Cumplimiento global */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Gauge className="w-6 h-6 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-500 block leading-tight">Cumplimiento global</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-black text-slate-900 leading-none">{summaryKpis.globalCompliance}%</span>
            </div>
            {/* Barra de progreso */}
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${summaryKpis.globalCompliance}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. TABLA SENCILLA DE INDICADORES (Exacta al mockup)                  */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        {/* Cabecera de la tabla con Selector de Filtros */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-500 text-base">★</span>
            <h2 className="text-sm font-black text-slate-900">Indicadores clave del SG-SST</h2>
            <div
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Indicadores automáticos normativos (Res. 0312 y Dec. 1072) e indicadores personalizados creados por la empresa."
            >
              <Info className="w-3.5 h-3.5" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={tableFilter}
              onChange={e => setTableFilter(e.target.value as any)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="TODOS">Indicadores activos ({allIndicators.length})</option>
              <option value="NORMATIVOS">Normativos (Res. 0312 Art. 30)</option>
              <option value="GESTION">Gestión (Decreto 1072)</option>
              <option value="PERSONALIZADOS">Personalizados ({customIndicators.length})</option>
              <option value="EN_META">En meta ({summaryKpis.enMeta})</option>
              <option value="EN_ALERTA">En alerta / crítico ({summaryKpis.enAlerta})</option>
              <option value="SIN_DATOS">Sin datos suficientes</option>
              <option value="DESACTIVADOS">Desactivados ({disabledIndicators.length})</option>
              <option value="TODOS_CATALOGO">Todos — activos y desactivados ({allCatalogIndicators.length})</option>
            </select>
          </div>
        </div>

        {/* Tabla */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400">
                <th className="py-3 px-5">Indicador</th>
                <th className="py-3 px-3">Categoría</th>
                <th className="py-3 px-3">Frecuencia</th>
                <th className="py-3 px-4">Último resultado</th>
                <th className="py-3 px-3">Meta</th>
                <th className="py-3 px-3">Tendencia</th>
                <th className="py-3 px-3">Estado</th>
                <th className="py-3 px-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIndicators.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No se encontraron indicadores con el filtro seleccionado.
                  </td>
                </tr>
              ) : (
                filteredIndicators.map(ind => {
                  const isDisabled = disabledIndicatorIds.includes(ind.id);
                  return (
                  <tr key={ind.id} className={`transition-colors ${isDisabled ? 'bg-slate-50/70 opacity-65 hover:opacity-100' : 'hover:bg-slate-50/60'}`}>
                    {/* 1. Indicador con icono circular y subtitulo */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        {getIndicatorIcon(ind.code, ind.category, ind.isAutomatic)}
                        <div>
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5 flex-wrap">
                            <span>{ind.name}</span>
                            {!ind.isAutomatic && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-700">
                                Personalizado
                              </span>
                            )}
                            {isDisabled && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-200 text-slate-700">
                                Desactivado
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <span>{ind.normativeReference}</span>
                            {!ind.isAutomatic && ind.responsibleRole && (
                              <span>• {ind.responsibleRole}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Categoría */}
                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide ${ind.category === 'RESULTADO'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                          : ind.category === 'PROCESO'
                            ? 'bg-purple-50 text-purple-700 border border-purple-200/60'
                            : 'bg-blue-50 text-blue-700 border border-blue-200/60'
                          }`}
                      >
                        {ind.category.charAt(0) + ind.category.slice(1).toLowerCase()}
                      </span>
                    </td>

                    {/* 3. Frecuencia */}
                    <td className="py-3.5 px-3 text-slate-600 font-medium">
                      <div>{ind.periodicity.charAt(0) + ind.periodicity.slice(1).toLowerCase()}</div>
                      {ind.additionalPeriodicity && ind.additionalPeriodicity !== 'NINGUNA' && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          + {ind.additionalPeriodicity}
                        </span>
                      )}
                    </td>

                    {/* 4. Último resultado (con periodo, unidad y los 4 estados exigidos) */}
                    <td className="py-3.5 px-4">
                      {ind.calcState === 'CALCULADO' && ind.calculatedValue !== null ? (
                        <div>
                          <div className="font-black text-slate-900 text-sm flex items-baseline gap-1">
                            <span>{ind.calculatedValue}</span>
                            <span className="text-xs font-bold text-slate-600">
                              {ind.unitLabel.includes('%') ? '%' : ind.unitLabel}
                            </span>
                            <span className="ml-1 px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Calculado
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 leading-tight mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-700">{ind.lastPeriodLabel}</span>
                            {ind.periodicity === 'TRIMESTRAL' && (
                              <span className="text-[9px] px-1 py-0.2 bg-teal-50 text-teal-700 rounded font-bold border border-teal-200/60">Trimestre</span>
                            )}
                            {ind.periodicity === 'MENSUAL' && (
                              <span className="text-[9px] px-1 py-0.2 bg-blue-50 text-blue-700 rounded font-bold border border-blue-200/60">Mes</span>
                            )}
                            {ind.periodicity === 'ANUAL' && (
                              <span className="text-[9px] px-1 py-0.2 bg-slate-100 text-slate-600 rounded font-bold border border-slate-200">Anual</span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${ind.calcState === 'INFORMACION_INCOMPLETA'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : ind.calcState === 'NO_APLICA'
                                ? 'bg-slate-100 text-slate-700 border-slate-300'
                                : 'bg-sky-50 text-sky-800 border-sky-200'
                              }`}
                          >
                            {ind.calcStateLabel}
                          </span>
                          <span className="block text-[10px] text-slate-500 leading-snug max-w-[230px]" title={ind.calcStateReason}>
                            {ind.calcStateReason}
                          </span>
                          {ind.isAutomatic &&
                            ind.calcState === 'SIN_REGISTROS' &&
                            (ind.denominatorValue ?? 0) > 0 &&
                            ['IND-0312-01', 'IND-0312-02', 'IND-0312-04', 'IND-0312-05', 'IND-0312-06'].includes(ind.code) && (
                              <button
                                type="button"
                                onClick={() => handleConfirmZeroEvents(ind)}
                                className="px-2 py-0.5 rounded bg-teal-700 hover:bg-teal-600 text-white text-[9px] font-bold transition cursor-pointer"
                                title="Certificar que el período cerró con 0 eventos ocurridos para calcular el indicador en 0"
                              >
                                ✓ Certificar 0 eventos en el período
                              </button>
                            )}
                        </div>
                      )}
                    </td>

                    {/* 5. Meta */}
                    <td className="py-3.5 px-3 font-semibold text-slate-700 text-xs">
                      {ind.targetText}
                    </td>

                    {/* 6. Tendencia con Sparkline */}
                    <td className="py-3.5 px-3">
                      <Sparkline data={ind.trendValues} status={ind.status} />
                    </td>

                    {/* 7. Estado con Pill */}
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${ind.status === 'EN_META'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                          : ind.status === 'EN_ALERTA'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/70'
                            : ind.status === 'CRITICO'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${ind.status === 'EN_META'
                            ? 'bg-emerald-500'
                            : ind.status === 'EN_ALERTA'
                              ? 'bg-amber-500'
                              : ind.status === 'CRITICO'
                                ? 'bg-rose-500'
                                : 'bg-slate-400'
                            }`}
                        />
                        <span>{ind.statusLabel}</span>
                      </span>
                    </td>

                    {/* 8. Acciones */}
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleIndicatorActive(ind.id, ind.name)}
                          className={`h-7 px-2 rounded-lg border flex items-center justify-center gap-1 text-[10px] font-bold transition cursor-pointer ${
                            isDisabled
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-slate-200 text-slate-500 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50'
                          }`}
                          title={isDisabled ? 'Activar este indicador' : 'Desactivar este indicador para el tamaño de la organización'}
                        >
                          <Power className="w-3.5 h-3.5" />
                          {isDisabled && <span>Activar</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSheetDetail(ind);
                            const savedAnalysis = analysisEntries[`${ind.id}__${ind.lastPeriodKey}`];
                            setAnalysisTextDraft(savedAnalysis?.analysisText || '');
                            setAnalysisActionDraft(savedAnalysis?.actionRequired || '');
                            setAnalysisResponsibleDraft(savedAnalysis?.responsibleName || ind.responsibleRole);
                            const ov = configOverrides[ind.id];
                            setOverrideGoalDraft(ov?.targetGoal !== undefined ? ov.targetGoal : ind.targetGoal);
                            setOverrideOperatorDraft(ov?.targetOperator || ind.targetOperator);
                            setOverrideAddPeriodicityDraft(ov?.additionalPeriodicity || 'NINGUNA');
                            setOverrideResponsibleDraft(ov?.responsibleRole || ind.responsibleRole);
                          }}
                          className="w-7 h-7 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300 flex items-center justify-center transition cursor-pointer"
                          title="Ver Ficha Técnica Oficial, Trazabilidad y Análisis"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHistoryModal(ind);
                            setNewMeasurementForm({
                              period: '2026-Q1',
                              calculatedValue: ind.calculatedValue || 0,
                              numeratorValue: ind.numeratorValue || 0,
                              denominatorValue: ind.denominatorValue || 0,
                              observations: ''
                            });
                          }}
                          className="w-7 h-7 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300 flex items-center justify-center transition cursor-pointer"
                          title="Ver Histórico y Mediciones"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                        </button>

                        {!ind.isAutomatic && ind.customData && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditCustomModal(ind.customData!)}
                              className="w-7 h-7 rounded-lg border border-slate-200 text-purple-600 hover:bg-purple-50 flex items-center justify-center transition cursor-pointer"
                              title="Editar indicador personalizado"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCustomId(ind.id)}
                              className="w-7 h-7 rounded-lg border border-slate-200 text-rose-500 hover:bg-rose-50 flex items-center justify-center transition cursor-pointer"
                              title="Eliminar indicador personalizado"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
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

      {/* ==================================================================== */}
      {/* 4. CONEXIÓN CON OTROS MÓDULOS (Row inferior exacto al mockup)        */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-teal-700 text-sm">🔗</span>
            <h3 className="text-xs font-black text-slate-900">Conexión con otros módulos</h3>
            <div
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Los datos se extraen de forma nativa sin duplicar registros."
            >
              <Info className="w-3.5 h-3.5" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('sst')}
            className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1 transition cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Ver trazabilidad</span>
          </button>
        </div>

        {/* 5 Tarjetas horizontales de conexión directa */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {/* 1. Accidentes e incidentes */}
          <div
            onClick={() => setActiveTab('reportes')}
            className="p-3 rounded-xl bg-slate-50/70 hover:bg-rose-50/50 border border-slate-200/80 hover:border-rose-200 transition-all cursor-pointer flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-slate-900 block truncate group-hover:text-rose-700 transition-colors">
                Accidentes e incidentes
              </span>
              <span className="text-[10px] text-slate-400 block truncate">Frecuencia y severidad</span>
            </div>
          </div>

          {/* 2. Ausentismo y salud */}
          <div
            onClick={() => setActiveTab('sst')}
            className="p-3 rounded-xl bg-slate-50/70 hover:bg-blue-50/50 border border-slate-200/80 hover:border-blue-200 transition-all cursor-pointer flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-slate-900 block truncate group-hover:text-blue-700 transition-colors">
                Ausentismo y salud
              </span>
              <span className="text-[10px] text-slate-400 block truncate">Ausentismo médico</span>
            </div>
          </div>

          {/* 3. Capacitaciones */}
          <div
            onClick={() => setActiveTab('capacitacion')}
            className="p-3 rounded-xl bg-slate-50/70 hover:bg-purple-50/50 border border-slate-200/80 hover:border-purple-200 transition-all cursor-pointer flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-slate-900 block truncate group-hover:text-purple-700 transition-colors">
                Capacitaciones
              </span>
              <span className="text-[10px] text-slate-400 block truncate">Cobertura y cumplimiento</span>
            </div>
          </div>

          {/* 4. Plan de trabajo */}
          <div
            onClick={() => setActiveTab('sst')}
            className="p-3 rounded-xl bg-slate-50/70 hover:bg-teal-50/50 border border-slate-200/80 hover:border-teal-200 transition-all cursor-pointer flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <ListTodo className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-slate-900 block truncate group-hover:text-teal-800 transition-colors">
                Plan de trabajo
              </span>
              <span className="text-[10px] text-slate-400 block truncate">Ejecución de actividades</span>
            </div>
          </div>

          {/* 5. Objetivos */}
          <div
            onClick={() => setActiveTab('sst')}
            className="p-3 rounded-xl bg-slate-50/70 hover:bg-emerald-50/50 border border-slate-200/80 hover:border-emerald-200 transition-all cursor-pointer flex items-center gap-2.5 group col-span-2 sm:col-span-1"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Target className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-slate-900 block truncate group-hover:text-emerald-700 transition-colors">
                Objetivos
              </span>
              <span className="text-[10px] text-slate-400 block truncate">Cumplimiento de metas</span>
            </div>
          </div>
        </div>

        {/* Mensaje de automatización */}
        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70 flex items-center gap-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="text-[11px] leading-relaxed">
            <strong>Cálculo Automático Certificado:</strong> Los indicadores se calculan automáticamente con la información
            registrada en los módulos. Solo se requiere registro manual cuando el dato no esté disponible o para indicadores personalizados.
          </span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 5. MODAL: FICHA TÉCNICA OFICIAL                                      */}
      {/* ==================================================================== */}
      {selectedSheetDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 border border-slate-200 shadow-2xl text-xs max-h-[90vh] overflow-y-auto">
            {/* Header modal */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                {getIndicatorIcon(selectedSheetDetail.code, selectedSheetDetail.category, selectedSheetDetail.isAutomatic)}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{selectedSheetDetail.code}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                      {selectedSheetDetail.category}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {selectedSheetDetail.normativeReference}
                    </span>
                  </div>
                  <h3 className="font-black text-base text-slate-900 mt-0.5">{selectedSheetDetail.name}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSheetDetail(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido Ficha */}
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Definición Operativa</span>
                <p className="text-slate-700 leading-relaxed">{selectedSheetDetail.definition}</p>
              </div>

              <div className="col-span-2 p-3 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-emerald-700 block">Fórmula Matemática</span>
                <p className="font-mono font-bold text-slate-800 text-xs">{selectedSheetDetail.formula}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Meta Establecida</span>
                <span className="font-black text-slate-900 text-sm">{selectedSheetDetail.targetText}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Periodicidad</span>
                <span className="font-bold text-slate-800 text-xs">{selectedSheetDetail.periodicity}</span>
              </div>

              <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-teal-800 block">Periodo Evaluado</span>
                <span className="font-black text-teal-950 text-xs">{selectedSheetDetail.lastPeriodLabel}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Responsable del Cálculo</span>
                <span className="font-bold text-slate-800 text-xs">{selectedSheetDetail.responsibleRole}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Módulos Fuente</span>
                <span className="font-medium text-slate-700 text-xs">
                  {selectedSheetDetail.sourceModules.join(', ')}
                </span>
              </div>

              <div className="col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Interpretación del Resultado</span>
                <p className="text-slate-700 leading-relaxed">{selectedSheetDetail.interpretation}</p>
              </div>

              {/* Variables del cálculo actual */}
              {selectedSheetDetail.numeratorLabel && (
                <div className="col-span-2 p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-teal-900 block">
                      Variables de Medición según Periodicidad ({selectedSheetDetail.periodicity})
                    </span>
                    <span className="text-[10px] font-bold text-teal-800 bg-white/90 px-2 py-0.5 rounded-full border border-teal-200">
                      Corte: {selectedSheetDetail.lastPeriodLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-lg bg-white border border-teal-100 shadow-2xs">
                      <span className="text-slate-500 block text-[11px] leading-tight mb-1">{selectedSheetDetail.numeratorLabel}:</span>
                      <strong className="text-slate-900 font-black text-sm">{selectedSheetDetail.numeratorValue ?? 'N/A'}</strong>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-teal-100 shadow-2xs">
                      <span className="text-slate-500 block text-[11px] leading-tight mb-1">{selectedSheetDetail.denominatorLabel}:</span>
                      <strong className="text-slate-900 font-black text-sm">{selectedSheetDetail.denominatorValue ?? 'N/A'}</strong>
                    </div>
                  </div>

                  {selectedSheetDetail.absenteeismBreakdown && (
                    <div className="pt-2 border-t border-teal-200/70 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAbsenteeismCalcDetail(prev => !prev)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-teal-300 text-teal-800 hover:bg-teal-50 text-[11px] font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{showAbsenteeismCalcDetail ? 'Ocultar detalle del cálculo' : 'Ver detalle del cálculo'}</span>
                        </button>
                        {selectedSheetDetail.absenteeismBreakdown.missingScheduleWorkers.length > 0 && !selectedSheetDetail.absenteeismBreakdown.manualOverrideUsed && (
                          <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
                            Información incompleta: {selectedSheetDetail.absenteeismBreakdown.missingScheduleWorkers.length} trabajador(es) sin jornada
                          </span>
                        )}
                      </div>

                      {showAbsenteeismCalcDetail && (
                        <div className="p-3 rounded-xl bg-white border border-teal-200 space-y-3 text-xs">
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                              <span className="text-slate-500 block">Período evaluado</span>
                              <strong className="text-slate-900">{selectedSheetDetail.absenteeismBreakdown.periodLabel}</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                              <span className="text-slate-500 block">Trabajadores incluidos</span>
                              <strong className="text-slate-900">{selectedSheetDetail.absenteeismBreakdown.workersIncludedCount}</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                              <span className="text-slate-500 block">Ausencia médica</span>
                              <strong className="text-slate-900">{selectedSheetDetail.absenteeismBreakdown.medicalAbsenceDays} días</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                              <span className="text-slate-500 block">Total denominador</span>
                              <strong className="text-slate-900">{selectedSheetDetail.absenteeismBreakdown.totalScheduledDays} días</strong>
                            </div>
                            <div className="p-2 rounded-lg bg-teal-50 border border-teal-200">
                              <span className="text-teal-700 block">Resultado (%)</span>
                              <strong className="text-teal-900">
                                {selectedSheetDetail.absenteeismBreakdown.percentageResult !== null
                                  ? `${selectedSheetDetail.absenteeismBreakdown.percentageResult}%`
                                  : 'Información incompleta'}
                              </strong>
                            </div>
                          </div>

                          {selectedSheetDetail.absenteeismBreakdown.missingScheduleWorkers.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                              <strong className="block mb-1">Trabajadores pendientes de asignar jornada en Base Maestra:</strong>
                              <span>
                                {selectedSheetDetail.absenteeismBreakdown.missingScheduleWorkers
                                  .map(w => `${w.workerName} (${w.docNumber})`)
                                  .join(' • ')}
                              </span>
                            </div>
                          )}

                          {selectedSheetDetail.absenteeismBreakdown.manualOverrideUsed ? (
                            <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900">
                              <strong>Cálculo manual para jornadas variables/rotativas:</strong>{' '}
                              {selectedSheetDetail.absenteeismBreakdown.manualOverrideUsed.days} días programados •{' '}
                              Justificación: {selectedSheetDetail.absenteeismBreakdown.manualOverrideUsed.justification} •{' '}
                              Responsable: {selectedSheetDetail.absenteeismBreakdown.manualOverrideUsed.responsible}
                            </div>
                          ) : (
                            <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-lg">
                              <table className="w-full text-left text-[11px]">
                                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                                  <tr>
                                    <th className="p-2">Trabajador</th>
                                    <th className="p-2">Jornada Asignada</th>
                                    <th className="p-2 text-right">Días Programados</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {selectedSheetDetail.absenteeismBreakdown.workerDetails.map(wd => (
                                    <tr key={wd.workerId}>
                                      <td className="p-2 font-semibold text-slate-800">{wd.workerName}</td>
                                      <td className="p-2 text-slate-600">{wd.scheduleLabel}</td>
                                      <td className={`p-2 text-right font-mono font-bold ${wd.missingSchedule ? 'text-amber-700' : 'text-slate-900'}`}>
                                        {wd.missingSchedule ? 'Pendiente' : `${wd.scheduledDays} días`}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {/* Ajuste manual para jornadas variables o rotativas */}
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <span className="text-[10px] font-black uppercase text-slate-700 block">
                              Jornadas variables o rotativas: Ingresar días programados del período ({selectedSheetDetail.lastPeriodLabel})
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="number"
                                min={1}
                                placeholder="Total días programados"
                                value={manualDaysDraft || ''}
                                onChange={e => setManualDaysDraft(Number(e.target.value))}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Justificación (ej. turnos rotativos) *"
                                value={manualJustificationDraft}
                                onChange={e => setManualJustificationDraft(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Responsable *"
                                value={manualResponsibleDraft}
                                onChange={e => setManualResponsibleDraft(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              {selectedSheetDetail.absenteeismBreakdown.manualOverrideUsed && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfigOverrides(prev => {
                                      const cur = prev[selectedSheetDetail.id];
                                      if (!cur?.manualScheduledDaysByPeriod) return prev;
                                      const copy = { ...cur.manualScheduledDaysByPeriod };
                                      delete copy[selectedSheetDetail.lastPeriodKey];
                                      return {
                                        ...prev,
                                        [selectedSheetDetail.id]: { ...cur, manualScheduledDaysByPeriod: copy }
                                      };
                                    });
                                    showNotification('Ajuste manual eliminado; se retoma cálculo desde Base Maestra.', 'info');
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-bold text-slate-600 hover:bg-white cursor-pointer"
                                >
                                  Restaurar cálculo Base Maestra
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (!(manualDaysDraft > 0) || !manualJustificationDraft.trim() || !manualResponsibleDraft.trim()) {
                                    showNotification('Ingresa días programados, justificación y responsable.', 'warning');
                                    return;
                                  }
                                  const periodK = selectedSheetDetail.lastPeriodKey;
                                  setConfigOverrides(prev => {
                                    const cur = prev[selectedSheetDetail.id] || {
                                      indicatorId: selectedSheetDetail.id,
                                      targetGoal: selectedSheetDetail.targetGoal,
                                      targetOperator: selectedSheetDetail.targetOperator
                                    };
                                    return {
                                      ...prev,
                                      [selectedSheetDetail.id]: {
                                        ...cur,
                                        manualScheduledDaysByPeriod: {
                                          ...(cur.manualScheduledDaysByPeriod || {}),
                                          [periodK]: {
                                            days: manualDaysDraft,
                                            justification: manualJustificationDraft.trim(),
                                            responsible: manualResponsibleDraft.trim(),
                                            updatedAt: new Date().toISOString().substring(0, 10)
                                          }
                                        }
                                      }
                                    };
                                  });
                                  showNotification(`Días programados (${manualDaysDraft}) guardados para ${selectedSheetDetail.lastPeriodLabel}.`, 'success');
                                }}
                                className="px-3 py-1 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Guardar Días Programados
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Resultado Obtenido y Estado de Cumplimiento */}
              <div className="col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between flex-wrap gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Resultado Obtenido • Estado: {selectedSheetDetail.calcStateLabel}
                  </span>
                  {selectedSheetDetail.calculatedValue !== null ? (
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-xl font-black text-slate-900">
                        {selectedSheetDetail.calculatedValue} {selectedSheetDetail.unitLabel}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        (Meta esperada: {selectedSheetDetail.targetText})
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs font-bold text-amber-800 mt-0.5">
                      {selectedSheetDetail.calcStateReason}
                    </div>
                  )}
                </div>
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${selectedSheetDetail.status === 'EN_META'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : selectedSheetDetail.status === 'EN_ALERTA'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : selectedSheetDetail.status === 'CRITICO'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${selectedSheetDetail.status === 'EN_META'
                        ? 'bg-emerald-600'
                        : selectedSheetDetail.status === 'EN_ALERTA'
                          ? 'bg-amber-600'
                          : selectedSheetDetail.status === 'CRITICO'
                            ? 'bg-rose-600'
                            : 'bg-slate-400'
                        }`}
                    />
                    <span>{selectedSheetDetail.statusLabel}</span>
                  </span>
                </div>
              </div>

              {/* TRAZABILIDAD DE LOS DATOS QUE COMPONEN EL RESULTADO */}
              <div className="col-span-2 p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-slate-800">
                    🔍 Trazabilidad de los Datos que Componen el Resultado ({selectedSheetDetail.traceabilityItems.length} registros auditables)
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    Fuente: {selectedSheetDetail.sourceModules.join(' / ')}
                  </span>
                </div>

                {selectedSheetDetail.traceabilityItems.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-500">
                    No existen registros operativos en los módulos fuente para este período ({selectedSheetDetail.lastPeriodLabel}).
                  </div>
                ) : (
                  <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 text-[10px]">
                        <tr>
                          <th className="p-2">Código</th>
                          <th className="p-2">Módulo Fuente</th>
                          <th className="p-2">Rol en Fórmula</th>
                          <th className="p-2">Detalle Auditable</th>
                          <th className="p-2">Aporte</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedSheetDetail.traceabilityItems.map(tr => (
                          <tr key={tr.id} className="hover:bg-slate-50">
                            <td className="p-2 font-mono font-bold text-slate-700">{tr.code}</td>
                            <td className="p-2 font-semibold text-teal-800">{tr.moduleName}</td>
                            <td className="p-2">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${tr.roleInFormula === 'NUMERADOR'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : tr.roleInFormula === 'DENOMINADOR'
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : 'bg-purple-50 text-purple-700 border border-purple-200'
                                  }`}
                              >
                                {tr.roleInFormula}
                              </span>
                            </td>
                            <td className="p-2 text-slate-700">{tr.description}</td>
                            <td className="p-2 font-bold text-slate-900">{tr.valueContributed}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* CONFIGURAR METAS Y PERIODICIDADES ADICIONALES SIN ALTERAR LA EXIGENCIA NORMATIVA */}
              {selectedSheetDetail.isAutomatic && (
                <div className="col-span-2 p-3.5 rounded-xl bg-indigo-50/40 border border-indigo-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-indigo-900">
                      ⚙️ Configurar Meta y Periodicidad Adicional (Exigencia Normativa Intacta: {selectedSheetDetail.periodicity})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-1">Operador Meta</label>
                      <select
                        value={overrideOperatorDraft}
                        onChange={e => setOverrideOperatorDraft(e.target.value as '<=' | '>=' | '=')}
                        className="w-full p-2 rounded-lg bg-white border border-indigo-200 text-xs font-bold font-mono"
                      >
                        <option value="<=">&le; Menor o igual</option>
                        <option value=">=">&ge; Mayor o igual</option>
                        <option value="=">= Igual a</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-1">Meta Organizacional</label>
                      <input
                        type="number"
                        step="0.1"
                        value={overrideGoalDraft}
                        onChange={e => setOverrideGoalDraft(Number(e.target.value))}
                        className="w-full p-2 rounded-lg bg-white border border-indigo-200 text-xs font-black font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-1">Periodicidad Adicional</label>
                      <select
                        value={overrideAddPeriodicityDraft}
                        onChange={e => setOverrideAddPeriodicityDraft(e.target.value as any)}
                        className="w-full p-2 rounded-lg bg-white border border-indigo-200 text-xs font-semibold"
                      >
                        <option value="NINGUNA">Ninguna (Solo normativa)</option>
                        <option value="MENSUAL">+ Seguimiento Mensual</option>
                        <option value="TRIMESTRAL">+ Seguimiento Trimestral</option>
                        <option value="SEMESTRAL">+ Seguimiento Semestral</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-1">Responsable Asignado</label>
                      <input
                        type="text"
                        value={overrideResponsibleDraft}
                        onChange={e => setOverrideResponsibleDraft(e.target.value)}
                        className="w-full p-2 rounded-lg bg-white border border-indigo-200 text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSaveConfigOverride(selectedSheetDetail)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-[11px] transition cursor-pointer"
                    >
                      Guardar Configuración de Meta y Periodicidad Adicional
                    </button>
                  </div>
                </div>
              )}

              {/* REGISTRO DEL ANÁLISIS CUALITATIVO DEL INDICADOR */}
              <div className="col-span-2 p-3.5 rounded-xl bg-teal-50/40 border border-teal-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-teal-900">
                    📝 Análisis Técnico del Indicador • Período {selectedSheetDetail.lastPeriodLabel}
                  </span>
                  {analysisEntries[`${selectedSheetDetail.id}__${selectedSheetDetail.lastPeriodKey}`] && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      ✓ Análisis registrado ({analysisEntries[`${selectedSheetDetail.id}__${selectedSheetDetail.lastPeriodKey}`].updatedAt})
                    </span>
                  )}
                </div>
                <textarea
                  rows={2}
                  placeholder="Registre el análisis de tendencia, causas del comportamiento en el período y decisiones tomadas..."
                  value={analysisTextDraft}
                  onChange={e => setAnalysisTextDraft(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-white border border-teal-200 text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Plan de acción o seguimiento requerido (opcional)..."
                    value={analysisActionDraft}
                    onChange={e => setAnalysisActionDraft(e.target.value)}
                    className="w-full p-2 rounded-lg bg-white border border-teal-200 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Profesional que analiza..."
                      value={analysisResponsibleDraft}
                      onChange={e => setAnalysisResponsibleDraft(e.target.value)}
                      className="flex-1 p-2 rounded-lg bg-white border border-teal-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveIndicatorAnalysis(selectedSheetDetail)}
                      className="px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shrink-0 transition cursor-pointer"
                    >
                      Guardar Análisis
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedSheetDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 6. MODAL: HISTÓRICO Y REGISTRO DE MEDICIONES                          */}
      {/* ==================================================================== */}
      {selectedHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 border border-slate-200 shadow-2xl text-xs max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-slate-400 block font-mono">
                  {selectedHistoryModal.code} • {selectedHistoryModal.periodicity}
                </span>
                <h3 className="font-black text-base text-slate-900 mt-0.5">{selectedHistoryModal.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHistoryModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Histórico en tabla */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-700 block">Mediciones Históricas del Periodo</span>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Periodo</th>
                      <th className="p-2.5">Resultado</th>
                      <th className="p-2.5">Estado</th>
                      <th className="p-2.5">Observaciones / Trazabilidad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedHistoryModal.measurementsHistory.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-400">
                          Sin mediciones registradas.
                        </td>
                      </tr>
                    ) : (
                      selectedHistoryModal.measurementsHistory.map((m, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-2.5 font-bold text-slate-800 font-mono">{m.periodLabel || m.period}</td>
                          <td className="p-2.5 font-black text-slate-900">
                            {m.value !== null ? `${m.value} ${selectedHistoryModal.unitLabel.includes('%') ? '%' : ''}` : m.calcStateLabel}
                          </td>
                          <td className="p-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${m.status === 'EN_META'
                                ? 'bg-emerald-100 text-emerald-800'
                                : m.status === 'EN_ALERTA'
                                  ? 'bg-amber-100 text-amber-800'
                                  : m.status === 'CRITICO'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                              {m.status === 'EN_META'
                                ? 'En meta'
                                : m.status === 'EN_ALERTA'
                                  ? 'En alerta'
                                  : m.status === 'CRITICO'
                                    ? 'Crítico'
                                    : m.calcStateLabel}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-600 text-[11px]">{m.observations || 'Sin notas.'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Formulario para registrar medición si es personalizado */}
            {!selectedHistoryModal.isAutomatic && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-800 block">Registrar Nueva Medición por Periodo</span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">Periodo (ej. 2026-Q2)</label>
                    <input
                      type="text"
                      value={newMeasurementForm.period}
                      onChange={e => setNewMeasurementForm({ ...newMeasurementForm, period: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">
                      Valor Obtenido ({selectedHistoryModal.unitLabel})
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newMeasurementForm.calculatedValue}
                      onChange={e => setNewMeasurementForm({ ...newMeasurementForm, calculatedValue: Number(e.target.value) })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">Observaciones del Resultado</label>
                    <input
                      type="text"
                      placeholder="Análisis cualitativo del desempeño..."
                      value={newMeasurementForm.observations}
                      onChange={e => setNewMeasurementForm({ ...newMeasurementForm, observations: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAddMeasurementToHistory}
                    className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Guardar Medición</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedHistoryModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 7. MODAL: CREAR / EDITAR INDICADOR PERSONALIZADO                    */}
      {/* ==================================================================== */}
      {isCreateCustomModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl text-xs max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-purple-100 text-purple-700">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {editingCustomIndicator ? 'Editar Indicador Personalizado' : 'Crear Indicador Personalizado'}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Se registrará de forma independiente a los automáticos normativos.
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateCustomModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Código Identificador *</label>
                  <input
                    type="text"
                    value={customForm.code}
                    onChange={e => setCustomForm({ ...customForm, code: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Categoría *</label>
                  <select
                    value={customForm.category}
                    onChange={e => setCustomForm({ ...customForm, category: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="PROCESO">Proceso</option>
                    <option value="RESULTADO">Resultado</option>
                    <option value="ESTRUCTURA">Estructura</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Indicador *</label>
                <input
                  type="text"
                  placeholder="ej: Cobertura de Inspecciones de Seguridad en Bodega"
                  value={customForm.name}
                  onChange={e => setCustomForm({ ...customForm, name: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Objetivo del SG-SST Asociado</label>
                <select
                  value={customForm.associatedObjectiveCode}
                  onChange={e => setCustomForm({ ...customForm, associatedObjectiveCode: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                >
                  {policyObjectivesState?.objectives?.map(o => (
                    <option key={o.id} value={o.code}>
                      {o.code}: {o.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Definición Operativa</label>
                <textarea
                  rows={2}
                  placeholder="Describe qué mide este indicador y su relevancia para la empresa..."
                  value={customForm.definition}
                  onChange={e => setCustomForm({ ...customForm, definition: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fórmula o Método de Cálculo *</label>
                <input
                  type="text"
                  placeholder="ej: (Inspecciones ejecutadas / Inspecciones programadas) * 100"
                  value={customForm.mathematicalFormula}
                  onChange={e => setCustomForm({ ...customForm, mathematicalFormula: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Unidad Medida</label>
                  <select
                    value={customForm.unitOfMeasurement}
                    onChange={e => setCustomForm({ ...customForm, unitOfMeasurement: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="%">% (Porcentaje)</option>
                    <option value="Tasa x 100 trab.">Tasa x 100 trab.</option>
                    <option value="Días">Días</option>
                    <option value="Número absoluto">Número absoluto</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Operador Meta</label>
                  <select
                    value={customForm.targetOperator}
                    onChange={e => setCustomForm({ ...customForm, targetOperator: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold font-mono"
                  >
                    <option value="<=">&le; Menor o igual</option>
                    <option value=">=">&ge; Mayor o igual</option>
                    <option value="=">= Exacto</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Valor Meta *</label>
                  <input
                    type="number"
                    step="0.1"
                    value={customForm.targetGoal}
                    onChange={e => setCustomForm({ ...customForm, targetGoal: Number(e.target.value) })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-black font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Periodicidad *</label>
                  <select
                    value={customForm.periodicity}
                    onChange={e => setCustomForm({ ...customForm, periodicity: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                  >
                    <option value="MENSUAL">Mensual</option>
                    <option value="TRIMESTRAL">Trimestral</option>
                    <option value="SEMESTRAL">Semestral</option>
                    <option value="ANUAL">Anual</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable</label>
                  <input
                    type="text"
                    value={customForm.responsibleRole}
                    onChange={e => setCustomForm({ ...customForm, responsibleRole: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Resultado del Periodo Actual (Opcional)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="ej: 92 (dejar vacío si aún no hay medición)"
                  value={customForm.initialResult}
                  onChange={e => setCustomForm({ ...customForm, initialResult: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCreateCustomModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCustomIndicator}
                className="px-4 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingCustomIndicator ? 'Guardar Cambios' : 'Crear Indicador'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 8. MODAL CONFIRMACIÓN ELIMINAR INDICADOR PERSONALIZADO               */}
      {/* ==================================================================== */}
      {deletingCustomId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 border border-slate-200 shadow-2xl text-xs">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">¿Eliminar indicador personalizado?</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Esta acción no se puede deshacer.</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingCustomId(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCustomIndicator(deletingCustomId)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer"
              >
                Confirmar Eliminación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 9. VISTA LIMPIA PARA IMPRESIÓN COMPLETA EN PDF                       */}
      {/* ==================================================================== */}
      {isPrintSummaryView && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto p-8 print:p-0">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <span className="text-xs font-bold text-slate-500">
                Vista de Impresión Oficial - Batería de Indicadores del SG-SST
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Guardar como PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintSummaryView(false)}
                  className="px-3 py-2 rounded-lg bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cerrar Vista
                </button>
              </div>
            </div>

            {/* Membrete Oficial */}
            <div className="border border-slate-800 rounded-lg overflow-hidden text-xs">
              <div className="grid grid-cols-4 divide-x divide-slate-800 text-center">
                <div className="p-3 flex flex-col items-center justify-center font-bold text-sm bg-white">
                  <CompanyDocumentLogo showCompanyName={true} align="center" size="sm" />
                </div>
                <div className="col-span-2 p-4 flex flex-col items-center justify-center font-black text-sm uppercase">
                  <span>SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO</span>
                  <span className="text-xs font-bold text-slate-700 mt-0.5">
                    Batería de Indicadores (Res. 0312 / Dec. 1072 & Personalizados)
                  </span>
                </div>
                <div className="p-2 text-[10px] divide-y divide-slate-800 text-left font-mono">
                  <div className="pb-1"><strong>Código:</strong> FT-SGSST-IND-001</div>
                  <div className="py-1"><strong>Versión:</strong> 04</div>
                  <div className="py-1"><strong>Emisión:</strong> {new Date().toISOString().substring(0, 10)}</div>
                  <div className="pt-1"><strong>Estado:</strong> VIGENTE ✓</div>
                </div>
              </div>
            </div>

            {/* Tabla de Impresión */}
            <table className="w-full text-left text-xs border border-slate-800 divide-y divide-slate-800">
              <thead className="bg-slate-100 font-bold text-[10px]">
                <tr className="divide-x divide-slate-800">
                  <th className="p-2">CÓDIGO</th>
                  <th className="p-2">INDICADOR</th>
                  <th className="p-2">NORMA / TIPO</th>
                  <th className="p-2">FÓRMULA</th>
                  <th className="p-2 text-center">FRECUENCIA</th>
                  <th className="p-2 text-center">META</th>
                  <th className="p-2 text-center">RESULTADO</th>
                  <th className="p-2 text-center">ESTADO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-[11px]">
                {allIndicators.map(i => (
                  <tr key={i.id} className="divide-x divide-slate-800">
                    <td className="p-2 font-mono font-bold">{i.code}</td>
                    <td className="p-2 font-semibold">{i.name}</td>
                    <td className="p-2 text-[10px]">{i.normativeReference}</td>
                    <td className="p-2 font-mono text-[10px]">{i.formula}</td>
                    <td className="p-2 text-center">{i.periodicity}</td>
                    <td className="p-2 text-center font-bold">{i.targetText}</td>
                    <td className="p-2 text-center font-black">
                      {i.calculatedValue !== null ? `${i.calculatedValue} ${i.unitLabel.includes('%') ? '%' : ''}` : 'Sin datos'}
                    </td>
                    <td className="p-2 text-center font-bold">{i.statusLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="p-3 border border-slate-800 rounded text-[10px] text-slate-700 flex justify-between">
              <span>Custodia Documental: {organization.name} (NIT: {organization.nit})</span>
              <span>Generado automáticamente el {new Date().toLocaleString('es-CO')}</span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONFIGURACIÓN DE INDICADORES POR TAMAÑO DE LA ORGANIZACIÓN */}
      {isSizeConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black">Activar o Desactivar Indicadores según Tamaño</h3>
                  <p className="text-[11px] text-slate-300">
                    Organización actual: <strong className="text-white">{orgStandardsCount} Estándares</strong> • {orgWorkersCount} trabajadores • {orgClassification.categoryTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSizeConfigModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
                aria-label="Cerrar configuración"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Perfiles rápidos por tamaño */}
            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-bold text-slate-600">Perfiles sugeridos (Res. 0312 de 2019):</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => applyRecommendedProfile(7, 'Microempresa / UPA (3–7 Est.)')}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    orgStandardsCount <= 7
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ≤10 trab. (3–7 Est.)
                </button>
                <button
                  type="button"
                  onClick={() => applyRecommendedProfile(21, 'Pequeña / Mediana (21 Est.)')}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    orgStandardsCount === 21
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  11–50 trab. (21 Est.)
                </button>
                <button
                  type="button"
                  onClick={() => applyRecommendedProfile(60, 'Completa (60 Est.)')}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    orgStandardsCount >= 60
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  &gt;50 trab. / Riesgo IV-V (60 Est.)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisabledIndicatorIds([]);
                    showNotification('Todos los indicadores fueron activados.', 'success');
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                >
                  Activar todos
                </button>
              </div>
            </div>

            {/* Lista de indicadores */}
            <div className="p-6 overflow-y-auto space-y-2.5 flex-1">
              {allCatalogIndicators.map(ind => {
                const isActive = !disabledIndicatorIds.includes(ind.id);
                const recommendedDisabledForCurrent = getRecommendedDisabledIdsForSize(orgStandardsCount);
                const isRecommendedForSize = !recommendedDisabledForCurrent.includes(ind.id);
                return (
                  <div
                    key={ind.id}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-4 transition ${
                      isActive
                        ? 'bg-white border-slate-200 shadow-2xs'
                        : 'bg-slate-50 border-slate-200/70 opacity-75'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {ind.code}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{ind.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isRecommendedForSize
                              ? 'bg-teal-50 text-teal-700 border border-teal-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {isRecommendedForSize
                            ? `Recomendado (${orgStandardsCount} Est.)`
                            : `Opcional (${orgStandardsCount} Est.)`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {ind.normativeReference} • Periodicidad: {ind.periodicity} • Meta: {ind.targetText}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleIndicatorActive(ind.id, ind.name)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                          : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-300'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Activo' : 'Desactivado'}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold text-slate-600">
                {allIndicators.length} de {allCatalogIndicators.length} indicadores activos (solo los activos cuentan en el cumplimiento global).
              </span>
              <button
                type="button"
                onClick={() => setIsSizeConfigModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
