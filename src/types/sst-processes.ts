// src/types/sst-processes.ts
// Arquitectura de los 8 Procesos Integrados del SG-SST (Resolución 0312 de 2019 & Decreto 1072 de 2015)
// AGAE SOLUTIONS

import { SstStandardDefinition } from './sst';
import { SstStandardCount } from '@/types';
import { isStandardApplicable } from '@/lib/sst-standards-data';

export type SstProcessId =
  | 'PROC_1_ORGANIZACION'
  | 'PROC_2_PLANIFICACION'
  | 'PROC_3_MEDICINA'
  | 'PROC_4_PELIGROS'
  | 'PROC_5_CONDICIONES'
  | 'PROC_6_INCIDENTES'
  | 'PROC_7_FORMACION'
  | 'PROC_8_MEJORA';

export interface SstProcessToolRef {
  id: string;
  name: string;
  shortDesc: string;
  subTabKey: string;
  iconType: string;
  standardCodes: string[];
}

export interface SstProcessDefinition {
  id: SstProcessId;
  orderNumber: number; // 1 to 8
  title: string;
  shortTitle: string;
  subtitle: string;
  iconName: string;
  colorTheme: {
    bg: string;
    border: string;
    text: string;
    progress: string;
    badge: string;
  };
  standardsRangeDisplay: string; // e.g. "Estándares: 1.1.1 - 1.1.8"
  standardCodes: string[]; // Exact list of codes
  tools: SstProcessToolRef[];
}

// --------------------------------------------------------------------------
// Catálogo Maestro de los 8 Procesos Integrados
// Mapeo 100% verificado: los 60 estándares están distribuidos exhaustivamente
// --------------------------------------------------------------------------
export const SST_PROCESSES_CATALOG: SstProcessDefinition[] = [
  // 1. Organización, recursos y responsabilidades
  {
    id: 'PROC_1_ORGANIZACION',
    orderNumber: 1,
    title: '1. Organización y recursos',
    shortTitle: 'Organización y recursos',
    subtitle: 'Estructura, responsabilidades, recursos, afiliaciones y roles.',
    iconName: 'users',
    colorTheme: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      text: 'text-orange-700',
      progress: 'bg-orange-500',
      badge: 'bg-orange-100 text-orange-800'
    },
    standardsRangeDisplay: 'Estándares: 1.1.1 - 1.1.8',
    standardCodes: ['1.1.1', '1.1.2', '1.1.3', '1.1.4', '1.1.5', '2.3.1'],
    tools: [
      {
        id: 'tool-resp',
        name: 'Responsable del SG-SST (1.1.1)',
        shortDesc: 'Asignación formal, perfil, licencia y carta firmada.',
        subTabKey: 'RESPONSIBLE',
        iconType: 'user-check',
        standardCodes: ['1.1.1', '1.1.2']
      },
      {
        id: 'tool-budget',
        name: 'Presupuesto SST & PESV (1.1.3)',
        shortDesc: 'Asignación de recursos financieros, técnicos y humanos.',
        subTabKey: 'BUDGET',
        iconType: 'dollar-sign',
        standardCodes: ['1.1.3']
      },
      {
        id: 'tool-pila',
        name: 'Seguridad Social & PILA (1.1.4 / 1.1.5)',
        shortDesc: 'Afiliación y pensión especial por actividades de alto riesgo.',
        subTabKey: 'PILA',
        iconType: 'shield',
        standardCodes: ['1.1.4', '1.1.5']
      },
      {
        id: 'tool-accountability',
        name: 'Rendición de Cuentas (2.3.1)',
        shortDesc: 'Informes anuales de desempeño de gerencia y líderes.',
        subTabKey: 'ACCOUNTABILITY',
        iconType: 'file-text',
        standardCodes: ['2.3.1']
      }
    ]
  },

  // 2. Planificación y gestión del sistema
  {
    id: 'PROC_2_PLANIFICACION',
    orderNumber: 2,
    title: '2. Planificación del sistema',
    shortTitle: 'Planificación del sistema',
    subtitle: 'Política, objetivos, evaluación inicial y planificación.',
    iconName: 'file-text',
    colorTheme: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-700',
      progress: 'bg-blue-600',
      badge: 'bg-blue-100 text-blue-800'
    },
    standardsRangeDisplay: 'Estándares: 2.1.1 - 2.8.1',
    standardCodes: [
      '2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.2.1', '2.4.1',
      '2.5.1', '2.6.1', '2.7.1', '2.8.1'
    ],
    tools: [
      {
        id: 'tool-policy',
        name: 'Política y Objetivos SST (2.1.1 / 2.1.2)',
        shortDesc: 'Firma de gerencia, metas medibles y divulgación.',
        subTabKey: 'POLICY',
        iconType: 'target',
        standardCodes: ['2.1.1', '2.1.2']
      },
      {
        id: 'tool-eval-init',
        name: 'Evaluación Inicial Dec. 1072 (2.1.3)',
        shortDesc: 'Diagnóstico de línea base y priorización del sistema.',
        subTabKey: 'EVALUATION',
        iconType: 'clipboard-check',
        standardCodes: ['2.1.3']
      },
      {
        id: 'tool-annual-plan',
        name: 'Plan Anual de Trabajo (2.1.4)',
        shortDesc: 'Cronograma firmado con responsables, recursos y avance.',
        subTabKey: 'ANNUAL_PLAN',
        iconType: 'calendar',
        standardCodes: ['2.1.4']
      },
      {
        id: 'tool-docs',
        name: 'Archivo y Retención Documental (2.2.1)',
        shortDesc: 'Procedimiento de control, repositorio y retención a 20 años.',
        subTabKey: 'DOCUMENTATION',
        iconType: 'folder-archive',
        standardCodes: ['2.2.1']
      },
      {
        id: 'tool-legal',
        name: 'Matriz de Requisitos Legales (2.4.1)',
        shortDesc: 'Normas vigentes, evaluación de cumplimiento y evidencias.',
        subTabKey: 'LEGAL_MATRIX',
        iconType: 'scale',
        standardCodes: ['2.4.1']
      },
      {
        id: 'tool-comm',
        name: 'Comunicaciones y Reportes QR (2.5.1)',
        shortDesc: 'Mecanismos de comunicación interna, externa y buzón.',
        subTabKey: 'COMMUNICATION',
        iconType: 'message-square',
        standardCodes: ['2.5.1']
      },
      {
        id: 'tool-procurement',
        name: 'Compras y Contratistas (2.6.1 / 2.7.1)',
        shortDesc: 'Criterios SST en adquisiciones y habilitación de proveedores.',
        subTabKey: 'PROCUREMENT',
        iconType: 'shopping-bag',
        standardCodes: ['2.6.1', '2.7.1']
      },
      {
        id: 'tool-change',
        name: 'Gestión del Cambio (2.8.1)',
        shortDesc: 'Evaluación de impacto previo ante cambios organizacionales.',
        subTabKey: 'CHANGE_MANAGEMENT',
        iconType: 'refresh-cw',
        standardCodes: ['2.8.1']
      }
    ]
  },

  // 3. Medicina laboral y vigilancia de la salud
  {
    id: 'PROC_3_MEDICINA',
    orderNumber: 3,
    title: '3. Medicina laboral y salud',
    shortTitle: 'Medicina laboral y salud',
    subtitle: 'Evaluaciones médicas, vigilancia de la salud y restricciones.',
    iconName: 'heart-pulse',
    colorTheme: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      text: 'text-emerald-700',
      progress: 'bg-emerald-600',
      badge: 'bg-emerald-100 text-emerald-800'
    },
    standardsRangeDisplay: 'Estándares: 3.1.1 - 3.3.6',
    standardCodes: ['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6', '3.1.7', '3.3.4', '3.3.5', '3.3.6'],
    tools: [
      {
        id: 'tool-occupational-health',
        name: 'Gestión de la salud en el trabajo',
        shortDesc: 'Salud de los trabajadores, exámenes médicos ocupacionales, profesiograma, custodia de HC, recomendaciones/restricciones y promoción y prevención.',
        subTabKey: 'HEALTH',
        iconType: 'stethoscope',
        standardCodes: ['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6', '3.1.7']
      },
      {
        id: 'tool-absenteeism',
        name: 'Vigilancia Epidemiológica (PVE)',
        shortDesc: 'Diagnóstico de salud, programas de vigilancia epidemiológica, seguimiento y resultados.',
        subTabKey: 'EPIDEMIOLOGY',
        iconType: 'activity',
        standardCodes: ['3.1.2', '3.3.4', '3.3.5', '3.3.6']
      }
    ]
  },

  // 4. Identificación de peligros, riesgos y controles
  {
    id: 'PROC_4_PELIGROS',
    orderNumber: 4,
    title: '4. Peligros y controles',
    shortTitle: 'Peligros y controles',
    subtitle: 'Identificación de peligros, evaluación de riesgos y controles.',
    iconName: 'alert-triangle',
    colorTheme: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-700',
      progress: 'bg-amber-600',
      badge: 'bg-amber-100 text-amber-800'
    },
    standardsRangeDisplay: 'Estándares: 4.1.1 - 4.2.2',
    standardCodes: ['4.1.1', '4.1.2', '4.1.3', '4.1.4', '4.2.1', '4.2.2'],
    tools: [
      {
        id: 'tool-gtc45',
        name: 'Matriz de Peligros GTC 45 (4.1.1 / 4.1.2)',
        shortDesc: 'IPEVR participativa por procesos, zonas, tareas y reportes de trabajadores.',
        subTabKey: 'MATRIX_GTC45',
        iconType: 'sliders',
        standardCodes: ['4.1.1', '4.1.2']
      },
      {
        id: 'tool-sga',
        name: 'Sustancias Químicas SGA (4.1.3)',
        shortDesc: 'Inventario de químicos carcinógenos/toxicidad aguda y fichas FDS.',
        subTabKey: 'MATRIX_SGA',
        iconType: 'flask-conical',
        standardCodes: ['4.1.3']
      },
      {
        id: 'tool-hygiene',
        name: 'Higiene Industrial & Mediciones Ambientales (4.1.4)',
        shortDesc: 'Monitoreo ambiental de ruido, iluminación y agentes químicos.',
        subTabKey: 'MATRIX_HYGIENE',
        iconType: 'gauge',
        standardCodes: ['4.1.4']
      },
      {
        id: 'tool-hierarchy',
        name: 'Medidas de Prevención y Control (4.2.1 / 4.2.2)',
        shortDesc: 'Jerarquía de controles y verificación de aplicación por trabajadores en Matriz IPEVR.',
        subTabKey: 'MATRIX_CONTROLS',
        iconType: 'layers',
        standardCodes: ['4.2.1', '4.2.2']
      }
    ]
  },

  // 5. Condiciones de trabajo, prevención y protección
  {
    id: 'PROC_5_CONDICIONES',
    orderNumber: 5,
    title: '5. Condiciones de trabajo y prevención',
    shortTitle: 'Condiciones y prevención',
    subtitle: 'Inspecciones, mantenimiento, EPP, higiene y residuos.',
    iconName: 'shield-check',
    colorTheme: {
      bg: 'bg-sky-50',
      border: 'border-sky-200',
      text: 'text-sky-700',
      progress: 'bg-sky-600',
      badge: 'bg-sky-100 text-sky-800'
    },
    standardsRangeDisplay: 'Estándares: 3.1.8 - 4.2.6',
    standardCodes: ['3.1.8', '3.1.9', '4.2.3', '4.2.4', '4.2.5', '4.2.6'],
    tools: [
      {
        id: 'tool-inspections',
        name: 'Inspecciones de Seguridad (4.2.4)',
        shortDesc: 'Inspecciones periódicas de extintores, áreas y equipos.',
        subTabKey: 'INSPECTIONS',
        iconType: 'clipboard-list',
        standardCodes: ['4.2.4']
      },
      {
        id: 'tool-pts-permits',
        name: 'Procedimientos e Instructivos Internos SST (4.2.3)',
        shortDesc: 'Generador inteligente IA de procedimientos, instructivos, protocolos PTS y permisos TAR.',
        subTabKey: 'CONTROLS_PTS_423',
        iconType: 'file-check',
        standardCodes: ['4.2.3']
      },
      {
        id: 'tool-epp',
        name: 'Matriz y Entrega de EPP (4.2.6)',
        shortDesc: 'Dotación, capacitación en uso adecuado y constancias de entrega.',
        subTabKey: 'CONTROLS_EPP_426',
        iconType: 'hard-hat',
        standardCodes: ['4.2.6']
      },
      {
        id: 'tool-sanitation-waste',
        name: 'Servicios de Higiene y Manejo de Residuos (3.1.8 / 3.1.9)',
        shortDesc: 'Agua potable, servicios sanitarios y eliminación de residuos.',
        subTabKey: 'HYGIENE_SANITATION',
        iconType: 'trash-2',
        standardCodes: ['3.1.8', '3.1.9']
      }
    ]
  },

  // 6. Incidentes, accidentes y emergencias
  {
    id: 'PROC_6_INCIDENTES',
    orderNumber: 6,
    title: '6. Incidentes, accidentes y emergencias',
    shortTitle: 'Incidentes y emergencias',
    subtitle: 'Reporte, investigación, análisis de causas y preparación ante emergencias.',
    iconName: 'file-search',
    colorTheme: {
      bg: 'bg-rose-50',
      border: 'border-rose-200',
      text: 'text-rose-700',
      progress: 'bg-rose-600',
      badge: 'bg-rose-100 text-rose-800'
    },
    standardsRangeDisplay: 'Estándares: 3.2.1 - 5.1.2',
    standardCodes: ['3.2.1', '3.2.2', '3.2.3', '3.3.1', '3.3.2', '3.3.3', '5.1.1', '5.1.2'],
    tools: [
      {
        id: 'tool-atel-furat',
        name: 'Reporte e Investigación ATEL (3.2.1 / 3.2.2)',
        shortDesc: 'FURAT / FUREL, metodología Resolución 1401 y equipo investigador.',
        subTabKey: 'ATEL',
        iconType: 'file-search',
        standardCodes: ['3.2.1', '3.2.2']
      },
      {
        id: 'tool-atel-stats',
        name: 'Registro Estadístico e Indicadores ATEL (3.2.3 / 3.3.1 - 3.3.3)',
        shortDesc: 'Frecuencia, severidad y proporción de accidentes de trabajo mortales.',
        subTabKey: 'ATEL',
        iconType: 'bar-chart-2',
        standardCodes: ['3.2.3', '3.3.1', '3.3.2', '3.3.3']
      },
      {
        id: 'tool-emergency-plan',
        name: 'Plan de Emergencias, PON y Simulacros (5.1.1)',
        shortDesc: 'Análisis de vulnerabilidad, rutas de evacuación y simulacros anuales.',
        subTabKey: 'EMERGENCY',
        iconType: 'siren',
        standardCodes: ['5.1.1']
      },
      {
        id: 'tool-brigade-drills',
        name: 'Brigada de Prevención y Respuesta ante Emergencias (5.1.2)',
        shortDesc: 'Conformación, capacitación y dotación de la brigada de emergencias.',
        subTabKey: 'EMERGENCY',
        iconType: 'flame',
        standardCodes: ['5.1.2']
      }
    ]
  },

  // 7. Formación, competencias y participación
  {
    id: 'PROC_7_FORMACION',
    orderNumber: 7,
    title: '7. Formación, competencias y comités',
    shortTitle: 'Formación y comités',
    subtitle: 'Capacitación, inducción, COPASST, CCL y participación activa.',
    iconName: 'graduation-cap',
    colorTheme: {
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      text: 'text-purple-700',
      progress: 'bg-purple-600',
      badge: 'bg-purple-100 text-purple-800'
    },
    standardsRangeDisplay: 'Estándares: 1.1.6 - 1.2.3',
    standardCodes: ['1.1.6', '1.1.7', '1.1.8', '1.2.1', '1.2.2', '1.2.3'],
    tools: [
      {
        id: 'tool-training-plan',
        name: 'Plan Anual de Capacitación & Aula Virtual (1.2.1 - 1.2.3)',
        shortDesc: 'Programa de capacitación, inducción/reinducción y curso 50 horas.',
        subTabKey: 'TRAINING',
        iconType: 'graduation-cap',
        standardCodes: ['1.2.1', '1.2.2', '1.2.3']
      },
      {
        id: 'tool-copasst',
        name: 'COPASST o Vigía de SST (1.1.6 / 1.1.7)',
        shortDesc: 'Conformación, funcionamiento mensual y capacitación de integrantes.',
        subTabKey: 'COMMITTEES',
        iconType: 'users',
        standardCodes: ['1.1.6', '1.1.7']
      },
      {
        id: 'tool-ccl',
        name: 'Comité de Convivencia Laboral - CCL (1.1.8)',
        shortDesc: 'Conformación y funcionamiento del Comité de Convivencia Laboral.',
        subTabKey: 'CCL',
        iconType: 'heart-handshake',
        standardCodes: ['1.1.8']
      }
    ]
  },

  // 8. Evaluación, auditoría y mejora continua
  {
    id: 'PROC_8_MEJORA',
    orderNumber: 8,
    title: '8. Verificación y mejora continua',
    shortTitle: 'Verificación y mejora',
    subtitle: 'Indicadores de gestión, auditorías internas, revisión gerencial y ACPM.',
    iconName: 'settings',
    colorTheme: {
      bg: 'bg-indigo-50',
      border: 'border-indigo-200',
      text: 'text-indigo-700',
      progress: 'bg-indigo-600',
      badge: 'bg-indigo-100 text-indigo-800'
    },
    standardsRangeDisplay: 'Estándares: 6.1.1 - 7.1.4',
    standardCodes: ['6.1.1', '6.1.2', '6.1.3', '6.1.4', '7.1.1', '7.1.2', '7.1.3', '7.1.4'],
    tools: [
      {
        id: 'tool-kpis',
        name: 'Definición de Indicadores del SG-SST (6.1.1)',
        shortDesc: 'Indicadores de estructura, proceso y resultado del SG-SST.',
        subTabKey: 'VERIFICATION',
        iconType: 'line-chart',
        standardCodes: ['6.1.1']
      },
      {
        id: 'tool-audit',
        name: 'Auditorías Internas (6.1.2 / 6.1.4)',
        shortDesc: 'Planificación, programación, ejecución y cierre de auditorías internas del SG-SST e ISO 45001.',
        subTabKey: 'INTERNAL_AUDITS',
        iconType: 'check-square',
        standardCodes: ['6.1.2', '6.1.4']
      },
      {
        id: 'tool-management-review',
        name: 'Revisión por la Alta Dirección y Alcance (6.1.3)',
        shortDesc: 'Revisión anual por la alta dirección y alcance de la auditoría.',
        subTabKey: 'MANAGEMENT_REVIEW',
        iconType: 'briefcase',
        standardCodes: ['6.1.3']
      },
      {
        id: 'tool-acpm-improvement',
        name: 'Acciones Preventivas, Correctivas y Plan de Mejoramiento (7.1.1 - 7.1.4)',
        shortDesc: 'ACPM, mejoras por revisión/ATEL y plan de mejoramiento ARL/MinTrabajo.',
        subTabKey: 'IMPROVEMENT',
        iconType: 'trending-up',
        standardCodes: ['7.1.1', '7.1.2', '7.1.3', '7.1.4']
      }
    ]
  }
];

// Helper para calcular métricas consolidadas por proceso en tiempo real
export function calculateProcessMetrics(
  process: SstProcessDefinition,
  allStandards: SstStandardDefinition[],
  requiredCount?: SstStandardCount
) {
  const allProcessStandards = allStandards.filter(s =>
    s.processId === process.id || process.standardCodes.includes(s.code)
  );

  const processStandards = requiredCount
    ? allProcessStandards.filter(s => isStandardApplicable(s, requiredCount))
    : allProcessStandards;

  const applicableTools = requiredCount
    ? process.tools.filter(t =>
      t.standardCodes.some(code => {
        const std = allProcessStandards.find(s => s.code === code);
        return std ? isStandardApplicable(std, requiredCount) : false;
      })
    )
    : process.tools;

  const totalCount = processStandards.length;
  const totalWeight = processStandards.reduce((acc, s) => acc + s.weight, 0);

  const compliantStandards = processStandards.filter(
    s => s.status === 'CUMPLE' || s.status === 'NO_APLICA_JUSTIFICADO'
  );
  const inProgressStandards = processStandards.filter(
    s => s.status === 'EN_PROCESO'
  );
  const nonCompliantStandards = processStandards.filter(
    s => s.status === 'NO_CUMPLE'
  );

  const compliantWeight = compliantStandards.reduce((acc, s) => acc + s.weight, 0);

  // Porcentaje ponderado oficial (0 - 100)
  const percentage =
    totalWeight > 0 ? Math.round((compliantWeight / totalWeight) * 100) : 0;

  return {
    standards: processStandards,
    allProcessStandards,
    applicableTools,
    totalToolsCount: process.tools.length,
    hasApplicableStandards: processStandards.length > 0,
    enabledStandardCodes: processStandards.map(s => s.code),
    totalCount,
    totalCatalogCount: allProcessStandards.length,
    totalWeight: Number(totalWeight.toFixed(2)),
    compliantCount: compliantStandards.length,
    inProgressCount: inProgressStandards.length,
    nonCompliantCount: nonCompliantStandards.length,
    compliantWeight: Number(compliantWeight.toFixed(2)),
    percentage
  };
}
