import {
  EmergencyDirectoryContact,
  EmergencyManagementGlobalState,
  EmergencyOperationProcedure,
  EmergencyPlanDocument,
  EmergencyPlanSection,
  ThreatVulnerabilityMatrixItem,
  VulnerabilityLevelColor
} from '@/types/emergency-management';
import { PonFlowchartGraph, PonFlowNode, PonRouteCategory } from '@/types/pon-flowchart';
import { buildFlowchartFromExistingPon } from '@/lib/pon-flowchart-builder';

export interface EmergencyPlanSourceData {
  organization: any;
  characterization: any;
  workers: any[];
  hazardsGlobalState: any;
  emergencyState: EmergencyManagementGlobalState;
  assets: any[];
  trainingState: any;
  sstResponsible?: any;
}

export interface EmergencyPlanValidationSummary {
  completenessPercent: number;
  pendingItems: Array<{
    sectionNumber: number;
    sectionTitle: string;
    message: string;
    severity: 'ALTA' | 'MEDIA';
  }>;
  sourcesTrace: Array<{
    module: string;
    recordsCount: number;
    status: 'INTEGRADO' | 'PENDIENTE';
  }>;
}

export const DEFAULT_DIAMOND_COLORS: EmergencyPlanDocument['diamondColors'] = {
  bueno: '#16a34a',   // Verde
  regular: '#eab308', // Amarillo
  malo: '#dc2626',    // Rojo
  bajo: '#16a34a',
  medio: '#f59e0b',
  alto: '#dc2626'
};

function escHtml(s: string | undefined | null): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getSitesList(source: EmergencyPlanSourceData): Array<{ name: string; address?: string; city?: string; workersCount?: number }> {
  const sites = source.characterization?.workCenters || source.characterization?.sites || [];
  if (Array.isArray(sites) && sites.length > 0) {
    return sites.map((s: any, idx: number) => ({
      name: s.name || s.workCenterName || `Sede ${idx + 1}`,
      address: s.address || s.location || source.organization?.address || 'Pendiente de completar',
      city: s.city || source.organization?.city || '',
      workersCount: Number(s.workersCount || s.employeeCount || 0)
    }));
  }
  return [
    {
      name: source.organization?.mainSiteName || 'Sede Principal',
      address: source.organization?.address || source.characterization?.identification?.address || 'Pendiente de completar',
      city: source.organization?.city || source.characterization?.identification?.city || '',
      workersCount: (source.workers || []).filter(w => w.status === 'ACTIVO').length
    }
  ];
}

export function validateEmergencyPlanCompleteness(source: EmergencyPlanSourceData): EmergencyPlanValidationSummary {
  const { emergencyState, workers, assets, trainingState, hazardsGlobalState } = source;
  const sites = getSitesList(source);
  const threats = emergencyState.threats || [];
  const vuln = emergencyState.vulnerabilityMatrix || [];
  const pons = emergencyState.pons || [];
  const brigade = emergencyState.brigadeMembers || [];
  const evac = emergencyState.evacuationPlans || [];
  const directory = emergencyState.emergencyDirectory || [];
  const drills = emergencyState.drills || [];
  const emergencyAssets = (assets || []).filter((a: any) =>
    /extintor|botiqu|camilla|alarma|gabinete|hidrante|emergencia|kit/i.test(`${a.name || ''} ${a.category || ''} ${a.type || ''}`)
  );
  const emergencyResources = emergencyState.resources || [];
  const emergencyTrainings = [
    ...(emergencyState.brigadeTrainings || []),
    ...((trainingState?.planActivities || []).filter((t: any) => /emergencia|brigada|evacuaci|incendio|primeros auxilios|simulacro|pon/i.test(t.topic || '')))
  ];
  const ipervCount = (hazardsGlobalState?.matrices || []).reduce(
    (acc: number, m: any) => acc + (m.rows?.length || 0),
    0
  );

  const pendingItems: EmergencyPlanValidationSummary['pendingItems'] = [];

  if (!source.organization?.name || !source.organization?.nit) {
    pendingItems.push({
      sectionNumber: 1,
      sectionTitle: 'Identificación de la Empresa y Sedes',
      message: 'Falta completar razón social o NIT en Datos de Empresa.',
      severity: 'ALTA'
    });
  }
  if (threats.length === 0) {
    pendingItems.push({
      sectionNumber: 3,
      sectionTitle: 'Identificación y Análisis de Amenazas',
      message: 'No hay amenazas registradas en la Matriz de Amenazas.',
      severity: 'ALTA'
    });
  }
  if (vuln.length === 0) {
    pendingItems.push({
      sectionNumber: 4,
      sectionTitle: 'Análisis de Vulnerabilidad',
      message: 'No hay evaluaciones de vulnerabilidad (rombos) registradas.',
      severity: 'ALTA'
    });
  }
  if (brigade.length === 0) {
    pendingItems.push({
      sectionNumber: 6,
      sectionTitle: 'Brigada de Emergencias',
      message: 'No se han designado integrantes de la Brigada de Emergencias.',
      severity: 'ALTA'
    });
  }
  if (emergencyResources.length === 0 && emergencyAssets.length === 0) {
    pendingItems.push({
      sectionNumber: 7,
      sectionTitle: 'Inventario de Recursos y Equipos',
      message: 'No hay equipos de emergencia registrados en Inventario o Activos.',
      severity: 'MEDIA'
    });
  }
  const threatsWithoutPon = threats.filter(
    t => !pons.some(p => p.threatId === t.id || p.threatCode === t.code || (p.threatRef || '').toLowerCase() === t.name.toLowerCase())
  );
  if (pons.length === 0 || threatsWithoutPon.length > 0) {
    pendingItems.push({
      sectionNumber: 8,
      sectionTitle: 'Procedimientos Operativos Normalizados (PON)',
      message:
        pons.length === 0
          ? 'No existen PON creados en ARMA TU PON.'
          : `${threatsWithoutPon.length} amenaza(s) aún no tienen PON vinculado (${threatsWithoutPon.map(t => t.name).join(', ')}).`,
      severity: 'ALTA'
    });
  }
  if (evac.length === 0) {
    pendingItems.push({
      sectionNumber: 9,
      sectionTitle: 'Plan de Evacuación y Puntos de Encuentro',
      message: 'Falta registrar rutas de evacuación y puntos de encuentro por sede.',
      severity: 'ALTA'
    });
  }
  const sitesMissingDir = sites.filter(s => !directory.some(d => d.siteName.toLowerCase() === s.name.toLowerCase()));
  if (directory.length === 0 || sitesMissingDir.length > 0) {
    pendingItems.push({
      sectionNumber: 10,
      sectionTitle: 'Directorio de Emergencias por Sede',
      message:
        directory.length === 0
          ? 'No hay contactos registrados en el Directorio de Emergencias.'
          : `Faltan contactos en el directorio para: ${sitesMissingDir.map(s => s.name).join(', ')}.`,
      severity: 'ALTA'
    });
  }
  if (emergencyTrainings.length === 0) {
    pendingItems.push({
      sectionNumber: 11,
      sectionTitle: 'Capacitación y Entrenamiento',
      message: 'No se han registrado capacitaciones de brigada o emergencias.',
      severity: 'MEDIA'
    });
  }
  if (drills.length === 0) {
    pendingItems.push({
      sectionNumber: 12,
      sectionTitle: 'Programa de Simulacros y Evaluación',
      message: 'No hay simulacros registrados o programados.',
      severity: 'MEDIA'
    });
  }

  const totalChecks = 10;
  const passedChecks = Math.max(0, totalChecks - pendingItems.length);
  const completenessPercent = Math.round((passedChecks / totalChecks) * 100);

  return {
    completenessPercent,
    pendingItems,
    sourcesTrace: [
      { module: 'Empresa y Sedes', recordsCount: sites.length, status: sites.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Trabajadores Activos', recordsCount: (workers || []).filter(w => w.status === 'ACTIVO').length, status: (workers || []).length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Matriz IPERV', recordsCount: ipervCount, status: ipervCount > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Matriz de Amenazas y Rombos', recordsCount: threats.length, status: threats.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'ARMA TU PON', recordsCount: pons.length, status: pons.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Brigada de Emergencias', recordsCount: brigade.length, status: brigade.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Recursos + Activos SST', recordsCount: emergencyResources.length + emergencyAssets.length, status: emergencyResources.length + emergencyAssets.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Rutas de Evacuación', recordsCount: evac.length, status: evac.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Directorio de Emergencias', recordsCount: directory.length, status: directory.length > 0 ? 'INTEGRADO' : 'PENDIENTE' },
      { module: 'Capacitaciones y Simulacros', recordsCount: emergencyTrainings.length + drills.length, status: emergencyTrainings.length + drills.length > 0 ? 'INTEGRADO' : 'PENDIENTE' }
    ]
  };
}

export function buildEmergencyPlanSections(
  source: EmergencyPlanSourceData,
  existingSections?: EmergencyPlanSection[]
): EmergencyPlanSection[] {
  const { organization, characterization, workers, hazardsGlobalState, emergencyState, assets, trainingState, sstResponsible } = source;
  const sites = getSitesList(source);
  const activeWorkers = (workers || []).filter(w => w.status === 'ACTIVO');
  const threats = emergencyState.threats || [];
  const vuln = emergencyState.vulnerabilityMatrix || [];
  const pons = emergencyState.pons || [];
  const brigade = emergencyState.brigadeMembers || [];
  const evac = emergencyState.evacuationPlans || [];
  const directory = emergencyState.emergencyDirectory || [];
  const drills = emergencyState.drills || [];
  const resources = emergencyState.resources || [];
  const emergencyAssets = (assets || []).filter((a: any) =>
    /extintor|botiqu|camilla|alarma|gabinete|hidrante|emergencia|kit/i.test(`${a.name || ''} ${a.category || ''} ${a.type || ''}`)
  );
  const emergencyTrainings = [
    ...(emergencyState.brigadeTrainings || []),
    ...((trainingState?.planActivities || []).filter((t: any) => /emergencia|brigada|evacuaci|incendio|primeros auxilios|simulacro|pon/i.test(t.topic || '')))
  ];
  const ipervEmergencyRows = (hazardsGlobalState?.matrices || []).flatMap((m: any) =>
    (m.rows || []).filter((r: any) => /incendio|explos|sismo|derrame|fuga|eléctric|altura|químic|emergencia/i.test(`${r.dangerDescription || ''} ${r.dangerCategory || ''}`))
  );

  const companyName = organization?.name || 'Pendiente de completar';
  const companyNit = organization?.nit || 'Pendiente de completar';
  const economicActivity = characterization?.identification?.economicActivity || organization?.sector || 'Pendiente de completar';
  const sstLeaderName = sstResponsible?.fullName || organization?.sstLeaderName || 'Pendiente de completar';
  const legalRepName = organization?.legalRepresentative || characterization?.identification?.legalRepresentative || 'Pendiente de completar';

  const preserveCustom = (num: number, fresh: Omit<EmergencyPlanSection, 'isCustomized'>): EmergencyPlanSection => {
    const prev = existingSections?.find(s => s.number === num);
    if (prev && prev.isCustomized) {
      return {
        ...prev,
        missingFields: fresh.missingFields,
        dataSource: fresh.dataSource
      };
    }
    return { ...fresh, isCustomized: false };
  };

  const sitesSummary = sites
    .map((s, i) => `${i + 1}. ${s.name} — Dirección: ${s.address || 'Pendiente de completar'}${s.city ? ` (${s.city})` : ''} • Trabajadores: ${s.workersCount ?? 'Pendiente'}`)
    .join('\n');

  const threatsMissing = threats.length === 0 ? ['Registrar amenazas en la Matriz de Amenazas'] : [];
  const vulnMissing = vuln.length === 0 ? ['Calificar vulnerabilidad (rombos) para las amenazas registradas'] : [];
  const brigadeMissing = brigade.length === 0 ? ['Registrar integrantes de la Brigada de Emergencias'] : [];
  const resourcesMissing = resources.length + emergencyAssets.length === 0 ? ['Registrar equipos de emergencia en Inventario o Activos'] : [];
  const threatsWithoutPon = threats.filter(
    t => !pons.some(p => p.threatId === t.id || p.threatCode === t.code || (p.threatRef || '').toLowerCase() === t.name.toLowerCase())
  );
  const ponMissing =
    pons.length === 0
      ? ['Crear al menos un PON en ARMA TU PON']
      : threatsWithoutPon.map(t => `Falta PON para amenaza: ${t.name}`);
  const evacMissing = evac.length === 0 ? ['Registrar rutas de evacuación y puntos de encuentro'] : [];
  const dirMissing = directory.length === 0 ? ['Registrar contactos reales en el Directorio de Emergencias'] : [];
  const trainMissing = emergencyTrainings.length === 0 ? ['Registrar capacitaciones de brigada y emergencias'] : [];
  const drillMissing = drills.length === 0 ? ['Programar o registrar simulacro anual'] : [];

  return [
    preserveCustom(1, {
      id: 'sec-1',
      number: 1,
      title: 'Identificación y Caracterización de la Empresa y sus Sedes',
      subtitle: 'Datos generales, actividad económica y centros de trabajo',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 • Res. 0312 de 2019 Estándar 5.1.1',
      dataSource: 'Empresa / Caracterización / Base Maestra',
      missingFields: !organization?.name || !organization?.nit ? ['Completar razón social y NIT'] : [],
      content: `Razón Social: ${companyName}\nNIT: ${companyNit}\nActividad Económica / Sector: ${economicActivity}\nRepresentante Legal: ${legalRepName}\nResponsable SG-SST: ${sstLeaderName}\nTotal Trabajadores Activos Registrados: ${activeWorkers.length}\n\nSedes / Centros de Trabajo:\n${sitesSummary}`
    }),
    preserveCustom(2, {
      id: 'sec-2',
      number: 2,
      title: 'Objetivos, Alcance y Marco Normativo',
      subtitle: 'Propósito institucional, cobertura y sustento legal',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 • Ley 1523 de 2012 • Res. 0312 de 2019',
      dataSource: 'Normatividad SST AGAE',
      missingFields: [],
      content: `OBJETIVO GENERAL:\nEstablecer los lineamientos de prevención, preparación y respuesta ante emergencias de ${companyName} para proteger la vida e integridad de trabajadores, contratistas, visitantes y bienes, garantizando la continuidad operativa.\n\nOBJETIVOS ESPECÍFICOS:\n1. Identificar y valorar las amenazas de origen natural, tecnológico y social por sede.\n2. Evaluar la vulnerabilidad en personas, recursos, sistemas y procesos mediante metodología de rombos.\n3. Operar Procedimientos Operativos Normalizados (PON) vinculados a cada amenaza.\n4. Fortalecer la brigada de emergencias, el inventario de recursos y el programa anual de simulacros.\n\nALCANCE:\nAplica a todas las sedes (${sites.map(s => s.name).join(', ')}), turnos laborales, trabajadores directos, contratistas y visitantes.\n\nMARCO NORMATIVO:\n• Decreto 1072 de 2015, Art. 2.2.4.6.25 (Prevención, preparación y respuesta ante emergencias).\n• Resolución 0312 de 2019 (Estándares 5.1.1, 5.1.2 y 5.1.3).\n• Ley 1523 de 2012 (Gestión del Riesgo de Desastres) y Ley 9 de 1979.\n• Resolución 2400 de 1979 y Resolución 0705 de 2007 (Botiquines).`
    }),
    preserveCustom(3, {
      id: 'sec-3',
      number: 3,
      title: 'Identificación y Análisis de Amenazas',
      subtitle: 'Amenazas naturales, tecnológicas y sociales + articulación IPERV',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 1 • Estándar 5.1.1',
      dataSource: 'Matriz de Amenazas + Matriz IPERV',
      missingFields: threatsMissing,
      content:
        threats.length > 0
          ? `Se han identificado ${threats.length} amenaza(s) en la matriz institucional (articuladas con ${ipervEmergencyRows.length} peligro(s) de emergencia en IPERV):\n\n` +
            threats.map((t, i) => `${i + 1}. [${t.code}] ${t.name} — Origen: ${t.origin} (${t.internalOrExternal}) • Calificación: ${t.rating}\n   Descripción: ${t.description || 'Sin descripción adicional'}\n   Fuente: ${t.sourceOfInformation || 'Análisis técnico SST'}`).join('\n')
          : 'PENDIENTE DE COMPLETAR: No se han registrado amenazas en la Matriz de Amenazas.'
    }),
    preserveCustom(4, {
      id: 'sec-4',
      number: 4,
      title: 'Análisis de Vulnerabilidad y Valoración del Riesgo',
      subtitle: 'Metodología de los 4 Rombos (Amenaza, Personas, Recursos, Sistemas y Procesos)',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 2 • Metodología de Colores (4 Rombos)',
      dataSource: 'Matriz de Vulnerabilidad AGAE',
      missingFields: vulnMissing,
      content:
        `1. ¿QUÉ REPRESENTA CADA COMPONENTE DE LOS 4 ROMBOS?\n` +
        `• Rombo Inferior — AMENAZA (AMN): Representa la probabilidad y frecuencia de ocurrencia del evento peligroso (Posible, Probable o Inminente).\n` +
        `• Rombo Superior — PERSONAS (PER): Evalúa la capacidad de respuesta humana frente a la emergencia.\n` +
        `• Rombo Izquierdo — RECURSOS (REC): Evalúa la disponibilidad y suficiencia de medios físicos y técnicos.\n` +
        `• Rombo Derecho — SISTEMAS Y PROCESOS (SIS): Evalúa la resiliencia operativa e infraestructura de soporte.\n\n` +
        `2. ASPECTOS EVALUADOS EN CADA COMPONENTE:\n` +
        `• Amenaza: Naturaleza (natural, tecnológica o social), antecedentes históricos y nivel de probabilidad.\n` +
        `• Personas: Organización para emergencias, capacitación y entrenamiento, y dotación de brigada/personal.\n` +
        `• Recursos: Materiales de respuesta, edificación e instalaciones, y equipos de control/atención.\n` +
        `• Sistemas y Procesos: Servicios públicos, sistemas alternos de respaldo y capacidad de recuperación.\n\n` +
        `3. CALIFICACIÓN, PUNTUACIONES Y OBTENCIÓN DEL RESULTADO:\n` +
        `• Cada aspecto dentro de Personas, Recursos y Sistemas/Procesos se califica con: 1.0 (Bueno), 0.5 (Regular) o 0.0 (Malo).\n` +
        `• La suma por componente (0.00 a 3.00) determina su color: 2.01 a 3.00 = Verde (Bueno / Baja vulnerabilidad); 1.01 a 2.00 = Amarillo (Regular / Media vulnerabilidad); 0.00 a 1.00 = Rojo (Malo / Alta vulnerabilidad).\n` +
        `• En el rombo de Amenaza: POSIBLE = Verde; PROBABLE = Amarillo; INMINENTE = Rojo.\n\n` +
        `4. SIGNIFICADO DE CADA COLOR E INTERPRETACIÓN DEL NIVEL DE RIESGO FINAL:\n` +
        `• RIESGO ALTO (Rojo): Se obtiene cuando hay 3 o 4 rombos rojos, o 1 a 2 rombos rojos combinados con 2 o 3 rombos amarillos. Requiere intervención y planes de acción inmediatos.\n` +
        `• RIESGO MEDIO (Amarillo/Ámbar): Se obtiene con 1 a 2 rombos rojos acompañados de verdes, o con 2 a 4 rombos amarillos sin rojos. Requiere medidas de control y seguimiento programado.\n` +
        `• RIESGO BAJO (Verde): Se obtiene con 0 rombos rojos y máximo 1 rombo amarillo (3 o 4 rombos verdes). Mantener controles preventivos vigentes.\n\n` +
        (vuln.length > 0
          ? `5. RESULTADOS REALES REGISTRADOS (${vuln.length} amenaza(s) valoradas):\n` +
            vuln
              .map((v, i) => {
                const fmt = (c: string) =>
                  c.includes('VERDE') ? 'Bueno (Verde)' : c.includes('AMARILLO') ? 'Regular (Amarillo)' : 'Malo (Rojo)';
                return `${i + 1}. ${v.threatName} (${v.threatCode}): Amenaza ${v.threatRating} | Personas: ${fmt(v.vulnerabilityPeople)} | Recursos: ${fmt(v.vulnerabilityResources)} | Sistemas y Procesos: ${fmt(v.vulnerabilitySystems)} → Nivel de Riesgo: ${v.overallRiskLevel}`;
              })
              .join('\n')
          : 'PENDIENTE DE COMPLETAR: No existen valoraciones de vulnerabilidad registradas.')
    }),
    preserveCustom(5, {
      id: 'sec-5',
      number: 5,
      title: 'Organización para la Atención de Emergencias y Responsabilidades',
      subtitle: 'Estructura de mando, coordinación SST y roles operativos',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 5',
      dataSource: 'Responsable SST / Brigada / Empresa',
      missingFields: !sstLeaderName || sstLeaderName === 'Pendiente de completar' ? ['Definir Responsable SG-SST'] : [],
      content: `• Comandante de Incidente / Dirección General: ${legalRepName} — Autoriza recursos, activa ayuda externa y lidera continuidad del negocio.\n• Coordinador de Emergencias / SG-SST: ${sstLeaderName} — Coordina el plan, verifica los PON, lidera simulacros y actualiza el expediente.\n• Jefe de Brigada: ${brigade.find(b => b.brigadeRole === 'JEFE_DE_BRIGADA')?.fullName || 'Pendiente de asignar en Brigada'} — Dirige las operaciones de primera respuesta en campo.\n• Trabajadores, Contratistas y Visitantes: Acatar alarmas, seguir rutas de evacuación y reportar al punto de encuentro.`
    }),
    preserveCustom(6, {
      id: 'sec-6',
      number: 6,
      title: 'Brigada de Emergencias y Funciones',
      subtitle: 'Integrantes activos, roles y frente de actuación',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 8 • Res. 0312 Estándar 5.1.2',
      dataSource: 'Módulo Brigada de Emergencias',
      missingFields: brigadeMissing,
      content:
        brigade.length > 0
          ? `Brigada conformada por ${brigade.length} integrante(s) activo(s):\n\n` +
            brigade.map((b, i) => `${i + 1}. ${b.fullName} — Rol: ${b.brigadeRole.replace(/_/g, ' ')} • Sede: ${b.headquarters || 'General'} • Estado: ${b.isActive ? 'Activo' : 'Inactivo'}`).join('\n')
          : 'PENDIENTE DE COMPLETAR: No hay brigadistas registrados en el módulo de Brigada de Emergencias.'
    }),
    preserveCustom(7, {
      id: 'sec-7',
      number: 7,
      title: 'Inventario de Recursos y Equipos Disponibles',
      subtitle: 'Equipos de emergencia registrados e integrados con Activos SST',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 4 • NTC 2885 • Res. 0705/2007',
      dataSource: 'Inventario de Emergencias + Módulo Activos',
      missingFields: resourcesMissing,
      content:
        resources.length + emergencyAssets.length > 0
          ? `Equipos en Inventario de Emergencias (${resources.length}):\n` +
            (resources.length > 0
              ? resources.map((r, i) => `${i + 1}. [${r.code}] ${r.type.replace(/_/g, ' ')} — Ubicación: ${r.location} • Especificación: ${r.technicalSpecs} • Estado: ${r.operationalStatus}`).join('\n')
              : 'Sin registros en inventario directo.') +
            `\n\nEquipos vinculados desde Módulo Activos (${emergencyAssets.length}):\n` +
            (emergencyAssets.length > 0
              ? emergencyAssets.map((a: any, i: number) => `${i + 1}. ${a.name || a.code} — Ubicación: ${a.location || a.site || 'Sede Principal'} • Estado: ${a.status || 'Activo'}`).join('\n')
              : 'Sin equipos de emergencia registrados en Activos.')
          : 'PENDIENTE DE COMPLETAR: No existen equipos de emergencia registrados en Inventario ni en Activos.'
    }),
    preserveCustom(8, {
      id: 'sec-8',
      number: 8,
      title: 'Procedimientos Operativos Normalizados (PON)',
      subtitle: 'Integración directa desde ARMA TU PON (pasos, decisiones SÍ/NO y diagramas de flujo)',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 6',
      dataSource: 'ARMA TU PON (Documentos Aprobados y Vigentes)',
      missingFields: ponMissing,
      content:
        pons.length > 0
          ? `Se integran automáticamente ${pons.length} PON registrado(s) en ARMA TU PON (con su diagrama de flujo vectorial y rutas SÍ/NO en el anexo gráfico de esta sección):\n\n` +
            pons.map((p, i) => `${i + 1}. [${p.code}] ${p.title} — Amenaza: ${p.threatRef} • Versión: ${p.version} • Estado: ${p.status} • Pasos: ${p.steps.length}`).join('\n')
          : 'PENDIENTE DE COMPLETAR: No hay PON creados en ARMA TU PON.'
    }),
    preserveCustom(9, {
      id: 'sec-9',
      number: 9,
      title: 'Plan de Evacuación, Rutas, Salidas y Puntos de Encuentro',
      subtitle: 'Rutas principales, alternas, señalización, alarma y aforo',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 7',
      dataSource: 'Rutas de Evacuación AGAE',
      missingFields: evacMissing,
      content:
        evac.length > 0
          ? evac.map((e, i) => `${i + 1}. Sede: ${e.headquartersOrSite} (${e.areaLocation})\n   Punto de encuentro: ${e.assemblyPointName} (Capacidad: ${e.assemblyPointCapacity} personas / Ocupación prom.: ${e.totalOccupantsAvg})\n   Ruta principal: ${e.primaryRouteDescription}\n   Ruta alterna: ${e.secondaryRouteDescription}\n   Salidas: ${e.emergencyExitsCount} • Alarma: ${e.alarmSystemType.replace(/_/g, ' ')} • Señalización: ${e.signageStatus.replace(/_/g, ' ')}`).join('\n\n')
          : 'PENDIENTE DE COMPLETAR: No hay rutas de evacuación ni puntos de encuentro registrados.'
    }),
    preserveCustom(10, {
      id: 'sec-10',
      number: 10,
      title: 'Directorio de Emergencias por Sede',
      subtitle: 'Contactos internos y externos verificados por el profesional SST',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 9',
      dataSource: 'Directorio de Emergencias Verificado',
      missingFields: dirMissing,
      content:
        directory.length > 0
          ? directory.map((d, i) => `${i + 1}. [${d.siteName}] ${d.category.replace(/_/g, ' ')} — ${d.entityName} • Tel: ${d.phone}${d.alternativePhone ? ` / Alt: ${d.alternativePhone}` : ''}${d.address ? ` • Dir: ${d.address}` : ''} • ${d.verifiedByProfessional ? 'Verificado ✓' : 'Pendiente verificación'}`).join('\n')
          : 'PENDIENTE DE COMPLETAR: No existen contactos registrados en el Directorio de Emergencias.'
    }),
    preserveCustom(11, {
      id: 'sec-11',
      number: 11,
      title: 'Capacitación y Entrenamiento',
      subtitle: 'Formación de brigadistas y socialización al personal',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 8 y 10',
      dataSource: 'Brigada + Módulo Capacitación',
      missingFields: trainMissing,
      content:
        emergencyTrainings.length > 0
          ? emergencyTrainings.map((t: any, i: number) => `${i + 1}. ${t.topic || t.courseName} — Fecha: ${t.date || t.scheduledDate || 'Programada'} • Horas: ${t.hours || t.durationHours || '—'}`).join('\n')
          : 'PENDIENTE DE COMPLETAR: No se han registrado capacitaciones de brigada o emergencias.'
    }),
    preserveCustom(12, {
      id: 'sec-12',
      number: 12,
      title: 'Programa de Simulacros y Evaluación',
      subtitle: 'Planeación anual, tiempos de evacuación y plan de mejora',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 10 • Estándar 5.1.3',
      dataSource: 'Módulo Simulacros AGAE',
      missingFields: drillMissing,
      content:
        drills.length > 0
          ? drills.map((d, i) => `${i + 1}. [${d.consecutive}] Fecha: ${d.drillDate} • Sede: ${d.headquarters} • Escenario: ${d.simulatedScenario}\n   Tiempo de evacuación: ${d.totalEvacuationMinutes} min (Meta: ${d.expectedEvacuationMinutesGoal} min) • Evacuados: ${d.totalPeopleEvacuated} • Calificación global: ${d.overallDrillScore}/100`).join('\n\n')
          : 'PENDIENTE DE COMPLETAR: No hay simulacros registrados o evaluados.'
    }),
    preserveCustom(13, {
      id: 'sec-13',
      number: 13,
      title: 'Inspección y Mantenimiento de Equipos de Emergencia',
      subtitle: 'Frecuencia de inspección, recargas y pruebas hidrostáticas',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 11 • NTC 2885',
      dataSource: 'Inventario de Emergencias / Inspecciones',
      missingFields: resources.length === 0 ? ['Registrar cronograma de inspección de equipos'] : [],
      content:
        resources.length > 0
          ? resources.map((r, i) => `${i + 1}. [${r.code}] ${r.location} — Frecuencia: cada ${r.inspectionFrequencyDays} días • Última inspección: ${r.lastInspectionDate} • Próxima: ${r.nextInspectionDueDate} • Vencimiento/Recarga: ${r.expiryOrHydrotestDate}`).join('\n')
          : 'PENDIENTE DE COMPLETAR: Registre los equipos de emergencia y sus fechas de inspección/recarga.'
    }),
    preserveCustom(14, {
      id: 'sec-14',
      number: 14,
      title: 'Ayuda Mutua y Articulación Externa',
      subtitle: 'Coordinación con organismos de socorro, vecinos industriales y ARL',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 12',
      dataSource: 'Directorio Externo / Organización',
      missingFields: [],
      content: `Cuando la magnitud de la emergencia supere la capacidad de respuesta interna de ${companyName}, el Comandante de Incidente o Coordinador SST activará la cadena de socorro externa registrada en el Directorio de Emergencias por sede (Bomberos, Ambulancias/SEM, Policía, ARL e IPS), suministrando acceso seguro, plano de riesgos e información de sustancias o energías peligrosas presentes.`
    }),
    preserveCustom(15, {
      id: 'sec-15',
      number: 15,
      title: 'Recuperación, Continuidad y Actualización del Plan',
      subtitle: 'Retorno seguro a operaciones, evaluación post-evento y control de cambios',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 13',
      dataSource: 'Sistema de Gestión SST',
      missingFields: [],
      content: `1. Evaluación post-emergencia e inspección estructural/eléctrica antes del reingreso.\n2. Reposición inmediata de extintores, botiquines y elementos utilizados.\n3. Investigación de causas, lecciones aprendidas y actualización de amenazas, vulnerabilidad o PON.\n4. Revisión anual obligatoria del Plan o cada vez que cambien sedes, procesos, amenazas o PON aprobados.`
    }),
    preserveCustom(16, {
      id: 'sec-16',
      number: 16,
      title: 'Control Documental, Trazabilidad de Fuentes y Anexos',
      subtitle: 'Fuentes integradas de AGAE, historial de versiones y anexos vinculados',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 (Conservación documental)',
      dataSource: 'Trazabilidad Integral AGAE',
      missingFields: [],
      content: `Este Plan integra sin duplicación los registros reales de: Empresa/Sedes (${sites.length}), Base Maestra (${activeWorkers.length} activos), IPERV (${ipervEmergencyRows.length} filas relacionadas), Matriz de Amenazas y Vulnerabilidad (${threats.length} amenazas), ARMA TU PON (${pons.length} PON vigentes/borrador), Brigada (${brigade.length}), Inventario/Activos (${resources.length + emergencyAssets.length}), Rutas de Evacuación (${evac.length}), Directorio (${directory.length}), Capacitaciones (${emergencyTrainings.length}) y Simulacros (${drills.length}).`
    })
  ];
}

export function renderVulnerabilityDiamondSvg(
  item: ThreatVulnerabilityMatrixItem,
  colors: EmergencyPlanDocument['diamondColors'] = DEFAULT_DIAMOND_COLORS
): string {
  const mapColor = (c: VulnerabilityLevelColor | string) => {
    const u = String(c || '').toUpperCase();
    if (u.includes('VERDE') || u === 'POSIBLE') return colors.bueno;
    if (u.includes('AMARILLO') || u === 'PROBABLE') return colors.regular;
    if (u.includes('ROJO') || u === 'INMINENTE') return colors.malo;
    return colors.regular;
  };
  const textForBg = (hex: string) => (hex.toLowerCase() === colors.regular.toLowerCase() ? '#0f172a' : '#ffffff');

  const threatColor = mapColor(item.threatRating);
  const peopleColor = mapColor(item.vulnerabilityPeople);
  const resColor = mapColor(item.vulnerabilityResources);
  const sysColor = mapColor(item.vulnerabilitySystems);
  const riskBg =
    item.overallRiskLevel === 'ALTO'
      ? colors.alto
      : item.overallRiskLevel === 'MEDIO'
      ? colors.medio
      : colors.bajo;

  // Classic 4-diamond layout (Top: Personas, Left: Recursos, Right: Sistemas, Bottom: Amenaza)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="132" height="120" viewBox="0 0 132 120" style="display:block;margin:0 auto;">
    <polygon points="66,4 90,28 66,52 42,28" fill="${peopleColor}" stroke="#0f172a" stroke-width="1.6"/>
    <text x="66" y="31" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="800" fill="${textForBg(peopleColor)}">PER</text>
    <polygon points="40,30 64,54 40,78 16,54" fill="${resColor}" stroke="#0f172a" stroke-width="1.6"/>
    <text x="40" y="57" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="800" fill="${textForBg(resColor)}">REC</text>
    <polygon points="92,30 116,54 92,78 68,54" fill="${sysColor}" stroke="#0f172a" stroke-width="1.6"/>
    <text x="92" y="57" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="800" fill="${textForBg(sysColor)}">SIS</text>
    <polygon points="66,56 90,80 66,104 42,80" fill="${threatColor}" stroke="#0f172a" stroke-width="1.6"/>
    <text x="66" y="83" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="800" fill="${textForBg(threatColor)}">AMN</text>
    <rect x="28" y="106" width="76" height="12" rx="5" fill="${riskBg}"/>
    <text x="66" y="114.5" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="800" fill="#ffffff">RIESGO ${escHtml(item.overallRiskLevel)}</text>
  </svg>`;
}

export function renderVulnerabilityLegendHtml(
  colors: EmergencyPlanDocument['diamondColors'] = DEFAULT_DIAMOND_COLORS
): string {
  return `<div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;margin:10px 0;page-break-inside:avoid;">
    <div style="font-weight:900;font-size:10px;color:#0f172a;text-transform:uppercase;margin-bottom:6px;">Leyenda Metodológica de los 4 Rombos</div>
    <table style="width:100%;border-collapse:collapse;font-size:9.5px;">
      <tr>
        <td style="width:34%;padding:4px;vertical-align:top;">
          <div><strong>Ubicación en el Diamante:</strong></div>
          <div>• <strong>PER</strong> (Superior): Personas</div>
          <div>• <strong>REC</strong> (Izquierdo): Recursos</div>
          <div>• <strong>SIS</strong> (Derecho): Sistemas y Procesos</div>
          <div>• <strong>AMN</strong> (Inferior): Amenaza</div>
        </td>
        <td style="width:33%;padding:4px;vertical-align:top;">
          <div><strong>Significado de Colores:</strong></div>
          <div style="margin-top:2px;"><span style="display:inline-block;width:10px;height:10px;background:${colors.bueno};border:1px solid #0f172a;vertical-align:middle;margin-right:4px;"></span><strong>Verde:</strong> Bueno (2.01–3.00) / Amenaza Posible</div>
          <div style="margin-top:2px;"><span style="display:inline-block;width:10px;height:10px;background:${colors.regular};border:1px solid #0f172a;vertical-align:middle;margin-right:4px;"></span><strong>Amarillo:</strong> Regular (1.01–2.00) / Amenaza Probable</div>
          <div style="margin-top:2px;"><span style="display:inline-block;width:10px;height:10px;background:${colors.malo};border:1px solid #0f172a;vertical-align:middle;margin-right:4px;"></span><strong>Rojo:</strong> Malo (0.00–1.00) / Amenaza Inminente</div>
        </td>
        <td style="width:33%;padding:4px;vertical-align:top;">
          <div><strong>Interpretación del Riesgo Final:</strong></div>
          <div style="margin-top:2px;"><span style="display:inline-block;padding:1px 6px;border-radius:4px;background:${colors.alto};color:#fff;font-weight:800;font-size:8.5px;">ALTO</span> 3–4 Rojos o (1–2 Rojos + 2–3 Amarillos)</div>
          <div style="margin-top:2px;"><span style="display:inline-block;padding:1px 6px;border-radius:4px;background:${colors.medio};color:#fff;font-weight:800;font-size:8.5px;">MEDIO</span> 1–2 Rojos (con Verdes) o 2–4 Amarillos</div>
          <div style="margin-top:2px;"><span style="display:inline-block;padding:1px 6px;border-radius:4px;background:${colors.bajo};color:#fff;font-weight:800;font-size:8.5px;">BAJO</span> 0 Rojos y máximo 1 Amarillo</div>
        </td>
      </tr>
    </table>
  </div>`;
}

const ROUTE_COLORS: Record<PonRouteCategory, { fill: string; stroke: string; text: string }> = {
  DETECCION_ALERTA: { fill: '#fef2f2', stroke: '#ef4444', text: '#991b1b' },
  CONTROL: { fill: '#ecfdf5', stroke: '#10b981', text: '#065f46' },
  EVACUACION: { fill: '#fef2f2', stroke: '#dc2626', text: '#991b1b' },
  ATENCION_MEDICA: { fill: '#eff6ff', stroke: '#3b82f6', text: '#1e40af' },
  RECUPERACION: { fill: '#f5f3ff', stroke: '#8b5cf6', text: '#5b21b6' }
};

function wrapSvgLines(text: string, maxChars: number): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export function renderPonFlowchartSvgString(pon: EmergencyOperationProcedure): string {
  const graph: PonFlowchartGraph = pon.flowchart || buildFlowchartFromExistingPon(pon);
  const rawNodes = [...(graph.nodes || [])].sort((a, b) => a.order - b.order);
  if (rawNodes.length === 0) return '';

  const isHoriz = graph.layoutOrientation !== 'VERTICAL';

  const positioned: Array<
    PonFlowNode & {
      cx: number;
      cy: number;
      w: number;
      h: number;
      titleLines: string[];
      descLines: string[];
    }
  > = rawNodes.map((n, idx) => {
    let w = 228;
    let h = 84;
    let titleLines: string[] = [];
    let descLines: string[] = [];

    if (n.type === 'START' || n.type === 'END') {
      const pillTitle = n.type === 'START' ? n.title || 'Inicio' : n.title || 'Fin';
      titleLines = wrapSvgLines(pillTitle, 26);
      w = Math.max(185, Math.min(280, pillTitle.length * 7.5 + 48));
      h = Math.max(46, 20 + titleLines.length * 15);
    } else if (n.type === 'DECISION') {
      titleLines = wrapSvgLines(n.title, 22);
      w = Math.max(205, 185 + Math.max(0, titleLines.length - 2) * 24);
      h = Math.max(110, 48 + titleLines.length * 15);
    } else {
      titleLines = wrapSvgLines(n.title, 28);
      descLines = n.description ? wrapSvgLines(n.description, 32) : [];
      w = 228;
      h = Math.max(82, 24 + titleLines.length * 14 + descLines.length * 12 + 12);
    }

    const defaultCx = isHoriz ? 140 + (idx % 4) * 255 : 280;
    const defaultCy = isHoriz ? 70 + Math.floor(idx / 4) * 165 : 55 + idx * 145;
    const cx = typeof n.x === 'number' ? n.x : defaultCx;
    const cy = typeof n.y === 'number' ? n.y : defaultCy;

    return { ...n, cx, cy, w, h, titleLines, descLines };
  });

  const edges: Array<{ fromId: string; toId: string; branch?: 'SI' | 'NO' }> = [];
  positioned.forEach((n, idx) => {
    if (n.yesTargetId) edges.push({ fromId: n.id, toId: n.yesTargetId, branch: 'SI' });
    if (n.noTargetId) edges.push({ fromId: n.id, toId: n.noTargetId, branch: 'NO' });
    if (n.nextTargetId) edges.push({ fromId: n.id, toId: n.nextTargetId });
    if (!n.yesTargetId && !n.noTargetId && !n.nextTargetId && idx < positioned.length - 1) {
      edges.push({ fromId: n.id, toId: positioned[idx + 1].id });
    }
  });

  const maxX = Math.max(820, ...positioned.map(n => n.cx + n.w / 2 + 60));
  const maxY = Math.max(360, ...positioned.map(n => n.cy + n.h / 2 + 60));

  const edgesSvg = edges
    .map(edge => {
      const from = positioned.find(n => n.id === edge.fromId);
      const to = positioned.find(n => n.id === edge.toId);
      if (!from || !to) return '';
      const x1 = from.cx;
      const y1 = from.cy + from.h / 2;
      const x2 = to.cx;
      const y2 = to.cy - to.h / 2;
      const midY = Math.round((y1 + y2) / 2);
      const stroke = edge.branch === 'SI' ? '#16a34a' : edge.branch === 'NO' ? '#dc2626' : '#475569';
      const label = edge.branch === 'SI' ? 'SÍ' : edge.branch === 'NO' ? 'NO' : '';
      const labelSvg = label
        ? `<rect x="${Math.round((x1 + x2) / 2) - 14}" y="${midY - 9}" width="28" height="16" rx="4" fill="${stroke}"/><text x="${Math.round((x1 + x2) / 2)}" y="${midY + 2.5}" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="700" fill="#ffffff">${escHtml(label)}</text>`
        : '';
      return `<path d="M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="1.8" marker-end="url(#arrow)" />${labelSvg}`;
    })
    .join('');

  const nodesSvg = positioned
    .map(n => {
      const palette = ROUTE_COLORS[n.routeCategory] || ROUTE_COLORS.DETECCION_ALERTA;
      const x = n.cx - n.w / 2;
      const y = n.cy - n.h / 2;
      if (n.type === 'START' || n.type === 'END') {
        return `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.h / 2}" fill="#059669" stroke="#047857" stroke-width="1.8"/>` +
          n.titleLines
            .map(
              (ln, i) =>
                `<text x="${n.cx}" y="${n.cy - ((n.titleLines.length - 1) * 7.5) + i * 15 + 4}" text-anchor="middle" font-family="Arial,sans-serif" font-size="11.5" font-weight="800" fill="#ffffff">${escHtml(ln)}</text>`
            )
            .join('');
      }
      if (n.type === 'DECISION') {
        const pts = `${n.cx},${y} ${n.cx + n.w / 2},${n.cy} ${n.cx},${y + n.h} ${x},${n.cy}`;
        return `<polygon points="${pts}" fill="#fef08a" stroke="#d97706" stroke-width="1.8"/>` +
          n.titleLines
            .map(
              (ln, i) =>
                `<text x="${n.cx}" y="${n.cy - ((n.titleLines.length - 1) * 7) + i * 14 + 4}" text-anchor="middle" font-family="Arial,sans-serif" font-size="10.5" font-weight="800" fill="#78350f">${escHtml(ln)}</text>`
            )
            .join('');
      }
      const titleSvg = n.titleLines
        .map(
          (ln, i) =>
            `<text x="${n.cx}" y="${y + 20 + i * 14}" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="800" fill="${palette.text}">${escHtml(ln)}</text>`
        )
        .join('');
      const descSvg = n.descLines
        .map(
          (ln, i) =>
            `<text x="${n.cx}" y="${y + 22 + n.titleLines.length * 14 + i * 12}" text-anchor="middle" font-family="Arial,sans-serif" font-size="9.5" font-weight="500" fill="#475569">${escHtml(ln)}</text>`
        )
        .join('');
      return `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="12" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="1.6"/>${titleSvg}${descSvg}`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX}" height="${maxY}" viewBox="0 0 ${maxX} ${maxY}" style="max-width:100%;height:auto;display:block;margin:8px auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;">
    <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#475569"/></marker></defs>
    ${edgesSvg}
    ${nodesSvg}
  </svg>`;
}

async function svgStringToPngDataUrl(svgString: string, scale = 2): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (typeof window === 'undefined' || !svgString) return null;
  return new Promise(resolve => {
    try {
      const wMatch = svgString.match(/width="(\d+(?:\.\d+)?)"/);
      const hMatch = svgString.match(/height="(\d+(?:\.\d+)?)"/);
      const w = wMatch ? Math.round(Number(wMatch[1])) : 700;
      const h = hMatch ? Math.round(Number(hMatch[1])) : 320;
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w * scale;
          canvas.height = h * scale;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);
            resolve({ dataUrl: canvas.toDataURL('image/png'), width: w, height: h });
            return;
          }
        } catch {
          // ignore
        }
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

function buildPlanFullHtmlDocument(
  doc: EmergencyPlanDocument,
  source: EmergencyPlanSourceData,
  forWord: boolean,
  wordImages?: {
    diamonds: Record<string, string>;
    flowcharts: Record<string, string>;
  }
): string {
  const { organization, emergencyState } = source;
  const company = organization?.name || 'Empresa';
  const nit = organization?.nit || 'Sin NIT';
  const logoHtml = organization?.logoUrl
    ? `<img src="${escHtml(organization.logoUrl)}" alt="Logo" style="max-height:54px;max-width:140px;object-fit:contain;" />`
    : `<div style="font-weight:900;font-size:16px;color:#0f766e;">AGAE SST</div>`;

  const tocHtml = doc.sections
    .map(
      s => `<tr>
        <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:800;color:#0f766e;width:48px;text-align:center;">${s.number}.</td>
        <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${escHtml(s.title)}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:700;color:#334155;width:72px;"><span class="toc-page" data-sec="${s.number}">${forWord ? `${s.number + 2}` : '—'}</span></td>
      </tr>`
    )
    .join('');

  const badgeForVuln = (c: VulnerabilityLevelColor | string) => {
    const u = String(c || '').toUpperCase();
    const bg = u.includes('VERDE') || u === 'POSIBLE' ? doc.diamondColors.bueno : u.includes('AMARILLO') || u === 'PROBABLE' ? doc.diamondColors.regular : doc.diamondColors.malo;
    const fg = bg.toLowerCase() === doc.diamondColors.regular.toLowerCase() ? '#0f172a' : '#ffffff';
    const label = u.includes('VERDE') ? 'Bueno (Verde)' : u.includes('AMARILLO') ? 'Regular (Amarillo)' : u.includes('ROJO') ? 'Malo (Rojo)' : escHtml(c);
    return `<span style="display:inline-block;padding:2px 7px;border-radius:999px;background:${bg};color:${fg};font-weight:700;font-size:9px;">${label}</span>`;
  };

  const vulnRows = (emergencyState.vulnerabilityMatrix || [])
    .map(
      v => `<tr>
        <td style="border:1px solid #cbd5e1;padding:6px;font-weight:700;">${escHtml(v.threatCode)} — ${escHtml(v.threatName)}<br/><span style="font-weight:400;font-size:9px;color:#475569;">${escHtml(v.threatOrigin)} • Amenaza: <strong>${escHtml(v.threatRating)}</strong></span></td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${badgeForVuln(v.vulnerabilityPeople)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${badgeForVuln(v.vulnerabilityResources)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${badgeForVuln(v.vulnerabilitySystems)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${
          forWord && wordImages?.diamonds[v.id]
            ? `<img src="${wordImages.diamonds[v.id]}" width="120" height="109" alt="Diamante ${escHtml(v.threatName)}" style="display:block;margin:0 auto;" />`
            : renderVulnerabilityDiamondSvg(v, doc.diamondColors)
        }</td>
      </tr>`
    )
    .join('');

  const ponsHtml = (emergencyState.pons || [])
    .map(pon => {
      const stepsRows = (pon.steps || [])
        .map(
          st => `<tr>
            <td style="border:1px solid #cbd5e1;padding:5px;font-weight:700;text-align:center;">${st.actionOrder}</td>
            <td style="border:1px solid #cbd5e1;padding:5px;font-size:9.5px;">${escHtml(st.phase.replace(/_/g, ' '))}</td>
            <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(st.actionTitle)}</strong><br/>${escHtml(st.instruction)}</td>
            <td style="border:1px solid #cbd5e1;padding:5px;font-size:9.5px;">${escHtml(st.responsibleRole)}</td>
          </tr>`
        )
        .join('');
      const flowGraphic =
        forWord && wordImages?.flowcharts[pon.id]
          ? `<p style="text-align:center;margin:8pt 0;"><img src="${wordImages.flowcharts[pon.id]}" style="width:100%;max-width:620px;height:auto;" alt="Diagrama ${escHtml(pon.code)}" /></p>`
          : renderPonFlowchartSvgString(pon);
      return `<div style="margin-top:12px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;page-break-inside:avoid;">
        <div style="font-weight:900;font-size:12px;color:#0f172a;margin-bottom:4px;">${escHtml(pon.code)} — ${escHtml(pon.title)} (Versión ${escHtml(pon.version)} • ${escHtml(pon.status)})</div>
        <div style="font-size:10px;color:#475569;margin-bottom:6px;">Amenaza vinculada: <strong>${escHtml(pon.threatRef)}</strong>${pon.objective ? ` • Objetivo: ${escHtml(pon.objective)}` : ''}</div>
        ${flowGraphic}
        <table style="width:100%;border-collapse:collapse;font-size:10px;margin-top:8px;">
          <thead><tr style="background:#f1f5f9;">
            <th style="border:1px solid #cbd5e1;padding:5px;width:40px;">#</th>
            <th style="border:1px solid #cbd5e1;padding:5px;width:110px;">Fase</th>
            <th style="border:1px solid #cbd5e1;padding:5px;">Actividad / Decisión</th>
            <th style="border:1px solid #cbd5e1;padding:5px;width:130px;">Responsable</th>
          </tr></thead>
          <tbody>${stepsRows}</tbody>
        </table>
      </div>`;
    })
    .join('');

  const dirRows = (emergencyState.emergencyDirectory || [])
    .map(
      (d: EmergencyDirectoryContact) => `<tr>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:700;">${escHtml(d.siteName)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(d.category.replace(/_/g, ' '))}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(d.entityName)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:700;">${escHtml(d.phone)}${d.alternativePhone ? `<br/><span style="font-weight:400;font-size:9px;">Alt: ${escHtml(d.alternativePhone)}</span>` : ''}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-size:9.5px;">${escHtml(d.address || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${d.verifiedByProfessional ? 'Verificado ✓' : 'Pendiente'}</td>
      </tr>`
    )
    .join('');

  const sectionsHtml = doc.sections
    .map(sec => {
      let extraBlock = '';
      if (sec.number === 4) {
        extraBlock = `${renderVulnerabilityLegendHtml(doc.diamondColors)}${
          vulnRows
            ? `<table style="width:100%;border-collapse:collapse;font-size:10px;margin-top:8px;">
          <thead><tr style="background:#0f172a;color:#ffffff;">
            <th style="border:1px solid #0f172a;padding:6px;text-align:left;">Amenaza y Clasificación</th>
            <th style="border:1px solid #0f172a;padding:6px;">Personas</th>
            <th style="border:1px solid #0f172a;padding:6px;">Recursos</th>
            <th style="border:1px solid #0f172a;padding:6px;">Sistemas y Procesos</th>
            <th style="border:1px solid #0f172a;padding:6px;">Diamante de Riesgo</th>
          </tr></thead>
          <tbody>${vulnRows}</tbody>
        </table>`
            : ''
        }`;
      } else if (sec.number === 8 && ponsHtml) {
        extraBlock = ponsHtml;
      } else if (sec.number === 10 && dirRows) {
        extraBlock = `<table style="width:100%;border-collapse:collapse;font-size:10px;margin-top:8px;">
          <thead><tr style="background:#0f766e;color:#ffffff;">
            <th style="border:1px solid #0f766e;padding:5px;">Sede</th>
            <th style="border:1px solid #0f766e;padding:5px;">Categoría</th>
            <th style="border:1px solid #0f766e;padding:5px;">Entidad / Responsable</th>
            <th style="border:1px solid #0f766e;padding:5px;">Teléfono</th>
            <th style="border:1px solid #0f766e;padding:5px;">Dirección</th>
            <th style="border:1px solid #0f766e;padding:5px;">Estado</th>
          </tr></thead>
          <tbody>${dirRows}</tbody>
        </table>`;
      }

      const bodyHtml = forWord
        ? sec.content
            .split('\n')
            .map(line =>
              line.trim()
                ? `<p style="margin:0 0 6pt 0;font-size:10.5pt;line-height:1.45;color:#1e293b;text-align:justify;">${escHtml(line)}</p>`
                : '<p style="margin:0 0 4pt 0;">&nbsp;</p>'
            )
            .join('')
        : `<div style="font-size:10.5px;line-height:1.5;color:#1e293b;white-space:pre-line;text-align:justify;">${escHtml(sec.content)}</div>`;

      return `<div id="plan-sec-${sec.number}" style="margin-bottom:18px;page-break-inside:avoid;">
        <h2 style="font-size:13pt;font-weight:900;color:#0f172a;border-bottom:2px solid #0f766e;padding-bottom:4px;margin:16px 0 8px 0;">
          <a name="plan_sec_${sec.number}"></a>${sec.number}. ${escHtml(sec.title)}
        </h2>
        ${sec.subtitle ? `<p style="font-size:9.5pt;color:#0f766e;font-weight:700;margin:0 0 8pt 0;">${escHtml(sec.subtitle)}</p>` : ''}
        ${bodyHtml}
        ${extraBlock}
        <p style="font-size:8.5pt;color:#64748b;margin:6pt 0 0 0;font-style:italic;">Fuente: ${escHtml(sec.dataSource)} • Base Legal: ${escHtml(sec.legalBasis)}</p>
      </div>`;
    })
    .join('');

  const versionRows = (doc.versionHistory || [])
    .map(
      v => `<tr>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:700;">${escHtml(v.version)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(v.savedAt)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(v.savedBy)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(v.reason)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(v.status)}</td>
      </tr>`
    )
    .join('');

  const wordNs = forWord
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"`
    : `lang="es"`;

  const wordHeadXml = forWord
    ? `<!--[if gte mso 9]><xml>
 <w:WordDocument>
  <w:View>Print</w:View>
  <w:Zoom>100</w:Zoom>
  <w:DoNotOptimizeForBrowser/>
 </w:WordDocument>
</xml><![endif]-->`
    : '';

  const pageBreakHtml = forWord
    ? `<br clear="all" style="page-break-before:always;mso-special-character:line-break;" />`
    : `<div class="page-break"></div>`;

  const coverHtml = forWord
    ? `<table style="width:100%;border:2px solid #0f172a;border-collapse:collapse;background:#ffffff;">
        <tr>
          <td style="padding:20pt 22pt;border-bottom:3px solid #0f766e;">
            <table style="width:100%;border-collapse:collapse;">
              <tr>
                <td style="width:45%;vertical-align:middle;">${logoHtml}</td>
                <td style="width:55%;text-align:right;font-size:9.5pt;color:#475569;vertical-align:middle;">
                  <p style="margin:0;font-weight:900;color:#0f172a;font-size:11.5pt;">${escHtml(company)}</p>
                  <p style="margin:2pt 0 0 0;">NIT: ${escHtml(nit)}</p>
                  <p style="margin:2pt 0 0 0;">Código: ${escHtml(doc.code)} • Versión: ${escHtml(doc.version)}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:110pt 28pt;text-align:center;vertical-align:middle;">
            <p style="margin:0 0 14pt 0;font-size:10pt;font-weight:800;color:#065f46;text-transform:uppercase;">
              SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
            </p>
            <h1 style="font-size:22pt;font-weight:900;color:#0f172a;margin:0 0 14pt 0;text-transform:uppercase;line-height:1.25;">
              ${escHtml(doc.title)}
            </h1>
            <p style="font-size:11pt;color:#334155;margin:0 auto;text-align:center;line-height:1.5;">
              Conforme al Decreto 1072 de 2015, artículo 2.2.4.6.25 y Resolución 0312 de 2019 (Estándares 5.1.1, 5.1.2 y 5.1.3)
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16pt 22pt;">
            <table style="width:100%;border-collapse:collapse;font-size:9.5pt;">
              <tr style="background:#f8fafc;">
                <td style="border:1px solid #cbd5e1;padding:7pt;"><strong>Elaboró:</strong> ${escHtml(doc.preparedBy)}</td>
                <td style="border:1px solid #cbd5e1;padding:7pt;"><strong>Revisó:</strong> ${escHtml(doc.reviewedBy)}</td>
                <td style="border:1px solid #cbd5e1;padding:7pt;"><strong>Aprobó:</strong> ${escHtml(doc.approvedBy)}</td>
              </tr>
              <tr>
                <td style="border:1px solid #cbd5e1;padding:7pt;"><strong>Estado:</strong> ${escHtml(doc.status)}</td>
                <td style="border:1px solid #cbd5e1;padding:7pt;"><strong>Versión vigente:</strong> ${escHtml(doc.version)}</td>
                <td style="border:1px solid #cbd5e1;padding:7pt;"><strong>Última sincronización:</strong> ${escHtml(doc.lastSyncedAt)}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`
    : `<div style="border:2px solid #0f172a;border-radius:10px;padding:28px;min-height:820px;display:flex;flex-direction:column;justify-content:space-between;background:#ffffff;">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0f766e;padding-bottom:16px;">
      ${logoHtml}
      <div style="text-align:right;font-size:10px;color:#475569;">
        <div style="font-weight:900;color:#0f172a;font-size:12px;">${escHtml(company)}</div>
        <div>NIT: ${escHtml(nit)}</div>
        <div>Código: ${escHtml(doc.code)} • Versión: ${escHtml(doc.version)}</div>
      </div>
    </div>

    <div style="text-align:center;padding:40px 10px;">
      <div style="display:inline-block;padding:6px 14px;border-radius:999px;background:#ecfdf5;color:#065f46;font-weight:800;font-size:11px;border:1px solid #a7f3d0;margin-bottom:16px;">
        SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
      </div>
      <h1 style="font-size:24px;font-weight:900;color:#0f172a;margin:0 0 12px 0;text-transform:uppercase;">
        ${escHtml(doc.title)}
      </h1>
      <p style="font-size:13px;color:#334155;max-width:520px;margin:0 auto;">
        Conforme al Decreto 1072 de 2015, artículo 2.2.4.6.25 y Resolución 0312 de 2019 (Estándares 5.1.1, 5.1.2 y 5.1.3)
      </p>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
      <tr style="background:#f8fafc;">
        <td style="border:1px solid #cbd5e1;padding:8px;"><strong>Elaboró:</strong> ${escHtml(doc.preparedBy)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;"><strong>Revisó:</strong> ${escHtml(doc.reviewedBy)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;"><strong>Aprobó:</strong> ${escHtml(doc.approvedBy)}</td>
      </tr>
      <tr>
        <td style="border:1px solid #cbd5e1;padding:8px;"><strong>Estado:</strong> ${escHtml(doc.status)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;"><strong>Versión vigente:</strong> ${escHtml(doc.version)}</td>
        <td style="border:1px solid #cbd5e1;padding:8px;"><strong>Última sincronización:</strong> ${escHtml(doc.lastSyncedAt)}</td>
      </tr>
    </table>
  </div>`;

  return `<!DOCTYPE html>
<html ${wordNs}>
<head>
  <meta charset="UTF-8" />
  <title>${escHtml(doc.code)} - ${escHtml(doc.title)}</title>
  ${wordHeadXml}
  <style>
    @page { size: letter portrait; margin: 20mm 20mm 20mm 20mm; }
    @page Section1 { size: 8.5in 11.0in; margin: 2.0cm 2.0cm 2.0cm 2.0cm; mso-header-margin: 1.0cm; mso-footer-margin: 1.0cm; mso-paper-source: 0; }
    div.Section1 { page: Section1; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; font-size: 10.5pt; }
    p { text-align: justify; }
    .page-break { page-break-before: always; }
    .header-box { width: 100%; border-collapse: collapse; border: 2px solid #0f172a; margin-bottom: 14px; }
    .header-box td { border: 1px solid #0f172a; padding: 6px 10px; vertical-align: middle; }
    @media print {
      .running-footer { position: fixed; bottom: 0; left: 0; right: 0; font-size: 9px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 4px; display: flex; justify-content: space-between; }
    }
  </style>
</head>
<body>
<div class="Section1">
  <!-- PORTADA CORPORATIVA AGAE -->
  ${coverHtml}

  <!-- ÍNDICE AUTOMÁTICO Y CONTROL DE VERSIONES -->
  <div id="toc-section-start">${pageBreakHtml}</div>
  <table class="header-box">
    <tr>
      <td style="width:22%;text-align:center;">${logoHtml}</td>
      <td style="width:53%;text-align:center;">
        <div style="font-size:9px;font-weight:700;color:#64748b;text-transform:uppercase;">${escHtml(company)} • NIT ${escHtml(nit)}</div>
        <div style="font-size:12px;font-weight:900;color:#0f172a;margin-top:2px;">${escHtml(doc.title)}</div>
      </td>
      <td style="width:25%;font-size:9.5px;background:#f8fafc;">
        <div><strong>Código:</strong> ${escHtml(doc.code)}</div>
        <div><strong>Versión:</strong> ${escHtml(doc.version)}</div>
        <div><strong>Estado:</strong> ${escHtml(doc.status)}</div>
      </td>
    </tr>
  </table>

  <h2 style="font-size:14px;font-weight:900;color:#0f172a;border-bottom:2px solid #0f766e;padding-bottom:4px;margin-bottom:10px;">Tabla de Contenido</h2>
  <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:18px;border:1px solid #cbd5e1;">
    <thead><tr style="background:#0f172a;color:#ffffff;">
      <th style="padding:7px 10px;text-align:center;width:48px;">N°</th>
      <th style="padding:7px 10px;text-align:left;">Capítulo</th>
      <th style="padding:7px 10px;text-align:right;width:72px;">Página</th>
    </tr></thead>
    <tbody>${tocHtml}</tbody>
  </table>

  <h2 style="font-size:13px;font-weight:900;color:#0f172a;border-bottom:2px solid #0f766e;padding-bottom:4px;">Control de Versiones y Aprobación</h2>
  <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:20px;">
    <thead><tr style="background:#f1f5f9;">
      <th style="border:1px solid #cbd5e1;padding:5px;">Versión</th>
      <th style="border:1px solid #cbd5e1;padding:5px;">Fecha</th>
      <th style="border:1px solid #cbd5e1;padding:5px;">Responsable</th>
      <th style="border:1px solid #cbd5e1;padding:5px;">Descripción del Cambio</th>
      <th style="border:1px solid #cbd5e1;padding:5px;">Estado</th>
    </tr></thead>
    <tbody>${versionRows || `<tr><td colspan="5" style="border:1px solid #cbd5e1;padding:6px;text-align:center;">Versión inicial ${escHtml(doc.version)}</td></tr>`}</tbody>
  </table>

  <div id="chapters-section-start">${pageBreakHtml}</div>
  ${sectionsHtml}

  <!-- BLOQUE DE FIRMAS -->
  <div style="margin-top:24px;page-break-inside:avoid;border-top:2px solid #0f172a;padding-top:14px;">
    <h3 style="font-size:12px;font-weight:900;margin:0 0 12px 0;">Aprobación Oficial del Plan de Emergencias</h3>
    <table style="width:100%;border-collapse:collapse;font-size:10px;">
      <tr>
        <td style="width:33%;border:1px solid #cbd5e1;padding:12px;vertical-align:bottom;height:75px;">
          <div style="border-top:1px solid #0f172a;padding-top:4px;"><strong>${escHtml(doc.preparedBy)}</strong><br/>Elaboró — Responsable SG-SST</div>
        </td>
        <td style="width:33%;border:1px solid #cbd5e1;padding:12px;vertical-align:bottom;height:75px;">
          <div style="border-top:1px solid #0f172a;padding-top:4px;"><strong>${escHtml(doc.reviewedBy)}</strong><br/>Revisó — Líder de Brigada / COPASST</div>
        </td>
        <td style="width:33%;border:1px solid #cbd5e1;padding:12px;vertical-align:bottom;height:75px;">
          <div style="border-top:1px solid #0f172a;padding-top:4px;"><strong>${escHtml(doc.approvedBy)}</strong><br/>Aprobó — Representante Legal</div>
        </td>
      </tr>
    </table>
  </div>
</div>
</body>
</html>`;
}

export async function exportEmergencyPlanToWord(doc: EmergencyPlanDocument, source: EmergencyPlanSourceData): Promise<void> {
  const diamonds: Record<string, string> = {};
  const flowcharts: Record<string, string> = {};

  for (const v of source.emergencyState.vulnerabilityMatrix || []) {
    const svg = renderVulnerabilityDiamondSvg(v, doc.diamondColors);
    const png = await svgStringToPngDataUrl(svg, 2);
    if (png) diamonds[v.id] = png.dataUrl;
  }
  for (const pon of source.emergencyState.pons || []) {
    const svg = renderPonFlowchartSvgString(pon);
    const png = await svgStringToPngDataUrl(svg, 2);
    if (png) flowcharts[pon.id] = png.dataUrl;
  }

  const html = buildPlanFullHtmlDocument(doc, source, true, { diamonds, flowcharts });
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.code}_${doc.version}_Plan_Emergencias_AGAE.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportEmergencyPlanToPdf(doc: EmergencyPlanDocument, source: EmergencyPlanSourceData): boolean {
  const html = buildPlanFullHtmlDocument(doc, source, false);
  const win = window.open('', '_blank', 'width=1050,height=950');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    try {
      const d = win.document;
      const pageHeightPx = 920; // Letter (279.4mm - 36mm margins = 243.4mm @ 96dpi)
      const tocStart = d.getElementById('toc-section-start');
      const chapStart = d.getElementById('chapters-section-start');
      const tocTop = tocStart ? tocStart.offsetTop : 0;
      const chapTop = chapStart ? chapStart.offsetTop : 0;
      const tocPages = Math.max(1, Math.ceil((chapTop - tocTop) / pageHeightPx));
      const chaptersStartPage = 1 + tocPages + 1;
      d.querySelectorAll('.toc-page').forEach(el => {
        const secNum = el.getAttribute('data-sec');
        const secEl = secNum ? d.getElementById(`plan-sec-${secNum}`) : null;
        if (secEl) {
          const offsetInChapters = Math.max(0, secEl.offsetTop - chapTop);
          const pageNum = chaptersStartPage + Math.floor(offsetInChapters / pageHeightPx);
          el.textContent = String(pageNum);
        }
      });
    } catch {
      // Fallback silencioso
    }
    win.print();
  }, 450);
  return true;
}
