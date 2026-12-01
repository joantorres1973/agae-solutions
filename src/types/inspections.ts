// src/types/inspections.ts
// Arquitectura completa del módulo Inspecciones independiente de Activos
// AGAE SOLUTIONS

export type InspectionTemplateCategory =
  | 'SEGURIDAD_GENERAL'
  | 'EQUIPOS_EMERGENCIA'
  | 'EPP'
  | 'ELECTRICAS'
  | 'MAQUINAS_HERRAMIENTAS'
  | 'ERGONOMIA'
  | 'ALMACENAMIENTO'
  | 'SUSTANCIAS_QUIMICAS'
  | 'VEHICULOS'
  | 'CONDICIONES_AMBIENTALES'
  | 'BOTIQUINES'
  | 'RUTAS_EVACUACION';

export type InspectionSystemType = 'SST' | 'AMBIENTAL' | 'PESV' | 'ISO';

export type InspectionStatus =
  | 'PROGRAMADA'
  | 'EN_EJECUCION'
  | 'REALIZADA'
  | 'CON_HALLAZGOS'
  | 'VENCIDA'
  | 'CANCELADA';

export type InspectionPeriodicity =
  | 'DIARIA'
  | 'SEMANAL'
  | 'QUINCENAL'
  | 'MENSUAL'
  | 'BIMENSUAL'
  | 'BIMESTRAL'
  | 'TRIMESTRAL'
  | 'SEMESTRAL'
  | 'ANUAL'
  | 'POR_DEMANDA';

export type FindingCriticality = 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAJO';

export type ChecklistResponse = 'CONFORME' | 'NO_CONFORME' | 'NO_APLICA' | 'PENDIENTE';

export interface InspectionChecklistCriterion {
  id: string;
  section: string;
  code: string; // e.g. "1.1"
  question: string;
  helpText?: string;
  criticality: FindingCriticality;
  required: boolean;
  requirePhotoOnFailure?: boolean;
}

export interface InspectionTemplateSection {
  name: string;
  criteria: InspectionChecklistCriterion[];
}

export interface InspectionTemplate {
  id: string;
  code: string; // e.g. "PLANT-INS-001"
  name: string;
  category: InspectionTemplateCategory;
  system: InspectionSystemType;
  description: string;
  iconName: string;
  version: string;
  criteriaCount: number;
  sections: InspectionTemplateSection[];
  defaultPeriodicity: InspectionPeriodicity;
  defaultResponsible: string;
  isCustom?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InspectionExecutionItem {
  criterionId: string;
  section: string;
  sectionName?: string;
  code: string;
  criterionCode?: string;
  question: string;
  response: ChecklistResponse;
  observations?: string;
  photos?: string[];
  photoUrl?: string;
  immediateAction?: string;
  findingCriticality?: FindingCriticality;
  criticality?: FindingCriticality;
  generatedFindingId?: string;
  generatedAcpmCode?: string;
}

export interface InspectionRecord {
  id: string;
  code: string; // e.g. "INS-2026-001"
  templateId: string;
  templateName: string;
  category: InspectionTemplateCategory;
  system: InspectionSystemType;
  status: InspectionStatus;
  scheduledDate: string;
  scheduledTime?: string;
  periodicity?: InspectionPeriodicity;
  executionDate?: string;
  areaLocation: string; // Ubicación o área (Totalmente independiente de Activos)
  optionalAssetTag?: string; // Opcional, solo si la empresa desea referenciar un código
  assetId?: string; // ID del activo inspeccionado mediante QR
  tenantId?: string;
  templateSnapshot?: InspectionTemplate;
  assetCode?: string; // Código del activo inspeccionado mediante QR (ej: EXT-BOG-04)
  inspectorSst: string;
  inspectorRole?: string; // Cargo o rol de quien ejecutó la inspección (ej: Líder SST, Representante COPASST, Supervisor de Área)
  executedByRole?: string;
  executedByName?: string;
  inspectorCopasst?: string;
  inspectorSupervisor?: string;
  items: InspectionExecutionItem[];
  totalCriteria: number;
  conformingCount: number;
  nonConformingCount: number;
  notApplicableCount: number;
  complianceScore: number; // Porcentaje 0 - 100%
  findingsCount: number;
  criticalFindings: number;
  highFindings: number;
  mediumFindings: number;
  lowFindings: number;
  acpmActionsGenerated: number;
  signatures?: {
    sstSigned: boolean;
    copasstSigned: boolean;
    supervisorSigned: boolean;
    sstSignatureUrl?: string; // Firma digital del inspector trazada en pantalla (base64 Data URL)
    copasstSignatureUrl?: string;
    supervisorSignatureUrl?: string;
    sstSignedAt?: string;
    copasstSignedAt?: string;
    supervisorSignedAt?: string;
    executedByRole?: string;
    executedByName?: string;
  };
  signatureDataUrl?: string; // Atajo directo para firma trazada
  generalObservations?: string;
  createdAt: string;
  updatedAt: string;
}

export const INSPECTION_CATEGORIES_CONFIG: Record<
  InspectionTemplateCategory,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: string;
    bgClass: string;
    textClass: string;
    borderClass: string;
    icon: string;
  }
> = {
  SEGURIDAD_GENERAL: {
    label: 'Seguridad general',
    shortLabel: 'General',
    description: 'Orden y aseo, señalización, iluminación, pasillos y salidas de emergencia.',
    color: '#10b981',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    icon: 'Building2'
  },
  EQUIPOS_EMERGENCIA: {
    label: 'Extintores y equipos de emergencia',
    shortLabel: 'Emergencias',
    description: 'Estado, manómetro, señalización, accesibilidad y mantenimiento.',
    color: '#ef4444',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    borderClass: 'border-rose-200',
    icon: 'Flame'
  },
  EPP: {
    label: 'Elementos de protección personal (EPP)',
    shortLabel: 'EPP',
    description: 'Estado, uso, adecuación, limpieza y vida útil.',
    color: '#f59e0b',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    icon: 'HardHat'
  },
  ELECTRICAS: {
    label: 'Instalaciones eléctricas',
    shortLabel: 'Eléctricas',
    description: 'Tableros, cables, tomacorrientes, protecciones y puesta a tierra.',
    color: '#eab308',
    bgClass: 'bg-yellow-50',
    textClass: 'text-yellow-700',
    borderClass: 'border-yellow-200',
    icon: 'Zap'
  },
  MAQUINAS_HERRAMIENTAS: {
    label: 'Máquinas, herramientas y equipos',
    shortLabel: 'Máquinas',
    description: 'Guardas, dispositivos de seguridad, estado y mantenimiento.',
    color: '#a855f7',
    bgClass: 'bg-purple-50',
    textClass: 'text-purple-700',
    borderClass: 'border-purple-200',
    icon: 'Wrench'
  },
  ERGONOMIA: {
    label: 'Puestos de trabajo y ergonomía',
    shortLabel: 'Ergonomía',
    description: 'Condiciones ergonómicas en oficinas y áreas operativas.',
    color: '#0284c7',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    borderClass: 'border-sky-200',
    icon: 'Monitor'
  },
  ALMACENAMIENTO: {
    label: 'Almacenamiento y bodegas',
    shortLabel: 'Almacenamiento',
    description: 'Estanterías, apilamiento, pasillos y delimitación de cargas.',
    color: '#6366f1',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-700',
    borderClass: 'border-indigo-200',
    icon: 'Boxes'
  },
  SUSTANCIAS_QUIMICAS: {
    label: 'Sustancias químicas y SGA',
    shortLabel: 'Químicos',
    description: 'Etiquetado SGA, hojas FDS, matrices de compatibilidad y kits de derrames.',
    color: '#06b6d4',
    bgClass: 'bg-cyan-50',
    textClass: 'text-cyan-700',
    borderClass: 'border-cyan-200',
    icon: 'FlaskConical'
  },
  VEHICULOS: {
    label: 'Inspección preoperacional de vehículos (PESV)',
    shortLabel: 'Vehículos',
    description: 'Frenos, llantas, luces, kit de carretera y fluidos de automotores.',
    color: '#f97316',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-700',
    borderClass: 'border-orange-200',
    icon: 'Car'
  },
  CONDICIONES_AMBIENTALES: {
    label: 'Condiciones ambientales e higiénicas',
    shortLabel: 'Ambiente',
    description: 'Ventilación, ruido, iluminación, residuos y áreas comunes.',
    color: '#14b8a6',
    bgClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    borderClass: 'border-teal-200',
    icon: 'Trees'
  },
  BOTIQUINES: {
    label: 'Botiquines de primeros auxilios',
    shortLabel: 'Botiquines',
    description: 'Dotación reglamentaria Res. 0705, fechas de vencimiento y accesibilidad.',
    color: '#ec4899',
    bgClass: 'bg-pink-50',
    textClass: 'text-pink-700',
    borderClass: 'border-pink-200',
    icon: 'Cross'
  },
  RUTAS_EVACUACION: {
    label: 'Rutas de evacuación y salidas de emergencia',
    shortLabel: 'Evacuación',
    description: 'Pasillos despejados, barras antipánico, iluminación y puntos de encuentro.',
    color: '#84cc16',
    bgClass: 'bg-lime-50',
    textClass: 'text-lime-700',
    borderClass: 'border-lime-200',
    icon: 'DoorOpen'
  }
};
