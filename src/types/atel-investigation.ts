// src/types/atel-investigation.ts
/**
 * TIPOS OFICIALES PARA EL NUMERAL 3.2: REGISTRO, REPORTE E INVESTIGACIÓN DE ATEL
 * Marco Regulatorio Colombiano:
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.32 (Investigación de incidentes, accidentes de trabajo y enfermedades laborales)
 * - Resolución 156 de 2005 (Formatos Únicos de Reporte FURAT y FUREL - Plazo 2 días hábiles)
 * - Resolución 1401 de 2007 (Investigación oficial de incidentes y accidentes de trabajo - Equipo tripartito y plazo 15 días)
 * - Resolución 0312 de 2019, Estándares 3.2.1, 3.2.2 y 3.2.3 (Ponderación total: 5.0%)
 */

export type AtelEventType = 'ACCIDENTE_TRABAJO' | 'INCIDENTE_CASI_ACCIDENTE' | 'ENFERMEDAD_LABORAL';

export type AtelSeverity = 'LEVE' | 'GRAVE' | 'MORTAL';

export type AtelAccidentSite = 'DENTRO_EMPRESA' | 'FUERA_EMPRESA' | 'MISION' | 'EN_TRANSITO';

export interface FuratFurelDetails {
  filingNumber: string; // e.g. "FURAT-2026-001"
  eventDateTime: string;
  reportDateTime: string;
  isReportWithin2BusinessDays: boolean;
  arlName: string;
  epsName: string;
  afpName: string;
  accidentSite: AtelAccidentSite;
  siteZone: 'URBANA' | 'RURAL';
  areaName: string;
  activityBeingPerformed: string;
  wasRegularTask: boolean;
  accidentType: 'PROPIO_TRABAJO' | 'VIOLENCIA' | 'TRANSITO' | 'RECREATIVO_CULTURAL';
  bodyPartAffected: string; // e.g. "Dedos de la mano derecha"
  injuryType: string; // e.g. "Herida lacerante / contusión"
  accidentAgent: string; // e.g. "Torno CNC / Herramienta de corte"
  accidentMechanism: string; // e.g. "Atrapamiento / Contacto con objeto cortante"
  eventNarrative: string;
  witnesses: { name: string; position: string; contactPhone: string }[];
}

export interface InvestigationTeamMember {
  name: string;
  role: string;
  documentNumber: string;
  licenseNumber?: string;
  signatureSigned: boolean;
  signedAt?: string;
  signatureToken?: string;
  signatureDataUrl?: string;
  signatureMode?: 'DIGITAL_BOARD' | 'PHYSICAL_PRINT';
}

export interface InvestigationActionItem {
  id: string;
  hierarchyLevel: 'ELIMINACION' | 'SUSTITUCION' | 'INGENIERIA' | 'ADMINISTRATIVO' | 'EPP';
  measureDescription: string;
  responsibleName: string;
  targetDate: string;
  status: 'PENDIENTE' | 'EN_EJECUCION' | 'IMPLEMENTADO' | 'VERIFICADO';
  relatedCause?: string;
  resources?: string;
  evidenceNote?: string;
  effectivenessVerified?: boolean;
  effectivenessNotes?: string;
  linkedAcpmCode?: string;
}

export type AtelInvestigationStatus =
  | 'PENDIENTE_INVESTIGACION'
  | 'EN_INVESTIGACION'
  | 'INVESTIGACION_FINALIZADA'
  | 'ACCIONES_PENDIENTES'
  | 'EN_VERIFICACION_EFICACIA'
  | 'CASO_CERRADO'
  | 'PENDIENTE'
  | 'EN_CURSO'
  | 'INVESTIGADO_CERRADO';

export interface InvestigationEvidenceItem {
  id: string;
  name: string;
  type: 'FOTOGRAFIA' | 'DOCUMENTO_PDF' | 'TESTIMONIO' | 'INSPECCION' | 'OTRO';
  url: string; // Base64 data URL or link
  uploadedAt: string;
  uploadedBy: string;
  fileSize?: string;
  notes?: string;
}

export interface InvestigationWitnessStatement {
  id: string;
  witnessName: string;
  position: string;
  phone?: string;
  interviewDate: string;
  statement: string;
}

export interface InvestigationInspectionItem {
  id: string;
  date: string;
  inspectorName: string;
  findings: string;
  correctiveNotes?: string;
}

export interface InvestigationChangeLogItem {
  id: string;
  date: string;
  user: string;
  action: string;
  details: string;
}

export interface WorkerLearnedLesson {
  description: string;
  workerCommitment?: string;
  completionDate?: string;
  evidenceUrl?: string;
  evidenceFileName?: string;
  evidenceFileSize?: string;
}

export type AtelInterviewFactClassification =
  | 'HECHO_COMPROBADO'
  | 'TESTIMONIO'
  | 'INFORMACION_DOCUMENTAL'
  | 'HIPOTESIS';

export type AtelInterviewDimension =
  | 'ACTIVIDAD_TAREA'
  | 'SECUENCIA_PREVIA'
  | 'EQUIPOS_AGENTE'
  | 'CONDICIONES_ENTORNO'
  | 'TESTIGOS_VERSIONES'
  | 'PROCEDIMIENTOS_CONTROLES'
  | 'ACTUACION_POSTERIOR';

export interface AtelInterviewEntry {
  id: string;
  dimension: AtelInterviewDimension;
  dimensionLabel: string;
  question: string;
  adaptiveContextHint?: string;
  answer: string;
  classification: AtelInterviewFactClassification;
  informationSource: string;
  sourceDetail?: string;
  linkedEvidenceId?: string;
  linkedAntecedentRef?: string;
  validatedByInvestigator: boolean;
  answeredBy?: string;
  answeredAt: string;
  participantRole?: 'ACCIDENTADO' | 'TESTIGO' | 'JEFE_INMEDIATO' | 'OTRO';
  participantName?: string;
  audioUrl?: string;
  audioAuthorized?: boolean;
  isTranscriptValidated?: boolean;
}

export interface AtelInterviewReconstructionItem {
  id: string;
  order: number;
  timeOrPhase: string;
  description: string;
  classification: AtelInterviewFactClassification;
  informationSource: string;
  sourceRef?: string;
  verified: boolean;
}

export interface AtelAiInterviewSession {
  startedAt: string;
  updatedAt: string;
  entries: AtelInterviewEntry[];
  chronologicalReconstruction: AtelInterviewReconstructionItem[];
  consolidatedNarrative: string;
  citedAntecedentCodes: string[];
  reconstructionValidated: boolean;
  validatedBy?: string;
  validatedAt?: string;
}

export interface InvestigationRes1401Details {
  investigationCode: string; // e.g. "INV-1401-2026-001"
  investigationDate: string;
  startDate?: string;
  isWithin15CalendarDays: boolean;
  leadInvestigator?: string;
  team: {
    immediateSupervisor: InvestigationTeamMember;
    sstLeader: InvestigationTeamMember;
    copasstRepresentative: InvestigationTeamMember;
    guestSpecialist?: InvestigationTeamMember;
  };
  methodology: 'ARBOL_DE_CAUSAS' | 'ISHIKAWA_ESPINA_PESCADO' | '5_PORQUES';
  chronologicalEventSequence: string[];
  expandedNarrative?: string;
  witnessStatements?: InvestigationWitnessStatement[];
  inspections?: InvestigationInspectionItem[];
  evidences?: InvestigationEvidenceItem[];
  investigatorNotes?: string;
  aiInterviewSession?: AtelAiInterviewSession;
  immediateCauses: {
    unsafeActs: string[];
    unsafeConditions: string[];
  };
  basicCauses: {
    personalFactors: string[];
    jobFactors: string[];
  };
  managementControlFailures?: string[];
  ishikawaAnalysis?: {
    manpower: string[];
    machinery: string[];
    methods: string[];
    materials: string[];
    environment: string[];
    measurement: string[];
  };
  whysAnalysis?: { question: string; answer: string }[];
  causalSuggestions?: Array<{
    id: string;
    category: 'ACTO_SUBESTANDAR' | 'CONDICION_SUBESTANDAR' | 'FACTOR_PERSONAL' | 'FACTOR_TRABAJO';
    description: string;
    justification: string;
    linkedEvidence: string;
    status: 'PROPUESTA' | 'ACEPTADA' | 'EDITADA' | 'DESCARTADA';
  }>;
  rootCauseSummary: string;
  conclusions?: string;
  workerLearnedLesson?: WorkerLearnedLesson;
  workerParticipationNote?: string;
  socializationEvidenceName?: string;
  socializationEvidenceUrl?: string;
  reportVersion?: string;
  actionPlan: InvestigationActionItem[];
  transmittedToArl: boolean;
  arlTransmissionDate?: string;
  arlFilingReference?: string;
  validatorName?: string;
  validatorRole?: string;
  finalizedAt?: string;
  changeLog?: InvestigationChangeLogItem[];
  closureStatus: 'ABIERTA' | 'EN_IMPLEMENTACION' | 'CERRADA_EFECTIVA';
}

export interface AtelRecord {
  id: string;
  code: string; // e.g. "ATEL-2026-001"
  eventType: AtelEventType;
  severity: AtelSeverity;
  workerId: string;
  workerName: string;
  documentNumber: string;
  position: string;
  area: string;
  siteName?: string;
  eventDate: string;
  furatNumber: string;
  reportStatus: 'RADICADO_A_TIEMPO' | 'RADICADO_EXTEMPORANEO' | 'PENDIENTE_RADICAR';
  investigationStatus: AtelInvestigationStatus;
  daysOfDisability: number;
  furatDetails: FuratFurelDetails;
  investigation?: InvestigationRes1401Details;
  linkedAcpmId?: string;
  repositoryDocId?: string;
  qrReportId?: string;
  qrReportCode?: string;
  // ARL / EPS external filing fields
  arlFilingNumber?: string;
  arlFilingDate?: string;
  arlSupportFileUrl?: string;
  arlSupportFileName?: string;
  epsFilingNumber?: string;
  epsFilingDate?: string;
  epsSupportFileUrl?: string;
  reportSyncHistory?: { date: string; summary: string }[];
}

export interface AtelMonthlyStatistic {
  month: string; // "2026-01", "2026-02", etc.
  workedHoursMan: number;
  accidentsCount: number;
  incidentsCount: number;
  occupationalDiseasesCount: number;
  disabilityDaysLost: number;
  disabilityDaysCharged: number;
  frequencyIndexIf: number; // (No. AT / HHT) * 240,000
  severityIndexIs: number; // (Dias perdidos / HHT) * 240,000
  iliIndex: number; // (IF * IS) / 1000
  mortalityRate: number;
}

export interface AtelProcedureSection {
  number: number;
  title: string;
  content: string;
}

export interface AtelProcedure18Sections {
  code: string; // PR-SGSST-INV-001
  title: string;
  version: string;
  effectiveDate: string;
  reviewDate: string;
  retentionPeriodYears: number; // 20
  storageLocation: string;
  approvals: {
    manager: {
      name: string;
      role: string;
      signed: boolean;
      signedAt?: string;
      token?: string;
    };
    sstLeader: {
      name: string;
      role: string;
      license: string;
      signed: boolean;
      signedAt?: string;
      token?: string;
    };
    copasst: {
      presidentName: string;
      secretaryName: string;
      signed: boolean;
      signedAt?: string;
      token?: string;
    };
  };
  sections: AtelProcedureSection[];
}

export interface AtelGlobalState {
  records: AtelRecord[];
  monthlyStats: AtelMonthlyStatistic[];
  procedure: AtelProcedure18Sections;
}
