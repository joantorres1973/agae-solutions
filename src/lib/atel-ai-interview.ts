// src/lib/atel-ai-interview.ts
import {
  AtelRecord,
  AtelInterviewDimension,
  AtelInterviewEntry,
  AtelInterviewFactClassification,
  AtelInterviewReconstructionItem
} from '@/types/atel-investigation';
import { Gtc45HazardItem } from '@/types/hazards-identification';
import {
  PeriodicSafetyInspection,
  MaintenanceWorkOrder,
  EquipmentAssetCard,
  SafeWorkProcedure
} from '@/types/prevention-controls';
import { TrainingPlanActivity, InductionPackage } from '@/types/training';
import { askGeminiSst } from '@/lib/gemini-client';

export interface AgaeAntecedentItem {
  id: string;
  module:
    | 'TRABAJADORES'
    | 'IPERV'
    | 'INSPECCIONES'
    | 'MANTENIMIENTO'
    | 'EPP'
    | 'PROCEDIMIENTOS'
    | 'CAPACITACION'
    | 'ACPM';
  moduleLabel: string;
  code: string;
  title: string;
  summary: string;
  statusLabel: string;
  dateOrRef: string;
  isAlertOrGap: boolean;
}

export interface AdaptiveInterviewQuestionSpec {
  dimension: AtelInterviewDimension;
  stepNumber: number;
  dimensionLabel: string;
  knownDataFromAgae: string;
  question: string;
  adaptiveFollowUpHint: string;
  placeholder: string;
  recommendedClassification: AtelInterviewFactClassification;
  recommendedSource: string;
}

export interface ReconstructionQualityReport {
  missingInfo: string[];
  contradictions: string[];
  pendingVerifications: string[];
  isReadyForValidation: boolean;
}

function normalize(text?: string | null): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywords(text: string): string[] {
  const stopWords = new Set([
    'para', 'como', 'este', 'esta', 'estos', 'estas', 'donde', 'cuando', 'porque',
    'cerca', 'hacia', 'desde', 'sobre', 'entre', 'durante', 'antes', 'despues',
    'trabajador', 'operario', 'empresa', 'planta', 'sede', 'principal', 'area',
    'proceso', 'evento', 'accidente', 'incidente', 'laboral', 'trabajo', 'realizar',
    'ocasiona', 'presenta', 'sufre', 'golpea', 'hace', 'tiene', 'estaba', 'fueron'
  ]);
  return normalize(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(' ')
    .filter(w => w.length >= 4 && !stopWords.has(w));
}

/**
 * 1. Consulta transversal de antecedentes existentes en AGAE (IPERV, Inspecciones, Mantenimiento, Procedimientos y Capacitación)
 * sin inventar registros: muestra únicamente lo que existe en los módulos o alerta los vacíos detectados.
 */
export function discoverAgaeAntecedentsForAtel(params: {
  event: AtelRecord;
  narrativeOverride?: string;
  workerNameOverride?: string;
  workerPositionOverride?: string;
  hazards: Gtc45HazardItem[];
  inspections: PeriodicSafetyInspection[];
  maintenanceOrders: MaintenanceWorkOrder[];
  equipmentCards: EquipmentAssetCard[];
  procedures: SafeWorkProcedure[];
  trainings: TrainingPlanActivity[];
  inductions: InductionPackage[];
  workers?: Array<{ id: string; fullName?: string; name?: string; documentNumber?: string; position?: string; area?: string; hireDate?: string; status?: string }>;
  eppDeliveries?: Array<{ id: string; workerId?: string; workerName?: string; deliveryDate?: string; items?: Array<{ name?: string; quantity?: number }>; eppName?: string }>;
  acpmActions?: Array<{ id: string; code?: string; description?: string; source?: string; status?: string; createdAt?: string; area?: string }>;
}): AgaeAntecedentItem[] {
  const {
    event,
    narrativeOverride,
    workerNameOverride,
    workerPositionOverride,
    hazards = [],
    inspections = [],
    maintenanceOrders = [],
    equipmentCards = [],
    procedures = [],
    trainings = [],
    inductions = [],
    workers = [],
    eppDeliveries = [],
    acpmActions = []
  } = params;

  const narrative =
    narrativeOverride?.trim() ||
    event.investigation?.expandedNarrative?.trim() ||
    event.furatDetails?.eventNarrative?.trim() ||
    '';
  const workerName = (workerNameOverride || event.workerName || '').trim();
  const workerPosition = (workerPositionOverride || event.position || '').trim();
  const area = (event.furatDetails?.areaName || event.area || '').trim();
  const agent = (event.furatDetails?.accidentAgent || '').trim();
  const mechanism = (event.furatDetails?.accidentMechanism || '').trim();

  const searchContext = `${narrative} ${area} ${workerPosition} ${agent} ${mechanism}`;
  const keywords = extractKeywords(searchContext);
  const normArea = normalize(area);
  const normPos = normalize(workerPosition);
  const normWorker = normalize(workerName.split('(')[0]);

  const matchesKeywordOrArea = (targetText: string): boolean => {
    const nt = normalize(targetText);
    if (!nt) return false;
    if (normArea && normArea.length >= 4 && nt.includes(normArea)) return true;
    if (normPos && normPos.length >= 4 && nt.includes(normPos)) return true;
    return keywords.some(k => nt.includes(k));
  };

  const results: AgaeAntecedentItem[] = [];

  // A. IPERV (Matriz de Peligros 4.1.1 / 4.1.2)
  const matchedHazards = hazards.filter(h =>
    matchesKeywordOrArea(`${h.process} ${h.zone} ${h.activity} ${h.task} ${h.exposedRole || ''} ${h.hazardDescription} ${h.possibleEffects}`)
  );
  if (matchedHazards.length > 0) {
    matchedHazards.slice(0, 2).forEach(h => {
      results.push({
        id: `ant-iperv-${h.id}`,
        module: 'IPERV',
        moduleLabel: 'Matriz IPERV (4.1.1 / 4.1.2)',
        code: h.code,
        title: `${h.classification}: ${h.hazardDescription}`,
        summary: `Proceso/Zona: ${h.process} (${h.zone}) • Tarea: ${h.task || h.activity}. Controles registrados — Fuente: ${h.existingControls?.source || 'Ninguno'} | Medio: ${h.existingControls?.medium || 'Ninguno'} | Individuo: ${h.existingControls?.worker || 'Ninguno'}.`,
        statusLabel: `Nivel de Riesgo ${h.riskInterpretation} (${h.acceptability.replace(/_/g, ' ')})`,
        dateOrRef: h.code,
        isAlertOrGap: h.acceptability === 'NO_ACEPTABLE' || h.existingControls?.source === 'Ninguno'
      });
    });
  } else {
    results.push({
      id: 'ant-iperv-gap',
      module: 'IPERV',
      moduleLabel: 'Matriz IPERV (4.1.1 / 4.1.2)',
      code: 'SIN-REGISTRO-IPERV',
      title: `Peligro específico no identificado aún en IPERV para "${area || 'el área'}"`,
      summary: `No se encontró en la matriz IPERV un peligro específico asociado al relato ("${narrative.slice(0, 80)}") o al área "${area}". Debe verificarse si requiere actualización de la IPERV tras la investigación (Dec. 1072 Art. 2.2.4.6.15).`,
      statusLabel: 'Alerta de actualización IPERV',
      dateOrRef: 'Pendiente vincular',
      isAlertOrGap: true
    });
  }

  // B. Inspecciones de Seguridad (4.2.4)
  const matchedInspections = inspections.filter(ins =>
    matchesKeywordOrArea(`${ins.areaLocation} ${ins.assetName || ''} ${ins.category} ${ins.checklistItems.map(i => i.question + ' ' + (i.findingDescription || '')).join(' ')}`)
  );
  if (matchedInspections.length > 0) {
    matchedInspections.slice(0, 2).forEach(ins => {
      const nonConforming = ins.checklistItems.filter(c => c.status === 'NO_CONFORME');
      results.push({
        id: `ant-insp-${ins.id}`,
        module: 'INSPECCIONES',
        moduleLabel: 'Inspecciones SST (4.2.4)',
        code: ins.consecutive,
        title: `Inspección en ${ins.areaLocation}${ins.assetName ? ` (${ins.assetName})` : ''}`,
        summary: nonConforming.length > 0
          ? `Se registraron ${nonConforming.length} hallazgo(s) previo(s): ${nonConforming.map(n => n.findingDescription || n.question).join('; ')}.`
          : `Inspección ejecutada con ${ins.compliancePercentage}% de cumplimiento sin hallazgos críticos reportados en esa fecha.`,
        statusLabel: ins.status.replace(/_/g, ' '),
        dateOrRef: ins.inspectionDate,
        isAlertOrGap: nonConforming.length > 0
      });
    });
  } else {
    results.push({
      id: 'ant-insp-gap',
      module: 'INSPECCIONES',
      moduleLabel: 'Inspecciones SST (4.2.4)',
      code: 'SIN-INSP-PREVIA',
      title: `Sin inspecciones previas registradas para "${area || 'la zona del evento'}"`,
      summary: `No figuran inspecciones periódicas ejecutadas en AGAE sobre el área o equipo involucrado antes del evento (${event.eventDate}).`,
      statusLabel: 'Sin antecedente de inspección',
      dateOrRef: event.eventDate,
      isAlertOrGap: true
    });
  }

  // C. Mantenimiento e Inventario de Activos (4.2.5)
  const matchedOrders = maintenanceOrders.filter(o =>
    matchesKeywordOrArea(`${o.assetName} ${o.locationArea || ''} ${o.descriptionOfWork}`)
  );
  const matchedCards = equipmentCards.filter(c =>
    matchesKeywordOrArea(`${c.assetName} ${c.locationArea} ${c.technicalSpecs}`)
  );
  if (matchedOrders.length > 0) {
    matchedOrders.slice(0, 2).forEach(o => {
      results.push({
        id: `ant-maint-${o.id}`,
        module: 'MANTENIMIENTO',
        moduleLabel: 'Mantenimiento de Activos (4.2.5)',
        code: o.orderNumber,
        title: `OT ${o.type} — ${o.assetName} (${o.assetCode})`,
        summary: `${o.descriptionOfWork}. Pruebas de seguridad completadas: ${o.safetyTestsCompleted ? 'Sí' : 'No'}.${o.operationalRestrictionNotes ? ` Restricción: ${o.operationalRestrictionNotes}` : ''}`,
        statusLabel: o.status.replace(/_/g, ' '),
        dateOrRef: o.executionDate || o.scheduledDate || o.creationDate,
        isAlertOrGap: o.status !== 'EJECUTADA_CONFORME' || !o.safetyTestsCompleted
      });
    });
  } else if (matchedCards.length > 0) {
    matchedCards.slice(0, 1).forEach(c => {
      results.push({
        id: `ant-asset-${c.id}`,
        module: 'MANTENIMIENTO',
        moduleLabel: 'Ficha de Activo (4.2.5)',
        code: c.assetCode,
        title: `${c.assetName} (${c.locationArea})`,
        summary: `Último mantenimiento: ${c.lastMaintenanceDate} • Próximo: ${c.nextScheduledDate}. Especificación: ${c.technicalSpecs}.`,
        statusLabel: c.operationalStatus.replace(/_/g, ' '),
        dateOrRef: c.lastMaintenanceDate,
        isAlertOrGap: c.operationalStatus !== 'OPERATIVO_SEGURO'
      });
    });
  } else {
    results.push({
      id: 'ant-maint-gap',
      module: 'MANTENIMIENTO',
      moduleLabel: 'Mantenimiento de Activos (4.2.5)',
      code: 'SIN-OT-REGISTRADA',
      title: `Sin órdenes de mantenimiento asociadas a "${area || 'la zona / equipo'}"`,
      summary: `No se encontraron órdenes de mantenimiento ni hojas de vida vinculadas al equipo o instalación mencionada en el relato.`,
      statusLabel: 'Verificar en campo',
      dateOrRef: event.eventDate,
      isAlertOrGap: true
    });
  }

  // D. Procedimientos e Instructivos de Trabajo Seguro (4.2.3)
  const matchedProcs = procedures.filter(p =>
    matchesKeywordOrArea(`${p.title} ${p.activityName || ''} ${p.areaLocation || ''} ${p.processName || ''} ${(p.targetRoles || []).join(' ')}`)
  );
  if (matchedProcs.length > 0) {
    matchedProcs.slice(0, 2).forEach(p => {
      const workerDisseminated = (p.disseminations || []).some(
        (d: { workerName?: string }) => Boolean(normWorker && normalize(d.workerName).includes(normWorker))
      );
      results.push({
        id: `ant-proc-${p.id}`,
        module: 'PROCEDIMIENTOS',
        moduleLabel: 'Procedimientos PTS (4.2.3)',
        code: p.code,
        title: `${p.title} (v${p.version})`,
        summary: `EPP exigido: ${(p.mandatoryEpp || []).join(', ') || 'Estándar'}. LOTO requerido: ${p.lockoutTagoutRequired ? 'Sí' : 'No'}. Divulgado al trabajador afectado: ${workerDisseminated ? 'Sí consta registro' : 'No consta firma de divulgación al trabajador'}.`,
        statusLabel: p.status,
        dateOrRef: p.approvedDate,
        isAlertOrGap: !workerDisseminated || p.status !== 'VIGENTE'
      });
    });
  } else {
    results.push({
      id: 'ant-proc-gap',
      module: 'PROCEDIMIENTOS',
      moduleLabel: 'Procedimientos PTS (4.2.3)',
      code: 'SIN-PTS-423',
      title: `Sin procedimiento o instructivo PTS específico registrado en 4.2.3`,
      summary: `No existe en el módulo 4.2.3 un procedimiento o instructivo publicado para la actividad o área "${area || workerPosition || 'evaluada'}".`,
      statusLabel: 'Vacío documental detectado',
      dateOrRef: 'Por verificar',
      isAlertOrGap: true
    });
  }

  // E. Capacitaciones e Inducción (1.2.1 / 1.2.2)
  const workerInductions = inductions.filter(
    ind =>
      (event.workerId && ind.workerId === event.workerId) ||
      (normWorker && normWorker.length >= 4 && normalize(ind.workerName).includes(normWorker))
  );
  const matchedTrainings = trainings.filter(t => {
    const attendedByWorker = (t.attendees || []).some(
      a => normWorker && normWorker.length >= 4 && normalize(a.workerName).includes(normWorker)
    );
    return attendedByWorker || matchesKeywordOrArea(`${t.topic} ${t.targetAudienceDetail || ''} ${t.objective}`);
  });

  if (workerInductions.length > 0 || matchedTrainings.length > 0) {
    workerInductions.slice(0, 1).forEach(ind => {
      results.push({
        id: `ant-ind-${ind.id}`,
        module: 'CAPACITACION',
        moduleLabel: 'Inducción / Reinducción (1.2.2)',
        code: ind.certificateCode || `IND-${ind.type}`,
        title: `${ind.type} SST — ${ind.workerName}`,
        summary: `Estado: ${ind.status.replace(/_/g, ' ')}. Temas cubiertos: ${(ind.jobSpecificTopicsCovered || []).join(', ') || 'Generales SST'}.`,
        statusLabel: ind.status.replace(/_/g, ' '),
        dateOrRef: ind.completedDate || ind.assignedDate,
        isAlertOrGap: ind.status !== 'EVALUADO_APROBADO'
      });
    });
    matchedTrainings.slice(0, 2).forEach(t => {
      const workerAtt = (t.attendees || []).find(
        a => normWorker && normWorker.length >= 4 && normalize(a.workerName).includes(normWorker)
      );
      results.push({
        id: `ant-cap-${t.id}`,
        module: 'CAPACITACION',
        moduleLabel: 'Capacitación SST (1.2.1)',
        code: t.code,
        title: t.topic,
        summary: `Estado: ${t.status}. ${
          workerAtt
            ? `El trabajador ${workerName} ${workerAtt.attended ? `asistió (Calificación: ${workerAtt.evaluationScore ?? 'N/A'}%)` : 'estaba convocado pero NO registró asistencia'}.`
            : `Dirigido a: ${t.targetAudienceDetail || t.targetAudienceType}.`
        }`,
        statusLabel: t.status,
        dateOrRef: t.actualDate || t.scheduledDate,
        isAlertOrGap: t.status !== 'EJECUTADA' && t.status !== 'CERRADA' || (workerAtt ? !workerAtt.attended : false)
      });
    });
  } else {
    results.push({
      id: 'ant-cap-gap',
      module: 'CAPACITACION',
      moduleLabel: 'Capacitación e Inducción (1.2)',
      code: 'SIN-REGISTRO-CAP',
      title: `Sin registro de capacitación específica para ${workerName || 'el trabajador'} en esta tarea`,
      summary: `No consta en el módulo de Capacitación (1.2) asistencia firmada del trabajador a entrenamientos específicos sobre el riesgo o equipo involucrado (requiere verificación documental; no implica por sí solo inexistencia).`,
      statusLabel: 'Pendiente verificar soporte',
      dateOrRef: event.eventDate,
      isAlertOrGap: true
    });
  }

  // F. Trabajadores (Base Maestra)
  const matchedWorker = workers.find(
    w =>
      (event.workerId && w.id === event.workerId) ||
      (normWorker && normWorker.length >= 4 && normalize(w.fullName || w.name || '').includes(normWorker))
  );
  if (matchedWorker) {
    results.push({
      id: `ant-wrk-${matchedWorker.id}`,
      module: 'TRABAJADORES',
      moduleLabel: 'Trabajadores (Base Maestra)',
      code: matchedWorker.documentNumber || matchedWorker.id,
      title: `${matchedWorker.fullName || matchedWorker.name} — ${matchedWorker.position || workerPosition || 'Cargo'}`,
      summary: `Área: ${matchedWorker.area || area || 'Por definir'}${matchedWorker.hireDate ? ` • Ingreso: ${matchedWorker.hireDate}` : ''}. Estado laboral: ${matchedWorker.status || 'Activo'}.`,
      statusLabel: matchedWorker.status || 'Activo',
      dateOrRef: matchedWorker.hireDate || event.eventDate,
      isAlertOrGap: false
    });
  }

  // G. Entregas de EPP (4.2.6)
  const matchedEpp = eppDeliveries.filter(
    d =>
      (event.workerId && d.workerId === event.workerId) ||
      (normWorker && normWorker.length >= 4 && normalize(d.workerName || '').includes(normWorker))
  );
  if (matchedEpp.length > 0) {
    matchedEpp.slice(0, 2).forEach(d => {
      const itemsText = d.items?.map(i => `${i.name || 'EPP'} (x${i.quantity || 1})`).join(', ') || d.eppName || 'Dotación EPP registrada';
      results.push({
        id: `ant-epp-${d.id}`,
        module: 'EPP',
        moduleLabel: 'Entregas de EPP (4.2.6)',
        code: d.id,
        title: `Entrega EPP — ${d.workerName || workerName}`,
        summary: `Elementos entregados: ${itemsText}.`,
        statusLabel: 'Registro encontrado',
        dateOrRef: d.deliveryDate || event.eventDate,
        isAlertOrGap: false
      });
    });
  } else {
    results.push({
      id: 'ant-epp-gap',
      module: 'EPP',
      moduleLabel: 'Entregas de EPP (4.2.6)',
      code: 'SIN-ENTREGA-EPP',
      title: `Sin registro digital reciente de entrega de EPP para ${workerName || 'el trabajador'}`,
      summary: `No se halló acta digital en 4.2.6 vinculada al trabajador (verificar archivo físico o dotación previa en sitio).`,
      statusLabel: 'Verificar en sitio',
      dateOrRef: event.eventDate,
      isAlertOrGap: true
    });
  }

  // H. Acciones ACPM previas en el área o equipo
  const matchedAcpm = acpmActions.filter(a =>
    matchesKeywordOrArea(`${a.description || ''} ${a.area || ''} ${a.source || ''}`)
  );
  if (matchedAcpm.length > 0) {
    matchedAcpm.slice(0, 2).forEach(a => {
      results.push({
        id: `ant-acpm-${a.id}`,
        module: 'ACPM',
        moduleLabel: 'Acciones ACPM (4.2.3 / 2.2.4.6.33)',
        code: a.code || a.id,
        title: a.description?.slice(0, 90) || 'Acción ACPM vinculada',
        summary: `Origen: ${a.source || 'SG-SST'}. Estado actual: ${a.status || 'Abierta'}.`,
        statusLabel: a.status || 'Registrada',
        dateOrRef: a.createdAt || event.eventDate,
        isAlertOrGap: a.status !== 'CERRADA' && a.status !== 'VERIFICADA'
      });
    });
  }

  return results;
}

/**
 * 2. Generador de preguntas adaptativas una a una según el relato inicial, los datos ya existentes en AGAE
 * y las respuestas previas del equipo investigador (sin repetir información ya conocida).
 */
export function getAdaptiveInterviewQuestions(params: {
  event: AtelRecord;
  narrativeOverride?: string;
  workerNameOverride?: string;
  workerPositionOverride?: string;
  entries: AtelInterviewEntry[];
  antecedents: AgaeAntecedentItem[];
}): AdaptiveInterviewQuestionSpec[] {
  const { event, narrativeOverride, workerNameOverride, workerPositionOverride, entries, antecedents } = params;

  const workerName = (workerNameOverride || event.workerName || 'el trabajador afectado').trim();
  const position = (workerPositionOverride || event.position || 'cargo operativo').trim();
  const area = (event.furatDetails?.areaName || event.area || 'el área reportada').trim();
  const narrative = (
    narrativeOverride?.trim() ||
    event.investigation?.expandedNarrative?.trim() ||
    event.furatDetails?.eventNarrative?.trim() ||
    'evento reportado sin detalle ampliado'
  );
  const activity = (event.furatDetails?.activityBeingPerformed || '').trim();
  const agent = (event.furatDetails?.accidentAgent || '').trim();
  const mechanism = (event.furatDetails?.accidentMechanism || '').trim();
  const bodyPart = (event.furatDetails?.bodyPartAffected || '').trim();
  const norm = normalize(`${narrative} ${area} ${agent} ${mechanism}`);

  const findAnswer = (dim: AtelInterviewDimension): string =>
    entries.find(e => e.dimension === dim)?.answer?.trim() || '';

  const ansActividad = findAnswer('ACTIVIDAD_TAREA');
  const ansSecuencia = findAnswer('SECUENCIA_PREVIA');
  const ansEquipos = findAnswer('EQUIPOS_AGENTE');
  const ansEntorno = findAnswer('CONDICIONES_ENTORNO');
  const ansTestigos = findAnswer('TESTIGOS_VERSIONES');
  const ansProcedimientos = findAnswer('PROCEDIMIENTOS_CONTROLES');

  const isFallOrSlip = /cae|caida|resbal|tropiez|piso|desnivel|escalera|golpe.*cabeza|hematoma/.test(norm);
  const isMachineryOrCut = /laminadora|corte|cuchilla|refilad|guillotina|rodillo|atrapamiento|prensa|troquel|torno|maquina/.test(norm);

  const procAntecedent = antecedents.find(a => a.module === 'PROCEDIMIENTOS');
  const maintAntecedent = antecedents.find(a => a.module === 'MANTENIMIENTO');
  const inspAntecedent = antecedents.find(a => a.module === 'INSPECCIONES');
  const ipervAntecedent = antecedents.find(a => a.module === 'IPERV');

  // Pregunta 1: Actividad realizada (no repite cargo ni área, profundiza en la maniobra exacta y habitualidad)
  const q1Known = `AGAE ya registra: Trabajador ${workerName} (${position}), Área "${area}", Fecha ${event.eventDate}${activity && !activity.includes('Operación general') ? `, Actividad base: "${activity}"` : ''}.`;
  const q1Question = isFallOrSlip
    ? `El reporte inicial indica: "${narrative}" en "${area}". ¿Qué tarea o desplazamiento exacto ejecutaba ${workerName} en ese instante, era una labor rutinaria de su cargo (${position}) o una tarea ocasional/imprevista?`
    : isMachineryOrCut
    ? `Partiendo del relato en "${area}" ("${narrative}"), ¿qué operación exacta realizaba ${workerName} (alistamiento, operación continua, desatasco, limpieza o ajuste) y contaba con orden de trabajo para esa maniobra?`
    : `Con base en el reporte inicial ("${narrative}" en "${area}"), ¿cuál era la tarea específica que ejecutaba ${workerName}, qué instrucción había recibido al iniciar el turno y desde qué hora la realizaba?`;

  // Pregunta 2: Secuencia de los hechos (adapta según la respuesta 1)
  const q2ContextRef = ansActividad
    ? `Según lo registrado en el paso anterior ("${ansActividad.slice(0, 90)}${ansActividad.length > 90 ? '...' : ''}"), `
    : `Tomando como punto de partida el relato "${narrative}", `;
  const q2Question = isFallOrSlip
    ? `${q2ContextRef}¿qué ocurrió en los minutos inmediatamente anteriores a la caída/golpe, cómo perdió la estabilidad o qué elemento interfirió en su desplazamiento hasta producirse la lesión${bodyPart && bodyPart !== 'Por determinar en valoración médica' ? ` (${bodyPart})` : ''}?`
    : `${q2ContextRef}describa paso a paso qué ocurrió en los instantes previos al evento: ¿hubo alguna interrupción, cambio de ritmo, atasco o maniobra fuera de la secuencia habitual antes del contacto lesivo?`;

  // Pregunta 3: Equipos, máquinas o agentes involucrados (adapta según respuestas previas y módulo 4.2.5)
  const q3Known = maintAntecedent && !maintAntecedent.isAlertOrGap
    ? `Antecedente en Activos/Mantenimiento: ${maintAntecedent.code} — ${maintAntecedent.title} (${maintAntecedent.statusLabel}).`
    : `En el relato se menciona "${area}"${agent && agent !== 'Por determinar en investigación' ? ` y agente "${agent}"` : ''}; no figura orden de mantenimiento reciente vinculada en 4.2.5.`;
  const q3Question = isMachineryOrCut
    ? `Respecto a la maquinaria, herramienta o elemento involucrado en "${area}"${ansSecuencia ? ` durante la secuencia descrita` : ''}: ¿en qué estado se encontraban sus guardas físicas, paradas de emergencia o dispositivos de bloqueo, y qué herramienta o material manipulaba el trabajador?`
    : isFallOrSlip
    ? `¿Qué equipo, estructura fija, máquina cercana (como la mencionada en "${area}") o elemento del puesto intervino directa o indirectamente en la caída o golpe, y en qué condición física se verificó tras el evento?`
    : `¿Qué equipo, máquina, herramienta o sustancia estuvo involucrado en el evento, cuál era su estado operativo real al momento del suceso y se evidenció alguna falla mecánica o falta de resguardo?`;

  // Pregunta 4: Condiciones del entorno y puesto de trabajo (cruza con Inspecciones 4.2.4)
  const q4Known = inspAntecedent && !inspAntecedent.isAlertOrGap
    ? `Antecedente en Inspecciones (4.2.4): ${inspAntecedent.code} (${inspAntecedent.dateOrRef}) — ${inspAntecedent.summary}`
    : `No figura inspección previa reciente en el módulo 4.2.4 para el punto exacto "${area}".`;
  const q4Question = isFallOrSlip
    ? `En la verificación ocular de "${area}"${ansEquipos ? ` (considerando lo indicado sobre el equipo/entorno)` : ''}: ¿cómo estaban las condiciones del piso (humedad, aceite, desnivel, cables, obstáculos), la demarcación perimetral y la iluminación en el punto exacto donde cayó el trabajador?`
    : `¿Cuáles eran las condiciones ambientales y locativas en "${area}" al momento del evento (orden y aseo 5S, iluminación, espacio de maniobra, ruido, señalización o congestión del área)?`;

  // Pregunta 5: Testigos y versiones recolectadas
  const existingWitnesses = [
    ...(event.furatDetails?.witnesses || []).map(w => `${w.name} (${w.position})`),
    ...(event.investigation?.witnessStatements || []).map(w => `${w.witnessName} (${w.position})`)
  ];
  const q5Known = existingWitnesses.length > 0
    ? `Testigos ya registrados en el expediente: ${Array.from(new Set(existingWitnesses)).join(', ')}.`
    : `El reporte inicial no registra testigos presenciales con declaración tomada.`;
  const q5Question = existingWitnesses.length > 0
    ? `Respecto a los testigos (${Array.from(new Set(existingWitnesses)).join(', ')}) o compañeros cercanos en "${area}": ¿qué observaron directamente antes y durante el evento, y su versión coincide o difiere con lo relatado por ${workerName}?`
    : `¿Quiénes presenciaron el evento o acudieron primero al lugar en "${area}", qué versión aportan sobre lo sucedido y qué manifestó el trabajador ${workerName} en su declaración?`;

  // Pregunta 6: Procedimientos aplicables, controles IPERV y EPP (cruza con 4.2.3, 4.1.1 y 1.2)
  const q6Known = [
    ipervAntecedent ? `IPERV: ${ipervAntecedent.code} (${ipervAntecedent.title}).` : '',
    procAntecedent ? `Procedimiento 4.2.3: ${procAntecedent.code} (${procAntecedent.title}).` : ''
  ].filter(Boolean).join(' ');
  const q6Question = `¿Qué procedimiento de trabajo seguro (PTS), lista preoperacional o permiso aplicaba para esta actividad en "${area}", qué Elementos de Protección Personal (EPP) portaba realmente ${workerName} en el momento del evento (ej. casco, calzado antideslizante, guantes) y qué control falló o no estaba implementado?`;

  // Pregunta 7: Actuación posterior al evento y atención de emergencias
  const q7Known = `Días de incapacidad registrados: ${event.daysOfDisability || 0} día(s). Estado ARL: ${event.arlFilingNumber || event.furatNumber || 'Pendiente radicar'}.`;
  const q7Question = `¿Cómo se desarrolló la actuación inmediatamente posterior al evento en "${area}" (prestación de primeros auxilios, activación de brigada, traslado a IPS/ARL, aseguramiento del área para evitar que otro trabajador sufriera el mismo evento y preservación de evidencias)?`;

  return [
    {
      dimension: 'ACTIVIDAD_TAREA',
      stepNumber: 1,
      dimensionLabel: '1. Actividad Realizada y Contexto de la Tarea',
      knownDataFromAgae: q1Known,
      question: q1Question,
      adaptiveFollowUpHint: 'No repita el cargo ni la fecha si ya son correctos; precise la maniobra específica, si era habitual u ocasional y quién la asignó.',
      placeholder: 'Ej: El trabajador se desplazaba por el pasillo lateral cerca a la laminadora transportando rollos de película tras recibir instrucción del supervisor de turno...',
      recommendedClassification: 'HECHO_COMPROBADO',
      recommendedSource: 'Declaración del trabajador accidentado y supervisor de área'
    },
    {
      dimension: 'SECUENCIA_PREVIA',
      stepNumber: 2,
      dimensionLabel: '2. Secuencia Exacta de los Hechos (Minuto a Minuto)',
      knownDataFromAgae: `Relato base del reporte: "${narrative}".${ansActividad ? ` Actividad precisada: "${ansActividad}".` : ''}`,
      question: q2Question,
      adaptiveFollowUpHint: 'Describa en orden cronológico qué pasó justo antes y en el instante exacto del evento, sin asumir causas no verificadas.',
      placeholder: 'Ej: A las 09:40 a.m., al girar hacia la mesa de recepción de la laminadora, el trabajador pisó una zona con residuo/desnivel, perdió apoyo del pie derecho y al caer impactó la región parietal contra...',
      recommendedClassification: 'TESTIMONIO',
      recommendedSource: 'Entrevista al trabajador accidentado y reconstrucción en sitio'
    },
    {
      dimension: 'EQUIPOS_AGENTE',
      stepNumber: 3,
      dimensionLabel: '3. Equipos, Maquinaria, Herramientas o Agente Involucrado',
      knownDataFromAgae: q3Known,
      question: q3Question,
      adaptiveFollowUpHint: 'Especifique qué máquina, estructura o herramienta intervino en la lesión y su estado físico verificado.',
      placeholder: 'Ej: Estructura metálica de soporte de la laminadora (sin protección acolchada en bordes salientes) y carro manual portabobinas...',
      recommendedClassification: 'HECHO_COMPROBADO',
      recommendedSource: 'Inspección ocular en sitio por Equipo Investigador'
    },
    {
      dimension: 'CONDICIONES_ENTORNO',
      stepNumber: 4,
      dimensionLabel: '4. Condiciones del Entorno y Puesto de Trabajo',
      knownDataFromAgae: q4Known,
      question: q4Question,
      adaptiveFollowUpHint: 'Registre las condiciones verificables del piso, orden y aseo, iluminación, ruido o demarcación en el lugar exacto.',
      placeholder: 'Ej: Se constató en sitio presencia de recortes de material/polvillo sobre el piso epóxico cerca a la laminadora y demarcación amarilla parcialmente borrada...',
      recommendedClassification: 'HECHO_COMPROBADO',
      recommendedSource: 'Verificación in situ y registro fotográfico post-evento'
    },
    {
      dimension: 'TESTIGOS_VERSIONES',
      stepNumber: 5,
      dimensionLabel: '5. Testigos Presenciales y Coherencia de Versiones',
      knownDataFromAgae: q5Known,
      question: q5Question,
      adaptiveFollowUpHint: 'Indique nombres de testigos, qué vieron realmente (diferenciando lo visto de suposiciones) y si coincide con el relato inicial.',
      placeholder: 'Ej: El operario auxiliar Juan Pérez presenció el momento de la caída a 3 metros de distancia y confirma que el pasillo tenía retazos acumulados del turno anterior...',
      recommendedClassification: 'TESTIMONIO',
      recommendedSource: 'Declaración firmada de testigo presencial'
    },
    {
      dimension: 'PROCEDIMIENTOS_CONTROLES',
      stepNumber: 6,
      dimensionLabel: '6. Procedimientos Aplicables, Controles IPERV y EPP',
      knownDataFromAgae: q6Known,
      question: q6Question,
      adaptiveFollowUpHint: 'Verifique qué EPP llevaba puestos, si existía procedimiento estandarizado y si se había realizado chequeo preoperacional.',
      placeholder: 'Ej: El trabajador portaba botas de seguridad y gafas, pero en la zona no se exigía casco de seguridad ni se había ejecutado lista de orden y aseo al cambio de rollo...',
      recommendedClassification: 'HECHO_COMPROBADO',
      recommendedSource: 'Cotejo contra Matriz IPERV (4.1.1), Matriz EPP (4.2.6) y PTS (4.2.3)'
    },
    {
      dimension: 'ACTUACION_POSTERIOR',
      stepNumber: 7,
      dimensionLabel: '7. Actuación Posterior, Atención Médica y Aseguramiento',
      knownDataFromAgae: q7Known,
      question: q7Question,
      adaptiveFollowUpHint: 'Documente quién brindó primeros auxilios, a qué centro médico fue remitido y qué medida inmediata se tomó en el área.',
      placeholder: 'Ej: El brigadista del área valoró el hematoma craneal, se inmovilizó preventivamente, se remitió a urgencias de la clínica adscrita a la ARL y se acordonó el pasillo de la laminadora...',
      recommendedClassification: 'HECHO_COMPROBADO',
      recommendedSource: 'Reporte de brigada de emergencias y remisión médica FURAT'
    }
  ];
}

/**
 * 3. Construye automáticamente la reconstrucción cronológica de los hechos y el relato consolidado
 * exclusivamente a partir de los datos existentes y las respuestas registradas (sin inventar hechos).
 */
export function buildChronologicalReconstruction(params: {
  event: AtelRecord;
  narrativeOverride?: string;
  workerNameOverride?: string;
  workerPositionOverride?: string;
  entries: AtelInterviewEntry[];
}): {
  items: AtelInterviewReconstructionItem[];
  consolidatedNarrative: string;
} {
  const { event, narrativeOverride, workerNameOverride, workerPositionOverride, entries } = params;

  const workerName = (workerNameOverride || event.workerName || 'Trabajador por identificar').trim();
  const position = (workerPositionOverride || event.position || 'Cargo por precisar').trim();
  const area = (event.furatDetails?.areaName || event.area || 'Área del evento').trim();
  const initialNarrative = (
    narrativeOverride?.trim() ||
    event.furatDetails?.eventNarrative?.trim() ||
    event.investigation?.expandedNarrative?.trim() ||
    ''
  );

  const items: AtelInterviewReconstructionItem[] = [];
  let order = 1;

  // Hito base del reporte inicial
  items.push({
    id: 'rec-init-0',
    order: order++,
    timeOrPhase: `Contexto Inicial (${event.eventDate})`,
    description: `El trabajador ${workerName} (${position}), ubicado en "${area}" (${event.siteName || 'Sede Principal'}), desarrollaba labores operativas cuando se reportó el evento ${event.code}${event.qrReportCode ? ` (origen ${event.qrReportCode})` : ''}: "${initialNarrative || 'Sin descripción inicial'}".`,
    classification: 'HECHO_COMPROBADO',
    informationSource: `Reporte inicial ${event.qrReportCode || event.furatNumber || event.code}`,
    verified: true
  });

  const orderedDimensions: { dim: AtelInterviewDimension; phase: string }[] = [
    { dim: 'ACTIVIDAD_TAREA', phase: 'Fase 1 — Actividad y Tarea en Curso' },
    { dim: 'CONDICIONES_ENTORNO', phase: 'Fase 2 — Condiciones Previas del Entorno' },
    { dim: 'EQUIPOS_AGENTE', phase: 'Fase 3 — Equipos y Elementos Intervinientes' },
    { dim: 'SECUENCIA_PREVIA', phase: 'Fase 4 — Secuencia y Materialización del Evento' },
    { dim: 'TESTIGOS_VERSIONES', phase: 'Fase 5 — Versiones y Testimonios Recolectados' },
    { dim: 'PROCEDIMIENTOS_CONTROLES', phase: 'Fase 6 — Estado de Procedimientos, Controles y EPP' },
    { dim: 'ACTUACION_POSTERIOR', phase: 'Fase 7 — Respuesta Inmediata y Atención Posterior' }
  ];

  orderedDimensions.forEach(({ dim, phase }) => {
    const entry = entries.find(e => e.dimension === dim && e.answer.trim().length > 0);
    if (entry) {
      items.push({
        id: `rec-${entry.id}`,
        order: order++,
        timeOrPhase: phase,
        description: entry.answer.trim(),
        classification: entry.classification,
        informationSource: entry.informationSource || 'Entrevista de investigación ATEL',
        sourceRef: entry.linkedAntecedentRef,
        verified: entry.validatedByInvestigator && entry.classification !== 'HIPOTESIS'
      });
    }
  });

  // Incorporar declaraciones de testigos formales adicionales si existen en el expediente
  (event.investigation?.witnessStatements || []).forEach((ws, idx) => {
    if (ws.statement?.trim()) {
      items.push({
        id: `rec-ws-${ws.id || idx}`,
        order: order++,
        timeOrPhase: `Declaración Testigo (${ws.interviewDate || event.eventDate})`,
        description: `${ws.witnessName} (${ws.position}): "${ws.statement.trim()}"`,
        classification: 'TESTIMONIO',
        informationSource: `Acta de testimonio firmado — ${ws.witnessName}`,
        verified: true
      });
    }
  });

  const tagLabel = (c: AtelInterviewFactClassification) =>
    c === 'HECHO_COMPROBADO'
      ? '[HECHO COMPROBADO]'
      : c === 'TESTIMONIO'
      ? '[TESTIMONIO]'
      : c === 'INFORMACION_DOCUMENTAL'
      ? '[INFORMACIÓN DOCUMENTAL]'
      : '[HIPÓTESIS POR VERIFICAR]';

  const consolidatedNarrative = items
    .map(
      item =>
        `${item.order}. ${item.timeOrPhase} ${tagLabel(item.classification)}: ${item.description} (Fuente: ${item.informationSource}).`
    )
    .join('\n');

  return { items, consolidatedNarrative };
}

/**
 * 4. Identifica información faltante, posibles contradicciones y aspectos pendientes de verificar.
 */
export function analyzeReconstructionQuality(params: {
  event: AtelRecord;
  workerNameOverride?: string;
  workerPositionOverride?: string;
  entries: AtelInterviewEntry[];
  antecedents: AgaeAntecedentItem[];
}): ReconstructionQualityReport {
  const { event, workerNameOverride, workerPositionOverride, entries, antecedents } = params;

  const missingInfo: string[] = [];
  const contradictions: string[] = [];
  const pendingVerifications: string[] = [];

  const workerName = (workerNameOverride || event.workerName || '').trim();
  const position = (workerPositionOverride || event.position || '').trim();

  if (!workerName) {
    missingInfo.push('Falta seleccionar o registrar el nombre del trabajador accidentado en la Sección A.');
  }
  if (!position) {
    missingInfo.push('Falta precisar el cargo u oficio del trabajador accidentado.');
  }

  const requiredDims: { dim: AtelInterviewDimension; label: string }[] = [
    { dim: 'ACTIVIDAD_TAREA', label: 'Actividad exacta realizada al momento del evento' },
    { dim: 'SECUENCIA_PREVIA', label: 'Secuencia cronológica de los hechos (minuto a minuto)' },
    { dim: 'EQUIPOS_AGENTE', label: 'Equipos, máquinas o elementos involucrados' },
    { dim: 'CONDICIONES_ENTORNO', label: 'Condiciones del entorno (piso, iluminación, orden y aseo)' },
    { dim: 'TESTIGOS_VERSIONES', label: 'Testigos presenciales o versiones del evento' },
    { dim: 'PROCEDIMIENTOS_CONTROLES', label: 'Procedimientos aplicables, controles IPERV y EPP utilizados' },
    { dim: 'ACTUACION_POSTERIOR', label: 'Actuación posterior, primeros auxilios y aseguramiento del área' }
  ];

  requiredDims.forEach(({ dim, label }) => {
    const entry = entries.find(e => e.dimension === dim);
    if (!entry || !entry.answer.trim()) {
      missingInfo.push(`Falta responder en la entrevista: ${label}.`);
    } else if (!entry.informationSource.trim()) {
      missingInfo.push(`Falta registrar la fuente de información en el paso "${label}".`);
    }
  });

  if (!event.investigation?.evidences || event.investigation.evidences.length === 0) {
    missingInfo.push('No se han adjuntado evidencias fotográficas o documentales en la Sección B del expediente.');
  }

  // Detectar contradicciones reales
  entries.forEach(entry => {
    const normAns = normalize(entry.answer);
    const normSource = normalize(entry.informationSource);

    // 1. Marcado como HECHO_COMPROBADO pero redactado como suposición o sin fuente objetiva
    if (
      entry.classification === 'HECHO_COMPROBADO' &&
      /\b(supuestamente|al parecer|creo que|posiblemente|tal vez|se presume|hipotesis)\b/.test(normAns)
    ) {
      contradictions.push(
        `Contradicción epistémica en "${entry.dimensionLabel}": La respuesta contiene expresiones de suposición ("al parecer / posiblemente / se presume"), pero fue clasificada como HECHO COMPROBADO en lugar de HIPÓTESIS.`
      );
    }

    // 2. Marcado como HECHO_COMPROBADO cuando la fuente es únicamente testimonial sin verificación física
    if (
      entry.classification === 'HECHO_COMPROBADO' &&
      (normSource.includes('testigo') || normSource.includes('version verbal')) &&
      !normSource.includes('inspeccion') &&
      !normSource.includes('verificacion') &&
      !normSource.includes('evidencia')
    ) {
      contradictions.push(
        `Inconsistencia de clasificación en "${entry.dimensionLabel}": La fuente indicada es testimonial ("${entry.informationSource}"), por lo que debe clasificarse como TESTIMONIO hasta su comprobación objetiva.`
      );
    }

    // 3. Afirma que se cumplió un PTS cuando en AGAE 4.2.3 no figura procedimiento para el área/tarea
    if (
      entry.dimension === 'PROCEDIMIENTOS_CONTROLES' &&
      /\b(cumplio el procedimiento|siguio el procedimiento|procedimiento divulgado|tenia pts vigente)\b/.test(normAns) &&
      antecedents.some(a => a.id === 'ant-proc-gap')
    ) {
      contradictions.push(
        `Contradicción con Control Documental (4.2.3): En la entrevista se indica que existía/se cumplió el procedimiento seguro, pero en el módulo 4.2.3 de AGAE no figura ningún PTS publicado para esta área o tarea.`
      );
    }

    // 4. Afirma que no hubo testigos en TESTIGOS_VERSIONES pero el expediente tiene declaraciones registradas (o viceversa)
    if (
      entry.dimension === 'TESTIGOS_VERSIONES' &&
      /\b(sin testigos|no hubo testigos|nadie vio|estaba solo)\b/.test(normAns) &&
      ((event.furatDetails?.witnesses?.length || 0) > 0 || (event.investigation?.witnessStatements?.length || 0) > 0)
    ) {
      contradictions.push(
        `Contradicción en Testigos: La respuesta indica que no hubo testigos presenciales, pero el expediente registra testigo(s) en FURAT o declaraciones adjuntas.`
      );
    }
  });

  // Identificar aspectos pendientes de verificar
  entries.forEach(entry => {
    if (!entry.answer.trim()) return;
    if (entry.classification === 'HIPOTESIS') {
      pendingVerifications.push(
        `Hipótesis pendiente de comprobación en campo (${entry.dimensionLabel}): "${entry.answer.slice(0, 110)}${entry.answer.length > 110 ? '...' : ''}".`
      );
    } else if (!entry.validatedByInvestigator) {
      pendingVerifications.push(
        `Respuesta pendiente de validación por el investigador en "${entry.dimensionLabel}".`
      );
    }
    if (/\b(pendiente|por verificar|por confirmar|no se sabe|averiguar)\b/.test(normalize(entry.answer))) {
      pendingVerifications.push(
        `Dato marcado como "por verificar / pendiente" en ${entry.dimensionLabel}: "${entry.answer.slice(0, 100)}".`
      );
    }
  });

  antecedents.filter(a => a.isAlertOrGap).forEach(gap => {
    pendingVerifications.push(`Antecedente por verificar en ${gap.moduleLabel}: ${gap.title}.`);
  });

  const answeredCount = entries.filter(e => e.answer.trim().length > 0).length;
  const isReadyForValidation = answeredCount >= 3 && contradictions.length === 0;

  return {
    missingInfo,
    contradictions,
    pendingVerifications,
    isReadyForValidation
  };
}

/**
 * 5. Una vez validada la reconstrucción por el equipo investigador, propone causas candidatas
 * (Inmediatas, Básicas, Ishikawa 6M y 5 Porqués) basadas ESTRICTAMENTE en los hechos y testimonios
 * registrados en la entrevista y en los antecedentes reales de AGAE.
 */
export function deriveCandidateCausesFromValidatedReconstruction(params: {
  event: AtelRecord;
  entries: AtelInterviewEntry[];
  antecedents: AgaeAntecedentItem[];
}): {
  unsafeActs: string[];
  unsafeConditions: string[];
  personalFactors: string[];
  jobFactors: string[];
  ishikawa: {
    manpower: string[];
    machinery: string[];
    methods: string[];
    materials: string[];
    environment: string[];
    measurement: string[];
  };
  whys: { question: string; answer: string }[];
  rootCauseSummary: string;
} {
  const { event, entries, antecedents } = params;
  const getAns = (dim: AtelInterviewDimension) => entries.find(e => e.dimension === dim)?.answer?.trim() || '';

  const aActividad = getAns('ACTIVIDAD_TAREA');
  const aSecuencia = getAns('SECUENCIA_PREVIA');
  const aEquipos = getAns('EQUIPOS_AGENTE');
  const aEntorno = getAns('CONDICIONES_ENTORNO');
  const aProc = getAns('PROCEDIMIENTOS_CONTROLES');
  const narrative = event.investigation?.expandedNarrative || event.furatDetails?.eventNarrative || 'Evento investigado';
  const area = event.furatDetails?.areaName || event.area || 'el área operativa';

  const unsafeActs: string[] = [];
  const unsafeConditions: string[] = [];
  const personalFactors: string[] = [];
  const jobFactors: string[] = [];

  if (aSecuencia) {
    unsafeActs.push(`Secuencia operativa ejecutada durante el evento en "${area}": ${aSecuencia}`);
  }
  if (aEntorno) {
    unsafeConditions.push(`Condición verificada del entorno en "${area}": ${aEntorno}`);
  }
  if (aEquipos) {
    unsafeConditions.push(`Condición del equipo/agente involucrado: ${aEquipos}`);
  }
  if (aActividad) {
    personalFactors.push(`Ejecución de la tarea (${aActividad}) sin identificación previa del peligro latente en sitio.`);
  }
  if (aProc) {
    jobFactors.push(`Brecha en controles operacionales, procedimientos o EPP verificada: ${aProc}`);
  }

  const gapAntecedents = antecedents.filter(a => a.isAlertOrGap);
  gapAntecedents.forEach(g => {
    if (g.module === 'PROCEDIMIENTOS' || g.module === 'IPERV' || g.module === 'MANTENIMIENTO') {
      jobFactors.push(`${g.moduleLabel}: ${g.title}`);
    } else if (g.module === 'CAPACITACION') {
      personalFactors.push(`${g.moduleLabel}: ${g.title}`);
    }
  });

  const ishikawa = {
    manpower: [
      aActividad
        ? `Ejecución de la maniobra: ${aActividad}`
        : `Ejecución de tarea en "${area}" (${event.position || 'operario'})`,
      ...antecedents.filter(a => a.module === 'CAPACITACION').map(a => `${a.code}: ${a.title}`)
    ].slice(0, 3),
    machinery: [
      aEquipos || `Agente/equipo en "${area}": ${event.furatDetails?.accidentAgent || narrative}`,
      ...antecedents.filter(a => a.module === 'MANTENIMIENTO').map(a => `${a.code}: ${a.title}`)
    ].slice(0, 3),
    methods: [
      aProc || `Verificación de procedimiento seguro en "${area}"`,
      ...antecedents.filter(a => a.module === 'PROCEDIMIENTOS').map(a => `${a.code}: ${a.title}`)
    ].slice(0, 3),
    materials: [
      `Elementos y EPP en el puesto "${area}": ${aProc || 'Verificar dotación y materiales en uso'}`
    ],
    environment: [
      aEntorno || `Condiciones locativas de "${area}" al momento de "${narrative}"`
    ],
    measurement: [
      ...antecedents.filter(a => a.module === 'INSPECCIONES' || a.module === 'IPERV').map(a => `${a.code}: ${a.title}`)
    ].slice(0, 3)
  };

  const whys = [
    {
      question: '1. ¿Por qué ocurrió la lesión o evento adverso?',
      answer: aSecuencia
        ? `Porque durante "${aActividad || narrative}" en "${area}", se presentó: ${aSecuencia}`
        : `Porque se materializó el evento en "${area}": "${narrative}".`
    },
    {
      question: '2. ¿Por qué se presentó esa condición o contacto en el puesto?',
      answer: aEntorno || aEquipos
        ? `Por las condiciones presentes en el entorno y equipos: ${[aEntorno, aEquipos].filter(Boolean).join(' / ')}.`
        : `Por presencia de condición subestándar no controlada en "${area}".`
    },
    {
      question: '3. ¿Por qué las barreras preventivas existentes no evitaron el evento?',
      answer: aProc
        ? `Porque respecto a procedimientos, controles y EPP se constató: ${aProc}`
        : `Porque los controles operacionales en "${area}" resultaron insuficientes para bloquear el peligro.`
    },
    {
      question: '4. ¿Por qué no se había detectado o corregido previamente en el SG-SST?',
      answer:
        gapAntecedents.length > 0
          ? `Porque existían vacíos de control previo identificados en AGAE: ${gapAntecedents.map(g => g.title).slice(0, 2).join('; ')}.`
          : `Porque las verificaciones preoperacionales en "${area}" no advirtieron la desviación antes de iniciar la tarea.`
    },
    {
      question: '5. ¿Por qué (Causa Raíz Sistémica del SG-SST)?',
      answer: `Debilidad en el control operacional estandarizado, verificación preoperacional e intervención de peligros en "${area}" (${ [aProc, gapAntecedents[0]?.title].filter(Boolean).join(' — ') || narrative }).`
    }
  ];

  const rootCauseSummary = `Reconstrucción validada del evento ${event.code} en "${area}" ("${narrative}"): ${whys[4].answer}`;

  return {
    unsafeActs,
    unsafeConditions,
    personalFactors,
    jobFactors,
    ishikawa,
    whys,
    rootCauseSummary
  };
}

export interface AiFollowUpResult {
  needsFollowUp: boolean;
  followUpQuestion: string;
  missingDetailsSummary: string;
  suggestedClassification: AtelInterviewFactClassification;
}

/**
 * 6. Pregunta complementaria inteligente (IA) cuando una respuesta está incompleta.
 * No inventa hechos ni altera el sentido de lo declarado.
 */
export async function generateAiInterviewFollowUp(params: {
  event: AtelRecord;
  dimensionLabel: string;
  questionAsked: string;
  transcript: string;
  participantRole: string;
  antecedents: AgaeAntecedentItem[];
}): Promise<AiFollowUpResult> {
  const { event, dimensionLabel, questionAsked, transcript, participantRole, antecedents } = params;

  const fallback: AiFollowUpResult = {
    needsFollowUp: transcript.trim().length < 35,
    followUpQuestion:
      transcript.trim().length < 35
        ? `La respuesta es breve. ¿Puede precisar exactamente qué hacía en ese momento, qué equipo o elemento estaba cerca y quién más presenció el hecho?`
        : '',
    missingDetailsSummary:
      transcript.trim().length < 35 ? 'Respuesta muy corta; conviene ampliar secuencia y condiciones.' : '',
    suggestedClassification: participantRole === 'ACCIDENTADO' || participantRole === 'TESTIGO' ? 'TESTIMONIO' : 'HIPOTESIS'
  };

  if (!transcript.trim()) return fallback;

  const res = await askGeminiSst<AiFollowUpResult>({
    module: 'ASSISTANT',
    expectJson: true,
    prompt: `Eres un investigador SST experto en Resolución 1401 de 2007 (Colombia).
Analiza la respuesta dada por un ${participantRole} en la entrevista de investigación ATEL.
Reglas estrictas:
- NO inventes hechos, causas ni nombres que no estén en la respuesta.
- NO conviertas declaraciones parciales en hechos comprobados.
- Si falta información clave (qué maniobra exacta hacía, secuencia previa, estado de guardas/controles, entorno o testigos), formula UNA pregunta complementaria clara y respetuosa.
- Si la respuesta ya es suficientemente clara, pon needsFollowUp: false y followUpQuestion: "".
- suggestedClassification debe ser: "HECHO_COMPROBADO", "TESTIMONIO", "INFORMACION_DOCUMENTAL" o "HIPOTESIS".

Devuelve JSON exacto:
{
  "needsFollowUp": boolean,
  "followUpQuestion": string,
  "missingDetailsSummary": string,
  "suggestedClassification": "HECHO_COMPROBADO" | "TESTIMONIO" | "INFORMACION_DOCUMENTAL" | "HIPOTESIS"
}`,
    context: {
      evento: {
        codigo: event.code,
        fecha: event.eventDate,
        area: event.furatDetails?.areaName || event.area,
        relatoInicial: event.furatDetails?.eventNarrative
      },
      dimension: dimensionLabel,
      preguntaRealizada: questionAsked,
      respuestaTranscrita: transcript,
      antecedentesAgae: antecedents.slice(0, 6).map(a => `${a.moduleLabel} (${a.code}): ${a.title}`)
    }
  });

  if (res.ok && res.json && typeof res.json.needsFollowUp === 'boolean') {
    return res.json;
  }
  return fallback;
}

export interface AiCausalSuggestionItem {
  id: string;
  category: 'ACTO_SUBESTANDAR' | 'CONDICION_SUBESTANDAR' | 'FACTOR_PERSONAL' | 'FACTOR_TRABAJO';
  description: string;
  justification: string;
  linkedEvidence: string;
  status: 'PROPUESTA' | 'ACEPTADA' | 'EDITADA' | 'DESCARTADA';
}

/**
 * 7. Análisis causal asistido por IA (Causas Inmediatas, Básicas y 5 Porqués únicamente).
 * Basado estrictamente en hechos, testimonios, documentos y evidencias disponibles.
 * No atribuye culpa automática al trabajador ni asume que falta de registro = inexistencia.
 */
export async function generateAiCausalSuggestions(params: {
  event: AtelRecord;
  entries: AtelInterviewEntry[];
  antecedents: AgaeAntecedentItem[];
}): Promise<{
  suggestions: AiCausalSuggestionItem[];
  whys: { question: string; answer: string }[];
  rootCauseSummary: string;
  usedAi: boolean;
}> {
  const { event, entries, antecedents } = params;
  const deterministic = deriveCandidateCausesFromValidatedReconstruction({ event, entries, antecedents });

  const buildFallbackSuggestions = (): AiCausalSuggestionItem[] => {
    const items: AiCausalSuggestionItem[] = [];
    deterministic.unsafeActs.forEach((d, idx) =>
      items.push({
        id: `sug-act-${idx}`,
        category: 'ACTO_SUBESTANDAR',
        description: d,
        justification: 'Derivado de la secuencia operativa declarada en entrevista.',
        linkedEvidence: 'Entrevista / Reconstrucción cronológica',
        status: 'PROPUESTA'
      })
    );
    deterministic.unsafeConditions.forEach((d, idx) =>
      items.push({
        id: `sug-cond-${idx}`,
        category: 'CONDICION_SUBESTANDAR',
        description: d,
        justification: 'Condición física, de máquina o entorno reportada en el expediente.',
        linkedEvidence: 'Inspección / Entorno / Activos',
        status: 'PROPUESTA'
      })
    );
    deterministic.personalFactors.forEach((d, idx) =>
      items.push({
        id: `sug-pers-${idx}`,
        category: 'FACTOR_PERSONAL',
        description: d,
        justification: 'Factor asociado a información, entrenamiento o percepción del riesgo por verificar.',
        linkedEvidence: 'Capacitación / Entrevista',
        status: 'PROPUESTA'
      })
    );
    deterministic.jobFactors.forEach((d, idx) =>
      items.push({
        id: `sug-job-${idx}`,
        category: 'FACTOR_TRABAJO',
        description: d,
        justification: 'Brecha de control operacional, procedimiento o mantenimiento detectada en consulta AGAE.',
        linkedEvidence: 'IPERV / PTS / Mantenimiento',
        status: 'PROPUESTA'
      })
    );
    return items;
  };

  const res = await askGeminiSst<{
    suggestions: Array<{
      category: 'ACTO_SUBESTANDAR' | 'CONDICION_SUBESTANDAR' | 'FACTOR_PERSONAL' | 'FACTOR_TRABAJO';
      description: string;
      justification: string;
      linkedEvidence: string;
    }>;
    whys: Array<{ question: string; answer: string }>;
    rootCauseSummary: string;
  }>({
    module: 'ASSISTANT',
    expectJson: true,
    prompt: `Eres un especialista en investigación de accidentes laborales (Resolución 1401 de 2007 Colombia, NTC 3701 y 5 Porqués).
Analiza ÚNICAMENTE la información disponible del expediente ATEL y los antecedentes consultados en AGAE.
Reglas OBLIGATORIAS:
1. NO atribuyas responsabilidad automática al trabajador ni redactes juicios de culpa.
2. NO presentes hipótesis como hechos confirmados; indica cuando algo requiere verificación.
3. NO asumas que la ausencia de un registro digital demuestra por sí sola que una actividad o control no existía.
4. Usa EXCLUSIVAMENTE la metodología de Causas Inmediatas (Actos/Condiciones subestándar), Causas Básicas (Factores personales/del trabajo) y 5 Porqués.
5. Cada causa sugerida debe incluir su justificación técnica y la evidencia o fuente asociada.

Devuelve JSON exacto:
{
  "suggestions": [
    {
      "category": "ACTO_SUBESTANDAR" | "CONDICION_SUBESTANDAR" | "FACTOR_PERSONAL" | "FACTOR_TRABAJO",
      "description": string,
      "justification": string,
      "linkedEvidence": string
    }
  ],
  "whys": [
    { "question": "1. ¿Por qué ...?", "answer": string }
  ],
  "rootCauseSummary": string
}`,
    context: {
      evento: {
        codigo: event.code,
        tipo: event.eventType,
        fecha: event.eventDate,
        area: event.furatDetails?.areaName || event.area,
        cargo: event.position,
        relatoInicial: event.furatDetails?.eventNarrative,
        agente: event.furatDetails?.accidentAgent,
        mecanismo: event.furatDetails?.accidentMechanism,
        lesion: event.furatDetails?.bodyPartAffected
      },
      entrevistasYHechos: entries.map(e => ({
        dimension: e.dimensionLabel,
        clasificacion: e.classification,
        fuente: e.informationSource,
        contenido: e.answer
      })),
      evidenciasAdjuntas: (event.investigation?.evidences || []).map(ev => `${ev.type}: ${ev.name} (${ev.notes || 'sin nota'})`),
      antecedentesAgae: antecedents.map(a => ({
        modulo: a.moduleLabel,
        codigo: a.code,
        titulo: a.title,
        resumen: a.summary,
        alerta: a.isAlertOrGap
      }))
    }
  });

  if (res.ok && res.json && Array.isArray(res.json.suggestions) && res.json.suggestions.length > 0) {
    return {
      suggestions: res.json.suggestions.map((s: { category: AiCausalSuggestionItem['category']; description: string; justification: string; linkedEvidence: string }, idx: number) => ({
        id: `ai-sug-${Date.now()}-${idx}`,
        category: s.category,
        description: s.description,
        justification: s.justification,
        linkedEvidence: s.linkedEvidence,
        status: 'PROPUESTA' as const
      })),
      whys: Array.isArray(res.json.whys) && res.json.whys.length > 0 ? res.json.whys.slice(0, 5) : deterministic.whys,
      rootCauseSummary: res.json.rootCauseSummary || deterministic.rootCauseSummary,
      usedAi: true
    };
  }

  return {
    suggestions: buildFallbackSuggestions(),
    whys: deterministic.whys,
    rootCauseSummary: deterministic.rootCauseSummary,
    usedAi: false
  };
}

