// src/lib/pon-flowchart-builder.ts
import {
  PonFlowNode,
  PonFlowchartGraph,
  PonQuestionnaireInput
} from '@/types/pon-flowchart';
import { EmergencyOperationProcedure } from '@/types/emergency-management';

const STORAGE_PREFIX = 'agae_pon_flowcharts_v1_';

export function buildDefaultQuestionnaireForThreat(
  threatName: string,
  ponCode = 'PON-001',
  assemblyPoint = 'Punto de Encuentro Principal',
  evacuationRoute = 'Ruta principal señalizada hacia salida de emergencia'
): PonQuestionnaireInput {
  const txt = threatName.toLowerCase();

  if (txt.includes('incendio') || txt.includes('fuego') || txt.includes('explos')) {
    return {
      ponCode,
      threatName,
      activationCriteria: 'Detección de humo, llama, olor a quemado o activación de estación manual.',
      detectorRole: 'Testigo / Colaborador del Área',
      decision1Question: '¿Es un conato incipiente y es seguro intervenir con extintor?',
      controlResponsible: 'Brigada Contraincendios',
      controlActionTitle: 'Ataque inicial con extintor (Técnica TAPA)',
      controlActionDesc: 'Aplicar agente extintor a favor del viento y cortar energía/válvulas si es seguro.',
      evacuationRoute,
      assemblyPoint,
      evacuationResponsible: 'Líder de Evacuación',
      medicalCareDesc: 'Valorar lesionados por inhalación o quemaduras y activar traslado asistencial.',
      medicalResponsible: 'Brigada Primeros Auxilios',
      decision2Question: '¿El conato fue extinguido completamente sin riesgo de reignición?',
      recoveryActionDesc: 'Ventilar, verificar atmósfera segura, reponer extintores y autorizar retorno.',
      recoveryResponsible: 'Comandante de Incidente / SST',
      externalSupportEntity: 'Bomberos (119) / Línea 123'
    };
  }

  if (txt.includes('derrame') || txt.includes('químic') || txt.includes('fuga')) {
    return {
      ponCode,
      threatName,
      activationCriteria: 'Fuga, rotura de envase o derrame de sustancia química peligrosa.',
      detectorRole: 'Operario / Testigo del Área',
      decision1Question: '¿Sustancia identificada en FDS y es seguro contener con kit antiderrames?',
      controlResponsible: 'Brigada HazMat / SST',
      controlActionTitle: 'Contención y absorción con kit antiderrames',
      controlActionDesc: 'Usar EPP según FDS, acordonar a favor del viento y aplicar material absorbente.',
      evacuationRoute,
      assemblyPoint,
      evacuationResponsible: 'Líder de Evacuación',
      medicalCareDesc: 'Descontaminación en ducha/lavaojos y atención según ficha FDS.',
      medicalResponsible: 'Brigada Primeros Auxilios',
      decision2Question: '¿El derrame quedó contenido y sin vapores peligrosos?',
      recoveryActionDesc: 'Disponer residuos peligrosos (RESPEL), descontaminar área y documentar.',
      recoveryResponsible: 'Responsable Ambiental / SST',
      externalSupportEntity: 'Bomberos HazMat (119) / CISPROQUIM'
    };
  }

  if (txt.includes('sismo') || txt.includes('terremoto')) {
    return {
      ponCode,
      threatName,
      activationCriteria: 'Percepción de movimiento telúrico fuerte o alerta sísmica.',
      detectorRole: 'Todo el Personal',
      decision1Question: '¿Finalizó el movimiento sísmico y la ruta de salida está despejada?',
      controlResponsible: 'Brigada de Emergencias',
      controlActionTitle: 'Autoprotección en triángulo de vida',
      controlActionDesc: 'Alejarse de ventanas/estanterías y proteger cabeza y cuello hasta que cese el sismo.',
      evacuationRoute,
      assemblyPoint,
      evacuationResponsible: 'Líder de Evacuación',
      medicalCareDesc: 'Atender lesionados por caída de objetos y realizar triage en punto de encuentro.',
      medicalResponsible: 'Brigada Primeros Auxilios',
      decision2Question: '¿La estructura presenta condiciones seguras tras inspección visual?',
      recoveryActionDesc: 'Realizar censo nominal, inspeccionar redes eléctricas/gas y autorizar reingreso.',
      recoveryResponsible: 'Comandante de Incidente / SST',
      externalSupportEntity: 'Defensa Civil / Cruz Roja / 123'
    };
  }

  return {
    ponCode,
    threatName,
    activationCriteria: `Materialización o alerta temprana asociada a: ${threatName}.`,
    detectorRole: 'Colaborador / Testigo Inicial',
    decision1Question: `¿Es seguro controlar inicialmente "${threatName}" con recursos internos?`,
    controlResponsible: 'Brigada de Emergencias',
    controlActionTitle: 'Intervención y control inicial seguro',
    controlActionDesc: 'Aislar el área afectada, aplicar protocolo específico y proteger a las personas.',
    evacuationRoute,
    assemblyPoint,
    evacuationResponsible: 'Líder de Evacuación',
    medicalCareDesc: 'Brindar primeros auxilios y coordinar remisión médica si hay afectados.',
    medicalResponsible: 'Brigada Primeros Auxilios',
    decision2Question: '¿La situación quedó controlada y el área es segura?',
    recoveryActionDesc: 'Ejecutar censo nominal, verificar condiciones y autorizar retorno controlado.',
    recoveryResponsible: 'Comandante de Incidente / SST',
    externalSupportEntity: 'Línea Única de Emergencias 123 / ARL'
  };
}

export function buildDynamicPonFlowchart(input: PonQuestionnaireInput): PonFlowchartGraph {
  const nodes: PonFlowNode[] = [
    {
      id: 'n-start',
      type: 'START',
      title: `INICIO: ${input.threatName.toUpperCase()}`,
      description: input.activationCriteria,
      responsibleRole: input.detectorRole,
      routeCategory: 'DETECCION_ALERTA',
      order: 1,
      nextTargetId: 'n-alert'
    },
    {
      id: 'n-alert',
      type: 'ALERT',
      title: 'Detección y Alerta Temprana',
      description: `Dar aviso inmediato al Jefe de Brigada y activar alarma interna.`,
      responsibleRole: input.detectorRole,
      routeCategory: 'DETECCION_ALERTA',
      order: 2,
      nextTargetId: 'n-dec1'
    },
    {
      id: 'n-dec1',
      type: 'DECISION',
      title: input.decision1Question,
      description: 'Evaluación rápida de seguridad y capacidad de respuesta.',
      responsibleRole: input.controlResponsible,
      routeCategory: 'CONTROL',
      order: 3,
      yesTargetId: 'n-control',
      noTargetId: 'n-evac'
    },
    {
      id: 'n-control',
      type: 'ACTION',
      title: input.controlActionTitle,
      description: input.controlActionDesc,
      responsibleRole: input.controlResponsible,
      routeCategory: 'CONTROL',
      order: 4,
      nextTargetId: 'n-dec2'
    },
    {
      id: 'n-evac',
      type: 'ACTION',
      title: 'Evacuación Inmediata y Socorro Externo',
      description: `Evacuar por "${input.evacuationRoute}" hacia "${input.assemblyPoint}" y llamar a ${input.externalSupportEntity}.`,
      responsibleRole: input.evacuationResponsible,
      routeCategory: 'EVACUACION',
      order: 5,
      nextTargetId: 'n-med'
    },
    {
      id: 'n-dec2',
      type: 'DECISION',
      title: input.decision2Question,
      description: 'Verificación de estabilización y ausencia de riesgo residual.',
      responsibleRole: input.controlResponsible,
      routeCategory: 'CONTROL',
      order: 6,
      yesTargetId: 'n-recov',
      noTargetId: 'n-evac'
    },
    {
      id: 'n-med',
      type: 'ACTION',
      title: 'Atención Médica y Censo Nominal',
      description: input.medicalCareDesc,
      responsibleRole: input.medicalResponsible,
      routeCategory: 'ATENCION_MEDICA',
      order: 7,
      nextTargetId: 'n-end'
    },
    {
      id: 'n-recov',
      type: 'ACTION',
      title: 'Recuperación y Verificación Post-Evento',
      description: input.recoveryActionDesc,
      responsibleRole: input.recoveryResponsible,
      routeCategory: 'RECUPERACION',
      order: 8,
      nextTargetId: 'n-end'
    },
    {
      id: 'n-end',
      type: 'END',
      title: 'FIN: RETORNO SEGURO Y CIERRE PON',
      description: `Censo verificado en ${input.assemblyPoint}, reposición de equipos e investigación.`,
      responsibleRole: input.recoveryResponsible,
      routeCategory: 'RECUPERACION',
      order: 9
    }
  ];

  return {
    id: `flow-${input.ponCode}`,
    ponCode: input.ponCode,
    threatName: input.threatName,
    activationCriteria: input.activationCriteria,
    useSwimlanes: true,
    nodes,
    updatedAt: new Date().toISOString()
  };
}

export function buildFlowchartFromExistingPon(
  pon: EmergencyOperationProcedure,
  assemblyPoint?: string,
  evacuationRoute?: string
): PonFlowchartGraph {
  const saved = loadPonFlowchart(pon.code);
  if (saved && saved.nodes.length > 0) return saved;
  const q = buildDefaultQuestionnaireForThreat(
    pon.threatRef || pon.title,
    pon.code,
    assemblyPoint || 'Punto de Encuentro Principal',
    evacuationRoute || 'Ruta principal señalizada hacia salida de emergencia'
  );
  return buildDynamicPonFlowchart(q);
}

export function savePonFlowchart(ponCode: string, graph: PonFlowchartGraph): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${ponCode}`, JSON.stringify(graph));
  } catch {
    // ignore storage quota errors
  }
}

export function loadPonFlowchart(ponCode: string): PonFlowchartGraph | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${ponCode}`);
    return raw ? (JSON.parse(raw) as PonFlowchartGraph) : null;
  } catch {
    return null;
  }
}
