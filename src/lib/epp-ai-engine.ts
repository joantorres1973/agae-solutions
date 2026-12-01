// src/lib/epp-ai-engine.ts
import { askGeminiSst } from '@/lib/gemini-client';
import {
  EppBodyZone,
  EppIllustrationType,
  EppMatrixDefinition
} from '@/types/prevention-controls';

export interface AiEppClarificationQuestion {
  id: string;
  fieldKey: string;
  question: string;
  hint: string;
}

export interface AiEppCompatibilityWarning {
  id: string;
  title: string;
  detail: string;
  severity: 'HIGH' | 'MEDIUM';
}

export interface AiEppRawRecommendation {
  eppName: string;
  bodyZone: string;
  hazardAndRisk: string;
  justifyingActivity: string;
  typeAndDesign: string;
  material: string;
  protectionLevelClass: string;
  verifiableStandard: string;
  restrictionsAndIncompatibilities: string;
  selectionUseReplacementCriteria: string;
  estimatedUsefulLifeDays?: number;
}

export interface AiEppStructuredResponse {
  needsClarification?: boolean;
  clarificationQuestions?: AiEppClarificationQuestion[];
  compatibilityWarnings?: AiEppCompatibilityWarning[];
  exposureNotes?: string[];
  recommendations?: AiEppRawRecommendation[];
}

export interface EppAnalysisInputContext {
  organizationName?: string;
  economicActivity?: string;
  ciiu?: string;
  area: string;
  jobRole: string;
  specificActivity: string;
  clarificationAnswers?: Record<string, string>;
  workersCount: number;
  workerTaskNotes: string[];
  ipervHazards: Array<{
    code?: string;
    classification?: string;
    hazardTitle?: string;
    hazardDescription?: string;
    mainRisk?: string;
    existingControls?: string;
  }>;
  linkedAssets: Array<{
    code?: string;
    name?: string;
    category?: string;
    locationDetails?: string;
    status?: string;
  }>;
  eppTrainings: Array<{
    code?: string;
    topic?: string;
    status?: string;
  }>;
}

export interface EppAiAnalysisResult {
  ok: boolean;
  source: 'AI_API' | 'FALLBACK_OFFLINE';
  model?: string;
  error?: string;
  needsClarification: boolean;
  clarificationQuestions: AiEppClarificationQuestion[];
  compatibilityWarnings: AiEppCompatibilityWarning[];
  exposureNotes: string[];
  items: EppMatrixDefinition[];
}

const VALID_BODY_ZONES: EppBodyZone[] = [
  'CABEZA',
  'OJOS_Y_ROSTRO',
  'AUDICION',
  'RESPIRATORIA',
  'MANOS_Y_BRAZOS',
  'PIES_Y_PIERNAS',
  'CUERPO_ENTERO_ALTURAS'
];

export function normalizeBodyZone(raw?: string): EppBodyZone {
  const up = (raw || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (VALID_BODY_ZONES.includes(up as EppBodyZone)) return up as EppBodyZone;
  if (/CABEZ|CRAN/.test(up)) return 'CABEZA';
  if (/OJO|CARA|ROSTRO|FACIAL|VISU/.test(up)) return 'OJOS_Y_ROSTRO';
  if (/OIDO|AUDI|ACUST/.test(up)) return 'AUDICION';
  if (/RESPIR|PULM|NASAL|VAPOR/.test(up)) return 'RESPIRATORIA';
  if (/MANO|BRAZ|DEDO/.test(up)) return 'MANOS_Y_BRAZOS';
  if (/PIE|PIERNA|CALZADO|BOTA/.test(up)) return 'PIES_Y_PIERNAS';
  return 'CUERPO_ENTERO_ALTURAS';
}

export function inferIllustrationType(zone: EppBodyZone, name: string, material: string): EppIllustrationType {
  const txt = `${name} ${material}`.toLowerCase();
  if (zone === 'CABEZA') return 'HELMET';
  if (zone === 'OJOS_Y_ROSTRO') {
    return /careta|soldad|pantalla|facial/.test(txt) ? 'FACESHIELD_WELDING' : 'GLASSES';
  }
  if (zone === 'AUDICION') return 'EARMUFFS';
  if (zone === 'RESPIRATORIA') return 'RESPIRATOR';
  if (zone === 'MANOS_Y_BRAZOS') {
    if (/diel[eé]ctric|aislant/.test(txt)) return 'GLOVES_DIELECTRIC';
    if (/nitrilo|neopreno|qu[ií]mic|solvente|pvc/.test(txt)) return 'GLOVES_CHEMICAL';
    return 'GLOVES_CUT';
  }
  if (zone === 'PIES_Y_PIERNAS') return 'BOOTS';
  if (/arn[eé]s|altura|eslinga|l[ií]nea de vida/.test(txt)) return 'HARNESS';
  return 'VEST_APRON';
}

function buildShortCode(zone: EppBodyZone, idx: number): string {
  const prefixMap: Record<EppBodyZone, string> = {
    CABEZA: 'CAB',
    OJOS_Y_ROSTRO: 'OJO',
    AUDICION: 'AUD',
    RESPIRATORIA: 'RES',
    MANOS_Y_BRAZOS: 'MAN',
    PIES_Y_PIERNAS: 'PIE',
    CUERPO_ENTERO_ALTURAS: 'CUE'
  };
  return `EPP-${prefixMap[zone]}-${String(idx + 1).padStart(2, '0')}`;
}

export function mapRawRecommendationsToDefinitions(
  rawList: AiEppRawRecommendation[],
  jobRole: string,
  isAiGenerated = true
): EppMatrixDefinition[] {
  return rawList
    .filter(r => r && (r.eppName || '').trim().length > 0)
    .map((r, idx) => {
      const zone = normalizeBodyZone(r.bodyZone);
      const eppCode = buildShortCode(zone, idx);
      const eppName = r.eppName.trim();
      const material = (r.material || 'Por verificar según ficha técnica del fabricante').trim();
      const typeAndDesign = (r.typeAndDesign || 'Por definir según ficha técnica').trim();
      const level = (r.protectionLevelClass || 'No especificado en contexto; verificar con ficha técnica').trim();
      const standard = (r.verifiableStandard || 'Por verificar norma técnica aplicable con proveedor').trim();
      const restrictions = (r.restrictionsAndIncompatibilities || 'Verificar compatibilidad con otros EPP y condiciones de la tarea').trim();
      const criteria = (r.selectionUseReplacementCriteria || 'Inspeccionar antes de cada uso y reponer ante deterioro o pérdida de capacidad protectora').trim();
      const usefulDays = Number.isFinite(Number(r.estimatedUsefulLifeDays)) && Number(r.estimatedUsefulLifeDays) > 0
        ? Math.round(Number(r.estimatedUsefulLifeDays))
        : 180;

      return {
        id: `epp-ai-${Date.now()}-${idx}`,
        eppCode,
        eppName,
        bodyZone: zone,
        illustrationType: inferIllustrationType(zone, eppName, material),
        standardNormativeCert: standard,
        technicalFeatures: `${typeAndDesign}. Material: ${material}`,
        targetJobRoles: [jobRole],
        protectionAgainstHazards: (r.hazardAndRisk || 'Según análisis de peligros IPERV').trim(),
        justifyingActivity: (r.justifyingActivity || 'Actividad del cargo').trim(),
        estimatedUsefulLifeDays: usefulDays,
        maintenanceInstructions: criteria,
        shortSummary: (r.justifyingActivity || r.hazardAndRisk || '').trim(),
        recommendedTypeAndDesign: typeAndDesign,
        materialAndTechSpecs: material,
        protectionLevelClass: level,
        availableSizes: 'Ajustable / Por definir según talla del trabajador',
        keyHighlights: [
          level.slice(0, 44),
          standard.slice(0, 44)
        ],
        usageRecommendations: criteria,
        replacementCriteria: criteria,
        selectionCriteria: criteria,
        restrictionsAndIncompatibilities: restrictions,
        importantNote: isAiGenerated
          ? 'Recomendación generada dinámicamente por IA. Requiere validación técnica del profesional SG-SST.'
          : 'Análisis preliminar sin conexión a IA; validar especificaciones técnicas.',
        isAiGenerated,
        reviewStatus: 'CONSERVADO'
      };
    });
}

function validateAiJsonShape(raw: unknown): raw is AiEppStructuredResponse {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  const hasRecs = Array.isArray(obj.recommendations);
  const hasQuestions = Array.isArray(obj.clarificationQuestions);
  return hasRecs || hasQuestions;
}

/**
 * Ejecuta el análisis técnico dinámico con la API de IA conectada (/api/ia-gemini.php)
 * solicitando respuesta JSON estrictamente estructurada.
 */
export async function analyzeRoleEppWithAi(ctx: EppAnalysisInputContext): Promise<EppAiAnalysisResult> {
  const prompt = `Analiza el cargo "${ctx.jobRole}" en el área "${ctx.area}" y determina dinámicamente TODOS los Elementos de Protección Personal (EPP) requeridos.

REGLAS OBLIGATORIAS:
1. NO uses una lista fija de 6 EPP. Genera únicamente los EPP técnicamente necesarios para esta actividad, peligros IPERV y maquinaria vinculada (pueden ser 2, 5, 8, 12 o los que correspondan).
2. NO inventes certificaciones, normas técnicas, niveles de protección ni marcas comerciales. Si un dato (tensión eléctrica, dBA de ruido, sustancia química/FDS, tipo de partícula, altura exacta) no está en el contexto, coloca "Por verificar con ficha técnica / medición higiénica" y agrégalo en clarificationQuestions.
3. Si falta información crítica para definir el EPP, marca "needsClarification": true y formula preguntas concretas en "clarificationQuestions".
4. Advierte explícitamente sobre incompatibilidades en "compatibilityWarnings" (especialmente GUANTES vs maquinaria con partes rotativas/rodillos/cuchillas/tornos, gafas + orejeras, careta sin gafas primarias, respirador + vello facial).
5. Si hay varios trabajadores en el cargo con tareas distintas, inclúyelo en "exposureNotes" aclarando que no se debe asumir exposición idéntica.

DEVUELVE EXCLUSIVAMENTE UN OBJETO JSON VÁLIDO con esta estructura exacta:
{
  "needsClarification": boolean,
  "clarificationQuestions": [
    { "id": "q1", "fieldKey": "tension_electrica", "question": "...", "hint": "..." }
  ],
  "compatibilityWarnings": [
    { "id": "w1", "title": "...", "detail": "...", "severity": "HIGH" | "MEDIUM" }
  ],
  "exposureNotes": ["..."],
  "recommendations": [
    {
      "eppName": "Nombre técnico del EPP",
      "bodyZone": "CABEZA | OJOS_Y_ROSTRO | AUDICION | RESPIRATORIA | MANOS_Y_BRAZOS | PIES_Y_PIERNAS | CUERPO_ENTERO_ALTURAS",
      "hazardAndRisk": "Peligro y riesgo asociado",
      "justifyingActivity": "Actividad específica que justifica su uso",
      "typeAndDesign": "Tipo y características técnicas",
      "material": "Material constructivo",
      "protectionLevelClass": "Nivel o clasificación de protección (o indicar si no aplica / por verificar)",
      "verifiableStandard": "Norma técnica verificable (ej. ANSI/NTC/EN aplicable, o indicar por verificar sin inventar)",
      "restrictionsAndIncompatibilities": "Restricciones e incompatibilidades de uso",
      "selectionUseReplacementCriteria": "Criterios de selección, uso y reposición",
      "estimatedUsefulLifeDays": 180
    }
  ]
}`;

  const response = await askGeminiSst<AiEppStructuredResponse>({
    module: 'EPP',
    prompt,
    expectJson: true,
    context: {
      organization: {
        name: ctx.organizationName,
        economicActivity: ctx.economicActivity,
        ciiu: ctx.ciiu
      },
      area: ctx.area,
      jobRole: ctx.jobRole,
      specificActivity: ctx.specificActivity,
      clarificationAnswers: ctx.clarificationAnswers || {},
      workersInRole: {
        count: ctx.workersCount,
        taskObservations: ctx.workerTaskNotes
      },
      ipervHazards: ctx.ipervHazards,
      linkedMachineryAndAssets: ctx.linkedAssets,
      eppTrainings: ctx.eppTrainings
    }
  });

  if (response.ok) {
    let parsed: AiEppStructuredResponse | null = null;
    if (validateAiJsonShape(response.json)) {
      parsed = response.json;
    } else if (response.text) {
      try {
        const cleaned = response.text.replace(/^```json\s*|\s*```$/gm, '').trim();
        const maybe = JSON.parse(cleaned);
        if (validateAiJsonShape(maybe)) parsed = maybe;
      } catch {
        parsed = null;
      }
    }

    if (parsed) {
      const recs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];
      const items = mapRawRecommendationsToDefinitions(recs, ctx.jobRole, true);
      return {
        ok: true,
        source: 'AI_API',
        model: response.model,
        needsClarification: Boolean(parsed.needsClarification) || (parsed.clarificationQuestions?.length || 0) > 0,
        clarificationQuestions: Array.isArray(parsed.clarificationQuestions) ? parsed.clarificationQuestions : [],
        compatibilityWarnings: Array.isArray(parsed.compatibilityWarnings) ? parsed.compatibilityWarnings : [],
        exposureNotes: Array.isArray(parsed.exposureNotes) ? parsed.exposureNotes : [],
        items
      };
    }
  }

  // Fallback dinámico (NO lista fija de 6) cuando el servidor IA no está configurado o falla la red
  return buildDynamicFallbackAnalysis(ctx, response.error);
}

function buildDynamicFallbackAnalysis(
  ctx: EppAnalysisInputContext,
  apiError?: string
): EppAiAnalysisResult {
  const combined = [
    ctx.area,
    ctx.jobRole,
    ctx.specificActivity,
    Object.values(ctx.clarificationAnswers || {}).join(' '),
    ctx.ipervHazards.map(h => `${h.classification} ${h.hazardTitle} ${h.hazardDescription} ${h.mainRisk}`).join(' '),
    ctx.linkedAssets.map(a => `${a.name} ${a.category}`).join(' ')
  ]
    .join(' ')
    .toLowerCase();

  const questions: AiEppClarificationQuestion[] = [];
  const warnings: AiEppCompatibilityWarning[] = [];
  const exposureNotes: string[] = [];
  const recs: AiEppRawRecommendation[] = [];

  if (ctx.workersCount > 1) {
    exposureNotes.push(
      `Se detectaron ${ctx.workersCount} trabajador(es) en "${ctx.jobRole}". Verifique si todos ejecutan exactamente las mismas tareas antes de asignar dotación idéntica.`
    );
  }
  if (ctx.ipervHazards.length === 0) {
    questions.push({
      id: 'q-iperv',
      fieldKey: 'iperv_faltante',
      question: `No se encontraron peligros en IPERV para "${ctx.jobRole}" en "${ctx.area}". ¿Qué energías, máquinas o sustancias manipula?`,
      hint: 'Ej: ruido >85 dBA, solventes orgánicos, partes rotativas, baja tensión <1000 V, trabajo en alturas >2m.'
    });
  }
  if ((ctx.specificActivity || '').trim().length < 20) {
    questions.push({
      id: 'q-act',
      fieldKey: 'detalle_actividad',
      question: 'La descripción de la actividad es breve. ¿Qué herramientas, equipos o materiales manipula directamente?',
      hint: 'Detalle la tarea principal para evitar recomendaciones genéricas.'
    });
  }

  const hasRotating = /rodillo|torno|taladro|sierra|guillotina|prensa|cuchilla|eje|rotat|refilad|laminad/.test(combined);
  const hasMechanical = hasRotating || /maquin|herramienta|carga|bodega|almac|corte|mantenimient|construcc/.test(combined);
  const hasChemical = /qu[ií]mic|tinta|solvente|pintur|limpiez|hipoclorito|vapor|aerosol|sga/.test(combined);
  const hasNoise = /ruido|compresor|prensa|motor|planta|decibel|dba|taladro|esmeril/.test(combined);
  const hasHeights = /altura|andamio|escalera|cubierta|techo|2\.?0\s*m|izaje/.test(combined);
  const hasElectrical = /el[eé]ctric|tablero|tensi[oó]n|volt|retie|baja tensi|media tensi/.test(combined);
  const hasWelding = /soldad|esmeril|caliente|arco|chispa/.test(combined);

  if (hasChemical && !/fds|ficha|tinta|solvente|alcohol|hipoclorito|acetona/.test(Object.values(ctx.clarificationAnswers || {}).join(' ').toLowerCase())) {
    questions.push({
      id: 'q-chem',
      fieldKey: 'agente_quimico',
      question: 'Se detectó exposición química. ¿Cuál es la sustancia específica y qué indica su FDS (Sección 8)?',
      hint: 'Necesario para definir cartucho respiratorio y polímero exacto del guante sin inventar especificaciones.'
    });
  }

  if (hasMechanical || hasHeights || hasElectrical) {
    recs.push({
      eppName: hasElectrical ? 'Casco de seguridad dieléctrico con barbuquejo' : 'Casco de seguridad industrial',
      bodyZone: 'CABEZA',
      hazardAndRisk: hasElectrical
        ? 'Impacto por objetos y contacto eléctrico accidental en cabeza'
        : 'Golpes contra objetos fijos o caída de objetos/materiales',
      justifyingActivity: ctx.specificActivity || `Operación en ${ctx.area}`,
      typeAndDesign: 'Casquete en polietileno/ABS de alta densidad con suspensión de 4 o 6 puntos',
      material: 'Polietileno de alta densidad (HDPE) o ABS',
      protectionLevelClass: hasElectrical ? 'Clase E (dieléctrico — verificar tensión con ficha técnica)' : 'Tipo I (impacto superior)',
      verifiableStandard: 'ANSI/ISEA Z89.1 / NTC 1523 (verificar marcado en casquete)',
      restrictionsAndIncompatibilities: hasElectrical ? 'No perforar, pintar ni usar solventes sobre el casquete para conservar rigidez dieléctrica.' : 'Reemplazar tras cualquier impacto severo aunque no presente grietas visibles.',
      selectionUseReplacementCriteria: 'Inspección visual diaria de tafilete y casquete; reposición cada 2-5 años según fabricante o ante fisura.',
      estimatedUsefulLifeDays: 730
    });
  }

  if (hasMechanical || hasChemical || hasWelding) {
    recs.push({
      eppName: hasChemical ? 'Monogafas de seguridad ventilación indirecta / antiempañante' : 'Gafas de seguridad en policarbonato con protección lateral',
      bodyZone: 'OJOS_Y_ROSTRO',
      hazardAndRisk: hasChemical
        ? 'Salpicaduras de sustancias químicas y proyección de partículas'
        : 'Proyección de partículas sólidas, virutas o polvo',
      justifyingActivity: ctx.specificActivity || `Operación en ${ctx.area}`,
      typeAndDesign: hasChemical ? 'Diseño cerrado con banda elástica y sello perimetral' : 'Lente envolvente claro antiempañante y antirrayadura',
      material: 'Policarbonato óptico de alto impacto',
      protectionLevelClass: 'Alto impacto (Z87+ — verificar marcado en lente y marco)',
      verifiableStandard: 'ANSI/ISEA Z87.1 / NTC 1825 (verificar certificado del proveedor)',
      restrictionsAndIncompatibilities: 'Si se usan orejeras tipo copa, elegir gafas de patilla plana para no romper el sello acústico.',
      selectionUseReplacementCriteria: 'Limpiar con paño de microfibra; reponer cuando el lente presente rayones que reduzcan visibilidad.',
      estimatedUsefulLifeDays: 180
    });
  }

  if (hasRotating) {
    warnings.push({
      id: 'w-rotating-gloves',
      title: 'ADVERTENCIA CRÍTICA: Guantes en maquinaria con partes rotativas',
      detail: 'Se detectaron equipos con partes en movimiento/rotativas (rodillos, ejes, cuchillas, prensas). Está PROHIBIDO usar guantes durante el contacto directo con partes rotativas por riesgo de atrapamiento y arrastre; usar únicamente en manipulación de material con máquina detenida/LOTO.',
      severity: 'HIGH'
    });
  }

  if (hasChemical) {
    recs.push({
      eppName: 'Guantes de protección química (Nitrilo / Neopreno según FDS)',
      bodyZone: 'MANOS_Y_BRAZOS',
      hazardAndRisk: 'Contacto dérmico con solventes, tintas o sustancias químicas (dermatitis / absorción)',
      justifyingActivity: ctx.specificActivity || 'Manipulación de insumos químicos',
      typeAndDesign: 'Guante impermeable de caña media/larga texturizado en palma',
      material: 'Nitrilo o neopreno compatible con la FDS del producto',
      protectionLevelClass: 'Permeación química — verificar tabla de compatibilidad con la FDS',
      verifiableStandard: 'EN ISO 374 / ANSI/ISEA 105 (verificar ficha técnica)',
      restrictionsAndIncompatibilities: hasRotating ? 'NO usar con partes rotativas en movimiento por riesgo de atrapamiento.' : 'Descartar si presenta hinchazón, cambio de color o perforación.',
      selectionUseReplacementCriteria: 'Verificar resistencia química exacta contra la Sección 8 de la FDS antes de entregar.',
      estimatedUsefulLifeDays: 30
    });
  } else if (hasMechanical) {
    recs.push({
      eppName: 'Guantes de protección mecánica',
      bodyZone: 'MANOS_Y_BRAZOS',
      hazardAndRisk: 'Cortes, abrasión, pinchazos o manipulación manual de cargas',
      justifyingActivity: ctx.specificActivity || `Manipulación de materiales en ${ctx.area}`,
      typeAndDesign: 'Tejido ergonómico con recubrimiento antideslizante en palma',
      material: 'HPPE / Nylon con recubrimiento en nitrilo o poliuretano',
      protectionLevelClass: 'Nivel de corte/abrasión por definir según riesgo de la tarea',
      verifiableStandard: 'EN 388 / ANSI/ISEA 105 (verificar pictograma)',
      restrictionsAndIncompatibilities: hasRotating ? 'PROHIBIDO su uso durante operación directa de partes rotativas, rodillos o ejes en movimiento.' : 'No usar para manipulación de químicos líquidos ni trabajos eléctricos energizados.',
      selectionUseReplacementCriteria: 'Reponer cuando el recubrimiento pierda agarre o existan rasgaduras.',
      estimatedUsefulLifeDays: 60
    });
  }

  if (hasNoise) {
    recs.push({
      eppName: 'Protector auditivo (Inserción o Copa según medición de ruido)',
      bodyZone: 'AUDICION',
      hazardAndRisk: 'Exposición a ruido continuo o intermitente (fatiga auditiva / hipoacusia)',
      justifyingActivity: ctx.specificActivity || `Permanencia en ${ctx.area}`,
      typeAndDesign: 'Tipo inserción moldeable o tipo copa con diadema/anclaje a casco',
      material: 'Silicona hipoalergénica / ABS con almohadillas acústicas',
      protectionLevelClass: 'NRR por confirmar según estudio de sonometría/dosimetría en el área',
      verifiableStandard: 'ANSI S3.19 / EN 352 (verificar NRR certificado)',
      restrictionsAndIncompatibilities: 'Si se usa tipo copa junto con gafas de seguridad, verificar sello hermético alrededor de la patilla.',
      selectionUseReplacementCriteria: 'Lavar periódicamente; reemplazar almohadillas o tapones cuando pierdan elasticidad.',
      estimatedUsefulLifeDays: 180
    });
  }

  if (hasChemical) {
    recs.push({
      eppName: 'Respirador media cara con cartuchos/filtros según FDS',
      bodyZone: 'RESPIRATORIA',
      hazardAndRisk: 'Inhalación de vapores orgánicos, gases o material particulado',
      justifyingActivity: ctx.specificActivity || 'Exposición a agentes químicos en el puesto',
      typeAndDesign: 'Pieza facial media cara elastomérica con doble cartucho reemplazable',
      material: 'Silicona o elastómero termoplástico con carbón activado / filtro P100',
      protectionLevelClass: 'Cartucho específico según FDS (ej. OV para vapores orgánicos — por confirmar)',
      verifiableStandard: 'NIOSH 42 CFR 84 / NTC 1584 (verificar aprobación NIOSH en empaque)',
      restrictionsAndIncompatibilities: 'Requiere rostro libre de barba en la línea de sello. Prohibido en atmósferas con O₂ < 19.5%.',
      selectionUseReplacementCriteria: 'Realizar prueba de ajuste; cambiar cartuchos al percibir olor/sabor o según cronograma de saturación.',
      estimatedUsefulLifeDays: 365
    });
  }

  if (hasHeights) {
    recs.push({
      eppName: 'Arnés de cuerpo completo con eslinga absorbedora de energía',
      bodyZone: 'CUERPO_ENTERO_ALTURAS',
      hazardAndRisk: 'Caída de diferente nivel (> 2.0 m)',
      justifyingActivity: ctx.specificActivity || 'Trabajo seguro en alturas',
      typeAndDesign: 'Arnés multipropósito con argolla dorsal y eslinga en Y con absorbedor',
      material: 'Reata en poliéster/nylon de alta tenacidad y herrajes en acero forjado',
      protectionLevelClass: 'Capacidad mínima 5.000 lb (22.2 kN) — verificar etiqueta',
      verifiableStandard: 'ANSI/ASSP Z359.11 / Resolución 4272 de 2021',
      restrictionsAndIncompatibilities: 'Requiere certificación vigente de Trabajo Seguro en Alturas y punto de anclaje certificado.',
      selectionUseReplacementCriteria: 'Inspección preoperacional antes de cada ascenso y revisión anual por persona competente.',
      estimatedUsefulLifeDays: 365
    });
  }

  // Calzado de seguridad (casi siempre requerido en operación, planta, bodega o ingreso a planta)
  recs.push({
    eppName: hasElectrical ? 'Calzado de seguridad dieléctrico con puntera' : 'Calzado de seguridad con puntera y suela antideslizante',
    bodyZone: 'PIES_Y_PIERNAS',
    hazardAndRisk: hasElectrical
      ? 'Aplastamiento de dedos, resbalones y contacto eléctrico indirecto'
      : 'Golpes por caída de objetos, pisadas o resbalones en superficie de trabajo',
    justifyingActivity: ctx.specificActivity || `Desplazamiento y operación en ${ctx.area}`,
    typeAndDesign: 'Bota de seguridad ergonómica caña media con suela bidensidad antideslizante',
    material: 'Cuero flor / microfibra con puntera en composite o acero (composite si hay riesgo eléctrico)',
    protectionLevelClass: hasElectrical ? 'EH / Dieléctrico (verificar ficha técnica)' : 'Impacto 200 J / Compresión 15 kN',
    verifiableStandard: 'ASTM F2413 / NTC ISO 20345 (verificar etiqueta interna)',
    restrictionsAndIncompatibilities: hasElectrical ? 'Prohibida puntera metálica expuesta en trabajos eléctricos.' : 'Mantener suela libre de grasas o desgaste liso.',
    selectionUseReplacementCriteria: 'Reponer cuando la puntera quede expuesta, se despegue la suela o pierda grabado antideslizante.',
    estimatedUsefulLifeDays: 365
  });

  const items = mapRawRecommendationsToDefinitions(recs, ctx.jobRole, false);
  return {
    ok: false,
    source: 'FALLBACK_OFFLINE',
    error: apiError || 'IA_NO_CONFIGURADA',
    needsClarification: questions.length > 0,
    clarificationQuestions: questions,
    compatibilityWarnings: warnings,
    exposureNotes,
    items
  };
}
