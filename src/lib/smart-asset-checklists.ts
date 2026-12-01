// src/lib/smart-asset-checklists.ts
import { SharedAsset, AssetCategory, Gtc45HazardItem, EquipmentAssetCard } from '@/types';
import {
  getStoredInspectionTemplates,
  saveStoredInspectionTemplates
} from '@/lib/inspections-storage';
import { InspectionTemplate, InspectionTemplateSection, InspectionChecklistCriterion } from '@/types/inspections';

export type AssetChecklistApprovalStatus =
  | 'SIN_CONFIGURAR'
  | 'BORRADOR_IA'
  | 'APROBADO_VIGENTE'
  | 'REQUIERE_REVISION_POR_CAMBIO';

export type AssetCriterionCriticality = 'CRITICA' | 'MAYOR' | 'MENOR';

export type AssetCriterionSourceType =
  | 'ESTANDAR_GENERICO'
  | 'TIPO_MAQUINARIA'
  | 'MANUAL_FABRICANTE'
  | 'IPERV_RIESGO'
  | 'CRITERIO_PROFESIONAL';

export interface SmartAssetChecklistItem {
  id: string;
  code: string;
  categorySection: string;
  section?: string;
  question: string;
  verificationMethod: string;
  criticality: AssetCriterionCriticality;
  sourceType: AssetCriterionSourceType;
  sourceReference: string;
  allowedResponses: ('CONFORME' | 'NO_CONFORME' | 'NO_APLICA')[];
  defaultObservationsPrompt?: string;
  observations?: string;
}

export interface AssetTechnicalProfile {
  machinerySubtype: string; // ej: 'Laminadora térmica de papel / cartón', 'Dobladora / Plegadora de metal', etc.
  manufacturer: string; // Marca / fabricante registrado por el usuario (sin inventar)
  model: string;
  serialNumber: string;
  operationalFunction: string; // Función real que cumple en el proceso
  energySources: string[]; // ['ELÉCTRICA', 'TÉRMICA', 'NEUMÁTICA', 'HIDRÁULICA', 'MECÁNICA']
  technicalSpecs: string; // Especificaciones reales tomadas del registro o manual
  manualReference: string; // Código o título del manual del fabricante
  manualKeyPoints: string; // Puntos críticos extraídos del manual o documentación técnica
  manualFileName?: string;
  manualFileUrl?: string;
  assetPhotoUrl?: string;
  assetPhotoName?: string;
  updatedAt: string;
}

export interface SmartAssetChecklistVersion {
  version: string; // ej: '1.0', '1.1'
  approvedAt: string;
  approvedBy: string;
  approverRoleOrLicense: string;
  changeReason: string;
  technicalFingerprint: string;
  itemsCount: number;
  itemsSnapshot: SmartAssetChecklistItem[];
}

export interface SmartAssetChecklistTemplate {
  assetId: string;
  assetCode: string;
  assetName: string;
  assetCategory: AssetCategory;
  isStandardizedGeneric: boolean; // true para EXTINGUISHER, FIRST_AID, ALARM, camillas, etc.
  approvalStatus: AssetChecklistApprovalStatus;
  currentVersion: string;
  technicalProfile: AssetTechnicalProfile;
  approvedTechnicalFingerprint?: string;
  changeReviewReason?: string;
  items: SmartAssetChecklistItem[];
  approvedBy?: string;
  approverRoleOrLicense?: string;
  approvedAt?: string;
  professionalNotes?: string;
  linkedIpevrHazardCodes: string[];
  versionHistory: SmartAssetChecklistVersion[];
  updatedAt: string;
}

const STORAGE_KEY = 'agae_smart_asset_checklists_v1';

/**
 * Calcula una huella técnica del equipo para detectar si cambió el tipo, fabricante,
 * modelo, función o condiciones técnicas después de haber aprobado el checklist.
 */
export function computeAssetTechnicalFingerprint(
  asset: Pick<SharedAsset, 'name' | 'category' | 'locationDetails' | 'processName'>,
  profile: AssetTechnicalProfile
): string {
  const raw = [
    (asset.name || '').trim().toLowerCase(),
    asset.category,
    (asset.locationDetails || '').trim().toLowerCase(),
    (asset.processName || '').trim().toLowerCase(),
    (profile.machinerySubtype || '').trim().toLowerCase(),
    (profile.manufacturer || '').trim().toLowerCase(),
    (profile.model || '').trim().toLowerCase(),
    (profile.operationalFunction || '').trim().toLowerCase(),
    (profile.energySources || []).slice().sort().join(','),
    (profile.technicalSpecs || '').trim().toLowerCase(),
    (profile.manualKeyPoints || '').trim().toLowerCase()
  ].join('|');
  return raw;
}

/**
 * Determina si un activo corresponde a un elemento estandarizado de emergencia/seguridad
 * (extintor, botiquín, camilla, alarma, vehículo PESV) que conserva su plantilla normativa genérica,
 * o si es maquinaria/equipo industrial que requiere checklist específico adaptado y aprobado.
 */
export function isStandardizedGenericAsset(asset: SharedAsset): boolean {
  const nameLower = (asset.name || '').toLowerCase();
  if (
    asset.category === 'EXTINGUISHER' ||
    asset.category === 'FIRST_AID' ||
    asset.category === 'ALARM' ||
    asset.category === 'VEHICLE'
  ) {
    return true;
  }
  if (
    nameLower.includes('extintor') ||
    nameLower.includes('botiqu') ||
    nameLower.includes('camilla') ||
    nameLower.includes('gabinete contra incendio') ||
    nameLower.includes('alarma') ||
    nameLower.includes('lavaojos') ||
    nameLower.includes('ducha de emergencia')
  ) {
    return true;
  }
  return false;
}

/**
 * Plantillas genéricas reglamentarias conservadas para elementos estandarizados
 * (Extintores, Botiquines, Camillas, Alarmas, Vehículos).
 */
export function getStandardizedGenericItems(asset: SharedAsset): SmartAssetChecklistItem[] {
  const nameLower = (asset.name || '').toLowerCase();

  if (nameLower.includes('camilla')) {
    return [
      {
        id: 'gen-cam-1',
        code: 'CAM-01',
        categorySection: 'Estructura y Rigidez',
        question: '¿Cuerpo de la camilla rígida (polietileno/fibra) sin fisuras, roturas ni deformaciones estructurales?',
        verificationMethod: 'Inspección visual y palpación de superficie',
        criticality: 'CRITICA',
        sourceType: 'ESTANDAR_GENERICO',
        sourceReference: 'Estándar de Emergencias SG-SST (Res. 0312 Est. 5.1.2)',
        allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA']
      },
      {
        id: 'gen-cam-2',
        code: 'CAM-02',
        categorySection: 'Sujeción e Inmovilización',
        question: '¿Correas o arnés tipo araña completos, con hebillas/velcros funcionales y sin deshilachamiento?',
        verificationMethod: 'Prueba de cierre y tensión de correas',
        criticality: 'CRITICA',
        sourceType: 'ESTANDAR_GENERICO',
        sourceReference: 'Protocolo de Atención Prehospitalaria y Rescate',
        allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA']
      },
      {
        id: 'gen-cam-3',
        code: 'CAM-03',
        categorySection: 'Inmovilizador Cervical',
        question: '¿Inmovilizador de cabeza (blocks laterales y base) limpio, completo y con correas de fijación?',
        verificationMethod: 'Verificación de componentes de inmovilización',
        criticality: 'MAYOR',
        sourceType: 'ESTANDAR_GENERICO',
        sourceReference: 'Estándar 5.1.2 - Recursos para atención de emergencias',
        allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA']
      },
      {
        id: 'gen-cam-4',
        code: 'CAM-04',
        categorySection: 'Accesibilidad y Señalización',
        question: '¿Soporte de pared firme, señalización fotoluminiscente visible y acceso despejado en todo momento?',
        verificationMethod: 'Verificación locativa del punto de emergencia',
        criticality: 'MAYOR',
        sourceType: 'ESTANDAR_GENERICO',
        sourceReference: 'Resolución 2400 de 1979 / NTC 1461',
        allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA']
      }
    ];
  }

  const baseMap: Record<AssetCategory, { section: string; question: string; ref: string; crit: AssetCriterionCriticality }[]> = {
    EXTINGUISHER: [
      { section: 'Presurización', question: 'Manómetro y Presión: ¿Aguja en rango verde de operatividad sin sobrepresión ni descarga?', ref: 'NFPA 10 / NTC 2885', crit: 'CRITICA' },
      { section: 'Accesibilidad', question: 'Acceso y Despeje: ¿Ubicación 100% libre de obstáculos en un radio mínimo de 1 metro?', ref: 'Res. 2400 de 1979 Art. 220', crit: 'MAYOR' },
      { section: 'Seguridad de Disparo', question: 'Sello y Pasador: ¿Pasador metálico y precinto plástico de seguridad intactos sin manipular?', ref: 'NFPA 10', crit: 'CRITICA' },
      { section: 'Descarga', question: 'Manguera y Boquilla: ¿Manguera flexible sin grietas, resecamiento ni obstrucciones?', ref: 'NTC 2885', crit: 'MAYOR' },
      { section: 'Integridad del Cilindro', question: 'Cilindro y Pintura: ¿Cilindro sin corrosión, abolladuras ni deformaciones mecánicas?', ref: 'NFPA 10', crit: 'CRITICA' },
      { section: 'Vigencia y Señalización', question: 'Señalización y Tarjeta: ¿Señal fotoluminiscente visible y tarjeta de recarga anual vigente?', ref: 'NTC 1461 / NFPA 10', crit: 'MAYOR' }
    ],
    FIRST_AID: [
      { section: 'Contenedor', question: 'Gabinete / Maletín: ¿Estructura limpia, sellada pero de fácil apertura en emergencia?', ref: 'Res. 0705 de 2007', crit: 'MAYOR' },
      { section: 'Antisépticos', question: 'Solución Salina y Antisépticos: ¿Frascos sellados, rotulados y con fecha de vencimiento vigente?', ref: 'Res. 0705 de 2007', crit: 'CRITICA' },
      { section: 'Curación', question: 'Material de Curación: ¿Gasa estéril, apósitos, vendas elásticas y micropore completos?', ref: 'Estándar 5.1.2 Res. 0312', crit: 'MAYOR' },
      { section: 'Instrumental', question: 'Instrumental de Trauma: ¿Tijeras de trauma punta roma, termómetro y linterna con pilas operativas?', ref: 'Res. 0705 de 2007', crit: 'MAYOR' },
      { section: 'Bioseguridad', question: 'Bioseguridad: ¿Guantes de nitrilo/látex, tapabocas desechables y bolsa de residuos biológicos?', ref: 'Protocolo Bioseguridad SST', crit: 'CRITICA' },
      { section: 'Control de Inventario', question: 'Inventario y Registro: ¿Lista de dotación al 100% y formato para control de consumos?', ref: 'Estándar 5.1.2 Res. 0312', crit: 'MENOR' }
    ],
    VEHICLE: [
      { section: 'Sistema de Frenado', question: 'Frenos de Servicio y Parqueo: ¿Respuesta efectiva sin pérdida de presión ni ruidos anómalos?', ref: 'Res. 40595 de 2022 Paso 11', crit: 'CRITICA' },
      { section: 'Iluminación', question: 'Luces y Señalización: ¿Luces altas, bajas, direccionales, freno y reversa 100% funcionales?', ref: 'Código Nacional de Tránsito', crit: 'CRITICA' },
      { section: 'Rodamiento', question: 'Neumáticos: ¿Presión uniforme y profundidad de labrado superior a 2.0 mm sin deformaciones?', ref: 'NTC 5375 / PESV', crit: 'CRITICA' },
      { section: 'Seguridad Pasiva', question: 'Seguridad Pasiva: ¿Cinturones retráctiles, apoyacabezas y retrovisores en óptimo estado?', ref: 'Res. 40595 de 2022', crit: 'MAYOR' },
      { section: 'Equipo de Emergencia Vial', question: 'Kit de Carretera: ¿Gato hidráulico, cruceta, 2 conos reflectivos, taco y extintor vigente?', ref: 'Art. 30 Ley 769 de 2002', crit: 'MAYOR' },
      { section: 'Vigencia Legal', question: 'Documentación Legal: ¿SOAT y Revisión Técnico-Mecánica vigentes sin inconsistencias?', ref: 'PESV Paso 11', crit: 'CRITICA' }
    ],
    ALARM: [
      { section: 'Activación Manual', question: 'Pulsadores Manuales: ¿Estaciones manuales visibles, accesibles y sin vidrios rotos?', ref: 'NFPA 72 / Estándar 5.1.1', crit: 'CRITICA' },
      { section: 'Notificación Sonora/Visual', question: 'Sirenas y Estrobos: ¿Prueba sonora audible en toda la zona y luz estroboscópica visible?', ref: 'NFPA 72', crit: 'CRITICA' },
      { section: 'Control Central', question: 'Panel Central de Control: ¿Indicador en estado normal sin fallas de lazo o batería?', ref: 'Manual del Sistema de Detección', crit: 'CRITICA' },
      { section: 'Autonomía Eléctrica', question: 'Alimentación de Respaldo: ¿Baterías cargadas para autonomía ante corte de energía?', ref: 'RETIE / NFPA 72', crit: 'MAYOR' }
    ],
    MACHINERY: [],
    EQUIPMENT: []
  };

  const list = baseMap[asset.category] || [];
  return list.map((item, idx) => ({
    id: `gen-${(asset.category || '').toLowerCase()}-${idx + 1}`,
    code: `${asset.category.slice(0, 3)}-${String(idx + 1).padStart(2, '0')}`,
    categorySection: item.section,
    question: item.question,
    verificationMethod: 'Inspección visual y prueba funcional preoperacional',
    criticality: item.crit,
    sourceType: 'ESTANDAR_GENERICO',
    sourceReference: item.ref,
    allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA']
  }));
}

/**
 * Infiere el perfil técnico inicial del activo cruzando su registro en `SharedAsset`
 * con su tarjeta en `EquipmentAssetCard` (si existe en el Estándar 4.2.5) sin inventar datos del fabricante.
 */
export function buildInitialTechnicalProfile(
  asset: SharedAsset,
  equipmentCards: EquipmentAssetCard[] = []
): AssetTechnicalProfile {
  const matchedCard = equipmentCards.find(
    c =>
      c.assetCode?.trim().toUpperCase() === asset.code?.trim().toUpperCase() ||
      c.assetName?.trim().toLowerCase() === asset.name?.trim().toLowerCase()
  );

  const meta = (asset.meta || {}) as Record<string, any>;
  const nameLower = `${asset.name} ${asset.locationDetails || ''}`.toLowerCase();

  let detectedSubtype = String(meta.machinerySubtype || '');
  let defaultEnergies: string[] = meta.energySources
    ? String(meta.energySources).split(',').filter(Boolean)
    : [];

  if (!detectedSubtype) {
    if (nameLower.includes('laminadora') || nameLower.includes('plastificadora')) {
      detectedSubtype = 'Laminadora térmica / de papel y artes gráficas';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'TÉRMICA', 'MECÁNICA', 'NEUMÁTICA'];
    } else if (nameLower.includes('dobladora') || nameLower.includes('plegadora')) {
      detectedSubtype = 'Dobladora / Plegadora de lámina metálica';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'HIDRÁULICA', 'MECÁNICA'];
    } else if (nameLower.includes('guillotina') || nameLower.includes('cortadora') || nameLower.includes('refiladora')) {
      detectedSubtype = 'Guillotina / Cortadora / Refiladora industrial';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'MECÁNICA', 'HIDRÁULICA'];
    } else if (nameLower.includes('torno') || nameLower.includes('fresadora') || nameLower.includes('cnc')) {
      detectedSubtype = 'Torno / Fresadora / Centro de Mecanizado';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'MECÁNICA'];
    } else if (nameLower.includes('troqueladora') || nameLower.includes('prensa')) {
      detectedSubtype = 'Prensa / Troqueladora industrial';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'MECÁNICA', 'NEUMÁTICA'];
    } else if (nameLower.includes('compresor') || nameLower.includes('pulmón') || nameLower.includes('caldera')) {
      detectedSubtype = 'Compresor / Equipo Neumático a Presión';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'NEUMÁTICA'];
    } else if (nameLower.includes('montacarga') || nameLower.includes('estibador') || nameLower.includes('polipasto')) {
      detectedSubtype = 'Equipo de Izaje / Montacargas / Estibador';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'HIDRÁULICA', 'MECÁNICA'];
    } else if (nameLower.includes('soldador') || nameLower.includes('esmeril') || nameLower.includes('taladro') || nameLower.includes('sierra')) {
      detectedSubtype = 'Herramienta de Poder / Corte / Soldadura';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'MECÁNICA', 'TÉRMICA'];
    } else {
      detectedSubtype = asset.category === 'MACHINERY' ? 'Maquinaria Industrial Específica' : 'Equipo / Herramienta Operativa';
      if (defaultEnergies.length === 0) defaultEnergies = ['ELÉCTRICA', 'MECÁNICA'];
    }
  }

  return {
    machinerySubtype: detectedSubtype,
    manufacturer: String(meta.manufacturer || matchedCard?.brand || ''),
    model: String(meta.model || matchedCard?.model || ''),
    serialNumber: String(meta.serialNumber || matchedCard?.serialNumber || ''),
    operationalFunction: String(
      meta.operationalFunction ||
        `Operación de ${asset.name} en el proceso de ${asset.processName || 'Producción'} (${asset.locationDetails || asset.siteName})`
    ),
    energySources: defaultEnergies,
    technicalSpecs: String(meta.technicalSpecs || matchedCard?.technicalSpecs || ''),
    manualReference: String(meta.manualReference || ''),
    manualKeyPoints: String(meta.manualKeyPoints || ''),
    manualFileName: meta.manualFileName ? String(meta.manualFileName) : undefined,
    manualFileUrl: meta.manualFileUrl ? String(meta.manualFileUrl) : undefined,
    assetPhotoUrl: meta.assetPhotoUrl ? String(meta.assetPhotoUrl) : undefined,
    assetPhotoName: meta.assetPhotoName ? String(meta.assetPhotoName) : undefined,
    updatedAt: new Date().toISOString().split('T')[0]
  };
}

/**
 * MOTOR ASISTIDO POR IA PARA PROPONER CHECKLISTS ESPECÍFICOS POR EQUIPO:
 * - Diferencia estrictamente el tipo de maquinaria (ej. Laminadora de papel vs Dobladora de metal vs Guillotina vs Torno, etc.).
 * - Consulta las especificaciones y puntos del manual del fabricante registrados por el usuario (sin inventar datos del fabricante).
 * - Consulta los peligros y controles de la matriz IPERV asociados al área/proceso/máquina.
 * - Entrega una propuesta en estado BORRADOR_IA que exige revisión y aprobación profesional antes de habilitarse.
 */
export function generateAiSpecificAssetChecklist(
  asset: SharedAsset,
  profile: AssetTechnicalProfile,
  allHazards: Gtc45HazardItem[] = []
): {
  items: SmartAssetChecklistItem[];
  matchedHazards: Gtc45HazardItem[];
  aiSummaryNote: string;
} {
  const combinedText = `${asset.name} ${profile.machinerySubtype} ${profile.operationalFunction} ${profile.technicalSpecs} ${profile.manualKeyPoints}`.toLowerCase();
  const items: SmartAssetChecklistItem[] = [];
  let seq = 1;

  const pushItem = (
    categorySection: string,
    question: string,
    verificationMethod: string,
    criticality: AssetCriterionCriticality,
    sourceType: AssetCriterionSourceType,
    sourceReference: string
  ) => {
    items.push({
      id: `crit-${(asset.code || '').toLowerCase()}-${seq}-${Date.now().toString(36).slice(-3)}`,
      code: `C-${String(seq).padStart(2, '0')}`,
      categorySection,
      question,
      verificationMethod,
      criticality,
      sourceType,
      sourceReference,
      allowedResponses: ['CONFORME', 'NO_CONFORME', 'NO_APLICA']
    });
    seq++;
  };

  // 1. CRITERIOS ESPECÍFICOS SEGÚN EL TIPO DE MAQUINARIA (Diferenciación técnica real)
  if (combinedText.includes('laminadora') || combinedText.includes('plastificadora') || combinedText.includes('calandra')) {
    // LAMINADORA DE PAPEL / TÉRMICA / ARTES GRÁFICAS
    pushItem(
      'Zona de Rodillos y Punto de Atrapamiento (Nip-Point)',
      '¿Guarda protectora frontal y barra/sensor de disparo en el punto de entrada de los rodillos laminadores impide el ingreso de dedos o manos durante la alimentación de pliegos?',
      'Inspección física de la guarda de entrada y prueba de microinterruptor/barra de paro sin carga',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Específico para ${profile.machinerySubtype || 'Laminadora'} (NTC-ISO 12100 / Res. 2400 Art. 267)`
    );
    pushItem(
      'Sistema Térmico y Rodillo Calefactor',
      '¿Controlador de temperatura (termostato/pirómetro digital), aislamiento térmico de las carcasas y sensores de sobretemperatura operan dentro del rango de laminación sin fugas de calor ni cables expuestos?',
      'Verificación de lectura de temperatura en tablero y estado de cubiertas térmicas',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Control de riesgo térmico en ${asset.name}`
    );
    pushItem(
      'Superficie de Rodillos de Caucho / Cromo y Presión Neumática',
      '¿Rodillos de presión y calandra libres de residuos de adhesivo/film fundido, cortes o deformaciones, y sistema de apertura rápida (descompresión de rodillos) operativo en caso de atasco o emergencia?',
      'Inspección visual de rodillos y prueba de válvula/palanca de separación de rodillos',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Seguridad operativa en rodillos de laminación (${asset.code})`
    );
    pushItem(
      'Desbobinador de Película y Cuchilla de Corte / Refilado',
      '¿Eje portabobinas de película con freno de tensión asegurado y cuchillas de corte/perforación de film provistas de capuchón o guarda protectora cuando no están en corte?',
      'Inspección visual del portabobinas y resguardo de cuchilla',
      'MAYOR',
      'TIPO_MAQUINARIA',
      `Prevención de cortes en cambio de bobina y refilado (${asset.code})`
    );
    pushItem(
      'Parada de Emergencia y Desenergización',
      '¿Pulsador de parada de emergencia tipo hongo con retención mecánica detiene inmediatamente el giro de los rodillos y desactiva la tracción?',
      'Prueba funcional de paro de emergencia en vacío',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Res. 2400 de 1979 Art. 269 / Seguridad en Maquinaria'
    );
    pushItem(
      'Ventilación Local y Orden en Mesa de Alimentación / Salida',
      '¿Área de laminado con ventilación adecuada ante vapores térmicos del film/adhesivo y mesas de entrada/recibo de papel libres de objetos sueltos o herramientas?',
      'Verificación ambiental y de orden en puesto de laminado',
      'MENOR',
      'TIPO_MAQUINARIA',
      'Higiene industrial y orden operativo 5S'
    );
  } else if (combinedText.includes('dobladora') || combinedText.includes('plegadora')) {
    // DOBLADORA / PLEGADORA DE METAL
    pushItem(
      'Protección en Punto de Operación (Cortina Óptica / Láser / Bimanual)',
      '¿Barrera fotoeléctrica/láser de seguridad (AOPD) o mando bimanual sincronizado detiene instantáneamente el descenso del cortina/punzón ante cualquier interrupción en la zona de plegado?',
      'Prueba con patrón de prueba antes de procesar lámina metálica',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Seguridad en punto de prensado — ${profile.machinerySubtype || 'Dobladora de Metal'} (EN 12622)`
    );
    pushItem(
      'Amarre de Punzón Superior y Matriz Inferior en V',
      '¿Punzón y matriz de doblado se encuentran firmemente bloqueados en el portaherramientas, alineados y sin fisuras, rebabas ni astillamientos por fatiga metálica?',
      'Inspección visual y verificación de bridas de sujeción de utillaje',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Integridad de herramental de doblado (${asset.code})`
    );
    pushItem(
      'Pedal de Accionamiento con Guarda y Parada de Pánico',
      '¿Pedal móvil cuenta con capuchón metálico superior/lateral contra accionamiento accidental, cable blindado sin deterioro y función de parada de emergencia al presionar al fondo (3 posiciones)?',
      'Verificación física del pedal y prueba de enclavamiento',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Control de accionamiento involuntario en plegadora'
    );
    pushItem(
      'Sistema Hidráulico de Cilindros y Válvulas Proporcionales',
      '¿Cilindros hidráulicos laterales, bloques de válvulas y mangueras de alta presión operan sin fugas de aceite, y el cortina superior se mantiene estático arriba sin caída por gravedad al detenerse?',
      'Inspección de estanqueidad hidráulica y retención en punto muerto superior',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Seguridad hidráulica y retención mecánica del pisón'
    );
    pushItem(
      'Topes Traseros (Backgauge) y Resguardos Laterales/Traseros',
      '¿Puertas laterales y resguardo trasero con microinterruptor de enclavamiento impiden el acceso a la zona de movimiento de los topes traseros durante el ciclo?',
      'Verificación de cerramiento perimetral y topes',
      'MAYOR',
      'TIPO_MAQUINARIA',
      'Prevención de atrapamiento en zona posterior de plegadora'
    );
  } else if (combinedText.includes('guillotina') || combinedText.includes('cortadora') || combinedText.includes('refiladora') || combinedText.includes('cizalla')) {
    // GUILLOTINA / CORTADORA / CIZALLA
    pushItem(
      'Mando Bimanual Simultáneo y Cortina Infrarroja Frontal',
      '¿El descenso del pisón y de la cuchilla exige la activación simultánea de ambos pulsadores (mando bimanual) y se bloquea de inmediato si se interrumpe la cortina fotoeléctrica frontal?',
      'Prueba funcional de simultaneidad y barrera óptica sin material',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Protección anti-amputación en ${profile.machinerySubtype || 'Guillotina/Cortadora'}`
    );
    pushItem(
      'Retorno y Freno Electromagnético de Cuchilla y Pisón',
      '¿La cuchilla regresa automáticamente a su posición superior máxima tras un solo ciclo (sistema antirrepetición) y permanece bloqueada sin descenso involuntario?',
      'Prueba de ciclo único y freno de retención superior',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Control de fallo mecánico/eléctrico de cuchilla'
    );
    pushItem(
      'Bloqueo Mecánico y Escuadra Empujadora para Material',
      '¿Existe taco/empujador auxiliar para alinear cortes pequeños sin introducir las manos bajo el pisón, y resguardo trasero cerrado sobre el mecanismo de escuadra?',
      'Verificación de accesorios de alimentación segura',
      'MAYOR',
      'TIPO_MAQUINARIA',
      'Alimentación segura en zona de corte'
    );
  } else if (combinedText.includes('torno') || combinedText.includes('fresadora') || combinedText.includes('cnc') || combinedText.includes('taladro')) {
    // TORNO / FRESADORA / TALADRO / MECANIZADO
    pushItem(
      'Guarda del Plato de Mordazas (Chuck) con Microinterruptor y Retiro de Llave',
      '¿La pantalla protectora del plato/husillo posee enclavamiento eléctrico funcional y la llave de ajuste de mordazas cuenta con resorte expulsor o se verifica retirada antes del arranque?',
      'Inspección del plato, guarda abatible y ausencia de llave puesta',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Seguridad en husillo rotativo — ${profile.machinerySubtype}`
    );
    pushItem(
      'Pantalla Policarbonato contra Proyección de Viruta y Refrigerante',
      '¿Pantalla transparente del carro portaherramientas está íntegra, limpia y protege al operario frente a proyección de partículas incandescentes y fluido de corte?',
      'Inspección visual de pantalla y fijación',
      'MAYOR',
      'TIPO_MAQUINARIA',
      'Contención de proyecciones mecánicas'
    );
    pushItem(
      'Parada de Emergencia, Freno de Pedal y Resguardo de Tornillo Patrón',
      '¿Pulsador de emergencia y pedal de freno detienen el giro del husillo en el tiempo seguro y las barras/husillos de avance están cubiertos?',
      'Prueba de frenado en vacío',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Prevención de atrapamiento por elementos rotativos'
    );
  } else if (combinedText.includes('compresor') || combinedText.includes('caldera') || combinedText.includes('autoclave') || combinedText.includes('presión')) {
    // COMPRESOR / EQUIPO A PRESIÓN
    pushItem(
      'Manómetro, Presostato y Válvula de Alivio de Seguridad',
      '¿Manómetro legible con marca de presión máxima de trabajo, presostato cortando automáticamente en el límite y válvula de seguridad precintada y operativa?',
      'Lectura de instrumentos de presión y verificación de precinto',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Seguridad en recipientes a presión — ${asset.name} (Res. 2400 Art. 510)`
    );
    pushItem(
      'Guarda de Transmisión Correa-Polea y Purga de Condensados',
      '¿Rejilla perimetral cubre al 100% las poleas y correas motrices, y se realizó el drenaje de agua condensada del tanque pulmón?',
      'Inspección visual de guarda y válvula de purga inferior',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Integridad del tanque receptor y transmisión mecánica'
    );
  } else {
    // MAQUINARIA O EQUIPO INDUSTRIAL CON CRITERIOS ADAPTADOS A SUS FUENTES DE ENERGÍA Y FUNCIÓN
    pushItem(
      'Dispositivos de Parada de Emergencia y Desconexión de Energía',
      `¿El sistema de parada de emergencia y corte de alimentación principal de ${asset.name} (${profile.machinerySubtype}) es accesible desde el puesto del operario y detiene la función de "${profile.operationalFunction}" de inmediato?`,
      'Prueba funcional de parada antes de iniciar turno',
      'CRITICA',
      'TIPO_MAQUINARIA',
      `Función operativa: ${profile.operationalFunction}`
    );
    pushItem(
      'Resguardos Fijos y Enclavamientos en Zonas de Movimiento',
      `¿Las guardas, cubiertas y protecciones sobre órganos móviles de transmisión o punto de operación de ${asset.name} se encuentran completas, ancladas y sin puentes ni alteraciones?`,
      'Inspección física de resguardos mecánicos',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'Res. 2400 de 1979 Arts. 266-275'
    );
  }

  // 2. CRITERIOS SEGÚN FUENTES DE ENERGÍA Y CARACTERÍSTICAS TÉCNICAS REGISTRADAS
  if (profile.energySources.includes('ELÉCTRICA')) {
    pushItem(
      'Seguridad Eléctrica Industrial y Puesta a Tierra',
      `¿Tablero de control eléctrico cerrado con llave, acometida y coraza sin conductores expuestos, y continuidad de puesta a tierra verificada en el chasis de ${asset.name}?`,
      'Inspección visual de acometida, borneras y polo a tierra',
      'CRITICA',
      'TIPO_MAQUINARIA',
      'RETIE / Res. 5018 de 2019'
    );
  }
  if (profile.energySources.includes('NEUMÁTICA') || profile.energySources.includes('HIDRÁULICA')) {
    pushItem(
      'Estanqueidad y Presión de Sistemas Neumáticos / Hidráulicos',
      `¿Mangueras, racores, cilindros y unidad de mantenimiento (FRL / central hidráulica) de ${asset.name} operan sin fugas de fluido ni pérdida de presión?`,
      'Inspección auditiva/visual de fugas y lectura de manómetro',
      'MAYOR',
      'TIPO_MAQUINARIA',
      `Energía ${profile.energySources.filter(e => e === 'NEUMÁTICA' || e === 'HIDRÁULICA').join(' / ')}`
    );
  }

  // 3. CRITERIOS EXTRAÍDOS DEL MANUAL DEL FABRICANTE / ESPECIFICACIONES REALES (Sin inventar datos)
  if (profile.manualKeyPoints && profile.manualKeyPoints.trim().length > 5) {
    const manualLines = profile.manualKeyPoints
      .split(/[\n.;]+/)
      .map(s => s.trim())
      .filter(s => s.length > 8);

    manualLines.slice(0, 3).forEach((point, idx) => {
      pushItem(
        'Especificación del Manual del Fabricante',
        `¿Se verifica cumplimiento de la condición técnica indicada en la documentación del equipo: "${point}"?`,
        'Verificación contra parámetro del manual técnico del activo',
        idx === 0 ? 'CRITICA' : 'MAYOR',
        'MANUAL_FABRICANTE',
        profile.manualReference
          ? `Manual Técnico: ${profile.manualReference}${profile.manufacturer ? ` (${profile.manufacturer})` : ''}`
          : `Documentación Técnica registrada de ${asset.name}`
      );
    });
  } else if (profile.technicalSpecs && profile.technicalSpecs.trim().length > 5) {
    pushItem(
      'Parámetros Técnicos del Registro del Activo',
      `¿El equipo opera dentro de las especificaciones técnicas registradas en su hoja de vida ("${profile.technicalSpecs.trim()}") sin sobrecarga ni modificaciones no autorizadas?`,
      'Verificación de parámetros operativos del equipo',
      'MAYOR',
      'MANUAL_FABRICANTE',
      `Ficha Técnica del Activo ${asset.code}${profile.manufacturer ? ` • Marca: ${profile.manufacturer}` : ''}${profile.model ? ` • Modelo: ${profile.model}` : ''}`
    );
  }

  // 4. CRITERIOS CONECTADOS CON LA MATRIZ DE PELIGROS Y RIESGOS (IPERV - GTC 45)
  const assetAreaLower = (asset.locationDetails || '').toLowerCase();
  const assetProcLower = (asset.processName || '').toLowerCase();
  const assetNameTokens = (asset.name || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(t => t.length >= 4);

  const matchedHazards = (allHazards || []).filter(h => {
    const hText = `${h.process || ''} ${h.zone || ''} ${h.activity || ''} ${h.task || ''} ${h.hazardDescription || ''} ${h.existingControls?.source || ''} ${h.existingControls?.medium || ''}`.toLowerCase();
    const matchesMachineName = assetNameTokens.some(tok => hText.includes(tok));
    const matchesAreaOrProcess =
      (assetAreaLower.length > 3 && hText.includes(assetAreaLower)) ||
      (assetProcLower.length > 3 && hText.includes(assetProcLower));
    const isMachineryRisk =
      h.classification === 'CONDICIONES_SEGURIDAD' ||
      h.classification === 'FISICO' ||
      h.classification === 'QUIMICO' ||
      h.classification === 'BIOMECANICO';
    return matchesMachineName || (matchesAreaOrProcess && isMachineryRisk);
  });

  matchedHazards.slice(0, 2).forEach(hz => {
    const controlSource =
      hz.existingControls?.source && hz.existingControls.source !== 'Ninguno'
        ? hz.existingControls.source
        : hz.existingControls?.medium && hz.existingControls.medium !== 'Ninguno'
          ? hz.existingControls.medium
          : hz.interventionMeasures?.engineeringControls || hz.interventionMeasures?.administrativeControls || 'Controles operativos definidos en IPERV';

    const eppText = hz.interventionMeasures?.epp || hz.existingControls?.worker || 'según matriz EPP';

    pushItem(
      `Control de Peligro IPERV (${hz.code || hz.classification})`,
      `¿Se mantienen vigentes y efectivos los controles para el peligro "${hz.hazardDescription}" (${controlSource}) y el uso del EPP requerido (${eppText})?`,
      'Verificación en sitio de controles en la fuente, medio e individuo',
      hz.riskInterpretation === 'I' || hz.riskInterpretation === 'II' ? 'CRITICA' : 'MAYOR',
      'IPERV_RIESGO',
      `Matriz IPERV ${hz.code || ''} — ${hz.classification.replace(/_/g, ' ')} (Nivel de Riesgo ${hz.riskInterpretation})`
    );
  });

  const manufacturerNote = profile.manufacturer
    ? `Fabricante registrado: ${profile.manufacturer}${profile.model ? ` (Modelo ${profile.model})` : ''}.`
    : 'Sin fabricante/modelo especificado en la ficha (no se inventan especificaciones de fábrica).';

  const aiSummaryNote = `Propuesta generada para "${asset.name}" (${profile.machinerySubtype}). ${manufacturerNote} Se integraron ${items.length} criterios diferenciados (${matchedHazards.length} riesgos cruzados desde IPERV). Requiere revisión, ajuste si aplica y aprobación del profesional SST antes de habilitarse para inspecciones.`;

  return {
    items,
    matchedHazards,
    aiSummaryNote
  };
}

/**
 * Carga todas las plantillas específicas de activos almacenadas en localStorage.
 */
export function getStoredSmartAssetChecklists(): Record<string, SmartAssetChecklistTemplate> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    console.error('Error loading smart asset checklists:', e);
    return {};
  }
}

/**
 * Guarda una plantilla específica de un activo en localStorage y, si está APROBADA,
 * la sincroniza automáticamente como `InspectionTemplate` (`tpl-asset-${asset.id}`)
 * para que las inspecciones móviles por código QR (`/ejecutar-inspeccion`) usen exactamente
 * esta lista aprobada y su versión vigente.
 */
export function saveSmartAssetChecklistTemplate(template: SmartAssetChecklistTemplate): void {
  if (typeof window === 'undefined') return;
  try {
    const all = getStoredSmartAssetChecklists();
    all[template.assetId] = template;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));

    // Sincronizar con el motor de plantillas de inspección QR si está aprobada o es genérica estandarizada
    if (template.approvalStatus === 'APROBADO_VIGENTE' || template.isStandardizedGeneric) {
      syncAssetChecklistToQrTemplateStore(template);
    }

    window.dispatchEvent(
      new CustomEvent('agae-smart-asset-checklist-updated', {
        detail: { assetId: template.assetId, template }
      })
    );
  } catch (e) {
    console.error('Error saving smart asset checklist:', e);
  }
}

/**
 * Sincroniza la plantilla aprobada del activo hacia `agae_inspections_templates_v2`
 * con ID `tpl-asset-${asset.id}` para que `/ejecutar-inspeccion` (QR móvil) utilice los criterios exactos del activo.
 */
export function syncAssetChecklistToQrTemplateStore(template: SmartAssetChecklistTemplate): string {
  const qrTemplateId = `tpl-asset-${template.assetId}`;
  if (typeof window === 'undefined') return qrTemplateId;

  try {
    const existingTemplates = getStoredInspectionTemplates();
    const sectionMap = new Map<string, InspectionChecklistCriterion[]>();

    template.items.forEach((it, idx) => {
      const secName = it.categorySection || 'Verificación Técnica del Equipo';
      const arr = sectionMap.get(secName) || [];
      arr.push({
        id: it.id || `crit-${idx + 1}`,
        section: secName,
        code: it.code || `${idx + 1}`,
        question: it.question,
        helpText: `${it.verificationMethod} • Fuente: ${it.sourceReference}`,
        criticality: it.criticality === 'CRITICA' ? 'CRITICO' : it.criticality === 'MAYOR' ? 'ALTO' : 'MEDIO',
        required: true,
        requirePhotoOnFailure: it.criticality === 'CRITICA'
      });
      sectionMap.set(secName, arr);
    });

    const sections: InspectionTemplateSection[] = Array.from(sectionMap.entries()).map(([name, criteria]) => ({
      name,
      criteria
    }));

    const nowIso = new Date().toISOString().split('T')[0];

    const mappedTemplate: InspectionTemplate = {
      id: qrTemplateId,
      code: `CHK-${template.assetCode}-V${template.currentVersion}`,
      name: `Inspección Específica • ${template.assetName} (${template.assetCode}) v${template.currentVersion}`,
      category:
        template.assetCategory === 'VEHICLE'
          ? 'VEHICULOS'
          : template.isStandardizedGeneric
            ? 'EQUIPOS_EMERGENCIA'
            : 'MAQUINAS_HERRAMIENTAS',
      system: template.assetCategory === 'VEHICLE' ? 'PESV' : 'SST',
      description: `Plantilla aprobada por ${template.approvedBy || 'Profesional SST'} (${template.approvedAt || nowIso}) • ${template.technicalProfile.machinerySubtype}`,
      iconName: 'Wrench',
      version: template.currentVersion,
      criteriaCount: template.items.length,
      sections,
      defaultPeriodicity: 'MENSUAL',
      defaultResponsible: template.approvedBy || 'Líder SG-SST',
      isCustom: true,
      createdAt: template.approvedAt || template.updatedAt || nowIso,
      updatedAt: nowIso
    };

    const updated = [
      mappedTemplate,
      ...existingTemplates.filter(t => t.id !== qrTemplateId)
    ];
    saveStoredInspectionTemplates(updated);
  } catch (e) {
    console.warn('Error syncing asset checklist to QR template store:', e);
  }

  return qrTemplateId;
}

/**
 * Resuelve el estado del checklist de un activo:
 * - Si es un elemento estandarizado (extintor, botiquín, camilla, alarma, vehículo), devuelve su plantilla genérica lista para usar.
 * - Si es maquinaria o equipo industrial, devuelve su plantilla guardada y verifica si hubo cambios en el equipo (`technicalFingerprint`) que obliguen a revisión profesional.
 */
export function resolveAssetChecklistState(
  asset: SharedAsset,
  equipmentCards: EquipmentAssetCard[] = []
): SmartAssetChecklistTemplate {
  const storedMap = getStoredSmartAssetChecklists();
  const existing = storedMap[asset.id];
  const currentProfile = buildInitialTechnicalProfile(asset, equipmentCards);
  const currentFingerprint = computeAssetTechnicalFingerprint(asset, existing?.technicalProfile || currentProfile);

  if (existing) {
    // Verificar si el activo o sus condiciones técnicas cambiaron respecto a la versión aprobada
    if (
      !existing.isStandardizedGeneric &&
      existing.approvalStatus === 'APROBADO_VIGENTE' &&
      existing.approvedTechnicalFingerprint &&
      existing.approvedTechnicalFingerprint !== currentFingerprint
    ) {
      return {
        ...existing,
        approvalStatus: 'REQUIERE_REVISION_POR_CAMBIO',
        changeReviewReason:
          'Se detectaron cambios en el registro del equipo, su ubicación/proceso o sus especificaciones técnicas posteriores a la última aprobación del checklist. Revise y apruebe una nueva versión antes de ejecutar inspecciones.'
      };
    }
    return existing;
  }

  const isGeneric = isStandardizedGenericAsset(asset);
  if (isGeneric) {
    const genericItems = getStandardizedGenericItems(asset);
    return {
      assetId: asset.id,
      assetCode: asset.code,
      assetName: asset.name,
      assetCategory: asset.category,
      isStandardizedGeneric: true,
      approvalStatus: 'APROBADO_VIGENTE',
      currentVersion: '1.0',
      technicalProfile: currentProfile,
      approvedTechnicalFingerprint: currentFingerprint,
      items: genericItems,
      approvedBy: 'Plantilla Normativa Estandarizada AGAE',
      approverRoleOrLicense: 'Estándar Reglamentario SG-SST',
      approvedAt: asset.lastInspectionDate || new Date().toISOString().split('T')[0],
      linkedIpevrHazardCodes: [],
      versionHistory: [],
      updatedAt: new Date().toISOString().split('T')[0]
    };
  }

  // Maquinaria o equipo industrial sin checklist específico configurado aún
  return {
    assetId: asset.id,
    assetCode: asset.code,
    assetName: asset.name,
    assetCategory: asset.category,
    isStandardizedGeneric: false,
    approvalStatus: 'SIN_CONFIGURAR',
    currentVersion: '1.0',
    technicalProfile: currentProfile,
    items: [],
    linkedIpevrHazardCodes: [],
    versionHistory: [],
    updatedAt: new Date().toISOString().split('T')[0]
  };
}
