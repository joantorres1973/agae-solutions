export interface NavigationHistoryEntry {
  tab: string;
  sstTargetSubTab?: string | null;
  label?: string;
  timestamp: number;
}

export function getTabLabel(tab: string, sstSubTab?: string | null): string {
  const t = (tab || 'inicio').toLowerCase();

  if (t === 'sst' && sstSubTab) {
    const sstSubLabels: Record<string, string> = {
      POLICY: 'Política y Objetivos (2.1.1 / 2.1.2)',
      EVALUATION: 'Evaluación Inicial (2.1.3)',
      RESPONSIBLE: 'Responsable SST (1.1.1)',
      BUDGET: 'Presupuesto Integrado (1.1.3)',
      COPASST: 'COPASST / Vigía (1.1.6)',
      CCL: 'Comité Convivencia Laboral (1.1.8)',
      HEALTH: 'Salud Ocupacional (3.1)',
      EMERGENCY: 'Plan de Emergencias (5.1.1)',
      TRAINING: 'Plan de Capacitación (1.2.1)',
      ANNUAL_PLAN: 'Plan de Trabajo Anual (2.4.1)',
      ACCOUNTABILITY: 'Rendición de Cuentas (2.3.1)',
      PROCUREMENT: 'Adquisiciones y Contratistas (2.6 / 2.7)',
      CHANGE_MANAGEMENT: 'Gestión del Cambio (2.8.1)',
      AUDIT: 'Auditoría Interna (6.1.1)',
      IMPROVEMENT: 'Mejora Continua & ACPM (7.1)'
    };
    return sstSubLabels[sstSubTab] || 'Seguridad y Salud en el Trabajo';
  }

  const map: Record<string, string> = {
    inicio: 'Panel Principal',
    dashboard: 'Panel Principal',
    'mi-gestion': 'Cronograma y Agenda',
    tasks: 'Cronograma y Agenda',
    gestion: 'Cronograma y Agenda',
    trabajadores: 'Base Maestra de Trabajadores',
    workers: 'Base Maestra de Trabajadores',
    riesgos: 'Matriz de Peligros (GTC 45)',
    hazards: 'Matriz de Peligros (GTC 45)',
    inspecciones: 'Programa de Inspecciones de Seguridad',
    inspections: 'Programa de Inspecciones de Seguridad',
    reportes: 'Reporte de Condiciones e Incidentes',
    reports: 'Reporte de Condiciones e Incidentes',
    acpm: 'Matriz de ACPM',
    acciones: 'Matriz de ACPM',
    documentos: 'Listado Maestro de Documentos',
    documents: 'Listado Maestro de Documentos',
    evidences: 'Listado Maestro de Documentos',
    activos: 'Equipos y Mantenimiento',
    assets: 'Equipos y Mantenimiento',
    capacitacion: 'Programa de Capacitación',
    training: 'Programa de Capacitación',
    indicadores: 'Indicadores del SG-SST',
    indicators: 'Indicadores del SG-SST',
    sst: 'Seguridad y Salud en el Trabajo (SST)',
    ambiental: 'Sistema de Gestión Ambiental',
    environmental: 'Sistema de Gestión Ambiental',
    pesv: 'Seguridad Vial (PESV)',
    iso: 'Sistema Integrado ISO',
    configuracion: 'Configuración Organizacional',
    configuration: 'Configuración Organizacional',
    settings: 'Configuración Organizacional',
    ayuda: 'Ayuda y Soporte',
    help: 'Ayuda y Soporte',
    characterization: 'Perfil de Aplicabilidad SG-SST',
    audits: 'Auditoría Interna del SG-SST'
  };

  return map[t] || 'Módulo AGAE';
}
