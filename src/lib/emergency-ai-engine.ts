// src/lib/emergency-ai-engine.ts
import {
  ThreatIdentificationItem,
  ThreatVulnerabilityMatrixItem,
  ThreatFrequencyRating,
  VulnerabilityLevelColor,
  OverallEmergencyRiskLevel,
  EmergencyOperationProcedure,
  EmergencyPonStep,
  BrigadeMember,
  EmergencyResourceItem,
  EvacuationRoutePlan
} from '@/types/emergency-management';

// ============================================================================
// 1. EXTENDED INTERFACES FOR ENHANCED 5.1 MODULE (DIAMOND, PON, DRILLS)
// ============================================================================

export interface VulnerabilitySubFactorScores {
  // Personas
  peopleOrganization: number; // 0.0 (Malo/No existe), 0.5 (Parcial), 1.0 (Bueno/Implementado)
  peopleTraining: number;
  peopleSafetyEquipment: number;
  // Recursos
  resourcesSupplies: number;
  resourcesBuilding: number;
  resourcesEquipment: number;
  // Sistemas y Procesos
  systemsServices: number;
  systemsBackup: number;
  systemsRecovery: number;
}

export interface EnhancedPonDetails {
  ponId: string;
  threatId?: string;
  threatName?: string;
  activationCriteria: string;
  responsibleRoles: { role: string; responsibility: string }[];
  requiredResources: string[];
  communicationProtocol: string;
  postEventActions: string[];
  approvedByName?: string;
  approvalStatus: 'BORRADOR_IA' | 'EN_REVISION' | 'APROBADO_VIGENTE';
  documentControlCode?: string;
  lastSyncedToDocControlAt?: string;
}

export interface DrillScriptItem {
  timeMark: string; // ej. "T+00:00", "T+00:30"
  phase: 'DETECCION' | 'ALARMA' | 'EVACUACION' | 'CONTEO_Y_RESCATE' | 'CIERRE';
  eventDescription: string;
  expectedAction: string;
  responsible: string;
}

export interface DrillEvaluationCriterion {
  id: string;
  criterion: string;
  weightPct: number;
  score: number; // 0 - 100
  observation: string;
}

export interface EnhancedDrillMetadata {
  drillId: string;
  executionState: 'PROGRAMADO' | 'EJECUTADO_EVALUADO';
  threatId?: string;
  threatName: string;
  ponCode?: string;
  objectives: string[];
  scriptSteps: DrillScriptItem[];
  assignedRoles: { role: string; personName: string; area: string }[];
  requiredResources: string[];
  evaluationCriteria: DrillEvaluationCriterion[];
  participatingBrigadeIds: string[];
  evidenceNotes: { id: string; title: string; type: 'FOTO' | 'ACTA' | 'LISTA_ASISTENCIA' | 'CRONOMETRO'; date: string; description: string }[];
  returnToNormalcyTime?: string;
  linkedPlanActivityId?: string;
  linkedCalendarEventId?: string;
}

// ============================================================================
// 2. CÁLCULO NORMATIVO DEL DIAMANTE DE RIESGO (METODOLOGÍA DE COLORES)
// ============================================================================

export function scoreToVulnerabilityColor(totalDimensionScore: number): VulnerabilityLevelColor {
  // En la Metodología de Colores colombiana (UNGRD / DPAE):
  // Cada dimensión suma 3 subfactores calificados entre 0.0 (Bueno/Baja vulnerabilidad) o en escala inversa:
  // Aquí usamos la convención clara para el usuario:
  // Puntaje de vulnerabilidad por subfactor: 1.0 = Baja vulnerabilidad (Bueno), 0.5 = Media (Regular), 0.0 = Alta vulnerabilidad (Malo)
  // Suma de 3 subfactores (0.0 a 3.0):
  // 2.1 a 3.0 -> VERDE_BUENO (Vulnerabilidad Baja)
  // 1.1 a 2.0 -> AMARILLO_REGULAR (Vulnerabilidad Media)
  // 0.0 a 1.0 -> ROJO_MALO (Vulnerabilidad Alta)
  if (totalDimensionScore >= 2.1) return 'VERDE_BUENO';
  if (totalDimensionScore >= 1.1) return 'AMARILLO_REGULAR';
  return 'ROJO_MALO';
}

export function getThreatRatingColor(rating: ThreatFrequencyRating): {
  bgHex: string;
  textHex: string;
  strokeHex: string;
  colorName: 'VERDE' | 'AMARILLO' | 'ROJO';
  label: string;
} {
  switch (rating) {
    case 'POSIBLE':
      return {
        bgHex: '#10b981',
        textHex: '#ffffff',
        strokeHex: '#047857',
        colorName: 'VERDE',
        label: 'Posible (Verde)'
      };
    case 'PROBABLE':
      return {
        bgHex: '#f59e0b',
        textHex: '#ffffff',
        strokeHex: '#b45309',
        colorName: 'AMARILLO',
        label: 'Probable (Amarillo)'
      };
    case 'INMINENTE':
      return {
        bgHex: '#e11d48',
        textHex: '#ffffff',
        strokeHex: '#9f1239',
        colorName: 'ROJO',
        label: 'Inminente (Rojo)'
      };
  }
}

export function getVulnerabilityColorHex(color: VulnerabilityLevelColor): {
  bgHex: string;
  textHex: string;
  strokeHex: string;
  shortLabel: string;
} {
  switch (color) {
    case 'VERDE_BUENO':
      return { bgHex: '#10b981', textHex: '#ffffff', strokeHex: '#047857', shortLabel: 'Baja (V)' };
    case 'AMARILLO_REGULAR':
      return { bgHex: '#f59e0b', textHex: '#ffffff', strokeHex: '#b45309', shortLabel: 'Media (A)' };
    case 'ROJO_MALO':
      return { bgHex: '#e11d48', textHex: '#ffffff', strokeHex: '#9f1239', shortLabel: 'Alta (R)' };
  }
}

export function calculateDiamondRiskResult(
  threatRating: ThreatFrequencyRating,
  vulnPeople: VulnerabilityLevelColor,
  vulnResources: VulnerabilityLevelColor,
  vulnSystems: VulnerabilityLevelColor,
  threatName: string
): {
  diamondColorSummary: string;
  overallRiskLevel: OverallEmergencyRiskLevel;
  requiredActionSummary: string;
} {
  const threatColor =
    threatRating === 'INMINENTE'
      ? 'ROJO_MALO'
      : threatRating === 'PROBABLE'
        ? 'AMARILLO_REGULAR'
        : 'VERDE_BUENO';

  const allFour = [threatColor, vulnPeople, vulnResources, vulnSystems];
  const reds = allFour.filter(c => c === 'ROJO_MALO').length;
  const yellows = allFour.filter(c => c === 'AMARILLO_REGULAR').length;
  const greens = allFour.filter(c => c === 'VERDE_BUENO').length;

  // Regla oficial de la Metodología de Colores (4 rombos):
  // - 3 o 4 Rojos, o (1-2 Rojos + 2-3 Amarillos) => ALTO
  // - 1 a 2 Rojos (con Verdes), o 2 a 4 Amarillos => MEDIO
  // - 0 Rojos y máximo 1 Amarillo (3-4 Verdes) => BAJO
  let overallRiskLevel: OverallEmergencyRiskLevel = 'BAJO';
  if (reds >= 3 || (reds >= 1 && reds + yellows >= 3)) {
    overallRiskLevel = 'ALTO';
  } else if (reds >= 1 || yellows >= 2) {
    overallRiskLevel = 'MEDIO';
  } else {
    overallRiskLevel = 'BAJO';
  }

  const parts: string[] = [];
  if (reds > 0) parts.push(`${reds} Rojo${reds > 1 ? 's' : ''}`);
  if (yellows > 0) parts.push(`${yellows} Amarillo${yellows > 1 ? 's' : ''}`);
  if (greens > 0) parts.push(`${greens} Verde${greens > 1 ? 's' : ''}`);
  const diamondColorSummary = parts.join(', ');

  const requiredActionSummary =
    overallRiskLevel === 'ALTO'
      ? `Prioridad Crítica: Estructurar e implementar PON inmediato para "${threatName}", dotar recursos específicos y programar simulacro prioritario.`
      : overallRiskLevel === 'MEDIO'
        ? `Prioridad Media: Establecer PON preventivo y operativo para "${threatName}", capacitar brigada y verificar recursos existentes.`
        : `Prioridad Baja: Mantener controles preventivos, inspección periódica y socialización básica frente a "${threatName}".`;

  return {
    diamondColorSummary,
    overallRiskLevel,
    requiredActionSummary
  };
}

// ============================================================================
// 3. GENERADOR IA CONTEXTUAL DE PROCEDIMIENTOS OPERATIVOS NORMALIZADOS (PON)
// ============================================================================

export function generateContextualPonFromThreat(params: {
  threat: ThreatIdentificationItem;
  vulnItem?: ThreatVulnerabilityMatrixItem;
  existingPonsCount: number;
  brigadeMembers: BrigadeMember[];
  resources: EmergencyResourceItem[];
  evacuationPlans: EvacuationRoutePlan[];
  companyName: string;
}): {
  pon: Omit<EmergencyOperationProcedure, 'id'>;
  enhanced: Omit<EnhancedPonDetails, 'ponId'>;
} {
  const { threat, vulnItem, existingPonsCount, brigadeMembers, resources, evacuationPlans } = params;
  const nameLower = `${threat.name} ${threat.description}`.toLowerCase();

  const mainRoute = evacuationPlans[0]?.primaryRouteDescription || 'Ruta principal señalizada hacia salida de emergencia';
  const assemblyPoint = evacuationPlans[0]?.assemblyPointName || 'Punto de Encuentro Principal';
  const brigadeChief =
    brigadeMembers.find(b => b.brigadeRole === 'JEFE_DE_BRIGADA')?.fullName || 'Jefe de Brigada de Emergencias';
  const fireLeader =
    brigadeMembers.find(b => b.brigadeRole === 'LIDER_CONTRAINCENDIOS')?.fullName || 'Brigadista Contraincendios';
  const firstAidLeader =
    brigadeMembers.find(b => b.brigadeRole === 'LIDER_PRIMEROS_AUXILIOS')?.fullName || 'Brigadista de Primeros Auxilios';
  const evacLeader =
    brigadeMembers.find(b => b.brigadeRole === 'LIDER_EVACUACION_Y_RESCATE')?.fullName || 'Líder de Evacuación';

  const availableResources = resources
    .filter(r => r.operationalStatus === 'OPERATIVO_CONFORME')
    .map(r => `${r.code} (${r.type.replace(/_/g, ' ')} en ${r.location})`);

  const codePrefix =
    nameLower.includes('incendio') || nameLower.includes('fuego') || nameLower.includes('corto')
      ? 'INC'
      : nameLower.includes('sismo') || nameLower.includes('terremoto') || nameLower.includes('estructural')
        ? 'SIS'
        : nameLower.includes('quimic') || nameLower.includes('fuga') || nameLower.includes('derrame') || nameLower.includes('gas')
          ? 'MAT'
          : nameLower.includes('inund') || nameLower.includes('lluvia') || nameLower.includes('vendaval')
            ? 'HID'
            : nameLower.includes('robo') || nameLower.includes('atraco') || nameLower.includes('orden') || nameLower.includes('terror')
              ? 'SOC'
              : nameLower.includes('medic') || nameLower.includes('accidente') || nameLower.includes('atrapamiento')
                ? 'MED'
                : 'EME';

  const code = `PON-${codePrefix}-${String(existingPonsCount + 1).padStart(3, '0')}`;

  let activationCriteria = '';
  let steps: EmergencyPonStep[] = [];
  let requiredResources: string[] = [];
  let communicationProtocol = '';
  let postEventActions: string[] = [];

  if (codePrefix === 'INC') {
    activationCriteria = `Activación inmediata ante detección de humo, olor a quemado, chisporroteo eléctrico, activación de detector de humo o conato de incendio relacionado con "${threat.name}".`;
    requiredResources =
      availableResources.length > 0
        ? availableResources
        : [
            'Extintores portátiles Multipropósito ABC / Solkaflam / CO2 según clase de fuego',
            'Botiquín de Primeros Auxilios tipo B y Camilla rígida',
            'Sistema de alarma sonora/estroboscópica y radios de comunicación'
          ];
    steps = [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: 'Inspección de Fuentes de Ignición y Equipos Contraincendios',
        instruction: `Verificar mensualmente presión, sello y acceso libre a extintores (NTC 2885), estado de instalaciones eléctricas y ausencia de materiales inflamables cerca de fuentes de calor (${threat.name}).`,
        responsibleRole: `Responsable SG-SST y ${fireLeader}`
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Detección, Alerta Interna y Corte de Suministros',
        instruction: `Quien detecte el conato da aviso inmediato a la Brigada, activa el pulsador de alarma y, si es seguro, desenergiza el tablero eléctrico o cierra válvulas de suministro del área afectada.`,
        responsibleRole: `Testigo inicial / ${brigadeChief}`
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Ataque Inicial del Conato (Primeros 2 Minutos)',
        instruction: `Intervenir únicamente si es un fuego incipiente usando el extintor apropiado a favor del viento (Técnica TAPA: Tirar pasador, Apuntar a la base, Presionar manija, Abanicar). Si el fuego supera la capacidad, retirarse sin dar la espalda.`,
        responsibleRole: `Brigada Contraincendios (${fireLeader})`
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 4,
        actionTitle: 'Evacuación Total y Llamado a Bomberos (Línea 119)',
        instruction: `Evacuar el personal por "${mainRoute}" hacia "${assemblyPoint}" gateando si hay presencia de humo. Solicitar apoyo inmediato al Cuerpo Oficial de Bomberos.`,
        responsibleRole: `Líder de Evacuación (${evacLeader})`
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 5,
        actionTitle: 'Censo en Punto de Encuentro, Atención de Lesionados y Recarga',
        instruction: `Verificar listado de personal y visitantes, brindar primeros auxilios por inhalación o quemaduras, acordonar la zona hasta dictamen de Bomberos y enviar extintores utilizados a recarga inmediata.`,
        responsibleRole: `${brigadeChief} y ${firstAidLeader}`
      }
    ];
    communicationProtocol = `1. Alerta voz a voz y activación de sirena de emergencia → 2. Reporte radial al Jefe de Brigada (${brigadeChief}) → 3. Llamada externa inmediata a Bomberos (119) y Línea de Emergencias (123) indicando dirección exacta y tipo de material en combustión.`;
    postEventActions = [
      'Realizar censo nominal de trabajadores, contratistas y visitantes en el Punto de Encuentro.',
      'Prohibir el reingreso hasta que el Cuerpo de Bomberos y el Jefe de Brigada certifiquen ausencia de gases tóxicos y riesgo de reignición.',
      'Reponer y recargar inmediatamente los extintores descargados e investigar las causas del evento en el módulo ATEL / ACPM.'
    ];
  } else if (codePrefix === 'SIS') {
    activationCriteria = `Activación inmediata al percibir movimiento telúrico (sismo), vibración estructural anormal o crujido de elementos constructivos asociados a "${threat.name}".`;
    requiredResources =
      availableResources.length > 0
        ? availableResources
        : [
            'Camilla rígida con inmovilizadores cervicales y botiquín portátil',
            'Megáfono / Silbatos de brigada y chalecos reflectivos',
            'Linternas recargables e iluminación de emergencia en rutas'
          ];
    steps = [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: 'Aseguramiento de Elementos No Estructurales y Rutas Libres',
        instruction: `Anclar estanterías, luminarias, gabinetes y equipos pesados; mantener despejadas las salidas de emergencia y verificar señalización fotoluminiscente.`,
        responsibleRole: `Responsable SG-SST y Mantenimiento`
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Autoprotección Durante el Sismo (Agacharse, Cubrirse y Sujetarse)',
        instruction: `Conservar la calma, suspender actividades operativas, apagar maquinaria si está al alcance, alejarse de ventanales y estanterías altas y ubicarse en zonas seguras estructurales. NO correr durante el movimiento.`,
        responsibleRole: 'Todos los trabajadores y Brigada'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Corte Preventivo de Energías y Evacuación Post-Sismo',
        instruction: `Apenas cese el movimiento principal, cortar energía eléctrica y gas, activar señal de evacuación y dirigir al personal por "${mainRoute}" hacia "${assemblyPoint}" atentos a caída de objetos por réplicas.`,
        responsibleRole: `Líder de Evacuación (${evacLeader})`
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 4,
        actionTitle: 'Censo, Triaje de Primeros Auxilios y Evaluación Estructural',
        instruction: `Realizar conteo de ocupantes en "${assemblyPoint}", atender lesionados en el puesto de primeros auxilios e inspeccionar grietas, columnas, cubiertas y redes antes de autorizar cualquier reingreso.`,
        responsibleRole: `${brigadeChief} y ${firstAidLeader}`
      }
    ];
    communicationProtocol = `1. Durante el sismo: directrices por megáfono/silbato de los brigadistas de área → 2. Post-sismo: reporte de novedades de cada líder de área al Jefe de Brigada (${brigadeChief}) → 3. En caso de atrapados o colapso: contacto inmediato con Defensa Civil (144), Bomberos (119) y 123.`;
    postEventActions = [
      'Permanecer en el Punto de Encuentro ante posibles réplicas sísmicas.',
      'Inspeccionar visualmente columnas, vigas, muros, techos y tuberías antes de reconectar servicios.',
      'Si se detectan fisuras estructurales, clausurar el área y solicitar concepto de ingeniería estructural.'
    ];
  } else if (codePrefix === 'MAT') {
    activationCriteria = `Activación inmediata ante derrame de sustancias químicas, fuga de gases/vapores, rotura de envases o reacción peligrosa asociada a "${threat.name}".`;
    requiredResources = [
      'Kit de control de derrames (paños absorbentes, barreras, pala antichispa, bolsas rojas)',
      'Fichas de Datos de Seguridad (FDS / SGA) y EPP específico (respirador, guantes de nitrilo/neopreno, monogafas)',
      ...(availableResources.slice(0, 2))
    ];
    steps = [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: 'Verificación de Etiquetado SGA, FDS y Diques de Contención',
        instruction: `Mantener las Fichas de Datos de Seguridad (FDS) accesibles, envases rotulados bajo Sistema Globalmente Armonizado (SGA) y kit antiderrames completo en el área.`,
        responsibleRole: 'Responsable SG-SST y Almacén/Operaciones'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Aislamiento del Área, Ventilación y Consulta de la FDS (Sección 6)',
        instruction: `Aislar el perímetro en dirección contraria al viento, eliminar toda fuente de ignición, consultar la FDS del producto involucrado y colocarse el EPP específico antes de acercarse.`,
        responsibleRole: `Brigada de Emergencias (${brigadeChief})`
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Contención del Derrame o Corte de Fuente de Fuga',
        instruction: `Cerrar la válvula o contener el líquido con barreras absorbentes evitando que alcance sifones o alcantarillado. Si el evento supera la capacidad interna, evacuar hacia "${assemblyPoint}".`,
        responsibleRole: `Brigadistas entrenados (${fireLeader})`
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 4,
        actionTitle: 'Descontaminación, Disposición de Residuos y Atención Médica',
        instruction: `En caso de contacto ocular o dérmico, lavar en ducha/lavaojos durante 15 minutos y trasladar con copia de la FDS. Recoger el material contaminado para disposición controlada.`,
        responsibleRole: `${firstAidLeader} y Líder SG-SST`
      }
    ];
    communicationProtocol = `1. Alerta inmediata al supervisor de área y Jefe de Brigada (${brigadeChief}) → 2. Identificación del producto químico y lectura de FDS → 3. En caso de vapores tóxicos o emergencia mayor: llamada a CISPROQUIM (018000 916012) y Bomberos (119).`;
    postEventActions = [
      'Ventilar completamente la zona afectada antes de retomar actividades.',
      'Reponer los elementos utilizados del kit antiderrames.',
      'Registrar la trazabilidad del incidente ambiental/SST y abrir plan de acción en ACPM.'
    ];
  } else {
    activationCriteria = `Activación inmediata al presentarse condiciones anormales, alerta temprana o materialización del escenario "${threat.name}" (${threat.origin} - ${threat.internalOrExternal}).`;
    requiredResources =
      availableResources.length > 0
        ? availableResources
        : [
            'Botiquín de primeros auxilios, camilla de emergencia y señalización perimetral',
            'Sistema de alarma y directorio de emergencias actualizado',
            'Equipos de protección personal de la Brigada de Emergencias'
          ];
    steps = [
      {
        phase: 'ANTES_PREVENCION',
        actionOrder: 1,
        actionTitle: `Controles Preventivos y Monitoreo de "${threat.name}"`,
        instruction: `Ejecutar las inspecciones preventivas sobre las condiciones asociadas a "${threat.description}" y socializar las rutas de evacuación con todo el personal.`,
        responsibleRole: 'Responsable SG-SST y Jefes de Área'
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 2,
        actionTitle: 'Notificación Inmediata, Puesta a Salvo y Activación de Brigada',
        instruction: `Suspender la tarea expuesta, asegurar equipos críticos y notificar de inmediato al Jefe de Brigada (${brigadeChief}) para activar el protocolo de control del escenario.`,
        responsibleRole: `Trabajadores del área y ${brigadeChief}`
      },
      {
        phase: 'DURANTE_RESPUESTA',
        actionOrder: 3,
        actionTitle: 'Evacuación o Refugio Protegido según Escenario',
        instruction: `Movilizar de forma ordenada al personal por "${mainRoute}" hacia "${assemblyPoint}" (o mantener refugio interno seguro si la amenaza es externa de orden público).`,
        responsibleRole: `Líder de Evacuación (${evacLeader})`
      },
      {
        phase: 'DESPUES_RECUPERACION',
        actionOrder: 4,
        actionTitle: 'Verificación de Integridad, Primeros Auxilios y Retorno Seguro',
        instruction: `Efectuar el llamado a lista en "${assemblyPoint}", brindar atención primaria a afectados e inspeccionar las instalaciones antes de autorizar la reanudación de labores.`,
        responsibleRole: `${brigadeChief} y ${firstAidLeader}`
      }
    ];
    communicationProtocol = `1. Aviso inmediato al Jefe de Brigada (${brigadeChief}) y Líder SG-SST → 2. Activación de alarma interna o perifoneo según el tipo de amenaza → 3. Comunicación con organismos de socorro externos (Línea 123, Policía, Bomberos 119, ARL).`;
    postEventActions = [
      'Realizar censo completo del personal e identificar posibles lesionados o ausentes.',
      'Verificar condiciones de seguridad locativa y operativa antes de autorizar el retorno.',
      'Documentar el evento e implementar acciones correctivas y preventivas en el módulo ACPM.'
    ];
  }

  const today = new Date().toISOString().substring(0, 10);

  return {
    pon: {
      code,
      title: `PON para ${threat.name}`,
      threatRef: `${threat.code} (${threat.name} - Nivel ${vulnItem?.overallRiskLevel || 'MEDIO'})`,
      version: '01',
      approvedDate: today,
      steps,
      emergencyContacts: [
        { entity: 'Línea Única de Emergencias', phone: '123' },
        { entity: 'Cuerpo Oficial de Bomberos', phone: '119' },
        { entity: 'Cruz Roja Colombiana', phone: '132' },
        { entity: 'Defensa Civil Colombiana', phone: '144' },
        { entity: 'Línea de Atención ARL / Urgencias', phone: '018000-111-170' }
      ],
      status: 'EN_REVISION'
    },
    enhanced: {
      threatId: threat.id,
      threatName: threat.name,
      activationCriteria,
      responsibleRoles: [
        { role: 'Comandante de Incidente / Jefe de Brigada', responsibility: `${brigadeChief}: toma de decisiones, activación del PON y enlace con socorro externo.` },
        { role: 'Brigada de Evacuación y Rescate', responsibility: `${evacLeader}: guía por rutas de salida, barrido de áreas y censo en ${assemblyPoint}.` },
        { role: 'Brigada Contraincendios y Control', responsibility: `${fireLeader}: corte de fluidos/energía e intervención inicial segura con equipos disponibles.` },
        { role: 'Brigada de Primeros Auxilios', responsibility: `${firstAidLeader}: triaje, estabilización primaria y coordinación de traslado asistencial.` }
      ],
      requiredResources,
      communicationProtocol,
      postEventActions,
      approvalStatus: 'BORRADOR_IA',
      documentControlCode: code
    }
  };
}

// ============================================================================
// 4. GENERADOR IA DE GUION, OBJETIVOS, ROLES Y CRITERIOS DE SIMULACRO
// ============================================================================

export function generateAiDrillPlan(params: {
  threat?: ThreatIdentificationItem;
  pon?: EmergencyOperationProcedure;
  headquarters: string;
  customScenarioText?: string;
  brigadeMembers: BrigadeMember[];
  resources: EmergencyResourceItem[];
  evacuationPlans: EvacuationRoutePlan[];
  sstLeaderName: string;
  copasstObserverName: string;
}): {
  simulatedScenario: string;
  objectives: string[];
  scriptSteps: DrillScriptItem[];
  assignedRoles: { role: string; personName: string; area: string }[];
  requiredResources: string[];
  evaluationCriteria: DrillEvaluationCriterion[];
} {
  const {
    threat,
    pon,
    headquarters,
    customScenarioText,
    brigadeMembers,
    resources,
    evacuationPlans,
    sstLeaderName,
    copasstObserverName
  } = params;

  const threatLabel = threat ? `${threat.name} (${threat.code})` : 'Emergencia Integral de Evacuación';
  const sitePlan =
    evacuationPlans.find(p => (p.headquartersOrSite || '').toLowerCase().includes(headquarters.toLowerCase())) ||
    evacuationPlans[0];
  const assemblyPoint = sitePlan?.assemblyPointName || 'Punto de Encuentro Principal';
  const routeDesc = sitePlan?.primaryRouteDescription || 'Ruta de evacuación señalizada hacia el exterior';

  const simulatedScenario =
    customScenarioText && customScenarioText.trim().length > 10
      ? customScenarioText.trim()
      : `Simulacro operativo en ${headquarters} basado en la amenaza identificada "${threatLabel}"${
          pon ? ` aplicando el procedimiento ${pon.code} (${pon.title})` : ''
        }. Se simula activación de alarma, respuesta de la Brigada de Emergencias, evacuación por "${routeDesc}" y censo general en "${assemblyPoint}".`;

  const objectives = [
    `Evaluar la eficacia operativa del ${pon ? `${pon.code} (${pon.title})` : `protocolo de respuesta ante ${threatLabel}`} en ${headquarters}.`,
    `Medir los tiempos reales de detección, activación de alarma, salida total y consolidación del censo en "${assemblyPoint}".`,
    'Verificar la capacidad de liderazgo, comunicación y coordinación de la Brigada de Emergencias en situación simulada.',
    'Identificar oportunidades de mejora en rutas de evacuación, sistemas de alarma y comportamiento de los ocupantes para seguimiento en ACPM.'
  ];

  const chief =
    brigadeMembers.find(b => b.brigadeRole === 'JEFE_DE_BRIGADA')?.fullName || sstLeaderName || 'Jefe de Brigada';
  const evacLeader =
    brigadeMembers.find(b => b.brigadeRole === 'LIDER_EVACUACION_Y_RESCATE')?.fullName ||
    brigadeMembers[0]?.fullName ||
    'Líder de Evacuación';
  const firstAidLeader =
    brigadeMembers.find(b => b.brigadeRole === 'LIDER_PRIMEROS_AUXILIOS')?.fullName ||
    brigadeMembers[1]?.fullName ||
    'Líder de Primeros Auxilios';
  const fireLeader =
    brigadeMembers.find(b => b.brigadeRole === 'LIDER_CONTRAINCENDIOS')?.fullName ||
    brigadeMembers[2]?.fullName ||
    'Líder Contraincendios';

  const scriptSteps: DrillScriptItem[] = [
    {
      timeMark: 'T+00:00',
      phase: 'DETECCION',
      eventDescription: `Inicio del escenario simulado: materialización de "${threatLabel}" en área operativa de ${headquarters}.`,
      expectedAction: 'Identificación inmediata del evento, aviso al Jefe de Brigada y verificación rápida del área.',
      responsible: chief
    },
    {
      timeMark: 'T+00:30',
      phase: 'ALARMA',
      eventDescription: 'Activación de la señal de alerta y alarma general de evacuación.',
      expectedAction: 'Corte simulado de energía/máquinas, colocación de distintivos de brigada y orden de salida.',
      responsible: `${chief} / ${fireLeader}`
    },
    {
      timeMark: 'T+01:00',
      phase: 'EVACUACION',
      eventDescription: `Desplazamiento del personal por "${routeDesc}" hacia "${assemblyPoint}".`,
      expectedAction: 'Guía del personal en fila india sin correr, barrido de baños/oficinas y apoyo a visitantes o lesionados simulados.',
      responsible: evacLeader
    },
    {
      timeMark: 'T+03:30',
      phase: 'CONTEO_Y_RESCATE',
      eventDescription: `Llegada del último ocupante a "${assemblyPoint}", instalación de ACV (Área de Concentración de Víctimas) y llamado a lista.`,
      expectedAction: 'Censo nominal por áreas, atención del paciente simulado en camilla y reporte de novedades al Comandante del Incidente.',
      responsible: `${evacLeader} / ${firstAidLeader}`
    },
    {
      timeMark: 'T+06:00',
      phase: 'CIERRE',
      eventDescription: 'Inspección simulada de instalaciones, declaración de fin del ejercicio y retroalimentación en caliente.',
      expectedAction: 'Socialización de tiempos cronometrados con observadores COPASST y retorno ordenado a los puestos de trabajo.',
      responsible: `${sstLeaderName} / ${copasstObserverName}`
    }
  ];

  const assignedRoles = [
    { role: 'Director del Simulacro / Líder SG-SST', personName: sstLeaderName || 'Responsable SG-SST', area: headquarters },
    { role: 'Comandante de Incidente / Jefe de Brigada', personName: chief, area: headquarters },
    { role: 'Coordinador de Evacuación y Censo', personName: evacLeader, area: 'Rutas y Punto de Encuentro' },
    { role: 'Líder de Primeros Auxilios y Triaje', personName: firstAidLeader, area: 'Puesto de Atención Médica' },
    { role: 'Líder de Control del Escenario / Contraincendios', personName: fireLeader, area: 'Zona Cero Simulada' },
    { role: 'Observador y Cronometrador COPASST', personName: copasstObserverName || 'Representante COPASST', area: assemblyPoint }
  ];

  const requiredResources =
    resources.length > 0
      ? resources.slice(0, 5).map(r => `${r.code} - ${r.type.replace(/_/g, ' ')} (${r.location})`)
      : [
          'Sistema de alarma / sirena o megáfono de evacuación',
          'Chalecos reflectivos, paletas PARE/SIGA y silbatos de brigada',
          'Botiquín portátil de primeros auxilios y camilla rígida con inmovilizador',
          'Listados actualizados de personal y formato de cronometraje'
        ];

  const evaluationCriteria: DrillEvaluationCriterion[] = [
    {
      id: 'crit-1',
      criterion: 'Audibilidad y eficacia del sistema de alarma y comunicación de emergencia',
      weightPct: 25,
      score: 90,
      observation: 'Verificar cobertura acústica/visual en todas las áreas operativas y administrativas.'
    },
    {
      id: 'crit-2',
      criterion: 'Desempeño, liderazgo y tiempos de respuesta de la Brigada de Emergencias',
      weightPct: 25,
      score: 95,
      observation: 'Evaluar uso de distintivos, barrido de áreas, control del escenario y atención primaria.'
    },
    {
      id: 'crit-3',
      criterion: 'Condición, despeje y señalización de las rutas de evacuación y salidas',
      weightPct: 25,
      score: 95,
      observation: 'Confirmar ausencia de obstáculos y fluidez del desplazamiento dentro del tiempo meta.'
    },
    {
      id: 'crit-4',
      criterion: 'Organización, disciplina y censo completo en el Punto de Encuentro',
      weightPct: 25,
      score: 92,
      observation: 'Evaluar comportamiento de los participantes y exactitud del conteo final.'
    }
  ];

  return {
    simulatedScenario,
    objectives,
    scriptSteps,
    assignedRoles,
    requiredResources,
    evaluationCriteria
  };
}

// ============================================================================
// 5. MOTOR DE CUMPLIMIENTO REAL DEL ESTÁNDAR 5.1 (SIN 100% AUTOMÁTICO)
// ============================================================================

export function calculateEmergencyModuleCompliance(params: {
  threatsCount: number;
  vulnMatrixCount: number;
  approvedPonsCount: number;
  totalPonsCount: number;
  activeBrigadeCount: number;
  operationalResourcesCount: number;
  evaluatedDrillsCount: number;
}): {
  percentage: number;
  statusLabel: string;
  badgeColorClass: string;
  missingItems: string[];
} {
  const {
    threatsCount,
    vulnMatrixCount,
    approvedPonsCount,
    totalPonsCount,
    activeBrigadeCount,
    operationalResourcesCount,
    evaluatedDrillsCount
  } = params;

  let points = 0;
  const missingItems: string[] = [];

  // 1. Matriz de amenazas y vulnerabilidad con Diamante de Riesgo (20%)
  if (threatsCount > 0 && vulnMatrixCount > 0) {
    points += 20;
  } else {
    missingItems.push('Identificar amenazas y evaluar el Diamante de Riesgo (5.1.1)');
  }

  // 2. PON vigentes aprobados orientados por las amenazas (20%)
  if (approvedPonsCount > 0) {
    points += 20;
  } else if (totalPonsCount > 0) {
    points += 10;
    missingItems.push('Validar y aprobar los PON en revisión (5.1.1)');
  } else {
    missingItems.push('Diseñar y aprobar los PON según amenazas identificadas (5.1.1)');
  }

  // 3. Brigada de emergencias conformada (20%)
  if (activeBrigadeCount > 0) {
    points += 20;
  } else {
    missingItems.push('Conformar y vincular brigadistas desde la nómina de trabajadores (5.1.2)');
  }

  // 4. Equipos y recursos de emergencia operativos (20%)
  if (operationalResourcesCount > 0) {
    points += 20;
  } else {
    missingItems.push('Registrar o sincronizar equipos de emergencia operativos (5.1.2)');
  }

  // 5. Simulacro anual ejecutado y evaluado (20%)
  if (evaluatedDrillsCount > 0) {
    points += 20;
  } else {
    missingItems.push('Ejecutar y evaluar al menos un simulacro anual de emergencia (5.1.3)');
  }

  const badgeColorClass =
    points === 100
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : points >= 60
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-slate-100 text-slate-700 border-slate-300';

  const statusLabel =
    points === 100
      ? 'CUMPLE 100% VERIFICADO'
      : points === 0
        ? '0% • PENDIENTE DE IMPLEMENTACIÓN'
        : `AVANCE REAL: ${points}%`;

  return {
    percentage: points,
    statusLabel,
    badgeColorClass,
    missingItems
  };
}

