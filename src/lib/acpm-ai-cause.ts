/**
 * Motor Asistente de IA HSEQ para Síntesis de Análisis de Causa Raíz
 * Basado directamente en el análisis de la acción que se está ejecutando/cerrando,
 * el hallazgo de origen y el expediente de investigación ATEL vinculado.
 * Cumplimiento: Decreto 1072 de 2015 (Art. 2.2.4.6.33), Resolución 1401 de 2007,
 * Resolución 0312 de 2019 e ISO 45001:2018 (Cláusula 10.2).
 */

import { AcpmAction, Finding, AtelRecord } from '@/types';

export interface AcpmAiAnalysisContext {
  atelRecord?: AtelRecord | null;
  actionToClose?: string;
  immediateAction?: string;
  verificationNotes?: string;
  customFocus?: string;
}

export interface WhysAnalysisResult {
  why1: string;
  why2: string;
  why3: string;
  why4: string;
  why5: string;
  rootCauseConclusion: string;
  causesList: string[];
  suggestedCorrectiveAction?: string;
}

export interface IshikawaAnalysisResult {
  manpower: string[];
  machinery: string[];
  methods: string[];
  materials: string[];
  environment: string[];
  measurement: string[];
  rootCauseConclusion: string;
}

const GENERIC_CORRECTIVE_PHRASES = [
  'implementacion de controles de ingenieria y actualizacion de procedimientos estandarizados',
  'implementar control correctivo de fondo, documentar leccion aprendida y evitar recurrencia',
  'implementar control definitivo para evitar recurrencia',
  'por definir',
  'pendiente'
];

const GENERIC_IMMEDIATE_PHRASES = [
  'atencion medica prioritaria y aseguramiento preventivo del area para evitar recurrencia',
  'asegurar el area o proceso involucrado',
  'mitigacion y aseguramiento del area o proceso involucrado'
];

const GENERIC_ROOT_CAUSE_PHRASES = [
  'falla en barreras de proteccion de ingenieria o procedimientos de control en sitio',
  'pendiente de profundizar en investigacion por el equipo tecnico',
  'en proceso de formulacion por el responsable asignado',
  'pendiente de analisis detallado por equipo investigador',
  'equipos, maquinaria o instalaciones en los puestos de trabajo operativos operaban con el programa de mantenimiento preventivo vencido'
];

/**
 * Normaliza el texto eliminando tildes y corrigiendo errores ortográficos frecuentes en campo.
 */
export function normalizeFindingText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/inpecci[oó]n|inpeccion|inpecciones|ispeccion|ispecciones/g, 'inspeccion')
    .replace(/mantenimineto|mantenimento/g, 'mantenimiento')
    .replace(/copast/g, 'copasst')
    .replace(/capacitacion|capacitaciones|inducion|induciones/g, m => (m.includes('induc') ? 'induccion' : 'capacitacion'))
    .replace(/extintores/g, 'extintor')
    .replace(/botiquines/g, 'botiquin')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanFindingTitle(rawTitle: string): string {
  if (!rawTitle) return 'Desviación identificada en el proceso';
  let trimmed = rawTitle
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/^Gestión de acción para:\s*/i, '')
    .replace(/^Gestión de acción:\s*/i, '')
    .replace(/^Acción:\s*/i, '');
  // Limpiar sufijos de rol del reportante heredados
  trimmed = trimmed.replace(/\s*\(Responsable del SG-SST[^)]*\)/gi, '').trim();
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 8) {
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
  }
  return trimmed;
}

export function isGenericMaintenanceWhy(why1?: string | null): boolean {
  if (!why1) return false;
  const n = normalizeFindingText(why1);
  return n.includes('operaban con el programa de mantenimiento preventivo vencido');
}

function isGenericCorrectiveText(text?: string | null): boolean {
  if (!text || !text.trim()) return true;
  const n = normalizeFindingText(text).replace(/[.;,:]/g, '').trim();
  return GENERIC_CORRECTIVE_PHRASES.some(p => n === p || n.includes(p));
}

function isGenericImmediateText(text?: string | null): boolean {
  if (!text || !text.trim()) return true;
  const n = normalizeFindingText(text).replace(/[.;,:]/g, '').trim();
  return GENERIC_IMMEDIATE_PHRASES.some(p => n === p || n.includes(p));
}

function isGenericRootCauseText(text?: string | null): boolean {
  if (!text || !text.trim()) return true;
  const n = normalizeFindingText(text).replace(/[.;,:]/g, '').trim();
  return GENERIC_ROOT_CAUSE_PHRASES.some(p => n.includes(p));
}

function extractTimeframe(text: string): string | null {
  const norm = normalizeFindingText(text);
  if (/mas de dos meses|dos meses|2 meses/.test(norm)) return 'más de dos meses';
  if (/mas de tres meses|tres meses|3 meses/.test(norm)) return 'más de tres meses';
  if (/mas de un mes|un mes|1 mes/.test(norm)) return 'más de un mes';
  if (/60 dias|sesenta dias/.test(norm)) return 'más de 60 días';
  if (/90 dias|noventa dias/.test(norm)) return 'más de 90 días';
  if (/semanas/.test(norm)) return 'varias semanas consecutivas';
  return null;
}

/**
 * Deduce una acción correctiva específica cuando la acción aún tiene el texto genérico por defecto,
 * basándose en el relato del evento ATEL o la descripción del hallazgo.
 */
export function deriveContextualCorrectiveAction(
  acpm: AcpmAction,
  finding?: Finding | null,
  atelRecord?: AtelRecord | null
): string {
  if (acpm.correctiveAction && !isGenericCorrectiveText(acpm.correctiveAction)) {
    return acpm.correctiveAction.trim();
  }
  const atelPlanItem = atelRecord?.investigation?.actionPlan?.[0]?.measureDescription;
  if (atelPlanItem && !isGenericCorrectiveText(atelPlanItem)) {
    return atelPlanItem.trim();
  }

  const narrative =
    atelRecord?.investigation?.expandedNarrative ||
    atelRecord?.furatDetails?.eventNarrative ||
    finding?.description ||
    cleanFindingTitle(acpm.title);
  const area = atelRecord?.furatDetails?.areaName || atelRecord?.area || finding?.processName || 'el área operativa';
  const norm = normalizeFindingText(`${narrative} ${area}`);

  if (/cae|caida|resbal|tropiez|piso|desnivel|escalera|golpe.*cabeza|hematoma/.test(norm)) {
    return `Demarcación y adecuación antideslizante de superficies, despeje de obstáculos perimetrales en "${area}", señalización preventiva y verificación de uso de EPP de protección en la zona.`;
  }
  if (/corte|cuchilla|refilad|guillotina|filo|laminadora|rodillo|atrapamiento|prensa|troquel/.test(norm)) {
    return `Instalación/ajuste de guarda física de protección y bloqueo seguro (LOTO) en "${area}", junto con dotación de guantes anticorte certificados y estandarización del procedimiento operativo.`;
  }
  if (/quemadura|caliente|termic|vapor|soldadura|chispa/.test(norm)) {
    return `Aislamiento térmico de superficies calientes en "${area}", señalización de peligro térmico y entrega de EPP ignífugo/térmico certificado.`;
  }
  if (/quimic|derrame|tinta|solvente|adhesivo|envase|rotul|sga|fds/.test(norm)) {
    return `Implementación de contención secundaria, rotulado SGA, disponibilidad de FDS y kit antiderrames en "${area}".`;
  }
  if (/carga|levantamiento|sobreesfuerzo|lumbar|espalda|postura|ergonom/.test(norm)) {
    return `Estandarización de ayudas mecánicas para manipulación de cargas, higiene postural y pausas activas focalizadas en "${area}".`;
  }
  if (/epp|guante|casco|gafa|bota|auditiv|respirador|arnes/.test(norm)) {
    return `Entrega certificada, reposición oportuna y supervisión preoperacional obligatoria de Elementos de Protección Personal en "${area}".`;
  }

  return `Intervención y control operativo en "${area}" para corregir de raíz la condición: "${narrative.slice(0, 120)}".`;
}

/**
 * Generador contextual inteligente de los 5 Porqués para ACPM.
 * Construye la cadena causal directamente desde la acción que se está analizando/cerrando,
 * el relato real del evento/hallazgo y las causas registradas en la investigación.
 */
export function generateAiWhysAnalysis(
  acpm: AcpmAction,
  finding?: Finding | null,
  ctx?: AcpmAiAnalysisContext
): WhysAnalysisResult {
  const atel = ctx?.atelRecord || null;
  const req =
    acpm.associatedRequirement?.trim() ||
    finding?.legalCriterion?.trim() ||
    (atel ? 'Resolución 1401 de 2007 y Decreto 1072 de 2015 Art. 2.2.4.6.32' : 'Decreto 1072 de 2015 Art. 2.2.4.6.33 y Resolución 0312 de 2019');

  // 1. Extraer la acción real que se está analizando o cerrando
  const rawActionToClose = ctx?.actionToClose?.trim() || acpm.correctiveAction?.trim() || '';
  const actionText = !isGenericCorrectiveText(rawActionToClose)
    ? rawActionToClose
    : deriveContextualCorrectiveAction(acpm, finding, atel);

  const rawImmediate = ctx?.immediateAction?.trim() || acpm.immediateAction?.trim() || '';
  const immediateText = !isGenericImmediateText(rawImmediate) ? rawImmediate : '';

  const rawVerifyNotes = ctx?.verificationNotes?.trim() || acpm.verificationNotes?.trim() || '';
  const verifyNotesText =
    rawVerifyNotes &&
    !rawVerifyNotes.includes('Se realizó inspección de comprobación en campo certificando la eliminación efectiva')
      ? rawVerifyNotes
      : '';

  // 2. Extraer el relato / descripción real del caso o hallazgo (sin textos genéricos)
  const atelNarrative =
    atel?.investigation?.expandedNarrative?.trim() ||
    atel?.furatDetails?.eventNarrative?.trim() ||
    '';

  const customRootCauses = (acpm.rootCauses || []).filter(
    c => !isGenericRootCauseText(c) && !c.startsWith('¿Por qué') && !c.startsWith('Causa Raíz Conclusiva:')
  );

  const cleanTitle = cleanFindingTitle(acpm.title || finding?.title || '');
  const problemDescription =
    ctx?.customFocus?.trim() ||
    atelNarrative ||
    finding?.description?.trim() ||
    customRootCauses[0] ||
    cleanTitle;

  const areaName =
    atel?.furatDetails?.areaName ||
    atel?.area ||
    finding?.processName ||
    finding?.originDetail ||
    '';
  const siteName = atel?.siteName || finding?.siteName || '';
  const locStr = [
    areaName ? `en el área "${areaName}"` : '',
    siteName ? `(${siteName})` : ''
  ]
    .filter(Boolean)
    .join(' ') || 'en el puesto de trabajo evaluado';

  // Solo analizamos palabras clave sobre el contenido REAL del caso y de la acción (nunca sobre boilerplate)
  const realCorpus = `${problemDescription} ${actionText} ${immediateText} ${verifyNotesText} ${areaName}`;
  const norm = normalizeFindingText(realCorpus);
  const timeframe = extractTimeframe(realCorpus);

  // =========================================================================
  // CASO A: ACCIÓN VINCULADA A INVESTIGACIÓN ATEL (Accidente / Incidente / EL)
  // =========================================================================
  if (atel || acpm.code.startsWith('ACPM-INV') || acpm.findingCode?.startsWith('ATEL')) {
    const inv = atel?.investigation;
    const unsafeActs = inv?.immediateCauses?.unsafeActs || [];
    const unsafeConditions = inv?.immediateCauses?.unsafeConditions || [];
    const personalFactors = inv?.basicCauses?.personalFactors || [];
    const jobFactors = inv?.basicCauses?.jobFactors || [];
    const bodyPart = atel?.furatDetails?.bodyPartAffected;
    const mechanism = atel?.furatDetails?.accidentMechanism;
    const injuryNature = atel?.furatDetails?.injuryType;
    const workerLabel =
      atel?.workerName && !atel.workerName.includes('(Responsable del SG-SST')
        ? ` al trabajador ${atel.workerName}${atel.position ? ` (${atel.position})` : ''}`
        : '';

    const injuryDetails = [
      mechanism ? `mecanismo: ${mechanism}` : '',
      bodyPart ? `parte afectada: ${bodyPart}` : '',
      injuryNature ? `lesión: ${injuryNature}` : ''
    ]
      .filter(Boolean)
      .join(', ');

    // Si en el expediente ATEL ya redactaron causas específicas en los 5 Porqués (distintas a las de plantilla),
    // dar continuidad directa desde ese análisis hacia la acción que se está cerrando:
    const customAtelWhys = (inv?.whysAnalysis || []).filter(
      w =>
        w.answer &&
        !w.answer.includes('Hubo contacto imprevisto con mecanismo de riesgo') &&
        !w.answer.includes('La persona se encontraba en la trayectoria de peligro sin bloqueo efectivo') &&
        !w.answer.includes('Ausencia de estandarización LOTO y supervisión de tareas de alto riesgo')
    );

    if (customAtelWhys.length >= 4) {
      const w1 = `${customAtelWhys[0]?.answer} (Evento ${atel?.code || acpm.findingCode || ''} ${locStr}: "${problemDescription}").`;
      const w2 = customAtelWhys[1]?.answer || `Se presentó la condición operativa en ${areaName || 'el área'} que requirió la medida: "${actionText}".`;
      const w3 = customAtelWhys[2]?.answer || `Los controles preventivos existentes no bloquearon oportunamente el factor de riesgo antes del evento.`;
      const w4 = customAtelWhys[3]?.answer || `El procedimiento operativo del área requería estandarizar el control definido en: "${actionText}".`;
      const w5Base = customAtelWhys[4]?.answer || inv?.conclusions || inv?.rootCauseSummary || 'Debilidad en el control operacional preventivo del puesto de trabajo.';
      const w5 = `Causa Raíz Sistémica: ${w5Base} Para erradicar esta causa y cerrar eficazmente el ciclo PHVA, se ejecuta y valida la acción: "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''}.`;
      const conclusion = `Causa raíz derivada de la investigación ${atel?.code || acpm.findingCode || ''} ("${problemDescription}") ${locStr}, intervenida y controlada de fondo mediante la acción: "${actionText}".`;

      return {
        why1: w1,
        why2: w2,
        why3: w3,
        why4: w4,
        why5: w5,
        rootCauseConclusion: conclusion,
        suggestedCorrectiveAction: actionText,
        causesList: [
          `¿Por qué 1? ${w1}`,
          `¿Por qué 2? ${w2}`,
          `¿Por qué 3? ${w3}`,
          `¿Por qué 4? ${w4}`,
          `¿Por qué 5 (Causa Raíz)? ${w5}`,
          `Causa Raíz Conclusiva: ${conclusion}`
        ]
      };
    }

    // Construir los 5 Porqués directamente desde el relato del accidente/incidente, sus causas y la acción que se cierra
    const why1 = `Se materializó el evento ${atel?.code || acpm.findingCode || 'ATEL'}${workerLabel} ${locStr}: "${problemDescription}"${injuryDetails ? ` (${injuryDetails})` : ''}, dando origen a la acción correctiva: "${actionText}".`;

    let why2 = '';
    if (unsafeConditions.length > 0 || unsafeActs.length > 0) {
      const condStr = unsafeConditions.length > 0 ? `condición subestándar detectada (${unsafeConditions.join('; ')})` : '';
      const actStr = unsafeActs.length > 0 ? `acto subestándar asociado (${unsafeActs.join('; ')})` : '';
      why2 = `Durante la labor ${locStr} coexistió ${[condStr, actStr].filter(Boolean).join(' y ')}, lo cual propició directamente el evento y determinó la necesidad de implementar: "${actionText}".`;
    } else if (/cae|caida|resbal|tropiez|piso|desnivel|escalera|golpe|cabeza|hematoma/.test(norm)) {
      why2 = `La superficie de tránsito o el entorno inmediato ${locStr} presentaba condiciones de resbaladicidad, obstáculo perimetral o desnivel sin señalización ni despeje seguro junto al equipo, provocando la pérdida de equilibrio y el golpe sufrido.`;
    } else if (/corte|cuchilla|refilad|guillotina|filo|laminadora|rodillo|atrapamiento|prensa|troquel/.test(norm)) {
      why2 = `En la operación desarrollada ${locStr} existía exposición a zonas de contacto mecánico, rodillos o elementos cortantes sin barrera física completa ni aislamiento efectivo en el punto de operación.`;
    } else if (/carga|levantamiento|sobreesfuerzo|lumbar|espalda|postura/.test(norm)) {
      why2 = `La maniobra ejecutada ${locStr} implicó exigencia biomecánica o manipulación de carga sin ayuda mecánica ni técnica postural estandarizada para el puesto.`;
    } else {
      why2 = `En el desarrollo de la actividad ${locStr} se presentó exposición directa al peligro sin que operara una barrera física o administrativa eficaz en el puesto, haciendo indispensable ejecutar: "${actionText}".`;
    }

    const why3 = immediateText
      ? `Aunque se aplicó contención inmediata ("${immediateText}"), las verificaciones preoperacionales previas ${locStr} no habían advertido ni corregido de forma anticipada la condición que ocasionó "${problemDescription}".`
      : `La inspección preoperacional y la supervisión del turno ${locStr} no habían detectado ni intervenido preventivamente la condición de riesgo antes de que ocurriera "${problemDescription}".`;

    let why4 = '';
    if (jobFactors.length > 0 || personalFactors.length > 0) {
      const jfStr = jobFactors.length > 0 ? `factores del trabajo (${jobFactors.join('; ')})` : '';
      const pfStr = personalFactors.length > 0 ? `factores individuales (${personalFactors.join('; ')})` : '';
      why4 = `Se identificaron ${[jfStr, pfStr].filter(Boolean).join(' y ')}, evidenciando que el procedimiento de trabajo seguro del área no tenía estandarizado ni verificado el control: "${actionText}".`;
    } else {
      why4 = `El instructivo operativo y la lista de verificación de seguridad aplicables ${locStr} no exigían ni aseguraban previamente el control específico que ahora se implementa mediante: "${actionText}".`;
    }

    const atelRootSummary = inv?.conclusions || inv?.rootCauseSummary || '';
    const why5 = `Causa Básica / Sistémica: ${atelRootSummary ? `${atelRootSummary} ` : `Debilidad en el control operacional preventivo y en la gestión de riesgos específicos ${locStr} frente al evento "${problemDescription}". `}Con la ejecución, verificación y cierre de la acción "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''}, se elimina la causa raíz y se previene su recurrencia conforme a la ${req}.`;

    const rootCauseConclusion = `Evento ${atel?.code || acpm.findingCode || ''} ${locStr} ("${problemDescription}") originado por ausencia del control operativo preventivo en sitio; subsanado y cerrado eficazmente mediante la acción: "${actionText}".`;

    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // =========================================================================
  // CASO B: ACCIONES DE INSPECCIONES, AUDITORÍAS, REPORTES QR O MANUALES
  // Toda sugerencia se construye explícitamente alrededor de `problemDescription` y `actionText`
  // =========================================================================

  // B1. Caídas, pisos, orden y aseo, condiciones locativas
  if (/cae|caida|resbal|tropiez|piso|desnivel|escalera|orden y aseo|pasillo|obstacul|locativ/.test(norm)) {
    const why1 = `Se evidenció ${locStr} la condición: "${problemDescription}", la cual generaba riesgo de caída, golpe o accidente locativo y motivó la acción: "${actionText}".`;
    const why2 = `El área de tránsito o trabajo ${locStr} presentaba superficies sin adecuación antideslizante, acumulación temporal de elementos o falta de demarcación perimetral segura.`;
    const why3 = `Los recorridos rutinarios de orden, aseo y seguridad en ${areaName || 'el área'} no habían corregido de forma definitiva la condición antes de su registro, requiriendo ejecutar: "${actionText}".`;
    const why4 = `El estándar de condiciones locativas y señalización aplicable ${locStr} no contaba con un control verificable que asegurara permanentemente la medida: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Deficiencia en el control operativo de condiciones locativas seguras ${locStr}; corregida de raíz mediante la implementación y verificación en campo de la acción "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} bajo ${req}.`;
    const rootCauseConclusion = `Condición locativa subestándar ${locStr} ("${problemDescription}") subsanada de raíz mediante la ejecución y verificación de la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // B2. Maquinaria, laminadora, refilado, guardas, cortes, atrapamientos, LOTO
  if (/maquina|laminadora|refilad|guarda|atrapamiento|corte|cuchilla|rodillo|loto|bloqueo|prensa|troquel|herramienta/.test(norm)) {
    const why1 = `Se detectó ${locStr} el hallazgo o condición mecánica: "${problemDescription}", por lo cual se estableció la acción correctiva: "${actionText}".`;
    const why2 = `El equipo o puesto de trabajo ${locStr} operaba con exposición a partes móviles, puntos de corte/atrapamiento o sin el dispositivo de protección requerido por la tarea.`;
    const why3 = `La verificación preoperacional del equipo en ${areaName || 'planta'} no bloqueó el uso en condición subestándar antes de implementar la medida: "${actionText}".`;
    const why4 = `El procedimiento de trabajo seguro y control de energías/guardas para ${areaName || 'el equipo'} no tenía estandarizado ni auditado el control definido en: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Insuficiencia en los controles de ingeniería y verificación preoperacional ${locStr} frente a "${problemDescription}"; erradicada con la ejecución y cierre de la acción "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} conforme a ${req}.`;
    const rootCauseConclusion = `Exposición mecánica/operativa ${locStr} ("${problemDescription}") controlada y cerrada de raíz mediante la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // B3. EPP, dotación de protección personal, alturas, trabajo seguro
  if (/epp|guante|anticorte|casco|gafa|proteccion|calzado|bota|auditiv|respirador|arnes|altura/.test(norm)) {
    const why1 = `Se identificó ${locStr} la desviación: "${problemDescription}", la cual comprometía la protección individual del trabajador y originó la acción: "${actionText}".`;
    const why2 = `El personal expuesto ${locStr} no disponía del Elemento de Protección Personal específico o presentaba desgaste por uso continuo sin reposición inmediata.`;
    const why3 = `El control preoperacional de inicio de turno no validó la tenencia y estado certificado del EPP antes de ejecutar la labor en ${areaName || 'el puesto'}.`;
    const why4 = `La matriz y el flujo de entrega/reposición de EPP requerían asegurar el suministro y control formal contemplado en la acción: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Brecha en el control de entrega, reposición y supervisión de uso de EPP ${locStr}; corregida mediante el cumplimiento y cierre de la acción "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} bajo ${req}.`;
    const rootCauseConclusion = `Deficiencia en el aseguramiento y control de EPP ${locStr} ("${problemDescription}"), resuelta eficazmente mediante la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // B4. Extintores, emergencias, botiquín, rutas de evacuación, brigada
  if (/extintor|emergencia|bahia|evacuac|fuego|incendio|camilla|botiquin|simulacro|gabinete/.test(norm)) {
    const why1 = `Se registró ${locStr} la condición en preparación para emergencias: "${problemDescription}", para la cual se definió la acción: "${actionText}".`;
    const why2 = `El recurso o ruta de emergencia ${locStr} presentaba obstrucción, despresurización, falta de señalización o vencimiento de revisión técnica.`;
    const why3 = `La inspección periódica de elementos de emergencia no había subsanado la novedad en sitio antes de programar la medida: "${actionText}".`;
    const why4 = `El protocolo de verificación del Plan de Emergencias ${locStr} requería formalizar el control correctivo ejecutado en: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Debilidad en el seguimiento operativo de recursos de emergencia ${locStr}; subsanada mediante la ejecución y cierre verificado de "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} bajo ${req}.`;
    const rootCauseConclusion = `Novedad en recursos/condiciones de emergencia ${locStr} ("${problemDescription}") corregida mediante la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // B5. Sustancias químicas, SGA, FDS, residuos, ambiental
  if (/aceite|residuo|derrame|quimic|ambiental|sga|fds|msds|rotul|almacenamiento/.test(norm)) {
    const why1 = `Se constató ${locStr} la condición en manejo químico/ambiental: "${problemDescription}", que dio lugar a la acción: "${actionText}".`;
    const why2 = `Los recipientes o insumos ${locStr} se encontraban sin rotulado SGA completo, sin FDS accesible o sin contención secundaria estandarizada.`;
    const why3 = `En la recepción y uso operativo de insumos en ${areaName || 'el área'} no se verificó previamente el cumplimiento del estándar antes de aplicar: "${actionText}".`;
    const why4 = `El procedimiento de manejo seguro de productos químicos y residuos requería incorporar y auditar en campo el control: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Falta de aseguramiento operativo en el control de sustancias/residuos ${locStr}; erradicada mediante la implementación y cierre de "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} conforme a ${req}.`;
    const rootCauseConclusion = `Desviación en control químico/ambiental ${locStr} ("${problemDescription}") corregida de raíz mediante la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // B6. Capacitación, inducción, formación, socialización
  if (/capacitacion|induccion|entrenamiento|formacion|charla|socializacion/.test(norm)) {
    const why1 = `Se identificó ${locStr} la brecha formativa o de competencia: "${problemDescription}", abordada mediante la acción: "${actionText}".`;
    const why2 = `Las actividades operativas priorizaron el flujo de producción sin haber completado previamente la sesión o evaluación correspondiente en ${areaName || 'el área'}.`;
    const why3 = `El seguimiento al cronograma de formación no generó bloqueo ni reprogramación inmediata antes de requerirse la acción: "${actionText}".`;
    const why4 = `El procedimiento de inducción y capacitación requería articular con la jefatura de área el cumplimiento efectivo de: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Desarticulación en la programación y aseguramiento de asistencia formativa ${locStr}; subsanada con la ejecución y soporte de cierre de "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} bajo ${req}.`;
    const rootCauseConclusion = `Brecha en cobertura/ejecución de capacitación ${locStr} ("${problemDescription}") cerrada eficazmente mediante la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // B7. Mantenimiento explícito de maquinaria o instalaciones (solo cuando el hallazgo o la acción trata realmente de mantenimiento/avería)
  if (/mantenimiento|hoja de vida de equipo|calibracion|falla mecanica|averia/.test(norm)) {
    const why1 = `Se presentó ${locStr} la condición técnica: "${problemDescription}", la cual requirió programar y ejecutar la acción: "${actionText}".`;
    const why2 = `El activo o equipo involucrado ${locStr} presentó desgaste operativo o intervención pendiente que afectaba sus condiciones óptimas de seguridad.`;
    const why3 = `El control de seguimiento de activos no activó la intervención preventiva antes de detectarse la novedad en ${areaName || 'el área'}.`;
    const why4 = `El plan de mantenimiento e inspección técnica de ${areaName || 'planta'} requería vincular y asegurar la ejecución de: "${actionText}".`;
    const why5 = `Causa Básica / Sistémica: Desfase en el control preventivo de activos ${locStr} frente a "${problemDescription}"; corregido y cerrado mediante la acción "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''} conforme a ${req}.`;
    const rootCauseConclusion = `Condición técnica de mantenimiento ${locStr} ("${problemDescription}") corregida y verificada mediante la acción: "${actionText}".`;
    return {
      why1,
      why2,
      why3,
      why4,
      why5,
      rootCauseConclusion,
      suggestedCorrectiveAction: actionText,
      causesList: [
        `¿Por qué 1? ${why1}`,
        `¿Por qué 2? ${why2}`,
        `¿Por qué 3? ${why3}`,
        `¿Por qué 4? ${why4}`,
        `¿Por qué 5 (Causa Raíz)? ${why5}`,
        `Causa Raíz Conclusiva: ${rootCauseConclusion}`
      ]
    };
  }

  // =========================================================================
  // CASO C: SÍNTESIS DIRECTA DESDE EL TEXTO DE LA ACCIÓN Y EL HALLAZGO
  // Construye cada Porqué citando el hallazgo específico y la acción que se cierra
  // =========================================================================
  const timeDesc = timeframe ? ` durante ${timeframe}` : '';
  const why1 = `Se identificó ${locStr} la desviación: "${problemDescription}"${timeDesc}, para cuya corrección y cierre se definió la acción: "${actionText}".`;
  const why2 = immediateText
    ? `La condición se originó porque en la operación diaria ${locStr} no estaba implementado aún el control "${actionText}", requiriendo inicialmente aplicar la medida de contención: "${immediateText}".`
    : `En la ejecución operativa ${locStr} no se encontraba estandarizado ni aplicado el control específico contemplado en "${actionText}".`;
  const why3 = `Los mecanismos de seguimiento y verificación rutinaria en ${areaName || 'el proceso'} no habían detectado ni corregido oportunamente la condición "${problemDescription}" antes de generar este plan de acción.`;
  const why4 = `El procedimiento o estándar aplicable bajo ${req} carecía de un mecanismo de control verificable en terreno que asegurara el cumplimiento permanente de "${actionText}".`;
  const why5 = `Causa Básica / Sistémica: Falta de aseguramiento preventivo en el ciclo PHVA ${locStr} frente a "${problemDescription}". Con la implementación, soporte documental y cierre de la acción "${actionText}"${verifyNotesText ? ` (${verifyNotesText})` : ''}, se elimina la causa raíz y se garantiza la no recurrencia.`;
  const rootCauseConclusion = `Desviación "${problemDescription}" ${locStr} originada por falta de control preventivo estandarizado; subsanada y cerrada de raíz mediante la ejecución de la acción: "${actionText}" (${req}).`;

  return {
    why1,
    why2,
    why3,
    why4,
    why5,
    rootCauseConclusion,
    suggestedCorrectiveAction: actionText,
    causesList: [
      `¿Por qué 1? ${why1}`,
      `¿Por qué 2? ${why2}`,
      `¿Por qué 3? ${why3}`,
      `¿Por qué 4? ${why4}`,
      `¿Por qué 5 (Causa Raíz)? ${why5}`,
      `Causa Raíz Conclusiva: ${rootCauseConclusion}`
    ]
  };
}

/**
 * Generador contextual inteligente de Diagrama de Causa y Efecto (Ishikawa 6M)
 * Construido directamente a partir del análisis de la acción que se está cerrando y del evento/hallazgo.
 */
export function generateAiIshikawaAnalysis(
  acpm: AcpmAction,
  finding?: Finding | null,
  ctx?: AcpmAiAnalysisContext
): IshikawaAnalysisResult {
  const atel = ctx?.atelRecord || null;
  const req =
    acpm.associatedRequirement?.trim() ||
    finding?.legalCriterion?.trim() ||
    (atel ? 'Resolución 1401 de 2007 y Decreto 1072 de 2015' : 'Decreto 1072 de 2015 y Resolución 0312 de 2019');

  const rawActionToClose = ctx?.actionToClose?.trim() || acpm.correctiveAction?.trim() || '';
  const actionText = !isGenericCorrectiveText(rawActionToClose)
    ? rawActionToClose
    : deriveContextualCorrectiveAction(acpm, finding, atel);

  const atelNarrative =
    atel?.investigation?.expandedNarrative?.trim() ||
    atel?.furatDetails?.eventNarrative?.trim() ||
    '';

  const cleanTitle = cleanFindingTitle(acpm.title || finding?.title || '');
  const problemDescription =
    ctx?.customFocus?.trim() ||
    atelNarrative ||
    finding?.description?.trim() ||
    cleanTitle;

  const areaName =
    atel?.furatDetails?.areaName ||
    atel?.area ||
    finding?.processName ||
    finding?.originDetail ||
    'el área evaluada';

  // Si el expediente ATEL ya tiene un análisis Ishikawa con espinas registradas, tomarlas y articularlas con la acción que se cierra
  const atelIsh = atel?.investigation?.ishikawaAnalysis;
  const hasAtelIshikawa =
    atelIsh &&
    ((atelIsh.manpower?.length || 0) +
      (atelIsh.machinery?.length || 0) +
      (atelIsh.methods?.length || 0) +
      (atelIsh.materials?.length || 0) +
      (atelIsh.environment?.length || 0) +
      (atelIsh.measurement?.length || 0) >
      0);

  if (hasAtelIshikawa && atelIsh) {
    return {
      manpower:
        atelIsh.manpower.length > 0
          ? atelIsh.manpower
          : [`Personal en "${areaName}" requiere socialización de la lección aprendida y del control: "${actionText}"`],
      machinery:
        atelIsh.machinery.length > 0
          ? atelIsh.machinery
          : [`Verificación de condiciones seguras de equipos/entorno en "${areaName}" frente a: "${problemDescription}"`],
      methods:
        atelIsh.methods.length > 0
          ? atelIsh.methods
          : [`Actualización y aplicación del estándar operativo mediante la acción: "${actionText}"`],
      materials:
        atelIsh.materials.length > 0
          ? atelIsh.materials
          : [`Aseguramiento de insumos, señalización o EPP requeridos para ejecutar: "${actionText}"`],
      environment:
        atelIsh.environment.length > 0
          ? atelIsh.environment
          : [`Condiciones locativas y perimetrales en "${areaName}" donde ocurrió: "${problemDescription}"`],
      measurement:
        atelIsh.measurement.length > 0
          ? atelIsh.measurement
          : [`Verificación en campo de la eficacia y no recurrencia tras ejecutar: "${actionText}"`],
      rootCauseConclusion: `Análisis 6M del evento ${atel?.code || acpm.findingCode || ''} en "${areaName}" ("${problemDescription}"), intervenido y controlado de raíz mediante la acción: "${actionText}" (${req}).`
    };
  }

  return {
    manpower: [
      `Refuerzo de autocuidado y socialización en "${areaName}" frente al caso: "${problemDescription}"`,
      `Supervisión operativa directa para asegurar la aplicación permanente de: "${actionText}"`
    ],
    machinery: [
      `Verificación de equipos, instalaciones o superficies de trabajo en "${areaName}" asociadas al evento/hallazgo`,
      `Adecuación física o dispositiva requerida por la medida: "${actionText}"`
    ],
    methods: [
      `Incorporación del control "${actionText}" dentro del procedimiento o instructivo de trabajo seguro del área`,
      `Inclusión del punto crítico en la lista de chequeo preoperacional de "${areaName}"`
    ],
    materials: [
      `Disponibilidad de elementos de señalización, protección o insumos definidos en: "${actionText}"`,
      `Verificación del estado técnico de los recursos utilizados en "${areaName}"`
    ],
    environment: [
      `Control de las condiciones locativas y del entorno en "${areaName}" donde se presentó: "${problemDescription}"`,
      `Aseguramiento de orden, despeje e iluminación segura en el puesto de trabajo`
    ],
    measurement: [
      `Inspección de comprobación en campo para certificar la eficacia del cierre de: "${actionText}"`,
      `Seguimiento periódico a la no recurrencia de "${problemDescription}" conforme a ${req}`
    ],
    rootCauseConclusion: `Causa raíz analizada en las 6M para "${problemDescription}" en "${areaName}", controlada y cerrada mediante la ejecución efectiva de la acción: "${actionText}" (${req}).`
  };
}
