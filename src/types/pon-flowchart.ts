// src/types/pon-flowchart.ts

export type PonNodeType = 'START' | 'END' | 'ACTION' | 'DECISION' | 'ALERT';

export type PonRouteCategory =
  | 'DETECCION_ALERTA'
  | 'CONTROL'
  | 'EVACUACION'
  | 'ATENCION_MEDICA'
  | 'RECUPERACION';

export interface PonFlowNode {
  id: string;
  type: PonNodeType;
  title: string;
  description: string;
  responsibleRole: string;
  routeCategory: PonRouteCategory;
  order: number;
  x?: number;
  y?: number;
  nextTargetId?: string;
  yesTargetId?: string;
  noTargetId?: string;
}

export interface PonFlowchartGraph {
  id: string;
  ponCode: string;
  threatName: string;
  activationCriteria: string;
  useSwimlanes: boolean;
  layoutOrientation?: 'HORIZONTAL' | 'VERTICAL';
  nodes: PonFlowNode[];
  updatedAt: string;
}

export interface PonQuestionnaireInput {
  ponCode: string;
  threatName: string;
  activationCriteria: string;
  detectorRole: string;
  decision1Question: string;
  controlResponsible: string;
  controlActionTitle: string;
  controlActionDesc: string;
  evacuationRoute: string;
  assemblyPoint: string;
  evacuationResponsible: string;
  medicalCareDesc: string;
  medicalResponsible: string;
  decision2Question: string;
  recoveryActionDesc: string;
  recoveryResponsible: string;
  externalSupportEntity: string;
}
