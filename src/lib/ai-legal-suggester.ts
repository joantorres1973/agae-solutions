// =====================================================================
// MOTOR IA DE VIGILANCIA Y RECOMENDACIÓN DE NORMATIVA LEGAL (ESTÁNDAR 2.4.1)
// AGAE SOLUTIONS - Alimentado por Fuentes Oficiales Colombianas:
// MinTrabajo, MinSalud, MinAmbiente, MinTransporte/ANSV, SuperTransporte,
// SUIN-Juriscol, Función Pública (EVA), UGPP, SENA, Secretarías Distritales/Municipales,
// CAR Regionales, UNGRD/IDIGER y Dirección Nacional de Bomberos (DNBC).
// Cubre: SST, Gestión Ambiental, Seguridad Vial (PESV), Recursos Humanos / Laboral
// y Entidades Territoriales / Secretarías.
// =====================================================================

import {
  NormativeLegalType,
  NormativeTopicCategory,
  LegalNormJuridicalStatus
} from '@/types/legal-matrix';
import { Organization } from '@/types';

export type RegulatorySourceCategory =
  | 'MINTRABAJO'
  | 'MINSALUD'
  | 'MINAMBIENTE'
  | 'ANSV'
  | 'RECURSOS_HUMANOS'
  | 'SECRETARIAS_ENTIDADES'
  | 'SECTORIAL_CIIU';

export type RegulatoryDomainArea =
  | 'SST'
  | 'AMBIENTAL'
  | 'VIAL'
  | 'RRHH'
  | 'SECRETARIAS';

export interface OfficialPublicEntitySource {
  id: string;
  acronym: string;
  name: string;
  domain: RegulatoryDomainArea;
  officialUrl: string;
  feedDescription: string;
  status: 'SINCRONIZADO' | 'ACTIVO';
}

export const OFFICIAL_PUBLIC_ENTITIES: OfficialPublicEntitySource[] = [
  {
    id: 'src-mintrabajo',
    acronym: 'MinTrabajo',
    name: 'Ministerio del Trabajo (Dirección de Riesgos Laborales y Relaciones Laborales)',
    domain: 'SST',
    officialUrl: 'https://www.mintrabajo.gov.co/normatividad',
    feedDescription: 'Decretos, Resoluciones y Circulares de SG-SST, Estándares Mínimos, Comités y Derecho Laboral',
    status: 'SINCRONIZADO'
  },
  {
    id: 'src-minsalud',
    acronym: 'MinSalud',
    name: 'Ministerio de Salud y Protección Social',
    domain: 'SST',
    officialUrl: 'https://www.minsalud.gov.co/Normatividad_Nuevo',
    feedDescription: 'Evaluaciones médicas ocupacionales, historias clínicas, bioseguridad, saneamiento e higiene',
    status: 'SINCRONIZADO'
  },
  {
    id: 'src-rrhh-ugpp',
    acronym: 'Congreso / UGPP / SENA',
    name: 'Legislación Laboral, Talento Humano, Seguridad Social (UGPP, SENA, Colpensiones)',
    domain: 'RRHH',
    officialUrl: 'https://www.suin-juriscol.gov.co',
    feedDescription: 'Jornada laboral 42h, desconexión laboral, acoso sexual laboral, reforma pensional y nómina PILA',
    status: 'SINCRONIZADO'
  },
  {
    id: 'src-minambiente',
    acronym: 'MinAmbiente / IDEAM',
    name: 'Ministerio de Ambiente y Desarrollo Sostenible & IDEAM',
    domain: 'AMBIENTAL',
    officialUrl: 'https://www.minambiente.gov.co/normativa/',
    feedDescription: 'PGIRS, código de colores, RESPEL, plásticos de un solo uso, huella de carbono y emisiones',
    status: 'SINCRONIZADO'
  },
  {
    id: 'src-ansv',
    acronym: 'MinTransporte / ANSV / SuperTransporte',
    name: 'Ministerio de Transporte, Agencia Nacional de Seguridad Vial y SuperTransporte',
    domain: 'VIAL',
    officialUrl: 'https://ansv.gov.co/es/normatividad',
    feedDescription: 'Metodología PESV Res. 40595, Ley Julián Esteban, Código Nacional de Tránsito y SISI/MisPESV',
    status: 'SINCRONIZADO'
  },
  {
    id: 'src-secretarias',
    acronym: 'Secretarías / CAR / Bomberos / IDIGER',
    name: 'Secretarías Distritales y Municipales (Salud, Ambiente, Movilidad), CAR y Bomberos DNBC',
    domain: 'SECRETARIAS',
    officialUrl: 'https://www.alcaldiabogota.gov.co/sisjur/',
    feedDescription: 'Concepto sanitario, concepto técnico de bomberos, simulacros distritales y normas ambientales locales',
    status: 'SINCRONIZADO'
  }
];

export interface AiSuggestedNorm {
  id: string;
  normType: NormativeLegalType;
  normNumber: string;
  normYear: string;
  issuingAuthority: string;
  title: string;
  topicCategory: NormativeTopicCategory;
  system: 'SST' | 'PESV' | 'AMBIENTAL' | 'INTEGRADO';
  domainArea?: RegulatoryDomainArea;
  applicableArticles: string;
  specificLegalObligation: string;
  applicabilityReason: string;
  sourceCategory: RegulatorySourceCategory;
  officialSourceUrl: string;
  defaultJuridicalStatus: LegalNormJuridicalStatus;
  defaultResponsibleRole: string;
  defaultControl: string;
  defaultEvidence: string;
  isRecentUpdate?: boolean;
  publishedDate?: string;
}

// =====================================================================
// CATÁLOGO MAESTRO DE NORMATIVIDAD OFICIAL COLOMBIANA (ACTUALIZADO 2026)
// =====================================================================
export const OFFICIAL_REGULATORY_CATALOG: AiSuggestedNorm[] = [
  // ===================================================================
  // I. SEGURIDAD Y SALUD EN EL TRABAJO (MINTRABAJO & MINSALUD)
  // ===================================================================
  {
    id: 'sug-dec-1072',
    normType: 'DECRETO',
    normNumber: '1072',
    normYear: '2015',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Decreto Único Reglamentario del Sector Trabajo (Libro 2, Parte 2, Tít. 4, Cap. 6)',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 2.2.4.6.1 al 2.2.4.6.37',
    specificLegalObligation: 'Diseñar, implementar y evaluar el SG-SST basado en el ciclo PHVA con asignación de recursos, política, plan anual, matriz legal, gestión de peligros y auditoría.',
    applicabilityReason: 'Obligatorio para todos los empleadores públicos y privados y contratantes en Colombia sin importar tamaño o sector.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=72173',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Responsable del SG-SST',
    defaultControl: 'Gestión integral del SG-SST en plataforma AGAE SOLUTIONS y revisión anual por la Alta Dirección.',
    defaultEvidence: 'Política SST firmada, Plan Anual de Trabajo, Rendición de Cuentas y Auditoría.'
  },
  {
    id: 'sug-res-0312',
    normType: 'RESOLUCION',
    normNumber: '0312',
    normYear: '2019',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Estándares Mínimos del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST)',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 37 (Capítulos I, II, III y Tabla de Valores Art. 27)',
    specificLegalObligation: 'Cumplir los estándares mínimos aplicables según número de trabajadores y nivel de riesgo ARL (7, 21 o 60 estándares) y registrar la autoevaluación anual.',
    applicabilityReason: 'Regula la evaluación anual obligatoria de estándares mínimos ante el Ministerio del Trabajo.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/normatividad/resoluciones-2019',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST',
    defaultControl: 'Autoevaluación anual de estándares mínimos, plan de mejoramiento y radicación ministerial.',
    defaultEvidence: 'Formulario de autoevaluación Res. 0312 firmado y plan de mejoramiento.'
  },
  {
    id: 'sug-cir-mintrabajo-2026-01',
    normType: 'CIRCULAR',
    normNumber: 'Directriz Anual FRL',
    normYear: '2026',
    issuingAuthority: 'Ministerio del Trabajo - Fondo de Riesgos Laborales',
    title: 'Verificación y Seguimiento al Registro Anual de Autoevaluación de Estándares Mínimos SG-SST y Planes de Mejora 2026',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Resolución 0312 de 2019 Art. 27 y 28',
    specificLegalObligation: 'Mantener radicado el reporte anual de autoevaluación de estándares mínimos del SG-SST y el plan de mejoramiento anual firmado por el Representante Legal y el Responsable con Licencia SST.',
    applicabilityReason: 'Vigilancia e inspección preventiva del Ministerio del Trabajo y Direcciones Territoriales.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.fondoriesgoslaborales.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST',
    defaultControl: 'Autoevaluación anual calificada y plan de mejoramiento en ejecución.',
    defaultEvidence: 'Constancia de registro en portal FRL y tabla de valores firmada.',
    isRecentUpdate: true,
    publishedDate: '2026-01-30'
  },
  {
    id: 'sug-cir-jornada-42h-2026',
    normType: 'CIRCULAR',
    normNumber: '0042 (Aplicación Ley 2101)',
    normYear: '2026',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Implementación Obligatoria de la Jornada Laboral Máxima de 42 Horas Semanales a partir del 15 de Julio de 2026',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 6 Ley 2101 de 2021 y Art. 161 CST',
    specificLegalObligation: 'Adoptar la reducción definitiva de la jornada laboral máxima legal a 42 horas semanales desde el 15 de julio de 2026, sin disminución salarial ni afectación de derechos adquiridos.',
    applicabilityReason: 'Obligatoria para el 100% de empleadores del sector privado en Colombia en la vigencia 2026.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/normatividad',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Representante Legal',
    defaultControl: 'Ajuste de turnos a 42 horas semanales, parametrización de nómina y actualización del Reglamento Interno.',
    defaultEvidence: 'Comunicado oficial de horario laboral 42h y planillas de programación de turnos.',
    isRecentUpdate: true,
    publishedDate: '2026-07-15'
  },
  {
    id: 'sug-cir-0093-2025',
    normType: 'CIRCULAR',
    normNumber: '0093',
    normYear: '2025',
    issuingAuthority: 'Ministerio del Trabajo - Dirección de Riesgos Laborales',
    title: 'Directrices para el Registro Anual de Autoevaluación de Estándares Mínimos y Planes de Mejoramiento del SG-SST',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Numerales 1 al 6',
    specificLegalObligation: 'Registrar anualmente en el aplicativo oficial del Fondo de Riesgos Laborales del Ministerio del Trabajo la autoevaluación de estándares mínimos y el plan de mejoramiento.',
    applicabilityReason: 'Exigible a todas las empresas y contratantes sujetos a la Resolución 0312 de 2019.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.fondoriesgoslaborales.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Representante Legal',
    defaultControl: 'Cargue anual del reporte de autoevaluación y copia enviada a la ARL.',
    defaultEvidence: 'Certificado de radicación de autoevaluación en plataforma del Ministerio del Trabajo.',
    isRecentUpdate: true,
    publishedDate: '2025-11-10'
  },
  {
    id: 'sug-res-3461',
    normType: 'RESOLUCION',
    normNumber: '3461',
    normYear: '2025',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Nuevo Régimen y Protocolos para Comités de Convivencia Laboral y Prevención del Acoso Laboral',
    topicCategory: 'COMITES_SST',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 28',
    specificLegalObligation: 'Conformar el Comité de Convivencia Laboral (CCL), adoptar protocolos confidenciales de recepción y trámite de quejas de acoso laboral y sesionar trimestralmente.',
    applicabilityReason: 'Derogó la Resolución 652 y 1356 de 2012; de obligatorio cumplimiento para todo empleador público y privado.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/normatividad/resoluciones',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Comité de Convivencia Laboral & Talento Humano',
    defaultControl: 'Sesiones trimestrales ordinarias, canal confidencial de quejas y custodia reservada.',
    defaultEvidence: 'Acta de conformación del CCL bajo Res. 3461/2025, actas trimestrales y protocolo interno.',
    isRecentUpdate: true,
    publishedDate: '2025-07-15'
  },
  {
    id: 'sug-dec-1346-2024',
    normType: 'DECRETO',
    normNumber: '1346',
    normYear: '2024',
    issuingAuthority: 'Ministerio del Trabajo & Ministerio de Salud',
    title: 'Actualización de la Tabla de Enfermedades Laborales en Colombia y Agentes Etiológicos Ocupacionales',
    topicCategory: 'MEDICINA_PREVENTIVA',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 5 y Anexo Técnico (Enfermedades Directas y Grupos Clínicos)',
    specificLegalObligation: 'Actualizar los Programas de Vigilancia Epidemiológica (PVE), el profesiograma y la matriz de peligros considerando los nuevos agentes etiológicos y patologías laborales reconocidas.',
    applicabilityReason: 'Aplica a todos los empleadores para la prevención, calificación y reporte de enfermedades laborales ante EPS y ARL.',
    sourceCategory: 'MINSALUD',
    officialSourceUrl: 'https://www.suin-juriscol.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Médico Laboral',
    defaultControl: 'Ajuste de profesiograma, exámenes médicos periódicos y vigilancia epidemiológica.',
    defaultEvidence: 'Profesiograma actualizado y reportes de seguimiento médico ocupacional.',
    isRecentUpdate: true,
    publishedDate: '2024-11-05'
  },
  {
    id: 'sug-res-1857-2024',
    normType: 'RESOLUCION',
    normNumber: '1857',
    normYear: '2024',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Lineamientos de Seguridad y Salud en el Trabajo para Riesgo Eléctrico y Articulación con el RETIE',
    topicCategory: 'RIESGOS_ESPECIFICOS',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 22',
    specificLegalObligation: 'Implementar procedimientos de bloqueo y etiquetado (LOTO), distancias de seguridad, EPP dieléctrico certificado y habilitación de personal que intervenga instalaciones eléctricas.',
    applicabilityReason: 'Aplica a toda organización donde se realicen mantenimientos locativos, tableros eléctricos, subestaciones o redes.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/normatividad',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Jefe de Mantenimiento & Responsable SG-SST',
    defaultControl: 'Programa de seguridad eléctrica, permisos de trabajo eléctrico y verificación de matrícula CONTE/COPNIA.',
    defaultEvidence: 'Permisos de trabajo con energías peligrosas, matrículas profesionales e inspección de tableros.',
    isRecentUpdate: true,
    publishedDate: '2024-08-19'
  },
  {
    id: 'sug-res-3050-2022',
    normType: 'RESOLUCION',
    normNumber: '3050',
    normYear: '2022',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Manual de Procedimientos del Programa de Rehabilitación Integral para la Reincorporación Laboral y Ocupacional',
    topicCategory: 'MEDICINA_PREVENTIVA',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 10 y Anexo Técnico',
    specificLegalObligation: 'Implementar el procedimiento de reintegro, reubicación y reconversión laboral de trabajadores con restricciones médicas, secuelas de ATEL o incapacidades prolongadas.',
    applicabilityReason: 'Obligatorio para todos los empleadores públicos y privados en articulación con las ARL y EPS.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/normatividad/resoluciones-2022',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Talento Humano & Responsable SG-SST',
    defaultControl: 'Seguimiento a casos con recomendaciones médicas y actas de reubicación o adaptación de puesto.',
    defaultEvidence: 'Actas de seguimiento a restricciones médicas y estudio de puesto de trabajo.'
  },
  {
    id: 'sug-ley-1562',
    normType: 'LEY',
    normNumber: '1562',
    normYear: '2012',
    issuingAuthority: 'Congreso de la República / MinTrabajo',
    title: 'Modificación del Sistema General de Riesgos Laborales y Disposiciones en Salud Ocupacional',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 13',
    specificLegalObligation: 'Afiliación y cotización obligatoria al Sistema General de Riesgos Laborales para trabajadores dependientes y contratistas independientes.',
    applicabilityReason: 'Garantiza la cobertura prestacional y asistencial de la ARL para todo el personal.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=48365',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Talento Humano & Nómina',
    defaultControl: 'Verificación mensual de planillas PILA y afiliación previa al inicio de labores.',
    defaultEvidence: 'Comprobantes de pago PILA y certificados de afiliación a la ARL.'
  },
  {
    id: 'sug-res-2013',
    normType: 'RESOLUCION',
    normNumber: '2013',
    normYear: '1986',
    issuingAuthority: 'Ministerio de Trabajo y MinSalud',
    title: 'Reglamentación de la Organización y Funcionamiento del COPASST / Vigía de SST',
    topicCategory: 'COMITES_SST',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 18',
    specificLegalObligation: 'Conformar el Comité Paritario de Seguridad y Salud en el Trabajo (10 o más trabajadores) o designar Vigía de SST (menos de 10 trabajadores) y sesionar mensualmente.',
    applicabilityReason: 'Exigible a todo empleador en Colombia según su número de trabajadores.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.minsalud.gov.co/Normatividad_Nuevo/RESOLUCI%C3%93N%202013%20DE%201986.pdf',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Representante Legal & Presidente COPASST',
    defaultControl: 'Reuniones ordinarias mensuales (12 al año), inspecciones e investigación de ATEL.',
    defaultEvidence: 'Acta de convocatoria, elección, conformación y 12 actas mensuales firmadas.'
  },
  {
    id: 'sug-res-2764',
    normType: 'RESOLUCION',
    normNumber: '2764',
    normYear: '2022',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Adopción de la Batería de Instrumentos para la Evaluación de Factores de Riesgo Psicosocial y Guías Técnicas',
    topicCategory: 'RIESGOS_ESPECIFICOS',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 14',
    specificLegalObligation: 'Evaluar periódicamente los factores de riesgo psicosocial intralaboral, extralaboral y estrés mediante profesional en psicología con posgrado y licencia vigente en SST.',
    applicabilityReason: 'Obligatoria para todas las empresas en Colombia (anual si el riesgo es alto o cada 2 años si es medio/bajo).',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/documents/20147/632360/Resolucion+2764+de+2022.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Talento Humano & Psicólogo Especialista SST',
    defaultControl: 'Aplicación de la batería oficial, custodia bajo reserva y Programa de Vigilancia Psicosocial.',
    defaultEvidence: 'Informe diagnóstico general de riesgo psicosocial y actas de intervención.'
  },
  {
    id: 'sug-res-1401',
    normType: 'RESOLUCION',
    normNumber: '1401',
    normYear: '2007',
    issuingAuthority: 'Ministerio de la Protección Social',
    title: 'Reglamentación de la Investigación de Incidentes y Accidentes de Trabajo (ATEL)',
    topicCategory: 'SST_GENERAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 15',
    specificLegalObligation: 'Conformar el equipo investigador e investigar todos los incidentes y accidentes de trabajo dentro de los quince (15) días calendario siguientes a su ocurrencia.',
    applicabilityReason: 'Obligatoria para todos los empleadores públicos y privados y contratantes de personal.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/DE/DIJ/resolucion-1401-2007.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Equipo Investigador',
    defaultControl: 'Reporte FURAT dentro de los 2 días hábiles e investigación causal dentro de los 15 días.',
    defaultEvidence: 'FURAT radicado, informe de investigación firmado y plan de acción ACPM.'
  },
  {
    id: 'sug-res-2346',
    normType: 'RESOLUCION',
    normNumber: '2346',
    normYear: '2007',
    issuingAuthority: 'Ministerio de la Protección Social (MinSalud)',
    title: 'Regulación de Evaluaciones Médicas Ocupacionales y Manejo de Historias Clínicas Ocupacionales',
    topicCategory: 'MEDICINA_PREVENTIVA',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 19',
    specificLegalObligation: 'Practicar evaluaciones médicas ocupacionales de ingreso, periódicas, de retiro y por reubicación con base en el profesiograma, garantizando reserva de la historia clínica.',
    applicabilityReason: 'Obligatorio para todo empleador que vincule trabajadores en territorio nacional.',
    sourceCategory: 'MINSALUD',
    officialSourceUrl: 'https://www.minsalud.gov.co/Normatividad_Nuevo/RESOLUCI%C3%93N%202346%20DE%202007.pdf',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Responsable del SG-SST & IPS Ocupacional',
    defaultControl: 'Profesiograma institucional vigente y archivo de certificados de aptitud médica por 20 años.',
    defaultEvidence: 'Profesiograma aprobado, conceptos médicos de aptitud y seguimiento a recomendaciones.'
  },
  {
    id: 'sug-res-1918',
    normType: 'RESOLUCION',
    normNumber: '1918',
    normYear: '2009',
    issuingAuthority: 'Ministerio de la Protección Social (MinSalud)',
    title: 'Custodia y Reserva Legal de las Historias Clínicas Ocupacionales y Costo de Evaluaciones Médicas',
    topicCategory: 'MEDICINA_PREVENTIVA',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 5',
    specificLegalObligation: 'Asumir el 100% del costo de las evaluaciones médicas ocupacionales y garantizar que las historias clínicas queden bajo custodia exclusiva de la IPS o médico especialista SST.',
    applicabilityReason: 'Protege la reserva médica constitucional en todas las empresas.',
    sourceCategory: 'MINSALUD',
    officialSourceUrl: 'https://www.minsalud.gov.co/Normatividad_Nuevo/RESOLUCI%C3%93N%201918%20DE%202009.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Talento Humano & Proveedor IPS',
    defaultControl: 'Certificación de custodia de historias clínicas emitida por la IPS contratada.',
    defaultEvidence: 'Contrato o convenio con IPS con licencia en SST y certificados de aptitud.'
  },
  {
    id: 'sug-res-2400',
    normType: 'RESOLUCION',
    normNumber: '2400',
    normYear: '1979',
    issuingAuthority: 'Ministerio de Trabajo y Seguridad Social',
    title: 'Estatuto General de Higiene y Seguridad Industrial en los Establecimientos de Trabajo',
    topicCategory: 'SEGURIDAD_INDUSTRIAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 38, 170 al 220 (Instalaciones, Orden y Aseo, EPP, Incendios)',
    specificLegalObligation: 'Mantener condiciones seguras de orden, limpieza, iluminación, ventilación, servicios sanitarios, salidas de evacuación y suministro gratuito de EPP.',
    applicabilityReason: 'Estatuto transversal para todas las instalaciones administrativas, educativas, comerciales e industriales.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=5356',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Responsable del SG-SST & Operaciones',
    defaultControl: 'Inspecciones locativas periódicas, dotación de EPP y mantenimiento preventivo.',
    defaultEvidence: 'Formatos de inspección de seguridad locativa y planillas de entrega de EPP.'
  },
  {
    id: 'sug-ley-9-1979',
    normType: 'LEY',
    normNumber: '9',
    normYear: '1979',
    issuingAuthority: 'Congreso de la República / MinSalud',
    title: 'Código Sanitario Nacional - Normas para Preservar, Conservar y Mejorar la Salud en los Lugares de Trabajo',
    topicCategory: 'MEDICINA_PREVENTIVA',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Título III (Salud Ocupacional): Art. 80 al 154',
    specificLegalObligation: 'Garantizar agua potable para consumo humano, baterías sanitarias suficientes por género, control de plagas y saneamiento básico.',
    applicabilityReason: 'Exigible a todo establecimiento abierto o cerrado con presencia de trabajadores o público.',
    sourceCategory: 'MINSALUD',
    officialSourceUrl: 'https://www.minsalud.gov.co/Normatividad_Nuevo/LEY%200009%20DE%201979.pdf',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Responsable del SG-SST & Servicios Generales',
    defaultControl: 'Plan de saneamiento básico, limpieza de tanques y control integrado de plagas.',
    defaultEvidence: 'Certificados de fumigación, lavado de tanques de agua e inspecciones sanitarias.'
  },
  {
    id: 'sug-ley-1523',
    normType: 'LEY',
    normNumber: '1523',
    normYear: '2012',
    issuingAuthority: 'Congreso de la República / UNGRD',
    title: 'Política Nacional de Gestión del Riesgo de Desastres y Sistema Nacional de Gestión del Riesgo',
    topicCategory: 'EMERGENCIAS_BRIGADA',
    system: 'INTEGRADO',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 42',
    specificLegalObligation: 'Formular e implementar el Plan de Prevención, Preparación y Respuesta ante Emergencias con análisis de amenazas y vulnerabilidad, brigada capacitada y simulacros.',
    applicabilityReason: 'Obligatorio para todas las entidades públicas y privadas en territorio colombiano.',
    sourceCategory: 'MINTRABAJO',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=47141',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Líder de Brigada',
    defaultControl: 'Plan de emergencias actualizado, conformación de brigada y simulacro mínimo anual.',
    defaultEvidence: 'Documento Plan de Emergencias, planos de evacuación y actas de simulacro.'
  },

  // ===================================================================
  // II. RECURSOS HUMANOS, DERECHO LABORAL Y TALENTO HUMANO (NUEVO)
  // ===================================================================
  {
    id: 'sug-ley-2101-2021',
    normType: 'LEY',
    normNumber: '2101',
    normYear: '2021',
    issuingAuthority: 'Congreso de la República / Ministerio del Trabajo',
    title: 'Reducción Gradual de la Jornada Laboral Semanal Máxima (44 horas en 2025 y 42 horas en Julio de 2026)',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 6 (Modifica el Art. 161 del Código Sustantivo del Trabajo)',
    specificLegalObligation: 'Reducir la jornada máxima legal a 44 horas semanales desde el 15 de julio de 2025 y a 42 horas semanales desde el 15 de julio de 2026, sin disminuir el salario ni afectar los derechos adquiridos de los trabajadores.',
    applicabilityReason: 'Obligatoria para el 100% de empleadores del sector privado en Colombia con personal bajo contrato de trabajo.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=166506',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Representante Legal',
    defaultControl: 'Actualización del Reglamento Interno de Trabajo, parametrización de valor hora en nómina y ajuste de turnos.',
    defaultEvidence: 'Comunicado oficial de horario laboral, otrosíes o Reglamento Interno actualizado y planillas de turnos.'
  },
  {
    id: 'sug-ley-2365-2024',
    normType: 'LEY',
    normNumber: '2365',
    normYear: '2024',
    issuingAuthority: 'Congreso de la República / Ministerio del Trabajo',
    title: 'Medidas de Prevención, Protección y Sanción del Acoso Sexual en el Ámbito Laboral y Educativo',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 21 (Especialmente Art. 11: Obligaciones de los Empleadores y Contratantes)',
    specificLegalObligation: 'Crear e implementar una Política Interna de Prevención del Acoso Sexual Laboral, rutas de atención inmediata, garantías de no retaliación (fuero de 6 meses), capacitación obligatoria y articulación con la ARL.',
    applicabilityReason: 'Obligatoria para todas las empresas, contratantes e instituciones educativas públicas y privadas.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=242215',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Comité de Convivencia',
    defaultControl: 'Adopción del Protocolo de Prevención de Acoso Sexual, inclusión en el Reglamento Interno de Trabajo y socialización.',
    defaultEvidence: 'Política y Protocolo contra el Acoso Sexual firmado, registros de capacitación y canal confidencial.',
    isRecentUpdate: true,
    publishedDate: '2024-06-20'
  },
  {
    id: 'sug-ley-2191-2022',
    normType: 'LEY',
    normNumber: '2191',
    normYear: '2022',
    issuingAuthority: 'Congreso de la República / Ministerio del Trabajo',
    title: 'Ley de Desconexión Laboral - Garantía del Descanso y Conciliación de la Vida Personal y Familiar',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 8',
    specificLegalObligation: 'Adoptar y publicar una Política Interna de Desconexión Laboral que reglamente el derecho de los trabajadores a no ser contactados por fuera de la jornada laboral, en vacaciones o licencias.',
    applicabilityReason: 'Obligatoria para todos los empleadores públicos y privados como medida de prevención del riesgo psicosocial y acoso laboral.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=175606',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Responsable SG-SST',
    defaultControl: 'Política de Desconexión Laboral formalizada, lineamientos sobre correos/mensajería fuera de horario y mecanismo de quejas.',
    defaultEvidence: 'Documento Política de Desconexión Laboral firmado y acta de divulgación al personal.'
  },
  {
    id: 'sug-ley-2381-2024',
    normType: 'LEY',
    normNumber: '2381',
    normYear: '2024',
    issuingAuthority: 'Congreso de la República / MinTrabajo / Colpensiones',
    title: 'Sistema de Protección Social Integral para la Vejez, Invalidez y Muerte de Origen Común',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 95 (Obligaciones del Empleador y Contratante en Cotización PILA)',
    specificLegalObligation: 'Efectuar la retención y pago de aportes pensionales en la planilla PILA conforme a las reglas de cotización vigentes y orientar a los trabajadores sobre su régimen de transición y selección de ACCAI.',
    applicabilityReason: 'Aplica a todas las áreas de Recursos Humanos y Nómina que liquidan seguridad social en Colombia.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=243440',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Nómina',
    defaultControl: 'Parametrización de nómina y operador PILA, y verificación de afiliaciones pensionales.',
    defaultEvidence: 'Planillas integradas de liquidación de aportes (PILA) y soportes de afiliación.',
    isRecentUpdate: true,
    publishedDate: '2024-07-16'
  },
  {
    id: 'sug-ley-2088-2021',
    normType: 'LEY',
    normNumber: '2088',
    normYear: '2021',
    issuingAuthority: 'Congreso de la República / Ministerio del Trabajo',
    title: 'Regulación del Trabajo en Casa, Trabajo Remoto (Ley 2121/2021) y Teletrabajo (Decreto 1227/2022)',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 15 y Decreto 1227 de 2022',
    specificLegalObligation: 'Reportar a la ARL los trabajadores en modalidad de teletrabajo o trabajo en casa, verificar condiciones ergonómicas y locativas del puesto de trabajo y reconocer el auxilio de conectividad digital cuando aplique.',
    applicabilityReason: 'Aplica a toda organización con personal administrativo, docente o técnico que labore total o parcialmente fuera de la sede.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=162970',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Responsable SG-SST',
    defaultControl: 'Acuerdos de teletrabajo/trabajo en casa, reporte a la ARL y lista de chequeo ergonómica domiciliaria.',
    defaultEvidence: 'Acuerdos firmados, reporte de novedad a la ARL e inspección de puesto de trabajo en casa.'
  },
  {
    id: 'sug-ley-2114-2021',
    normType: 'LEY',
    normNumber: '2114',
    normYear: '2021',
    issuingAuthority: 'Congreso de la República / Ministerio del Trabajo',
    title: 'Ampliación de la Licencia de Paternidad, Licencia Parental Compartida, Flexible y Fuero Paterno (Ley 2141/2021)',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 5 (Modifica el Art. 236 del Código Sustantivo del Trabajo)',
    specificLegalObligation: 'Otorgar licencia remunerada de paternidad de 2 semanas, permitir acuerdos de licencia parental compartida o flexible, respetar el fuero de paternidad y prohibir exigir pruebas de embarazo en procesos de selección.',
    applicabilityReason: 'Obligatoria para los procesos de selección, contratación y administración de personal de toda empresa.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=167869',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Selección',
    defaultControl: 'Procedimiento de selección libre de discriminación y trámite de licencias ante EPS.',
    defaultEvidence: 'Formatos de selección sin exigencia de prueba de embarazo y soportes de licencias otorgadas.'
  },
  {
    id: 'sug-ley-2306-2023',
    normType: 'LEY',
    normNumber: '2306',
    normYear: '2023',
    issuingAuthority: 'Congreso de la República / MinSalud / MinTrabajo',
    title: 'Protección a la Maternidad, Salas Amigas de la Familia Lactante y Descansos Remunerados de Lactancia',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 1 al 7 (Modifica el Art. 238 del Código Sustantivo del Trabajo y Ley 1823 de 2017)',
    specificLegalObligation: 'Garantizar dos descansos diarios remunerados de 30 minutos para lactancia materna durante los primeros 6 meses y uno hasta los 2 años de edad; adecuar Sala Amiga de la Familia Lactante según número de trabajadoras.',
    applicabilityReason: 'Obligatoria para todos los empleadores públicos y privados en Colombia.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=214875',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Dirección de Recursos Humanos & Bienestar Laboral',
    defaultControl: 'Espacio higiénico y privado para extracción y conservación de leche materna y permisos remunerados.',
    defaultEvidence: 'Registro de adecuación de espacio de lactancia y control de permisos de lactancia.'
  },
  {
    id: 'sug-cst-rit-104',
    normType: 'DECRETO_LEY',
    normNumber: '2663 (CST Art. 104-125)',
    normYear: '1950',
    issuingAuthority: 'Congreso de la República / Ministerio del Trabajo',
    title: 'Código Sustantivo del Trabajo - Obligación de Adoptar y Publicar el Reglamento Interno de Trabajo (RIT)',
    topicCategory: 'RECURSOS_HUMANOS_LABORAL',
    system: 'SST',
    domainArea: 'RRHH',
    applicableArticles: 'Art. 104 al 125 (Modificado por Ley 1429 de 2010)',
    specificLegalObligation: 'Elaborar, actualizar y publicar en dos lugares visibles del centro de trabajo (o medio digital institucional) el Reglamento Interno de Trabajo con escala de faltas, debido proceso disciplinario y capítulos de convivencia y SST.',
    applicabilityReason: 'Obligatorio para empresas comerciales con más de 5 trabajadores, industriales con más de 10 o agrícolas con más de 20.',
    sourceCategory: 'RECURSOS_HUMANOS',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=33104',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Representante Legal & Recursos Humanos',
    defaultControl: 'Reglamento Interno de Trabajo actualizado con Ley 2101/2021, Ley 2365/2024 y Res. 3461/2025.',
    defaultEvidence: 'Reglamento Interno de Trabajo vigente y acta de publicación y socialización.'
  },

  // ===================================================================
  // III. GESTIÓN AMBIENTAL (MINAMBIENTE, IDEAM & AUTORIDADES AMBIENTALES)
  // ===================================================================
  {
    id: 'sug-dec-1076',
    normType: 'DECRETO',
    normNumber: '1076',
    normYear: '2015',
    issuingAuthority: 'Ministerio de Ambiente y Desarrollo Sostenible',
    title: 'Decreto Único Reglamentario del Sector Ambiente y Desarrollo Sostenible',
    topicCategory: 'GESTION_AMBIENTAL',
    system: 'AMBIENTAL',
    domainArea: 'AMBIENTAL',
    applicableArticles: 'Libro 2, Parte 2, Títulos 2 y 6: Gestión Integral de Residuos y Uso Eficiente de Recursos',
    specificLegalObligation: 'Prevenir y mitigar impactos ambientales, gestionar integralmente residuos ordinarios, aprovechables y peligrosos (RESPEL) e implementar programas de ahorro y uso eficiente de agua y energía.',
    applicabilityReason: 'Regula las obligaciones ambientales de toda persona jurídica con sedes operativas en Colombia.',
    sourceCategory: 'MINAMBIENTE',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=78153',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable Ambiental / Líder HSEQ',
    defaultControl: 'Plan de Gestión Integral de Residuos Sólidos (PGIRS) y bitácoras de consumo de agua y energía.',
    defaultEvidence: 'Documento PGIRS institucional, indicadores de consumo y certificados de gestores.'
  },
  {
    id: 'sug-res-2184',
    normType: 'RESOLUCION',
    normNumber: '2184',
    normYear: '2019',
    issuingAuthority: 'Ministerio de Ambiente y Desarrollo Sostenible',
    title: 'Código Único Nacional de Colores para la Separación de Residuos Sólidos en la Fuente',
    topicCategory: 'GESTION_AMBIENTAL',
    system: 'AMBIENTAL',
    domainArea: 'AMBIENTAL',
    applicableArticles: 'Art. 1 al 6',
    specificLegalObligation: 'Implementar el código de colores obligatorio en todos los puntos ecológicos: Blanco (Aprovechables), Verde (Orgánicos aprovechables) y Negro (No aprovechables).',
    applicabilityReason: 'De estricto cumplimiento para todas las instalaciones administrativas, educativas, comerciales e industriales.',
    sourceCategory: 'MINAMBIENTE',
    officialSourceUrl: 'https://www.minambiente.gov.co/wp-content/uploads/2021/08/resolucion-2184-de-2019.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Servicios Generales & Gestión Ambiental',
    defaultControl: 'Estaciones ecológicas rotuladas con los 3 colores oficiales y campañas de separación.',
    defaultEvidence: 'Registro fotográfico de puntos ecológicos y certificados de entrega a recicladores de oficio.'
  },
  {
    id: 'sug-ley-2232-2022',
    normType: 'RESOLUCION',
    normNumber: '0803 (Ley 2232)',
    normYear: '2024',
    issuingAuthority: 'Ministerio de Ambiente & Congreso de la República',
    title: 'Reglamentación y Reducción Gradual de Plásticos de Un Solo Uso y Alternativas Sostenibles',
    topicCategory: 'GESTION_AMBIENTAL',
    system: 'AMBIENTAL',
    domainArea: 'AMBIENTAL',
    applicableArticles: 'Art. 1 al 34 y Resolución Reglamentaria 0803 de 2024',
    specificLegalObligation: 'Suspender el uso, adquisición y distribución interna de productos plásticos de un solo uso prohibidos (bolsas plásticas, mezcladores, pitillos, soportes plásticos y vajillas desechables) promoviendo alternativas reutilizables o biodegradables.',
    applicabilityReason: 'Obligatoria para todas las empresas, cafeterías institucionales, colegios, comercios y compras corporativas.',
    sourceCategory: 'MINAMBIENTE',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=189251',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Compras, Servicios Generales & Gestión Ambiental',
    defaultControl: 'Criterio de compras sostenibles libre de plásticos de un solo uso prohibidos.',
    defaultEvidence: 'Lineamiento de compras verdes y verificación de insumos de cafetería y empaque.',
    isRecentUpdate: true,
    publishedDate: '2024-07-07'
  },
  {
    id: 'sug-dec-4741',
    normType: 'DECRETO',
    normNumber: '4741 (Res. 1362 de 2007)',
    normYear: '2005',
    issuingAuthority: 'Ministerio de Ambiente & IDEAM',
    title: 'Prevención y Manejo de Residuos o Desechos Peligrosos (RESPEL) y Registro ante Autoridad Ambiental',
    topicCategory: 'GESTION_AMBIENTAL',
    system: 'AMBIENTAL',
    domainArea: 'AMBIENTAL',
    applicableArticles: 'Art. 1 al 35 (Compilado en Dec. 1076/2015)',
    specificLegalObligation: 'Clasificar, almacenar temporalmente por máximo 12 meses y entregar residuos peligrosos (luminarias, tóners, baterías, RAEE, aceites, biosanitarios o químicos) a gestores con licencia ambiental vigente.',
    applicabilityReason: 'Aplica a todo generador de residuos peligrosos o especiales en mantenimiento, enfermería u oficinas.',
    sourceCategory: 'MINAMBIENTE',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=18718',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable Ambiental & Mantenimiento',
    defaultControl: 'Cuarto temporal RESPEL señalizado, pesaje mensual y entrega a gestor licenciado.',
    defaultEvidence: 'Actas y certificados de disposición final o aprovechamiento de RESPEL/RAEE.'
  },
  {
    id: 'sug-ley-2169-2021',
    normType: 'LEY',
    normNumber: '2169',
    normYear: '2021',
    issuingAuthority: 'Congreso de la República & Ministerio de Ambiente',
    title: 'Ley de Acción Climática - Metas Mínimas de Carbono Neutralidad, Resiliencia Climática y Reporte GEI',
    topicCategory: 'GESTION_AMBIENTAL',
    system: 'AMBIENTAL',
    domainArea: 'AMBIENTAL',
    applicableArticles: 'Art. 1 al 36',
    specificLegalObligation: 'Medir y gestionar la huella de carbono corporativa (emisiones de Gases de Efecto Invernadero Alcances 1 y 2) e implementar acciones de eficiencia energética y movilidad sostenible.',
    applicabilityReason: 'Marco nacional de sostenibilidad y descarbonización empresarial en Colombia.',
    sourceCategory: 'MINAMBIENTE',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=175167',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Gestión Ambiental & Dirección Administrativa',
    defaultControl: 'Cálculo anual de huella de carbono corporativa (ISO 14064) en el módulo ambiental.',
    defaultEvidence: 'Inventario de emisiones GEI y soportes de consumo eléctrico y combustibles.'
  },
  {
    id: 'sug-res-0627-2006',
    normType: 'RESOLUCION',
    normNumber: '0627',
    normYear: '2006',
    issuingAuthority: 'Ministerio de Ambiente, Vivienda y Desarrollo Territorial',
    title: 'Norma Nacional de Emisión de Ruido y Ruido Ambiental',
    topicCategory: 'GESTION_AMBIENTAL',
    system: 'AMBIENTAL',
    domainArea: 'AMBIENTAL',
    applicableArticles: 'Art. 1 al 30 (Estándares máximos permisibles en dB(A) diurno y nocturno por sector)',
    specificLegalObligation: 'Garantizar que las plantas eléctricas, maquinaria o actividades de la organización no superen los niveles máximos de emisión de ruido hacia el exterior según el uso del suelo.',
    applicabilityReason: 'Aplica a toda instalación con plantas eléctricas de emergencia, compresores, talleres o eventos.',
    sourceCategory: 'MINAMBIENTE',
    officialSourceUrl: 'https://www.minambiente.gov.co/wp-content/uploads/2021/10/Resolucion-0627-de-2006.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Mantenimiento & Gestión Ambiental',
    defaultControl: 'Mantenimiento e insonorización de equipos generadores de ruido hacia linderos.',
    defaultEvidence: 'Bitácora de mantenimiento de planta eléctrica / medición de ruido ambiental.'
  },

  // ===================================================================
  // IV. SEGURIDAD VIAL Y TRANSPORTE - PESV (MINTRANSPORTE, ANSV & SUPERTRANSPORTE)
  // ===================================================================
  {
    id: 'sug-res-40595',
    normType: 'RESOLUCION',
    normNumber: '40595',
    normYear: '2022',
    issuingAuthority: 'Ministerio de Transporte & Agencia Nacional de Seguridad Vial (ANSV)',
    title: 'Metodología para el Diseño, Implementación y Verificación de los Planes Estratégicos de Seguridad Vial (PESV)',
    topicCategory: 'SEGURIDAD_VIAL_PESV',
    system: 'PESV',
    domainArea: 'VIAL',
    applicableArticles: 'Art. 1 al 10 y Anexo Técnico (24 Pasos en niveles Básico, Estándar o Avanzado)',
    specificLegalObligation: 'Diseñar, implementar y verificar anualmente el PESV cuando la organización cuente con una flota de más de 10 vehículos automotores o no automotores, o contrate/administre más de 2 conductores.',
    applicabilityReason: 'Norma rectora del PESV en Colombia articulada con el SG-SST (ISO 39001 / Res. 0312).',
    sourceCategory: 'ANSV',
    officialSourceUrl: 'https://www.ansv.gov.co/sites/default/files/resolucion-40595-de-2022.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Líder del PESV & Comité de Seguridad Vial',
    defaultControl: 'Ejecución de los pasos del PESV, inspecciones preoperacionales diarias y auditoría vial anual.',
    defaultEvidence: 'Documento PESV firmado, actas del Comité de Seguridad Vial e inspecciones preoperacionales.'
  },
  {
    id: 'sug-ley-2251-2022',
    normType: 'LEY',
    normNumber: '2251',
    normYear: '2022',
    issuingAuthority: 'Congreso de la República & Ministerio de Transporte',
    title: 'Ley Julián Esteban - Normas para el Diseño e Implementación de la Política de Seguridad Vial con Enfoque de Sistema Seguro',
    topicCategory: 'SEGURIDAD_VIAL_PESV',
    system: 'PESV',
    domainArea: 'VIAL',
    applicableArticles: 'Art. 1 al 22 (Límites de velocidad de 50 km/h en vías urbanas y 30 km/h en zonas escolares/residenciales)',
    specificLegalObligation: 'Actualizar el Programa de Gestión de la Velocidad Segura dentro del PESV conforme a los nuevos límites legales urbanos (50 km/h y 30 km/h en zonas escolares) y capacitar a todos los actores viales.',
    applicabilityReason: 'Aplica a toda empresa con desplazamientos laborales, rutas escolares, mensajería o flota vehicular.',
    sourceCategory: 'ANSV',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=189445',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Líder del PESV & Conductores',
    defaultControl: 'Política y programa de control de velocidad, monitoreo GPS y sensibilización vial.',
    defaultEvidence: 'Programa de gestión de la velocidad y registros de capacitación en Ley 2251/2022.'
  },
  {
    id: 'sug-ley-1503-2011',
    normType: 'LEY',
    normNumber: '1503 (Dec. 1252 de 2021)',
    normYear: '2011',
    issuingAuthority: 'Congreso de la República & Ministerio de Transporte',
    title: 'Promoción de la Formación de Hábitos, Comportamientos y Conductas Seguras en la Vía',
    topicCategory: 'SEGURIDAD_VIAL_PESV',
    system: 'PESV',
    domainArea: 'VIAL',
    applicableArticles: 'Art. 1 al 21 y Decreto 1252 de 2021',
    specificLegalObligation: 'Fomentar la educación en seguridad vial para todos los colaboradores (peatones, ciclistas, motociclistas, pasajeros y conductores) y verificar documentos vigentes (SOAT, RTM y Licencia).',
    applicabilityReason: 'Aplica a toda organización cuyos trabajadores se desplacen en misión o in itinere.',
    sourceCategory: 'ANSV',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=45453',
    defaultJuridicalStatus: 'VIGENTE_MODIFICADA',
    defaultResponsibleRole: 'Líder del PESV & Responsable SG-SST',
    defaultControl: 'Campañas de cultura vial, control de vencimientos RUNT/SIMIT y mantenimiento preventivo.',
    defaultEvidence: 'Matriz de control vehicular y de conductores con SOAT y RTM vigentes.'
  },
  {
    id: 'sug-cir-supertransporte-pesv',
    normType: 'CIRCULAR',
    normNumber: 'SISI-PESV',
    normYear: '2025',
    issuingAuthority: 'Superintendencia de Transporte & ANSV',
    title: 'Reporte Obligatorio de Autoevaluación e Indicadores del PESV en el Sistema SISI / MisPESV',
    topicCategory: 'SEGURIDAD_VIAL_PESV',
    system: 'PESV',
    domainArea: 'VIAL',
    applicableArticles: 'Paso 20 de la Resolución 40595 de 2022 y Directrices SuperTransporte',
    specificLegalObligation: 'Registrar y mantener actualizados los indicadores de gestión de seguridad vial (siniestralidad, inspecciones preoperacionales, formación y costos) ante el organismo verificador (SuperTransporte, MinTrabajo o Secretarías de Movilidad).',
    applicabilityReason: 'Obligatorio para empresas vigiladas o sujetas a verificación del PESV.',
    sourceCategory: 'ANSV',
    officialSourceUrl: 'https://www.supertransporte.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Líder del PESV',
    defaultControl: 'Medición trimestral y anual de los 13 indicadores del PESV en la plataforma.',
    defaultEvidence: 'Tablero de indicadores PESV y constancia de reporte ante el ente verificador.',
    isRecentUpdate: true,
    publishedDate: '2025-09-12'
  },

  // ===================================================================
  // V. SECRETARÍAS DISTRITALES/MUNICIPALES, BOMBEROS Y ENTIDADES PÚBLICAS
  // ===================================================================
  {
    id: 'sug-ley-1575-bomberos',
    normType: 'LEY',
    normNumber: '1575 (Res. 0661 de 2014)',
    normYear: '2012',
    issuingAuthority: 'Dirección Nacional de Bomberos de Colombia (DNBC) & Cuerpos Oficiales de Bomberos',
    title: 'Ley General de Bomberos de Colombia - Inspecciones de Seguridad Humana y Concepto Técnico Anual Contra Incendios',
    topicCategory: 'SECRETARIAS_TERRITORIALES',
    system: 'SST',
    domainArea: 'SECRETARIAS',
    applicableArticles: 'Art. 42 Ley 1575 de 2012 y Resolución 0661 de 2014 (NSR-10 Títulos J y K / NTC 2885)',
    specificLegalObligation: 'Solicitar y mantener vigente el Concepto Técnico de Seguridad Humana y Protección Contra Incendios expedido por el Cuerpo Oficial de Bomberos del municipio o distrito; recargar anualmente extintores bajo NTC 2885 y señalizar rutas de evacuación.',
    applicabilityReason: 'Obligatorio para todo establecimiento comercial, educativo, industrial o de servicios abierto al público o con trabajadores.',
    sourceCategory: 'SECRETARIAS_ENTIDADES',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=48943',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Administración',
    defaultControl: 'Solicitud anual de visita técnica de Bomberos, recarga de extintores y prueba de iluminación de emergencia.',
    defaultEvidence: 'Certificado / Concepto Técnico de Bomberos vigente y hojas de vida de extintores.'
  },
  {
    id: 'sug-sec-salud-saneamiento',
    normType: 'RESOLUCION',
    normNumber: 'Concepto Sanitario (Ley 9/1979 - Dec. 1575/2007)',
    normYear: '2024',
    issuingAuthority: 'Secretaría Distrital / Municipal de Salud',
    title: 'Concepto Higiénico-Sanitario Favorable, Plan de Saneamiento Básico y Lavado Semestral de Tanques de Agua Potable',
    topicCategory: 'SECRETARIAS_TERRITORIALES',
    system: 'SST',
    domainArea: 'SECRETARIAS',
    applicableArticles: 'Ley 9 de 1979, Decreto 1575 de 2007 y Actas de Inspección, Vigilancia y Control (IVC) de Secretarías de Salud',
    specificLegalObligation: 'Mantener el Plan de Saneamiento Básico con sus 4 programas (Limpieza y Desinfección, Control Integrado de Plagas con empresa autorizada por Secretaría de Salud, Manejo de Residuos y Abastecimiento de Agua Potable con lavado semestral de tanques).',
    applicabilityReason: 'Exigido en visitas de Inspección, Vigilancia y Control (IVC) de las Secretarías Distritales y Municipales de Salud.',
    sourceCategory: 'SECRETARIAS_ENTIDADES',
    officialSourceUrl: 'https://www.saludcapital.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Servicios Generales',
    defaultControl: 'Ejecución semestral de lavado de tanques y fumigación con empresas con concepto sanitario vigente.',
    defaultEvidence: 'Acta de visita con Concepto Sanitario Favorable, certificados de lavado de tanques y control de plagas.'
  },
  {
    id: 'sug-idiger-simulacro',
    normType: 'ACUERDO',
    normNumber: 'Simulacro Nacional / Distrital (IDIGER - UNGRD)',
    normYear: '2025',
    issuingAuthority: 'UNGRD / IDIGER / Consejos Municipales de Gestión del Riesgo de Desastres',
    title: 'Participación Obligatoria en el Simulacro Nacional y Distrital de Respuesta a Emergencias y Articulación Comunitaria',
    topicCategory: 'SECRETARIAS_TERRITORIALES',
    system: 'SST',
    domainArea: 'SECRETARIAS',
    applicableArticles: 'Decreto 1072/2015 Art. 2.2.4.6.25 Numeral 10 y Directrices Anuales UNGRD / IDIGER',
    specificLegalObligation: 'Inscribir las sedes de la organización ante la Alcaldía / IDIGER / Consejo Municipal de Gestión del Riesgo, ejecutar el simulacro de evacuación mínimo una vez al año y evaluar tiempos de respuesta.',
    applicabilityReason: 'Exigido por las Alcaldías, IDIGER/UNGRD y el Estándar 5.1.1 de la Resolución 0312 de 2019.',
    sourceCategory: 'SECRETARIAS_ENTIDADES',
    officialSourceUrl: 'https://www.idiger.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Brigada de Emergencias',
    defaultControl: 'Inscripción anual en el Simulacro Nacional/Distrital y evaluación de tiempos de evacuación.',
    defaultEvidence: 'Certificado oficial de participación expedido por IDIGER/Alcaldía e informe de evaluación del simulacro.',
    isRecentUpdate: true,
    publishedDate: '2025-10-02'
  },
  {
    id: 'sug-sec-ambiente-car',
    normType: 'RESOLUCION',
    normNumber: 'Directrices SDA / CAR Regionales',
    normYear: '2024',
    issuingAuthority: 'Secretaría Distrital de Ambiente (SDA) & Corporaciones Autónomas Regionales (CAR)',
    title: 'Control de Vertimientos No Domésticos (Res. 0631/2015), Publicidad Exterior Visual y Manejo Ambiental Urbano',
    topicCategory: 'SECRETARIAS_TERRITORIALES',
    system: 'AMBIENTAL',
    domainArea: 'SECRETARIAS',
    applicableArticles: 'Resolución 0631 de 2015 y Normativa de Autoridades Ambientales Urbanas (SDA, AMVA, DAGMA, EPA)',
    specificLegalObligation: 'Cumplir con el registro de avisos y tableros (Publicidad Exterior Visual), trampas de grasas o caracterización de vertimientos cuando aplique, y reporte ante la Secretaría de Ambiente o CAR de la jurisdicción.',
    applicabilityReason: 'Exigible por las Secretarías de Ambiente y Corporaciones Autónomas Regionales según ubicación de las sedes.',
    sourceCategory: 'SECRETARIAS_ENTIDADES',
    officialSourceUrl: 'https://www.ambientebogota.gov.co/',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Gestión Ambiental & Administración',
    defaultControl: 'Verificación de requisitos ambientales locales por sede operativa.',
    defaultEvidence: 'Soportes de cumplimiento ambiental local y mantenimiento de redes hidrosanitarias.'
  },

  // ===================================================================
  // VI. SECTORIALES Y ACTIVIDADES DE ALTO RIESGO (CIIU & TAREAS CRÍTICAS)
  // ===================================================================
  {
    id: 'sug-res-4272',
    normType: 'RESOLUCION',
    normNumber: '4272',
    normYear: '2021',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Requisitos Mínimos de Seguridad para el Desarrollo de Trabajo en Alturas',
    topicCategory: 'SEGURIDAD_INDUSTRIAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 68',
    specificLegalObligation: 'Implementar el Programa de Prevención y Protección contra Caídas para toda actividad realizada a 2.0 metros o más sobre un nivel inferior (incluyendo contratistas de mantenimiento locativo, fachadas o cubiertas).',
    applicabilityReason: 'Aplica a empresas con labores o contratación de mantenimiento en alturas, bodegas, construcción o telecomunicaciones.',
    sourceCategory: 'SECTORIAL_CIIU',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/documents/20147/632360/Resolucion+4272+de+2021.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Coordinador de Trabajo en Alturas & Responsable SG-SST',
    defaultControl: 'Permisos de trabajo en alturas, verificación de certificados vigentes y equipos certificados.',
    defaultEvidence: 'Programa contra caídas, permisos de trabajo firmados y certificados de formación en alturas.'
  },
  {
    id: 'sug-res-0491',
    normType: 'RESOLUCION',
    normNumber: '0491',
    normYear: '2020',
    issuingAuthority: 'Ministerio del Trabajo',
    title: 'Requisitos Mínimos de Seguridad para el Trabajo en Espacios Confinados',
    topicCategory: 'SEGURIDAD_INDUSTRIAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 35',
    specificLegalObligation: 'Establecer el programa de gestión para trabajo en espacios confinados (incluyendo ingreso a tanques de almacenamiento de agua, pozos sépticos, silos o ductos), monitoreo atmosférico y plan de rescate.',
    applicabilityReason: 'Aplica a organizaciones que operen o contraten limpieza de tanques subterráneos/elevados, silos o cámaras.',
    sourceCategory: 'SECTORIAL_CIIU',
    officialSourceUrl: 'https://www.mintrabajo.gov.co/documents/20147/0/Resolucion+0491+de+2020.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Supervisor de Espacios Confinados & Responsable SG-SST',
    defaultControl: 'Inventario de espacios confinados, permisos de ingreso y control de contratistas.',
    defaultEvidence: 'Permisos de trabajo en espacios confinados y certificados de competencia.'
  },
  {
    id: 'sug-dec-1496',
    normType: 'DECRETO',
    normNumber: '1496 (Res. 0773 de 2021)',
    normYear: '2018',
    issuingAuthority: 'Ministerio del Trabajo & Ministerio de Salud',
    title: 'Aplicación del Sistema Globalmente Armonizado (SGA) de Clasificación y Etiquetado de Productos Químicos',
    topicCategory: 'HIGIENE_INDUSTRIAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 12 del Dec. 1496/2018 y Art. 1 al 22 de la Res. 0773/2021',
    specificLegalObligation: 'Contar con inventario de sustancias químicas (incluyendo productos de aseo y desinfección), etiquetado SGA en envases originales y trasvasados, y Fichas de Datos de Seguridad (FDS) de 16 secciones en español.',
    applicabilityReason: 'Aplica a toda organización que utilice productos químicos de limpieza, desinfección, laboratorio o mantenimiento.',
    sourceCategory: 'SECTORIAL_CIIU',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=87834',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST & Servicios Generales / Almacén',
    defaultControl: 'Carpeta de FDS de 16 secciones, rotulado SGA de envases secundarios y matriz de compatibilidad.',
    defaultEvidence: 'Inventario de productos químicos, FDS vigentes y capacitación en SGA.'
  },
  {
    id: 'sug-ley-1620-educacion',
    normType: 'LEY',
    normNumber: '1620 (Dec. 1965 de 2013)',
    normYear: '2013',
    issuingAuthority: 'Ministerio de Educación Nacional & MinSalud',
    title: 'Sistema Nacional de Convivencia Escolar, Prevención de Riesgos en Entornos Educativos y Rutas de Atención',
    topicCategory: 'RIESGOS_ESPECIFICOS',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 39 y Directrices de Seguridad en Instituciones Educativas',
    specificLegalObligation: 'Articular los protocolos de seguridad escolar, prevención de accidentes en aulas/laboratorios/zonas recreativas, primeros auxilios y convivencia con el SG-SST y el Plan Escolar de Gestión del Riesgo.',
    applicabilityReason: 'Específico para instituciones educativas de preescolar, básica, media y superior (CIIU División 85).',
    sourceCategory: 'SECTORIAL_CIIU',
    officialSourceUrl: 'https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=52287',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Rectoría / Dirección & Responsable SG-SST',
    defaultControl: 'Plan Escolar de Gestión del Riesgo, botiquines tipo A/B e inspección de áreas escolares.',
    defaultEvidence: 'Plan Escolar de Emergencias, actas de comité y registros de inspección locativa.'
  },
  {
    id: 'sug-res-2413',
    normType: 'RESOLUCION',
    normNumber: '2413',
    normYear: '1979',
    issuingAuthority: 'Ministerio de Trabajo y Seguridad Social',
    title: 'Reglamento de Higiene y Seguridad para la Industria de la Construcción',
    topicCategory: 'SEGURIDAD_INDUSTRIAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 115',
    specificLegalObligation: 'Implementar medidas de protección en excavaciones, demoliciones, andamios, maquinaria pesada, campamentos y frentes de obra civil.',
    applicabilityReason: 'Específico para empresas del sector construcción, obras civiles e ingeniería (CIIU 41xx, 42xx, 43xx).',
    sourceCategory: 'SECTORIAL_CIIU',
    officialSourceUrl: 'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=13554',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Residente SST / SISOMA & Director de Obra',
    defaultControl: 'Permisos de trabajo en excavación, inspección de andamios y señalización de obra.',
    defaultEvidence: 'Listas de chequeo preoperacionales de obra y actas de charlas de seguridad.'
  },
  {
    id: 'sug-res-1792',
    normType: 'RESOLUCION',
    normNumber: '1792',
    normYear: '1990',
    issuingAuthority: 'Ministerios de Trabajo y de Salud',
    title: 'Valores Límites Permisibles para la Exposición Ocupacional al Ruido (85 dBA para 8 horas)',
    topicCategory: 'HIGIENE_INDUSTRIAL',
    system: 'SST',
    domainArea: 'SST',
    applicableArticles: 'Art. 1 al 4',
    specificLegalObligation: 'Controlar que la exposición ocupacional a ruido continuo en jornada de 8 horas no supere 85 dBA; realizar mediciones higiénicas y suministrar protección auditiva.',
    applicabilityReason: 'Aplica a industrias, talleres, plantas de producción y ambientes con alta carga acústica.',
    sourceCategory: 'SECTORIAL_CIIU',
    officialSourceUrl: 'https://www.minsalud.gov.co/Normatividad_Nuevo/RESOLUCI%C3%93N%201792%20DE%201990.pdf',
    defaultJuridicalStatus: 'VIGENTE',
    defaultResponsibleRole: 'Responsable del SG-SST',
    defaultControl: 'Estudios de sonometría/dosimetría y Programa de Conservación Auditiva.',
    defaultEvidence: 'Informe de mediciones higiénicas de ruido y entrega de protección auditiva.'
  }
];

/**
 * Función inteligente que calcula las sugerencias normativas priorizadas según
 * el perfil empresarial (CIIU, Actividad Económica, Riesgo ARL, Trabajadores)
 * y combina normas sincronizadas desde el servidor oficial si existen.
 */
export function getAiSuggestedNormsForOrganization(
  organization: Organization,
  existingRequirementNormNumbers: Set<string>,
  externalSyncedNorms: AiSuggestedNorm[] = []
): {
  catalog: (AiSuggestedNorm & { isAlreadyAdded: boolean; score: number })[];
  summary: {
    totalSuggested: number;
    alreadyAddedCount: number;
    recommendedToAddCount: number;
    recentUpdatesCount: number;
    bySource: Record<RegulatorySourceCategory, number>;
    detectedSector: string;
    detectedRisk: number;
  };
} {
  const normNumbers = existingRequirementNormNumbers;
  const ciiu = (organization.ciiu || (organization as any).ciiuCode || '').trim().toLowerCase();
  const activity = (organization.economicActivity || '').trim().toLowerCase();
  const risk = organization.riskLevelArl || (organization as any).riskLevel || 1;
  const workers = organization.employeeCount || 10;

  // Detectar sector económico real por CIIU o descripción
  const isEducation = activity.includes('educac') || activity.includes('colegi') || activity.includes('enseñan') || activity.includes('jardín') || ciiu.startsWith('85');
  const isConstruction = activity.includes('construc') || activity.includes('civil') || activity.includes('edific') || ciiu.startsWith('41') || ciiu.startsWith('42') || ciiu.startsWith('43');
  const isTransport = activity.includes('transp') || activity.includes('carga') || activity.includes('movil') || activity.includes('logist') || ciiu.startsWith('49') || ciiu.startsWith('52');
  const isChemicalManufacture = activity.includes('quim') || activity.includes('fabric') || activity.includes('manufact') || activity.includes('pintur') || activity.includes('plast') || ciiu.startsWith('20') || ciiu.startsWith('22');
  const isHighRisk = risk >= 4 || isConstruction || isChemicalManufacture;

  // Unificar catálogo base con normas recibidas desde el endpoint oficial en línea
  const mergedMap = new Map<string, AiSuggestedNorm>();
  OFFICIAL_REGULATORY_CATALOG.forEach(n => mergedMap.set(n.id, n));
  externalSyncedNorms.forEach(n => {
    if (n && n.id) mergedMap.set(n.id, n);
  });

  // Filtrar normas que son exclusivas de sectores que no corresponden (ej. Construcción Res. 2413 si no es construcción, o Educación Ley 1620 si no es educación)
  const applicableCatalog = Array.from(mergedMap.values()).filter(norm => {
    if (norm.id === 'sug-res-2413' && !isConstruction) return false;
    if (norm.id === 'sug-ley-1620-educacion' && !isEducation) return false;
    return true;
  });

  const catalogWithMeta = applicableCatalog.map(norm => {
    const cleanNum = norm.normNumber.trim().toLowerCase();
    const firstToken = cleanNum.split(' ')[0];
    const isAlreadyAdded = normNumbers.has(cleanNum) || (firstToken.length >= 3 && normNumbers.has(firstToken));
    let score = 60; // base score

    // Normas transversales esenciales (SST, RRHH, Ambiental, Secretarías)
    if (
      norm.normNumber.startsWith('1072') ||
      norm.normNumber.startsWith('0312') ||
      norm.normNumber.startsWith('3461') ||
      norm.normNumber.startsWith('2101') ||
      norm.normNumber.startsWith('2365') ||
      norm.normNumber.startsWith('1562') ||
      norm.normNumber.startsWith('2013')
    ) {
      score += 38;
    }

    // Normas recientes 2024-2026 tienen prioridad en el radar de actualización
    if (norm.isRecentUpdate || Number(norm.normYear) >= 2024) {
      score += 18;
    }

    // Priorización según sector CIIU
    if (norm.id === 'sug-ley-1620-educacion' && isEducation) {
      score += 45;
    }
    if (norm.normNumber === '2413' && isConstruction) {
      score += 45;
    }
    if (norm.domainArea === 'VIAL' && (isTransport || organization.pesvLevel !== 'BASICO' || workers >= 15)) {
      score += 25;
    }
    if (norm.normNumber.startsWith('1496') && isChemicalManufacture) {
      score += 30;
    }
    if ((norm.normNumber === '4272' || norm.normNumber === '0491') && isHighRisk) {
      score += 30;
    }
    if (norm.normNumber === '1792' && !isHighRisk && !isChemicalManufacture) {
      score -= 20; // Menor prioridad en oficinas/colegios salvo que tengan fuentes ruidosas
    }

    return {
      ...norm,
      isAlreadyAdded,
      score
    };
  });

  // Ordenar: no agregadas primero, luego por score descendente y año más reciente
  catalogWithMeta.sort((a, b) => {
    if (a.isAlreadyAdded !== b.isAlreadyAdded) {
      return a.isAlreadyAdded ? 1 : -1;
    }
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return Number(b.normYear || 0) - Number(a.normYear || 0);
  });

  const alreadyAddedCount = catalogWithMeta.filter(c => c.isAlreadyAdded).length;
  const recommendedToAddCount = catalogWithMeta.filter(c => !c.isAlreadyAdded).length;
  const recentUpdatesCount = catalogWithMeta.filter(c => Boolean(c.isRecentUpdate || Number(c.normYear) >= 2024)).length;

  const bySource: Record<RegulatorySourceCategory, number> = {
    MINTRABAJO: catalogWithMeta.filter(c => c.sourceCategory === 'MINTRABAJO').length,
    MINSALUD: catalogWithMeta.filter(c => c.sourceCategory === 'MINSALUD').length,
    MINAMBIENTE: catalogWithMeta.filter(c => c.sourceCategory === 'MINAMBIENTE').length,
    ANSV: catalogWithMeta.filter(c => c.sourceCategory === 'ANSV').length,
    RECURSOS_HUMANOS: catalogWithMeta.filter(c => c.sourceCategory === 'RECURSOS_HUMANOS').length,
    SECRETARIAS_ENTIDADES: catalogWithMeta.filter(c => c.sourceCategory === 'SECRETARIAS_ENTIDADES').length,
    SECTORIAL_CIIU: catalogWithMeta.filter(c => c.sourceCategory === 'SECTORIAL_CIIU').length
  };

  return {
    catalog: catalogWithMeta,
    summary: {
      totalSuggested: catalogWithMeta.length,
      alreadyAddedCount,
      recommendedToAddCount,
      recentUpdatesCount,
      bySource,
      detectedSector: organization.economicActivity || 'General Multisectorial',
      detectedRisk: risk
    }
  };
}
