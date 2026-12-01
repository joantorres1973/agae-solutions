// src/lib/management-review-pptx.ts
import PptxGenJS from 'pptxgenjs';
import {
  ManagementReviewAggregatedData,
  ManagementReviewSession,
  PptxSectionKey
} from '@/types/management-review';
import { getSessionTypeLabel } from '@/lib/management-review-storage';

const NAVY = '0F172A';
const TEAL = '0F766E';
const EMERALD = '059669';
const AMBER = 'D97706';
const ROSE = 'E11D48';
const SLATE = '475569';
const LIGHT_BG = 'F8FAFC';
const CARD_BG = 'FFFFFF';
const BORDER_HEX = 'CBD5E1';

function addSlideHeader(
  slide: PptxGenJS.Slide,
  sectionNum: string,
  title: string,
  subtitle: string,
  data: ManagementReviewAggregatedData,
  sessionTypeLabel: string
) {
  slide.background = { color: LIGHT_BG };
  // Top corporate bar
  slide.addShape('rect', { x: 0, y: 0, w: 13.33, h: 0.9, fill: { color: NAVY } });
  slide.addShape('rect', { x: 0, y: 0.9, w: 13.33, h: 0.06, fill: { color: TEAL } });

  slide.addText(`${sectionNum}  |  ${title}`, {
    x: 0.45,
    y: 0.12,
    w: 9.2,
    h: 0.4,
    fontSize: 18,
    bold: true,
    color: 'FFFFFF',
    fontFace: 'Calibri'
  });
  slide.addText(subtitle, {
    x: 0.45,
    y: 0.52,
    w: 9.2,
    h: 0.3,
    fontSize: 10.5,
    color: 'CBD5E1',
    fontFace: 'Calibri'
  });

  // Right badge
  slide.addText(`${data.companyName}\n${data.periodLabel}`, {
    x: 9.8,
    y: 0.14,
    w: 3.1,
    h: 0.65,
    fontSize: 9.5,
    bold: true,
    color: 'E2E8F0',
    align: 'right',
    fontFace: 'Calibri'
  });

  // Footer
  slide.addText(
    `AGAE Integral 360+  •  ${sessionTypeLabel}  •  NIT ${data.companyNit}`,
    {
      x: 0.45,
      y: 7.12,
      w: 12.4,
      h: 0.25,
      fontSize: 8.5,
      color: SLATE,
      fontFace: 'Calibri'
    }
  );
}

function addKpiCard(
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  accentHex = TEAL
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: CARD_BG },
    line: { color: BORDER_HEX, width: 1 },
    rectRadius: 0.08
  });
  slide.addShape('rect', { x, y, w: 0.08, h, fill: { color: accentHex } });
  slide.addText(label.toUpperCase(), {
    x: x + 0.18,
    y: y + 0.1,
    w: w - 0.25,
    h: 0.25,
    fontSize: 8.5,
    bold: true,
    color: SLATE,
    fontFace: 'Calibri'
  });
  slide.addText(value, {
    x: x + 0.18,
    y: y + 0.36,
    w: w - 0.25,
    h: 0.45,
    fontSize: 18,
    bold: true,
    color: NAVY,
    fontFace: 'Calibri'
  });
}

function addEditableAnalysisPanel(
  slide: PptxGenJS.Slide,
  session: ManagementReviewSession,
  sectionKey: PptxSectionKey,
  missingReason?: string,
  x = 0.45,
  y = 5.05,
  w = 12.43,
  h = 1.92
) {
  const n = session.narratives[sectionKey] || {
    analysis: '',
    observations: '',
    recommendations: ''
  };

  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    fill: { color: 'FFFFFF' },
    line: { color: TEAL, width: 1.2 },
    rectRadius: 0.08
  });

  slide.addShape('rect', {
    x,
    y,
    w,
    h: 0.32,
    fill: { color: 'F0FDFA' }
  });

  const headerTitle = missingReason
    ? `ANÁLISIS DEL PROFESIONAL (EDITABLE)  |  DATO FALTANTE: ${missingReason}`
    : 'ANÁLISIS, OBSERVACIONES Y RECOMENDACIONES DEL PROFESIONAL (EDITABLE)';

  slide.addText(headerTitle, {
    x: x + 0.15,
    y: y + 0.04,
    w: w - 0.3,
    h: 0.24,
    fontSize: 9.5,
    bold: true,
    color: missingReason ? AMBER : TEAL,
    fontFace: 'Calibri'
  });

  const analysisTxt = n.analysis?.trim()
    ? n.analysis.trim()
    : '[Espacio editable: Registre aquí el análisis técnico de los resultados del periodo]';
  const obsTxt = n.observations?.trim()
    ? n.observations.trim()
    : '[Espacio editable: Observaciones relevantes / causas de desviación]';
  const recTxt = n.recommendations?.trim()
    ? n.recommendations.trim()
    : '[Espacio editable: Recomendaciones y decisiones para la Alta Dirección]';

  slide.addText(
    [
      { text: 'Análisis: ', options: { bold: true, color: NAVY } },
      { text: `${analysisTxt}\n`, options: { color: SLATE } },
      { text: 'Observaciones: ', options: { bold: true, color: NAVY } },
      { text: `${obsTxt}\n`, options: { color: SLATE } },
      { text: 'Recomendaciones: ', options: { bold: true, color: NAVY } },
      { text: recTxt, options: { color: SLATE } }
    ],
    {
      x: x + 0.15,
      y: y + 0.38,
      w: w - 0.3,
      h: h - 0.45,
      fontSize: 9.5,
      valign: 'top',
      fontFace: 'Calibri'
    }
  );
}

export async function generateManagementReviewPptx(
  session: ManagementReviewSession,
  data: ManagementReviewAggregatedData
): Promise<string> {
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pres.author = data.sstResponsibleName || 'AGAE Solutions';
  pres.company = data.companyName;
  pres.title = `${getSessionTypeLabel(session.sessionType)} - ${data.periodLabel}`;

  const sessionTypeLabel = getSessionTypeLabel(session.sessionType);
  const missingMap = new Map(data.missingDataAlerts.map(m => [m.section, m.reason]));

  // =========================================================================
  // SLIDE 1: PORTADA CORPORATIVA AGAE
  // =========================================================================
  const s1 = pres.addSlide();
  s1.background = { color: NAVY };
  s1.addShape('rect', { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: TEAL } });
  s1.addShape('rect', { x: 0.35, y: 0, w: 0.08, h: 7.5, fill: { color: EMERALD } });

  s1.addText('AGAE INTEGRAL 360+  |  SISTEMA DE GESTIÓN SST', {
    x: 0.9,
    y: 0.9,
    w: 11.5,
    h: 0.4,
    fontSize: 12,
    bold: true,
    color: '5EEAD4',
    fontFace: 'Calibri'
  });

  const coverTitle =
    session.sessionType === 'RENDICION_CUENTAS'
      ? 'RENDICIÓN DE CUENTAS DEL SG-SST'
      : session.sessionType === 'REVISION_ALTA_DIRECCION'
        ? 'REVISIÓN POR LA ALTA DIRECCIÓN'
        : 'RENDICIÓN DE CUENTAS Y REVISIÓN POR LA ALTA DIRECCIÓN';

  s1.addText(coverTitle, {
    x: 0.9,
    y: 1.6,
    w: 11.5,
    h: 1.4,
    fontSize: 34,
    bold: true,
    color: 'FFFFFF',
    fontFace: 'Calibri'
  });

  s1.addText(sessionTypeLabel, {
    x: 0.9,
    y: 3.1,
    w: 11.5,
    h: 0.45,
    fontSize: 15,
    color: 'CBD5E1',
    fontFace: 'Calibri'
  });

  s1.addShape('roundRect', {
    x: 0.9,
    y: 4.0,
    w: 11.5,
    h: 2.3,
    fill: { color: '1E293B' },
    line: { color: TEAL, width: 1.2 },
    rectRadius: 0.1
  });

  s1.addText(
    [
      { text: `Empresa: `, options: { bold: true, color: '5EEAD4' } },
      { text: `${data.companyName}   |   NIT: ${data.companyNit}\n`, options: { color: 'FFFFFF' } },
      { text: `Periodo Evaluado: `, options: { bold: true, color: '5EEAD4' } },
      { text: `${data.periodLabel} (${data.startDate} al ${data.endDate})\n`, options: { color: 'FFFFFF' } },
      { text: `Responsable SG-SST: `, options: { bold: true, color: '5EEAD4' } },
      { text: `${data.sstResponsibleName} (${data.sstResponsibleLicense})\n`, options: { color: 'FFFFFF' } },
      { text: `Trabajadores Activos: `, options: { bold: true, color: '5EEAD4' } },
      { text: `${data.activeWorkersCount}   |   Consecutivo: ${session.consecutive}`, options: { color: 'FFFFFF' } }
    ],
    {
      x: 1.2,
      y: 4.25,
      w: 10.9,
      h: 1.8,
      fontSize: 13,
      lineSpacingMultiple: 1.35,
      fontFace: 'Calibri'
    }
  );

  // =========================================================================
  // SLIDE 2: RESUMEN EJECUTIVO DEL SG-SST
  // =========================================================================
  const s2 = pres.addSlide();
  addSlideHeader(
    s2,
    '02',
    'Resumen Ejecutivo del SG-SST',
    'Evaluación de Estándares Mínimos (Res. 0312/2019) y Desempeño en Rendición de Cuentas',
    data,
    sessionTypeLabel
  );
  addKpiCard(s2, 0.45, 1.2, 2.95, 1.0, 'Puntaje Estándares', `${data.executiveSummary.standardsScorePercent}%`, TEAL);
  addKpiCard(s2, 3.6, 1.2, 2.95, 1.0, 'Estándares Cumplidos', `${data.executiveSummary.standardsCompliant} / ${data.executiveSummary.standardsTotal}`, EMERALD);
  addKpiCard(s2, 6.75, 1.2, 2.95, 1.0, 'Rendición Cuentas Prom.', `${data.executiveSummary.accountabilityAvgCompliance}%`, AMBER);
  addKpiCard(s2, 9.9, 1.2, 2.98, 1.0, 'Informes Finalizados', `${data.executiveSummary.accountabilityFinalizedCount} / ${data.executiveSummary.accountabilityReportsCount}`, NAVY);

  s2.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Estándares',
        labels: ['Cumple', 'En Proceso / Parcial', 'No Cumple / Pendiente'],
        values: [
          data.executiveSummary.standardsCompliant,
          data.executiveSummary.standardsPartial,
          data.executiveSummary.standardsNonCompliant
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.38,
      w: 12.43,
      h: 2.5,
      barDir: 'bar',
      chartColors: [EMERALD],
      showValue: true,
      showTitle: true,
      title: 'Estado de los 60 Estándares Mínimos SG-SST',
      titleFontSize: 11
    }
  );
  addEditableAnalysisPanel(s2, session, 'resumen_ejecutivo', missingMap.get('resumen_ejecutivo'));

  // =========================================================================
  // SLIDE 3: INDICADORES Y GRÁFICAS EXISTENTES
  // =========================================================================
  const s3 = pres.addSlide();
  addSlideHeader(
    s3,
    '03',
    'Indicadores y Gráficas Existentes',
    'Consolidado de Indicadores de Estructura (6.1.1), Proceso (6.1.2) y Resultado (6.1.3)',
    data,
    sessionTypeLabel
  );
  addKpiCard(s3, 0.45, 1.2, 3.0, 0.95, 'Prom. Estructura', `${data.indicators.structureAvg}%`, TEAL);
  addKpiCard(s3, 3.6, 1.2, 3.0, 0.95, 'Prom. Proceso', `${data.indicators.processAvg}%`, EMERALD);
  addKpiCard(s3, 6.75, 1.2, 3.0, 0.95, 'Prom. Resultado', `${data.indicators.outcomeAvg}%`, AMBER);
  addKpiCard(s3, 9.9, 1.2, 2.98, 0.95, 'En Alerta / Críticos', `${data.indicators.alertCount + data.indicators.criticalCount}`, ROSE);

  s3.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Cumplimiento (%)',
        labels: ['Estructura (6.1.1)', 'Proceso (6.1.2)', 'Resultado (6.1.3)'],
        values: [
          data.indicators.structureAvg,
          data.indicators.processAvg,
          data.indicators.outcomeAvg
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 6.1,
      h: 2.55,
      chartColors: [TEAL],
      showValue: true,
      valAxisMaxVal: 100,
      showTitle: true,
      title: 'Promedio por Categoría de Indicador (%)'
    }
  );

  const indRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Código', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } },
      { text: 'Indicador', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } },
      { text: 'Valor', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } },
      { text: 'Estado', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } }
    ],
    ...(data.indicators.items.length > 0
      ? data.indicators.items.slice(0, 5).map(i => [
          { text: i.code },
          { text: i.name.slice(0, 38) },
          { text: `${i.value}%` },
          { text: i.status }
        ])
      : [[{ text: 'Sin indicadores registrados', options: { colspan: 4 } }]])
  ];
  s3.addTable(indRows, {
    x: 6.7,
    y: 2.32,
    w: 6.18,
    h: 2.55,
    fontSize: 9,
    border: { pt: 0.5, color: BORDER_HEX }
  });
  addEditableAnalysisPanel(s3, session, 'indicadores', missingMap.get('indicadores'));

  // =========================================================================
  // SLIDE 4: CUMPLIMIENTO DEL PLAN ANUAL
  // =========================================================================
  const s4 = pres.addSlide();
  addSlideHeader(
    s4,
    '04',
    'Cumplimiento del Plan Anual de Trabajo',
    'Ejecución real de actividades programadas en el Plan Anual (Estándar 2.1.4)',
    data,
    sessionTypeLabel
  );
  addKpiCard(s4, 0.45, 1.2, 2.95, 0.95, 'Cumplimiento PAT', `${data.annualPlan.compliancePercent}%`, EMERALD);
  addKpiCard(s4, 3.6, 1.2, 2.95, 0.95, 'Ejecutadas', `${data.annualPlan.executedCount}`, TEAL);
  addKpiCard(s4, 6.75, 1.2, 2.95, 0.95, 'Programadas', `${data.annualPlan.scheduledCount}`, AMBER);
  addKpiCard(s4, 9.9, 1.2, 2.98, 0.95, 'Pendientes / Vencidas', `${data.annualPlan.pendingOrOverdueCount}`, ROSE);

  s4.addChart(
    pres.ChartType.doughnut,
    [
      {
        name: 'Estado PAT',
        labels: ['Ejecutadas', 'Programadas', 'Pendientes/Vencidas'],
        values: [
          Math.max(data.annualPlan.executedCount, 0),
          Math.max(data.annualPlan.scheduledCount, 0),
          Math.max(data.annualPlan.pendingOrOverdueCount, 0)
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 5.8,
      h: 2.55,
      chartColors: [EMERALD, AMBER, ROSE],
      showPercent: true,
      showLegend: true,
      showTitle: true,
      title: 'Distribución de Ejecución del Plan Anual'
    }
  );

  const patCatLabels = data.annualPlan.byCategory.map(c => c.category.slice(0, 18));
  s4.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Programadas',
        labels: patCatLabels.length > 0 ? patCatLabels : ['Sin datos'],
        values: patCatLabels.length > 0 ? data.annualPlan.byCategory.map(c => c.total) : [0]
      },
      {
        name: 'Ejecutadas',
        labels: patCatLabels.length > 0 ? patCatLabels : ['Sin datos'],
        values: patCatLabels.length > 0 ? data.annualPlan.byCategory.map(c => c.executed) : [0]
      }
    ],
    {
      x: 6.45,
      y: 2.32,
      w: 6.43,
      h: 2.55,
      chartColors: [SLATE, EMERALD],
      showValue: true,
      showLegend: true,
      showTitle: true,
      title: 'Actividades por Categoría'
    }
  );
  addEditableAnalysisPanel(s4, session, 'plan_anual', missingMap.get('plan_anual'));

  // =========================================================================
  // SLIDE 5: GESTIÓN DE RIESGOS E INSPECCIONES
  // =========================================================================
  const s5 = pres.addSlide();
  addSlideHeader(
    s5,
    '05',
    'Gestión de Riesgos e Inspecciones',
    'Identificación de Peligros GTC 45, Inspecciones de Seguridad y Condiciones Inseguras',
    data,
    sessionTypeLabel
  );
  addKpiCard(s5, 0.45, 1.2, 2.95, 0.95, 'Peligros GTC 45', `${data.risksAndInspections.totalHazards}`, NAVY);
  addKpiCard(s5, 3.6, 1.2, 2.95, 0.95, 'Críticos (Nivel I)', `${data.risksAndInspections.criticalHazards}`, ROSE);
  addKpiCard(s5, 6.75, 1.2, 2.95, 0.95, 'Inspecciones Cerradas', `${data.risksAndInspections.closedInspections} / ${data.risksAndInspections.totalInspections}`, EMERALD);
  addKpiCard(s5, 9.9, 1.2, 2.98, 0.95, 'Condiciones Inseguras', `${data.risksAndInspections.unsafeConditionsCount}`, AMBER);

  s5.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Peligros Identificados',
        labels: ['Nivel I (Crítico)', 'Nivel II (Alto)', 'Nivel III (Medio)', 'Nivel IV (Bajo)'],
        values: [
          data.risksAndInspections.criticalHazards,
          data.risksAndInspections.highHazards,
          data.risksAndInspections.mediumHazards,
          data.risksAndInspections.lowHazards
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [TEAL],
      showValue: true,
      showTitle: true,
      title: 'Distribución de Peligros por Nivel de Riesgo (GTC 45)'
    }
  );
  addEditableAnalysisPanel(s5, session, 'riesgos_inspecciones', missingMap.get('riesgos_inspecciones'));

  // =========================================================================
  // SLIDE 6: ACCIDENTES, INCIDENTES Y SALUD LABORAL
  // =========================================================================
  const s6 = pres.addSlide();
  addSlideHeader(
    s6,
    '06',
    'Accidentes, Incidentes y Salud Laboral',
    'Eventos ATEL, Investigación Res. 1401, Ausentismo Médico y Vigilancia Epidemiológica',
    data,
    sessionTypeLabel
  );
  addKpiCard(s6, 0.45, 1.2, 2.95, 0.95, 'Accidentes Trabajo', `${data.atelAndHealth.accidentsCount}`, ROSE);
  addKpiCard(s6, 3.6, 1.2, 2.95, 0.95, 'Incidentes', `${data.atelAndHealth.incidentsCount}`, AMBER);
  addKpiCard(s6, 6.75, 1.2, 2.95, 0.95, 'Días Ausentismo', `${data.atelAndHealth.absenteeismDays}`, NAVY);
  addKpiCard(s6, 9.9, 1.2, 2.98, 0.95, 'Programas PVE', `${data.atelAndHealth.pveProgramsCount}`, TEAL);

  s6.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Cantidad',
        labels: ['Accidentes', 'Incidentes', 'Enf. Laboral', 'Investigados', 'Casos Ausentismo'],
        values: [
          data.atelAndHealth.accidentsCount,
          data.atelAndHealth.incidentsCount,
          data.atelAndHealth.diseasesCount,
          data.atelAndHealth.investigatedCount,
          data.atelAndHealth.absenteeismCases
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [ROSE],
      showValue: true,
      showTitle: true,
      title: 'Comportamiento ATEL y Ausentismo en el Periodo'
    }
  );
  addEditableAnalysisPanel(s6, session, 'accidentes_salud', missingMap.get('accidentes_salud'));

  // =========================================================================
  // SLIDE 7: CAPACITACIONES Y FORMACIÓN
  // =========================================================================
  const s7 = pres.addSlide();
  addSlideHeader(
    s7,
    '07',
    'Capacitaciones y Formación',
    'Cumplimiento del Programa de Capacitación, Cobertura e Inducción / Reinducción',
    data,
    sessionTypeLabel
  );
  addKpiCard(s7, 0.45, 1.2, 2.95, 0.95, 'Cumplimiento Cap.', `${data.trainings.compliancePercent}%`, EMERALD);
  addKpiCard(s7, 3.6, 1.2, 2.95, 0.95, 'Ejecutadas', `${data.trainings.executedCount} / ${data.trainings.totalScheduled}`, TEAL);
  addKpiCard(s7, 6.75, 1.2, 2.95, 0.95, 'Asistencia Prom.', `${data.trainings.averageAttendanceRate}%`, NAVY);
  addKpiCard(s7, 9.9, 1.2, 2.98, 0.95, 'Inducciones Compl.', `${data.trainings.inductionsCompleted} / ${data.trainings.inductionsTotal}`, AMBER);

  s7.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Actividades',
        labels: ['Programadas', 'Ejecutadas', 'Pendientes', 'Inducciones Totales', 'Inducciones Compl.'],
        values: [
          data.trainings.totalScheduled,
          data.trainings.executedCount,
          data.trainings.pendingCount,
          data.trainings.inductionsTotal,
          data.trainings.inductionsCompleted
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [TEAL],
      showValue: true,
      showTitle: true,
      title: 'Indicadores de Capacitación e Inducción'
    }
  );
  addEditableAnalysisPanel(s7, session, 'capacitaciones', missingMap.get('capacitaciones'));

  // =========================================================================
  // SLIDE 8: AUDITORÍAS Y RESULTADOS
  // =========================================================================
  const s8 = pres.addSlide();
  addSlideHeader(
    s8,
    '08',
    'Auditorías y Resultados',
    'Resultados de Auditorías Internas SG-SST / ISO 45001 (Estándar 6.1.4)',
    data,
    sessionTypeLabel
  );
  addKpiCard(s8, 0.45, 1.2, 2.95, 0.95, 'Auditorías Periodo', `${data.audits.totalAudits}`, NAVY);
  addKpiCard(s8, 3.6, 1.2, 2.95, 0.95, 'Cumplimiento Prom.', `${data.audits.averageCompliancePercent}%`, EMERALD);
  addKpiCard(s8, 6.75, 1.2, 2.95, 0.95, 'No Conformidades', `${data.audits.totalNonConformities}`, ROSE);
  addKpiCard(s8, 9.9, 1.2, 2.98, 0.95, 'Oport. de Mejora', `${data.audits.totalOpportunities}`, AMBER);

  s8.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Criterios Evaluados',
        labels: ['Conformes', 'Oportunidades de Mejora', 'No Conformidades'],
        values: [
          data.audits.totalConformities,
          data.audits.totalOpportunities,
          data.audits.totalNonConformities
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [TEAL],
      showValue: true,
      showTitle: true,
      title: 'Balance de Criterios Auditados'
    }
  );
  addEditableAnalysisPanel(s8, session, 'auditorias', missingMap.get('auditorias'));

  // =========================================================================
  // SLIDE 9: HALLAZGOS, ACCIONES Y EFICACIA DEL ACPM
  // =========================================================================
  const s9 = pres.addSlide();
  addSlideHeader(
    s9,
    '09',
    'Hallazgos, Acciones y Eficacia del ACPM',
    'Trazabilidad de Hallazgos y Acciones Correctivas, Preventivas y de Mejora',
    data,
    sessionTypeLabel
  );
  addKpiCard(s9, 0.45, 1.2, 2.95, 0.95, 'Total Hallazgos', `${data.findingsAndAcpm.totalFindings}`, NAVY);
  addKpiCard(s9, 3.6, 1.2, 2.95, 0.95, 'ACPM Cerradas', `${data.findingsAndAcpm.acpmClosed} / ${data.findingsAndAcpm.totalAcpm}`, TEAL);
  addKpiCard(s9, 6.75, 1.2, 2.95, 0.95, 'Eficacia ACPM', `${data.findingsAndAcpm.efficacyPercent}%`, EMERALD);
  addKpiCard(s9, 9.9, 1.2, 2.98, 0.95, 'ACPM Abiertas', `${data.findingsAndAcpm.acpmOpen}`, ROSE);

  s9.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Acciones ACPM',
        labels: ['Abiertas', 'En Proceso', 'Cerradas', 'Eficaces', 'No Eficaces'],
        values: [
          data.findingsAndAcpm.acpmOpen,
          data.findingsAndAcpm.acpmInProgress,
          data.findingsAndAcpm.acpmClosed,
          data.findingsAndAcpm.acpmEffective,
          data.findingsAndAcpm.acpmIneffective
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [EMERALD],
      showValue: true,
      showTitle: true,
      title: 'Estado y Verificación de Eficacia ACPM'
    }
  );
  addEditableAnalysisPanel(s9, session, 'hallazgos_acpm', missingMap.get('hallazgos_acpm'));

  // =========================================================================
  // SLIDE 10: CUMPLIMIENTO DE OBJETIVOS Y REQUISITOS LEGALES
  // =========================================================================
  const s10 = pres.addSlide();
  addSlideHeader(
    s10,
    '10',
    'Cumplimiento de Objetivos y Requisitos Legales',
    'Avance de Objetivos SST (Estándar 2.1.2) y Matriz Legal (Estándar 2.4.1)',
    data,
    sessionTypeLabel
  );
  addKpiCard(s10, 0.45, 1.2, 2.95, 0.95, 'Avance Objetivos SST', `${data.objectivesAndLegal.objectivesAvgProgress}%`, TEAL);
  addKpiCard(s10, 3.6, 1.2, 2.95, 0.95, 'Objetivos en Meta', `${data.objectivesAndLegal.objectivesOnTrack} / ${data.objectivesAndLegal.totalObjectives}`, EMERALD);
  addKpiCard(s10, 6.75, 1.2, 2.95, 0.95, 'Cumplimiento Legal', `${data.objectivesAndLegal.legalCompliancePercent}%`, NAVY);
  addKpiCard(s10, 9.9, 1.2, 2.98, 0.95, 'Normas No Cumplen', `${data.objectivesAndLegal.legalNonCompliant}`, ROSE);

  s10.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'Requisitos Legales',
        labels: ['Cumple', 'Parcial / En Proceso', 'No Cumple'],
        values: [
          data.objectivesAndLegal.legalCompliant,
          data.objectivesAndLegal.legalPartial,
          data.objectivesAndLegal.legalNonCompliant
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [NAVY],
      showValue: true,
      showTitle: true,
      title: 'Evaluación de Cumplimiento en Matriz Legal'
    }
  );
  addEditableAnalysisPanel(s10, session, 'objetivos_legal', missingMap.get('objetivos_legal'));

  // =========================================================================
  // SLIDE 11: RECURSOS, NECESIDADES Y OPORTUNIDADES DE MEJORA
  // =========================================================================
  const s11 = pres.addSlide();
  addSlideHeader(
    s11,
    '11',
    'Recursos, Necesidades y Oportunidades de Mejora',
    'Presupuesto SST Planeado vs Ejecutado y Acciones de Mejoramiento Continuo',
    data,
    sessionTypeLabel
  );
  addKpiCard(s11, 0.45, 1.2, 3.3, 0.95, 'Presupuesto Planeado', `$${data.resourcesAndImprovement.budgetPlannedCop.toLocaleString('es-CO')}`, NAVY);
  addKpiCard(s11, 3.9, 1.2, 3.3, 0.95, 'Presupuesto Ejecutado', `$${data.resourcesAndImprovement.budgetExecutedCop.toLocaleString('es-CO')}`, TEAL);
  addKpiCard(s11, 7.35, 1.2, 2.7, 0.95, 'Ejecución (%)', `${data.resourcesAndImprovement.budgetExecutionPercent}%`, EMERALD);
  addKpiCard(s11, 10.2, 1.2, 2.68, 0.95, 'Acciones Mejora', `${data.resourcesAndImprovement.improvementActionsClosed} / ${data.resourcesAndImprovement.improvementActionsTotal}`, AMBER);

  s11.addChart(
    pres.ChartType.bar,
    [
      {
        name: 'COP',
        labels: ['Planeado', 'Ejecutado'],
        values: [
          data.resourcesAndImprovement.budgetPlannedCop,
          data.resourcesAndImprovement.budgetExecutedCop
        ]
      }
    ],
    {
      x: 0.45,
      y: 2.32,
      w: 12.43,
      h: 2.55,
      chartColors: [TEAL],
      showValue: true,
      showTitle: true,
      title: 'Ejecución Presupuestal del SG-SST (COP)'
    }
  );
  addEditableAnalysisPanel(s11, session, 'recursos_mejora', missingMap.get('recursos_mejora'));

  // =========================================================================
  // SLIDE 12: CONCLUSIONES Y COMPROMISOS
  // =========================================================================
  const s12 = pres.addSlide();
  addSlideHeader(
    s12,
    '12',
    'Conclusiones y Compromisos',
    'Dictamen de Conveniencia, Adecuación y Eficacia — Compromisos de la Jornada',
    data,
    sessionTypeLabel
  );

  const compRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Compromiso / Decisión', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } },
      { text: 'Responsable', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } },
      { text: 'Fecha Límite', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } },
      { text: 'Estado', options: { bold: true, fill: { color: NAVY }, color: 'FFFFFF' } }
    ],
    ...(session.acta.commitments.length > 0
      ? session.acta.commitments.slice(0, 6).map(c => [
          { text: c.description },
          { text: c.responsible },
          { text: c.dueDate },
          { text: c.status }
        ])
      : [
          [
            {
              text: '[Espacio editable: Registre aquí los compromisos y decisiones de la Alta Dirección]',
              options: { colspan: 4 }
            }
          ]
        ])
  ];
  s12.addTable(compRows, {
    x: 0.45,
    y: 1.25,
    w: 12.43,
    h: 3.55,
    fontSize: 10,
    border: { pt: 0.5, color: BORDER_HEX }
  });

  addEditableAnalysisPanel(s12, session, 'conclusiones_compromisos', undefined, 0.45, 5.0, 12.43, 1.98);

  const safeName = (data.companyName || 'Empresa').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `AGAE_${session.sessionType}_${safeName}_${session.year}.pptx`;
  await pres.writeFile({ fileName });
  return fileName;
}
