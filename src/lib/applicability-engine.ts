import { HUELLA_CARBONO_PRECIO_MES } from './plan-rules';
import { evaluarAltura, formatoAltura } from './alturas';
import { getOfficialCiiuByCode } from './ciiu-official-data';
import {
  CompanyCharacterization,
  StructuredVariablesRecord,
  ApplicabilityStatus,
  ModuleRecommendationTier,
  RequirementEvaluation,
  ModuleEvaluation,
  CommercialProposal,
  CharacterizationVersion,
  SstNormativeClassification
} from '@/types/characterization';
import { ModuleType, PesvLevel, SstStandardCount } from '@/types';

// ==============================================================
// 1. CONVERTIDOR DE CARACTERIZACIÓN A VARIABLES ESTRUCTURADAS
// ==============================================================
export function extractStructuredVariables(c: CompanyCharacterization): StructuredVariablesRecord {
  const identification = c?.identification || ({} as CompanyCharacterization['identification']);
  const size = c?.size || ({} as CompanyCharacterization['size']);
  const operational = c?.operational || ({} as CompanyCharacterization['operational']);
  const highRisk = c?.highRisk || ({} as CompanyCharacterization['highRisk']);
  const environmental = c?.environmental || ({} as CompanyCharacterization['environmental']);
  const pesv = c?.pesv || ({ utilizaVehiculosParaActividades: false } as CompanyCharacterization['pesv']);
  const iso = c?.iso || ({} as CompanyCharacterization['iso']);
  const sst = c?.sst || ({ claseRiesgoArl: 1 } as CompanyCharacterization['sst']);

  const rawVehicles = Number(pesv?.numeroVehiculosTotal ?? pesv?.detallesPesv?.numeroVehiculosTotal ?? 0) || 0;
  const rawDrivers = Number(pesv?.numeroConductoresTotal ?? pesv?.detallesPesv?.numeroConductoresTotal ?? 0) || 0;
  const hasVehiclesActive = Boolean(pesv?.utilizaVehiculosParaActividades || rawVehicles > 0 || rawDrivers > 0);

  const totalVehicles = hasVehiclesActive ? rawVehicles : 0;
  const totalDrivers = hasVehiclesActive ? rawDrivers : 0;

  const heavyVehicles = hasVehiclesActive
    ? (Number(pesv?.detallesPesv?.tiposFlota?.vehiculosPesados) || 0)
    : 0;

  const motorcycles = hasVehiclesActive
    ? (Number(pesv?.detallesPesv?.tiposFlota?.motocicletas) || 0)
    : 0;

  const isTransportMission = hasVehiclesActive
    ? (pesv?.esActividadPrincipalTransporte !== undefined
        ? Boolean(pesv.esActividadPrincipalTransporte)
        : pesv?.detallesPesv?.misionOrganizacional === 'TRANSPORTE_BIENES_PERSONAS')
    : false;

  const respelKg = environmental?.generaResiduosPeligrosos
    ? (Number(environmental?.detallesRespel?.volumenKgMes) || 0)
    : 0;

  // Composite label of operations
  const operationsArray: string[] = [];
  if (operational?.actividadesAdministrativas) operationsArray.push('Administrativa');
  if (operational?.actividadesOperativas) operationsArray.push('Operativa');
  if (operational?.actividadesProductivas) operationsArray.push('Productiva');
  if (operational?.actividadesLogisticas) operationsArray.push('Logística');
  if (operational?.transporte) operationsArray.push('Transporte');
  if (operational?.trabajoEnCampo) operationsArray.push('Campo');

  return {
    numero_trabajadores: Number(size?.totalTrabajadores) || 0,
    numero_trabajadores_directos: Number(size?.trabajadoresDirectos) || 0,
    numero_contratistas: Number(size?.contratistas) || 0,
    numero_sedes: Number(size?.numeroSedes) || 1,
    codigo_ciiu: identification?.codigoCiiu || '',
    clase_riesgo_arl: (sst?.claseRiesgoArl || 1) as 1 | 2 | 3 | 4 | 5,
    sector_economico: identification?.sectorEconomico || 'SERVICIOS',
    
    tiene_turnos: Boolean(size?.tieneTurnos),
    tiene_trabajo_nocturno: Boolean(size?.tieneTrabajoNocturno),
    tiene_trabajadores_remotos: Boolean(size?.tieneTrabajadoresRemotos),
    tiene_trabajadores_campo: Boolean(size?.tieneTrabajadoresEnCampo),
    tiene_contratistas: (Number(size?.contratistas) || 0) > 0,
    
    trabajo_alturas: Boolean(highRisk?.trabajoAlturas),
    altura_maxima_metros: Number(highRisk?.detallesAlturas?.alturaMaximaMetros) || 0,
    trabajo_caliente: Boolean(highRisk?.trabajoCaliente),
    espacios_confinados: Boolean(highRisk?.espaciosConfinados),
    manejo_sustancias_quimicas: Boolean(highRisk?.manejoSustanciasQuimicas),
    manejo_maquinaria_pesada: Boolean(highRisk?.manejoMaquinaria),
    trabajo_via_publica: Boolean(operational?.trabajoViaPublica),
    
    genera_residuos_ordinarios: Boolean(environmental?.generaResiduosOrdinarios),
    genera_residuos_aprovechables: Boolean(environmental?.generaResiduosAprovechables),
    genera_respel: Boolean(environmental?.generaResiduosPeligrosos),
    respel_kg_mes: respelKg,
    genera_raee: Boolean(environmental?.generaRaee),
    maneja_baterias: Boolean(environmental?.generaManejaBaterias),
    genera_aceites_usados: Boolean(environmental?.generaAceitesUsados),
    utiliza_combustibles: Boolean(environmental?.utilizaCombustibles),
    consume_agua: Boolean(environmental?.consumeAgua),
    tiene_vertimientos: Boolean(environmental?.generaVertimientos),
    tipo_vertimiento: environmental?.generaVertimientos && environmental?.detallesVertimientos?.tipoVertimiento
      ? environmental.detallesVertimientos.tipoVertimiento 
      : 'NO_APLICA',
    tiene_emisiones_atmosfericas: Boolean(environmental?.generaEmisionesAtmosfericas),
    tiene_permisos_ambientales: Boolean(environmental?.tienePermisosAmbientales),
    tiene_licencias_ambientales: Boolean(environmental?.tieneLicenciasAmbientales),
    tiene_reportes_rua: Boolean(environmental?.tieneRegistrosReportesAmbientales),
    
    tiene_vehiculos: hasVehiclesActive,
    mision_transporte: isTransportMission,
    total_vehiculos: totalVehicles,
    total_conductores: totalDrivers,
    vehiculos_pesados: heavyVehicles,
    motocicletas: motorcycles,
    transporte_mercancias: Boolean(hasVehiclesActive && pesv?.detallesPesv?.operaciones?.transporteMercancias),
    transporte_pasajeros: Boolean(hasVehiclesActive && pesv?.detallesPesv?.operaciones?.transportePasajeros),
    transporte_quimicos_peligrosos: Boolean(hasVehiclesActive && pesv?.detallesPesv?.operaciones?.transporteSustanciasPeligrosas),
    
    tiene_iso_9001: Boolean(iso?.tieneIso9001),
    tiene_iso_14001: Boolean(iso?.tieneIso14001),
    tiene_iso_45001: Boolean(iso?.tieneIso45001),
    sistema_integrado: Boolean(iso?.tieneSistemaIntegrado),
    desea_certificarse: Boolean(iso?.deseaCertificarse),
    
    // UPA (Resolución 0312 de 2019 Art. 7 y 8)
    es_upa: Boolean(
      identification?.esUnidadProduccionAgropecuaria ??
      (identification?.sectorEconomico === 'AGROPECUARIO' || (identification?.codigoCiiu && (identification.codigoCiiu.startsWith('01') || identification.codigoCiiu.startsWith('02') || identification.codigoCiiu.startsWith('03'))))
    ),
    trabajadores_permanentes_upa: size?.trabajadoresPermanentesUpa ?? identification?.trabajadoresPermanentesUpa,

    tipo_operacion: operationsArray.join(' + ') || 'Administrativa'
  };
}

// ==============================================================
// 2. CÁLCULO Y CLASIFICACIÓN DE ESTÁNDARES SST (Resolución 0312 de 2019)
// ==============================================================

export interface DetermineSstParams {
  workers: number;
  risk: 1 | 2 | 3 | 4 | 5;
  isUpa?: boolean;
  permanentWorkersUpa?: number;
  economicSector?: string;
  ciiuCode?: string;
  economicActivity?: string;
  organizationType?: string;
}

/**
 * Determina rigurosamente la categoría y estándares aplicables según la Resolución 0312 de 2019.
 * Lee de la caracterización: Código CIIU, Actividad económica, Clase de riesgo I-V,
 * Número total de trabajadores y Tipo de organización.
 * El CIIU permite identificar y validar la actividad económica y su correspondencia con la clase de riesgo,
 * pero no se utiliza por sí solo para determinar la cantidad de estándares.
 * Cumple con los casos normativos:
 * 1. <= 10 trab, riesgo I-III (Art. 3) -> 7 estándares
 * 2. UPA <= 10 trab permanentes, riesgo I-III (Art. 7) -> 3 criterios específicos
 * 3. 11 a 50 trab, riesgo I-III (Art. 9) -> 21 estándares
 * 4. <= 10 trab, riesgo IV-V (Art. 8 -> Cap. III / Art. 16) -> 60 estándares
 * 5. 11 a 50 trab, riesgo IV-V (Art. 15 -> Cap. III / Art. 16) -> 60 estándares
 * 6. > 50 trab, cualquier riesgo (Art. 16) -> 60 estándares
 * 7. UPA <= 10 trab permanentes, riesgo IV-V (Art. 8 -> Cap. III / Art. 16) -> 60 estándares
 * 8. UPA 11 a 50 trab permanentes:
 *    - Riesgo I-III: Art. 9 -> 21 estándares
 *    - Riesgo IV-V: Art. 15 -> Cap. III / Art. 16 -> 60 estándares
 */
export function determineSstCategory(params: DetermineSstParams | CompanyCharacterization): SstNormativeClassification {
  let workers = 0;
  let risk: 1 | 2 | 3 | 4 | 5 = 1;
  let isUpa = false;
  let permanentWorkersUpa: number | undefined;
  let ciiuCode = '';
  let economicActivity = '';
  let organizationType = 'SAS';

  if ('identification' in params && 'size' in params && 'sst' in params) {
    const c = params as CompanyCharacterization;
    workers = Number(c.size?.totalTrabajadores) || 1;
    const rawRisk = c.sst?.claseRiesgoArl ?? c.identification?.claseRiesgoArl ?? 1;
    risk = (typeof rawRisk === 'number'
      ? Math.max(1, Math.min(5, rawRisk))
      : rawRisk === 'I' ? 1 : rawRisk === 'II' ? 2 : rawRisk === 'III' ? 3 : rawRisk === 'IV' ? 4 : 5) as 1 | 2 | 3 | 4 | 5;

    ciiuCode = (c.identification?.codigoCiiu || '').trim();
    const officialCiiu = getOfficialCiiuByCode(ciiuCode);
    economicActivity = (c.identification?.actividadEconomicaPrincipal || officialCiiu?.description || '').trim();
    organizationType = c.identification?.tipoOrganizacion || 'SAS';

    // UPA aplica únicamente cuando la organización ha sido declarada como Unidad de Producción Agropecuaria
    isUpa = Boolean(
      c.identification?.esUnidadProduccionAgropecuaria === true ||
      c.size?.esUnidadProduccionAgropecuaria === true
    );
    permanentWorkersUpa = c.size?.trabajadoresPermanentesUpa ?? c.identification?.trabajadoresPermanentesUpa;
  } else {
    const p = params as DetermineSstParams;
    workers = Number(p.workers) || 1;
    risk = (p.risk >= 1 && p.risk <= 5 ? p.risk : 1) as 1 | 2 | 3 | 4 | 5;
    ciiuCode = (p.ciiuCode || '').trim();
    const officialCiiu = getOfficialCiiuByCode(ciiuCode);
    economicActivity = (p.economicActivity || officialCiiu?.description || '').trim();
    organizationType = p.organizationType || 'SAS';
    isUpa = Boolean(p.isUpa === true);
    permanentWorkersUpa = p.permanentWorkersUpa;
  }

  // Validación del CIIU frente a la actividad económica y la clase de riesgo (Decreto 768 de 2022)
  const officialCiiu = getOfficialCiiuByCode(ciiuCode);
  const ciiuDefaultRisk = officialCiiu?.defaultRisk;
  const ciiuMatchesRisk = ciiuDefaultRisk ? ciiuDefaultRisk === risk : true;
  const romanRisk = (['I', 'II', 'III', 'IV', 'V'][risk - 1] || 'I') as 'I' | 'II' | 'III' | 'IV' | 'V';
  const romanDefaultRisk = ciiuDefaultRisk ? (['I', 'II', 'III', 'IV', 'V'][ciiuDefaultRisk - 1] || 'I') : undefined;

  const ciiuValidationNote = officialCiiu
    ? (ciiuMatchesRisk
        ? `CIIU ${officialCiiu.code} (${officialCiiu.description}) validado con Clase de Riesgo ${romanRisk} conforme al Decreto 768 de 2022.`
        : `CIIU ${officialCiiu.code} (${officialCiiu.description}) tiene riesgo de referencia Clase ${romanDefaultRisk} (Dec. 768/2022); se clasifica con la Clase de Riesgo ${romanRisk} declarada para el centro de trabajo.`)
    : (ciiuCode
        ? `CIIU ${ciiuCode}${economicActivity ? ` - ${economicActivity}` : ''} registrado con Clase de Riesgo ${romanRisk}.`
        : `Actividad económica pendiente de código CIIU; se clasifica con Clase de Riesgo ${romanRisk} y ${workers} trabajador(es).`);

  // En UPAs la norma toma como base los trabajadores vinculados de forma permanente
  const effectiveWorkers = (isUpa && permanentWorkersUpa !== undefined && permanentWorkersUpa > 0)
    ? permanentWorkersUpa
    : workers;

  const makeResult = (base: {
    caseNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
    standardsCount: SstStandardCount;
    primaryArticle: 'Artículo 3' | 'Artículo 7' | 'Artículo 8' | 'Artículo 9' | 'Artículo 15' | 'Artículo 16';
    normativeReference: string;
    categoryTitle: string;
    isUpa: boolean;
    applicableSet: 'ART_3_STANDARDS' | 'ART_7_CRITERIA' | 'ART_9_STANDARDS' | 'ART_16_STANDARDS';
    justification: string;
    verificationNotes: string;
  }): SstNormativeClassification => {
    const isRemission = base.primaryArticle === 'Artículo 8' || base.primaryArticle === 'Artículo 15';
    const chapter = (base.primaryArticle === 'Artículo 3' || base.primaryArticle === 'Artículo 7')
      ? 'Capítulo I'
      : base.primaryArticle === 'Artículo 9'
      ? 'Capítulo II'
      : 'Capítulo III';

    return {
      ...base,
      articleTitle: base.primaryArticle,
      chapter,
      isRemission,
      riskClass: romanRisk,
      workersCount: effectiveWorkers,
      ciiuCode: officialCiiu?.code || ciiuCode,
      economicActivity: economicActivity || officialCiiu?.description || '',
      organizationType,
      ciiuDefaultRisk,
      ciiuMatchesRisk,
      ciiuValidationNote,
      legalJustification: base.justification
    };
  };

  // Caso 6: Más de 50 trabajadores, cualquier clase de riesgo (Art. 16)
  if (effectiveWorkers > 50) {
    return makeResult({
      caseNumber: 6,
      standardsCount: 60,
      primaryArticle: 'Artículo 16',
      normativeReference: 'Resolución 0312 de 2019, Artículo 16',
      categoryTitle: isUpa
        ? 'Unidades de Producción Agropecuaria con más de 50 trabajadores permanentes (Cualquier clase de riesgo)'
        : 'Empresas de más de 50 trabajadores (Cualquier clase de riesgo)',
      isUpa,
      applicableSet: 'ART_16_STANDARDS',
      justification: `Cuenta con ${effectiveWorkers} trabajadores. Las empresas y UPAs de más de cincuenta (50) trabajadores deben cumplir los 60 estándares señalados en el Capítulo III (Art. 16), independientemente de la clase de riesgo.`,
      verificationNotes: 'Tabla de Valores y Calificación del Artículo 27 (Ciclos Planear, Hacer, Verificar y Actuar).'
    });
  }

  // Clasificación para Unidades de Producción Agropecuaria (UPA):
  if (isUpa) {
    // Caso 2: UPA de hasta 10 trabajadores permanentes, riesgo I, II o III (Art. 7)
    if (effectiveWorkers <= 10 && risk <= 3) {
      return makeResult({
        caseNumber: 2,
        standardsCount: 3,
        primaryArticle: 'Artículo 7',
        normativeReference: 'Resolución 0312 de 2019, Artículo 7',
        categoryTitle: 'Unidades de Producción Agropecuaria (UPA) de hasta 10 trabajadores permanentes, riesgo I, II o III',
        isUpa: true,
        applicableSet: 'ART_7_CRITERIA',
        justification: `Unidad de producción agropecuaria con ${effectiveWorkers} trabajador(es) permanente(s) en clase de riesgo ${romanRisk}. Aplican de forma exclusiva los tres (3) criterios específicos establecidos en el artículo 7 (no aplica automáticamente el artículo 3).`,
        verificationNotes: '3 criterios específicos de protección, prevención de ATEL y control de peligros agropecuarios (Art. 7).'
      });
    }

    // Caso 7: UPA de hasta 10 trabajadores permanentes, riesgo IV o V (Art. 8)
    if (effectiveWorkers <= 10 && risk >= 4) {
      return makeResult({
        caseNumber: 7,
        standardsCount: 60,
        primaryArticle: 'Artículo 8',
        normativeReference: 'Resolución 0312 de 2019, Artículo 8 (remisión a Capítulo III / Art. 16)',
        categoryTitle: 'Unidades de Producción Agropecuaria (UPA) de hasta 10 trabajadores permanentes, riesgo IV o V',
        isUpa: true,
        applicableSet: 'ART_16_STANDARDS',
        justification: `Unidad de producción agropecuaria con ${effectiveWorkers} trabajador(es) permanente(s) pero clasificada en riesgo ${romanRisk} (alto/máximo). Por remisión expresa del artículo 8, no aplica el régimen simplificado sino los estándares del Capítulo III (Art. 16).`,
        verificationNotes: 'Remisión legal expresa: Artículo 8 remite a los estándares del Capítulo III (Art. 16).'
      });
    }

    // Caso 8: UPA de 11 a 50 trabajadores permanentes
    if (effectiveWorkers <= 50 && risk <= 3) {
      // Caso 8a: UPA 11-50 permanentes, riesgo I, II o III (Art. 9)
      return makeResult({
        caseNumber: 8,
        standardsCount: 21,
        primaryArticle: 'Artículo 9',
        normativeReference: 'Resolución 0312 de 2019, Artículo 9',
        categoryTitle: 'Unidades de Producción Agropecuaria (UPA) de 11 a 50 trabajadores permanentes, riesgo I, II o III',
        isUpa: true,
        applicableSet: 'ART_9_STANDARDS',
        justification: `Unidad de producción agropecuaria con ${effectiveWorkers} trabajadores permanentes en clase de riesgo ${romanRisk}. Conforme al artículo 9, cumple los 21 estándares mínimos para empresas y UPAs de 11 a 50 trabajadores.`,
        verificationNotes: '21 estándares mínimos del Artículo 9 de la Resolución 0312 de 2019.'
      });
    }

    // Caso 8b: UPA 11-50 permanentes, riesgo IV o V (Art. 15)
    return makeResult({
      caseNumber: 8,
      standardsCount: 60,
      primaryArticle: 'Artículo 15',
      normativeReference: 'Resolución 0312 de 2019, Artículo 15 (remisión a Capítulo III / Art. 16)',
      categoryTitle: 'Unidades de Producción Agropecuaria (UPA) de 11 a 50 trabajadores permanentes, riesgo IV o V',
      isUpa: true,
      applicableSet: 'ART_16_STANDARDS',
      justification: `Unidad de producción agropecuaria con ${effectiveWorkers} trabajadores permanentes clasificada en riesgo ${romanRisk} (alto/máximo). Por remisión expresa del artículo 15, debe cumplir los estándares señalados en el Capítulo III (Art. 16).`,
      verificationNotes: 'Remisión legal expresa: Artículo 15 remite a los estándares del Capítulo III (Art. 16).'
    });
  }

  // Clasificación para Empresas Generales (No UPA):
  // Caso 1: Empresas de hasta 10 trabajadores, riesgo I, II o III (Art. 3)
  if (effectiveWorkers <= 10 && risk <= 3) {
    return makeResult({
      caseNumber: 1,
      standardsCount: 7,
      primaryArticle: 'Artículo 3',
      normativeReference: 'Resolución 0312 de 2019, Artículo 3',
      categoryTitle: 'Empresas de hasta 10 trabajadores, riesgo I, II o III',
      isUpa: false,
      applicableSet: 'ART_3_STANDARDS',
      justification: `Empresa con ${effectiveWorkers} trabajador(es) y clase de riesgo ${romanRisk}. Aplican los siete (7) estándares mínimos previstos en el artículo 3.`,
      verificationNotes: '7 estándares mínimos del Artículo 3 de la Resolución 0312 de 2019.'
    });
  }

  // Caso 4: Empresas de hasta 10 trabajadores, riesgo IV o V (Art. 8)
  if (effectiveWorkers <= 10 && risk >= 4) {
    return makeResult({
      caseNumber: 4,
      standardsCount: 60,
      primaryArticle: 'Artículo 8',
      normativeReference: 'Resolución 0312 de 2019, Artículo 8 (remisión a Capítulo III / Art. 16)',
      categoryTitle: 'Empresas de hasta 10 trabajadores, riesgo IV o V',
      isUpa: false,
      applicableSet: 'ART_16_STANDARDS',
      justification: `Empresa con ${effectiveWorkers} trabajador(es) clasificada en clase de riesgo ${romanRisk} (alto/máximo). Por remisión expresa del artículo 8, no aplica el régimen simplificado sino los estándares del Capítulo III (Art. 16).`,
      verificationNotes: 'Remisión legal expresa: Artículo 8 remite a los estándares del Capítulo III (Art. 16).'
    });
  }

  // Caso 3: Empresas de 11 a 50 trabajadores, riesgo I, II o III (Art. 9)
  if (effectiveWorkers <= 50 && risk <= 3) {
    return makeResult({
      caseNumber: 3,
      standardsCount: 21,
      primaryArticle: 'Artículo 9',
      normativeReference: 'Resolución 0312 de 2019, Artículo 9',
      categoryTitle: 'Empresas de 11 a 50 trabajadores, riesgo I, II o III',
      isUpa: false,
      applicableSet: 'ART_9_STANDARDS',
      justification: `Empresa con ${effectiveWorkers} trabajadores y clase de riesgo ${romanRisk}. Aplican los 21 estándares mínimos del artículo 9.`,
      verificationNotes: '21 estándares mínimos del Artículo 9 de la Resolución 0312 de 2019.'
    });
  }

  // Caso 5: Empresas de 11 a 50 trabajadores, riesgo IV o V (Art. 15)
  return makeResult({
    caseNumber: 5,
    standardsCount: 60,
    primaryArticle: 'Artículo 15',
    normativeReference: 'Resolución 0312 de 2019, Artículo 15 (remisión a Capítulo III / Art. 16)',
    categoryTitle: 'Empresas de 11 a 50 trabajadores, riesgo IV o V',
    isUpa: false,
    applicableSet: 'ART_16_STANDARDS',
    justification: `Empresa con ${effectiveWorkers} trabajadores clasificada en riesgo ${romanRisk} (alto/máximo). Por remisión expresa del artículo 15, debe cumplir los estándares señalados en el Capítulo III (Art. 16).`,
    verificationNotes: 'Remisión legal expresa: Artículo 15 remite a los estándares del Capítulo III (Art. 16).'
  });
}

export function calculateSstStandardsCount(
  workers: number,
  risk: 1 | 2 | 3 | 4 | 5,
  isUpa?: boolean,
  permanentWorkersUpa?: number
): SstStandardCount {
  const category = determineSstCategory({
    workers,
    risk,
    isUpa,
    permanentWorkersUpa
  });
  return category.standardsCount;
}

/** Explicación legal detallada del grupo de estándares que aplica (Res. 0312 de 2019). */
export function explainSstStandards(
  workers: number,
  risk: number,
  isUpa?: boolean,
  permanentWorkersUpa?: number
): { count: SstStandardCount; article: string; reason: string; classification: SstNormativeClassification } {
  const safeRisk = (Math.max(1, Math.min(5, risk || 1))) as 1 | 2 | 3 | 4 | 5;
  const classification = determineSstCategory({
    workers,
    risk: safeRisk,
    isUpa,
    permanentWorkersUpa
  });

  return {
    count: classification.standardsCount,
    article: classification.normativeReference,
    reason: classification.justification,
    classification
  };
}

/** Recalcula los valores derivados (estándares SST, nivel PESV, variables) después de cualquier cambio. */
export function withDerivedValues(c: CompanyCharacterization): CompanyCharacterization {
  const safePesv = c?.pesv || { utilizaVehiculosParaActividades: false };
  const isMission1 = safePesv.esActividadPrincipalTransporte !== undefined
    ? Boolean(safePesv.esActividadPrincipalTransporte)
    : safePesv.detallesPesv?.misionOrganizacional === 'TRANSPORTE_BIENES_PERSONAS';
  const vehicles = Number(safePesv.numeroVehiculosTotal ?? safePesv.detallesPesv?.numeroVehiculosTotal ?? 0) || 0;
  const drivers = Number(safePesv.numeroConductoresTotal ?? safePesv.detallesPesv?.numeroConductoresTotal ?? 0) || 0;
  const hasVehicles = Boolean(safePesv.utilizaVehiculosParaActividades || vehicles > 0 || drivers > 0);

  const normalizedPesv: CompanyCharacterization['pesv'] = {
    ...safePesv,
    utilizaVehiculosParaActividades: hasVehicles,
    esActividadPrincipalTransporte: safePesv.esActividadPrincipalTransporte ?? isMission1,
    numeroVehiculosTotal: vehicles,
    numeroConductoresTotal: drivers,
    detallesPesv: {
      misionOrganizacional: isMission1 ? 'TRANSPORTE_BIENES_PERSONAS' : 'APOYO_NO_TRANSPORTE',
      numeroVehiculosTotal: vehicles,
      vehiculosPropios: safePesv.detallesPesv?.vehiculosPropios ?? vehicles,
      vehiculosArrendados: safePesv.detallesPesv?.vehiculosArrendados ?? 0,
      vehiculosContratados: safePesv.detallesPesv?.vehiculosContratados ?? 0,
      vehiculosTerceros: safePesv.detallesPesv?.vehiculosTerceros ?? 0,
      numeroConductoresTotal: drivers,
      conductoresDirectos: safePesv.detallesPesv?.conductoresDirectos ?? drivers,
      conductoresContratistas: safePesv.detallesPesv?.conductoresContratistas ?? 0,
      tiposFlota: {
        motocicletas: safePesv.detallesPesv?.tiposFlota?.motocicletas ?? 0,
        vehiculosLivianos: safePesv.detallesPesv?.tiposFlota?.vehiculosLivianos ?? vehicles,
        vehiculosPesados: safePesv.detallesPesv?.tiposFlota?.vehiculosPesados ?? 0,
        maquinariaAmarilla: safePesv.detallesPesv?.tiposFlota?.maquinariaAmarilla ?? 0
      },
      operaciones: {
        transportePasajeros: Boolean(safePesv.detallesPesv?.operaciones?.transportePasajeros),
        transporteMercancias: Boolean(safePesv.detallesPesv?.operaciones?.transporteMercancias),
        distribucionUrbana: Boolean(safePesv.detallesPesv?.operaciones?.distribucionUrbana),
        mensajeria: Boolean(safePesv.detallesPesv?.operaciones?.mensajeria),
        transporteSustanciasPeligrosas: Boolean(safePesv.detallesPesv?.operaciones?.transporteSustanciasPeligrosas),
        desplazamientosLaborales: Boolean(safePesv.detallesPesv?.operaciones?.desplazamientosLaborales)
      },
      frecuenciaUtilizacion: safePesv.detallesPesv?.frecuenciaUtilizacion || 'DIARIA',
      areaGeograficaOperacion: safePesv.detallesPesv?.areaGeograficaOperacion || 'LOCAL'
    }
  };

  const normalizedChar: CompanyCharacterization = {
    ...c,
    pesv: normalizedPesv
  };

  const classification = determineSstCategory(normalizedChar);

  return {
    ...normalizedChar,
    structuredVariables: extractStructuredVariables(normalizedChar),
    calculatedSstStandards: classification.standardsCount,
    sstClassification: classification,
    calculatedPesvLevel: calculatePesvLevel(
      hasVehicles,
      isMission1,
      vehicles,
      drivers
    ) as CompanyCharacterization['calculatedPesvLevel'],
  };
}

// ==============================================================
// 3. CÁLCULO DE NIVEL PESV (Resolución 40595 de 2022)
// ==============================================================
/** Pasos de la metodología PESV que implementa cada nivel. */
export const PESV_STEPS: Record<PesvLevel, number> = { BASICO: 12, ESTANDAR: 20, AVANZADO: 24 };

/**
 * Tabla de clasificación de la Res. 40595 de 2022 (MinTransporte), según la misionalidad:
 *  - Misionalidad 1: organizaciones cuya actividad es el transporte (servicio de transporte de pasajeros o carga).
 *  - Misionalidad 2: organizaciones de otra actividad que usan vehículos o conductores para cumplir sus fines.
 * Si no se alcanza el mínimo del nivel básico (más de 10 vehículos o 2 o más conductores), no está obligada a un PESV.
 */
export const PESV_TIERS = {
  mision1: [
    { level: 'BASICO' as PesvLevel, vehicles: '11 a 19', drivers: '2 a 19' },
    { level: 'ESTANDAR' as PesvLevel, vehicles: '20 a 50', drivers: '20 a 50' },
    { level: 'AVANZADO' as PesvLevel, vehicles: 'Más de 50', drivers: 'Más de 50' },
  ],
  mision2: [
    { level: 'BASICO' as PesvLevel, vehicles: '11 a 49', drivers: '2 a 49' },
    { level: 'ESTANDAR' as PesvLevel, vehicles: '50 a 100', drivers: '50 a 100' },
    { level: 'AVANZADO' as PesvLevel, vehicles: 'Más de 100', drivers: 'Más de 100' },
  ],
};

export function calculatePesvLevel(
  hasVehicles: boolean,
  isMissionTransport: boolean,
  vehiclesCount: number,
  driversCount: number
): PesvLevel | 'NO_APLICA' | 'REQUIERE_VALIDACION' {
  if (!hasVehicles) return 'NO_APLICA';
  const v = vehiclesCount || 0;
  const d = driversCount || 0;
  
  // Regla Anexo 63 Res. 40595/2022: Si registra 1 solo conductor y <= 10 vehículos,
  // la tabla no permite clasificar claramente el nivel, requiere validación normativa y no concluir que no aplica.
  if (d === 1 && v <= 10) {
    return 'REQUIERE_VALIDACION';
  }

  // The level is set by whichever criterion (vehicles or drivers) is higher.
  const [estandar, avanzado] = isMissionTransport ? [20, 51] : [50, 101];
  if (v >= avanzado || d >= avanzado) return 'AVANZADO';
  if (v >= estandar || d >= estandar) return 'ESTANDAR';
  if (v >= 11 || d >= 2) return 'BASICO';
  return 'NO_APLICA';
}

/** Explicación legal del nivel PESV calculado. */
export function explainPesvLevel(hasVehicles: boolean, isMissionTransport: boolean, vehicles: number, drivers: number) {
  const level = calculatePesvLevel(hasVehicles, isMissionTransport, vehicles, drivers);
  const mision = isMissionTransport ? 'Misionalidad 1 (Transporte terrestre automotor)' : 'Misionalidad 2 (Organización con flota/conductores de apoyo)';
  const datos = `${vehicles || 0} vehículo(s) y ${drivers || 0} conductor(es)`;
  if (!hasVehicles) {
    return { level: 'NO_APLICA' as const, reason: 'La organización no utiliza vehículos ni conductores para sus actividades: no está obligada a implementar un PESV.' };
  }
  if (level === 'REQUIERE_VALIDACION') {
    return {
      level: 'REQUIERE_VALIDACION' as const,
      reason: `Registra ${datos} (${mision}): Conforme al Anexo 63 de la Resolución 40595 de 2022, al registrar un conductor con 10 vehículos o menos se marca para validación normativa técnica; no debe concluirse que el PESV no aplica sin análisis del tipo de vehículo y recorrido.`,
    };
  }
  if (level === 'NO_APLICA') {
    return {
      level: 'NO_APLICA' as const,
      reason: `Con ${datos} no se alcanza el umbral de la Res. 40595 de 2022 (más de 10 vehículos o 2 o más conductores): no está obligada legalmente a un PESV independiente. El riesgo vial se administra dentro de la matriz de peligros del SG-SST.`,
    };
  }
  const steps = PESV_STEPS[level as PesvLevel] || 12;
  return {
    level: level as PesvLevel,
    reason: `Con ${datos} y ${mision}, corresponde el nivel ${level === 'BASICO' ? 'básico' : level === 'ESTANDAR' ? 'estándar' : 'avanzado'} (${steps} pasos metodológicos obligatorios).`,
  };
}

// ==============================================================
// 4. MOTOR CENTRAL DE EVALUACIÓN DE APLICABILIDAD
// ==============================================================
export function evaluateApplicability(c: CompanyCharacterization): {
  evaluations: ModuleEvaluation[];
  allRequirements: RequirementEvaluation[];
  proposal: CommercialProposal;
} {
  const vars = extractStructuredVariables(c);
  const allRequirements: RequirementEvaluation[] = [];

  // -------------------------------------------------------------
  // A. EVALUACIÓN SG-SST (Dec 1072/15 & Res 0312/19)
  // -------------------------------------------------------------
  const sstReqs: RequirementEvaluation[] = [];
  const sstClassification = determineSstCategory(c);
  const sstStandardsCount = sstClassification.standardsCount;

  // Verificación de completitud de datos básicos
  const sstHasMissingData = !vars.codigo_ciiu || vars.numero_trabajadores <= 0;
  const sstStatus: ApplicabilityStatus = sstHasMissingData ? 'INFORMACION_INSUFICIENTE' : 'APLICA';

  sstReqs.push({
    id: 'req-sst-res0312',
    code: 'RES-0312-2019',
    standardOrNorm: 'Resolución 0312 de 2019',
    name: sstClassification.standardsCount === 3
      ? 'Criterios Específicos para UPA (3 Criterios - Art. 7)'
      : `Estándares Mínimos del SG-SST (${sstStandardsCount} Estándares - ${sstClassification.primaryArticle})`,
    category: 'SST',
    status: sstStatus,
    reason: sstClassification.justification,
    triggeringVariables: {
      numero_trabajadores: vars.numero_trabajadores,
      clase_riesgo_arl: vars.clase_riesgo_arl,
      es_upa: Boolean(vars.es_upa),
      estandares_calculados: sstStandardsCount,
      articulo_normativo: sstClassification.primaryArticle
    },
    missingInformation: sstHasMissingData ? ['Código CIIU', 'Número de trabajadores mayor a 0'] : undefined,
    legalCitation: sstClassification.normativeReference,
    actionRequired: sstClassification.standardsCount === 3
      ? 'Parametrizar los 3 criterios específicos de protección agropecuaria (Art. 7).'
      : `Parametrizar matriz de ${sstStandardsCount} estándares y asignar responsable idóneo según ${sstClassification.primaryArticle}.`
  });

  sstReqs.push({
    id: 'req-sst-dec1072',
    code: 'DEC-1072-2015',
    standardOrNorm: 'Decreto 1072 de 2015',
    name: 'Implementación Obligatoria del SG-SST (Libro 2, Parte 2, Título 4, Cap 6)',
    category: 'SST',
    status: 'APLICA',
    reason: 'De obligatorio cumplimiento para todo empleador público o privado en territorio colombiano.',
    triggeringVariables: { total_trabajadores: vars.numero_trabajadores },
    legalCitation: 'Decreto 1072 de 2015 Art. 2.2.4.6.1 al 2.2.4.6.37',
    actionRequired: 'Diseño, ejecución, auditoría y revisión por la alta dirección del SG-SST.'
  });

  // Condicional: Trabajo en Alturas (Res. 4272/2021 aplica desde 2,0 m)
  const alturaEval = evaluarAltura(vars.altura_maxima_metros);
  if (vars.trabajo_alturas && alturaEval.estado === 'NO_APLICA') {
    sstReqs.push({
      id: 'req-sst-alturas-menor',
      code: 'RES-4272-2021',
      standardOrNorm: 'Resolución 4272 de 2021',
      name: 'Programa de Prevención y Protección contra Caídas en Alturas',
      category: 'SST',
      status: 'NO_APLICA',
      reason: `La altura máxima declarada (${formatoAltura(alturaEval.altura)}) es menor a 2,0 m: no se considera trabajo en alturas y no requiere coordinador de trabajo en alturas. Se gestiona como riesgo de caída a nivel con medidas de prevención generales.`,
      triggeringVariables: { trabajo_alturas: true, altura_maxima_metros: alturaEval.altura },
      legalCitation: 'Resolución 4272 de 2021 Ministerio del Trabajo',
      actionRequired: 'Incluir el riesgo de caída en la matriz de peligros (GTC 45) y conservar el registro de no aplicabilidad.'
    });
  } else if (vars.trabajo_alturas) {
    sstReqs.push({
      id: 'req-sst-alturas',
      code: 'RES-4272-2021',
      standardOrNorm: 'Resolución 4272 de 2021',
      name: 'Programa de Prevención y Protección contra Caídas en Alturas',
      category: 'SST',
      status: 'APLICA',
      reason: `La organización declaró labores en alturas${alturaEval.estado === 'APLICA' ? ` de hasta ${formatoAltura(alturaEval.altura)}` : ''} (>= 2,0 m). Requiere coordinador de trabajo en alturas designado, trabajadores con certificado de competencia, inventario de puntos de anclaje, inspección de equipos y permisos de trabajo.`,
      triggeringVariables: { trabajo_alturas: true, altura_maxima_metros: vars.altura_maxima_metros },
      legalCitation: 'Resolución 4272 de 2021 Ministerio del Trabajo',
      actionRequired: 'Habilitar módulo de permisos de trabajo en alturas, inspección de EPP y vigencia de certificados.'
    });
  } else {
    sstReqs.push({
      id: 'req-sst-alturas-no',
      code: 'RES-4272-2021',
      standardOrNorm: 'Resolución 4272 de 2021',
      name: 'Programa de Prevención contra Caídas en Alturas',
      category: 'SST',
      status: 'NO_APLICA',
      reason: 'La organización declaró no realizar actividades a alturas superiores a 2.00 metros.',
      triggeringVariables: { trabajo_alturas: false },
      legalCitation: 'Resolución 4272 de 2021',
      actionRequired: 'Conservar registro de no aplicabilidad justificada en la plataforma.'
    });
  }

  // Condicional: Trabajo en Caliente
  if (vars.trabajo_caliente) {
    sstReqs.push({
      id: 'req-sst-caliente',
      code: 'TRABAJO-CALIENTE',
      standardOrNorm: 'Resolución 2400 de 1979 / Decreto 1072 de 2015',
      name: 'Control de Trabajos en Caliente (Soldadura, Corte y Esmerilado)',
      category: 'SST',
      status: 'APLICA',
      reason: 'La organización realiza labores que generan calor, chispas o llama abierta. Requiere permiso de trabajo en caliente, vigía de fuego, control de materiales combustibles, extintores y EPP específico.',
      triggeringVariables: { trabajo_caliente: true },
      legalCitation: 'Resolución 2400 de 1979 (soldadura y corte de metales) · Decreto 1072 de 2015 Art. 2.2.4.6.24',
      actionRequired: 'Habilitar permisos de trabajo en caliente, inspección de equipos de soldadura y control de extintores.'
    });
  }

  // Condicional: Espacios Confinados
  if (vars.espacios_confinados) {
    sstReqs.push({
      id: 'req-sst-confinados',
      code: 'RES-0491-2020',
      standardOrNorm: 'Resolución 0491 de 2020',
      name: 'Gestión y Seguridad en Trabajos en Espacios Confinados',
      category: 'SST',
      status: 'APLICA',
      reason: 'Se realizan labores en tanques, silos, cajas o espacios con atmósfera potencialmente peligrosa. Requiere medición previa, vigía y equipos de rescate.',
      triggeringVariables: { espacios_confinados: true },
      legalCitation: 'Resolución 0491 de 2020 MinTrabajo',
      actionRequired: 'Habilitar permisos de entrada, calibración de detectores de gases y roles de rescate.'
    });
  }

  // Condicional: Manejo de Químicos (SGA)
  if (vars.manejo_sustancias_quimicas) {
    sstReqs.push({
      id: 'req-sst-quimicos-sga',
      code: 'DEC-1496-2018',
      standardOrNorm: 'Decreto 1496 de 2018',
      name: 'Sistema Globalmente Armonizado (SGA) para Sustancias Químicas',
      category: 'SST',
      status: 'APLICA',
      reason: 'Uso de sustancias químicas en la operación. Obligatoriedad de fichas FDS en 16 secciones, etiquetado y matriz de compatibilidad.',
      triggeringVariables: { manejo_sustancias_quimicas: true },
      legalCitation: 'Decreto 1496 de 2018 & Res 773 de 2021',
      actionRequired: 'Cargar inventario químico y matrices de incompatibilidad en módulo de activos.'
    });
  }

  // Condicional: Teletrabajo / Remoto
  if (vars.tiene_trabajadores_remotos) {
    sstReqs.push({
      id: 'req-sst-remoto',
      code: 'LEY-2088-2021',
      standardOrNorm: 'Ley 2088 de 2021 / Dec 1227 de 2022',
      name: 'Gestión SST para Trabajo en Casa y Teletrabajo',
      category: 'SST',
      status: 'APLICA',
      reason: 'Cuenta con personal en modalidad remota o híbrida. Requiere autoevaluación ergonómica y reporte a la ARL.',
      triggeringVariables: { tiene_trabajadores_remotos: true },
      legalCitation: 'Ley 2088 de 2021 & Decreto 1227 de 2022',
      actionRequired: 'Inspección periódica de puestos remotos y política de desconexión laboral.'
    });
  }

  // Condicional: Multi-Sedes
  if (vars.numero_sedes > 1) {
    sstReqs.push({
      id: 'req-sst-multisede',
      code: 'DEC-1072-SEDES',
      standardOrNorm: 'Decreto 1072 de 2015 Art. 2.2.4.6.8',
      name: 'Gestión Multi-Sede y Cobertura Integral de Centros de Trabajo',
      category: 'SST',
      status: 'APLICA',
      reason: `La organización cuenta con ${vars.numero_sedes} sedes operativas. Cada sede debe contar con identificación de peligros localizada y vigías o delegados de COPASST.`,
      triggeringVariables: { numero_sedes: vars.numero_sedes },
      legalCitation: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Parágrafo 1',
      actionRequired: 'Configurar inspecciones y planes de emergencia independientes por sede.'
    });
  }

  // -------------------------------------------------------------
  // B. EVALUACIÓN GESTIÓN AMBIENTAL & HUELLA CO2 (Dec 1076/15)
  // -------------------------------------------------------------
  const envReqs: RequirementEvaluation[] = [];

  // PGIRS Ordinarios y Aprovechables
  envReqs.push({
    id: 'req-amb-pgirs',
    code: 'RES-2184-2019',
    standardOrNorm: 'Resolución 2184 de 2019',
    name: 'Código de Colores y Plan de Gestión Integral de Residuos Sólidos (PGIRS)',
    category: 'ENVIRONMENTAL',
    status: 'APLICA',
    reason: 'Todo generador de residuos en Colombia debe aplicar el código unificado de colores (blanco, negro, verde) y trazabilidad.',
    triggeringVariables: { genera_ordinarios: vars.genera_residuos_ordinarios, genera_aprovechables: vars.genera_residuos_aprovechables },
    legalCitation: 'Resolución 2184 de 2019 Ministerio de Ambiente',
    actionRequired: 'Llevar bitácora mensual de pesajes y certificados con asociaciones de recicladores.'
  });

  // Condicional: RESPEL
  if (vars.genera_respel) {
    const isBigGenerator = vars.respel_kg_mes >= 100;
    envReqs.push({
      id: 'req-amb-respel',
      code: 'DEC-1076-RESPEL',
      standardOrNorm: 'Decreto 1076 de 2015 Libro 2 Parte 2 Título 6',
      name: 'Plan de Gestión Integral de Residuos Peligrosos (RESPEL)',
      category: 'ENVIRONMENTAL',
      status: 'APLICA',
      reason: `Genera ${vars.respel_kg_mes} kg/mes de residuos peligrosos. Requiere almacenamiento con contención, etiquetado, gestor autorizado y certificados de disposición final. ${isBigGenerator ? 'Debe registrarse obligatoriamente en el aplicativo RUA-RESPEL ante la autoridad ambiental.' : ''}`,
      triggeringVariables: { genera_respel: true, respel_kg_mes: vars.respel_kg_mes },
      legalCitation: 'Decreto 1076 de 2015 Arts. 2.2.6.1.1.1 al 2.2.6.1.3.1',
      actionRequired: 'Registrar bitácora mensual, certificados de disposición y manifiestos de transporte.'
    });
  } else {
    envReqs.push({
      id: 'req-amb-respel-no',
      code: 'DEC-1076-RESPEL',
      standardOrNorm: 'Decreto 1076 de 2015',
      name: 'Gestión de Residuos Peligrosos (RESPEL)',
      category: 'ENVIRONMENTAL',
      status: 'NO_APLICA',
      reason: 'La organización declaró no generar residuos con características de peligrosidad (CRETIB).',
      triggeringVariables: { genera_respel: false },
      legalCitation: 'Decreto 1076 de 2015',
      actionRequired: 'Mantener registro formal de no aplicabilidad.'
    });
  }

  // Condicional: Vertimientos
  if (vars.tiene_vertimientos) {
    envReqs.push({
      id: 'req-amb-vertimientos',
      code: 'RES-0631-2015',
      standardOrNorm: 'Resolución 0631 de 2015',
      name: 'Control y Caracterización de Vertimientos a Red o Cuerpo de Agua',
      category: 'ENVIRONMENTAL',
      status: 'APLICA',
      reason: `Genera vertimientos de tipo ${vars.tipo_vertimiento}. Requiere cumplir parámetros fisicoquímicos de la norma y trampa de grasas/pretratamiento.`,
      triggeringVariables: { tiene_vertimientos: true, tipo: vars.tipo_vertimiento },
      legalCitation: 'Decreto 1076 de 2015 Art. 2.2.3.3.5.1 & Res 0631/15',
      actionRequired: 'Monitorear muestreos periódicos y vigencia de permiso de vertimientos.'
    });
  } else {
    envReqs.push({
      id: 'req-amb-vertimientos-no',
      code: 'RES-0631-2015',
      standardOrNorm: 'Resolución 0631 de 2015',
      name: 'Permiso y Control de Vertimientos No Domésticos',
      category: 'ENVIRONMENTAL',
      status: 'NO_APLICA',
      reason: 'Solo realiza descargas domésticas estándar al alcantarillado municipal o no genera efluentes industriales.',
      triggeringVariables: { tiene_vertimientos: false },
      legalCitation: 'Decreto 1076 de 2015',
      actionRequired: 'Registro archivado en ficha técnica.'
    });
  }

  // Condicional: Emisiones
  if (vars.tiene_emisiones_atmosfericas) {
    envReqs.push({
      id: 'req-amb-emisiones',
      code: 'RES-0909-2008',
      standardOrNorm: 'Resolución 0909 de 2008',
      name: 'Control de Emisiones en Fuentes Fijas Industriales',
      category: 'ENVIRONMENTAL',
      status: 'APLICA',
      reason: 'Cuenta con calderas, hornos o grupos electrógenos. Requiere ductos normativos y evaluación isocinética.',
      triggeringVariables: { tiene_emisiones: true },
      legalCitation: 'Resolución 0909 de 2008 & Decreto 1076 de 2015',
      actionRequired: 'Registrar inventario de fuentes fijas y certificados de emisiones.'
    });
  }

  // Huella de Carbono (ISO 14064): not a general legal obligation, validated with the client.
  const huella = c.environmental.necesitaHuellaCarbono;
  if (huella !== 'NO') {
    envReqs.push({
      id: 'req-amb-ghg',
      code: 'ISO-14064-GHG',
      standardOrNorm: 'ISO 14064-1:2018 / GHG Protocol',
      name: 'Cuantificación y Gestión de Huella de Carbono (Alcances 1, 2 y 3)',
      category: 'ENVIRONMENTAL',
      status: huella === 'EXIGIDA' ? 'APLICA' : 'REQUIERE_VALIDACION',
      reason: huella === 'EXIGIDA'
        ? 'La organización indicó que clientes, licitaciones o casa matriz le exigen medir y reportar su huella de carbono.'
        : huella === 'VOLUNTARIA'
        ? 'La organización desea medir su huella de carbono por iniciativa propia. No es una obligación legal general; se valida con el cliente.'
        : 'No es una obligación legal general para las empresas. Validar con el cliente si clientes, licitaciones o casa matriz le exigen medir su huella de carbono.',
      triggeringVariables: { necesita_huella_carbono: huella ?? 'SIN_RESPUESTA', utiliza_combustibles: vars.utiliza_combustibles },
      legalCitation: 'ISO 14064-1:2018 · GHG Protocol (voluntario) · Ley 2169 de 2021 (metas nacionales)',
      actionRequired: 'Calculadora de huella: incluida con ISO 14001 o al contratar 3 o más módulos; en otros casos, servicio adicional.'
    });
  }

  // -------------------------------------------------------------
  // C. EVALUACIÓN SEGURIDAD VIAL / PESV (Res. 40595 / Dec. 1252)
  // -------------------------------------------------------------
  const pesvReqs: RequirementEvaluation[] = [];
  const pesvCalculated = calculatePesvLevel(
    vars.tiene_vehiculos,
    vars.mision_transporte,
    vars.total_vehiculos,
    vars.total_conductores
  );

  if (!vars.tiene_vehiculos) {
    pesvReqs.push({
      id: 'req-pesv-gatekeeper-no',
      code: 'RES-40595-EXCLUSION',
      standardOrNorm: 'Resolución 40595 de 2022',
      name: 'Plan Estratégico de Seguridad Vial (PESV)',
      category: 'PESV',
      status: 'NO_APLICA',
      reason: 'La organización declaró explícitamente NO utilizar vehículos automotores ni motocicletas para desarrollar sus actividades.',
      triggeringVariables: { tiene_vehiculos: false },
      legalCitation: 'Ley 2050 de 2020 Art. 1 & Res 40595 de 2022',
      actionRequired: 'Se conserva el acta de exclusión justificada sin obligatoriedad de los 24 pasos.'
    });
  } else if (pesvCalculated === 'NO_APLICA') {
    // Uses vehicles but below the Res. 40595 minimum (more than 10 vehicles or 2+ drivers)
    pesvReqs.push({
      id: 'req-pesv-menor-10',
      code: 'RES-40595-UMBRAL',
      standardOrNorm: 'Resolución 40595 de 2022',
      name: 'Plan Estratégico de Seguridad Vial - Umbral Legal',
      category: 'PESV',
      status: 'NO_APLICA',
      reason: explainPesvLevel(true, vars.mision_transporte, vars.total_vehiculos, vars.total_conductores).reason,
      triggeringVariables: {
        total_vehiculos: vars.total_vehiculos,
        total_conductores: vars.total_conductores,
        mision_transporte: vars.mision_transporte
      },
      legalCitation: 'Ley 2050 de 2020 Art. 2 · Resolución 40595 de 2022',
      actionRequired: 'Gestionar el peligro vial en la matriz de peligros del SG-SST (Dec. 1072 de 2015). La adopción voluntaria del nivel básico es opcional.'
    });
  } else if (pesvCalculated === 'REQUIERE_VALIDACION') {
    pesvReqs.push({
      id: 'req-pesv-validacion',
      code: 'PESV-RES40595-VALIDACION',
      standardOrNorm: 'Resolución 40595 de 2022',
      name: 'Plan Estratégico de Seguridad Vial - Validación Normativa Requerida',
      category: 'PESV',
      status: 'REQUIERE_VALIDACION',
      reason: 'Registra un conductor con flota de 10 vehículos o menos. Conforme al Anexo 63 de la Res. 40595 de 2022, no debe descartarse el PESV; requiere validación técnica y jurídica para confirmar el nivel aplicable.',
      triggeringVariables: {
        total_vehiculos: vars.total_vehiculos,
        total_conductores: vars.total_conductores,
        mision_transporte: vars.mision_transporte,
        nivel_calculado: 'REQUIERE_VALIDACION',
        pasos_metodologicos: 18
      },
      legalCitation: 'Resolución 40595 de 2022 Anexo 63 Tabla 1',
      actionRequired: 'Realizar verificación técnica con el asesor HSEQ para definir si aplica Nivel Básico (18 pasos) o gestión de riesgo vial en SG-SST.'
    });
  } else {
    // PESV OBLIGATORIO: BÁSICO, ESTÁNDAR O AVANZADO
    const stepsCount = PESV_STEPS[pesvCalculated as PesvLevel] || 18;
    pesvReqs.push({
      id: 'req-pesv-obligatorio',
      code: `PESV-RES40595-${pesvCalculated}`,
      standardOrNorm: 'Resolución 40595 de 2022',
      name: `Plan Estratégico de Seguridad Vial - Nivel ${pesvCalculated} (${stepsCount} Pasos Metodológicos)`,
      category: 'PESV',
      status: 'APLICA',
      reason: `La organización está legalmente obligada a diseñar, implementar y verificar el PESV Nivel ${pesvCalculated} por contar con ${vars.total_vehiculos} vehículos y ${vars.total_conductores} conductores bajo misionalidad ${vars.mision_transporte ? 'de transporte' : 'no transporte'}.`,
      triggeringVariables: {
        total_vehiculos: vars.total_vehiculos,
        total_conductores: vars.total_conductores,
        mision_transporte: vars.mision_transporte,
        nivel_calculado: pesvCalculated,
        pasos_metodologicos: stepsCount
      },
      legalCitation: 'Resolución 40595 de 2022 Fase 1, 2, 3 y 4 de la Metodología Nacional',
      actionRequired: `Habilitar motor PESV con los ${stepsCount} pasos: idoneidad de conductores, preoperacionales diarios, mantenimiento de flota y rutas seguras.`
    });

    if (vars.motocicletas > 0) {
      pesvReqs.push({
        id: 'req-pesv-motos',
        code: 'PESV-PASO-MOTO',
        standardOrNorm: 'Resolución 40595 de 2022 Paso 10 y 14',
        name: 'Protocolo Específico de Seguridad para Flota de Motocicletas',
        category: 'PESV',
        status: 'APLICA',
        reason: `Cuenta con ${vars.motocicletas} motocicleta(s). Requiere verificación de cascos certificados (Res. 1080/19), prendas reflectivas e inspección diaria rigurosa.`,
        triggeringVariables: { motocicletas: vars.motocicletas },
        legalCitation: 'Resolución 40595 de 2022 Paso 14',
        actionRequired: 'Implementar lista preoperacional digital para motocicletas y capacitaciones de manejo preventivo.'
      });
    }

    if (vars.transporte_quimicos_peligrosos) {
      pesvReqs.push({
        id: 'req-pesv-quimicos',
        code: 'DEC-1079-MERCANCIAS-PELIGROSAS',
        standardOrNorm: 'Decreto 1079 de 2015 Sección 8',
        name: 'Transporte Terrestre de Mercancías y Sustancias Peligrosas',
        category: 'PESV',
        status: 'APLICA',
        reason: 'Transporta sustancias peligrosas. Requiere rotulación UN, tarjeta de emergencia, kit de contingencia y conductor con curso de 60 horas del SENA/MinTransporte.',
        triggeringVariables: { transporte_quimicos_peligrosos: true },
        legalCitation: 'Decreto 1079 de 2015 Art. 2.2.1.7.8.1',
        actionRequired: 'Vincular tarjetas de emergencia y certificados de conductor de carga peligrosa.'
      });
    }
  }

  // -------------------------------------------------------------
  // D. EVALUACIÓN SISTEMAS ISO (9001, 14001, 45001)
  // -------------------------------------------------------------
  const isoReqs: RequirementEvaluation[] = [];

  const hasIsoInterest = vars.tiene_iso_9001 || vars.tiene_iso_14001 || vars.tiene_iso_45001 || vars.desea_certificarse;

  isoReqs.push({
    id: 'req-iso-hls',
    code: 'ISO-TRI-NORMA',
    standardOrNorm: 'Estructura de Alto Nivel (HLS) ISO',
    name: 'Sistemas Integrados de Gestión (ISO 9001 / ISO 14001 / ISO 45001)',
    category: 'ISO',
    status: hasIsoInterest ? 'APLICA' : 'NO_APLICA',
    reason: hasIsoInterest
      ? 'La organización cuenta con certificación, está en proceso o desea certificar sus procesos bajo la estructura común de 10 capítulos ISO.'
      : 'La organización no cuenta actualmente con sistemas de calidad ISO ni ha manifestado interés prioritario en certificación.',
    triggeringVariables: {
      tiene_iso_9001: vars.tiene_iso_9001,
      tiene_iso_14001: vars.tiene_iso_14001,
      tiene_iso_45001: vars.tiene_iso_45001,
      desea_certificarse: vars.desea_certificarse
    },
    legalCitation: 'Normas Técnicas Colombianas NTC-ISO 9001:2015, 14001:2015 y 45001:2018',
    actionRequired: hasIsoInterest 
      ? 'Habilitar módulos de Auditoría HLS, Matriz de Riesgos y Oportunidades y Contexto Organizacional.'
      : 'Mantener módulo como opcional en la propuesta comercial.'
  });

  // Consolidar todos los requisitos
  allRequirements.push(...sstReqs, ...envReqs, ...pesvReqs, ...isoReqs);

  // -------------------------------------------------------------
  // E. EVALUACIÓN POR MÓDULOS DE AGAE (NECESARIO / RECOMENDADO / OPCIONAL)
  // -------------------------------------------------------------
  const evaluations: ModuleEvaluation[] = [];

  // 1. Módulo SST
  evaluations.push({
    module: 'SST',
    moduleName: 'Seguridad y Salud en el Trabajo (SG-SST)',
    tier: 'NECESARIO',
    status: 'APLICA',
    justification: `Obligatorio por Decreto 1072 de 2015 y ${sstClassification.normativeReference}. ${sstClassification.justification}`,
    legalBasis: sstClassification.normativeReference,
    estimatedRequirementsCount: sstStandardsCount,
    applicableRequirements: sstReqs,
    monthlyPriceCop: sstStandardsCount === 3 ? 200000 : sstStandardsCount === 7 ? 250000 : sstStandardsCount === 21 ? 380000 : 550000,
    implementationDifficulty: sstStandardsCount <= 7 ? 'BAJA' : sstStandardsCount === 21 ? 'MEDIA' : 'ALTA'
  });

  // 2. Módulo Ambiental
  const envStatus = vars.genera_respel || vars.tiene_vertimientos || vars.utiliza_combustibles ? 'APLICA' : 'REQUIERE_VALIDACION';
  evaluations.push({
    module: 'ENVIRONMENTAL',
    moduleName: 'Gestión Ambiental Integral',
    tier: (vars.genera_respel || vars.tiene_vertimientos) ? 'NECESARIO' : 'RECOMENDADO',
    status: envStatus,
    justification: vars.genera_respel 
      ? `Aplica necesariamente por generación de ${vars.respel_kg_mes} kg/mes de residuos peligrosos (RESPEL), control de vertimientos y reporte ambiental RUA.`
      : 'Recomendado para la gestión de residuos ordinarios/reciclables (PGIRS) y control de consumos energéticos.',
    legalBasis: 'Decreto 1076 de 2015, Res. 2184/19 & Res. 0631/15',
    estimatedRequirementsCount: 18,
    applicableRequirements: envReqs,
    monthlyPriceCop: vars.genera_respel ? 420000 : 260000,
    implementationDifficulty: vars.genera_respel ? 'MEDIA' : 'BAJA'
  });

  // 2b. Calculadora de Huella de Carbono (producto independiente, con informe PDF)
  const huellaNecesidad = c.environmental.necesitaHuellaCarbono;
  evaluations.push({
    module: 'HUELLA_CARBONO',
    moduleName: 'Calculadora de Huella de Carbono + Informe PDF',
    tier: huellaNecesidad === 'EXIGIDA' ? 'RECOMENDADO' : 'OPCIONAL',
    status: huellaNecesidad === 'EXIGIDA' ? 'APLICA' : 'REQUIERE_VALIDACION',
    justification: huellaNecesidad === 'EXIGIDA'
      ? 'Clientes, licitaciones o casa matriz le exigen medir su huella de carbono. Cálculo de emisiones (alcances 1, 2 y 3) e informe PDF.'
      : 'Producto independiente: cálculo de emisiones de GEI (alcances 1, 2 y 3) con informe PDF. Incluido sin costo con Gestión Ambiental + otro módulo o con ISO 14001.',
    legalBasis: 'ISO 14064-1:2018 · GHG Protocol',
    estimatedRequirementsCount: 3,
    applicableRequirements: envReqs.filter(r => r.id === 'req-amb-ghg'),
    monthlyPriceCop: HUELLA_CARBONO_PRECIO_MES,
    implementationDifficulty: 'BAJA'
  });

  // 3. Módulo PESV
  const pesvTier: ModuleRecommendationTier = !vars.tiene_vehiculos 
    ? 'NO_APLICA' 
    : pesvCalculated === 'NO_APLICA' 
    ? 'RECOMENDADO' 
    : 'NECESARIO';

  evaluations.push({
    module: 'PESV',
    moduleName: 'Plan Estratégico de Seguridad Vial (PESV)',
    tier: pesvTier,
    status: !vars.tiene_vehiculos ? 'NO_APLICA' : pesvCalculated === 'NO_APLICA' ? 'REQUIERE_VALIDACION' : 'APLICA',
    justification: !vars.tiene_vehiculos
      ? 'No identificado como aplicable: La empresa no utiliza vehículos en sus operaciones.'
      : pesvCalculated === 'NO_APLICA'
      ? `Cuenta con ${vars.total_vehiculos} vehículos (por debajo de las 10 unidades de la Ley 2050), pero se recomienda para control preventivo de conductores.`
      : `Obligatorio por Resolución 40595 de 2022 para Nivel ${pesvCalculated} (${pesvCalculated === 'BASICO' ? '12' : pesvCalculated === 'ESTANDAR' ? '20' : '24'} pasos). Control de flota de ${vars.total_vehiculos} vehículos y ${vars.total_conductores} conductores.`,
    legalBasis: 'Ley 1503/11, Ley 2050/20, Dec. 1252/21 & Res. 40595/22',
    estimatedRequirementsCount: pesvCalculated === 'BASICO' ? 12 : pesvCalculated === 'ESTANDAR' ? 20 : pesvCalculated === 'AVANZADO' ? 24 : 0,
    applicableRequirements: pesvReqs,
    monthlyPriceCop: pesvCalculated === 'AVANZADO' ? 520000 : pesvCalculated === 'ESTANDAR' ? 390000 : pesvCalculated === 'BASICO' ? 280000 : 180000,
    implementationDifficulty: pesvCalculated === 'AVANZADO' ? 'ALTA' : 'MEDIA'
  });

  // 4. Módulo ISO (9001 / 14001 / 45001)
  evaluations.push({
    module: 'ISO_9001',
    moduleName: 'Sistemas de Calidad & Tri-Norma ISO (9001, 14001, 45001)',
    tier: hasIsoInterest ? 'RECOMENDADO' : 'OPCIONAL',
    status: hasIsoInterest ? 'APLICA' : 'NO_APLICA',
    justification: hasIsoInterest
      ? 'Recomendado para fortalecer la estructura de alto nivel (HLS), auditorías integradas, control de hallazgos y gestión del cambio.'
      : 'Opcional / No prioritario: La organización no ha declarado interés en certificaciones internacionales de calidad a corto plazo.',
    legalBasis: 'Normas ISO 9001:2015, ISO 14001:2015 e ISO 45001:2018',
    estimatedRequirementsCount: 28,
    applicableRequirements: isoReqs,
    monthlyPriceCop: 350000,
    implementationDifficulty: 'MEDIA'
  });

  // -------------------------------------------------------------
  // F. GENERACIÓN DE LA PROPUESTA COMERCIAL PERSONALIZADA
  // -------------------------------------------------------------
  // Default selected modules: all marked as NECESARIO
  const defaultSelectedModules = evaluations
    .filter(e => e.tier === 'NECESARIO')
    .map(e => e.module);

  // If none was strictly necessary (rare), select at least SST
  if (defaultSelectedModules.length === 0) {
    defaultSelectedModules.push('SST');
  }

  // Complexity score (0 to 100)
  let complexity = 10;
  if (vars.numero_trabajadores > 10) complexity += 15;
  if (vars.numero_trabajadores > 50) complexity += 20;
  if (vars.clase_riesgo_arl >= 4) complexity += 20;
  if (vars.numero_sedes > 1) complexity += 10;
  if (vars.trabajo_alturas || vars.espacios_confinados) complexity += 15;
  if (vars.genera_respel) complexity += 10;
  if (vars.total_vehiculos >= 10) complexity += 10;
  complexity = Math.min(100, complexity);

  const complexityTier = complexity <= 30 ? 'BAJA' : complexity <= 60 ? 'MEDIA' : complexity <= 85 ? 'ALTA' : 'MUY_ALTA';

  // Subtotal of selected modules
  const subtotalMonthly = evaluations
    .filter(e => defaultSelectedModules.includes(e.module))
    .reduce((sum, e) => sum + e.monthlyPriceCop, 0);

  const discountPercentage = defaultSelectedModules.length >= 4 ? 30 : defaultSelectedModules.length === 3 ? 20 : defaultSelectedModules.length === 2 ? 10 : 0;
  const discountCop = Math.round(subtotalMonthly * (discountPercentage / 100));
  const finalMonthly = subtotalMonthly - discountCop;
  const platformSetup = complexity <= 40 ? 450000 : complexity <= 70 ? 850000 : 1400000;
  const trainingCop = complexity <= 40 ? 300000 : 600000;

  const proposal: CommercialProposal = {
    id: `PROP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    clientName: c.identification.razonSocial || 'Empresa Prospección',
    clientNit: c.identification.nit || 'NIT Pendiente',
    complexityScore: complexity,
    complexityTier,
    estimatedUsers: Math.max(3, Math.ceil(vars.numero_trabajadores / 15)),
    selectedModules: defaultSelectedModules,
    allEvaluations: evaluations,
    pricingBreakdown: {
      subtotalModulesCop: subtotalMonthly,
      multiModuleDiscountPercentage: discountPercentage,
      discountCop,
      platformSetupCop: platformSetup,
      trainingAndOnboardingCop: trainingCop,
      totalMonthlyCop: finalMonthly,
      totalAnnualCop: finalMonthly * 12
    },
    implementationRoadmapWeeks: complexity <= 40 ? 4 : complexity <= 70 ? 6 : 8,
    keyDeliverables: [
      `Configuración de la plataforma AGAE adaptada a ${vars.numero_sedes} sede(s) y ${vars.numero_trabajadores} trabajadores`,
      `Matriz legal y operativa con ${sstStandardsCount === 3 ? '3 criterios específicos de UPA (Art. 7)' : `${sstStandardsCount} estándares de SG-SST (${sstClassification.primaryArticle})`} parametrizados`,
      ...(vars.tiene_vehiculos && pesvCalculated !== 'NO_APLICA' ? [`Parametrización de los pasos metodológicos del PESV Nivel ${pesvCalculated}`] : []),
      ...(vars.genera_respel ? ['Módulo de pesajes PGIRS y trazabilidad de gestores RESPEL'] : []),
      'Capacitación inicial del equipo HSEQ y administrador del sistema',
      'Soporte técnico preferencial y actualizaciones normativas automáticas'
    ]
  };

  return {
    evaluations,
    allRequirements,
    proposal
  };
}

// ==============================================================
// 5. DETECTOR DE CAMBIOS Y DIFERENCIAS EN RE-CARACTERIZACIÓN
// ==============================================================
export function detectCharacterizationDiffs(
  oldVars: StructuredVariablesRecord,
  newVars: StructuredVariablesRecord
): {
  impactedModules: ModuleType[];
  changesSummary: string[];
  reEvaluationRequired: boolean;
} {
  const changesSummary: string[] = [];
  const impactedModules: Set<ModuleType> = new Set();

  if (oldVars.numero_trabajadores !== newVars.numero_trabajadores) {
    changesSummary.push(`Número de trabajadores cambió de ${oldVars.numero_trabajadores} a ${newVars.numero_trabajadores}`);
    impactedModules.add('SST');
  }

  if (oldVars.clase_riesgo_arl !== newVars.clase_riesgo_arl) {
    changesSummary.push(`Clase de riesgo ARL varió de Riesgo ${oldVars.clase_riesgo_arl} a Riesgo ${newVars.clase_riesgo_arl}`);
    impactedModules.add('SST');
  }

  if (oldVars.numero_sedes !== newVars.numero_sedes) {
    changesSummary.push(`Número de sedes operativas cambió de ${oldVars.numero_sedes} a ${newVars.numero_sedes}`);
    impactedModules.add('SST');
    impactedModules.add('ENVIRONMENTAL');
  }

  if (oldVars.trabajo_alturas !== newVars.trabajo_alturas) {
    changesSummary.push(newVars.trabajo_alturas ? 'Se incorporaron actividades de trabajo en alturas (Res. 4272/21)' : 'Se retiraron actividades de trabajo en alturas');
    impactedModules.add('SST');
  }

  if (oldVars.tiene_vehiculos !== newVars.tiene_vehiculos || oldVars.total_vehiculos !== newVars.total_vehiculos) {
    changesSummary.push(`Operación vial modificada: Flota pasó de ${oldVars.total_vehiculos} a ${newVars.total_vehiculos} vehículos`);
    impactedModules.add('PESV');
  }

  if (oldVars.genera_respel !== newVars.genera_respel || oldVars.respel_kg_mes !== newVars.respel_kg_mes) {
    changesSummary.push(`Generación RESPEL cambió de ${oldVars.respel_kg_mes} kg a ${newVars.respel_kg_mes} kg/mes`);
    impactedModules.add('ENVIRONMENTAL');
  }

  if (oldVars.tiene_vertimientos !== newVars.tiene_vertimientos) {
    changesSummary.push(newVars.tiene_vertimientos ? 'Se identificaron nuevos vertimientos industriales' : 'Cese de vertimientos industriales');
    impactedModules.add('ENVIRONMENTAL');
  }

  return {
    impactedModules: Array.from(impactedModules),
    changesSummary,
    reEvaluationRequired: changesSummary.length > 0
  };
}
