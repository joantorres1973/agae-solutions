'use client';

import { useAuth } from './auth';
import { clearDraft, loadDraft, saveDraft } from './characterization-draft';
import { hasEnvironmentalCore, huellaCarbonoEnPlan, isTabOutsidePlan, MODULE_LABELS, planName, tabModuleLabel } from './plan-rules';
import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import {
  Organization,
  SharedAsset,
  Finding,
  AcpmAction,
  Evidence,
  Task,
  Audit,
  GhgEmissionRecord,
  PesvVehicle,
  PesvDriver,
  PgirsRecord,
  SstHazardItem,
  ModuleType,
  AuditChecklistStatus,
  AcpmStatus,
  SstStandardDefinition,
  SstStandardStatus,
  SstResponsibleProfile,
  SstBudgetItem,
  SstBudgetState,
  SimulatedRole,
  DigitalSignatureInfo,
  CopasstBudgetReview,
  CompanyCharacterization,
  ValidationDecision,
  CharacterizationVersion,
  ModuleEvaluation,
  RequirementEvaluation,
  CommercialProposal,
  ApplicabilityStatus,
  PortalView,
  ActivationEmailData,
  MasterWorker,
  WorkerLaborHistoryEntry,
  WorkerDigitalDocument,
  WorkerEppDeliveryRecord,
  WorkerTrainingRecord,
  WorkerCommitteeParticipation,
  WorkerOccupationalExam,
  WorkerAuditEntry,
  PilaPayrollRecord,
  CopasstGlobalState,
  VigiaProfile,
  VigiaActuation,
  CopasstMember,
  CopasstCandidate,
  CopasstMeeting,
  CopasstMeetingCommitment,
  CopasstFindingItem,
  CopasstTrainingCourse,
  CopasstMechanismType,
  CclGlobalState,
  CclComplaintCase,
  CclComplaintStatus,
  CclCommitmentItem,
  CclHearingRecord,
  CclFollowUpRecord,
  CclMeeting,
  CclEvidenceAttachment,
  CclProtocolDocument,
  TrainingGlobalState,
  TrainingPlanActivity,
  TrainingRescheduleHistoryEntry,
  VirtualCourse,
  VirtualCertificate,
  InductionPackage,
  AiTrainingSuggestion,
  TrainingAttendanceEntry,
  SstPolicyDocument,
  SstObjectiveItem,
  SstObjectiveFollowUp,
  SstObjectiveDeviationAction,
  SstPolicyRevisionRecord,
  SstPolicyObjectivesState,
  InitialEvaluationState,
  InitialEvaluationItem,
  InitialEvaluationAction,
  InitialEvaluationOverallStatus,
  DocumentManagementState,
  DocumentControlProcedure,
  ControlledDocument,
  DocumentTypeCatalogItem,
  DocumentProcessCatalogItem,
  AccountabilityState,
  AccountabilityReport,
  AccountabilityConsolidatedReport,
  AnnualPlanActivity,
  WorkerPatMetrics,
  LegalMatrixState,
  LegalRequirementItem,
  LegalRequirementsProcedure,
  LegalProcedureSection,
  LegalChangeAlert,
  LegalMatrixMetrics,
  CommunicationState,
  CommunicationMatrixItem,
  CommunicationStakeholder,
  CommunicationChannel,
  SstQrReport,
  CommunicationProcedure,
  CommunicationProcedureSection,
  CommunicationEffectivenessEvaluation,
  CommunicationMetrics,
  ProcurementContractorsState,
  ProcurementRequisition,
  EppHomologationItem,
  ChemicalProductEvaluation,
  ContractorCompany,
  ContractorWorker,
  HighRiskWorkPermit,
  ContractorPerformanceEvaluation,
  SstConceptStatus,
  ChangeManagementRecord,
  ChangeProcedure18Sections,
  ChangeStatus,
  PreChangeHazardAssessment,
  CopasstConcept,
  TransitionActionItem,
  PostImplementationVerification,
  OccupationalHealthState,
  OccupationalMedicalExamRecord,
  ProfesiogramItem,
  MedicalRestrictionCase,
  HealthPromotionProgram,
  HygieneSanitationInspection,
  AtelGlobalState,
  AtelRecord,
  InvestigationRes1401Details,
  EpidemiologyGlobalState,
  AbsenteeismMedicalRecord,
  MonthlyIndicatorValue,
  MinIndicatorType
} from '@/types';
import { initialPilaRecords } from './mock-pila-data';
import { initialCopasstGlobalState } from './copasst-mock-data';
import { initialCclGlobalState } from './ccl-mock-data';
import { INITIAL_TRAINING_STATE } from './training-mock-data';
import { INITIAL_SST_POLICY, INITIAL_SST_OBJECTIVES } from './policy-objectives-mock';
import { INITIAL_EVALUATION_STATE, calculateInitialEvaluationMetrics } from './initial-evaluation-mock';
import {
  INITIAL_DOCUMENT_MANAGEMENT_STATE,
  generateNextDocumentCode,
  calculateDocumentMetrics,
  DEFAULT_CONTROL_PROCEDURE
} from './document-management-mock';
import {
  INITIAL_ACCOUNTABILITY_STATE,
  calculateWorkerPatMetrics,
  generateAccountabilityDocCode
} from './accountability-mock';
import {
  INITIAL_LEGAL_MATRIX_STATE,
  calculateLegalMatrixMetrics,
  DEFAULT_LEGAL_PROCEDURE
} from './legal-matrix-mock';
import {
  initialCommunicationState,
  calculateCommunicationMetrics
} from './communication-mock';
import {
  initialProcurementState,
  calculateProcurementMetrics
} from './procurement-mock';
import {
  initialChangeManagementRecords,
  initialChangeProcedure18Sections
} from './change-management-mock';
import { initialOccupationalHealthState } from './occupational-health-mock';
import { initialAtelGlobalState } from './atel-investigation-mock';
import { initialEpidemiologyGlobalState } from './epidemiology-indicators-mock';
import {
  HazardsIdentificationGlobalState,
  Gtc45HazardItem,
  UnsafeConditionReport,
  MatrixRevisionLog,
  ChemicalSgaProduct,
  IndustrialHygieneMeasurement
} from '@/types/hazards-identification';
import {
  initialGtc45Hazards,
  initialUnsafeReports,
  initialRevisionLogs,
  initialChemicalProducts,
  initialHygieneMeasurements,
  initialHazardsProcedure,
  calculateGtc45Risk
} from './hazards-identification-mock';
import {
  HierarchyControlApplication,
  BehaviorObservation,
  SafeWorkProcedure,
  SstHighRiskWorkPermit,
  PeriodicSafetyInspection,
  EquipmentAssetCard,
  MaintenanceWorkOrder,
  EppMatrixDefinition,
  EppDeliveryRecord,
  PreventionControlsProcedure,
  PreventionControlsGlobalState
} from '@/types/prevention-controls';
import {
  initialHierarchyControls,
  initialBehaviorObservations,
  initialSafeWorkProcedures,
  initialWorkPermits,
  initialSafetyInspections,
  initialEquipmentCards,
  initialMaintenanceOrders,
  initialEppCatalog,
  initialEppDeliveries,
  initialPreventionControlsProcedure
} from './prevention-controls-mock';
import {
  ThreatIdentificationItem,
  ThreatVulnerabilityMatrixItem,
  EmergencyOperationProcedure,
  EvacuationRoutePlan,
  BrigadeMember,
  BrigadeTrainingCourse,
  EmergencyResourceItem,
  EmergencyDrillRecord,
  EmergencyManagementProcedure,
  EmergencyManagementGlobalState
} from '@/types/emergency-management';
import {
  initialThreats,
  initialVulnerabilityMatrix,
  initialPons,
  initialEvacuationPlans,
  initialBrigadeMembers,
  initialBrigadeTrainings,
  initialEmergencyResources,
  initialEmergencyDrills,
  initialEmergencyProcedure
} from './emergency-management-mock';
import {
  TechnicalIndicatorRecord,
  InternalAuditProgram,
  AnnualManagementReview,
  VerificationProcedure,
  VerificationGlobalState
} from '@/types/verification-audit';
import {
  initialIndicators,
  initialAuditPrograms,
  initialManagementReviews,
  initialVerificationProcedure
} from './verification-audit-mock';
import {
  SstImprovementAction,
  ArlAuthorityRecommendation,
  InstitutionalImprovementPlan,
  ImprovementProcedure,
  ImprovementGlobalState
} from '@/types/continuous-improvement';
import {
  initialImprovementActions,
  initialArlRecommendations,
  initialInstitutionalImprovementPlan,
  initialImprovementProcedure,
  initialImprovementGlobalState
} from './continuous-improvement-mock';
import {
  AnnualWorkPlanDocument,
  AnnualPlanActivityItem,
  MonthScheduleItem,
  AnnualPlanCalculatedMetrics
} from '@/types/annual-work-plan';
import {
  createDefaultAnnualWorkPlanDocument,
  calculateAnnualPlanMetrics,
  generateMonthlyOccurrences
} from './annual-work-plan-mock';
import { initialMasterWorkers } from './worker-mock-data';
import {
  initialOrganization,
  initialSharedAssets,
  initialFindings,
  initialAcpmActions,
  initialEvidences,
  initialTasks,
  initialAudits,
  initialGhgRecords,
  initialPesvVehicles,
  initialPesvDrivers,
  initialPgirsRecords,
  initialSstHazards
} from './mock-data';
import {
  master60Standards,
  initialSstResponsible,
  initialSstBudgetItems,
  initialSstBudgetState
} from './sst-standards-data';
import {
  defaultCompanyCharacterization,
  characterizationArchetypes,
  initialValidationDecisions,
  initialCharacterizationHistory
} from './characterization-mock';
import {
  extractStructuredVariables,
  calculateSstStandardsCount,
  withDerivedValues,
  calculatePesvLevel,
  evaluateApplicability,
  detectCharacterizationDiffs
} from './applicability-engine';

interface AppContextType {
  // Caracterización Inteligente & Motor de Aplicabilidad
  characterization: CompanyCharacterization;
  applicabilityProfile: {
    evaluations: ModuleEvaluation[];
    allRequirements: RequirementEvaluation[];
    proposal: CommercialProposal;
  };
  validationDecisions: ValidationDecision[];
  characterizationHistory: CharacterizationVersion[];
  updateCharacterization: (newValues: Partial<CompanyCharacterization>, author?: string, reason?: string) => void;
  applyCharacterizationToPlatform: (selectedModules: ModuleType[]) => void;
  addValidationDecision: (decision: Omit<ValidationDecision, 'id' | 'timestamp'>) => void;
  loadCharacterizationArchetype: (archetypeId: string) => void;
  isCharacterizationWizardOpen: boolean;
  setIsCharacterizationWizardOpen: (open: boolean) => void;
  activeWizardStep: number;
  setActiveWizardStep: (step: number) => void;

  // Borrador de la caracterización (guardado automático en el navegador)
  draftSavedAt: string | null;
  /** Cambia cuando se restaura o reinicia el borrador, para que el cuestionario se resincronice. */
  draftVersion: number;
  restoredDraftStep: number | null;
  saveWizardModules: (modules: ModuleType[]) => void;
  resetCharacterizationDraft: () => void;

  // Portal View (Página Principal / Landing / Wizard / Demo / App)
  portalView: PortalView;
  setPortalView: (view: PortalView) => void;

  // Checkout & Correo de Activación con Credenciales
  lastActivationEmail: ActivationEmailData | null;
  sendActivationEmail: (data: ActivationEmailData) => void;
  isEmailModalOpen: boolean;
  setIsEmailModalOpen: (open: boolean) => void;
  isCheckoutModalOpen: boolean;
  setIsCheckoutModalOpen: (open: boolean) => void;

  // Organization
  organization: Organization;
  updateOrganization: (org: Partial<Organization>) => void;
  toggleModule: (module: ModuleType) => void;

  // Navigation
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sstTargetSubTab: string | null;
  setSstTargetSubTab: (subTab: string | null) => void;

  // Shared Assets (Principio: Un dato -> Múltiples usos)
  assets: SharedAsset[];
  addAsset: (asset: Omit<SharedAsset, 'id'>) => void;

  // Findings (Motor Central de Hallazgos)
  findings: Finding[];
  addFinding: (finding: Omit<Finding, 'id' | 'code' | 'createdAt'>, sendDirectToAcpm?: boolean) => string;

  // ACPM (Matriz Central ACPM)
  acpmActions: AcpmAction[];
  updateAcpmStatus: (id: string, newStatus: AcpmStatus, comment?: string) => void;
  addAcpmRootCause: (id: string, method: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS', causes: string[]) => void;
  attachEvidenceToAcpm: (acpmId: string, evidenceId: string) => void;
  uploadAndAttachEvidenceToAcpm: (acpmId: string, evidenceData: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'>) => Evidence;
  detachEvidenceFromAcpm: (acpmId: string, evidenceId: string) => void;
  verifyAcpmEfficacy: (acpmId: string, result: 'EFICAZ' | 'NO_EFICAZ', notes: string, verifierName: string) => void;
  createManualAcpm: (action: Omit<AcpmAction, 'id' | 'code' | 'history'>) => void;

  // Evidences (Motor Polimórfico Central)
  evidences: Evidence[];
  addEvidence: (evidence: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'>) => Evidence;

  // Tasks (Centro "¿Qué tengo pendiente?")
  tasks: Task[];
  toggleTaskStatus: (taskId: string) => void;
  addTask: (task: Omit<Task, 'id'>) => void;

  // Audits (Auditoría Inteligente Transversal)
  audits: Audit[];
  updateAuditChecklistItem: (auditId: string, itemId: string, status: AuditChecklistStatus, notes: string) => void;
  generateFindingFromAuditItem: (auditId: string, itemId: string, findingData: Partial<Finding>) => void;

  // Environmental & Huella de Carbono
  ghgRecords: GhgEmissionRecord[];
  addGhgRecord: (record: Omit<GhgEmissionRecord, 'id' | 'totalKgCO2eq'>) => void;
  pgirsRecords: PgirsRecord[];
  addPgirsRecord: (record: Omit<PgirsRecord, 'id'>) => void;

  // PESV
  pesvVehicles: PesvVehicle[];
  pesvDrivers: PesvDriver[];
  addPesvVehicle: (vehicle: Omit<PesvVehicle, 'id'>) => void;
  addPesvDriver: (driver: Omit<PesvDriver, 'id'>) => void;

  // SST (Resolución 0312 / Decreto 1072 - 60 Estándares)
  sstHazards: SstHazardItem[];
  addSstHazard: (hazard: Omit<SstHazardItem, 'id'>) => void;
  sstStandards: SstStandardDefinition[];
  updateStandardStatus: (standardId: string, status: SstStandardStatus, notes?: string) => void;
  attachEvidenceToStandard: (standardId: string, evidenceId: string) => void;
  sstResponsible: SstResponsibleProfile;
  updateSstResponsible: (profile: Partial<SstResponsibleProfile>) => void;
  sstBudgetItems: SstBudgetItem[];
  addSstBudgetItem: (item: Omit<SstBudgetItem, 'id'>) => void;
  updateSstBudgetItem: (id: string, item: Partial<SstBudgetItem>) => void;
  deleteSstBudgetItem: (id: string) => void;
  sstBudgetState: SstBudgetState;
  updateSstBudgetApproval: (status: SstBudgetState['status'], comment?: string, role?: SimulatedRole, userName?: string) => void;
  flagBudgetItemObservation: (itemId: string, comment: string) => void;
  resolveBudgetItemObservation: (itemId: string) => void;
  signBudgetParty: (party: 'manager' | 'financial' | 'sstLeader', signerData: DigitalSignatureInfo) => void;
  addCopasstBudgetReview: (review: Omit<CopasstBudgetReview, 'id' | 'timestamp'>) => void;
  updateFinancialOfficerConfig: (title: string, name: string, doc: string) => void;
  currentSimulatedRole: SimulatedRole;
  setCurrentSimulatedRole: (role: SimulatedRole) => void;

  // Base Maestra de Trabajadores (Expediente Digital Transversal 360°)
  workers: MasterWorker[];
  addWorker: (
    workerData: Omit<MasterWorker, 'id' | 'createdAt' | 'updatedAt' | 'auditTrail' | 'laborHistory'> & { initialLaborNotes?: string },
    userName?: string
  ) => MasterWorker;
  updateWorker: (id: string, updates: Partial<MasterWorker>, reason?: string, userName?: string) => void;
  recordLaborChange: (
    workerId: string,
    entry: Omit<WorkerLaborHistoryEntry, 'id' | 'registeredBy'>,
    userName?: string
  ) => void;
  addWorkerDocument: (
    workerId: string,
    doc: Omit<WorkerDigitalDocument, 'id' | 'uploadedAt' | 'status'>,
    userName?: string
  ) => void;
  recordEppDelivery: (
    workerId: string,
    delivery: Omit<WorkerEppDeliveryRecord, 'id'>,
    userName?: string
  ) => void;
  recordTrainingAttendance: (
    workerId: string,
    training: Omit<WorkerTrainingRecord, 'id'>,
    userName?: string
  ) => void;
  recordCommitteeAssignment: (
    workerId: string,
    committee: Omit<WorkerCommitteeParticipation, 'id'>,
    userName?: string
  ) => void;
  recordOccupationalExam: (
    workerId: string,
    exam: Omit<WorkerOccupationalExam, 'id'>,
    userName?: string
  ) => void;
  deleteWorker: (id: string, reason?: string, userName?: string) => void;
  getWorkerById: (id: string) => MasterWorker | undefined;
  getWorkerByDoc: (docNumber: string) => MasterWorker | undefined;
  assignWorkerAsSstResponsible: (workerId: string) => void;

  // Seguridad Social & Planillas PILA (Estándares 1.1.4 y 1.1.5)
  pilaRecords: PilaPayrollRecord[];
  addPilaRecord: (record: Omit<PilaPayrollRecord, 'id' | 'uploadedAt'>) => PilaPayrollRecord;
  deletePilaRecord: (id: string) => void;

  // COPASST / Vigía de SST (Estándares 1.1.6 y 1.1.7 - Dec. 1072 / Res. 0312 / Res. 2013)
  copasstState: CopasstGlobalState;
  setCopasstMechanism: (mechanism: CopasstMechanismType) => void;
  updateVigiaProfile: (profile: Partial<VigiaProfile>) => void;
  addVigiaActuation: (actuation: Omit<VigiaActuation, 'id' | 'registeredBy'>) => void;
  registerCopasstCandidate: (workerId: string, proposalBrief?: string) => void;
  castCopasstVote: (voterDocNumber: string, candidateId: string) => { success: boolean; message: string };
  closeCopasstElection: () => void;
  setEmployerRepresentatives: (principalWorkerId: string, suplenteWorkerId?: string) => void;
  saveCopasstConformationAct: (actNumber: string, actDate: string) => void;
  saveCopasstInstallationAct: (presidentWorkerId: string, secretaryWorkerId: string, date: string) => void;
  addCopasstMeeting: (meeting: Omit<CopasstMeeting, 'id' | 'actaCode'>) => CopasstMeeting;
  updateCopasstMeeting: (meetingId: string, updatedData: Partial<CopasstMeeting>) => void;
  signMeetingMember: (meetingId: string, workerId: string) => void;
  signMeetingAllMembers: (meetingId: string) => void;
  uploadScannedMeetingAct: (meetingId: string, fileData: { fileName: string; fileBase64: string; fileSize: string }) => void;
  updateCopasstDocumentNotes: (docType: 'CONFORMATION' | 'INSTALLATION' | 'ELECTION' | 'VIGIA', notes: string) => void;
  toggleCopasstCommitmentStatus: (commitmentId: string, newStatus: CopasstMeetingCommitment['status']) => void;
  createCopasstFinding: (finding: Omit<CopasstFindingItem, 'id' | 'status' | 'sentToAcpm'>, sendDirectToAcpm?: boolean) => void;
  addCopasstTraining: (training: Omit<CopasstTrainingCourse, 'id'>) => void;

  // Comité de Convivencia Laboral - CCL (Estándar 1.1.8 - Resolución 3461 de 2025)
  cclState: CclGlobalState;
  registerCclComplaint: (complaintData: {
    channel: CclComplaintCase['channel'];
    complainantWorkerId: string;
    respondentWorkerId: string;
    witnessesText?: string;
    incidentDates: string;
    incidentLocation: string;
    factsDescription: string;
    evidences?: CclEvidenceAttachment[];
  }) => CclComplaintCase;
  updateCclComplaintStage: (caseId: string, newStage: CclComplaintStatus, notes?: string, nextDueDate?: string) => void;
  recordCclHearing: (caseId: string, party: 'complainant' | 'respondent', hearingData: CclHearingRecord) => void;
  recordCclDialogueSession: (caseId: string, sessionData: { date: string; attendees: string[]; summary: string; agreementReached: boolean; actCode?: string }) => void;
  addCclCommitment: (caseId: string, commitment: Omit<CclCommitmentItem, 'id' | 'status'>) => void;
  toggleCclCommitmentStatus: (caseId: string, commitmentId: string, newStatus: CclCommitmentItem['status']) => void;
  addCclFollowUp: (caseId: string, followUp: Omit<CclFollowUpRecord, 'id'>) => void;
  closeCclComplaint: (caseId: string, closureData: { reason: NonNullable<CclComplaintCase['closure']>['closureReason']; summary: string; generateAcpmAction?: boolean; acpmDescription?: string }) => void;
  registerCclCandidate: (workerId: string, proposalBrief?: string) => { success: boolean; message: string };
  castCclVote: (voterDocNumber: string, candidateId: string) => { success: boolean; message: string };
  closeCclElection: () => void;
  setEmployerCclRepresentatives: (principalWorkerId: string, alternateWorkerId: string) => void;
  signCclConfidentiality: (workerId: string) => void;
  signCclMeetingMember: (meetingId: string, workerId: string) => void;
  signCclMeetingAllMembers: (meetingId: string) => void;
  uploadScannedCclMeetingAct: (meetingId: string, fileData: { fileName: string; fileBase64: string; fileSize: string }) => void;
  addCclMeeting: (meeting: Omit<CclMeeting, 'id' | 'actaCode' | 'membersSignatures' | 'isClosed'>) => CclMeeting;
  updateCclMeeting: (meetingId: string, updatedData: Partial<CclMeeting>) => void;
  updateCclRegulation: (newText: string) => void;
  updateCclDocumentNotes: (docType: string, notes: string) => void;
  updateCclProtocol: (protocolId: string, updatedFields: Partial<CclProtocolDocument>) => void;

  // Capacitación, Formación, Inducción y Aula Virtual (Estándar 1.2 - Res. 0312 / Dec. 1072 Art. 2.2.4.6.11)
  trainingState: TrainingGlobalState;
  addTrainingActivity: (activity: Omit<TrainingPlanActivity, 'id' | 'rescheduleHistory' | 'attendees' | 'attendeesCount' | 'attendanceRate' | 'createdAt' | 'updatedAt'>) => TrainingPlanActivity;
  updateTrainingActivity: (activityId: string, updates: Partial<TrainingPlanActivity>, reason?: string, userName?: string) => void;
  rescheduleTrainingActivity: (activityId: string, newDate: string, reason: string, userName?: string) => void;
  markTrainingNotExecuted: (activityId: string, reason: string, observation?: string, rescheduleDecision?: string) => void;
  recordTrainingExecution: (
    activityId: string,
    actualData: {
      actualDate: string;
      actualDurationHours: number;
      attendees: TrainingAttendanceEntry[];
      evidenceFileNames?: string[];
      observations?: string;
    }
  ) => void;
  completeVirtualCourseForWorker: (data: {
    courseId: string;
    workerDocNumber: string;
    workerName: string;
    scorePercentage: number;
    answers: Record<string, number>;
  }) => { success: boolean; certificate?: VirtualCertificate; message: string };
  assignWorkerInduction: (workerId: string, type: 'INDUCCION' | 'REINDUCCION', dueDate: string) => void;
  completeWorkerInduction: (inductionId: string, score: number, evaluatorName: string, evidenceFileName?: string) => void;
  approveAiTrainingSuggestion: (suggestionId: string, scheduledMonth: number, scheduledDate: string) => void;
  discardAiTrainingSuggestion: (suggestionId: string) => void;
  addVirtualCourse: (course: Omit<VirtualCourse, 'id' | 'code' | 'version' | 'publicEnrollmentUrlToken'>) => VirtualCourse;
  updateVirtualCourse: (courseId: string, updates: Partial<VirtualCourse>) => void;

  // Política y Objetivos del SG-SST (Estándares 2.1.1 y 2.1.2 - Dec. 1072 & Res. 0312)
  policyObjectivesState: SstPolicyObjectivesState;
  updateSstPolicy: (policyUpdates: Partial<SstPolicyDocument>) => void;
  signSstPolicyLegalRep: () => void;
  addSstPolicyRevision: (revision: Omit<SstPolicyRevisionRecord, 'id'>) => void;
  addSstObjective: (objectiveData: Omit<SstObjectiveItem, 'id' | 'createdAt' | 'updatedAt' | 'followUps' | 'deviations'>) => SstObjectiveItem;
  updateSstObjective: (id: string, updates: Partial<SstObjectiveItem>) => void;
  deleteSstObjective: (id: string) => void;
  addSstObjectiveFollowUp: (objectiveId: string, followUp: Omit<SstObjectiveFollowUp, 'id'>) => void;
  addSstObjectiveDeviation: (objectiveId: string, deviation: Omit<SstObjectiveDeviationAction, 'id' | 'registeredAt'>, sendDirectToAcpm?: boolean) => void;

  // Evaluación Inicial del SG-SST (Decreto 1072/2015 Art. 2.2.4.6.16 & Estándar 2.1.3)
  initialEvaluationState: InitialEvaluationState;
  updateInitialEvaluationItem: (itemId: string, updates: Partial<InitialEvaluationItem>) => void;
  addInitialEvaluationAction: (actionData: Omit<InitialEvaluationAction, 'id' | 'createdAt'>) => InitialEvaluationAction;
  updateInitialEvaluationAction: (actionId: string, updates: Partial<InitialEvaluationAction>) => void;
  setInitialEvaluationOverallStatus: (status: InitialEvaluationOverallStatus, approverName?: string) => void;
  updateInitialEvaluationConclusions: (conclusions: string, recommendations: string) => void;
  finalizeEvaluationSnapshot: () => void;
  exportEvaluationActionToAcpm: (actionId: string) => void;

  // Archivo y Retención Documental (Decreto 1072/2015 Art. 2.2.4.6.12 & 2.2.4.6.13, Estándar 2.2.1)
  documentManagementState: DocumentManagementState;
  updateControlProcedureSection: (sectionId: string, content: string, notes?: string) => void;
  resetControlProcedureSectionToDefault: (sectionId: string) => void;
  updateControlProcedureApproval: (approvalData: {
    preparedBy?: { name: string; role: string; date: string; signatureText?: string };
    reviewedBy?: { name: string; role: string; date: string; signatureText?: string };
    approvedBy?: { name: string; role: string; date: string; signatureText?: string };
    status?: DocumentControlProcedure['status'];
    version?: string;
  }) => void;
  approveDocumentControlProcedure: (approvedByName: string, approvedByRole: string) => void;
  addControlledDocument: (doc: Omit<ControlledDocument, 'id' | 'code' | 'currentVersion' | 'versionHistory' | 'createdAt' | 'updatedAt'> & { customConsecutive?: number }) => ControlledDocument;
  updateControlledDocument: (id: string, updates: Partial<ControlledDocument>) => void;
  createNewDocumentVersion: (id: string, changeSummary: string, approvedBy: string, fileUrl?: string) => void;
  addExternalDocument: (data: {
    title: string;
    description: string;
    system: ControlledDocument['system'];
    processId: string;
    documentTypeId: string;
    responsible: string;
    externalSource: string;
    externalIssueDate: string;
    externalCode?: string;
    fileUrl?: string;
    retentionYears?: number;
    retentionBasis?: string;
    confidentiality?: ControlledDocument['confidentiality'];
    physicalLocation?: string;
  }) => ControlledDocument;
  addDocumentTypeCatalog: (typeItem: Omit<DocumentTypeCatalogItem, 'isSystemDefault'>) => void;
  addDocumentProcessCatalog: (processItem: Omit<DocumentProcessCatalogItem, 'isSystemDefault'>) => void;
  updateDocumentTypeCatalog: (id: string, updates: Partial<DocumentTypeCatalogItem>) => void;
  updateDocumentProcessCatalog: (id: string, updates: Partial<DocumentProcessCatalogItem>) => void;

  // Rendición de Cuentas sobre el Desempeño en SST (Estándar 2.3.1, Dec. 1072 Art. 2.2.4.6.8 Num. 3)
  accountabilityState: AccountabilityState;
  setCurrentAccountabilityPeriod: (period: string) => void;
  updateAccountabilityReport: (reportId: string, updates: Partial<AccountabilityReport>) => void;
  submitAccountabilityForReview: (reportId: string) => void;
  reviewAndFinalizeAccountability: (reportId: string, reviewData: {
    reviewerObservations: string;
    approved: boolean;
    reviewerId?: string;
    reviewerName: string;
    reviewerPosition: string;
  }) => void;
  generateConsolidatedAccountabilityReport: (period: string, managerName?: string) => AccountabilityConsolidatedReport;
  registerAccountabilityReportInRepository: (reportId: string) => void;

  // Matriz de Requisitos Legales (Estándar 2.4.1, Dec. 1072 Art. 2.2.4.6.8 Num. 2 y Art. 2.2.4.6.12 Num. 15)
  legalMatrixState: LegalMatrixState;
  updateLegalRequirement: (requirementId: string, updates: Partial<LegalRequirementItem>) => void;
  addLegalRequirement: (item: Omit<LegalRequirementItem, 'id' | 'createdAt' | 'updatedAt'>) => void;
  deleteLegalRequirement: (requirementId: string) => void;
  evaluateLegalRequirement: (requirementId: string, evaluation: {
    complianceStatus: LegalRequirementItem['complianceStatus'];
    evidenceExisting: string;
    evidenceEvaluationNotes: string;
    evaluatorName: string;
    evaluationDate?: string;
    findings?: string;
    improvementAction?: string;
  }) => void;
  updateLegalProcedureSection: (sectionId: string, content: string) => void;
  resetLegalProcedureSectionToDefault: (sectionId: string) => void;
  approveLegalProcedure: (approverName: string, approverPosition: string) => void;
  registerLegalMatrixInRepository: (type: 'MATRIZ' | 'PROCEDIMIENTO' | 'DIAGNOSTICO') => void;

  // Mecanismos de Comunicación Interna y Externa en SST (Estándar 2.5.1, Dec. 1072 Art. 2.2.4.6.14)
  communicationState: CommunicationState;
  addCommunicationItem: (item: Omit<CommunicationMatrixItem, 'id' | 'updatedAt'>) => void;
  updateCommunicationItem: (itemId: string, updates: Partial<CommunicationMatrixItem>) => void;
  deleteCommunicationItem: (itemId: string) => void;
  addCommunicationStakeholder: (stakeholder: Omit<CommunicationStakeholder, 'id'>) => void;
  updateCommunicationStakeholder: (id: string, updates: Partial<CommunicationStakeholder>) => void;
  addCommunicationChannel: (channel: Omit<CommunicationChannel, 'id'>) => void;
  updateCommunicationChannel: (id: string, updates: Partial<CommunicationChannel>) => void;
  createQrReport: (reportData: Omit<SstQrReport, 'id' | 'consecutive' | 'updatedAt' | 'internalNotes'>) => SstQrReport;
  updateQrReport: (reportId: string, updates: Partial<SstQrReport>) => void;
  addQrReportInternalNote: (reportId: string, noteText: string, author?: string) => void;
  generateAcpmFromQrReport: (reportId: string, acpmData: {
    title: string;
    immediateAction: string;
    correctiveAction: string;
    responsibleName: string;
    responsibleEmail: string;
    dueDate: string;
    priority: 'ALTA' | 'MEDIA' | 'BAJA';
    rootCauses?: string[];
  }) => string;
  updateCommunicationProcedureSection: (sectionId: string, content: string) => void;
  resetCommunicationProcedureSectionToDefault: (sectionId: string) => void;
  approveCommunicationProcedure: (approverName: string) => void;
  addCommunicationEffectivenessEvaluation: (evalData: Omit<CommunicationEffectivenessEvaluation, 'id'>) => void;
  registerCommunicationInRepository: (type: 'MATRIZ' | 'PROCEDIMIENTO' | 'INFORME_DIAGNOSTICO') => void;

  // Adquisiciones, Compras y Contratistas en SST (Estándares 2.6.1 y 2.7.1, Dec. 1072 Arts. 2.2.4.6.27 y 2.2.4.6.28)
  procurementState: ProcurementContractorsState;
  addProcurementRequisition: (req: Omit<ProcurementRequisition, 'id' | 'consecutive'>) => void;
  updateProcurementRequisition: (reqId: string, updates: Partial<ProcurementRequisition>) => void;
  evaluateProcurementConcept: (reqId: string, concept: SstConceptStatus, observations: string, evaluatorName: string) => void;
  verifyPhysicalReception: (reqId: string, status: 'CONFORME' | 'NO_CONFORME', notes: string) => void;
  addEppHomologation: (item: Omit<EppHomologationItem, 'id'>) => void;
  updateEppHomologation: (id: string, updates: Partial<EppHomologationItem>) => void;
  addChemicalEvaluation: (item: Omit<ChemicalProductEvaluation, 'id'>) => void;
  updateChemicalEvaluation: (id: string, updates: Partial<ChemicalProductEvaluation>) => void;
  addContractorCompany: (contractor: Omit<ContractorCompany, 'id'>) => void;
  updateContractorCompany: (id: string, updates: Partial<ContractorCompany>) => void;
  addContractorWorker: (contractorId: string, worker: Omit<ContractorWorker, 'id'>) => void;
  updateContractorWorker: (contractorId: string, workerId: string, updates: Partial<ContractorWorker>) => void;
  createWorkPermit: (permit: Omit<HighRiskWorkPermit, 'id' | 'consecutive'>) => void;
  closeWorkPermit: (permitId: string, remarks: string) => void;
  addContractorEvaluation: (evalData: Omit<ContractorPerformanceEvaluation, 'id' | 'consecutive'>) => void;
  generateAcpmFromContractorEvaluation: (evalId: string, correctiveAction: string, responsibleName: string, dueDate: string) => string;
  updateProcurementProcedureSection: (sectionId: string, content: string) => void;
  resetProcurementProcedureSectionToDefault: (sectionId: string) => void;
  approveProcurementProcedure: (approverName: string) => void;
  registerProcurementInRepository: (type: 'PROCEDIMIENTO' | 'MANUAL_CONTRATISTAS' | 'EVALUACION_PERIODO') => void;

  // Gestión del Cambio (Estándar 2.8.1, Dec. 1072 Art. 2.2.4.6.26)
  changeManagementRecords: ChangeManagementRecord[];
  changeProcedure: ChangeProcedure18Sections;
  addChangeRequest: (request: Omit<ChangeManagementRecord, 'id' | 'code' | 'status' | 'hazardAssessments' | 'transitionPlan' | 'signatures' | 'retentionYears'>) => void;
  updateChangeStatus: (id: string, newStatus: ChangeStatus) => void;
  addHazardAssessmentToChange: (changeId: string, assessment: Omit<PreChangeHazardAssessment, 'id'>) => void;
  registerCopasstConceptToChange: (changeId: string, concept: CopasstConcept) => void;
  addTransitionActionItem: (changeId: string, item: Omit<TransitionActionItem, 'id' | 'status'>) => void;
  toggleTransitionActionItem: (changeId: string, itemId: string, newStatus: TransitionActionItem['status']) => void;
  completePostVerification: (changeId: string, verification: PostImplementationVerification) => void;
  signChangeRequest: (changeId: string, role: 'MANAGER' | 'SST_LEADER') => void;
  generateAcpmFromChange: (changeId: string, description: string, priority: 'ALTA' | 'CRITICA' | 'MEDIA', responsibleName: string, dueDate: string) => string;
  updateChangeProcedureSection: (sectionNumber: number, content: string) => void;
  resetChangeProcedureSectionToDefault: (sectionNumber: number) => void;
  approveChangeProcedure: (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => void;
  registerChangeInRepository: (changeId?: string) => void;

  // Gestión de la Salud y Medicina Laboral (Estándares 3.1.1 al 3.1.9, Dec. 1072 Art. 2.2.4.6.24)
  occupationalHealthState: OccupationalHealthState;
  addOccupationalExam: (exam: Omit<OccupationalMedicalExamRecord, 'id' | 'status'>) => void;
  updateOccupationalExam: (id: string, updates: Partial<OccupationalMedicalExamRecord>) => void;
  addProfesiogramItem: (item: Omit<ProfesiogramItem, 'id'>) => void;
  updateProfesiogramItem: (id: string, updates: Partial<ProfesiogramItem>) => void;
  transmitProfesiogramToIps: (id: string) => void;
  addMedicalRestriction: (res: Omit<MedicalRestrictionCase, 'id'>) => void;
  updateMedicalRestriction: (id: string, updates: Partial<MedicalRestrictionCase>) => void;
  generateAcpmFromRestriction: (restrictionId: string, description: string, responsibleName: string, dueDate: string) => string;
  addHealthPromotionSession: (programId: string, participants: number) => void;
  addHygieneInspection: (insp: Omit<HygieneSanitationInspection, 'id'>) => void;
  updateHealthProcedureSection: (sectionNumber: number, content: string) => void;
  resetHealthProcedureSectionToDefault: (sectionNumber: number) => void;
  approveHealthProcedure: (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => void;
  registerHealthInRepository: (type: 'DIAGNOSTICO' | 'PROFESIOGRAMA' | 'CONVENIO_CUSTODIA' | 'PROCEDIMIENTO') => void;

  // Registro, Reporte e Investigación de ATEL (Estándares 3.2.1, 3.2.2 y 3.2.3, Dec. 1072 Art. 2.2.4.6.32 y Res. 1401 de 2007)
  atelGlobalState: AtelGlobalState;
  addAtelRecord: (record: Omit<AtelRecord, 'id' | 'code' | 'reportStatus' | 'investigationStatus'>) => void;
  updateAtelRecord: (id: string, updates: Partial<AtelRecord>) => void;
  addInvestigationToAtel: (atelId: string, investigation: InvestigationRes1401Details) => void;
  transmitInvestigationToArl: (atelId: string, arlFilingRef: string) => void;
  generateAcpmFromAtel: (atelId: string, description: string, responsibleName: string, dueDate: string) => string;
  updateAtelProcedureSection: (sectionNumber: number, content: string) => void;
  resetAtelProcedureSectionToDefault: (sectionNumber: number) => void;
  approveAtelProcedure: (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => void;
  registerAtelInRepository: (atelId?: string) => void;

  // Vigilancia Epidemiológica e Indicadores Mínimos (Estándares 3.3.1 y 3.3.2, Res. 0312 Art. 30)
  epidemiologyGlobalState: EpidemiologyGlobalState;
  addAbsenteeismRecord: (recordData: Omit<AbsenteeismMedicalRecord, 'id' | 'code'>) => void;
  updateAbsenteeismRecord: (id: string, updates: Partial<AbsenteeismMedicalRecord>) => void;
  updateMonthlyIndicatorAnalysis: (indicatorType: MinIndicatorType, month: string, analysis: string, improvementAction?: string) => void;
  generateAcpmFromIndicatorAlert: (indicatorType: MinIndicatorType, month: string, description: string, responsibleName: string, dueDate: string) => string;
  updateEpidemiologyProcedureSection: (sectionNumber: number, content: string) => void;
  resetEpidemiologyProcedureSectionToDefault: (sectionNumber: number) => void;
  approveEpidemiologyProcedure: (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => void;
  registerEpidemiologyInRepository: () => void;

  // Gestión de Peligros, Evaluación de Riesgos, SGA e Higiene (Estándares 4.1.1 al 4.1.4)
  hazardsGlobalState: HazardsIdentificationGlobalState;
  addGtc45Hazard: (item: Omit<Gtc45HazardItem, 'id'>) => void;
  updateGtc45Hazard: (id: string, updates: Partial<Gtc45HazardItem>) => void;
  deleteGtc45Hazard: (id: string) => void;
  addUnsafeConditionReport: (report: Omit<UnsafeConditionReport, 'id' | 'consecutive'>) => void;
  updateUnsafeConditionStatus: (id: string, status: UnsafeConditionReport['status'], copasstConcept?: string, linkedAcpmId?: string) => void;
  recordMatrixUpdateTrigger: (log: Omit<MatrixRevisionLog, 'id' | 'revisionCode'>) => void;
  addChemicalProduct: (product: Omit<ChemicalSgaProduct, 'id'>) => void;
  updateChemicalProduct: (id: string, updates: Partial<ChemicalSgaProduct>) => void;
  addHygieneMeasurement: (measurement: Omit<IndustrialHygieneMeasurement, 'id'>) => void;
  updateHygieneMeasurement: (id: string, updates: Partial<IndustrialHygieneMeasurement>) => void;
  updateHazardsProcedureSection: (id: number, content: string) => void;
  resetHazardsProcedureSectionToDefault: (id: number) => void;
  approveHazardsProcedure: (role: 'employer' | 'sstLeader' | 'copasstPresident') => void;
  registerHazardsInRepository: () => void;

  // Medidas de Prevención y Control (Estándares 4.2.1 al 4.2.6)
  preventionControlsGlobalState: PreventionControlsGlobalState;
  addHierarchyControl: (control: Omit<HierarchyControlApplication, 'id'>) => void;
  updateHierarchyControl: (id: string, updates: Partial<HierarchyControlApplication>) => void;
  addBehaviorObservation: (obs: Omit<BehaviorObservation, 'id'>) => void;
  addOperationalWorkPermit: (permit: Omit<SstHighRiskWorkPermit, 'id'>) => void;
  closeOperationalWorkPermit: (id: string, remarks: string) => void;
  addSafetyInspection: (inspection: Omit<PeriodicSafetyInspection, 'id'>) => void;
  closeSafetyInspection: (id: string) => void;
  addEquipmentCard: (card: Omit<EquipmentAssetCard, 'id'>) => void;
  updateEquipmentCard: (id: string, updates: Partial<EquipmentAssetCard>) => void;
  addMaintenanceOrder: (order: Omit<MaintenanceWorkOrder, 'id'>) => void;
  addEppDelivery: (delivery: Omit<EppDeliveryRecord, 'id'>) => void;
  updatePreventionProcedureSection: (id: number, content: string) => void;
  resetPreventionProcedureSectionToDefault: (id: number) => void;
  approvePreventionProcedure: (role: 'employer' | 'sstLeader' | 'copasstPresident') => void;
  registerPreventionInRepository: () => void;

  // Gestión de Amenazas y Emergencias (Estándares 5.1.1, 5.1.2 y 5.1.3 - 10.0% del SG-SST)
  emergencyManagementGlobalState: EmergencyManagementGlobalState;
  addThreat: (threat: Omit<ThreatIdentificationItem, 'id'>) => void;
  updateThreat: (id: string, updates: Partial<ThreatIdentificationItem>) => void;
  updateVulnerabilityMatrixItem: (id: string, updates: Partial<ThreatVulnerabilityMatrixItem>) => void;
  addPonProcedure: (pon: Omit<EmergencyOperationProcedure, 'id'>) => void;
  updatePonProcedure: (id: string, updates: Partial<EmergencyOperationProcedure>) => void;
  addEvacuationPlan: (plan: Omit<EvacuationRoutePlan, 'id'>) => void;
  updateEvacuationPlan: (id: string, updates: Partial<EvacuationRoutePlan>) => void;
  addBrigadeMember: (member: Omit<BrigadeMember, 'id'>) => void;
  updateBrigadeMember: (id: string, updates: Partial<BrigadeMember>) => void;
  addBrigadeTraining: (training: Omit<BrigadeTrainingCourse, 'id'>) => void;
  addEmergencyResource: (resource: Omit<EmergencyResourceItem, 'id'>) => void;
  updateEmergencyResource: (id: string, updates: Partial<EmergencyResourceItem>) => void;
  recordEmergencyDrill: (drill: Omit<EmergencyDrillRecord, 'id'>) => void;
  updateEmergencyProcedureSection: (id: number, content: string) => void;
  resetEmergencyProcedureSectionToDefault: (id: number) => void;
  approveEmergencyProcedure: (role: 'employer' | 'sstLeader' | 'copasstPresident') => void;
  registerEmergencyInRepository: () => void;

  // Verificación del SG-SST (Estándares 6.1.1 al 6.1.5 - 5.0% del SG-SST)
  verificationGlobalState: VerificationGlobalState;
  addTechnicalIndicator: (ind: Omit<TechnicalIndicatorRecord, 'id' | 'latestCalculatedValue' | 'latestStatus' | 'trend' | 'lastCalculatedDate'>) => void;
  updateTechnicalIndicator: (id: string, updates: Partial<TechnicalIndicatorRecord>) => void;
  recordIndicatorMeasurement: (id: string, measurement: TechnicalIndicatorRecord['measurements'][0]) => void;
  addInternalAuditProgram: (audit: Omit<InternalAuditProgram, 'id'>) => void;
  updateInternalAuditProgram: (id: string, updates: Partial<InternalAuditProgram>) => void;
  socializeAuditToCopasst: (auditId: string, actRef: string) => void;
  addAnnualManagementReview: (review: Omit<AnnualManagementReview, 'id'>) => void;
  updateAnnualManagementReview: (id: string, updates: Partial<AnnualManagementReview>) => void;
  signManagementReviewParty: (reviewId: string, party: 'generalManager' | 'sstLeader' | 'copasstPresident') => void;
  updateVerificationProcedureSection: (id: number, content: string) => void;
  resetVerificationProcedureSectionToDefault: (id: number) => void;
  approveVerificationProcedure: (role: 'employer' | 'sstLeader' | 'copasstPresident') => void;
  registerVerificationInRepository: () => void;

  // Mejoramiento del SG-SST (Estándares 7.1.1 al 7.1.4 - 10.0% del SG-SST)
  improvementGlobalState: ImprovementGlobalState;
  addImprovementAction: (action: Omit<SstImprovementAction, 'id'>) => void;
  updateImprovementAction: (id: string, updates: Partial<SstImprovementAction>) => void;
  closeImprovementAction: (id: string, notes?: string) => void;
  addArlRecommendation: (rec: Omit<ArlAuthorityRecommendation, 'id'>) => void;
  updateArlRecommendation: (id: string, updates: Partial<ArlAuthorityRecommendation>) => void;
  updateInstitutionalImprovementPlan: (updates: Partial<InstitutionalImprovementPlan>) => void;
  recordInstitutionalPlanSubmission: (filingNumber: string, arlDocketNumber: string) => void;
  recordEfficacyEvaluation: (actionId: string, verdict: 'EFICAZ' | 'NO_EFICAZ', evaluatorName: string, notes: string) => void;
  updateImprovementProcedureSection: (sectionNumber: number, content: string) => void;
  resetImprovementProcedureSectionToDefault: (sectionNumber: number) => void;
  approveImprovementProcedure: (role: 'employer' | 'sstLeader' | 'copasst') => void;
  registerImprovementInRepository: () => void;

  // Plan Anual de Trabajo del SG-SST (Estándar 2.1.4 - Res. 0312 y Dec. 1072)
  annualWorkPlanDocument: AnnualWorkPlanDocument;
  annualPlanMetrics: AnnualPlanCalculatedMetrics;
  addAnnualPlanActivity: (activity: Omit<AnnualPlanActivityItem, 'id' | 'code' | 'history'>) => void;
  updateAnnualPlanActivity: (id: string, updates: Partial<AnnualPlanActivityItem>) => void;
  duplicateAnnualPlanActivity: (id: string) => void;
  deactivateAnnualPlanActivity: (id: string, reason: string) => void;
  reactivateAnnualPlanActivity: (id: string) => void;
  recordActivityOccurrenceExecution: (activityId: string, month: number, executionData: Partial<MonthScheduleItem>) => void;
  reprogramActivityOccurrence: (activityId: string, month: number, newDate: string, reason: string) => void;
  approveAnnualWorkPlan: (role: 'sstLeader' | 'copasst' | 'employer') => void;
  resetAnnualWorkPlanToDefault: () => void;
  registerAnnualPlanInRepository: () => void;

  // Global search & filters
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Notifications
  notification: { message: string; type: 'success' | 'info' | 'warning' } | null;
  showNotification: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Demo accounts (Portal Clientes): a few actions and some locked sections, then an invitation to hire AGAE.
  const { isDemo, consumeDemoAction, isTabLocked, openUpsell } = useAuth();
  // Also blocks changes inside modules that are not part of the contracted plan (they are shown as a preview).
  const blockedByDemo = () => {
    if (isTabOutsidePlan(activeTab, organization.activeModules)) {
      openUpsell(`El módulo ${tabModuleLabel(activeTab)} no está incluido en tu ${planName(organization.activeModules)}. Puedes explorarlo como demostración.`);
      return true;
    }
    return isDemo && !consumeDemoAction();
  };
  const guardedSetActiveTab = (tab: string) => {
    if (isTabLocked(tab)) openUpsell('Esta sección está disponible para clientes de AGAE SOLUTIONS.');
    else setActiveTab(tab);
  };

  const [organization, setOrganization] = useState<Organization>(initialOrganization);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sstTargetSubTab, setSstTargetSubTab] = useState<string | null>(null);
  const [assets, setAssets] = useState<SharedAsset[]>(initialSharedAssets);
  const [findings, setFindings] = useState<Finding[]>(initialFindings);
  const [acpmActions, setAcpmActions] = useState<AcpmAction[]>(initialAcpmActions);
  const [evidences, setEvidences] = useState<Evidence[]>(initialEvidences);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [audits, setAudits] = useState<Audit[]>(initialAudits);
  const [ghgRecords, setGhgRecords] = useState<GhgEmissionRecord[]>(initialGhgRecords);
  const [pesvVehicles, setPesvVehicles] = useState<PesvVehicle[]>(initialPesvVehicles);
  const [pesvDrivers, setPesvDrivers] = useState<PesvDriver[]>(initialPesvDrivers);
  const [workers, setWorkers] = useState<MasterWorker[]>(initialMasterWorkers);
  const [pgirsRecords, setPgirsRecords] = useState<PgirsRecord[]>(initialPgirsRecords);
  const [sstHazards, setSstHazards] = useState<SstHazardItem[]>(initialSstHazards);
  const [sstStandards, setSstStandards] = useState<SstStandardDefinition[]>(master60Standards);
  const [sstResponsible, setSstResponsible] = useState<SstResponsibleProfile>(initialSstResponsible);
  const [sstBudgetItems, setSstBudgetItems] = useState<SstBudgetItem[]>(initialSstBudgetItems);
  const [sstBudgetState, setSstBudgetState] = useState<SstBudgetState>(initialSstBudgetState);
  const [currentSimulatedRole, setCurrentSimulatedRole] = useState<SimulatedRole>('LIDER_SST');
  
  // Seguridad Social & Planillas PILA (Estándares 1.1.4 y 1.1.5)
  const [pilaRecords, setPilaRecords] = useState<PilaPayrollRecord[]>(initialPilaRecords);

  // COPASST o Vigía de SST (Estándares 1.1.6 y 1.1.7)
  const [copasstState, setCopasstState] = useState<CopasstGlobalState>(initialCopasstGlobalState);

  // Comité de Convivencia Laboral - CCL (Estándar 1.1.8 - Resolución 3461 de 2025)
  const [cclState, setCclState] = useState<CclGlobalState>(initialCclGlobalState);

  // Programa de Capacitación, Inducción y Aula Virtual (Estándar 1.2)
  const [trainingState, setTrainingState] = useState<TrainingGlobalState>(INITIAL_TRAINING_STATE);

  // Política y Objetivos del SG-SST (Estándares 2.1.1 y 2.1.2)
  const [policyObjectivesState, setPolicyObjectivesState] = useState<SstPolicyObjectivesState>({
    policy: INITIAL_SST_POLICY,
    objectives: INITIAL_SST_OBJECTIVES
  });

  // Evaluación Inicial del SG-SST (Decreto 1072/2015 Art. 2.2.4.6.16)
  const [initialEvaluationState, setInitialEvaluationState] = useState<InitialEvaluationState>(INITIAL_EVALUATION_STATE);

  // Archivo y Retención Documental (Decreto 1072/2015 Art. 2.2.4.6.12 y 2.2.4.6.13, Estándar 2.2.1)
  const [documentManagementState, setDocumentManagementState] = useState<DocumentManagementState>(INITIAL_DOCUMENT_MANAGEMENT_STATE);

  // Rendición de Cuentas sobre el Desempeño en SST (Estándar 2.3.1, Dec. 1072 Art. 2.2.4.6.8 Num. 3)
  const [accountabilityState, setAccountabilityState] = useState<AccountabilityState>(INITIAL_ACCOUNTABILITY_STATE);

  // Matriz de Requisitos Legales (Estándar 2.4.1, Dec. 1072 Art. 2.2.4.6.8 Num. 2 y Art. 2.2.4.6.12 Num. 15)
  const [legalMatrixState, setLegalMatrixState] = useState<LegalMatrixState>(INITIAL_LEGAL_MATRIX_STATE);

  // Mecanismos de Comunicación Interna y Externa en SST (Estándar 2.5.1, Dec. 1072 Art. 2.2.4.6.14)
  const [communicationState, setCommunicationState] = useState<CommunicationState>(initialCommunicationState);

  // Adquisiciones, Compras y Contratistas en SST (Estándares 2.6.1 y 2.7.1, Dec. 1072 Arts. 2.2.4.6.27 y 2.2.4.6.28)
  const [procurementState, setProcurementState] = useState<ProcurementContractorsState>(initialProcurementState);

  // Gestión del Cambio (Estándar 2.8.1, Dec. 1072 Art. 2.2.4.6.26)
  const [changeManagementRecords, setChangeManagementRecords] = useState<ChangeManagementRecord[]>(initialChangeManagementRecords);
  const [changeProcedure, setChangeProcedure] = useState<ChangeProcedure18Sections>(initialChangeProcedure18Sections);

  // Gestión de la Salud y Medicina Laboral (Estándares 3.1.1 al 3.1.9, Dec. 1072 Art. 2.2.4.6.24)
  const [occupationalHealthState, setOccupationalHealthState] = useState<OccupationalHealthState>(initialOccupationalHealthState);

  // Registro, Reporte e Investigación de ATEL (Estándares 3.2.1 al 3.2.3, Res. 1401 de 2007)
  const [atelGlobalState, setAtelGlobalState] = useState<AtelGlobalState>(initialAtelGlobalState);

  // Vigilancia Epidemiológica e Indicadores Mínimos (Estándares 3.3.1 y 3.3.2, Res. 0312 Art. 30)
  const [epidemiologyGlobalState, setEpidemiologyGlobalState] = useState<EpidemiologyGlobalState>(initialEpidemiologyGlobalState);

  // Gestión de Peligros, Evaluación de Riesgos, SGA e Higiene (Estándares 4.1.1 al 4.1.4)
  const [hazardsGlobalState, setHazardsGlobalState] = useState<HazardsIdentificationGlobalState>({
    hazards: initialGtc45Hazards,
    unsafeReports: initialUnsafeReports,
    revisionLogs: initialRevisionLogs,
    chemicals: initialChemicalProducts,
    hygieneMeasurements: initialHygieneMeasurements,
    procedure: initialHazardsProcedure
  });

  // Medidas de Prevención y Control (Estándares 4.2.1 al 4.2.6)
  const [preventionControlsGlobalState, setPreventionControlsGlobalState] = useState<PreventionControlsGlobalState>({
    hierarchyControls: initialHierarchyControls,
    behaviorObservations: initialBehaviorObservations,
    safeWorkProcedures: initialSafeWorkProcedures,
    workPermits: initialWorkPermits,
    safetyInspections: initialSafetyInspections,
    equipmentCards: initialEquipmentCards,
    maintenanceOrders: initialMaintenanceOrders,
    eppCatalog: initialEppCatalog,
    eppDeliveries: initialEppDeliveries,
    procedure: initialPreventionControlsProcedure
  });

  // Gestión de Amenazas y Emergencias (Estándares 5.1.1, 5.1.2 y 5.1.3)
  const [emergencyManagementGlobalState, setEmergencyManagementGlobalState] = useState<EmergencyManagementGlobalState>({
    threats: initialThreats,
    vulnerabilityMatrix: initialVulnerabilityMatrix,
    pons: initialPons,
    evacuationPlans: initialEvacuationPlans,
    brigadeMembers: initialBrigadeMembers,
    brigadeTrainings: initialBrigadeTrainings,
    resources: initialEmergencyResources,
    drills: initialEmergencyDrills,
    procedure: initialEmergencyProcedure
  });

  // Verificación del SG-SST (Estándares 6.1.1 al 6.1.5)
  const [verificationGlobalState, setVerificationGlobalState] = useState<VerificationGlobalState>({
    indicators: initialIndicators,
    auditPrograms: initialAuditPrograms,
    managementReviews: initialManagementReviews,
    procedure: initialVerificationProcedure
  });

  // Mejoramiento del SG-SST (Estándares 7.1.1 al 7.1.4)
  const [improvementGlobalState, setImprovementGlobalState] = useState<ImprovementGlobalState>(initialImprovementGlobalState);

  // Plan Anual de Trabajo del SG-SST (Estándar 2.1.4)
  const [annualWorkPlanDocument, setAnnualWorkPlanDocument] = useState<AnnualWorkPlanDocument>(() =>
    createDefaultAnnualWorkPlanDocument(2026)
  );

  const annualPlanMetrics = useMemo(() => {
    return calculateAnnualPlanMetrics(annualWorkPlanDocument, 10);
  }, [annualWorkPlanDocument]);
  // Caracterización Inteligente & Motor de Aplicabilidad
  // Saved draft (browser only). The public landing does not render characterization data, so there is no hydration mismatch.
  const [initialDraft] = useState(() => (typeof window === 'undefined' ? null : loadDraft()));
  const [characterization, setCharacterization] = useState<CompanyCharacterization>(() =>
    initialDraft ? withDerivedValues({ ...defaultCompanyCharacterization, ...initialDraft.characterization }) : defaultCompanyCharacterization
  );
  const [applicabilityProfile, setApplicabilityProfile] = useState(() => evaluateApplicability(characterization));
  const [validationDecisions, setValidationDecisions] = useState<ValidationDecision[]>(initialValidationDecisions);
  const [characterizationHistory, setCharacterizationHistory] = useState<CharacterizationVersion[]>(initialCharacterizationHistory);
  const [isCharacterizationWizardOpen, setIsCharacterizationWizardOpen] = useState(false);
  const [activeWizardStep, setActiveWizardStep] = useState(initialDraft?.step || 1);

  // --- Characterization draft: autosave every change ---
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(initialDraft?.savedAt ?? null);
  const [draftVersion, setDraftVersion] = useState(0);
  const [restoredDraftStep, setRestoredDraftStep] = useState<number | null>(initialDraft ? initialDraft.step || 1 : null);
  const draftReady = useRef(typeof window !== 'undefined');

  useEffect(() => {
    if (!draftReady.current) return;
    const t = setTimeout(() => {
      const savedAt = saveDraft({ characterization, step: activeWizardStep });
      if (savedAt) setDraftSavedAt(savedAt);
    }, 400);
    return () => clearTimeout(t);
  }, [characterization, activeWizardStep]);

  const saveWizardModules = (modules: ModuleType[]) => {
    if (draftReady.current) saveDraft({ characterization, step: activeWizardStep, selectedModules: modules });
  };

  const resetCharacterizationDraft = () => {
    clearDraft();
    setCharacterization(defaultCompanyCharacterization);
    setApplicabilityProfile(evaluateApplicability(defaultCompanyCharacterization));
    setActiveWizardStep(1);
    setRestoredDraftStep(null);
    setDraftSavedAt(null);
    setDraftVersion(v => v + 1);
  };

  // Portal View (Página Principal / Landing / Wizard / Demo / App)
  const [portalView, setPortalView] = useState<PortalView>('landing');
  const [lastActivationEmail, setLastActivationEmail] = useState<ActivationEmailData | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);

  const sendActivationEmail = (data: ActivationEmailData) => {
    setLastActivationEmail(data);
    setIsEmailModalOpen(true);
    showNotification(`✓ Credenciales generadas y enviadas a ${data.email}`, 'success');
  };

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
  };

  // Motor de actualización de Caracterización y re-evaluación
  const updateCharacterization = (
    newValues: Partial<CompanyCharacterization>,
    author = 'Marcela Rincón (Líder HSEQ)',
    reason = 'Ajuste en variables de la caracterización'
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    
    setCharacterization(prev => {
      const merged: CompanyCharacterization = {
        ...prev,
        ...newValues,
        identification: { ...prev.identification, ...(newValues.identification || {}) },
        size: { ...prev.size, ...(newValues.size || {}) },
        operational: { ...prev.operational, ...(newValues.operational || {}) },
        highRisk: { ...prev.highRisk, ...(newValues.highRisk || {}) },
        workforceExposure: { ...prev.workforceExposure, ...(newValues.workforceExposure || {}) },
        sst: { ...prev.sst, ...(newValues.sst || {}) },
        environmental: { ...prev.environmental, ...(newValues.environmental || {}) },
        pesv: { ...prev.pesv, ...(newValues.pesv || {}) },
        iso: { ...prev.iso, ...(newValues.iso || {}) },
        sites: newValues.sites || prev.sites,
        lastUpdatedAt: timestamp
      };

      // Recalcular variables estructuradas
      Object.assign(merged, withDerivedValues(merged));

      // Re-evaluar motor de aplicabilidad
      const newEval = evaluateApplicability(merged);
      setApplicabilityProfile(newEval);

      // Detectar diferencias con la versión anterior para historial
      const diff = detectCharacterizationDiffs(prev.structuredVariables, merged.structuredVariables);
      if (diff.reEvaluationRequired) {
        const nextVersionNumber = prev.version + 1;
        merged.version = nextVersionNumber;

        const newVersionEntry: CharacterizationVersion = {
          version: nextVersionNumber,
          timestamp,
          author,
          reason,
          variablesSnapshot: merged.structuredVariables,
          impactedModules: diff.impactedModules,
          changesSummary: diff.changesSummary
        };

        setCharacterizationHistory(hPrev => [newVersionEntry, ...hPrev]);
      }

      return merged;
    });

    showNotification('Variables analizadas por el Motor de Aplicabilidad de AGAE');
  };

  // Transición posterior a la compra: La caracterización autoconfigura la plataforma sin volver a pedir datos
  const applyCharacterizationToPlatform = (selectedModules: ModuleType[]) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

    // 1. Adaptar Organization general
    setOrganization(prev => ({
      ...prev,
      name: characterization.identification.razonSocial || prev.name,
      nit: characterization.identification.nit || prev.nit,
      ciiu: `${characterization.identification.codigoCiiu} - ${characterization.identification.actividadEconomicaPrincipal}`,
      economicActivity: characterization.identification.actividadEconomicaPrincipal,
      riskLevelArl: characterization.sst.claseRiesgoArl,
      employeeCount: characterization.size.totalTrabajadores,
      contractorCount: characterization.size.contratistas,
      sstStandardCount: characterization.calculatedSstStandards,
      pesvLevel: characterization.calculatedPesvLevel === 'NO_APLICA' ? 'BASICO' : characterization.calculatedPesvLevel,
      activeModules: selectedModules,
      huellaCarbonoHabilitada: huellaCarbonoEnPlan(selectedModules).habilitada,
      sites: characterization.sites.map(s => ({
        id: s.id,
        name: s.nombre,
        city: s.ciudad,
        address: s.ubicacion,
        workerCount: s.numeroTrabajadores
      }))
    }));

    // 2. Marcar caracterización como configurada
    setCharacterization(prev => ({
      ...prev,
      isPlatformConfigured: true,
      configuredAt: timestamp
    }));

    // 3. Generar tareas iniciales de habilitación en el centro "¿Qué tengo pendiente?"
    const newTasks: Task[] = [];
    if (selectedModules.includes('SST')) {
      newTasks.push({
        id: `task-onb-sst-${Date.now()}`,
        title: `Revisar y validar autoevaluación inicial de ${characterization.calculatedSstStandards} Estándares Mínimos (Res. 0312)`,
        module: 'SST',
        type: 'INSPECCION',
        dueDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
        responsible: 'Líder SG-SST',
        priority: 'CRITICA',
        status: 'PENDIENTE',
        siteName: characterization.sites[0]?.nombre || 'Sede Principal'
      });
    }

    if (selectedModules.includes('PESV') && characterization.pesv.utilizaVehiculosParaActividades) {
      newTasks.push({
        id: `task-onb-pesv-${Date.now()}`,
        title: `Cargar expedientes y certificados de idoneidad para ${characterization.pesv.detallesPesv?.numeroConductoresTotal || 0} conductores`,
        module: 'PESV',
        type: 'AUDITORIA',
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        responsible: 'Coordinador PESV',
        priority: 'ALTA',
        status: 'PENDIENTE',
        siteName: characterization.sites[0]?.nombre || 'Sede Principal'
      });
    }

    if (selectedModules.includes('ENVIRONMENTAL') && characterization.environmental.generaResiduosPeligrosos) {
      newTasks.push({
        id: `task-onb-env-${Date.now()}`,
        title: 'Verificar certificados de disposición final con gestor ambiental autorizado (RESPEL)',
        module: 'ENVIRONMENTAL',
        type: 'RESIDUOS',
        dueDate: new Date(Date.now() + 12 * 86400000).toISOString().split('T')[0],
        responsible: 'Responsable Ambiental',
        priority: 'ALTA',
        status: 'PENDIENTE',
        siteName: characterization.sites[0]?.nombre || 'Sede Principal'
      });
    }

    setTasks(prev => [...newTasks, ...prev]);

    showNotification(
      `✓ Plataforma AGAE configurada y adaptada exitosamente con base en la caracterización (${selectedModules.length} módulos habilitados).`,
      'success'
    );
  };

  // Registrar decisión formal de validación / No Aplicabilidad
  const addValidationDecision = (decisionData: Omit<ValidationDecision, 'id' | 'timestamp'>) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newDecision: ValidationDecision = {
      ...decisionData,
      id: `val-dec-${Date.now()}`,
      timestamp
    };

    setValidationDecisions(prev => [newDecision, ...prev]);

    // Actualizar estado del requisito en el perfil de aplicabilidad
    setApplicabilityProfile(prev => ({
      ...prev,
      allRequirements: prev.allRequirements.map(req => {
        if (req.id !== decisionData.requirementId) return req;
        const newStatus: ApplicabilityStatus = decisionData.finalDecision === 'NO_APLICA' 
          ? 'NO_APLICA' 
          : decisionData.finalDecision === 'REQUIERE_REVISION'
          ? 'REQUIERE_VALIDACION'
          : 'APLICA';
        return {
          ...req,
          status: newStatus,
          reason: `${decisionData.justification} (Validado por ${decisionData.userName})`
        };
      })
    }));

    showNotification(`Decisión registrada para ${decisionData.requirementCode}: ${decisionData.finalDecision}`);
  };

  // Cargar arquetipo de prueba rápida
  const loadCharacterizationArchetype = (archetypeId: string) => {
    const found = characterizationArchetypes.find(a => a.id === archetypeId);
    if (!found) return;

    const base = defaultCompanyCharacterization;
    const merged: CompanyCharacterization = {
      ...base,
      ...found.template,
      identification: { ...base.identification, ...(found.template.identification || {}) },
      size: { ...base.size, ...(found.template.size || {}) },
      operational: { ...base.operational, ...(found.template.operational || {}) },
      highRisk: { ...base.highRisk, ...(found.template.highRisk || {}) },
      workforceExposure: { ...base.workforceExposure, ...(found.template.workforceExposure || {}) },
      sst: { ...base.sst, ...(found.template.sst || {}) },
      environmental: { ...base.environmental, ...(found.template.environmental || {}) },
      pesv: { ...base.pesv, ...(found.template.pesv || {}) },
      iso: { ...base.iso, ...(found.template.iso || {}) },
      sites: found.template.sites || base.sites,
      lastUpdatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    Object.assign(merged, withDerivedValues(merged));

    setCharacterization(merged);
    setApplicabilityProfile(evaluateApplicability(merged));

    showNotification(`Arquetipo cargado: ${found.name}`);
  };

  const updateOrganization = (newValues: Partial<Organization>) => {
    if (blockedByDemo()) return;
    setOrganization(prev => ({ ...prev, ...newValues }));
    showNotification('Caracterización empresarial actualizada satisfactoriamente');
  };

  // Modules come from the contracted plan: clients cannot switch them on or off themselves.
  const toggleModule = (module: ModuleType) => {
    if (organization.activeModules.includes(module)) {
      showNotification('Para retirar un módulo de tu plan comunícate con AGAE SOLUTIONS.', 'info');
    } else {
      openUpsell(`El módulo ${MODULE_LABELS[module]} no está incluido en tu ${planName(organization.activeModules)}.`);
    }
  };

  const addAsset = (assetData: Omit<SharedAsset, 'id'>) => {
    if (blockedByDemo()) return;
    const newAsset: SharedAsset = {
      ...assetData,
      id: `asset-${Date.now()}`
    };
    setAssets(prev => [newAsset, ...prev]);
    showNotification(`Activo ${newAsset.code} registrado. Ahora está disponible en todos los módulos.`);
  };

  // Motor Central de Hallazgos -> Viaja automáticamente a ACPM si se requiere
  const addFinding = (findingData: Omit<Finding, 'id' | 'code' | 'createdAt'>, sendDirectToAcpm = true): string => {
    if (blockedByDemo()) return '';
    const findingId = `find-${Date.now()}`;
    const findingCode = `H-${findingData.originModule}-${String(findings.length + 1).padStart(3, '0')}`;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

    let linkedAcpmId: string | undefined = undefined;

    if (sendDirectToAcpm) {
      linkedAcpmId = `acpm-${Date.now()}`;
      const nextConsecutive = String(acpmActions.length + 1).padStart(3, '0');
      const actionCode = `ACPM-${new Date().getFullYear()}-${nextConsecutive}`;
      const cleanTitle = findingData.title.startsWith('Gestión de acción para:') || findingData.title.startsWith('Gestión de acción:')
        ? findingData.title
        : `Gestión de acción: ${findingData.title}`;

      const newAcpm: AcpmAction = {
        id: linkedAcpmId,
        code: actionCode,
        findingId: findingId,
        findingCode: findingCode,
        title: cleanTitle,
        originModule: findingData.originModule,
        associatedRequirement: findingData.legalCriterion || 'Requisito del Sistema Integrado HSEQ',
        causeAnalysisMethod: '5_WHY',
        rootCauses: [
          `¿Por qué ocurrió la desviación? Identificado en ${findingData.originDetail || findingData.originType}.`,
          '¿Por qué no se previno? Pendiente de profundizar en investigación por el equipo técnico.',
          'Causa Raíz: En proceso de formulación por el responsable asignado.'
        ],
        immediateAction: findingData.description.length > 25 ? findingData.description.slice(0, 160) : 'Mitigación y aseguramiento del área o proceso involucrado',
        correctiveAction: 'Implementar control correctivo de fondo, documentar lección aprendida y evitar recurrencia.',
        responsibleName: findingData.reportedBy || 'Responsable de Proceso Asignado',
        responsibleEmail: 'hseq@andina.com.co',
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        priority: findingData.severity === 'CRITICA' ? 'ALTA' : 'MEDIA',
        status: 'ABIERTA',
        evidences: [],
        history: [
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: findingData.reportedBy || 'Sistema Integrado AGAE',
            action: `Acción ACPM generada automáticamente desde ${findingData.originType} (${findingData.originModule} - ${findingData.originDetail || 'Registro'})`,
            newState: 'ABIERTA'
          }
        ]
      };
      setAcpmActions(prev => [newAcpm, ...prev]);

      // Sincronizar automáticamente con Mejoramiento Continuo (Estándar 7.1)
      if (findingData.originModule === 'SST') {
        const newImprovementAction: SstImprovementAction = {
          id: linkedAcpmId,
          code: actionCode,
          type: findingData.severity === 'CRITICA' ? 'CORRECTIVA' : 'PREVENTIVA',
          origin: findingData.originType === 'INSPECTION' ? 'INSPECCION_SST' :
                  findingData.originType === 'LEGAL_REQUIREMENT' ? 'EVALUACION_ESTANDARES' :
                  findingData.originType === 'AUDIT' ? 'AUDITORIA_INTERNA' : 'REPORTE_TRABAJADOR',
          originReference: findingData.originDetail || 'Verificación Técnica',
          standardCodeRel: '7.1.1',
          title: findingData.title,
          descriptionNonConformity: findingData.description,
          immediateContainmentAction: newAcpm.immediateAction,
          methodology: 'CINCO_PORQUES',
          immediateCauses: {
            unsafeActs: [],
            unsafeConditions: [findingData.title]
          },
          basicCauses: {
            personalFactors: [],
            workJobFactors: ['Condición operacional identificada']
          },
          actionPlan: [
            {
              id: `p-${Date.now()}`,
              activity: newAcpm.immediateAction,
              responsible: newAcpm.responsibleName,
              targetDate: newAcpm.dueDate,
              allocatedBudget: 150000,
              status: 'EN_PROGRESO'
            },
            {
              id: `p-${Date.now() + 1}`,
              activity: newAcpm.correctiveAction,
              responsible: newAcpm.responsibleName,
              targetDate: newAcpm.dueDate,
              allocatedBudget: 200000,
              status: 'PENDIENTE'
            }
          ],
          responsibleLeader: newAcpm.responsibleName,
          openDate: timestamp.split(' ')[0],
          committedCloseDate: newAcpm.dueDate,
          status: 'ABIERTA',
          efficacyVerdict: 'PENDIENTE_EVALUACION',
          recurrenceDetected: false,
          totalBudgetCop: 350000,
          evidenceIds: []
        };
        setImprovementGlobalState(prev => ({
          ...prev,
          actions: [newImprovementAction, ...prev.actions]
        }));
      }

      // Agregar automáticamente tarea al centro "¿Qué tengo pendiente?"
      setTasks(prev => [
        {
          id: `task-${Date.now()}`,
          title: `Diligenciar Análisis de Causa Raíz para ${newAcpm.code}`,
          module: findingData.originModule,
          type: 'ACPM',
          dueDate: newAcpm.dueDate,
          responsible: newAcpm.responsibleName,
          priority: newAcpm.priority === 'ALTA' ? 'CRITICA' : 'ALTA',
          status: 'PENDIENTE',
          linkedId: newAcpm.id,
          siteName: findingData.siteName
        },
        ...prev
      ]);
    }

    const newFinding: Finding = {
      ...findingData,
      id: findingId,
      code: findingCode,
      createdAt: timestamp,
      status: sendDirectToAcpm ? 'EN_ACPM' : 'ABIERTO',
      linkedAcpmId
    };

    setFindings(prev => [newFinding, ...prev]);
    showNotification(`Hallazgo ${findingCode} registrado ${sendDirectToAcpm ? 'y transferido automáticamente a la Matriz ACPM' : ''}`);
    return findingId;
  };

  const updateAcpmStatus = (id: string, newStatus: AcpmStatus, comment?: string) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      const historyEntry = {
        id: `h-${Date.now()}`,
        timestamp,
        userName: 'Usuario Autorizado',
        action: `Cambio de estado a ${newStatus}`,
        previousState: acpm.status,
        newState: newStatus,
        comment
      };
      return {
        ...acpm,
        status: newStatus,
        history: [...acpm.history, historyEntry]
      };
    }));
    showNotification(`Estado de acción ACPM actualizado a: ${newStatus}`);
  };

  const addAcpmRootCause = (id: string, method: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS', causes: string[]) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      return {
        ...acpm,
        causeAnalysisMethod: method,
        rootCauses: causes,
        status: acpm.status === 'ABIERTA' ? 'EN_EJECUCION' : acpm.status,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: 'Equipo Investigador',
            action: `Análisis de causa raíz registrado utilizando método ${method}`,
            comment: causes.join(' | ')
          }
        ]
      };
    }));
    showNotification('Análisis de causa raíz guardado satisfactoriamente');
  };

  const attachEvidenceToAcpm = (acpmId: string, evidenceId: string) => {
    if (blockedByDemo()) return;
    const evidence = evidences.find(e => e.id === evidenceId);
    if (!evidence) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;
      const exists = acpm.evidences.some(e => e.id === evidenceId);
      if (exists) return acpm;
      return {
        ...acpm,
        evidences: [...acpm.evidences, evidence],
        status: acpm.status === 'EN_EJECUCION' || acpm.status === 'PENDIENTE_EVIDENCIA' ? 'PENDIENTE_VERIFICACION' : acpm.status,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: 'Responsable de Acción',
            action: `Evidencia vinculada: ${evidence.title}. Pasa a estado PENDIENTE DE VERIFICACIÓN.`,
            previousState: acpm.status,
            newState: 'PENDIENTE_VERIFICACION'
          }
        ]
      };
    }));
    showNotification('Evidencia asociada a la acción ACPM');
  };

  const uploadAndAttachEvidenceToAcpm = (
    acpmId: string,
    evidenceData: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'>
  ): Evidence => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newEvidence: Evidence = {
      ...evidenceData,
      id: `evi-${Date.now()}`,
      uploadedAt: timestamp,
      linkedEntityCount: 1
    };

    setEvidences(prev => [newEvidence, ...prev]);

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;
      return {
        ...acpm,
        evidences: [...acpm.evidences, newEvidence],
        status: acpm.status === 'EN_EJECUCION' || acpm.status === 'PENDIENTE_EVIDENCIA' || acpm.status === 'ABIERTA'
          ? 'PENDIENTE_VERIFICACION'
          : acpm.status,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: newEvidence.uploadedBy || 'Responsable HSEQ',
            action: `Evidencia cargada y vinculada: "${newEvidence.title}" (${newEvidence.fileName}). Estado pasa a PENDIENTE DE VERIFICACIÓN.`,
            previousState: acpm.status,
            newState: 'PENDIENTE_VERIFICACION'
          }
        ]
      };
    }));

    showNotification(`Evidencia "${newEvidence.title}" cargada y vinculada a la acción ACPM`, 'success');
    return newEvidence;
  };

  const detachEvidenceFromAcpm = (acpmId: string, evidenceId: string) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;
      return {
        ...acpm,
        evidences: acpm.evidences.filter(e => e.id !== evidenceId),
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: 'Responsable HSEQ',
            action: 'Evidencia desvinculada de la acción ACPM'
          }
        ]
      };
    }));
    showNotification('Evidencia desvinculada de la acción ACPM', 'info');
  };

  // Verificación de eficacia profesional: no se cierra solo con cambiar de estado
  const verifyAcpmEfficacy = (acpmId: string, result: 'EFICAZ' | 'NO_EFICAZ', notes: string, verifierName: string) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newStatus: AcpmStatus = result === 'EFICAZ' ? 'CERRADA' : 'REABIERTA';

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;
      return {
        ...acpm,
        status: newStatus,
        verificationResult: result,
        verificationNotes: notes,
        verifiedAt: timestamp,
        verifiedBy: verifierName,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: verifierName,
            action: result === 'EFICAZ' 
              ? 'Verificación de eficacia: EFICAZ. Se certifica el cierre formal del ciclo.' 
              : 'Verificación de eficacia: NO EFICAZ. Se reabre la acción para nuevo análisis de causa.',
            previousState: acpm.status,
            newState: newStatus,
            comment: notes
          }
        ]
      };
    }));

    // Si fue eficaz, actualizar estado del hallazgo de origen
    const targetAcpm = acpmActions.find(a => a.id === acpmId);
    if (targetAcpm) {
      setFindings(prev => prev.map(f => {
        if (f.id === targetAcpm.findingId) {
          return { ...f, status: result === 'EFICAZ' ? 'RESUELTO' : 'EN_ACPM' };
        }
        return f;
      }));
    }

    showNotification(
      result === 'EFICAZ' 
        ? '¡Acción verificada como EFICAZ y formalmente CERRADA con evidencia!' 
        : 'Acción calificada como NO EFICAZ y REABIERTA para investigación.',
      result === 'EFICAZ' ? 'success' : 'warning'
    );
  };

  const createManualAcpm = (actionData: Omit<AcpmAction, 'id' | 'code' | 'history'>) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const code = `ACPM-${new Date().getFullYear()}-${String(acpmActions.length + 1).padStart(3, '0')}`;
    const newAction: AcpmAction = {
      ...actionData,
      id: `acpm-${Date.now()}`,
      code,
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp,
          userName: 'Administrador HSEQ',
          action: 'Acción preventiva/correctiva creada manualmente',
          newState: actionData.status
        }
      ]
    };
    setAcpmActions(prev => [newAction, ...prev]);
    showNotification(`Acción ${code} creada exitosamente`);
  };

  const addEvidence = (evidenceData: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'>): Evidence => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newEvidence: Evidence = {
      ...evidenceData,
      id: `evi-${Date.now()}`,
      uploadedAt: timestamp,
      linkedEntityCount: 1
    };
    setEvidences(prev => [newEvidence, ...prev]);
    showNotification(`Evidencia "${newEvidence.title}" almacenada en el Motor Central`);
    return newEvidence;
  };

  const toggleTaskStatus = (taskId: string) => {
    if (blockedByDemo()) return;
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      const nextStatus = t.status === 'COMPLETADA' ? 'PENDIENTE' : 'COMPLETADA';
      return { ...t, status: nextStatus };
    }));
  };

  const addTask = (taskData: Omit<Task, 'id'>) => {
    if (blockedByDemo()) return;
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`
    };
    setTasks(prev => [newTask, ...prev]);
    showNotification(`Tarea agregada al centro "¿Qué tengo pendiente?": ${newTask.title}`);
  };

  const updateAuditChecklistItem = (auditId: string, itemId: string, status: AuditChecklistStatus, notes: string) => {
    if (blockedByDemo()) return;
    setAudits(prev => prev.map(a => {
      if (a.id !== auditId) return a;
      const updatedChecklist = a.checklist.map(item => {
        if (item.id !== itemId) return item;
        return { ...item, status, auditorNotes: notes };
      });
      return { ...a, checklist: updatedChecklist };
    }));
  };

  const generateFindingFromAuditItem = (auditId: string, itemId: string, findingData: Partial<Finding>) => {
    if (blockedByDemo()) return;
    const audit = audits.find(a => a.id === auditId);
    const item = audit?.checklist.find(i => i.id === itemId);
    if (!audit || !item) return;

    const findingId = addFinding({
      title: findingData.title || `Desviación en ${item.requirementCode}`,
      originModule: (audit.module === 'INTEGRADO' ? 'ISO_9001' : audit.module) as ModuleType,
      originType: 'AUDIT',
      originDetail: `Auditoría ${audit.code} - ${audit.title}`,
      siteName: organization.sites[0]?.name || 'Sede Principal',
      processName: 'Gestión HSEQ',
      description: findingData.description || item.auditorNotes || 'No conformidad detectada durante la auditoría.',
      legalCriterion: item.requirementCode + ' ' + item.standard,
      severity: findingData.severity || 'MAYOR',
      status: 'EN_ACPM',
      reportedBy: audit.leadAuditor
    }, true);

    // Enlazar el ID generado de vuelta al ítem del checklist
    setAudits(prev => prev.map(a => {
      if (a.id !== auditId) return a;
      return {
        ...a,
        findingsGeneratedCount: a.findingsGeneratedCount + 1,
        checklist: a.checklist.map(i => i.id === itemId ? { ...i, findingGeneratedId: findingId, status: 'NO_CONFORME' } : i)
      };
    }));
  };

  const addGhgRecord = (recordData: Omit<GhgEmissionRecord, 'id' | 'totalKgCO2eq'>) => {
    if (blockedByDemo()) return;
    if (organization.huellaCarbonoHabilitada === false) {
      openUpsell('La calculadora de huella de carbono no está incluida en tu plan. Se incluye con Gestión Ambiental + otro módulo o con ISO 14001, y también se vende sola.');
      return;
    }
    const totalKgCO2eq = Number((recordData.consumptionValue * recordData.emissionFactor).toFixed(2));
    const newRecord: GhgEmissionRecord = {
      ...recordData,
      id: `ghg-${Date.now()}`,
      totalKgCO2eq
    };
    setGhgRecords(prev => [newRecord, ...prev]);
    showNotification(`Consumo registrado en Huella de Carbono: +${totalKgCO2eq.toLocaleString()} kg CO₂eq`);
  };

  const addPgirsRecord = (recordData: Omit<PgirsRecord, 'id'>) => {
    if (blockedByDemo()) return;
    if (!hasEnvironmentalCore(organization.activeModules)) {
      openUpsell(`La gestión de residuos (PGIRS) no está incluida en tu ${planName(organization.activeModules)}. Contrata el módulo de Gestión Ambiental.`);
      return;
    }
    const newRecord: PgirsRecord = {
      ...recordData,
      id: `pg-${Date.now()}`
    };
    setPgirsRecords(prev => [newRecord, ...prev]);
    showNotification(`Pesaje de residuo ${newRecord.wasteName} registrado (+${newRecord.weightKg} kg)`);
  };

  const addPesvVehicle = (vehicleData: Omit<PesvVehicle, 'id'>) => {
    if (blockedByDemo()) return;
    const newVehicle: PesvVehicle = {
      ...vehicleData,
      id: `v-${Date.now()}`
    };
    setPesvVehicles(prev => [newVehicle, ...prev]);
    showNotification(`Vehículo ${newVehicle.plate} registrado en la flota PESV`);
  };

  const addPesvDriver = (driverData: Omit<PesvDriver, 'id'>) => {
    if (blockedByDemo()) return;
    const newDriver: PesvDriver = {
      ...driverData,
      id: `d-${Date.now()}`
    };
    setPesvDrivers(prev => [newDriver, ...prev]);
    showNotification(`Conductor ${newDriver.fullName} registrado en el PESV`);
  };

  // -------------------------------------------------------------
  // BASE MAESTRA DE TRABAJADORES (Expediente Digital Transversal 360°)
  // -------------------------------------------------------------
  const addWorker = (
    workerData: Omit<MasterWorker, 'id' | 'createdAt' | 'updatedAt' | 'auditTrail' | 'laborHistory'> & { initialLaborNotes?: string },
    userName = 'Talento Humano / HSEQ'
  ): MasterWorker => {
    if (blockedByDemo()) throw new Error('Acción bloqueada en modo demostración');

    // Validar unicidad de documento
    const cleanDoc = workerData.docNumber.replace(/\D/g, '');
    const existing = workers.find(w => w.docNumber.replace(/\D/g, '') === cleanDoc);
    if (existing) {
      showNotification(
        `El documento ${workerData.docNumber} ya está registrado para ${existing.firstName} ${existing.lastName}. Principio: UN TRABAJADOR = UN PERFIL ÚNICO.`,
        'warning'
      );
      return existing;
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);
    const workerId = `wrk-${Date.now()}`;

    const initialHistoryEntry: WorkerLaborHistoryEntry = {
      id: `lh-${Date.now()}-1`,
      changeDate: workerData.hireDate || today,
      newPosition: workerData.position,
      newArea: workerData.area,
      reason: 'INGRESO',
      registeredBy: userName,
      notes: workerData.initialLaborNotes || 'Creación inicial del expediente del trabajador en la Base Maestra.'
    };

    const newWorker: MasterWorker = {
      ...workerData,
      id: workerId,
      laborHistory: [initialHistoryEntry],
      academicRecords: workerData.academicRecords || [],
      certifications: workerData.certifications || [],
      licenses: workerData.licenses || [],
      digitalDocuments: workerData.digitalDocuments || [],
      inductions: workerData.inductions || [],
      trainings: workerData.trainings || [],
      eppDeliveries: workerData.eppDeliveries || [],
      committeeParticipations: workerData.committeeParticipations || [],
      occupationalExams: workerData.occupationalExams || [],
      incidentParticipations: workerData.incidentParticipations || [],
      inspections: workerData.inspections || [],
      auditTrail: [
        {
          id: `aud-${Date.now()}-1`,
          timestamp: now,
          userName,
          action: 'CREACION',
          reason: 'Registro en la Base Maestra Central de AGAE SOLUTIONS.'
        }
      ],
      createdAt: today,
      updatedAt: today
    };

    setWorkers(prev => [newWorker, ...prev]);
    showNotification(
      `Trabajador(a) ${newWorker.firstName} ${newWorker.lastName} registrado(a) exitosamente en la Base Maestra`,
      'success'
    );
    return newWorker;
  };

  const updateWorker = (
    id: string,
    updates: Partial<MasterWorker>,
    reason = 'Actualización de expediente',
    userName = 'Responsable HSEQ'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== id) return w;

        const auditEntries: WorkerAuditEntry[] = [
          {
            id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            timestamp: now,
            userName,
            action: 'ACTUALIZACION_DATOS',
            reason
          },
          ...w.auditTrail
        ];

        return {
          ...w,
          ...updates,
          auditTrail: auditEntries,
          updatedAt: today
        };
      })
    );
    showNotification('Expediente del trabajador actualizado correctamente');
  };

  const recordLaborChange = (
    workerId: string,
    entry: Omit<WorkerLaborHistoryEntry, 'id' | 'registeredBy'>,
    userName = 'Gerencia / HSEQ'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;

        const historyEntry: WorkerLaborHistoryEntry = {
          ...entry,
          id: `lh-${Date.now()}`,
          previousPosition: entry.previousPosition || w.position,
          previousArea: entry.previousArea || w.area,
          registeredBy: userName
        };

        const auditEntry: WorkerAuditEntry = {
          id: `aud-${Date.now()}`,
          timestamp: now,
          userName,
          action: 'CAMBIO_CARGO',
          fieldChanged: 'position / area',
          previousValue: `${w.position} (${w.area})`,
          newValue: `${entry.newPosition} (${entry.newArea})`,
          reason: entry.notes || `Movimiento laboral por motivo: ${entry.reason}`
        };

        return {
          ...w,
          position: entry.newPosition,
          area: entry.newArea,
          laborHistory: [historyEntry, ...w.laborHistory],
          auditTrail: [auditEntry, ...w.auditTrail],
          updatedAt: today
        };
      })
    );

    showNotification(`Movimiento laboral registrado: nuevo cargo "${entry.newPosition}"`);
  };

  const addWorkerDocument = (
    workerId: string,
    doc: Omit<WorkerDigitalDocument, 'id' | 'uploadedAt' | 'status'>,
    userName = 'HSEQ / Talento Humano'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    let status: WorkerDigitalDocument['status'] = 'NO_EXPIRA';
    if (doc.expiryDate) {
      const exp = new Date(doc.expiryDate).getTime();
      const current = new Date().getTime();
      const diffDays = Math.ceil((exp - current) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) status = 'VENCIDO';
      else if (diffDays <= 30) status = 'POR_VENCER';
      else status = 'VIGENTE';
    } else {
      status = 'VIGENTE';
    }

    const newDoc: WorkerDigitalDocument = {
      ...doc,
      id: `doc-${Date.now()}`,
      uploadedAt: today,
      status,
      uploadedBy: userName
    };

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;
        return {
          ...w,
          digitalDocuments: [newDoc, ...w.digitalDocuments],
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName,
              action: 'DOCUMENTO_CARGADO',
              reason: `Carga de soporte: ${doc.title} (${doc.type})`
            },
            ...w.auditTrail
          ],
          updatedAt: today
        };
      })
    );

    showNotification(`Documento "${doc.title}" archivado en la Hoja de Vida Digital`);
  };

  const recordEppDelivery = (
    workerId: string,
    delivery: Omit<WorkerEppDeliveryRecord, 'id'>,
    userName = 'Almacén Central / HSEQ'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    const newDelivery: WorkerEppDeliveryRecord = {
      ...delivery,
      id: `epp-${Date.now()}`
    };

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;
        return {
          ...w,
          eppDeliveries: [newDelivery, ...w.eppDeliveries],
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName,
              action: 'EPP_ENTREGADO',
              reason: `Entrega de dotación: ${delivery.quantity}x ${delivery.elementName} (${delivery.deliveryReason})`
            },
            ...w.auditTrail
          ],
          updatedAt: today
        };
      })
    );

    showNotification(`Dotación de EPP registrada automáticamente en el expediente`);
  };

  const recordTrainingAttendance = (
    workerId: string,
    training: Omit<WorkerTrainingRecord, 'id'>,
    userName = 'Capacitador / Líder SST'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    const newTraining: WorkerTrainingRecord = {
      ...training,
      id: `trn-${Date.now()}`
    };

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;
        return {
          ...w,
          trainings: [newTraining, ...w.trainings],
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName,
              action: 'CAPACITACION_REGISTRADA',
              reason: `Registro de asistencia a "${training.trainingTitle}" (${training.hours}h)`
            },
            ...w.auditTrail
          ],
          updatedAt: today
        };
      })
    );

    showNotification(`Capacitación registrada en el expediente del trabajador`);
  };

  const recordCommitteeAssignment = (
    workerId: string,
    committee: Omit<WorkerCommitteeParticipation, 'id'>,
    userName = 'Gerencia / Mesa Electoral'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    const newCommittee: WorkerCommitteeParticipation = {
      ...committee,
      id: `com-${Date.now()}`
    };

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;
        return {
          ...w,
          committeeParticipations: [newCommittee, ...w.committeeParticipations],
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName,
              action: 'COMITE_ASIGNADO',
              reason: `Designación en ${committee.committeeType} con rol ${committee.role}`
            },
            ...w.auditTrail
          ],
          updatedAt: today
        };
      })
    );

    showNotification(`Designación de comité incorporada al perfil del trabajador`);
  };

  const recordOccupationalExam = (
    workerId: string,
    exam: Omit<WorkerOccupationalExam, 'id'>,
    userName = 'Médico Laboral / SST'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    const newExam: WorkerOccupationalExam = {
      ...exam,
      id: `med-${Date.now()}`
    };

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;
        return {
          ...w,
          occupationalExams: [newExam, ...w.occupationalExams],
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName,
              action: 'EXAMEN_REGISTRADO',
              reason: `Evaluación médica ocupacional ${exam.type} (${exam.concept})`
            },
            ...w.auditTrail
          ],
          updatedAt: today
        };
      })
    );

    showNotification(`Evaluación médica ocupacional registrada con reserva de confidencialidad`);
  };

  const deleteWorker = (id: string, reason = 'Retiro o desvinculación', userName = 'Talento Humano') => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);

    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== id) return w;
        return {
          ...w,
          status: 'INACTIVO',
          terminationDate: today,
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName,
              action: 'CAMBIO_ESTADO',
              fieldChanged: 'status',
              previousValue: w.status,
              newValue: 'INACTIVO',
              reason
            },
            ...w.auditTrail
          ],
          updatedAt: today
        };
      })
    );
    showNotification('Trabajador marcado como INACTIVO en la Base Maestra');
  };

  const getWorkerById = (id: string) => workers.find(w => w.id === id);
  const getWorkerByDoc = (docNumber: string) => {
    const clean = docNumber.replace(/\D/g, '');
    return workers.find(w => w.docNumber.replace(/\D/g, '') === clean);
  };

  const assignWorkerAsSstResponsible = (workerId: string) => {
    if (blockedByDemo()) return;
    const worker = workers.find(w => w.id === workerId);
    if (!worker) return;

    const sstLic = worker.licenses.find(l => l.type === 'LICENCIA_SST');
    const c50 = worker.certifications.find(c => c.title.includes('50 Horas'));
    const c20 = worker.certifications.find(c => c.title.includes('20 Horas'));

    setSstResponsible(prev => ({
      ...prev,
      fullName: `${worker.firstName} ${worker.lastName}`,
      docType: worker.docType === 'PASAPORTE' ? 'PASAPORTE' : worker.docType === 'CE' ? 'CE' : 'CC',
      docNumber: worker.docNumber,
      profession: worker.academicRecords[0]?.degreeTitle || worker.position,
      licenseNumber: sstLic?.number || prev.licenseNumber,
      licenseExpDate: sstLic?.expiryDate || prev.licenseExpDate,
      course50hDate: c50?.issueDate || prev.course50hDate,
      course20hDate: c20?.issueDate || prev.course20hDate,
      isFormallyAssigned: true
    }));

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setWorkers(prev =>
      prev.map(w => {
        if (w.id !== workerId) return w;
        return {
          ...w,
          auditTrail: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              userName: 'Gerencia General',
              action: 'ACTUALIZACION_DATOS',
              reason: 'Asignado oficialmente como Responsable del SG-SST (Estándar 1.1.1 Res. 0312)'
            },
            ...w.auditTrail
          ]
        };
      })
    );

    showNotification(`Datos de ${worker.firstName} ${worker.lastName} sincronizados en el Estándar 1.1.1`);
  };

  const addSstHazard = (hazardData: Omit<SstHazardItem, 'id'>) => {
    if (blockedByDemo()) return;
    const newHazard: SstHazardItem = {
      ...hazardData,
      id: `haz-${Date.now()}`
    };
    setSstHazards(prev => [newHazard, ...prev]);
    showNotification(`Peligro GTC 45 registrado para el proceso ${newHazard.process}`);
  };

  const updateStandardStatus = (standardId: string, status: SstStandardStatus, notes?: string) => {
    if (blockedByDemo()) return;
    setSstStandards(prev => prev.map(s => {
      if (s.id !== standardId) return s;
      return { ...s, status, notes: notes !== undefined ? notes : s.notes };
    }));
    showNotification(`Estado de Estándar actualizado a: ${status}`);
  };

  const attachEvidenceToStandard = (standardId: string, evidenceId: string) => {
    if (blockedByDemo()) return;
    setSstStandards(prev => prev.map(s => {
      if (s.id !== standardId) return s;
      if (s.evidenceIds.includes(evidenceId)) return s;
      return { ...s, evidenceIds: [...s.evidenceIds, evidenceId] };
    }));
    showNotification('Evidencia vinculada exitosamente al Estándar');
  };

  const updateSstResponsible = (profileUpdate: Partial<SstResponsibleProfile>) => {
    if (blockedByDemo()) return;
    setSstResponsible(prev => ({ ...prev, ...profileUpdate }));
    showNotification('Perfil del Responsable SG-SST actualizado satisfactoriamente');
  };

  const addSstBudgetItem = (itemData: Omit<SstBudgetItem, 'id'>) => {
    if (blockedByDemo()) return;
    const newItem: SstBudgetItem = {
      ...itemData,
      id: `b-${itemData.system.toLowerCase()}-${Date.now()}`
    };
    setSstBudgetItems(prev => [newItem, ...prev]);
    showNotification(`Rubro presupuestal "${newItem.concept}" agregado exitosamente`);
  };

  const updateSstBudgetItem = (id: string, itemData: Partial<SstBudgetItem>) => {
    if (blockedByDemo()) return;
    setSstBudgetItems(prev => prev.map(i => i.id === id ? { ...i, ...itemData } : i));
    showNotification('Rubro presupuestal modificado');
  };

  const deleteSstBudgetItem = (id: string) => {
    if (blockedByDemo()) return;
    setSstBudgetItems(prev => prev.filter(i => i.id !== id));
    showNotification('Rubro presupuestal eliminado');
  };

  const updateSstBudgetApproval = (
    newStatus: SstBudgetState['status'],
    comment?: string,
    role: SimulatedRole = currentSimulatedRole,
    userName = 'Usuario Autorizado'
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setSstBudgetState(prev => {
      const historyEntry = {
        id: `bh-${Date.now()}`,
        timestamp,
        role: (role === 'GERENCIA' ? 'GERENCIA' : role === 'DIRECTOR_FINANCIERO' ? 'DIRECTOR_FINANCIERO' : 'LIDER_SST') as any,
        userName,
        action: newStatus === 'APROBADO_GERENCIA' 
          ? 'Aprobación oficial del Presupuesto Integrado por Gerencia' 
          : newStatus === 'EN_REVISION'
          ? 'Presupuesto remitido a revisión gerencial y financiera'
          : newStatus === 'RECHAZADO'
          ? 'Presupuesto devuelto con observaciones para ajuste'
          : 'Presupuesto retornado a estado borrador',
        comment
      };
      return {
        ...prev,
        status: newStatus,
        approvedBy: newStatus === 'APROBADO_GERENCIA' ? userName : prev.approvedBy,
        approvalDate: newStatus === 'APROBADO_GERENCIA' ? timestamp : prev.approvalDate,
        approvalNotes: comment || prev.approvalNotes,
        history: [historyEntry, ...prev.history]
      };
    });
    showNotification(`Estado de aprobación del Presupuesto: ${newStatus}`);
  };

  const flagBudgetItemObservation = (itemId: string, comment: string) => {
    if (blockedByDemo()) return;
    setSstBudgetItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        hasObservation: true,
        observationComment: comment,
        observationResolved: false
      };
    }));

    const item = sstBudgetItems.find(i => i.id === itemId);
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setSstBudgetState(prev => ({
      ...prev,
      status: 'RECHAZADO',
      history: [
        {
          id: `bh-${Date.now()}`,
          timestamp,
          role: 'GERENCIA',
          userName: prev.signatures.manager?.name || 'Gerencia General',
          action: `Observación registrada en rubro: "${item?.concept || itemId}"`,
          comment
        },
        ...prev.history
      ]
    }));
    showNotification(`Rubro objetado con observación gerencial. Queda resaltado para ajuste.`);
  };

  const resolveBudgetItemObservation = (itemId: string) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setSstBudgetItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        hasObservation: false,
        observationResolved: true,
        resolvedAt: timestamp
      };
    }));

    const item = sstBudgetItems.find(i => i.id === itemId);
    setSstBudgetState(prev => ({
      ...prev,
      status: 'EN_REVISION',
      history: [
        {
          id: `bh-${Date.now()}`,
          timestamp,
          role: 'DIRECTOR_FINANCIERO',
          userName: prev.financialOfficerName,
          action: `Rubro subsanado y corregido: "${item?.concept || itemId}"`,
          comment: 'Ajuste completado por el encargado financiero. Remitido a Gerencia y Líder SST para aprobación y firma.'
        },
        ...prev.history
      ]
    }));
    showNotification(`✓ Rubro "${item?.concept || ''}" corregido y marcado como subsanado. Notificación enviada a Gerencia General y Líder SST.`);
  };

  const signBudgetParty = (party: 'manager' | 'financial' | 'sstLeader', signerData: DigitalSignatureInfo) => {
    if (blockedByDemo()) return;
    setSstBudgetState(prev => {
      const updatedSignatures = {
        ...prev.signatures,
        [party]: signerData
      };

      const allSigned = Boolean(updatedSignatures.manager && updatedSignatures.financial && updatedSignatures.sstLeader);
      const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
      const partyLabel = party === 'manager' ? 'Gerencia General' : party === 'financial' ? prev.financialRoleTitle : 'Líder SG-SST';

      const historyEntry = {
        id: `bh-sig-${Date.now()}`,
        timestamp,
        role: (party === 'manager' ? 'GERENCIA' : party === 'financial' ? 'DIRECTOR_FINANCIERO' : 'LIDER_SST') as any,
        userName: signerData.name,
        action: `Firma Digital estampada por ${partyLabel} (${signerData.token})`,
        comment: allSigned ? 'Presupuesto completamente firmado y validado por todas las partes legalmente requeridas.' : undefined
      };

      return {
        ...prev,
        signatures: updatedSignatures,
        status: allSigned ? 'APROBADO_GERENCIA' : prev.status,
        history: [historyEntry, ...prev.history]
      };
    });

    showNotification(`Firma digital de ${signerData.name} estampada con éxito`);
  };

  const addCopasstBudgetReview = (reviewData: Omit<CopasstBudgetReview, 'id' | 'timestamp'>) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newReview: CopasstBudgetReview = {
      ...reviewData,
      id: `cop-rev-${Date.now()}`,
      timestamp
    };

    setSstBudgetState(prev => ({
      ...prev,
      copasstReviews: [newReview, ...prev.copasstReviews],
      history: [
        {
          id: `bh-cop-${Date.now()}`,
          timestamp,
          role: 'COPASST',
          userName: reviewData.reviewedBy,
          action: `Revisión mensual de presupuesto en ${reviewData.actaNumber} (Concepto: ${reviewData.status})`,
          comment: reviewData.observations
        },
        ...prev.history
      ]
    }));

    showNotification(`Constancia de revisión del COPASST registrada para ${reviewData.actaNumber}`);
  };

  const updateFinancialOfficerConfig = (title: string, name: string, doc: string) => {
    if (blockedByDemo()) return;
    setSstBudgetState(prev => ({
      ...prev,
      financialRoleTitle: title,
      financialOfficerName: name,
      financialOfficerDoc: doc
    }));
    showNotification(`Configuración del encargado de presupuesto actualizada a: ${title}`);
  };

  // =========================================================================
  // GESTIÓN DE PLANILLAS PILA Y SEGURIDAD SOCIAL (Estándares 1.1.4 y 1.1.5)
  // =========================================================================
  const addPilaRecord = (recordData: Omit<PilaPayrollRecord, 'id' | 'uploadedAt'>): PilaPayrollRecord => {
    if (blockedByDemo()) return {} as PilaPayrollRecord;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const newRecordId = `pila-${Date.now()}`;
    const newRecord: PilaPayrollRecord = {
      ...recordData,
      id: newRecordId,
      uploadedAt: now
    };

    // 1. Guardar en repositorio central de evidencias
    const newEvidence = addEvidence({
      title: `Planilla PILA ${recordData.payrollType === 'ALTO_RIESGO' ? 'Alto Riesgo (Dec. 2090)' : 'General'} - Periodo ${recordData.period}`,
      fileType: 'DOCUMENT',
      fileName: recordData.fileName,
      fileSize: recordData.fileSize,
      uploadedBy: recordData.uploadedBy || 'Responsable SG-SST',
      url: recordData.fileUrl || (recordData.fileBase64 ? recordData.fileBase64 : 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80'),
      tags: ['PILA', recordData.payrollType, recordData.period, 'SEGURIDAD_SOCIAL']
    });

    // 2. Asociar automáticamente al estándar correspondiente (1.1.4 o 1.1.5)
    const stdCode = recordData.payrollType === 'ALTO_RIESGO' ? '1.1.5' : '1.1.4';
    const targetStd = sstStandards.find(s => s.code === stdCode);
    if (targetStd) {
      attachEvidenceToStandard(targetStd.id, newEvidence.id);
      updateStandardStatus(
        targetStd.id,
        'CUMPLE',
        `Planilla de aportes del periodo ${recordData.period} pagada el ${recordData.paymentDate} (PIN: ${recordData.pinNumber}). Cubre ${recordData.coveredWorkerIds.length} trabajador(es).`
      );
    }

    // 3. Alimentar automáticamente el expediente digital de cada trabajador cubierto
    recordData.coveredWorkerIds.forEach(workerId => {
      addWorkerDocument(workerId, {
        type: 'AFILIACION_SEGURIDAD_SOCIAL',
        title: `Planilla PILA ${recordData.period} (${recordData.payrollType === 'ALTO_RIESGO' ? 'Alto Riesgo' : 'General'})`,
        fileName: recordData.fileName,
        fileSize: recordData.fileSize,
        issueDate: recordData.paymentDate,
        url: recordData.fileUrl,
        fileBase64: recordData.fileBase64,
        uploadedBy: recordData.uploadedBy || 'Talento Humano',
        notes: `Pago verificado el ${recordData.paymentDate} - PIN: ${recordData.pinNumber}`
      });
    });

    setPilaRecords(prev => [newRecord, ...prev]);
    showNotification(`Planilla PILA ${newRecord.pinNumber} (${recordData.period}) registrada y sincronizada`);
    return newRecord;
  };

  const deletePilaRecord = (id: string) => {
    if (blockedByDemo()) return;
    setPilaRecords(prev => prev.filter(r => r.id !== id));
    showNotification('Planilla PILA eliminada del registro');
  };

  // =========================================================================
  // GESTIÓN DE COPASST O VIGÍA DE SST (Estándares 1.1.6 y 1.1.7)
  // =========================================================================
  const setCopasstMechanism = (mechanism: CopasstMechanismType) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      mechanismType: mechanism,
      ruleExplanation: mechanism === 'VIGIA_SST'
        ? 'Configurado como Vigía de Seguridad y Salud en el Trabajo según Decreto 1072/2015 Art. 2.2.4.6.8 Parágrafo 2 (empresas con menos de 10 trabajadores). Designado directamente por el empleador.'
        : 'Configurado como COPASST según Resolución 2013 de 1986 y Decreto 1072 de 2015 (empresas con 10 o más trabajadores). Requiere elección democrática de representantes de trabajadores y designación paritaria del empleador.'
    }));
    showNotification(`Mecanismo de participación configurado a: ${mechanism === 'VIGIA_SST' ? 'Vigía SST' : 'COPASST'}`);
  };

  const updateVigiaProfile = (profileUpdates: Partial<VigiaProfile>) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      vigiaProfile: prev.vigiaProfile ? { ...prev.vigiaProfile, ...profileUpdates } : {
        workerId: 'wrk-001',
        appointmentDate: new Date().toISOString().substring(0, 10),
        termYears: 2,
        termEndDate: new Date(Date.now() + 2 * 365 * 24 * 3600 * 1000).toISOString().substring(0, 10),
        employerName: organization.name,
        employerDoc: organization.nit,
        isSigned: true,
        functionsAccepted: true,
        ...profileUpdates
      }
    }));
    showNotification('Expediente del Vigía de SST actualizado');
  };

  const addVigiaActuation = (actuationData: Omit<VigiaActuation, 'id' | 'registeredBy'>) => {
    if (blockedByDemo()) return;
    const newActuationId = `act-vig-${Date.now()}`;
    const newActuation: VigiaActuation = {
      ...actuationData,
      id: newActuationId,
      registeredBy: 'Vigía de SST'
    };

    // Si genera hallazgo y se envía a ACPM
    if (actuationData.sentToAcpm && actuationData.findingAssociated) {
      const acpmId = addFinding({
        title: actuationData.findingAssociated,
        originModule: 'SST',
        originType: actuationData.type === 'INSPECCION' ? 'INSPECTION' : 'ROUTINE',
        originDetail: `Actuación del Vigía SST (${actuationData.type})`,
        siteName: organization.sites[0]?.name || 'Sede Principal',
        processName: 'Gestión Integral HSEQ',
        description: actuationData.description,
        legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.8',
        severity: 'MAYOR',
        status: 'EN_ACPM',
        reportedBy: 'Vigía de Seguridad y Salud en el Trabajo'
      }, true);
      newActuation.linkedAcpmId = acpmId;
    }

    setCopasstState(prev => ({
      ...prev,
      vigiaActuations: [newActuation, ...prev.vigiaActuations]
    }));
    showNotification('Actuación del Vigía de SST registrada');
  };

  const registerCopasstCandidate = (workerId: string, proposalBrief?: string) => {
    if (blockedByDemo()) return;
    const worker = workers.find(w => w.id === workerId);
    if (!worker) return;

    // Verificar si ya está postulado
    if (copasstState.election.candidates.some(c => c.workerId === workerId)) {
      showNotification('Este trabajador ya se encuentra postulado como candidato', 'warning');
      return;
    }

    const newCandidate: CopasstCandidate = {
      id: `cand-${Date.now()}`,
      workerId,
      registrationDate: new Date().toISOString().substring(0, 10),
      proposalBrief: proposalBrief || 'Compromiso con la seguridad, ergonomía y bienestar de los trabajadores.',
      status: 'ACEPTADO',
      votesCount: 0,
      isElected: false
    };

    setCopasstState(prev => ({
      ...prev,
      election: {
        ...prev.election,
        candidates: [...prev.election.candidates, newCandidate]
      }
    }));
    showNotification(`Trabajador ${worker.firstName} ${worker.lastName} postulado como candidato al COPASST`);
  };

  const castCopasstVote = (voterDocNumber: string, candidateId: string): { success: boolean; message: string } => {
    const cleanDoc = voterDocNumber.replace(/\D/g, '');
    if (!cleanDoc) {
      return { success: false, message: 'Ingrese un número de documento válido.' };
    }

    // 1. Control de voto único (auditoría inmutable)
    const alreadyVoted = copasstState.election.voterAuditLog.some(
      entry => entry.voterDocNumber.replace(/\D/g, '') === cleanDoc
    );
    if (alreadyVoted) {
      return { success: false, message: 'Este documento de identidad ya ejerció su voto en este proceso electoral.' };
    }

    // 2. Validar que la persona esté dentro del censo de trabajadores habilitados
    const isEligibleWorker = workers.some(
      w => w.docNumber.replace(/\D/g, '') === cleanDoc && w.status === 'ACTIVO'
    );
    if (!isEligibleWorker) {
      return { success: false, message: 'El documento no figura en el censo electoral de trabajadores activos habilitados para votar.' };
    }

    // 3. Registrar el voto: secreto garantizado (el voto se suma al candidato, la cédula se anota en el padrón de participación)
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setCopasstState(prev => ({
      ...prev,
      election: {
        ...prev.election,
        voterAuditLog: [
          ...prev.election.voterAuditLog,
          { voterDocNumber, votedAt: now, ipAddress: '127.0.0.1' }
        ],
        candidates: prev.election.candidates.map(c =>
          c.id === candidateId ? { ...c, votesCount: c.votesCount + 1 } : c
        )
      }
    }));

    return { success: true, message: '¡Voto registrado con éxito de manera secreta y segura!' };
  };

  const closeCopasstElection = () => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    setCopasstState(prev => {
      // Ordenar candidatos por número de votos descendente
      const sorted = [...prev.election.candidates].sort((a, b) => b.votesCount - a.votesCount);
      const updatedCandidates = sorted.map((cand, idx) => {
        if (idx === 0) return { ...cand, isElected: true, electedRole: 'PRINCIPAL' as const };
        if (idx === 1) return { ...cand, isElected: true, electedRole: 'SUPLENTE' as const };
        return { ...cand, isElected: false };
      });

      // Crear integrantes de trabajadores a partir de los electos
      const electedMembers: CopasstMember[] = updatedCandidates
        .filter(c => c.isElected)
        .map((c, idx) => ({
          id: `mem-trk-${Date.now()}-${idx}`,
          workerId: c.workerId,
          role: c.electedRole === 'PRINCIPAL' ? 'PRINCIPAL' : 'SUPLENTE',
          party: 'TRABAJADORES',
          appointmentDate: now.substring(0, 10),
          isActive: true
        }));

      // Conservar los del empleador y reemplazar los de los trabajadores
      const employerMembers = prev.members.filter(m => m.party === 'EMPLEADOR');

      return {
        ...prev,
        election: {
          ...prev.election,
          isVotingOpen: false,
          isClosed: true,
          closedAt: now,
          closedBy: 'Comité Electoral Central',
          candidates: updatedCandidates,
          resultsPublished: true
        },
        members: [...employerMembers, ...electedMembers]
      };
    });

    showNotification('Votaciones cerradas y escrutinio electoral oficial generado exitosamente');
  };

  const setEmployerRepresentatives = (principalWorkerId: string, suplenteWorkerId?: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().substring(0, 10);
    const newEmployerMembers: CopasstMember[] = [
      {
        id: `mem-emp-prin-${Date.now()}`,
        workerId: principalWorkerId,
        role: 'PRESIDENTE',
        party: 'EMPLEADOR',
        appointmentDate: now,
        isActive: true,
        signatureDate: now
      }
    ];

    if (suplenteWorkerId) {
      newEmployerMembers.push({
        id: `mem-emp-supl-${Date.now()}`,
        workerId: suplenteWorkerId,
        role: 'SUPLENTE',
        party: 'EMPLEADOR',
        appointmentDate: now,
        isActive: true,
        signatureDate: now
      });
    }

    setCopasstState(prev => {
      const workerMembers = prev.members.filter(m => m.party === 'TRABAJADORES');
      return {
        ...prev,
        presidentWorkerId: principalWorkerId,
        members: [...newEmployerMembers, ...workerMembers]
      };
    });

    showNotification('Representantes del empleador designados formalmente');
  };

  const saveCopasstConformationAct = (actNumber: string, actDate: string) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      conformationActNumber: actNumber,
      conformationActDate: actDate,
      status: 'CUMPLE'
    }));

    // Actualizar Estándar 1.1.6
    const std116 = sstStandards.find(s => s.code === '1.1.6');
    if (std116) {
      updateStandardStatus(std116.id, 'CUMPLE', `COPASST conformado con ${actNumber} de fecha ${actDate}.`);
    }

    showNotification(`Acta de Conformación ${actNumber} legalizada y archivada`);
  };

  const saveCopasstInstallationAct = (presidentWorkerId: string, secretaryWorkerId: string, date: string) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      presidentWorkerId,
      secretaryWorkerId,
      installationActDate: date
    }));
    showNotification('Acta de Instalación del COPASST formalizada');
  };

  const addCopasstMeeting = (meetingData: Omit<CopasstMeeting, 'id' | 'actaCode'>): CopasstMeeting => {
    if (blockedByDemo()) return {} as CopasstMeeting;
    const meetingCount = copasstState.meetings.length + 1;
    const currentYear = new Date().getFullYear();
    const actaCode = `ACTA-COP-${currentYear}-${String(meetingCount).padStart(2, '0')}`;
    const newMeetingId = `mtg-${Date.now()}`;

    // Inicializar firmas paritarias de TODOS los integrantes activos del COPASST si no vienen provistas
    const initialSignatures = meetingData.membersSignatures && meetingData.membersSignatures.length > 0
      ? meetingData.membersSignatures
      : copasstState.members.map(member => {
          const w = workers.find(wrk => wrk.id === member.workerId);
          const isPresident = member.role === 'PRESIDENTE';
          return {
            workerId: member.workerId,
            memberName: w ? `${w.firstName} ${w.lastName}` : 'Miembro COPASST',
            role: member.role,
            party: member.party,
            docNumber: w ? `${w.docType} ${w.docNumber}` : undefined,
            signed: isPresident,
            signedAt: isPresident ? new Date().toISOString().replace('T', ' ').substring(0, 19) : undefined,
            signatureToken: isPresident ? `SIG-COP-${member.workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}` : undefined
          };
        });

    const newMeeting: CopasstMeeting = {
      ...meetingData,
      id: newMeetingId,
      actaCode,
      membersSignatures: initialSignatures,
      commitments: meetingData.commitments.map((c, idx) => ({
        ...c,
        id: `com-${Date.now()}-${idx}`,
        meetingId: newMeetingId
      }))
    };

    // Convertir compromisos automáticamente en tareas pendientes ("¿Qué tengo pendiente?")
    newMeeting.commitments.forEach(commitment => {
      addTask({
        title: `Compromiso COPASST (${actaCode}): ${commitment.description}`,
        module: 'SST',
        type: 'ACPM',
        dueDate: commitment.dueDate,
        responsible: commitment.responsibleName,
        priority: 'ALTA',
        status: 'PENDIENTE',
        siteName: organization.sites[0]?.name || 'Sede Principal'
      });
    });

    setCopasstState(prev => ({
      ...prev,
      meetings: [newMeeting, ...prev.meetings],
      commitments: [...newMeeting.commitments, ...prev.commitments]
    }));

    showNotification(`Reunión ordinaria ${actaCode} registrada con quórum y firmas habilitadas`);
    return newMeeting;
  };

  const updateCopasstMeeting = (meetingId: string, updatedData: Partial<CopasstMeeting>) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => m.id === meetingId ? { ...m, ...updatedData } : m)
    }));
    showNotification('Acta de reunión del COPASST actualizada exitosamente');
  };

  const signMeetingMember = (meetingId: string, workerId: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const token = `SIG-COP-${workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;

    setCopasstState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => {
        if (m.id !== meetingId) return m;
        const currentSigs = m.membersSignatures && m.membersSignatures.length > 0
          ? m.membersSignatures
          : prev.members.map(mb => {
              const wrk = workers.find(w => w.id === mb.workerId);
              return {
                workerId: mb.workerId,
                memberName: wrk ? `${wrk.firstName} ${wrk.lastName}` : 'Miembro COPASST',
                role: mb.role,
                party: mb.party,
                docNumber: wrk ? `${wrk.docType} ${wrk.docNumber}` : undefined,
                signed: false
              };
            });

        const updatedSignatures = currentSigs.map(sig => {
          if (sig.workerId === workerId) {
            return {
              ...sig,
              signed: true,
              signedAt: now,
              signatureToken: token
            };
          }
          return sig;
        });

        const isPresSigned = updatedSignatures.some(s => s.role === 'PRESIDENTE' && s.signed);
        const isSecSigned = updatedSignatures.some(s => s.role === 'SECRETARIO' && s.signed);
        const allSigned = updatedSignatures.length > 0 && updatedSignatures.every(s => s.signed);

        return {
          ...m,
          membersSignatures: updatedSignatures,
          signedByPresident: isPresSigned,
          signedBySecretary: isSecSigned,
          isClosed: allSigned
        };
      })
    }));

    showNotification('Firma electrónica de integrante registrada con token de auditoría legal (Ley 527 de 1999)', 'success');
  };

  const signMeetingAllMembers = (meetingId: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    setCopasstState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => {
        if (m.id !== meetingId) return m;
        const currentSigs = m.membersSignatures && m.membersSignatures.length > 0
          ? m.membersSignatures
          : prev.members.map(mb => {
              const wrk = workers.find(w => w.id === mb.workerId);
              return {
                workerId: mb.workerId,
                memberName: wrk ? `${wrk.firstName} ${wrk.lastName}` : 'Miembro COPASST',
                role: mb.role,
                party: mb.party,
                docNumber: wrk ? `${wrk.docType} ${wrk.docNumber}` : undefined,
                signed: true,
                signedAt: now,
                signatureToken: `SIG-COP-${mb.workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`
              };
            });

        const updatedSignatures = currentSigs.map(sig => ({
          ...sig,
          signed: true,
          signedAt: sig.signedAt || now,
          signatureToken: sig.signatureToken || `SIG-COP-${sig.workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`
        }));

        return {
          ...m,
          membersSignatures: updatedSignatures,
          signedByPresident: true,
          signedBySecretary: true,
          isClosed: true
        };
      })
    }));

    showNotification('Todas las firmas de los integrantes del COPASST formalizadas', 'success');
  };

  const uploadScannedMeetingAct = (meetingId: string, fileData: { fileName: string; fileBase64: string; fileSize: string }) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    setCopasstState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => {
        if (m.id !== meetingId) return m;
        return {
          ...m,
          scannedSignedActFileName: fileData.fileName,
          scannedSignedActUrl: fileData.fileBase64,
          scannedSignedActFileSize: fileData.fileSize,
          scannedSignedActUploadedAt: now,
          isClosed: true
        };
      })
    }));

    showNotification(`Acta física escaneada "${fileData.fileName}" bajo custodia digital legal`, 'success');
  };

  const updateCopasstDocumentNotes = (docType: 'CONFORMATION' | 'INSTALLATION' | 'ELECTION' | 'VIGIA', notes: string) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      conformationActNotes: docType === 'CONFORMATION' ? notes : prev.conformationActNotes,
      installationActNotes: docType === 'INSTALLATION' ? notes : prev.installationActNotes,
      electionActNotes: docType === 'ELECTION' ? notes : prev.electionActNotes,
      vigiaDesignationNotes: docType === 'VIGIA' ? notes : prev.vigiaDesignationNotes
    }));
    showNotification('Cláusulas y observaciones del documento oficial guardadas', 'success');
  };

  const toggleCopasstCommitmentStatus = (commitmentId: string, newStatus: CopasstMeetingCommitment['status']) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      commitments: prev.commitments.map(c => c.id === commitmentId ? { ...c, status: newStatus } : c),
      meetings: prev.meetings.map(m => ({
        ...m,
        commitments: m.commitments.map(c => c.id === commitmentId ? { ...c, status: newStatus } : c)
      }))
    }));
    showNotification(`Estado de compromiso del COPASST actualizado a: ${newStatus}`);
  };

  const createCopasstFinding = (findingData: Omit<CopasstFindingItem, 'id' | 'status' | 'sentToAcpm'>, sendDirectToAcpm = true) => {
    if (blockedByDemo()) return;
    const findingId = `cop-find-${Date.now()}`;
    let linkedAcpmId: string | undefined = undefined;

    if (sendDirectToAcpm) {
      linkedAcpmId = addFinding({
        title: `[COPASST] ${findingData.description.substring(0, 60)}...`,
        originModule: 'SST',
        originType: findingData.sourceType === 'INSPECCION_SEGURIDAD' ? 'INSPECTION' : 'ROUTINE',
        originDetail: `Fuente: ${findingData.sourceRef}`,
        siteName: organization.sites[0]?.name || 'Sede Principal',
        processName: findingData.processName || 'Gestión Integral HSEQ',
        description: findingData.description,
        legalCriterion: findingData.legalRequirementRef || 'Decreto 1072 de 2015 Art. 2.2.4.6.8',
        severity: findingData.classification === 'NO_CONFORMIDAD' || findingData.classification === 'INCUMPLIMIENTO' ? 'CRITICA' : 'MAYOR',
        status: 'EN_ACPM',
        reportedBy: 'COPASST / Vigía de SST'
      }, true);
    }

    const newFinding: CopasstFindingItem = {
      ...findingData,
      id: findingId,
      sentToAcpm: sendDirectToAcpm,
      linkedAcpmId,
      status: sendDirectToAcpm ? 'EN_ACPM' : 'ABIERTO'
    };

    setCopasstState(prev => ({
      ...prev,
      findings: [newFinding, ...prev.findings]
    }));

    showNotification('Hallazgo del COPASST registrado y transferido a la Matriz ACPM');
  };

  const addCopasstTraining = (trainingData: Omit<CopasstTrainingCourse, 'id'>) => {
    if (blockedByDemo()) return;
    const newTraining: CopasstTrainingCourse = {
      ...trainingData,
      id: `trn-cop-${Date.now()}`
    };

    // Actualizar Estándar 1.1.7 si está ejecutada
    const std117 = sstStandards.find(s => s.code === '1.1.7');
    if (std117) {
      updateStandardStatus(std117.id, 'CUMPLE', `Capacitación de integrantes ejecutada: ${trainingData.topic}.`);
    }

    // Registrar en los expedientes de cada trabajador que asistió
    trainingData.attendedWorkerIds.forEach(workerId => {
      recordTrainingAttendance(workerId, {
        trainingTitle: `[COPASST/Vigía] ${trainingData.topic}`,
        date: trainingData.date,
        hours: trainingData.durationHours,
        trainingType: 'SST',
        trainerName: trainingData.entityOrTrainer,
        attendanceVerified: true,
        approved: true,
        certificateFileName: trainingData.evidenceFileName
      });
    });

    setCopasstState(prev => ({
      ...prev,
      trainings: [newTraining, ...prev.trainings]
    }));

    showNotification('Capacitación del COPASST registrada y expedientes de integrantes actualizados');
  };

  // ==============================================================
  // COMITÉ DE CONVIVENCIA LABORAL (CCL) - RESOLUCIÓN 3461 DE 2025
  // ==============================================================

  const registerCclComplaint = (data: {
    channel: CclComplaintCase['channel'];
    complainantWorkerId: string;
    respondentWorkerId: string;
    witnessesText?: string;
    incidentDates: string;
    incidentLocation: string;
    factsDescription: string;
    evidences?: CclEvidenceAttachment[];
  }): CclComplaintCase => {
    const year = new Date().getFullYear();
    const caseIndex = (cclState.complaints.length + 1).toString().padStart(4, '0');
    const caseCode = `CCL-${year}-${caseIndex}`;
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const addDays = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d.toISOString().split('T')[0];
    };

    const newCase: CclComplaintCase = {
      id: caseCode,
      code: caseCode,
      filingDate: today,
      receptionDate: today,
      channel: data.channel,
      status: 'RECIBIDA',
      confidentialityLevel: 'RESERVADO_COMITE',
      complainantWorkerId: data.complainantWorkerId,
      respondentWorkerId: data.respondentWorkerId,
      witnessesText: data.witnessesText,
      incidentDates: data.incidentDates,
      incidentLocation: data.incidentLocation,
      factsDescription: data.factsDescription,
      evidences: data.evidences || [],
      examDeadline: addDays(8),
      hearingsDeadline: addDays(15),
      dialogueDeadline: addDays(25),
      resolutionDeadline: addDays(60),
      extensions: [],
      followUps: [],
      timeline: [
        {
          date: nowTime,
          action: 'Recepción y radicación formal de presunta queja de convivencia',
          responsible: 'Secretaría del CCL',
          newStatus: 'RECIBIDA',
          notes: 'Asignación de código confidencial y apertura de expediente reservado bajo amparo de la Resolución 3461 de 2025.'
        }
      ]
    };

    setTasks(prev => [
      {
        id: `tsk-ccl-${Date.now()}`,
        title: `Actuación confidencial requerida - Expediente ${caseCode}`,
        module: 'SST',
        type: 'REPORTE',
        dueDate: addDays(8),
        priority: 'ALTA',
        status: 'PENDIENTE',
        responsible: 'Secretario/a CCL',
        siteName: organization.sites[0]?.name || 'Sede Principal',
        linkedId: caseCode
      },
      ...prev
    ]);

    setCclState(prev => ({
      ...prev,
      complaints: [newCase, ...prev.complaints]
    }));

    showNotification(`Caso ${caseCode} radicado confidencialmente bajo la Resolución 3461 de 2025`, 'success');
    return newCase;
  };

  const updateCclComplaintStage = (caseId: string, newStage: CclComplaintStatus, notes?: string, nextDueDate?: string) => {
    if (blockedByDemo()) return;
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);

    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId) return c;
        const prevStatus = c.status;
        const updatedTimeline = [
          {
            date: nowTime,
            action: `Transición procesal a: ${newStage.replace(/_/g, ' ')}`,
            responsible: 'Comité de Convivencia Laboral',
            previousStatus: prevStatus,
            newStatus: newStage,
            notes: notes || 'Actuación reglamentaria registrada en el expediente confidencial.'
          },
          ...c.timeline
        ];

        return {
          ...c,
          status: newStage,
          timeline: updatedTimeline,
          ...(nextDueDate ? { resolutionDeadline: nextDueDate } : {})
        };
      })
    }));

    showNotification(`Etapa del caso actualizada a: ${newStage.replace(/_/g, ' ')}`, 'info');
  };

  const recordCclHearing = (caseId: string, party: 'complainant' | 'respondent', hearingData: CclHearingRecord) => {
    if (blockedByDemo()) return;
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);

    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId) return c;
        const currentHearings = c.hearings || {};
        const partyLabel = party === 'complainant' ? 'Parte que presenta la queja (Parte A)' : 'Parte involucrada (Parte B)';

        return {
          ...c,
          hearings: {
            ...currentHearings,
            [party]: hearingData
          },
          timeline: [
            {
              date: nowTime,
              action: `Audiencia de escucha individual: ${partyLabel}`,
              responsible: hearingData.recordedBy || 'Comité de Convivencia Laboral',
              newStatus: c.status,
              notes: 'Diligencia de escucha confidencial y separada realizada con garantía de debido proceso y no revictimización.'
            },
            ...c.timeline
          ]
        };
      })
    }));

    showNotification('Audiencia de escucha confidencial registrada en el expediente', 'success');
  };

  const recordCclDialogueSession = (caseId: string, sessionData: { date: string; attendees: string[]; summary: string; agreementReached: boolean; actCode?: string }) => {
    if (blockedByDemo()) return;
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);

    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          dialogueSession: sessionData,
          status: sessionData.agreementReached ? 'PLAN_MEJORA' : 'DIALOGO_CONCERTACION',
          timeline: [
            {
              date: nowTime,
              action: 'Sesión conjunta de diálogo y concertación',
              responsible: 'Presidente y Secretaria CCL',
              newStatus: sessionData.agreementReached ? 'PLAN_MEJORA' : 'DIALOGO_CONCERTACION',
              notes: sessionData.agreementReached 
                ? 'Espacio de concertación finalizado con acuerdos y suscripción de compromisos de mejora.' 
                : 'Sesión de diálogo adelantada sin concertación total; continúa deliberación preventiva.'
            },
            ...c.timeline
          ]
        };
      })
    }));

    showNotification('Espacio de diálogo y concertación registrado en el expediente', 'success');
  };

  const addCclCommitment = (caseId: string, commitmentData: Omit<CclCommitmentItem, 'id' | 'status'>) => {
    if (blockedByDemo()) return;
    const commitmentId = `cmt-ccl-${Date.now()}`;
    const newCommitment: CclCommitmentItem = {
      ...commitmentData,
      id: commitmentId,
      status: 'PENDIENTE'
    };

    setTasks(prev => [
      {
        id: `tsk-cmt-${Date.now()}`,
        title: `Compromiso de mejora CCL - Expediente ${caseId}`,
        module: 'SST',
        type: 'ACPM',
        dueDate: commitmentData.dueDate,
        priority: 'MEDIA',
        status: 'PENDIENTE',
        responsible: commitmentData.responsibleName,
        siteName: organization.sites[0]?.name || 'Sede Principal',
        linkedId: caseId
      },
      ...prev
    ]);

    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId) return c;
        const currentPlan = c.improvementPlan || { commitments: [], recommendationsToOrganization: [], approvedAt: new Date().toISOString().split('T')[0] };
        return {
          ...c,
          improvementPlan: {
            ...currentPlan,
            commitments: [...currentPlan.commitments, newCommitment]
          }
        };
      })
    }));

    showNotification('Compromiso de mejora agregado y vinculado al Centro de Tareas');
  };

  const toggleCclCommitmentStatus = (caseId: string, commitmentId: string, newStatus: CclCommitmentItem['status']) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId || !c.improvementPlan) return c;
        return {
          ...c,
          improvementPlan: {
            ...c.improvementPlan,
            commitments: c.improvementPlan.commitments.map(item => item.id === commitmentId ? { ...item, status: newStatus } : item)
          }
        };
      })
    }));
    showNotification(`Estado de compromiso actualizado a: ${newStatus}`);
  };

  const addCclFollowUp = (caseId: string, followUpData: Omit<CclFollowUpRecord, 'id'>) => {
    if (blockedByDemo()) return;
    const followUpId = `flw-ccl-${Date.now()}`;
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const record: CclFollowUpRecord = {
      ...followUpData,
      id: followUpId
    };

    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          status: 'EN_SEGUIMIENTO',
          followUps: [...c.followUps, record],
          timeline: [
            {
              date: nowTime,
              action: 'Sesión de verificación y seguimiento de compromisos',
              responsible: followUpData.conductedBy,
              newStatus: 'EN_SEGUIMIENTO',
              notes: followUpData.observations
            },
            ...c.timeline
          ]
        };
      })
    }));

    showNotification('Seguimiento periódico registrado en el expediente');
  };

  const closeCclComplaint = (
    caseId: string,
    closureData: {
      reason: NonNullable<CclComplaintCase['closure']>['closureReason'];
      summary: string;
      generateAcpmAction?: boolean;
      acpmDescription?: string;
    }
  ) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toISOString().replace('T', ' ').substring(0, 16);
    let linkedAcpmId: string | undefined = undefined;

    if (closureData.generateAcpmAction) {
      linkedAcpmId = addFinding({
        title: `[CCL Prevención] ${closureData.acpmDescription || 'Plan institucional de intervención psicosocial y convivencia'}`,
        originModule: 'SST',
        originType: 'ROUTINE',
        originDetail: `Recomendación preventiva institucional derivada de la gestión del CCL (Res. 3461/2025)`,
        siteName: organization.sites[0]?.name || 'Sede Principal',
        processName: 'Gestión Humana y Convivencia',
        description: closureData.acpmDescription || closureData.summary,
        legalCriterion: 'Resolución 3461 de 2025 y Decreto 1072 de 2015 Art. 2.2.4.6.8',
        severity: 'MENOR',
        status: 'EN_ACPM',
        reportedBy: 'Comité de Convivencia Laboral'
      }, true);
    }

    const finalStatus: CclComplaintStatus = 
      closureData.reason === 'REMITIDO_ALTA_DIRECCION' || closureData.reason === 'REMITIDO_MINTRABAJO' 
        ? 'REMITIDA' 
        : closureData.reason === 'ARCHIVO_BAJO_RESERVA' 
        ? 'ARCHIVADA_RESERVA' 
        : 'CERRADA';

    setCclState(prev => ({
      ...prev,
      complaints: prev.complaints.map(c => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          status: finalStatus,
          closure: {
            closedDate: today,
            closureReason: closureData.reason,
            closureSummary: closureData.summary,
            sentToAcpm: Boolean(closureData.generateAcpmAction),
            acpmActionId: linkedAcpmId
          },
          timeline: [
            {
              date: nowTime,
              action: `Cierre formal del caso: ${closureData.reason.replace(/_/g, ' ')}`,
              responsible: 'Comité de Convivencia Laboral',
              newStatus: finalStatus,
              notes: closureData.summary
            },
            ...c.timeline
          ]
        };
      })
    }));

    showNotification(`Expediente ${caseId} cerrado formalmente bajo custodia reservada`, 'success');
  };

  const registerCclCandidate = (workerId: string, proposalBrief?: string): { success: boolean; message: string } => {
    if (blockedByDemo()) return { success: false, message: 'Función en modo demostración' };
    const wrk = workers.find(w => w.id === workerId);
    if (!wrk) return { success: false, message: 'Trabajador no encontrado en la Base Maestra.' };

    const hasPendingComplaint = cclState.complaints.some(
      c => (c.complainantWorkerId === workerId || c.respondentWorkerId === workerId) && c.status !== 'ARCHIVADA_RESERVA'
    );

    if (hasPendingComplaint) {
      return {
        success: false,
        message: 'No es elegible: El trabajador presenta una causal de inhabilidad reglamentada en la Resolución 3461 de 2025 (involucrado en presunta queja de convivencia laboral en el periodo legal).'
      };
    }

    const candidateId = `cand-ccl-${Date.now()}`;
    const today = new Date().toISOString().split('T')[0];

    const newCandidate = {
      id: candidateId,
      workerId: wrk.id,
      workerName: `${wrk.firstName} ${wrk.lastName}`,
      workerDocNumber: wrk.docNumber,
      workerPosition: wrk.position,
      workerArea: wrk.area,
      photoUrl: wrk.photoUrl,
      registrationDate: today,
      proposalBrief: proposalBrief || 'Compromiso firme con la imparcialidad, el diálogo asertivo y la sana convivencia laboral.',
      eligibilityValidated: true,
      status: 'HABILITADO' as const,
      votesCount: 0,
      isElected: false
    };

    setCclState(prev => ({
      ...prev,
      election: {
        ...prev.election,
        candidates: [...prev.election.candidates, newCandidate]
      }
    }));

    showNotification(`Postulación de ${wrk.firstName} ${wrk.lastName} admitida y habilitada`, 'success');
    return { success: true, message: 'Postulación registrada exitosamente con validación de inhabilidad aprobada.' };
  };

  const castCclVote = (voterDocNumber: string, candidateId: string): { success: boolean; message: string } => {
    if (blockedByDemo()) return { success: false, message: 'Función en modo demo' };
    const cleanDoc = voterDocNumber.replace(/\D/g, '');
    if (!cleanDoc) {
      return { success: false, message: 'Ingrese un número de documento válido.' };
    }

    if (!cclState.election.isVotingOpen || cclState.election.isClosed) {
      return { success: false, message: 'El periodo electoral no se encuentra activo o ya fue cerrado.' };
    }

    const voter = workers.find(w => w.docNumber.replace(/\D/g, '') === cleanDoc && w.status === 'ACTIVO');
    if (!voter) {
      return { success: false, message: 'El número de identificación no figura en el censo de trabajadores activos de la empresa.' };
    }

    const alreadyVoted = cclState.election.voterAuditLog.some(
      log => log.voterDocNumber.replace(/\D/g, '') === cleanDoc
    );
    if (alreadyVoted) {
      return { success: false, message: 'Usted ya ha ejercido su derecho al voto en esta jornada electoral.' };
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const auditEntry = {
      voterDocNumber: voter.docNumber,
      votedAt: now,
      ipAddress: '127.0.0.1'
    };

    setCclState(prev => {
      const isBlank = candidateId === 'BLANCO';
      const updatedCandidates = prev.election.candidates.map(cand => {
        if (cand.id === candidateId) {
          return { ...cand, votesCount: cand.votesCount + 1 };
        }
        return cand;
      });

      return {
        ...prev,
        election: {
          ...prev.election,
          votesSubmitted: prev.election.votesSubmitted + 1,
          blankVotes: isBlank ? prev.election.blankVotes + 1 : prev.election.blankVotes,
          voterAuditLog: [...prev.election.voterAuditLog, auditEntry],
          candidates: updatedCandidates
        }
      };
    });

    return { success: true, message: `¡Voto depositado con éxito para ${voter.firstName} ${voter.lastName}! Garantía legal de voto secreto.` };
  };

  const closeCclElection = () => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const sorted = [...cclState.election.candidates].sort((a, b) => b.votesCount - a.votesCount);
    const updatedCandidates = sorted.map((cand, index) => {
      if (index === 0) {
        return { ...cand, isElected: true, electedRole: 'PRINCIPAL' as const };
      } else if (index === 1) {
        return { ...cand, isElected: true, electedRole: 'SUPLENTE' as const };
      }
      return { ...cand, isElected: false };
    });

    const newMembers = [...cclState.members];
    if (updatedCandidates[0]) {
      const idx = newMembers.findIndex(m => m.party === 'TRABAJADORES' && m.isPrincipal);
      if (idx !== -1) {
        newMembers[idx] = { ...newMembers[idx], workerId: updatedCandidates[0].workerId };
      }
    }
    if (updatedCandidates[1]) {
      const idx = newMembers.findIndex(m => m.party === 'TRABAJADORES' && !m.isPrincipal);
      if (idx !== -1) {
        newMembers[idx] = { ...newMembers[idx], workerId: updatedCandidates[1].workerId };
      }
    }

    setCclState(prev => ({
      ...prev,
      members: newMembers,
      election: {
        ...prev.election,
        isVotingOpen: false,
        isClosed: true,
        closedAt: now,
        resultsPublished: true,
        candidates: updatedCandidates
      }
    }));

    showNotification('Jornada electoral del CCL cerrada. Escrutinio oficial generado e inmutable.', 'success');
  };

  const setEmployerCclRepresentatives = (principalWorkerId: string, alternateWorkerId: string) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];

    setCclState(prev => {
      const updatedMembers = prev.members.map(m => {
        if (m.party === 'EMPLEADOR' && m.isPrincipal) {
          return { ...m, workerId: principalWorkerId, appointmentDate: today };
        }
        if (m.party === 'EMPLEADOR' && !m.isPrincipal) {
          return { ...m, workerId: alternateWorkerId, appointmentDate: today };
        }
        return m;
      });

      return {
        ...prev,
        members: updatedMembers
      };
    });

    showNotification('Representantes del empleador ante el CCL designados mediante carta oficial');
  };

  const signCclConfidentiality = (workerId: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const token = `CONF-CCL-${workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;

    setCclState(prev => ({
      ...prev,
      members: prev.members.map(m => {
        if (m.workerId === workerId) {
          return {
            ...m,
            signedConfidentialityAgreement: true,
            confidentialitySignedAt: now,
            confidentialityToken: token
          };
        }
        return m;
      }),
      confidentialityAgreements: {
        ...prev.confidentialityAgreements,
        [workerId]: {
          signed: true,
          signedAt: now,
          token
        }
      }
    }));

    showNotification('Carta de confidencialidad y reserva procesal firmada electrónicamente con validez legal');
  };

  const addCclMeeting = (meetingData: Omit<CclMeeting, 'id' | 'actaCode' | 'membersSignatures' | 'isClosed'>): CclMeeting => {
    const year = new Date().getFullYear();
    const count = (cclState.meetings.length + 1).toString().padStart(2, '0');
    const actaCode = `ACTA-CCL-${meetingData.type === 'ORDINARIA' ? 'ORD' : 'EXT'}-${year}-${count}`;

    const newMeeting: CclMeeting = {
      ...meetingData,
      id: `mtg-ccl-${Date.now()}`,
      actaCode,
      membersSignatures: cclState.members.map(m => {
        const wrk = workers.find(w => w.id === m.workerId);
        return {
          workerId: m.workerId,
          memberName: wrk ? `${wrk.firstName} ${wrk.lastName}` : 'Integrante CCL',
          role: m.role,
          party: m.party,
          signed: false
        };
      }),
      isClosed: false
    };

    setCclState(prev => ({
      ...prev,
      meetings: [newMeeting, ...prev.meetings]
    }));

    showNotification(`Reunión ${actaCode} convocada y registrada en el cronograma mensual`);
    return newMeeting;
  };

  const updateCclMeeting = (meetingId: string, updatedData: Partial<CclMeeting>) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => m.id === meetingId ? { ...m, ...updatedData } : m)
    }));
    showNotification('Acta del Comité de Convivencia Laboral actualizada');
  };

  const signCclMeetingMember = (meetingId: string, workerId: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const token = `SIG-CCL-${workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;

    setCclState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => {
        if (m.id !== meetingId) return m;
        const updatedSigs = m.membersSignatures.map(sig => {
          if (sig.workerId === workerId) {
            return {
              ...sig,
              signed: true,
              signedAt: now,
              signatureToken: token
            };
          }
          return sig;
        });

        const allSigned = updatedSigs.length > 0 && updatedSigs.every(s => s.signed);
        return {
          ...m,
          membersSignatures: updatedSigs,
          isClosed: allSigned
        };
      })
    }));

    showNotification('Firma electrónica de integrante del CCL registrada legalmente', 'success');
  };

  const signCclMeetingAllMembers = (meetingId: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    setCclState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => {
        if (m.id !== meetingId) return m;
        const updatedSigs = m.membersSignatures.map(sig => ({
          ...sig,
          signed: true,
          signedAt: sig.signedAt || now,
          signatureToken: sig.signatureToken || `SIG-CCL-${sig.workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`
        }));

        return {
          ...m,
          membersSignatures: updatedSigs,
          isClosed: true
        };
      })
    }));

    showNotification('Todas las firmas de los integrantes del CCL formalizadas en el acta', 'success');
  };

  const uploadScannedCclMeetingAct = (meetingId: string, fileData: { fileName: string; fileBase64: string; fileSize: string }) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    setCclState(prev => ({
      ...prev,
      meetings: prev.meetings.map(m => {
        if (m.id !== meetingId) return m;
        return {
          ...m,
          scannedActFileName: fileData.fileName,
          scannedActUrl: fileData.fileBase64,
          scannedActUploadDate: now,
          isClosed: true
        };
      })
    }));

    showNotification(`Acta escaneada "${fileData.fileName}" custodiada digitalmente`, 'success');
  };

  const updateCclRegulation = (newText: string) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      reglamentoText: newText,
      reglamentoVersion: '02'
    }));
    showNotification('Reglamento Interno del CCL actualizado y versionado', 'success');
  };

  const updateCclDocumentNotes = (docType: string, notes: string) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      documentNotes: {
        ...prev.documentNotes,
        [docType]: notes
      }
    }));
    showNotification('Observaciones y personalización del documento guardadas', 'success');
  };

  const updateCclProtocol = (protocolId: string, updatedFields: Partial<CclProtocolDocument>) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];
    setCclState(prev => ({
      ...prev,
      protocols: prev.protocols.map(p => {
        if (p.id !== protocolId) return p;
        return {
          ...p,
          ...updatedFields,
          updatedAt: today
        };
      })
    }));
    showNotification('Protocolo del CCL actualizado, estructurado y versionado con éxito', 'success');
  };

  // ==============================================================
  // PROGRAMA ANUAL DE CAPACITACIÓN & AULA VIRTUAL (ESTÁNDAR 1.2)
  // ==============================================================

  const addTrainingActivity = (
    activityData: Omit<TrainingPlanActivity, 'id' | 'rescheduleHistory' | 'attendees' | 'attendeesCount' | 'attendanceRate' | 'createdAt' | 'updatedAt'>
  ): TrainingPlanActivity => {
    const today = new Date().toISOString().split('T')[0];
    const newId = `act-cap-${Date.now()}`;
    const newActivity: TrainingPlanActivity = {
      ...activityData,
      id: newId,
      attendeesCount: 0,
      attendanceRate: 0,
      rescheduleHistory: [],
      attendees: [],
      createdAt: today,
      updatedAt: today
    };

    setTrainingState(prev => ({
      ...prev,
      planActivities: [newActivity, ...prev.planActivities]
    }));

    setTasks(prev => [
      {
        id: `tsk-cap-${Date.now()}`,
        title: `Capacitación Programada: ${newActivity.topic}`,
        module: 'SST',
        type: 'CAPACITACION',
        dueDate: newActivity.scheduledDate,
        priority: 'MEDIA',
        status: 'PENDIENTE',
        responsible: newActivity.responsible,
        siteName: organization.sites[0]?.name || 'Sede Principal',
        linkedId: newActivity.code
      },
      ...prev
    ]);

    showNotification(`Capacitación "${newActivity.topic}" incorporada al Programa Anual`, 'success');
    return newActivity;
  };

  const updateTrainingActivity = (
    activityId: string,
    updates: Partial<TrainingPlanActivity>,
    reason = 'Actualización en el programa',
    userName = 'Líder SG-SST'
  ) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];

    setTrainingState(prev => ({
      ...prev,
      planActivities: prev.planActivities.map(act => {
        if (act.id !== activityId) return act;
        return {
          ...act,
          ...updates,
          updatedAt: today
        };
      })
    }));

    showNotification('Actividad de capacitación actualizada exitosamente');
  };

  const rescheduleTrainingActivity = (
    activityId: string,
    newDate: string,
    reason: string,
    userName = 'Líder SG-SST'
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const today = now.substring(0, 10);
    const newMonth = new Date(newDate).getMonth() + 1;

    setTrainingState(prev => ({
      ...prev,
      planActivities: prev.planActivities.map(act => {
        if (act.id !== activityId) return act;
        const historyEntry: TrainingRescheduleHistoryEntry = {
          id: `resc-${Date.now()}`,
          originalDate: act.scheduledDate,
          newDate,
          reason,
          registeredBy: userName,
          registeredAt: now,
          notes: `Reprogramado de ${act.scheduledDate} a ${newDate}. Motivo: ${reason}`
        };

        return {
          ...act,
          scheduledDate: newDate,
          scheduledMonth: newMonth,
          status: 'REPROGRAMADA',
          rescheduleHistory: [historyEntry, ...act.rescheduleHistory],
          updatedAt: today
        };
      })
    }));

    setTasks(prev =>
      prev.map(t => {
        const act = trainingState.planActivities.find(a => a.id === activityId);
        if (act && t.linkedId === act.code) {
          return { ...t, dueDate: newDate, title: `Capacitación (Reprogramada): ${act.topic}` };
        }
        return t;
      })
    );

    showNotification(`Capacitación reprogramada para el ${newDate} con trazabilidad inmutable`, 'warning');
  };

  const markTrainingNotExecuted = (
    activityId: string,
    reason: string,
    observation?: string,
    rescheduleDecision?: string
  ) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];

    setTrainingState(prev => ({
      ...prev,
      planActivities: prev.planActivities.map(act => {
        if (act.id !== activityId) return act;
        return {
          ...act,
          status: 'NO_EJECUTADA',
          notExecutedReason: reason,
          notExecutedDecision: rescheduleDecision || 'Se evaluará pertinencia en la próxima revisión del programa',
          observations: observation || act.observations,
          updatedAt: today
        };
      })
    }));

    showNotification('Capacitación registrada como NO EJECUTADA. El indicador de cumplimiento ha sido actualizado.', 'info');
  };

  const recordTrainingExecution = (
    activityId: string,
    actualData: {
      actualDate: string;
      actualDurationHours: number;
      attendees: TrainingAttendanceEntry[];
      evidenceFileNames?: string[];
      observations?: string;
    }
  ) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];

    setTrainingState(prev => {
      const act = prev.planActivities.find(a => a.id === activityId);
      if (!act) return prev;

      const attendedCount = actualData.attendees.filter(a => a.attended).length;
      const totalScheduled = act.scheduledWorkerCount > 0 ? act.scheduledWorkerCount : actualData.attendees.length;
      const rate = totalScheduled > 0 ? Math.round((attendedCount / totalScheduled) * 100) : 100;

      const scores = actualData.attendees.filter(a => a.attended && a.evaluationScore !== undefined).map(a => a.evaluationScore!);
      const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : undefined;

      actualData.attendees.filter(a => a.attended).forEach(att => {
        recordTrainingAttendance(att.workerId, {
          trainingTitle: act.topic,
          date: actualData.actualDate,
          hours: actualData.actualDurationHours,
          trainingType: act.activityType === 'PESV_SEGURIDAD_VIAL' ? 'PESV' : act.activityType === 'AMBIENTAL' ? 'AMBIENTAL' : 'SST',
          trainerName: act.facilitator,
          attendanceVerified: true,
          score: att.evaluationScore,
          approved: att.approved,
          certificateFileName: att.certificateCode ? `${att.certificateCode}.pdf` : undefined
        });
      });

      const updatedActivities = prev.planActivities.map(a => {
        if (a.id !== activityId) return a;
        return {
          ...a,
          status: 'EJECUTADA' as const,
          actualDate: actualData.actualDate,
          actualDurationHours: actualData.actualDurationHours,
          attendeesCount: attendedCount,
          attendanceRate: rate,
          averageEvaluationScore: avgScore,
          attendees: actualData.attendees,
          evidenceFileNames: [...a.evidenceFileNames, ...(actualData.evidenceFileNames || [])],
          observations: actualData.observations || a.observations,
          updatedAt: today
        };
      });

      return {
        ...prev,
        planActivities: updatedActivities
      };
    });

    const targetActivity = trainingState.planActivities.find(a => a.id === activityId);
    if (targetActivity) {
      setTasks(prev =>
        prev.map(t => (t.linkedId === targetActivity.code ? { ...t, status: 'COMPLETADA' } : t))
      );
    }

    showNotification('Ejecución registrada, asistencias contabilizadas y perfiles de trabajadores actualizados automáticamente', 'success');
  };

  const completeVirtualCourseForWorker = (data: {
    courseId: string;
    workerDocNumber: string;
    workerName: string;
    scorePercentage: number;
    answers: Record<string, number>;
  }): { success: boolean; certificate?: VirtualCertificate; message: string } => {
    const course = trainingState.virtualCourses.find(c => c.id === data.courseId);
    if (!course) {
      return { success: false, message: 'Curso no encontrado en el catálogo del Aula Virtual.' };
    }

    const passed = data.scorePercentage >= course.minPassingPercentage;
    const today = new Date().toISOString().split('T')[0];
    const matchedWorker = workers.find(w => w.docNumber.trim() === data.workerDocNumber.trim());

    if (!passed) {
      showNotification(`Evaluación completada con ${data.scorePercentage}%. No alcanzó el puntaje mínimo de ${course.minPassingPercentage}%. Puede reintentar.`, 'warning');
      return {
        success: false,
        message: `No aprobado (${data.scorePercentage}%). Se requiere mínimo ${course.minPassingPercentage}%.`
      };
    }

    const certIndex = (trainingState.certificates.length + 1).toString().padStart(6, '0');
    const certCode = `AGA-CAP-${new Date().getFullYear()}-${certIndex}`;
    const certUrl = `https://agae-solutions.com/certificados/verificar/${certCode}`;

    const newCertificate: VirtualCertificate = {
      id: `cert-${Date.now()}`,
      code: certCode,
      courseId: course.id,
      courseTitle: course.title,
      workerId: matchedWorker?.id,
      workerName: matchedWorker ? `${matchedWorker.firstName} ${matchedWorker.lastName}` : data.workerName,
      workerDocNumber: data.workerDocNumber.trim(),
      companyName: organization.name,
      issueDate: today,
      hours: Math.round(course.durationMinutes / 60),
      scorePercentage: data.scorePercentage,
      status: 'VALIDO',
      verificationUrl: certUrl,
      facilitatorName: course.facilitatorName,
      qrCodeData: certUrl,
      registeredInMasterWorker: Boolean(matchedWorker)
    };

    if (matchedWorker) {
      recordTrainingAttendance(matchedWorker.id, {
        trainingTitle: `[Aula Virtual AGAE] ${course.title}`,
        date: today,
        hours: Math.round(course.durationMinutes / 60),
        trainingType: course.category === 'SEGURIDAD_VIAL_PESV' ? 'PESV' : course.category === 'AMBIENTAL_RESIDUOS' ? 'AMBIENTAL' : 'SST',
        trainerName: course.facilitatorName,
        attendanceVerified: true,
        score: data.scorePercentage,
        approved: true,
        certificateFileName: `${certCode}.pdf`
      });
    }

    setTrainingState(prev => {
      const updatedActivities = prev.planActivities.map(act => {
        if (act.linkedVirtualCourseId !== course.id) return act;
        const workerId = matchedWorker?.id || `ext-${data.workerDocNumber}`;
        const alreadyInAttendees = act.attendees.some(a => a.workerDocNumber === data.workerDocNumber);

        const newAttendeeEntry: TrainingAttendanceEntry = {
          workerId,
          workerName: newCertificate.workerName,
          workerDocNumber: data.workerDocNumber,
          workerPosition: matchedWorker?.position || 'Participante Aula Virtual',
          attended: true,
          evaluationScore: data.scorePercentage,
          approved: true,
          certificateCode: certCode,
          registeredAt: today
        };

        const updatedAttendees = alreadyInAttendees
          ? act.attendees.map(a => (a.workerDocNumber === data.workerDocNumber ? newAttendeeEntry : a))
          : [...act.attendees, newAttendeeEntry];

        const newCount = updatedAttendees.filter(a => a.attended).length;
        const rate = act.scheduledWorkerCount > 0 ? Math.round((newCount / act.scheduledWorkerCount) * 100) : 100;

        return {
          ...act,
          attendeesCount: newCount,
          attendanceRate: rate,
          attendees: updatedAttendees,
          status: newCount >= act.scheduledWorkerCount ? ('EJECUTADA' as const) : act.status,
          actualDate: act.actualDate || today
        };
      });

      return {
        ...prev,
        certificates: [newCertificate, ...prev.certificates],
        planActivities: updatedActivities
      };
    });

    showNotification(`¡Aprobado con ${data.scorePercentage}%! Certificado digital ${certCode} emitido e incorporado al expediente laboral`, 'success');
    return {
      success: true,
      certificate: newCertificate,
      message: `¡Felicitaciones! Ha aprobado satisfactoriamente con ${data.scorePercentage}%. Su certificado ha sido emitido.`
    };
  };

  const assignWorkerInduction = (workerId: string, type: 'INDUCCION' | 'REINDUCCION', dueDate: string) => {
    if (blockedByDemo()) return;
    const wrk = workers.find(w => w.id === workerId);
    if (!wrk) return;

    const today = new Date().toISOString().split('T')[0];
    const newInduction: InductionPackage = {
      id: `ind-${Date.now()}`,
      workerId: wrk.id,
      workerName: `${wrk.firstName} ${wrk.lastName}`,
      workerDocNumber: wrk.docNumber,
      workerPosition: wrk.position,
      workerArea: wrk.area,
      hireDate: wrk.hireDate,
      type,
      status: 'PENDIENTE',
      assignedDate: today,
      dueDate,
      generalTopicsCovered: [
        'Política del SG-SST, Objetivos y Compromiso Gerencial',
        'Identificación de Peligros, Evaluación y Control de Riesgos',
        'Conformación y Canales del COPASST y Comité de Convivencia',
        'Plan de Prevención, Preparación y Respuesta ante Emergencias',
        'Derechos y Deberes en el Sistema General de Riesgos Laborales'
      ],
      jobSpecificTopicsCovered: [
        `Peligros y Controles específicos del cargo: ${wrk.position}`,
        'Uso Obligatorio y Mantenimiento de EPP Dotados',
        'Procedimientos de Trabajo Seguro y Reglas que Salvan Vidas'
      ],
      evaluatorName: 'Líder SG-SST',
      isRegisteredInProfile: false
    };

    setTrainingState(prev => ({
      ...prev,
      inductions: [newInduction, ...prev.inductions]
    }));

    setTasks(prev => [
      {
        id: `tsk-ind-${Date.now()}`,
        title: `Inducción SST Pendiente: ${wrk.firstName} ${wrk.lastName}`,
        module: 'SST',
        type: 'CAPACITACION',
        dueDate,
        priority: 'ALTA',
        status: 'PENDIENTE',
        responsible: 'Líder SST',
        siteName: wrk.siteName,
        linkedId: wrk.docNumber
      },
      ...prev
    ]);

    showNotification(`Inducción asignada a ${wrk.firstName} ${wrk.lastName} con vencimiento legal el ${dueDate}`);
  };

  const completeWorkerInduction = (
    inductionId: string,
    score: number,
    evaluatorName: string,
    evidenceFileName?: string
  ) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];
    const certCode = `AGA-IND-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`;

    setTrainingState(prev => {
      const targetInd = prev.inductions.find(i => i.id === inductionId);
      if (!targetInd) return prev;

      const wrk = workers.find(w => w.id === targetInd.workerId);
      if (wrk) {
        setWorkers(workersPrev =>
          workersPrev.map(w => {
            if (w.id !== wrk.id) return w;
            return {
              ...w,
              inductions: [
                {
                  id: `ind-wrk-${Date.now()}`,
                  type: targetInd.type,
                  date: today,
                  evaluationScore: score,
                  approved: score >= 80,
                  trainerName: evaluatorName,
                  evidenceFileName: evidenceFileName || `${certCode}.pdf`,
                  notes: `Inducción calificada con ${score}/100 conforme al Decreto 1072 de 2015.`
                },
                ...w.inductions
              ]
            };
          })
        );
      }

      return {
        ...prev,
        inductions: prev.inductions.map(i => {
          if (i.id !== inductionId) return i;
          return {
            ...i,
            status: score >= 80 ? ('EVALUADO_APROBADO' as const) : ('REPROBADO' as const),
            completedDate: today,
            evaluationScore: score,
            evaluatorName,
            evidenceFileName,
            certificateCode: certCode,
            isRegisteredInProfile: true
          };
        })
      };
    });

    showNotification('Inducción calificada, certificada y archivada en el perfil del trabajador', 'success');
  };

  const approveAiTrainingSuggestion = (suggestionId: string, scheduledMonth: number, scheduledDate: string) => {
    if (blockedByDemo()) return;
    const sug = trainingState.aiSuggestions.find(s => s.id === suggestionId);
    if (!sug) return;

    const count = (trainingState.planActivities.length + 1).toString().padStart(3, '0');
    const newCode = `CAP-${new Date().getFullYear()}-${count}`;

    addTrainingActivity({
      code: newCode,
      topic: sug.proposedTopic,
      objective: sug.objective,
      activityType: 'RIESGO_ESPECIFICO',
      targetAudienceType: 'GRUPO_RIESGO',
      targetAudienceDetail: sug.recommendedTargetAudience,
      targetWorkerIds: workers.slice(0, 10).map(w => w.id),
      scheduledWorkerCount: 10,
      responsible: 'Líder SG-SST / Especialista',
      facilitator: 'ARL / Experto Técnico',
      facilitatorEntity: 'ARL',
      modality: 'HIBRIDA',
      scheduledDate,
      scheduledMonth,
      estimatedDurationHours: sug.recommendedHours,
      requiredResources: 'Sala de formación, material didáctico y evaluaciones',
      locationOrLink: 'Sede Fontibón / Plataforma Virtual',
      status: 'PROGRAMADA',
      evaluationRequired: true,
      passingScoreMin: 80,
      evidenceFileNames: [],
      observations: `Sugerencia de IA aprobada e incorporada al plan. Justificación: ${sug.rationale}`
    });

    setTrainingState(prev => ({
      ...prev,
      aiSuggestions: prev.aiSuggestions.map(s => (s.id === suggestionId ? { ...s, status: 'APROBADA' as const } : s))
    }));

    showNotification(`Sugerencia de IA aprobada e incorporada como ${newCode} en el Programa Anual`, 'success');
  };

  const discardAiTrainingSuggestion = (suggestionId: string) => {
    if (blockedByDemo()) return;
    setTrainingState(prev => ({
      ...prev,
      aiSuggestions: prev.aiSuggestions.map(s => (s.id === suggestionId ? { ...s, status: 'DESCARTADA' as const } : s))
    }));
    showNotification('Sugerencia descartada');
  };

  const addVirtualCourse = (
    courseData: Omit<VirtualCourse, 'id' | 'code' | 'version' | 'publicEnrollmentUrlToken'>
  ): VirtualCourse => {
    const count = (trainingState.virtualCourses.length + 1).toString().padStart(3, '0');
    const code = `CUR-AGAE-${count}`;
    const newCourse: VirtualCourse = {
      ...courseData,
      id: code,
      code,
      version: '1.0',
      publicEnrollmentUrlToken: `AGAE-TOKEN-${code}`
    };

    setTrainingState(prev => ({
      ...prev,
      virtualCourses: [newCourse, ...prev.virtualCourses]
    }));

    showNotification(`Curso virtual "${newCourse.title}" creado en el catálogo del Aula Virtual AGAE`, 'success');
    return newCourse;
  };

  const updateVirtualCourse = (courseId: string, updates: Partial<VirtualCourse>) => {
    if (blockedByDemo()) return;
    setTrainingState(prev => ({
      ...prev,
      virtualCourses: prev.virtualCourses.map(c => (c.id === courseId ? { ...c, ...updates } : c))
    }));
    showNotification('Curso virtual actualizado');
  };

  // ============================================================================
  // POLÍTICA Y OBJETIVOS DEL SG-SST (ESTÁNDARES 2.1.1 Y 2.1.2)
  // ============================================================================
  const updateSstPolicy = (policyUpdates: Partial<SstPolicyDocument>) => {
    if (blockedByDemo()) return;
    setPolicyObjectivesState(prev => {
      const updatedPolicy: SstPolicyDocument = {
        ...prev.policy,
        ...policyUpdates,
        lastRevisionDate: new Date().toISOString().split('T')[0]
      };
      return { ...prev, policy: updatedPolicy };
    });
    showNotification('Política del SG-SST actualizada');
  };

  const signSstPolicyLegalRep = () => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const today = now.split(' ')[0];
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const nextDeadline = nextYear.toISOString().split('T')[0];

    setPolicyObjectivesState(prev => {
      const updatedPolicy: SstPolicyDocument = {
        ...prev.policy,
        status: 'APROBADA_Y_FIRMADA',
        signedByLegalRep: true,
        signedAt: now,
        lastRevisionDate: today,
        nextRevisionDeadline: nextDeadline,
        revisionHistory: [
          {
            id: `rev-${Date.now()}`,
            revisionNumber: (parseInt(prev.policy.version, 10) + 1).toString().padStart(2, '0'),
            revisionDate: today,
            reviewedBy: prev.policy.legalRepName,
            role: 'Representante Legal / Gerencia General',
            changesSummary: 'Revisión anual obligatoria y firma electrónica formal de la Política del SG-SST conforme al Dec. 1072 Art. 2.2.4.6.7.',
            status: 'RATIFICADA_SIN_CAMBIOS'
          },
          ...prev.policy.revisionHistory
        ]
      };
      return { ...prev, policy: updatedPolicy };
    });

    // Mark Standard 2.1.1 as CUMPLE
    updateStandardStatus('std-2.1.1', 'CUMPLE', `Política de SST firmada y fechada por el representante legal el ${today}.`);
    showNotification('Política de SST firmada formalmente por el Representante Legal. Estándar 2.1.1 en CUMPLE.', 'success');
  };

  const addSstPolicyRevision = (revision: Omit<SstPolicyRevisionRecord, 'id'>) => {
    if (blockedByDemo()) return;
    const newRev: SstPolicyRevisionRecord = {
      ...revision,
      id: `rev-${Date.now()}`
    };
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const nextDeadline = nextYear.toISOString().split('T')[0];

    setPolicyObjectivesState(prev => ({
      ...prev,
      policy: {
        ...prev.policy,
        lastRevisionDate: revision.revisionDate,
        nextRevisionDeadline: nextDeadline,
        revisionHistory: [newRev, ...prev.policy.revisionHistory]
      }
    }));
    showNotification('Revisión anual de la política registrada en el historial inmutable');
  };

  const addSstObjective = (
    objectiveData: Omit<SstObjectiveItem, 'id' | 'createdAt' | 'updatedAt' | 'followUps' | 'deviations'>
  ): SstObjectiveItem => {
    if (blockedByDemo()) return {} as SstObjectiveItem;
    const now = new Date().toISOString().split('T')[0];
    const newObj: SstObjectiveItem = {
      ...objectiveData,
      id: `obj-${Date.now()}`,
      followUps: [],
      deviations: [],
      createdAt: now,
      updatedAt: now
    };

    setPolicyObjectivesState(prev => ({
      ...prev,
      objectives: [newObj, ...prev.objectives]
    }));

    // Mark Standard 2.1.2 as CUMPLE
    updateStandardStatus('std-2.1.2', 'CUMPLE', `Objetivo ${newObj.code} formulado y articulado con la política de SST.`);
    showNotification(`Objetivo ${newObj.code} creado y vinculado a la Política de SST`, 'success');
    return newObj;
  };

  const updateSstObjective = (id: string, updates: Partial<SstObjectiveItem>) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setPolicyObjectivesState(prev => ({
      ...prev,
      objectives: prev.objectives.map(o => o.id === id ? { ...o, ...updates, updatedAt: now } : o)
    }));
    showNotification('Objetivo actualizado correctamente');
  };

  const deleteSstObjective = (id: string) => {
    if (blockedByDemo()) return;
    setPolicyObjectivesState(prev => ({
      ...prev,
      objectives: prev.objectives.filter(o => o.id !== id)
    }));
    showNotification('Objetivo eliminado del sistema', 'info');
  };

  const addSstObjectiveFollowUp = (objectiveId: string, followUp: Omit<SstObjectiveFollowUp, 'id'>) => {
    if (blockedByDemo()) return;
    const newFollowUp: SstObjectiveFollowUp = {
      ...followUp,
      id: `fu-${Date.now()}`
    };

    setPolicyObjectivesState(prev => ({
      ...prev,
      objectives: prev.objectives.map(o => {
        if (o.id !== objectiveId) return o;
        // Auto-calculate new status
        let newStatus = o.status;
        if (o.targetCriteria === 'SUPERAR_VALOR') {
          if (followUp.actualValue >= o.targetValue) newStatus = 'CUMPLIDO';
          else if (followUp.actualValue >= o.targetValue * 0.85) newStatus = 'EN_CUMPLIMIENTO';
          else newStatus = 'EN_RIESGO';
        } else if (o.targetCriteria === 'MANTENER_DEBAJO') {
          if (followUp.actualValue <= o.targetValue) newStatus = 'EN_CUMPLIMIENTO';
          else if (followUp.actualValue <= o.targetValue * 1.2) newStatus = 'EN_RIESGO';
          else newStatus = 'INCUMPLIDO';
        } else if (o.targetCriteria === 'RANGO') {
          const min = o.rangeMin ?? 0;
          const max = o.rangeMax ?? 100;
          if (followUp.actualValue >= min && followUp.actualValue <= max) newStatus = 'CUMPLIDO';
          else newStatus = 'EN_RIESGO';
        }

        return {
          ...o,
          status: newStatus,
          followUps: [newFollowUp, ...o.followUps],
          updatedAt: new Date().toISOString().split('T')[0]
        };
      })
    }));

    showNotification('Seguimiento periódico registrado exitosamente', 'success');
  };

  const addSstObjectiveDeviation = (
    objectiveId: string,
    deviation: Omit<SstObjectiveDeviationAction, 'id' | 'registeredAt'>,
    sendDirectToAcpm = true
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    const devId = `dev-${Date.now()}`;
    let acpmFindingId: string | undefined = undefined;

    const targetObj = policyObjectivesState.objectives.find(o => o.id === objectiveId);

    if (sendDirectToAcpm && targetObj) {
      acpmFindingId = addFinding({
        title: `Desviación en Objetivo ${targetObj.code}: ${targetObj.name}`,
        description: `Análisis: ${deviation.deviationAnalysis} | Causa Raíz: ${deviation.rootCause} | Acción Requerida: ${deviation.requiredAction}`,
        originType: 'LEGAL_REQUIREMENT',
        originModule: 'SST',
        originDetail: `Objetivo SG-SST: ${targetObj.code} - ${targetObj.name}`,
        processName: 'Gestión de Seguridad y Salud en el Trabajo (SG-SST)',
        severity: 'MAYOR',
        status: 'ABIERTO',
        reportedBy: deviation.responsible,
        siteName: organization.name,
        legalCriterion: `Decreto 1072/2015 Art. 2.2.4.6.17 y Res. 0312/2019 Estándar 2.1.2 (${targetObj.code})`
      }, true);
    }

    const newDeviation: SstObjectiveDeviationAction = {
      ...deviation,
      id: devId,
      registeredAt: now,
      sentToAcpm: sendDirectToAcpm,
      acpmFindingId
    };

    setPolicyObjectivesState(prev => ({
      ...prev,
      objectives: prev.objectives.map(o => {
        if (o.id !== objectiveId) return o;
        return {
          ...o,
          status: 'EN_RIESGO',
          deviations: [newDeviation, ...o.deviations],
          updatedAt: now
        };
      })
    }));

    showNotification(
      sendDirectToAcpm
        ? 'Desviación registrada y transferida automáticamente a la Matriz ACPM'
        : 'Desviación y acción preventiva registradas',
      'warning'
    );
  };

  // Evaluación Inicial del SG-SST (Decreto 1072/2015 Art. 2.2.4.6.16 & Estándar 2.1.3)
  const updateInitialEvaluationItem = (itemId: string, updates: Partial<InitialEvaluationItem>) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setInitialEvaluationState(prev => ({
      ...prev,
      updatedAt: now,
      items: prev.items.map(it => it.id === itemId ? { ...it, ...updates, evaluationDate: now } : it)
    }));
    showNotification('Criterio de evaluación inicial actualizado', 'success');
  };

  const addInitialEvaluationAction = (actionData: Omit<InitialEvaluationAction, 'id' | 'createdAt'>): InitialEvaluationAction => {
    const now = new Date().toISOString().split('T')[0];
    const newActId = `act-eval-${Date.now()}`;
    let acpmFindingId = actionData.acpmFindingId;

    if (actionData.sentToAcpm && !acpmFindingId) {
      const crit = initialEvaluationState.items.find(i => i.id === actionData.criterionId);
      acpmFindingId = addFinding({
        title: `Plan de Mejora Evaluación Inicial: ${actionData.criterionCode} - ${crit?.aspect?.slice(0, 50) || 'Brecha'}`,
        description: `Brecha: ${actionData.gapDescription} | Acción requerida: ${actionData.requiredAction} | Recursos: ${actionData.resourcesNeeded || 'Asignados por SG-SST'}`,
        originType: 'LEGAL_REQUIREMENT',
        originModule: 'SST',
        originDetail: `Evaluación Inicial SG-SST Art. 2.2.4.6.16 (${actionData.criterionCode})`,
        processName: 'Evaluación y Diagnóstico SG-SST',
        severity: 'MAYOR',
        status: 'ABIERTO',
        reportedBy: actionData.responsible,
        siteName: organization.name,
        legalCriterion: `Decreto 1072 de 2015 Art. 2.2.4.6.16 (${actionData.criterionCode})`
      }, true);
    }

    const createdAction: InitialEvaluationAction = {
      ...actionData,
      id: newActId,
      createdAt: now,
      acpmFindingId
    };

    setInitialEvaluationState(prev => ({
      ...prev,
      updatedAt: now,
      actions: [createdAction, ...prev.actions],
      items: prev.items.map(it => it.id === actionData.criterionId ? { ...it, actionPlanId: newActId } : it)
    }));

    showNotification(
      actionData.sentToAcpm 
        ? 'Acción de mejora registrada y vinculada a la Matriz ACPM Central'
        : 'Acción de mejora registrada en la Evaluación Inicial',
      'success'
    );
    return createdAction;
  };

  const updateInitialEvaluationAction = (actionId: string, updates: Partial<InitialEvaluationAction>) => {
    if (blockedByDemo()) return;
    setInitialEvaluationState(prev => ({
      ...prev,
      updatedAt: new Date().toISOString().split('T')[0],
      actions: prev.actions.map(a => a.id === actionId ? { ...a, ...updates } : a)
    }));
    showNotification('Acción de mejora actualizada', 'info');
  };

  const exportEvaluationActionToAcpm = (actionId: string) => {
    const act = initialEvaluationState.actions.find(a => a.id === actionId);
    if (!act || act.sentToAcpm) return;
    const crit = initialEvaluationState.items.find(i => i.id === act.criterionId);
    const findingId = addFinding({
      title: `Plan de Mejora Evaluación Inicial: ${act.criterionCode} - ${crit?.aspect?.slice(0, 50) || 'Brecha'}`,
      description: `Brecha: ${act.gapDescription} | Acción requerida: ${act.requiredAction}`,
      originType: 'LEGAL_REQUIREMENT',
      originModule: 'SST',
      originDetail: `Evaluación Inicial SG-SST Art. 2.2.4.6.16 (${act.criterionCode})`,
      processName: 'Evaluación y Diagnóstico SG-SST',
      severity: 'MAYOR',
      status: 'ABIERTO',
      reportedBy: act.responsible,
      siteName: organization.name,
      legalCriterion: `Decreto 1072 de 2015 Art. 2.2.4.6.16 (${act.criterionCode})`
    }, true);

    setInitialEvaluationState(prev => ({
      ...prev,
      actions: prev.actions.map(a => a.id === actionId ? { ...a, sentToAcpm: true, acpmFindingId: findingId } : a)
    }));
    showNotification('Brecha transferida exitosamente a la Matriz ACPM Central', 'success');
  };

  const setInitialEvaluationOverallStatus = (newStatus: InitialEvaluationOverallStatus, approverName?: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setInitialEvaluationState(prev => ({
      ...prev,
      status: newStatus,
      updatedAt: now,
      approverName: approverName || prev.approverName,
      finalizedAt: newStatus === 'FINALIZADA' ? now : prev.finalizedAt
    }));

    if (newStatus === 'FINALIZADA') {
      updateStandardStatus(
        'std-2.1.3',
        'CUMPLE',
        `Evaluación Inicial del SG-SST completada y formalizada bajo el Art. 2.2.4.6.16 del Decreto 1072 de 2015 por ${initialEvaluationState.evaluatorName} el ${now}.`
      );
      showNotification('Evaluación Inicial formalizada exitosamente. Estándar 2.1.3 calificado como CUMPLE.', 'success');
    } else {
      showNotification(`Estado de la Evaluación Inicial actualizado a: ${newStatus}`, 'info');
    }
  };

  const updateInitialEvaluationConclusions = (conclusions: string, recommendations: string) => {
    if (blockedByDemo()) return;
    setInitialEvaluationState(prev => ({
      ...prev,
      technicalConclusions: conclusions,
      technicalRecommendations: recommendations,
      updatedAt: new Date().toISOString().split('T')[0]
    }));
    showNotification('Conclusiones y recomendaciones técnicas guardadas', 'success');
  };

  const finalizeEvaluationSnapshot = () => {
    const metrics = calculateInitialEvaluationMetrics(initialEvaluationState.items);
    const now = new Date().toISOString().split('T')[0];
    const snapRecord = {
      id: `hist-${Date.now()}`,
      periodYear: initialEvaluationState.evaluationPeriod,
      evaluationDate: now,
      version: initialEvaluationState.version,
      evaluatorName: initialEvaluationState.evaluatorName,
      evaluatorRole: initialEvaluationState.evaluatorRole,
      approverName: initialEvaluationState.approverName,
      complianceScorePercentage: metrics.complianceScorePercentage,
      totalGaps: metrics.totalGaps,
      status: 'FINALIZADA' as const,
      technicalConclusions: initialEvaluationState.technicalConclusions
    };

    setInitialEvaluationState(prev => ({
      ...prev,
      status: 'FINALIZADA',
      finalizedAt: now,
      history: [snapRecord, ...prev.history]
    }));

    updateStandardStatus(
      'std-2.1.3',
      'CUMPLE',
      `Evaluación Inicial cerrada formalmente el ${now} con ${metrics.complianceScorePercentage}% de cumplimiento y ${metrics.totalGaps} brechas.`
    );
    showNotification('Evaluación Inicial cerrada y archivada en el historial inmutable', 'success');
  };

  // ==============================================================
  // ARCHIVO Y RETENCIÓN DOCUMENTAL (Dec. 1072 Art. 2.2.4.6.12 & 13)
  // ==============================================================
  const updateControlProcedureSection = (sectionId: string, content: string, notes?: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setDocumentManagementState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        lastUpdatedAt: now,
        sections: prev.procedure.sections.map(sec => 
          sec.id === sectionId 
            ? { ...sec, content, isCustomized: true, notes: notes ?? sec.notes } 
            : sec
        )
      }
    }));
    showNotification('Sección del procedimiento actualizada y guardada', 'success');
  };

  const resetControlProcedureSectionToDefault = (sectionId: string) => {
    if (blockedByDemo()) return;
    const defaultSec = DEFAULT_CONTROL_PROCEDURE.sections.find(s => s.id === sectionId);
    if (!defaultSec) return;
    const now = new Date().toISOString().split('T')[0];
    setDocumentManagementState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        lastUpdatedAt: now,
        sections: prev.procedure.sections.map(sec => 
          sec.id === sectionId 
            ? { ...sec, content: defaultSec.content, isCustomized: false } 
            : sec
        )
      }
    }));
    showNotification('Sección restablecida al texto normativo sugerido', 'info');
  };

  const updateControlProcedureApproval = (approvalData: {
    preparedBy?: { name: string; role: string; date: string; signatureText?: string };
    reviewedBy?: { name: string; role: string; date: string; signatureText?: string };
    approvedBy?: { name: string; role: string; date: string; signatureText?: string };
    status?: DocumentControlProcedure['status'];
    version?: string;
  }) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setDocumentManagementState(prev => {
      const updatedProc: DocumentControlProcedure = {
        ...prev.procedure,
        preparedBy: approvalData.preparedBy ? { ...prev.procedure.preparedBy, ...approvalData.preparedBy } : prev.procedure.preparedBy,
        reviewedBy: approvalData.reviewedBy ? { ...prev.procedure.reviewedBy, ...approvalData.reviewedBy } : prev.procedure.reviewedBy,
        approvedBy: approvalData.approvedBy ? { ...prev.procedure.approvedBy, ...approvalData.approvedBy } : prev.procedure.approvedBy,
        status: approvalData.status ?? prev.procedure.status,
        version: approvalData.version ?? prev.procedure.version,
        lastUpdatedAt: now
      };
      return {
        ...prev,
        procedure: updatedProc
      };
    });
    showNotification('Flujo de revisión y aprobación del procedimiento actualizado', 'success');
  };

  const approveDocumentControlProcedure = (approvedByName: string, approvedByRole: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setDocumentManagementState(prev => {
      const updatedProc: DocumentControlProcedure = {
        ...prev.procedure,
        status: 'VIGENTE',
        approvedBy: {
          name: approvedByName,
          role: approvedByRole,
          date: now,
          signatureText: `FIRMADO DIGITALMENTE POR ${approvedByName.toUpperCase()}`
        },
        issueDate: now,
        lastUpdatedAt: now
      };

      // Also ensure the controlled document PR-SGSST-GEN-001 is set to VIGENTE
      const updatedDocs = prev.documents.map(doc => {
        if (doc.code === updatedProc.code) {
          return {
            ...doc,
            status: 'VIGENTE' as const,
            approvedBy: approvedByName,
            approvedAt: now,
            updatedAt: now
          };
        }
        return doc;
      });

      return {
        ...prev,
        procedure: updatedProc,
        documents: updatedDocs,
        metrics: calculateDocumentMetrics(updatedDocs)
      };
    });

    // Certify Standard 2.2.1
    updateStandardStatus(
      'std-2.2.1',
      'CUMPLE',
      `Procedimiento de Control Documental formalizado y vigente bajo Decreto 1072/2015 Art. 2.2.4.6.12 y 2.2.4.6.13 por ${approvedByName} el ${now}.`
    );

    showNotification('¡Procedimiento de Control Documental formalizado y vigente! Estándar 2.2.1 en CUMPLE.', 'success');
  };

  const addControlledDocument = (
    docData: Omit<ControlledDocument, 'id' | 'code' | 'currentVersion' | 'versionHistory' | 'createdDate' | 'lastUpdatedDate'> & { customConsecutive?: number }
  ): ControlledDocument => {
    const now = new Date().toISOString().split('T')[0];
    const typeCode = docData.typeCode || docData.documentTypeId || 'RG';
    const processCode = docData.processCode || docData.processId || 'GEN';
    const generatedCode = generateNextDocumentCode(
      typeCode,
      docData.system,
      processCode,
      documentManagementState.documents,
      docData.customConsecutive
    );

    const newDoc: ControlledDocument = {
      ...docData,
      id: `doc-${Date.now()}`,
      code: generatedCode,
      typeCode,
      documentTypeId: typeCode,
      processCode,
      processId: processCode,
      typeName: docData.typeName || typeCode,
      processName: docData.processName || processCode,
      responsibleRole: docData.responsibleRole || docData.responsible || 'Líder SG-SST',
      responsible: docData.responsible || docData.responsibleRole || 'Líder SG-SST',
      authorName: docData.authorName || 'AGAE SOLUTIONS',
      storageSupport: docData.storageSupport || 'DIGITAL_CLOUD',
      retentionLegalBasis: docData.retentionLegalBasis || docData.retentionBasis || 'Control Operativo SG-SST',
      retentionBasis: docData.retentionBasis || docData.retentionLegalBasis || 'Control Operativo SG-SST',
      retentionStartEvent: docData.retentionStartEvent || 'FECHA_EMISION',
      isControlledDocument: docData.isControlledDocument ?? true,
      currentVersion: '001',
      versionHistory: [],
      createdDate: now,
      createdAt: now,
      lastUpdatedDate: now,
      updatedAt: now
    };

    setDocumentManagementState(prev => {
      const updatedDocs = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updatedDocs,
        metrics: calculateDocumentMetrics(updatedDocs)
      };
    });

    showNotification(`Documento controlado creado con código único ${newDoc.code}`, 'success');
    return newDoc;
  };

  const updateControlledDocument = (id: string, updates: Partial<ControlledDocument>) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setDocumentManagementState(prev => {
      const updatedDocs = prev.documents.map(d => d.id === id ? { ...d, ...updates, lastUpdatedDate: now, updatedAt: now } : d);
      return {
        ...prev,
        documents: updatedDocs,
        metrics: calculateDocumentMetrics(updatedDocs)
      };
    });
    showNotification('Documento actualizado en el Repositorio Central', 'info');
  };

  const createNewDocumentVersion = (id: string, changeSummary: string, approvedBy: string, fileUrl?: string) => {
    if (blockedByDemo()) return;
    const doc = documentManagementState.documents.find(d => d.id === id);
    if (!doc) return;

    const now = new Date().toISOString().split('T')[0];
    const currentVerNum = parseInt(doc.currentVersion, 10) || 1;
    const nextVerNum = currentVerNum + 1;
    const nextVersionStr = String(nextVerNum).padStart(3, '0');

    const historicalEntry = {
      version: doc.currentVersion,
      approvedDate: doc.approvedDate || doc.approvedAt || doc.createdDate || doc.createdAt || now,
      approvedBy: doc.approvedBy || doc.approverName || approvedBy,
      changeSummary: changeSummary,
      status: 'OBSOLETO' as const,
      fileUrl: doc.fileUrl
    };

    setDocumentManagementState(prev => {
      const updatedDocs = prev.documents.map(d => {
        if (d.id !== id) return d;
        return {
          ...d,
          currentVersion: nextVersionStr,
          status: 'VIGENTE' as const,
          approvedDate: now,
          approvedAt: now,
          approvedBy,
          fileUrl: fileUrl || d.fileUrl,
          lastUpdatedDate: now,
          updatedAt: now,
          versionHistory: [historicalEntry, ...d.versionHistory]
        };
      });

      return {
        ...prev,
        documents: updatedDocs,
        metrics: calculateDocumentMetrics(updatedDocs)
      };
    });

    showNotification(`Nueva versión ${nextVersionStr} del documento ${doc.code} aprobada y vigente`, 'success');
  };

  const addExternalDocument = (data: {
    title: string;
    description: string;
    system: ControlledDocument['system'];
    processId: string;
    documentTypeId: string;
    responsible: string;
    externalSource: string;
    externalIssueDate: string;
    externalCode?: string;
    fileUrl?: string;
    retentionYears?: number;
    retentionBasis?: string;
    confidentiality?: ControlledDocument['confidentiality'];
    physicalLocation?: string;
  }): ControlledDocument => {
    const now = new Date().toISOString().split('T')[0];
    const generatedCode = generateNextDocumentCode(
      data.documentTypeId || 'RG',
      data.system,
      data.processId,
      documentManagementState.documents
    );

    const extDoc: ControlledDocument = {
      id: `doc-ext-${Date.now()}`,
      code: generatedCode,
      title: data.title,
      description: data.description,
      system: data.system,
      processCode: data.processId,
      processId: data.processId,
      processName: data.processId,
      typeCode: data.documentTypeId || 'RG',
      documentTypeId: data.documentTypeId || 'RG',
      typeName: data.documentTypeId || 'RG',
      originModule: 'DOCUMENTOS',
      isControlledDocument: true,
      isExternalDocument: true,
      isExternal: true,
      externalEntity: data.externalSource,
      externalSource: data.externalSource,
      externalIssueDate: data.externalIssueDate,
      externalCode: data.externalCode,
      responsibleRole: data.responsible,
      responsible: data.responsible,
      authorName: data.externalSource,
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: data.retentionYears ?? 5,
      retentionLegalBasis: data.retentionBasis ?? 'Documento de origen externo para consulta y control operativo',
      retentionBasis: data.retentionBasis ?? 'Documento de origen externo para consulta y control operativo',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: (data.retentionYears ?? 5) >= 20,
      confidentiality: data.confidentiality || 'CONFIDENCIAL',
      physicalLocation: data.physicalLocation || 'Archivo Digital Central AGAE / Nube Segura',
      fileUrl: data.fileUrl,
      approvedDate: now,
      approvedAt: now,
      approvedBy: data.responsible,
      createdDate: now,
      createdAt: now,
      lastUpdatedDate: now,
      updatedAt: now
    };

    setDocumentManagementState(prev => {
      const updatedDocs = [extDoc, ...prev.documents];
      return {
        ...prev,
        documents: updatedDocs,
        metrics: calculateDocumentMetrics(updatedDocs)
      };
    });

    showNotification(`Documento externo incorporado y codificado como ${extDoc.code}`, 'success');
    return extDoc;
  };

  const addDocumentTypeCatalog = (typeItem: Omit<DocumentTypeCatalogItem, 'isSystemDefault'>) => {
    setDocumentManagementState(prev => {
      const itemWithDefaults: DocumentTypeCatalogItem = {
        ...typeItem,
        code: typeItem.code || typeItem.prefix || 'DOC',
        prefix: typeItem.prefix || typeItem.code || 'DOC',
        isSystemDefault: false
      };
      return {
        ...prev,
        typeCatalog: [...prev.typeCatalog, itemWithDefaults],
        typesCatalog: [...(prev.typesCatalog || prev.typeCatalog), itemWithDefaults]
      };
    });
    showNotification(`Tipo documental '${typeItem.prefix || typeItem.code}' agregado al catálogo`, 'success');
  };

  const addDocumentProcessCatalog = (processItem: Omit<DocumentProcessCatalogItem, 'isSystemDefault'>) => {
    setDocumentManagementState(prev => {
      const itemWithDefaults: DocumentProcessCatalogItem = {
        ...processItem,
        code: processItem.code || 'GEN',
        isSystemDefault: false
      };
      return {
        ...prev,
        processCatalog: [...prev.processCatalog, itemWithDefaults],
        processesCatalog: [...(prev.processesCatalog || prev.processCatalog), itemWithDefaults]
      };
    });
    showNotification(`Proceso '${processItem.code}' agregado al catálogo`, 'success');
  };

  const updateDocumentTypeCatalog = (id: string, updates: Partial<DocumentTypeCatalogItem>) => {
    setDocumentManagementState(prev => ({
      ...prev,
      typeCatalog: prev.typeCatalog.map(t => (t.id === id || t.code === id) ? { ...t, ...updates } : t),
      typesCatalog: (prev.typesCatalog || prev.typeCatalog).map(t => (t.id === id || t.code === id) ? { ...t, ...updates } : t)
    }));
    showNotification('Catálogo de tipos documentales actualizado', 'info');
  };

  const updateDocumentProcessCatalog = (id: string, updates: Partial<DocumentProcessCatalogItem>) => {
    setDocumentManagementState(prev => ({
      ...prev,
      processCatalog: prev.processCatalog.map(p => (p.id === id || p.code === id) ? { ...p, ...updates } : p),
      processesCatalog: (prev.processesCatalog || prev.processCatalog).map(p => (p.id === id || p.code === id) ? { ...p, ...updates } : p)
    }));
    showNotification('Catálogo de procesos actualizado', 'info');
  };

  // -------------------------------------------------------------------------
  // Rendición de Cuentas sobre el Desempeño en SST (Estándar 2.3.1, Dec. 1072 Art. 2.2.4.6.8 Num. 3)
  // -------------------------------------------------------------------------
  const setCurrentAccountabilityPeriod = (period: string) => {
    setAccountabilityState(prev => ({
      ...prev,
      currentPeriod: period
    }));
    showNotification(`Periodo de Rendición de Cuentas cambiado a: ${period}`, 'info');
  };

  const updateAccountabilityReport = (reportId: string, updates: Partial<AccountabilityReport>) => {
    setAccountabilityState(prev => {
      const updatedReports = prev.reports.map(r => {
        if (r.id !== reportId) return r;
        const newStatus = (r.status === 'PENDIENTE' && (updates.managementDescription || updates.achievedResults))
          ? ('EN_ELABORACION' as const)
          : (updates.status || r.status);
        return {
          ...r,
          ...updates,
          status: newStatus
        };
      });
      return {
        ...prev,
        reports: updatedReports
      };
    });
  };

  const submitAccountabilityForReview = (reportId: string) => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const token = `SIG-WRK-${Date.now().toString(36).toUpperCase()}`;

    setAccountabilityState(prev => {
      const updatedReports = prev.reports.map(r => {
        if (r.id !== reportId) return r;
        const newHistory = [
          ...r.historyLog,
          {
            id: `h-${Date.now()}`,
            timestamp: now,
            action: 'Rendición de cuentas completada y enviada para revisión jerárquica',
            author: r.workerName,
            note: 'Firma electrónica registrada por el responsable'
          }
        ];
        return {
          ...r,
          status: 'PENDIENTE_REVISION' as const,
          completedAt: now,
          workerSignedAt: now,
          workerSignatureToken: token,
          historyLog: newHistory
        };
      });
      return {
        ...prev,
        reports: updatedReports
      };
    });

    showNotification('Rendición de cuentas enviada a revisión exitosamente', 'success');
  };

  const reviewAndFinalizeAccountability = (
    reportId: string,
    reviewData: {
      reviewerObservations: string;
      approved: boolean;
      reviewerId?: string;
      reviewerName: string;
      reviewerPosition: string;
    }
  ) => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const token = `SIG-REV-${Date.now().toString(36).toUpperCase()}`;

    let reportTarget: AccountabilityReport | undefined;

    setAccountabilityState(prev => {
      const updatedReports = prev.reports.map(r => {
        if (r.id !== reportId) return r;
        reportTarget = r;
        const newStatus = reviewData.approved ? ('FINALIZADA' as const) : ('EN_ELABORACION' as const);
        const newHistory = [
          ...r.historyLog,
          {
            id: `h-${Date.now()}`,
            timestamp: now,
            action: reviewData.approved
              ? `Revisión técnica aprobada por ${reviewData.reviewerName}`
              : `Rendición devuelta con observaciones por ${reviewData.reviewerName}`,
            author: reviewData.reviewerName,
            note: reviewData.reviewerObservations
          }
        ];
        return {
          ...r,
          status: newStatus,
          reviewedAt: now,
          reviewerId: reviewData.reviewerId,
          reviewerName: reviewData.reviewerName,
          reviewerPosition: reviewData.reviewerPosition,
          reviewerObservations: reviewData.reviewerObservations,
          reviewerApproved: reviewData.approved,
          reviewerSignedAt: reviewData.approved ? now : undefined,
          reviewerSignatureToken: reviewData.approved ? token : undefined,
          registeredInRepository: reviewData.approved ? true : r.registeredInRepository,
          historyLog: newHistory
        };
      });
      return {
        ...prev,
        reports: updatedReports
      };
    });

    if (reviewData.approved && reportTarget) {
      // 1. Integración automática con el Repositorio Documental Centralizado (2.2.1)
      const docCode = reportTarget.code || generateNextDocumentCode('IF', 'SGSST', 'GEN', documentManagementState.documents);
      const nowIso = new Date().toISOString().replace('T', ' ').substring(0, 16);
      
      const existsInDocs = documentManagementState.documents.some(d => d.code === docCode || d.title.includes(reportTarget?.workerName || ''));
      if (!existsInDocs) {
        const autoDoc: ControlledDocument = {
          id: `doc-acc-${Date.now()}`,
          code: docCode,
          title: `Informe Individual de Rendición de Cuentas SST - ${reportTarget.workerName} (${reportTarget.period})`,
          description: `Informe formal de cumplimiento de responsabilidades en SST conforme al Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3. Cargo: ${reportTarget.workerPosition}.`,
          system: 'SGSST',
          processCode: 'GEN',
          processId: 'GEN',
          processName: 'Gestión Integral HSEQ',
          typeCode: 'IF',
          documentTypeId: 'IF',
          typeName: 'Informe',
          originModule: 'SST',
          isControlledDocument: true,
          responsibleRole: reportTarget.workerPosition,
          responsible: reportTarget.workerName,
          authorName: reportTarget.workerName,
          status: 'VIGENTE',
          storageSupport: 'DIGITAL_CLOUD',
          currentVersion: '001',
          versionHistory: [],
          retentionYears: 5,
          retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Art. 2.2.4.6.12',
          retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Art. 2.2.4.6.12',
          retentionStartEvent: 'FECHA_EMISION',
          isMandatory20Years: false,
          confidentiality: 'INTERNO',
          physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
          approvedDate: nowIso,
          approvedAt: nowIso,
          approvedBy: reviewData.reviewerName,
          createdDate: nowIso,
          createdAt: nowIso,
          lastUpdatedDate: nowIso,
          updatedAt: nowIso
        };

        setDocumentManagementState(prev => {
          const updated = [autoDoc, ...prev.documents];
          return {
            ...prev,
            documents: updated,
            metrics: calculateDocumentMetrics(updated)
          };
        });
      }

      // 2. Actualizar Estándar 2.3.1 a CUMPLE
      updateStandardStatus(
        'std-2.3.1',
        'CUMPLE',
        `Rendición de cuentas anual formalmente finalizada y suscrita por la alta dirección y responsables de procesos para la vigencia ${reportTarget.period}.`
      );

      showNotification(`Rendición de cuentas de ${reportTarget.workerName} finalizada y archivada en el Repositorio Documental`, 'success');
    } else {
      showNotification('Rendición de cuentas devuelta al responsable con observaciones', 'info');
    }
  };

  const generateConsolidatedAccountabilityReport = (
    period: string,
    managerName: string = 'Lic. Fernando Ortiz Salazar'
  ): AccountabilityConsolidatedReport => {
    const periodReports = accountabilityState.reports.filter(r => r.period === period);
    const totalEligibleWorkers = periodReports.length || 6;
    const completedCount = periodReports.filter(r => r.status === 'FINALIZADA').length;
    const inReviewCount = periodReports.filter(r => r.status === 'PENDIENTE_REVISION').length;
    const inProgressCount = periodReports.filter(r => r.status === 'EN_ELABORACION').length;
    const pendingCount = periodReports.filter(r => r.status === 'PENDIENTE').length;

    const globalComplianceRate = totalEligibleWorkers > 0
      ? Math.round((completedCount / totalEligibleWorkers) * 1000) / 10
      : 0;

    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const code = `IF-SGSST-GEN-${String(accountabilityState.consolidatedReports.length + 4).padStart(3, '0')}`;

    const newConsolidated: AccountabilityConsolidatedReport = {
      id: `cons-${Date.now()}`,
      code,
      period,
      generatedAt: now,
      totalEligibleWorkers,
      completedCount,
      inReviewCount,
      inProgressCount,
      pendingCount,
      globalComplianceRate,
      keyGapsIdentified: [
        'Demoras en la entrega de diagnósticos analíticos de salud ocupacional por parte de IPS externas.',
        'Necesidad de reforzar la señalización y espejos de seguridad en cruces ciegos del almacén central.',
        'Fortalecimiento de la dotación ignífuga y linternas intrínsecas para la brigada en horarios nocturnos.'
      ],
      strategicCommitments: [
        'Garantizar la culminación de mediciones higiénicas y su articulación con el sistema de vigilancia epidemiológica.',
        'Desarrollar el Simulacro de Evacuación en octubre con articulación distrital y reporte al IDIGER.',
        'Efectuar la sesión formal de Revisión por la Dirección en noviembre con presencia del Representante Legal.'
      ],
      approvedByManager: true,
      managerName,
      managerSignedAt: now,
      documentMasterCode: code
    };

    setAccountabilityState(prev => ({
      ...prev,
      consolidatedReports: [newConsolidated, ...prev.consolidatedReports]
    }));

    // Registrar en el repositorio documental central (2.2.1)
    const autoDoc: ControlledDocument = {
      id: `doc-cons-${Date.now()}`,
      code,
      title: `Informe Consolidado Anual de Rendición de Cuentas SST - Periodo ${period}`,
      description: `Consolidado corporativo del cumplimiento de responsabilidades en SST en todos los niveles organizacionales (Decreto 1072 Art. 2.2.4.6.8 Numeral 3).`,
      system: 'SGSST',
      processCode: 'GEN',
      processId: 'GEN',
      processName: 'Gestión Integral HSEQ',
      typeCode: 'IF',
      documentTypeId: 'IF',
      typeName: 'Informe',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Gerencia General',
      responsible: managerName,
      authorName: 'Coordinación SG-SST',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: 5,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Art. 2.2.4.6.12',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Art. 2.2.4.6.12',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: false,
      confidentiality: 'INTERNO',
      physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
      approvedDate: now,
      approvedAt: now,
      approvedBy: managerName,
      createdDate: now,
      createdAt: now,
      lastUpdatedDate: now,
      updatedAt: now
    };

    setDocumentManagementState(prev => {
      const updated = [autoDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    showNotification(`Informe Consolidado ${code} generado y radicado en el Repositorio Documental`, 'success');
    return newConsolidated;
  };

  const registerAccountabilityReportInRepository = (reportId: string) => {
    const report = accountabilityState.reports.find(r => r.id === reportId);
    if (!report) return;

    const docCode = report.code || generateNextDocumentCode('IF', 'SGSST', 'GEN', documentManagementState.documents);
    const nowIso = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const autoDoc: ControlledDocument = {
      id: `doc-acc-${Date.now()}`,
      code: docCode,
      title: `Informe Individual de Rendición de Cuentas SST - ${report.workerName} (${report.period})`,
      description: `Informe formal de cumplimiento de responsabilidades en SST conforme al Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3. Cargo: ${report.workerPosition}.`,
      system: 'SGSST',
      processCode: 'GEN',
      processId: 'GEN',
      processName: 'Gestión Integral HSEQ',
      typeCode: 'IF',
      documentTypeId: 'IF',
      typeName: 'Informe',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: report.workerPosition,
      responsible: report.workerName,
      authorName: report.workerName,
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: 5,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Art. 2.2.4.6.12',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Numeral 3 y Art. 2.2.4.6.12',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: false,
      confidentiality: 'INTERNO',
      physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
      approvedDate: report.reviewedAt || nowIso,
      approvedAt: report.reviewedAt || nowIso,
      approvedBy: report.reviewerName || 'Gerencia General',
      createdDate: report.completedAt || nowIso,
      createdAt: report.completedAt || nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [autoDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setAccountabilityState(prev => ({
      ...prev,
      reports: prev.reports.map(r => r.id === reportId ? { ...r, registeredInRepository: true, documentMasterCode: docCode } : r)
    }));

    showNotification(`Documento ${docCode} registrado exitosamente en el Repositorio Central`, 'success');
  };

  // --- Matriz de Requisitos Legales (2.4.1) ---
  const updateLegalRequirement = (requirementId: string, updates: Partial<LegalRequirementItem>) => {
    setLegalMatrixState(prev => {
      const updatedReqs = prev.requirements.map(req => {
        if (req.id !== requirementId) return req;
        const nowIso = new Date().toISOString().substring(0, 10);
        return {
          ...req,
          ...updates,
          updatedAt: nowIso,
          historyLog: [
            ...(req.historyLog || []),
            {
              id: `h-${Date.now()}`,
              date: nowIso,
              action: 'Actualización de datos del requisito legal',
              author: updates.evaluatorName || 'Responsable SG-SST'
            }
          ]
        };
      });
      return {
        ...prev,
        requirements: updatedReqs,
        metrics: calculateLegalMatrixMetrics(updatedReqs)
      };
    });
    showNotification('Requisito legal actualizado correctamente', 'success');
  };

  const addLegalRequirement = (item: Omit<LegalRequirementItem, 'id' | 'createdAt' | 'updatedAt'>) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const newId = `leg-${Date.now()}`;
    const newRequirement: LegalRequirementItem = {
      ...item,
      id: newId,
      createdAt: nowIso,
      updatedAt: nowIso,
      historyLog: [
        {
          id: `h-${Date.now()}`,
          date: nowIso,
          action: 'Incorporación formal a la matriz de requisitos legales',
          author: item.evaluatorName || 'Responsable SG-SST'
        }
      ]
    };

    setLegalMatrixState(prev => {
      const updatedReqs = [newRequirement, ...prev.requirements];
      return {
        ...prev,
        requirements: updatedReqs,
        metrics: calculateLegalMatrixMetrics(updatedReqs)
      };
    });
    showNotification(`Requisito ${newRequirement.internalCode} agregado a la matriz`, 'success');
  };

  const deleteLegalRequirement = (requirementId: string) => {
    setLegalMatrixState(prev => {
      const updatedReqs = prev.requirements.filter(r => r.id !== requirementId);
      return {
        ...prev,
        requirements: updatedReqs,
        metrics: calculateLegalMatrixMetrics(updatedReqs)
      };
    });
    showNotification('Requisito eliminado de la matriz', 'info');
  };

  const evaluateLegalRequirement = (
    requirementId: string,
    evaluation: {
      complianceStatus: LegalRequirementItem['complianceStatus'];
      evidenceExisting: string;
      evidenceEvaluationNotes: string;
      evaluatorName: string;
      evaluationDate?: string;
      findings?: string;
      improvementAction?: string;
    }
  ) => {
    const evalDate = evaluation.evaluationDate || new Date().toISOString().substring(0, 10);
    const nextRev = new Date();
    nextRev.setDate(nextRev.getDate() + 90);
    const nextReviewStr = nextRev.toISOString().substring(0, 10);

    setLegalMatrixState(prev => {
      const updatedReqs = prev.requirements.map(req => {
        if (req.id !== requirementId) return req;
        return {
          ...req,
          complianceStatus: evaluation.complianceStatus,
          existingEvidenceDescription: evaluation.evidenceExisting || req.existingEvidenceDescription,
          evidenceEvaluationNotes: evaluation.evidenceEvaluationNotes,
          evaluatorName: evaluation.evaluatorName,
          lastEvaluationDate: evalDate,
          nextReviewDate: nextReviewStr,
          findingsOrObservations: evaluation.findings || req.findingsOrObservations,
          improvementActionDescription: evaluation.improvementAction || req.improvementActionDescription,
          historyLog: [
            ...(req.historyLog || []),
            {
              id: `h-${Date.now()}`,
              date: evalDate,
              action: `Evaluación de cumplimiento legal: ${evaluation.complianceStatus}`,
              author: evaluation.evaluatorName,
              note: evaluation.evidenceEvaluationNotes
            }
          ]
        };
      });

      return {
        ...prev,
        requirements: updatedReqs,
        lastFullEvaluationDate: evalDate,
        metrics: calculateLegalMatrixMetrics(updatedReqs)
      };
    });

    // Certificar estándar 2.4.1 como CUMPLE
    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.4.1' || s.id === 'std-2.4.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-matriz-legal-2026', 'evi-procedimiento-legal-001']))
        };
      }
      return s;
    }));

    showNotification('Evaluación de cumplimiento legal registrada exitosamente', 'success');
  };

  const updateLegalProcedureSection = (sectionId: string, content: string) => {
    setLegalMatrixState(prev => {
      const updatedSections = prev.procedure.sections.map(s => {
        if (s.id !== sectionId) return s;
        return {
          ...s,
          content,
          isCustomized: true,
          lastModifiedAt: new Date().toISOString().substring(0, 10)
        };
      });

      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          sections: updatedSections,
          updatedAt: new Date().toISOString().substring(0, 10)
        }
      };
    });
  };

  const resetLegalProcedureSectionToDefault = (sectionId: string) => {
    const defaultSection = DEFAULT_LEGAL_PROCEDURE.sections.find(s => s.id === sectionId);
    if (!defaultSection) return;

    setLegalMatrixState(prev => {
      const updatedSections = prev.procedure.sections.map(s => {
        if (s.id !== sectionId) return s;
        return {
          ...s,
          content: defaultSection.content,
          isCustomized: false,
          lastModifiedAt: new Date().toISOString().substring(0, 10)
        };
      });

      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          sections: updatedSections,
          updatedAt: new Date().toISOString().substring(0, 10)
        }
      };
    });
    showNotification('Sección restablecida al texto normativo institucional', 'info');
  };

  const approveLegalProcedure = (approverName: string, approverPosition: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setLegalMatrixState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        status: 'VIGENTE',
        approvedBy: approverName,
        approvedPosition: approverPosition,
        approvedDate: nowIso,
        updatedAt: nowIso
      }
    }));

    // Auto-registrar en repositorio central (2.2.1)
    const docCode = legalMatrixState.procedure.code;
    const exists = documentManagementState.documents.some(d => d.code === docCode);
    if (!exists) {
      const procDoc: ControlledDocument = {
        id: `doc-proc-leg-${Date.now()}`,
        code: docCode,
        title: legalMatrixState.procedure.title,
        description: 'Procedimiento documentado institucional para la identificación, actualización continua y evaluación periódica del cumplimiento de requisitos legales (Decreto 1072/15 Art. 2.2.4.6.12 Num. 15).',
        system: 'SGSST',
        processCode: 'LEG',
        processId: 'LEG',
        processName: 'Gestión Jurídica y Normativa',
        typeCode: 'PR',
        documentTypeId: 'PR',
        typeName: 'Procedimiento',
        originModule: 'SST',
        isControlledDocument: true,
        responsibleRole: legalMatrixState.procedure.responsibleRole || 'Líder HSEQ & Coordinadora SG-SST',
        responsible: legalMatrixState.procedure.reviewedBy || 'Marcela Rincón Ortiz',
        authorName: legalMatrixState.procedure.preparedBy || 'Marcela Rincón Ortiz',
        status: 'VIGENTE',
        storageSupport: 'DIGITAL_CLOUD',
        currentVersion: legalMatrixState.procedure.version,
        versionHistory: [],
        retentionYears: 20,
        retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 1 (Retención 20 años para procedimientos y registros)',
        retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
        retentionStartEvent: 'FECHA_EMISION',
        isMandatory20Years: true,
        confidentiality: 'INTERNO',
        physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
        approvedDate: nowIso,
        approvedAt: nowIso,
        approvedBy: approverName,
        createdDate: legalMatrixState.procedure.preparedDate || nowIso,
        createdAt: legalMatrixState.procedure.preparedDate || nowIso,
        lastUpdatedDate: nowIso,
        updatedAt: nowIso
      };

      setDocumentManagementState(dPrev => {
        const docs = [procDoc, ...dPrev.documents];
        return {
          ...dPrev,
          documents: docs,
          metrics: calculateDocumentMetrics(docs)
        };
      });
    }

    // Actualizar estándar 2.4.1 a CUMPLE
    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.4.1' || s.id === 'std-2.4.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-legal-001']))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento ${docCode} aprobado y archivado en el Repositorio Documental Central`, 'success');
  };

  const registerLegalMatrixInRepository = (type: 'MATRIZ' | 'PROCEDIMIENTO' | 'DIAGNOSTICO') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    let docCode = '';
    let docTitle = '';
    let docType = 'MT';
    let docTypeName = 'Matriz';
    let description = '';

    if (type === 'MATRIZ') {
      docCode = 'MT-SGSST-LEG-001';
      docTitle = 'Matriz de Requisitos Legales y Normativos en SST, Ambiente y Seguridad Vial';
      docType = 'MT';
      docTypeName = 'Matriz';
      description = 'Matriz viva y estructurada de requisitos normativos aplicables conforme al Decreto 1072/15 Art. 2.2.4.6.8 y Res. 0312/19 Estándar 2.4.1.';
    } else if (type === 'PROCEDIMIENTO') {
      docCode = legalMatrixState.procedure.code;
      docTitle = legalMatrixState.procedure.title;
      docType = 'PR';
      docTypeName = 'Procedimiento';
      description = 'Procedimiento institucional documentado de 18 secciones para identificación, actualización y evaluación legal.';
    } else {
      docCode = 'IF-SGSST-LEG-001';
      docTitle = `Informe Diagnóstico de Cumplimiento Legal SG-SST - ${nowIso}`;
      docType = 'IF';
      docTypeName = 'Informe';
      description = `Informe diagnóstico de cumplimiento de requisitos legales con porcentaje real: ${legalMatrixState.metrics.complianceDisplay}.`;
    }

    const exists = documentManagementState.documents.some(d => d.code === docCode);
    if (exists) {
      showNotification(`El documento ${docCode} ya se encuentra registrado en el repositorio`, 'info');
      return;
    }

    const newDoc: ControlledDocument = {
      id: `doc-leg-${type.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'LEG',
      processId: 'LEG',
      processName: 'Gestión Jurídica y Normativa',
      typeCode: docType,
      documentTypeId: docType,
      typeName: docTypeName,
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Responsable SG-SST / Asesor Jurídico',
      responsible: 'Marcela Rincón Ortiz',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 1 y Numeral 15',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    // Actualizar estándar 2.4.1
    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.4.1' || s.id === 'std-2.4.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-matriz-legal-2026']))
        };
      }
      return s;
    }));

    showNotification(`Documento ${docCode} registrado exitosamente en el Repositorio Documental Central`, 'success');
  };

  // --- Mecanismos de Comunicación Interna y Externa en SST (Estándar 2.5.1, Dec. 1072 Art. 2.2.4.6.14) ---
  const addCommunicationItem = (itemData: Omit<CommunicationMatrixItem, 'id' | 'updatedAt'>) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    const newItem: CommunicationMatrixItem = {
      ...itemData,
      id: `com-${Date.now()}`,
      updatedAt: nowStr
    };
    setCommunicationState(prev => ({
      ...prev,
      matrix: [newItem, ...prev.matrix],
      lastUpdated: nowStr
    }));
    showNotification(`Comunicación ${newItem.code} registrada exitosamente en la Matriz`, 'success');
  };

  const updateCommunicationItem = (itemId: string, updates: Partial<CommunicationMatrixItem>) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setCommunicationState(prev => ({
      ...prev,
      matrix: prev.matrix.map(m => m.id === itemId ? { ...m, ...updates, updatedAt: nowStr } : m),
      lastUpdated: nowStr
    }));
    showNotification('Registro de comunicación actualizado', 'success');
  };

  const deleteCommunicationItem = (itemId: string) => {
    setCommunicationState(prev => ({
      ...prev,
      matrix: prev.matrix.map(m => m.id === itemId ? { ...m, isActive: false } : m)
    }));
    showNotification('Registro inactivado en la matriz para auditoría', 'info');
  };

  const addCommunicationStakeholder = (stakeholderData: Omit<CommunicationStakeholder, 'id'>) => {
    const newStk: CommunicationStakeholder = {
      ...stakeholderData,
      id: `stk-${Date.now()}`
    };
    setCommunicationState(prev => ({
      ...prev,
      stakeholders: [...prev.stakeholders, newStk]
    }));
    showNotification(`Parte interesada "${newStk.name}" agregada`, 'success');
  };

  const updateCommunicationStakeholder = (id: string, updates: Partial<CommunicationStakeholder>) => {
    setCommunicationState(prev => ({
      ...prev,
      stakeholders: prev.stakeholders.map(s => s.id === id ? { ...s, ...updates } : s)
    }));
    showNotification('Parte interesada actualizada', 'success');
  };

  const addCommunicationChannel = (channelData: Omit<CommunicationChannel, 'id'>) => {
    const newChn: CommunicationChannel = {
      ...channelData,
      id: `chn-${Date.now()}`
    };
    setCommunicationState(prev => ({
      ...prev,
      channels: [...prev.channels, newChn]
    }));
    showNotification(`Canal "${newChn.name}" agregado al catálogo`, 'success');
  };

  const updateCommunicationChannel = (id: string, updates: Partial<CommunicationChannel>) => {
    setCommunicationState(prev => ({
      ...prev,
      channels: prev.channels.map(c => c.id === id ? { ...c, ...updates } : c)
    }));
    showNotification('Canal de comunicación actualizado', 'success');
  };

  const createQrReport = (reportData: Omit<SstQrReport, 'id' | 'consecutive' | 'updatedAt' | 'internalNotes'>): SstQrReport => {
    const now = new Date();
    const nowStr = now.toISOString().substring(0, 16).replace('T', ' ');
    const year = now.getFullYear();
    const nextNum = communicationState.reports.length + 1;
    const consecutive = `REP-${year}-${String(nextNum).padStart(3, '0')}`;

    const newReport: SstQrReport = {
      ...reportData,
      id: `rep-${Date.now()}`,
      consecutive,
      internalNotes: [
        {
          id: `note-init-${Date.now()}`,
          author: 'Sistema AGAE (Recepción Móvil QR)',
          date: nowStr,
          comment: `Reporte radicado con éxito mediante Código QR para la sede "${reportData.siteName}". Nivel de prioridad inicial: ${reportData.priority}.`
        }
      ],
      updatedAt: nowStr
    };

    setCommunicationState(prev => ({
      ...prev,
      reports: [newReport, ...prev.reports],
      lastUpdated: nowStr
    }));

    // Actualizar estándar 2.5.1 a CUMPLE
    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.5.1' || s.id === 'std-2.5.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-qr-reportes-sst']))
        };
      }
      return s;
    }));

    showNotification(`✓ Reporte ${consecutive} radicado exitosamente en el Centro de Reportes SST`, 'success');
    return newReport;
  };

  const updateQrReport = (reportId: string, updates: Partial<SstQrReport>) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => r.id === reportId ? { ...r, ...updates, updatedAt: nowStr } : r),
      lastUpdated: nowStr
    }));
    showNotification('Reporte SST actualizado', 'success');
  };

  const addQrReportInternalNote = (reportId: string, noteText: string, author = 'Responsable SG-SST') => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => {
        if (r.id !== reportId) return r;
        return {
          ...r,
          internalNotes: [
            ...r.internalNotes,
            {
              id: `note-${Date.now()}`,
              author,
              date: nowStr,
              comment: noteText
            }
          ],
          updatedAt: nowStr
        };
      }),
      lastUpdated: nowStr
    }));
    showNotification('Nota interna registrada en el historial del reporte', 'success');
  };

  const generateAcpmFromQrReport = (
    reportId: string,
    acpmData: {
      title: string;
      immediateAction: string;
      correctiveAction: string;
      responsibleName: string;
      responsibleEmail: string;
      dueDate: string;
      priority: 'ALTA' | 'MEDIA' | 'BAJA';
      rootCauses?: string[];
    }
  ): string => {
    const targetReport = communicationState.reports.find(r => r.id === reportId);
    if (!targetReport) return '';

    const now = new Date();
    const nowStr = now.toISOString().substring(0, 16).replace('T', ' ');
    const year = now.getFullYear();
    const acpmCode = `ACPM-${year}-${String(acpmActions.length + 1).padStart(3, '0')}`;
    const acpmId = `acpm-qr-${Date.now()}`;

    // Crear la acción en la Matriz Central ACPM de AGAE SOLUTIONS
    const newAcpmAction: AcpmAction = {
      id: acpmId,
      code: acpmCode,
      findingId: targetReport.id,
      findingCode: targetReport.consecutive,
      title: acpmData.title || `Acción Correctiva derivada de Reporte ${targetReport.consecutive} (${targetReport.reportType})`,
      originModule: 'SST',
      associatedRequirement: 'Estándar 2.5.1 / Dec. 1072 Art. 2.2.4.6.14 - Mecanismos de Comunicación y Reporte',
      causeAnalysisMethod: '5_WHY',
      rootCauses: acpmData.rootCauses || [
        `Condición o comportamiento evidenciado en ${targetReport.location}.`,
        'Falta de control operacional o mantenimiento preventivo detectado por reporte ciudadano.'
      ],
      immediateAction: acpmData.immediateAction || targetReport.immediateActionTaken || 'Aislamiento preventivo y señalización del área.',
      correctiveAction: acpmData.correctiveAction,
      responsibleName: acpmData.responsibleName || targetReport.assignedResponsible || 'Ing. Marcela Rincón Ortiz',
      responsibleEmail: acpmData.responsibleEmail || 'sst@agaesolutions.com',
      dueDate: acpmData.dueDate,
      priority: acpmData.priority,
      status: 'ABIERTA',
      evidences: targetReport.evidencePhotoUrl ? [
        {
          id: `evi-rep-${Date.now()}`,
          title: `Registro fotográfico soporte del Reporte QR ${targetReport.consecutive}`,
          fileType: 'IMAGE',
          fileName: `foto-${targetReport.consecutive}.jpg`,
          fileSize: '1.2 MB',
          uploadedAt: nowStr,
          uploadedBy: 'Reporte Móvil QR',
          url: targetReport.evidencePhotoUrl,
          tags: ['REPORTE_QR', targetReport.consecutive, 'SST', 'ACPM'],
          linkedEntityCount: 1
        }
      ] : [],
      history: [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowStr,
          userName: 'Ing. Marcela Rincón (SST)',
          action: 'APERTURA',
          newState: 'ABIERTA',
          comment: `Acción ACPM generada y conectada automáticamente desde el Reporte Móvil ${targetReport.consecutive} (${targetReport.siteName}).`
        }
      ]
    };

    // Actualizar matriz central de ACPM
    setAcpmActions(prev => [newAcpmAction, ...prev]);

    // Vincular en el reporte QR y cambiar estado a VINCULADO_ACPM
    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => {
        if (r.id !== reportId) return r;
        return {
          ...r,
          status: 'VINCULADO_ACPM',
          linkedAcpmId: acpmId,
          linkedAcpmCode: acpmCode,
          requiresAcpm: true,
          internalNotes: [
            ...r.internalNotes,
            {
              id: `note-${Date.now()}`,
              author: 'Sistema AGAE (Integración ACPM)',
              date: nowStr,
              comment: `Se generó y vinculó la Acción Central ${acpmCode} en la Matriz de ACPM.`
            }
          ],
          updatedAt: nowStr
        };
      }),
      lastUpdated: nowStr
    }));

    showNotification(`✓ Acción ${acpmCode} creada en la Matriz Central de ACPM y vinculada al reporte ${targetReport.consecutive}`, 'success');
    return acpmId;
  };

  const updateCommunicationProcedureSection = (sectionId: string, content: string) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setCommunicationState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            content,
            isEdited: content.trim() !== sec.defaultContent.trim(),
            updatedAt: nowStr
          };
        })
      },
      lastUpdated: nowStr
    }));
    showNotification('Sección del procedimiento de comunicación actualizada', 'success');
  };

  const resetCommunicationProcedureSectionToDefault = (sectionId: string) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setCommunicationState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            content: sec.defaultContent,
            isEdited: false,
            updatedAt: nowStr
          };
        })
      },
      lastUpdated: nowStr
    }));
    showNotification('Sección restablecida a su texto normativo original', 'info');
  };

  const approveCommunicationProcedure = (approverName: string) => {
    const nowStr = new Date().toISOString().substring(0, 10);
    setCommunicationState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        status: 'APROBADO',
        approvedBy: approverName,
        approvalDate: nowStr
      },
      lastUpdated: nowStr
    }));

    // Actualizar estándar 2.5.1 a CUMPLE
    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.5.1' || s.id === 'std-2.5.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-com-001']))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento PR-SGSST-COM-001 formalmente aprobado por ${approverName}`, 'success');
  };

  const addCommunicationEffectivenessEvaluation = (evalData: Omit<CommunicationEffectivenessEvaluation, 'id'>) => {
    const newEval: CommunicationEffectivenessEvaluation = {
      ...evalData,
      id: `eval-${Date.now()}`
    };
    setCommunicationState(prev => ({
      ...prev,
      evaluations: [newEval, ...prev.evaluations],
      lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
    }));
    showNotification('Evaluación de eficacia de comunicación registrada', 'success');
  };

  const registerCommunicationInRepository = (type: 'MATRIZ' | 'PROCEDIMIENTO' | 'INFORME_DIAGNOSTICO') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    let docCode = 'PR-SGSST-COM-001';
    let docTitle = 'Procedimiento de Mecanismos de Comunicación Interna y Externa en SST';
    let docType: 'PR' | 'MT' | 'IF' = 'PR';
    let docTypeName = 'Procedimiento';
    let description = 'Procedimiento oficial conforme al Decreto 1072/15 Art. 2.2.4.6.14 y Res. 0312/19 Estándar 2.5.1.';

    if (type === 'MATRIZ') {
      docCode = 'MT-SGSST-COM-001';
      docTitle = `Matriz Institucional de Comunicaciones Internas y Externas en SST (${nowIso.substring(0, 4)})`;
      docType = 'MT';
      docTypeName = 'Matriz';
      description = 'Matriz dinámica de comunicaciones internas y externas, canales, partes interesadas y custodia de evidencias.';
    } else if (type === 'INFORME_DIAGNOSTICO') {
      docCode = 'IF-SGSST-COM-001';
      docTitle = `Informe de Gestión del Centro de Reportes Móviles SST y Eficacia de Comunicación`;
      docType = 'IF';
      docTypeName = 'Informe';
      description = 'Informe gerencial consolidado de reportes QR recibidos, tiempos de atención, vinculación a ACPM y eficacia.';
    }

    const newDoc: ControlledDocument = {
      id: `doc-com-${type.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'COM',
      processId: 'COM',
      processName: 'Comunicación y Participación',
      typeCode: docType,
      documentTypeId: docType,
      typeName: docTypeName,
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Responsable SG-SST',
      responsible: 'Marcela Rincón Ortiz',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 y Art. 2.2.4.6.14',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    // Actualizar estándar 2.5.1
    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.5.1' || s.id === 'std-2.5.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-com-001', 'evi-matriz-comunicaciones-2026']))
        };
      }
      return s;
    }));

    showNotification(`Documento ${docCode} registrado exitosamente en el Repositorio Documental Central (2.2.1)`, 'success');
  };

  // ==============================================================
  // ADQUISICIONES, COMPRAS Y CONTRATISTAS EN SST (Estándares 2.6.1 y 2.7.1)
  // ==============================================================
  const addProcurementRequisition = (req: Omit<ProcurementRequisition, 'id' | 'consecutive'>) => {
    const nextNum = procurementState.requisitions.length + 1;
    const consecutive = `REQ-SST-2026-${String(nextNum).padStart(3, '0')}`;
    const newReq: ProcurementRequisition = {
      ...req,
      id: `req-${Date.now()}`,
      consecutive
    };
    setProcurementState(prev => {
      const updatedReqs = [newReq, ...prev.requisitions];
      return {
        ...prev,
        requisitions: updatedReqs,
        metrics: calculateProcurementMetrics({
          requisitions: updatedReqs,
          contractors: prev.contractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification(`Requisición ${consecutive} registrada exitosamente para concepto de SST`, 'success');
  };

  const updateProcurementRequisition = (reqId: string, updates: Partial<ProcurementRequisition>) => {
    setProcurementState(prev => {
      const updatedReqs = prev.requisitions.map(r => r.id === reqId ? { ...r, ...updates } : r);
      return {
        ...prev,
        requisitions: updatedReqs,
        metrics: calculateProcurementMetrics({
          requisitions: updatedReqs,
          contractors: prev.contractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification('Requisición de compra actualizada', 'info');
  };

  const evaluateProcurementConcept = (reqId: string, concept: SstConceptStatus, observations: string, evaluatorName: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setProcurementState(prev => {
      const updatedReqs = prev.requisitions.map(r => {
        if (r.id !== reqId) return r;
        return {
          ...r,
          sstConcept: concept,
          sstConceptObservations: observations,
          sstEvaluatorName: evaluatorName,
          sstEvaluationDate: nowIso
        };
      });
      return {
        ...prev,
        requisitions: updatedReqs,
        metrics: calculateProcurementMetrics({
          requisitions: updatedReqs,
          contractors: prev.contractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.6.1' || s.id === 'std-2.6.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-adq-001', 'evi-matriz-compras-sst']))
        };
      }
      return s;
    }));

    showNotification(`Concepto técnico de SST emitido: ${concept}`, 'success');
  };

  const verifyPhysicalReception = (reqId: string, status: 'CONFORME' | 'NO_CONFORME', notes: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setProcurementState(prev => ({
      ...prev,
      requisitions: prev.requisitions.map(r => {
        if (r.id !== reqId) return r;
        return {
          ...r,
          physicalVerificationStatus: status,
          physicalVerificationNotes: notes,
          physicalVerificationDate: nowIso
        };
      }),
      lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
    }));
    showNotification(`Inspección física en recepción registrada como ${status}`, status === 'CONFORME' ? 'success' : 'warning');
  };

  const addEppHomologation = (item: Omit<EppHomologationItem, 'id'>) => {
    const newItem: EppHomologationItem = {
      ...item,
      id: `hom-${Date.now()}`
    };
    setProcurementState(prev => ({
      ...prev,
      eppHomologations: [newItem, ...prev.eppHomologations],
      lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
    }));
    showNotification(`Elemento EPP ${item.code} agregado a la Matriz de Homologación`, 'success');
  };

  const updateEppHomologation = (id: string, updates: Partial<EppHomologationItem>) => {
    setProcurementState(prev => ({
      ...prev,
      eppHomologations: prev.eppHomologations.map(h => h.id === id ? { ...h, ...updates } : h),
      lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
    }));
    showNotification('Ficha de homologación de EPP actualizada', 'info');
  };

  const addChemicalEvaluation = (item: Omit<ChemicalProductEvaluation, 'id'>) => {
    const newItem: ChemicalProductEvaluation = {
      ...item,
      id: `chem-${Date.now()}`
    };
    setProcurementState(prev => ({
      ...prev,
      chemicals: [newItem, ...prev.chemicals],
      lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
    }));
    showNotification(`Producto químico ${item.commercialName} evaluado en matriz SGA`, 'success');
  };

  const updateChemicalEvaluation = (id: string, updates: Partial<ChemicalProductEvaluation>) => {
    setProcurementState(prev => ({
      ...prev,
      chemicals: prev.chemicals.map(c => c.id === id ? { ...c, ...updates } : c),
      lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
    }));
    showNotification('Evaluación de producto químico actualizada', 'info');
  };

  const addContractorCompany = (contractor: Omit<ContractorCompany, 'id'>) => {
    const newContractor: ContractorCompany = {
      ...contractor,
      id: `ctr-${Date.now()}`
    };
    setProcurementState(prev => {
      const updatedContractors = [newContractor, ...prev.contractors];
      return {
        ...prev,
        contractors: updatedContractors,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: updatedContractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification(`Empresa contratista ${contractor.companyName} registrada`, 'success');
  };

  const updateContractorCompany = (id: string, updates: Partial<ContractorCompany>) => {
    setProcurementState(prev => {
      const updatedContractors = prev.contractors.map(c => c.id === id ? { ...c, ...updates } : c);
      return {
        ...prev,
        contractors: updatedContractors,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: updatedContractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification('Datos de contratista actualizados', 'info');
  };

  const addContractorWorker = (contractorId: string, worker: Omit<ContractorWorker, 'id'>) => {
    const newWorker: ContractorWorker = {
      ...worker,
      id: `c-wrk-${Date.now()}`
    };
    setProcurementState(prev => {
      const updatedContractors = prev.contractors.map(c => {
        if (c.id !== contractorId) return c;
        return {
          ...c,
          workers: [newWorker, ...c.workers]
        };
      });
      return {
        ...prev,
        contractors: updatedContractors,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: updatedContractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification(`Trabajador ${worker.fullName} registrado en contratista`, 'success');
  };

  const updateContractorWorker = (contractorId: string, workerId: string, updates: Partial<ContractorWorker>) => {
    setProcurementState(prev => {
      const updatedContractors = prev.contractors.map(c => {
        if (c.id !== contractorId) return c;
        return {
          ...c,
          workers: c.workers.map(w => w.id === workerId ? { ...w, ...updates } : w)
        };
      });
      return {
        ...prev,
        contractors: updatedContractors,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: updatedContractors,
          workPermits: prev.workPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification('Estado y documentación de trabajador actualizados', 'info');
  };

  const createWorkPermit = (permit: Omit<HighRiskWorkPermit, 'id' | 'consecutive'>) => {
    const nextNum = procurementState.workPermits.length + 1;
    const consecutive = `PTS-${permit.workType.substring(0, 3)}-2026-${String(nextNum).padStart(3, '0')}`;
    const newPermit: HighRiskWorkPermit = {
      ...permit,
      id: `pts-${Date.now()}`,
      consecutive
    };
    setProcurementState(prev => {
      const updatedPermits = [newPermit, ...prev.workPermits];
      return {
        ...prev,
        workPermits: updatedPermits,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: prev.contractors,
          workPermits: updatedPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });
    showNotification(`Permiso de trabajo seguro ${consecutive} emitido y autorizado`, 'success');
  };

  const closeWorkPermit = (permitId: string, remarks: string) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setProcurementState(prev => {
      const updatedPermits = prev.workPermits.map(p => {
        if (p.id !== permitId) return p;
        return {
          ...p,
          status: 'CERRADO' as const,
          closedAt: nowStr,
          closingRemarks: remarks
        };
      });
      return {
        ...prev,
        workPermits: updatedPermits,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: prev.contractors,
          workPermits: updatedPermits,
          evaluations: prev.evaluations
        }),
        lastUpdated: nowStr
      };
    });
    showNotification('Permiso de trabajo cerrado satisfactoriamente', 'success');
  };

  const addContractorEvaluation = (evalData: Omit<ContractorPerformanceEvaluation, 'id' | 'consecutive'>) => {
    const nextNum = procurementState.evaluations.length + 1;
    const consecutive = `EVAL-CTR-2026-${String(nextNum).padStart(3, '0')}`;
    const newEvaluation: ContractorPerformanceEvaluation = {
      ...evalData,
      id: `eval-ctr-${Date.now()}`,
      consecutive
    };

    setProcurementState(prev => {
      const updatedEvals = [newEvaluation, ...prev.evaluations];
      const updatedContractors = prev.contractors.map(c => {
        if (c.id !== evalData.contractorId) return c;
        return {
          ...c,
          lastSstAuditScore: Math.round(evalData.totalScore),
          lastAuditDate: evalData.evaluationDate
        };
      });
      return {
        ...prev,
        evaluations: updatedEvals,
        contractors: updatedContractors,
        metrics: calculateProcurementMetrics({
          requisitions: prev.requisitions,
          contractors: updatedContractors,
          workPermits: prev.workPermits,
          evaluations: updatedEvals
        }),
        lastUpdated: new Date().toISOString().substring(0, 16).replace('T', ' ')
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.7.1' || s.id === 'std-2.7.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-ctr-001', 'evi-evaluacion-contratistas-2026']))
        };
      }
      return s;
    }));

    showNotification(`Evaluación ${consecutive} registrada con calificación ${evalData.totalScore.toFixed(1)}/100`, 'success');
  };

  const generateAcpmFromContractorEvaluation = (evalId: string, correctiveAction: string, responsibleName: string, dueDate: string): string => {
    const targetEval = procurementState.evaluations.find(e => e.id === evalId);
    if (!targetEval) return '';

    const nowStr = new Date().toISOString().substring(0, 10);
    const newAcpmCode = `ACPM-CTR-2026-${String(acpmActions.length + 1).padStart(3, '0')}`;

    const newAcpmAction: AcpmAction = {
      id: `acpm-ctr-${Date.now()}`,
      code: newAcpmCode,
      findingId: targetEval.id,
      findingCode: targetEval.consecutive,
      title: `Plan de Acción Correctiva derivado de Evaluación de Contratista ${targetEval.contractorName} (${targetEval.rating})`,
      originModule: 'SST',
      associatedRequirement: 'Estándar 2.7.1 / Dec. 1072 Art. 2.2.4.6.28 - Contratación y Proveedores en SST',
      causeAnalysisMethod: '5_WHY',
      rootCauses: [
        `Calificación insuficiente (${targetEval.totalScore.toFixed(1)}/100) en auditoría de SST del contratista.`,
        'Desviaciones en certificaciones de seguridad, elementos de protección o entrega documental.'
      ],
      immediateAction: 'Reunión de coordinación con representante legal del contratista y suspensión temporal de labores críticas.',
      correctiveAction,
      responsibleName: responsibleName || 'Ing. Marcela Rincón Ortiz (Líder HSEQ)',
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate,
      priority: 'ALTA',
      status: 'ABIERTA',
      evidences: [],
      history: [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowStr,
          userName: 'Ing. Marcela Rincón (SST)',
          action: 'APERTURA',
          newState: 'ABIERTA',
          comment: `ACPM generada automáticamente desde la Evaluación de Desempeño ${targetEval.consecutive}.`
        }
      ]
    };

    setAcpmActions(prev => [newAcpmAction, ...prev]);

    setProcurementState(prev => ({
      ...prev,
      evaluations: prev.evaluations.map(e => {
        if (e.id !== evalId) return e;
        return {
          ...e,
          requiresAcpm: true,
          associatedAcpmId: newAcpmAction.id
        };
      }),
      lastUpdated: nowStr
    }));

    showNotification(`Acción Correctiva ${newAcpmCode} vinculada a la Evaluación de Contratista`, 'success');
    return newAcpmAction.id;
  };

  const updateProcurementProcedureSection = (sectionId: string, content: string) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setProcurementState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            content,
            isEdited: content.trim() !== sec.defaultContent.trim(),
            updatedAt: nowStr
          };
        })
      },
      lastUpdated: nowStr
    }));
    showNotification('Sección del procedimiento de adquisiciones y contratistas actualizada', 'success');
  };

  const resetProcurementProcedureSectionToDefault = (sectionId: string) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setProcurementState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(sec => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            content: sec.defaultContent,
            isEdited: false,
            updatedAt: nowStr
          };
        })
      },
      lastUpdated: nowStr
    }));
    showNotification('Sección restablecida a su texto normativo original', 'info');
  };

  const approveProcurementProcedure = (approverName: string) => {
    const nowStr = new Date().toISOString().substring(0, 10);
    setProcurementState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        status: 'APROBADO',
        approvedBy: approverName,
        approvalDate: nowStr
      },
      lastUpdated: nowStr
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.6.1' || s.id === 'std-2.6.1' || s.code === '2.7.1' || s.id === 'std-2.7.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-adq-001']))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento PR-SGSST-ADQ-001 formalmente aprobado por ${approverName}`, 'success');
  };

  const registerProcurementInRepository = (type: 'PROCEDIMIENTO' | 'MANUAL_CONTRATISTAS' | 'EVALUACION_PERIODO') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    let docCode = 'PR-SGSST-ADQ-001';
    let docTitle = 'Procedimiento de Adquisiciones, Compras y Gestión de Contratistas en SST';
    let docType: 'PR' | 'MN' | 'IF' = 'PR';
    let docTypeName = 'Procedimiento';
    let description = 'Procedimiento oficial conforme al Decreto 1072/15 Arts. 2.2.4.6.27 y 2.2.4.6.28, Estándares 2.6.1 y 2.7.1.';

    if (type === 'MANUAL_CONTRATISTAS') {
      docCode = 'MN-SGSST-CTR-001';
      docTitle = `Manual de Seguridad y Salud en el Trabajo para Contratistas, Proveedores y Trabajadores en Misión (${nowIso.substring(0, 4)})`;
      docType = 'MN';
      docTypeName = 'Manual';
      description = 'Manual vinculante de estándares obligatorios de SST para empresas contratistas, control de acceso y trabajo de alto riesgo.';
    } else if (type === 'EVALUACION_PERIODO') {
      docCode = 'IF-SGSST-CTR-001';
      docTitle = `Informe Consolidado de Auditoría y Evaluación de Desempeño de Contratistas en SST`;
      docType = 'IF';
      docTypeName = 'Informe';
      description = 'Informe gerencial consolidado con calificaciones de contratistas, verificación PILA y planes de acción ACPM derivados.';
    }

    const newDoc: ControlledDocument = {
      id: `doc-adq-${type.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'ADQ',
      processId: 'ADQ',
      processName: 'Adquisiciones y Contratación',
      typeCode: docType,
      documentTypeId: docType,
      typeName: docTypeName,
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Responsable SG-SST',
      responsible: 'Marcela Rincón Ortiz',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13, Art. 2.2.4.6.27 y Art. 2.2.4.6.28',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.6.1' || s.id === 'std-2.6.1' || s.code === '2.7.1' || s.id === 'std-2.7.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-adq-001', 'evi-manual-contratistas-2026']))
        };
      }
      return s;
    }));

    showNotification(`Documento ${docCode} registrado exitosamente en el Repositorio Documental Central (2.2.1)`, 'success');
  };

  // Gestión del Cambio (Estándar 2.8.1, Dec. 1072 Art. 2.2.4.6.26)
  const addChangeRequest = (request: Omit<ChangeManagementRecord, 'id' | 'code' | 'status' | 'hazardAssessments' | 'transitionPlan' | 'signatures' | 'retentionYears'>) => {
    const nextNum = changeManagementRecords.length + 1;
    const code = `MOC-2026-${String(nextNum).padStart(3, '0')}`;
    const newRecord: ChangeManagementRecord = {
      ...request,
      id: `moc-${Date.now()}`,
      code,
      status: 'SOLICITADO',
      hazardAssessments: [],
      transitionPlan: [],
      retentionYears: 20,
      signatures: {
        managerSigned: false,
        managerName: 'Lic. Fernando Ortiz Salazar',
        sstLeaderSigned: false,
        sstLeaderName: 'Ing. Marcela Rincón Ortiz',
        sstLicense: 'LIC-SST-2023-08941'
      }
    };

    setChangeManagementRecords(prev => [newRecord, ...prev]);
    showNotification(`Solicitud de Cambio ${code} radicada exitosamente`, 'success');
  };

  const updateChangeStatus = (id: string, newStatus: ChangeStatus) => {
    setChangeManagementRecords(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
    showNotification(`Estado de cambio actualizado a: ${newStatus}`, 'info');
  };

  const addHazardAssessmentToChange = (changeId: string, assessment: Omit<PreChangeHazardAssessment, 'id'>) => {
    const newHazard: PreChangeHazardAssessment = {
      ...assessment,
      id: `hz-${Date.now()}`
    };

    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      const updatedHazards = [...c.hazardAssessments, newHazard];
      return {
        ...c,
        hazardAssessments: updatedHazards,
        status: c.status === 'SOLICITADO' ? 'EVALUACION_SST' : c.status
      };
    }));
    showNotification('Evaluación de peligros pre-cambio agregada (GTC-45)', 'success');
  };

  const registerCopasstConceptToChange = (changeId: string, concept: CopasstConcept) => {
    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      return {
        ...c,
        copasstConcept: concept,
        status: concept.verdict === 'DESFAVORABLE' ? 'RECHAZADO' : 'APROBADO_CON_PLAN'
      };
    }));
    showNotification(`Concepto del COPASST registrado (${concept.verdict})`, 'success');
  };

  const addTransitionActionItem = (changeId: string, item: Omit<TransitionActionItem, 'id' | 'status'>) => {
    const newItem: TransitionActionItem = {
      ...item,
      id: `tra-${Date.now()}`,
      status: 'PENDIENTE'
    };

    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      return {
        ...c,
        transitionPlan: [...c.transitionPlan, newItem]
      };
    }));
    showNotification('Actividad de transición agregada al plan del cambio', 'success');
  };

  const toggleTransitionActionItem = (changeId: string, itemId: string, newStatus: TransitionActionItem['status']) => {
    const nowStr = new Date().toISOString().substring(0, 10);
    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      const updatedPlan = c.transitionPlan.map(item => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          status: newStatus,
          completionDate: newStatus === 'COMPLETADA' ? nowStr : undefined
        };
      });
      const allCompleted = updatedPlan.every(i => i.status === 'COMPLETADA');
      return {
        ...c,
        transitionPlan: updatedPlan,
        status: allCompleted && c.status === 'APROBADO_CON_PLAN' ? 'EN_IMPLEMENTACION' : c.status
      };
    }));
    showNotification(`Actividad de transición actualizada a: ${newStatus}`, 'info');
  };

  const completePostVerification = (changeId: string, verification: PostImplementationVerification) => {
    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      return {
        ...c,
        postVerification: verification,
        status: verification.isSuccessful ? 'CERRADO_EFECTIVO' : 'VERIFICACION_POST'
      };
    }));

    if (verification.isSuccessful) {
      setSstStandards(prev => prev.map(s => {
        if (s.code === '2.8.1' || s.id === 'std-2.8.1') {
          return {
            ...s,
            status: 'CUMPLE',
            evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-cambio-001', 'evi-moc-records-2026']))
          };
        }
        return s;
      }));
    }

    showNotification('Verificación post-implementación guardada satisfactoriamente', 'success');
  };

  const signChangeRequest = (changeId: string, role: 'MANAGER' | 'SST_LEADER') => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      return {
        ...c,
        signatures: {
          ...c.signatures,
          ...(role === 'MANAGER' ? { managerSigned: true, managerDate: nowStr } : { sstLeaderSigned: true, sstLeaderDate: nowStr })
        }
      };
    }));
    showNotification(`Firma digital de ${role === 'MANAGER' ? 'Gerencia General' : 'Líder SST'} registrada`, 'success');
  };

  const generateAcpmFromChange = (changeId: string, description: string, priority: 'ALTA' | 'CRITICA' | 'MEDIA', responsibleName: string, dueDate: string): string => {
    const targetMoc = changeManagementRecords.find(c => c.id === changeId);
    if (!targetMoc) return '';

    const nowStr = new Date().toISOString().substring(0, 10);
    const newAcpmCode = `ACPM-MOC-2026-${String(acpmActions.length + 1).padStart(3, '0')}`;

    const newAcpmAction: AcpmAction = {
      id: `acpm-moc-${Date.now()}`,
      code: newAcpmCode,
      findingId: targetMoc.id,
      findingCode: targetMoc.code,
      title: `Plan de Acción Correctiva / Preventiva por Desviación en Gestión del Cambio (${targetMoc.code})`,
      originModule: 'SST',
      associatedRequirement: 'Estándar 2.8.1 / Dec. 1072 Art. 2.2.4.6.26 - Gestión del Cambio',
      causeAnalysisMethod: '5_WHY',
      rootCauses: [
        `Desviación operativa o incidente presentado durante la ejecución del cambio ${targetMoc.code}: ${targetMoc.title}`,
        'Falla o retraso en la implementación de barreras de ingeniería o administrativas previas al go-live.'
      ],
      immediateAction: 'Detención preventiva de operaciones del proceso modificado hasta validar re-adecuación de controles.',
      correctiveAction: description,
      responsibleName: responsibleName || 'Ing. Marcela Rincón Ortiz (Líder HSEQ)',
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate,
      priority: priority === 'CRITICA' ? 'ALTA' : priority,
      status: 'ABIERTA',
      evidences: [],
      history: [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowStr,
          userName: 'Ing. Marcela Rincón (SST)',
          action: 'APERTURA',
          newState: 'ABIERTA',
          comment: `ACPM generada automáticamente desde la solicitud de cambio ${targetMoc.code}.`
        }
      ]
    };

    setAcpmActions(prev => [newAcpmAction, ...prev]);

    setChangeManagementRecords(prev => prev.map(c => {
      if (c.id !== changeId) return c;
      return {
        ...c,
        linkedAcpmId: newAcpmAction.id
      };
    }));

    showNotification(`Acción Correctiva ${newAcpmCode} vinculada al cambio ${targetMoc.code}`, 'success');
    return newAcpmAction.id;
  };

  const updateChangeProcedureSection = (sectionNumber: number, content: string) => {
    setChangeProcedure(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.number === sectionNumber ? { ...s, content } : s)
    }));
    showNotification(`Sección ${sectionNumber} del procedimiento de Gestión del Cambio actualizada`, 'success');
  };

  const resetChangeProcedureSectionToDefault = (sectionNumber: number) => {
    const defaultSec = initialChangeProcedure18Sections.sections.find(s => s.number === sectionNumber);
    if (!defaultSec) return;
    setChangeProcedure(prev => ({
      ...prev,
      sections: prev.sections.map(s => s.number === sectionNumber ? { ...s, content: defaultSec.content } : s)
    }));
    showNotification(`Sección ${sectionNumber} restablecida al texto normativo original`, 'info');
  };

  const approveChangeProcedure = (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setChangeProcedure(prev => {
      const nextApprovals = { ...prev.approvals };
      if (role === 'MANAGER') {
        nextApprovals.manager = { ...nextApprovals.manager, signed: true, signedAt: nowStr, token: `SIG-MGR-CAM-${Date.now()}` };
      } else if (role === 'SST_LEADER') {
        nextApprovals.sstLeader = { ...nextApprovals.sstLeader, signed: true, signedAt: nowStr, token: `SIG-SST-CAM-${Date.now()}` };
      } else if (role === 'COPASST') {
        nextApprovals.copasst = { ...nextApprovals.copasst, signed: true, signedAt: nowStr, token: `SIG-COP-CAM-${Date.now()}` };
      }
      return {
        ...prev,
        approvals: nextApprovals
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.8.1' || s.id === 'std-2.8.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-cambio-001']))
        };
      }
      return s;
    }));

    showNotification(`Firma de aprobación de ${role} registrada en el Procedimiento PR-SGSST-CAM-001`, 'success');
  };

  const registerChangeInRepository = (changeId?: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const targetMoc = changeId ? changeManagementRecords.find(c => c.id === changeId) : null;
    const docCode = targetMoc ? `MOC-${targetMoc.code}` : 'PR-SGSST-CAM-001';
    const docTitle = targetMoc
      ? `Expediente Oficial de Gestión del Cambio: ${targetMoc.title} (${targetMoc.code})`
      : 'Procedimiento Oficial para la Gestión del Cambio en SST (PR-SGSST-CAM-001)';
    const description = targetMoc
      ? `Expediente regulatorio completo de cambio ${targetMoc.category} con evaluación de peligros GTC-45, acta COPASST, plan de transición y verificación post-implementación.`
      : 'Procedimiento de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.26 y Resolución 0312/19 Estándar 2.8.1.';

    const newDoc: ControlledDocument = {
      id: `doc-cambio-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'CAM',
      processId: 'CAM',
      processName: 'Gestión del Cambio',
      typeCode: targetMoc ? 'RG' : 'PR',
      documentTypeId: targetMoc ? 'RG' : 'PR',
      typeName: targetMoc ? 'Registro MOC' : 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Responsable SG-SST',
      responsible: 'Marcela Rincón Ortiz',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: targetMoc ? '001' : '003',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 y Art. 2.2.4.6.26',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Repositorio Documental Central AGAE SOLUTIONS',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    if (changeId) {
      setChangeManagementRecords(prev => prev.map(c => c.id === changeId ? { ...c, repositoryDocId: newDoc.id } : c));
    }

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.8.1' || s.id === 'std-2.8.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-cambio-001', 'evi-repositorio-cambio-20y']))
        };
      }
      return s;
    }));

    showNotification(`Expediente ${docCode} archivado con éxito en el Repositorio Documental a 20 Años`, 'success');
  };

  // Gestión de la Salud y Medicina Laboral (Estándares 3.1.1 al 3.1.9, Dec. 1072 Art. 2.2.4.6.24)
  const addOccupationalExam = (examData: Omit<OccupationalMedicalExamRecord, 'id' | 'status'>) => {
    const today = new Date().toISOString().substring(0, 10);
    const dueDate = examData.nextDueDate;
    let status: 'VIGENTE' | 'POR_VENCER' | 'VENCIDO' = 'VIGENTE';
    if (dueDate < today) {
      status = 'VENCIDO';
    } else {
      const diffDays = Math.ceil((new Date(dueDate).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 30) status = 'POR_VENCER';
    }
    const newExam: OccupationalMedicalExamRecord = {
      ...examData,
      id: `exam-${Date.now()}`,
      status
    };
    setOccupationalHealthState(prev => ({
      ...prev,
      exams: [newExam, ...prev.exams]
    }));
    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.1.2' || s.id === 'std-3.1.2' || s.code === '3.1.4' || s.id === 'std-3.1.4') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-eval-medica-reg']))
        };
      }
      return s;
    }));
    showNotification(`Evaluación médica ocupacional para ${examData.workerName} registrada exitosamente`, 'success');
  };

  const updateOccupationalExam = (id: string, updates: Partial<OccupationalMedicalExamRecord>) => {
    setOccupationalHealthState(prev => ({
      ...prev,
      exams: prev.exams.map(e => e.id === id ? { ...e, ...updates } : e)
    }));
    showNotification('Evaluación médica actualizada exitosamente', 'info');
  };

  const addProfesiogramItem = (itemData: Omit<ProfesiogramItem, 'id'>) => {
    const newItem: ProfesiogramItem = {
      ...itemData,
      id: `prof-${Date.now()}`
    };
    setOccupationalHealthState(prev => ({
      ...prev,
      profesiograms: [...prev.profesiograms, newItem]
    }));
    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.1.3' || s.id === 'std-3.1.3') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-profesiograma-reg']))
        };
      }
      return s;
    }));
    showNotification(`Perfil profesiográfico para ${itemData.positionTitle} añadido`, 'success');
  };

  const updateProfesiogramItem = (id: string, updates: Partial<ProfesiogramItem>) => {
    setOccupationalHealthState(prev => ({
      ...prev,
      profesiograms: prev.profesiograms.map(p => p.id === id ? { ...p, ...updates } : p)
    }));
    showNotification('Profesiograma actualizado', 'info');
  };

  const transmitProfesiogramToIps = (id: string) => {
    const today = new Date().toISOString().substring(0, 10);
    setOccupationalHealthState(prev => ({
      ...prev,
      profesiograms: prev.profesiograms.map(p => p.id === id ? {
        ...p,
        formalTransmissionDate: today,
        ipsAcknowledgementReceived: true
      } : p)
    }));
    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.1.3' || s.id === 'std-3.1.3') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-radicacion-ips-profesiograma']))
        };
      }
      return s;
    }));
    showNotification('Profesiograma formalmente transmitido y radicado ante la IPS con constancia legal', 'success');
  };

  const addMedicalRestriction = (resData: Omit<MedicalRestrictionCase, 'id'>) => {
    const newRes: MedicalRestrictionCase = {
      ...resData,
      id: `rest-${Date.now()}`
    };
    setOccupationalHealthState(prev => ({
      ...prev,
      restrictions: [newRes, ...prev.restrictions]
    }));
    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.1.5' || s.id === 'std-3.1.5') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-restriccion-medica-seguimiento']))
        };
      }
      return s;
    }));
    showNotification(`Caso de restricción/recomendación médica para ${resData.workerName} registrado`, 'success');
  };

  const updateMedicalRestriction = (id: string, updates: Partial<MedicalRestrictionCase>) => {
    setOccupationalHealthState(prev => ({
      ...prev,
      restrictions: prev.restrictions.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
    showNotification('Seguimiento de restricción actualizado', 'info');
  };

  const generateAcpmFromRestriction = (
    restrictionId: string,
    description: string,
    responsibleName: string,
    dueDate: string
  ): string => {
    const targetRest = occupationalHealthState.restrictions.find(r => r.id === restrictionId);
    if (!targetRest) {
      showNotification('Restricción médica no encontrada', 'warning');
      return '';
    }
    const count = acpmActions.length + 1;
    const newAcpmCode = `ACPM-MED-2026-${String(count).padStart(3, '0')}`;
    const nowStr = new Date().toISOString().substring(0, 10);

    const newAcpmAction: AcpmAction = {
      id: `acpm-med-${Date.now()}`,
      code: newAcpmCode,
      findingId: targetRest.id,
      findingCode: `MED-REST-${targetRest.workerId}`,
      title: `Plan de Adaptación de Puesto / Subsanación de Restricciones: ${targetRest.workerName}`,
      originModule: 'SST',
      associatedRequirement: 'Estándar 3.1.5 / Dec. 1072 Art. 2.2.4.6.24 - Custodia y Restricciones Médicas',
      causeAnalysisMethod: '5_WHY',
      rootCauses: [
        `Restricciones médicas emitidas por ${targetRest.issuingEntity} (${targetRest.entityName}) para el colaborador ${targetRest.workerName}: ${targetRest.detailedRestrictions}`,
        'Necesidad de adecuación ergonómica y ajustes al puesto de trabajo para evitar progresión de patología o pérdida de capacidad laboral.'
      ],
      immediateAction: 'Notificación al jefe inmediato e implementación preventiva de pausas dirigidas y limitación de cargas.',
      correctiveAction: description || `Ejecución de adaptación ergonómica: ${targetRest.adaptationsImplemented}`,
      responsibleName: responsibleName || 'Ing. Marcela Rincón (Líder SST)',
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate,
      priority: 'ALTA',
      status: 'ABIERTA',
      evidences: [],
      history: [
        {
          id: `hist-${Date.now()}`,
          timestamp: nowStr,
          userName: 'Ing. Marcela Rincón (SST)',
          action: 'APERTURA',
          newState: 'ABIERTA',
          comment: `ACPM generada automáticamente desde el caso de restricción médica de ${targetRest.workerName}.`
        }
      ]
    };

    setAcpmActions(prev => [newAcpmAction, ...prev]);

    setOccupationalHealthState(prev => ({
      ...prev,
      restrictions: prev.restrictions.map(r => r.id === restrictionId ? {
        ...r,
        linkedAcpmId: newAcpmAction.id,
        followUpStatus: 'ACPM_ABIERTA'
      } : r)
    }));

    showNotification(`Acción Correctiva ${newAcpmCode} vinculada al caso médico de ${targetRest.workerName}`, 'success');
    return newAcpmAction.id;
  };

  const addHealthPromotionSession = (programId: string, participants: number) => {
    setOccupationalHealthState(prev => ({
      ...prev,
      promotions: prev.promotions.map(p => {
        if (p.id !== programId) return p;
        const newExecuted = p.executedSessions + 1;
        const newParticipants = p.participantsCount + participants;
        const newCoverage = Math.min(100, Math.round((newParticipants / p.targetWorkers) * 100));
        return {
          ...p,
          executedSessions: newExecuted,
          participantsCount: newParticipants,
          coveragePercentage: newCoverage,
          status: newCoverage >= 90 ? 'COMPLETADO' : 'EN_EJECUCION'
        };
      })
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.1.7' || s.id === 'std-3.1.7') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-promocion-salud-sesion']))
        };
      }
      return s;
    }));

    showNotification(`Sesión de programa de promoción de la salud registrada (+${participants} trabajadores)`, 'success');
  };

  const addHygieneInspection = (inspData: Omit<HygieneSanitationInspection, 'id'>) => {
    const newInsp: HygieneSanitationInspection = {
      ...inspData,
      id: `hyg-${Date.now()}`
    };
    setOccupationalHealthState(prev => ({
      ...prev,
      hygiene: [newInsp, ...prev.hygiene]
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.1.8' || s.id === 'std-3.1.8' || s.code === '3.1.9' || s.id === 'std-3.1.9') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-inspeccion-saneamiento-agua']))
        };
      }
      return s;
    }));

    showNotification('Inspección de saneamiento básico, agua potable y residuos registrada exitosamente', 'success');
  };

  const updateHealthProcedureSection = (sectionNumber: number, content: string) => {
    setOccupationalHealthState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.number === sectionNumber ? { ...s, content } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} del procedimiento de Medicina Laboral actualizada`, 'success');
  };

  const resetHealthProcedureSectionToDefault = (sectionNumber: number) => {
    const defaultSec = initialOccupationalHealthState.procedure.sections.find(s => s.number === sectionNumber);
    if (!defaultSec) return;
    setOccupationalHealthState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.number === sectionNumber ? { ...s, content: defaultSec.content } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} restablecida al contenido normativo original`, 'info');
  };

  const approveHealthProcedure = (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setOccupationalHealthState(prev => {
      const nextApprovals = { ...prev.procedure.approvals };
      if (role === 'MANAGER') {
        nextApprovals.manager = { ...nextApprovals.manager, signed: true, signedAt: nowStr, token: `SIG-MGR-MED-${Date.now()}` };
      } else if (role === 'SST_LEADER') {
        nextApprovals.sstLeader = { ...nextApprovals.sstLeader, signed: true, signedAt: nowStr, token: `SIG-SST-MED-${Date.now()}` };
      } else if (role === 'COPASST') {
        nextApprovals.copasst = { ...nextApprovals.copasst, signed: true, signedAt: nowStr, token: `SIG-COP-MED-${Date.now()}` };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          approvals: nextApprovals
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6', '3.1.7', '3.1.8', '3.1.9'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-salud-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma de aprobación de ${role} registrada en el Procedimiento PR-SGSST-MED-001`, 'success');
  };

  const registerHealthInRepository = (type: 'DIAGNOSTICO' | 'PROFESIOGRAMA' | 'CONVENIO_CUSTODIA' | 'PROCEDIMIENTO') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    let docCode = '';
    let docTitle = '';
    let description = '';
    let stdCodes: string[] = [];

    switch (type) {
      case 'DIAGNOSTICO':
        docCode = 'INF-SGSST-MED-001';
        docTitle = 'Diagnóstico Integral de Condiciones de Salud y Perfil Sociodemográfico';
        description = 'Informe epidemiológico institucional consolidado por IPS médica con perfil sociodemográfico, morbilidad sentida y pirámide de aptitud.';
        stdCodes = ['3.1.1'];
        break;
      case 'PROFESIOGRAMA':
        docCode = 'MAT-SGSST-MED-002';
        docTitle = 'Matriz Institucional de Profesiogramas y Perfiles Médicos de Ingreso, Periódico y Egreso';
        description = 'Matriz técnica de requerimientos médicos y paraclínicos por perfil de cargo transmitida formalmente a la IPS prestadora de servicios de salud.';
        stdCodes = ['3.1.3', '3.1.4'];
        break;
      case 'CONVENIO_CUSTODIA':
        docCode = 'CON-SGSST-MED-003';
        docTitle = 'Convenio de Custodia y Reserva Legal de Historias Clínicas Ocupacionales';
        description = 'Certificación formal y acuerdo de custodia de historias clínicas con IPS licenciada en cumplimiento estricto de la Resolución 1918 de 2009.';
        stdCodes = ['3.1.6'];
        break;
      case 'PROCEDIMIENTO':
        docCode = 'PR-SGSST-MED-001';
        docTitle = 'Procedimiento Oficial para la Gestión de la Salud y Medicina Laboral (18 Secciones)';
        description = 'Procedimiento normativo integral bajo Decreto 1072/15 Art. 2.2.4.6.24 y Resoluciones 2346/07, 1918/09, 2400/79 y 2184/19 con archivo a 20 años.';
        stdCodes = ['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6', '3.1.7', '3.1.8', '3.1.9'];
        break;
    }

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'MED',
      processId: 'MED',
      processName: 'Medicina Laboral y Gestión de la Salud',
      typeCode: docCode.startsWith('PR') ? 'PR' : (docCode.startsWith('MAT') ? 'MAT' : 'INF'),
      documentTypeId: docCode.startsWith('PR') ? 'PR' : (docCode.startsWith('MAT') ? 'MAT' : 'INF'),
      typeName: docCode.startsWith('PR') ? 'Procedimiento' : (docCode.startsWith('MAT') ? 'Matriz' : 'Informe Epidemiológico'),
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Médico Laboral / Líder SG-SST',
      responsible: 'Dra. Carolina Villa Restrepo / Marcela Rincón',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '001',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 y Res. 2346 de 2007 Art. 13',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'CONFIDENCIAL_MEDICO',
      physicalLocation: 'IPS Prestadora de Servicios de Salud Ocupacional (Historias Clínicas) / Repositorio Digital AGAE',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar (Gerente General)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (stdCodes.includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Expediente ${docCode} archivado con éxito en el Repositorio Documental a 20 Años`, 'success');
  };

  // Registro, Reporte e Investigación de ATEL (Estándares 3.2.1 al 3.2.3, Res. 1401 de 2007)
  const addAtelRecord = (recordData: Omit<AtelRecord, 'id' | 'code' | 'reportStatus' | 'investigationStatus'>) => {
    const count = atelGlobalState.records.length + 1;
    const code = `ATEL-2026-${String(count).padStart(3, '0')}`;
    const reportStatus = recordData.furatDetails.isReportWithin2BusinessDays ? 'RADICADO_A_TIEMPO' : 'RADICADO_EXTEMPORANEO';
    const newRecord: AtelRecord = {
      ...recordData,
      id: `atel-${Date.now()}`,
      code,
      reportStatus,
      investigationStatus: 'PENDIENTE'
    };

    setAtelGlobalState(prev => {
      const updatedRecords = [newRecord, ...prev.records];
      const currentMonth = newRecord.eventDate.substring(0, 7);
      const updatedStats = prev.monthlyStats.map(stat => {
        if (stat.month !== currentMonth) return stat;
        const newAccidents = newRecord.eventType === 'ACCIDENTE_TRABAJO' ? stat.accidentsCount + 1 : stat.accidentsCount;
        const newIncidents = newRecord.eventType === 'INCIDENTE_CASI_ACCIDENTE' ? stat.incidentsCount + 1 : stat.incidentsCount;
        const newDiseases = newRecord.eventType === 'ENFERMEDAD_LABORAL' ? stat.occupationalDiseasesCount + 1 : stat.occupationalDiseasesCount;
        const newDays = stat.disabilityDaysLost + newRecord.daysOfDisability;
        const ifVal = Number(((newAccidents / stat.workedHoursMan) * 240000).toFixed(2));
        const isVal = Number(((newDays / stat.workedHoursMan) * 240000).toFixed(2));
        const iliVal = Number(((ifVal * isVal) / 1000).toFixed(2));
        return {
          ...stat,
          accidentsCount: newAccidents,
          incidentsCount: newIncidents,
          occupationalDiseasesCount: newDiseases,
          disabilityDaysLost: newDays,
          frequencyIndexIf: ifVal,
          severityIndexIs: isVal,
          iliIndex: iliVal
        };
      });
      return {
        ...prev,
        records: updatedRecords,
        monthlyStats: updatedStats
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.2.1' || s.id === 'std-3.2.1') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-furat-radicado-arl']))
        };
      }
      return s;
    }));

    showNotification(`Evento ${code} radicado exitosamente ante ARL y EPS en formato oficial`, 'success');
  };

  const updateAtelRecord = (id: string, updates: Partial<AtelRecord>) => {
    setAtelGlobalState(prev => ({
      ...prev,
      records: prev.records.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
    showNotification('Registro de ATEL actualizado exitosamente', 'info');
  };

  const addInvestigationToAtel = (atelId: string, investigation: InvestigationRes1401Details) => {
    setAtelGlobalState(prev => ({
      ...prev,
      records: prev.records.map(r => r.id === atelId ? {
        ...r,
        investigation,
        investigationStatus: 'INVESTIGADO_CERRADO'
      } : r)
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.2.2' || s.id === 'std-3.2.2' || s.code === '3.2.3' || s.id === 'std-3.2.3') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-investigacion-res1401']))
        };
      }
      return s;
    }));

    showNotification('Investigación del evento bajo Resolución 1401/2007 registrada con firmas tripartitas', 'success');
  };

  const transmitInvestigationToArl = (atelId: string, arlFilingRef: string) => {
    const today = new Date().toISOString().substring(0, 10);
    setAtelGlobalState(prev => ({
      ...prev,
      records: prev.records.map(r => {
        if (r.id !== atelId || !r.investigation) return r;
        return {
          ...r,
          investigation: {
            ...r.investigation,
            transmittedToArl: true,
            arlTransmissionDate: today,
            arlFilingReference: arlFilingRef
          }
        };
      })
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.2.2' || s.id === 'std-3.2.2') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-radicado-arl-investigacion']))
        };
      }
      return s;
    }));

    showNotification(`Investigación radicada formalmente ante ARL Positiva bajo radicado ${arlFilingRef}`, 'success');
  };

  const generateAcpmFromAtel = (
    atelId: string,
    description: string,
    responsibleName: string,
    dueDate: string
  ): string => {
    const targetAtel = atelGlobalState.records.find(r => r.id === atelId);
    if (!targetAtel) {
      showNotification('Registro ATEL no encontrado', 'warning');
      return '';
    }
    const count = acpmActions.length + 1;
    const newAcpmCode = `ACPM-INV-2026-${String(count).padStart(3, '0')}`;
    const nowStr = new Date().toISOString().substring(0, 10);

    const newAcpmAction: AcpmAction = {
      id: `acpm-inv-${Date.now()}`,
      code: newAcpmCode,
      findingId: targetAtel.id,
      findingCode: targetAtel.code,
      title: `Plan de Acción Correctivo por Investigación de Accidente / Incidente (${targetAtel.code}): ${targetAtel.workerName}`,
      originModule: 'SST',
      associatedRequirement: 'Estándar 3.2.2 / Res. 1401 de 2007 - Investigación Oficial de Incidentes y ATEL',
      causeAnalysisMethod: '5_WHY',
      rootCauses: [
        targetAtel.investigation?.rootCauseSummary || `Desviación causal identificada en investigación del evento ${targetAtel.code} (${targetAtel.eventType}).`,
        'Falla en barreras de protección de ingeniería o procedimientos de control en sitio.'
      ],
      immediateAction: 'Atención médica prioritaria y aseguramiento preventivo del área para evitar recurrencia.',
      correctiveAction: description || 'Implementación de controles de ingeniería y actualización de procedimientos estandarizados.',
      responsibleName: responsibleName || 'Ing. Marcela Rincón (Líder SST)',
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate,
      priority: targetAtel.severity === 'GRAVE' ? 'ALTA' : 'ALTA',
      status: 'ABIERTA',
      evidences: [],
      history: [
        {
          id: `hist-inv-${Date.now()}`,
          timestamp: nowStr,
          userName: 'Ing. Marcela Rincón (SST)',
          action: 'APERTURA',
          newState: 'ABIERTA',
          comment: `ACPM generada automáticamente desde la investigación de ATEL ${targetAtel.code}.`
        }
      ]
    };

    setAcpmActions(prev => [newAcpmAction, ...prev]);

    setAtelGlobalState(prev => ({
      ...prev,
      records: prev.records.map(r => r.id === atelId ? {
        ...r,
        linkedAcpmId: newAcpmAction.id
      } : r)
    }));

    showNotification(`Acción Correctiva ${newAcpmCode} vinculada al evento ${targetAtel.code}`, 'success');
    return newAcpmAction.id;
  };

  const updateAtelProcedureSection = (sectionNumber: number, content: string) => {
    setAtelGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.number === sectionNumber ? { ...s, content } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} del procedimiento de Investigación ATEL actualizada`, 'success');
  };

  const resetAtelProcedureSectionToDefault = (sectionNumber: number) => {
    const defaultSec = initialAtelGlobalState.procedure.sections.find(s => s.number === sectionNumber);
    if (!defaultSec) return;
    setAtelGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.number === sectionNumber ? { ...s, content: defaultSec.content } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} restablecida al contenido normativo original`, 'info');
  };

  const approveAtelProcedure = (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setAtelGlobalState(prev => {
      const nextApprovals = { ...prev.procedure.approvals };
      if (role === 'MANAGER') {
        nextApprovals.manager = { ...nextApprovals.manager, signed: true, signedAt: nowStr, token: `SIG-MGR-INV-${Date.now()}` };
      } else if (role === 'SST_LEADER') {
        nextApprovals.sstLeader = { ...nextApprovals.sstLeader, signed: true, signedAt: nowStr, token: `SIG-SST-INV-${Date.now()}` };
      } else if (role === 'COPASST') {
        nextApprovals.copasst = { ...nextApprovals.copasst, signed: true, signedAt: nowStr, token: `SIG-COP-INV-${Date.now()}` };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          approvals: nextApprovals
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['3.2.1', '3.2.2', '3.2.3'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-inv-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma de aprobación de ${role} registrada en el Procedimiento PR-SGSST-INV-001`, 'success');
  };

  const registerAtelInRepository = (atelId?: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const targetAtel = atelId ? atelGlobalState.records.find(r => r.id === atelId) : null;
    const docCode = targetAtel ? `EXP-${targetAtel.code}` : 'PR-SGSST-INV-001';
    const docTitle = targetAtel
      ? `Expediente Oficial de Investigación ATEL: ${targetAtel.code} (${targetAtel.workerName})`
      : 'Procedimiento Oficial para la Notificación, Reporte e Investigación de ATEL (18 Secciones)';
    const description = targetAtel
      ? `Expediente regulatorio de investigación bajo Resolución 1401 de 2007 para evento ${targetAtel.eventType} con análisis causal, acta de equipo tripartito y FURAT/FUREL.`
      : 'Procedimiento normativo de 18 secciones conforme a Resolución 1401 de 2007, Resolución 156 de 2005 y Decreto 1072/15 Art. 2.2.4.6.32 con archivo obligatorio a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'INV',
      processId: 'INV',
      processName: 'Investigación de Incidentes, Accidentes y Enfermedades Laborales',
      typeCode: targetAtel ? 'RG' : 'PR',
      documentTypeId: targetAtel ? 'RG' : 'PR',
      typeName: targetAtel ? 'Expediente de Investigación' : 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST / Equipo Investigador',
      responsible: 'Marcela Rincón Ortiz',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: targetAtel ? '001' : '003',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 y Res. 1401 de 2007',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'CONFIDENCIAL',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar (Gerente General)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    if (atelId) {
      setAtelGlobalState(prev => ({
        ...prev,
        records: prev.records.map(r => r.id === atelId ? { ...r, repositoryDocId: newDoc.id } : r)
      }));
    }

    setSstStandards(prev => prev.map(s => {
      if (['3.2.1', '3.2.2', '3.2.3'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Expediente ${docCode} archivado con éxito en el Repositorio Documental a 20 Años`, 'success');
  };

  // Vigilancia Epidemiológica e Indicadores Mínimos (Estándares 3.3.1 y 3.3.2, Res. 0312 Art. 30)
  const addAbsenteeismRecord = (recordData: Omit<AbsenteeismMedicalRecord, 'id' | 'code'>) => {
    const count = epidemiologyGlobalState.absenteeismRecords.length + 1;
    const code = `AUS-2026-${String(count).padStart(3, '0')}`;
    const newRecord: AbsenteeismMedicalRecord = {
      ...recordData,
      id: `aus-${Date.now()}`,
      code
    };

    setEpidemiologyGlobalState(prev => {
      const updatedRecords = [newRecord, ...prev.absenteeismRecords];
      const monthStr = newRecord.startDate.substring(0, 7);
      const updatedConsolidated = prev.monthlyConsolidated.map(c => {
        if (c.month !== monthStr) return c;
        const newTotalDays = c.totalDaysLost + newRecord.daysOfAbsence;
        const newCommonDays = newRecord.contingencyType === 'ENFERMEDAD_COMUN' ? c.commonDiseaseDays + newRecord.daysOfAbsence : c.commonDiseaseDays;
        const newAtDays = newRecord.contingencyType === 'ACCIDENTE_TRABAJO' ? c.workAccidentDays + newRecord.daysOfAbsence : c.workAccidentDays;
        const newElDays = newRecord.contingencyType === 'ENFERMEDAD_LABORAL' ? c.occupationalDiseaseDays + newRecord.daysOfAbsence : c.occupationalDiseaseDays;
        const newMatDays = newRecord.contingencyType === 'MATERNIDAD_PATERNIDAD' ? c.maternityDays + newRecord.daysOfAbsence : c.maternityDays;
        const newLostHours = newTotalDays * 8;
        const newRate = Number(((newTotalDays / c.scheduledWorkDays) * 100).toFixed(2));
        const newIfa = Number(((updatedRecords.filter(r => r.startDate.startsWith(monthStr)).length / c.scheduledManHours) * 240000).toFixed(2));
        const newIsa = Number(((newTotalDays / c.scheduledManHours) * 240000).toFixed(2));
        const newCost = c.totalEconomicCostCop + newRecord.directCostEstimateCop;
        return {
          ...c,
          totalDaysLost: newTotalDays,
          commonDiseaseDays: newCommonDays,
          workAccidentDays: newAtDays,
          occupationalDiseaseDays: newElDays,
          maternityDays: newMatDays,
          lostHoursTotal: newLostHours,
          absenteeismRatePct: newRate,
          ifaFrequencyIndex: newIfa,
          isaSeverityIndex: newIsa,
          totalEconomicCostCop: newCost
        };
      });

      // Also update AUSENTISMO_CAUSA_MEDICA monthly indicator if present
      const updatedValues = { ...prev.indicatorValues };
      if (updatedValues.AUSENTISMO_CAUSA_MEDICA) {
        updatedValues.AUSENTISMO_CAUSA_MEDICA = updatedValues.AUSENTISMO_CAUSA_MEDICA.map(v => {
          if (v.month !== monthStr) return v;
          const targetConsol = updatedConsolidated.find(c => c.month === monthStr);
          const newNum = targetConsol ? targetConsol.totalDaysLost : v.numeratorValue + newRecord.daysOfAbsence;
          const newCalc = Number(((newNum / v.denominatorValue) * 100).toFixed(2));
          const newStatus = newCalc > 3.5 ? 'CRITICO' : newCalc > 2.8 ? 'ALERTA' : 'CUMPLE';
          return {
            ...v,
            numeratorValue: newNum,
            calculatedValue: newCalc,
            status: newStatus
          };
        });
      }

      return {
        ...prev,
        absenteeismRecords: updatedRecords,
        monthlyConsolidated: updatedConsolidated,
        indicatorValues: updatedValues
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '3.3.2' || s.id === 'std-3.3.2') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-registro-ausentismo-cie10']))
        };
      }
      return s;
    }));

    showNotification(`Incapacidad médica ${code} (${newRecord.cie10Code}) registrada exitosamente`, 'success');
  };

  const updateAbsenteeismRecord = (id: string, updates: Partial<AbsenteeismMedicalRecord>) => {
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      absenteeismRecords: prev.absenteeismRecords.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
    showNotification('Registro de ausentismo médico actualizado', 'info');
  };

  const updateMonthlyIndicatorAnalysis = (
    indicatorType: MinIndicatorType,
    month: string,
    analysis: string,
    improvementAction?: string
  ) => {
    setEpidemiologyGlobalState(prev => {
      const list = prev.indicatorValues[indicatorType] || [];
      const updatedList = list.map(item => item.month === month ? {
        ...item,
        qualitativeAnalysis: analysis,
        improvementAction: improvementAction || item.improvementAction
      } : item);
      return {
        ...prev,
        indicatorValues: {
          ...prev.indicatorValues,
          [indicatorType]: updatedList
        }
      };
    });
    showNotification(`Análisis cualitativo del indicador para ${month} guardado con éxito`, 'success');
  };

  const generateAcpmFromIndicatorAlert = (
    indicatorType: MinIndicatorType,
    month: string,
    description: string,
    responsibleName: string,
    dueDate: string
  ): string => {
    const count = acpmActions.length + 1;
    const newAcpmCode = `ACPM-IND-2026-${String(count).padStart(3, '0')}`;
    const nowStr = new Date().toISOString().substring(0, 10);
    const sheet = initialEpidemiologyGlobalState.technicalSheets.find(s => s.type === indicatorType);
    const indicatorName = sheet ? sheet.name : indicatorType;

    const newAcpmAction: AcpmAction = {
      id: `acpm-ind-${Date.now()}`,
      code: newAcpmCode,
      findingId: `ind-${indicatorType.toLowerCase()}-${month}`,
      findingCode: `IND-${month}`,
      title: `Plan de Acción Correctivo por Desviación de Indicador: ${indicatorName} (${month})`,
      originModule: 'SST',
      associatedRequirement: 'Estándar 3.3.1 y 3.3.2 / Res. 0312 Art. 30 - Indicadores Mínimos del SG-SST',
      causeAnalysisMethod: '5_WHY',
      rootCauses: [
        `Incremento estadístico en el valor del indicador ${indicatorName} por encima de los límites de tolerancia para ${month}.`,
        'Fallas en la efectividad de las medidas preventivas en puestos de trabajo con alta morbilidad.'
      ],
      immediateAction: 'Revisión prioritaria en comité COPASST e intervención focalizada en área crítica.',
      correctiveAction: description || 'Implementación de plan de intervención ergonómico/médico y reforzamiento de medidas de control.',
      responsibleName: responsibleName || 'Ing. Marcela Rincón (Líder SST)',
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate,
      priority: 'ALTA',
      status: 'ABIERTA',
      evidences: [],
      history: [
        {
          id: `hist-ind-${Date.now()}`,
          timestamp: nowStr,
          userName: 'Ing. Marcela Rincón (SST)',
          action: 'APERTURA',
          newState: 'ABIERTA',
          comment: `ACPM generada automáticamente por desviación en indicador de SG-SST ${indicatorName}.`
        }
      ]
    };

    setAcpmActions(prev => [newAcpmAction, ...prev]);

    setEpidemiologyGlobalState(prev => {
      const list = prev.indicatorValues[indicatorType] || [];
      const updatedList = list.map(item => item.month === month ? {
        ...item,
        linkedAcpmId: newAcpmAction.id
      } : item);
      return {
        ...prev,
        indicatorValues: {
          ...prev.indicatorValues,
          [indicatorType]: updatedList
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['3.3.1', '3.3.2'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-acpm-indicadores-minimos']))
        };
      }
      return s;
    }));

    showNotification(`Acción Correctiva ${newAcpmCode} vinculada a la desviación de ${indicatorName}`, 'success');
    return newAcpmAction.id;
  };

  const updateEpidemiologyProcedureSection = (sectionNumber: number, content: string) => {
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.number === sectionNumber ? { ...s, content } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} del procedimiento de Indicadores actualizada`, 'success');
  };

  const resetEpidemiologyProcedureSectionToDefault = (sectionNumber: number) => {
    const defaultSec = initialEpidemiologyGlobalState.procedure.sections.find(s => s.number === sectionNumber);
    if (!defaultSec) return;
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.number === sectionNumber ? { ...s, content: defaultSec.content } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} restablecida al contenido normativo original`, 'info');
  };

  const approveEpidemiologyProcedure = (role: 'MANAGER' | 'SST_LEADER' | 'COPASST') => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setEpidemiologyGlobalState(prev => {
      const nextApprovals = { ...prev.procedure.approvals };
      if (role === 'MANAGER') {
        nextApprovals.manager = { ...nextApprovals.manager, signed: true, signedAt: nowStr, token: `SIG-MGR-IND-${Date.now()}` };
      } else if (role === 'SST_LEADER') {
        nextApprovals.sstLeader = { ...nextApprovals.sstLeader, signed: true, signedAt: nowStr, token: `SIG-SST-IND-${Date.now()}` };
      } else if (role === 'COPASST') {
        nextApprovals.copasst = { ...nextApprovals.copasst, signed: true, signedAt: nowStr, token: `SIG-COP-IND-${Date.now()}` };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          approvals: nextApprovals
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['3.3.1', '3.3.2'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-indicadores-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma de aprobación de ${role} registrada en el Procedimiento PR-SGSST-IND-001`, 'success');
  };

  const registerEpidemiologyInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PR-SGSST-IND-001';
    const docTitle = 'Procedimiento Oficial para la Medición, Análisis y Divulgación de Indicadores Mínimos y Vigilancia del Ausentismo Laboral (18 Secciones)';
    const description = 'Procedimiento normativo de 18 secciones conforme al Artículo 30 de la Resolución 0312 de 2019 y Decreto 1072/15 Art. 2.2.4.6.19-22 con archivo obligatorio a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'IND',
      processId: 'IND',
      processName: 'Medición de Indicadores y Vigilancia Epidemiológica',
      typeCode: 'PR',
      documentTypeId: 'PR',
      typeName: 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Marcela Rincón Ortiz',
      authorName: 'Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '003',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 y Res. 0312 de 2019',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Fernando Ortiz Salazar (Gerente General)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['3.3.1', '3.3.2'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento ${docCode} archivado con éxito en el Repositorio Documental a 20 Años`, 'success');
  };

  // ==============================================================
  // GESTIÓN DE PELIGROS, EVALUACIÓN DE RIESGOS, SGA E HIGIENE (Estándares 4.1.1 al 4.1.4)
  // ==============================================================

  const addGtc45Hazard = (item: Omit<Gtc45HazardItem, 'id'>) => {
    if (blockedByDemo()) return;
    const calc = calculateGtc45Risk(item.deficiencyLevel, item.exposureLevel, item.consequenceLevel);
    const newHazard: Gtc45HazardItem = {
      ...item,
      id: `gtc-${Date.now()}`,
      probabilityLevel: calc.np,
      probabilityInterpretation: calc.probInterpretation,
      riskLevel: calc.nr,
      riskInterpretation: calc.riskInterpretation,
      acceptability: calc.acceptability
    };

    setHazardsGlobalState(prev => ({
      ...prev,
      hazards: [newHazard, ...prev.hazards]
    }));

    showNotification(`Peligro ${newHazard.code} registrado en la Matriz IPEVR (GTC 45) con Nivel de Riesgo ${calc.riskInterpretation}`, 'success');
  };

  const updateGtc45Hazard = (id: string, updates: Partial<Gtc45HazardItem>) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => ({
      ...prev,
      hazards: prev.hazards.map(h => {
        if (h.id !== id) return h;
        const merged = { ...h, ...updates };
        const calc = calculateGtc45Risk(merged.deficiencyLevel, merged.exposureLevel, merged.consequenceLevel);
        return {
          ...merged,
          probabilityLevel: calc.np,
          probabilityInterpretation: calc.probInterpretation,
          riskLevel: calc.nr,
          riskInterpretation: calc.riskInterpretation,
          acceptability: calc.acceptability,
          lastReviewDate: new Date().toISOString().substring(0, 10)
        };
      })
    }));

    showNotification('Peligro actualizado en la Matriz IPEVR bajo GTC 45', 'info');
  };

  const deleteGtc45Hazard = (id: string) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => ({
      ...prev,
      hazards: prev.hazards.filter(h => h.id !== id)
    }));

    showNotification('Peligro eliminado de la matriz', 'warning');
  };

  const addUnsafeConditionReport = (report: Omit<UnsafeConditionReport, 'id' | 'consecutive'>) => {
    if (blockedByDemo()) return;
    const year = new Date().getFullYear();
    const count = hazardsGlobalState.unsafeReports.length + 1;
    const consecutive = `REP-${year}-${String(count).padStart(3, '0')}`;
    const newReport: UnsafeConditionReport = {
      ...report,
      id: `rep-${Date.now()}`,
      consecutive
    };

    setHazardsGlobalState(prev => ({
      ...prev,
      unsafeReports: [newReport, ...prev.unsafeReports]
    }));

    // Auto-generar tarea de revisión al COPASST
    addTask({
      title: `Revisar en COPASST: ${newReport.consecutive} (${newReport.reportType})`,
      module: 'SST',
      type: 'ACPM',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10),
      responsible: 'Presidente COPASST / Líder SST',
      priority: newReport.severity === 'ALTA' ? 'CRITICA' : 'MEDIA',
      status: 'PENDIENTE',
      siteName: organization.sites[0]?.name || 'Sede Principal'
    });

    showNotification(`Reporte ${consecutive} radicado exitosamente por ${newReport.reportedBy}`, 'success');
  };

  const updateUnsafeConditionStatus = (
    id: string,
    status: UnsafeConditionReport['status'],
    copasstConcept?: string,
    linkedAcpmId?: string
  ) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => ({
      ...prev,
      unsafeReports: prev.unsafeReports.map(r => {
        if (r.id !== id) return r;
        return {
          ...r,
          status,
          copasstConcept: copasstConcept || r.copasstConcept,
          copasstReviewDate: copasstConcept ? new Date().toISOString().substring(0, 10) : r.copasstReviewDate,
          linkedAcpmId: linkedAcpmId || r.linkedAcpmId,
          closedDate: status === 'CERRADO_EFECTIVO' ? new Date().toISOString().substring(0, 10) : r.closedDate
        };
      })
    }));

    showNotification(`Estado del reporte actualizado a ${status}`, 'info');
  };

  const recordMatrixUpdateTrigger = (log: Omit<MatrixRevisionLog, 'id' | 'revisionCode'>) => {
    if (blockedByDemo()) return;
    const year = new Date().getFullYear();
    const count = hazardsGlobalState.revisionLogs.length + 1;
    const revisionCode = `REV-IPEVR-${year}-${String(count).padStart(2, '0')}`;
    const newLog: MatrixRevisionLog = {
      ...log,
      id: `rev-${Date.now()}`,
      revisionCode
    };

    setHazardsGlobalState(prev => ({
      ...prev,
      revisionLogs: [newLog, ...prev.revisionLogs]
    }));

    showNotification(`Actualización obligatoria ${revisionCode} registrada por motivo: ${log.triggerType}`, 'success');
  };

  const addChemicalProduct = (product: Omit<ChemicalSgaProduct, 'id'>) => {
    if (blockedByDemo()) return;
    const newProduct: ChemicalSgaProduct = {
      ...product,
      id: `quim-${Date.now()}`
    };

    setHazardsGlobalState(prev => ({
      ...prev,
      chemicals: [newProduct, ...prev.chemicals]
    }));

    showNotification(`Producto químico ${newProduct.commercialName} clasificado e incorporado al inventario SGA`, 'success');
  };

  const updateChemicalProduct = (id: string, updates: Partial<ChemicalSgaProduct>) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => ({
      ...prev,
      chemicals: prev.chemicals.map(c => c.id === id ? { ...c, ...updates } : c)
    }));

    showNotification('Ficha SGA de producto químico actualizada', 'info');
  };

  const addHygieneMeasurement = (measurement: Omit<IndustrialHygieneMeasurement, 'id'>) => {
    if (blockedByDemo()) return;
    const newMeasurement: IndustrialHygieneMeasurement = {
      ...measurement,
      id: `hig-${Date.now()}`
    };

    setHazardsGlobalState(prev => ({
      ...prev,
      hygieneMeasurements: [newMeasurement, ...prev.hygieneMeasurements]
    }));

    showNotification(`Estudio higiénico ${newMeasurement.reportCode} incorporado al sistema de monitoreo ambiental`, 'success');
  };

  const updateHygieneMeasurement = (id: string, updates: Partial<IndustrialHygieneMeasurement>) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => ({
      ...prev,
      hygieneMeasurements: prev.hygieneMeasurements.map(h => h.id === id ? { ...h, ...updates } : h)
    }));

    showNotification('Estudio higiénico ambiental actualizado', 'info');
  };

  const updateHazardsProcedureSection = (id: number, content: string) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...s, content, isCustomized: true } : s)
      }
    }));

    showNotification(`Sección ${id} del Procedimiento de Peligros actualizada`, 'info');
  };

  const resetHazardsProcedureSectionToDefault = (id: number) => {
    if (blockedByDemo()) return;
    const defaultSec = initialHazardsProcedure.sections.find(s => s.id === id);
    if (!defaultSec) return;

    setHazardsGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...defaultSec, isCustomized: false } : s)
      }
    }));

    showNotification(`Sección ${id} restablecida al contenido normativo original`, 'info');
  };

  const approveHazardsProcedure = (role: 'employer' | 'sstLeader' | 'copasstPresident') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const hash = `SHA256-${role.toUpperCase()}-${Date.now()}-PR-SGSST-PEL-001`;

    setHazardsGlobalState(prev => {
      const nextSigs = { ...prev.procedure.digitalSignatures };
      if (role === 'employer') {
        nextSigs.employer = { ...nextSigs.employer, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'sstLeader') {
        nextSigs.sstLeader = { ...nextSigs.sstLeader, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'copasstPresident') {
        nextSigs.copasstPresident = { ...nextSigs.copasstPresident, signed: true, date: nowIso, signatureHash: hash };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          digitalSignatures: nextSigs
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['4.1.1', '4.1.2', '4.1.3', '4.1.4'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-pel-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma digital tripartita de ${role} registrada en el Procedimiento PR-SGSST-PEL-001`, 'success');
  };

  const registerHazardsInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PR-SGSST-PEL-001';
    const docTitle = 'Procedimiento Oficial para la Identificación de Peligros, Evaluación y Valoración de Riesgos (GTC 45), Gestión del Riesgo Químico (SGA) y Mediciones Ambientales Higiénicas (18 Secciones)';
    const description = 'Procedimiento institucional de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.15 y 2.2.4.6.24, Res. 0312 Estándares 4.1.1 al 4.1.4 con conservación obligatoria a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'PEL',
      processId: 'PEL',
      processName: 'Identificación de Peligros y Control de Riesgos',
      typeCode: 'PR',
      documentTypeId: 'PR',
      typeName: 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Ing. Carlos Mendoza Vélez',
      authorName: 'Ing. Carlos Mendoza Vélez',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '002',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Dr. Roberto José Gómez Morales (Representante Legal)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setHazardsGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        archivedTo20YearsRepository: true,
        repositoryRecordId: newDoc.id
      }
    }));

    setSstStandards(prev => prev.map(s => {
      if (['4.1.1', '4.1.2', '4.1.3', '4.1.4'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento ${docCode} archivado con éxito en el Repositorio Documental a 20 Años (Dec. 1072 Art. 2.2.4.6.13)`, 'success');
  };

  // ==============================================================
  // MEDIDAS DE PREVENCIÓN Y CONTROL (Estándares 4.2.1 al 4.2.6)
  // ==============================================================

  const addHierarchyControl = (control: Omit<HierarchyControlApplication, 'id'>) => {
    if (blockedByDemo()) return;
    const newControl: HierarchyControlApplication = {
      ...control,
      id: `ctl-${Date.now()}`
    };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      hierarchyControls: [newControl, ...prev.hierarchyControls]
    }));
    showNotification(`Medida de control ${newControl.code} (${newControl.hierarchyLevel}) registrada en el SG-SST`, 'success');
  };

  const updateHierarchyControl = (id: string, updates: Partial<HierarchyControlApplication>) => {
    if (blockedByDemo()) return;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      hierarchyControls: prev.hierarchyControls.map(c => c.id === id ? { ...c, ...updates } : c)
    }));
    showNotification('Medida de control operacional actualizada', 'info');
  };

  const addBehaviorObservation = (obs: Omit<BehaviorObservation, 'id'>) => {
    if (blockedByDemo()) return;
    const safeCount = obs.items.filter(i => i.result === 'SEGURO').length;
    const totalCount = obs.items.length;
    const atRiskCount = totalCount - safeCount;
    const indexPercent = totalCount > 0 ? Number(((safeCount / totalCount) * 100).toFixed(1)) : 100;
    const newObs: BehaviorObservation = {
      ...obs,
      id: `obs-${Date.now()}`,
      safeBehaviorsCount: safeCount,
      atRiskBehaviorsCount: atRiskCount,
      safetyIndexPercent: indexPercent
    };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      behaviorObservations: [newObs, ...prev.behaviorObservations]
    }));
    showNotification(`Observación de comportamiento ${newObs.consecutive} registrada con Índice Seguro del ${indexPercent}%`, 'success');
  };

  const addOperationalWorkPermit = (permit: Omit<SstHighRiskWorkPermit, 'id'>) => {
    if (blockedByDemo()) return;
    const newPermit: SstHighRiskWorkPermit = {
      ...permit,
      id: `pta-${Date.now()}`
    };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      workPermits: [newPermit, ...prev.workPermits]
    }));
    showNotification(`Permiso de trabajo de alto riesgo ${newPermit.permitNumber} emitido y autorizado`, 'success');
  };

  const closeOperationalWorkPermit = (id: string, remarks: string) => {
    if (blockedByDemo()) return;
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      workPermits: prev.workPermits.map(p => p.id === id ? {
        ...p,
        status: 'CERRADO_CONFORME',
        closingRemarks: remarks,
        closedAt: nowStr
      } : p)
    }));
    showNotification(`Permiso de trabajo cerrado conforme con verificación de cierre de área`, 'info');
  };

  const addSafetyInspection = (inspection: Omit<PeriodicSafetyInspection, 'id'>) => {
    if (blockedByDemo()) return;
    const newInspId = `insp-${Date.now()}`;
    const generatedAcpmCodes: string[] = [...(inspection.linkedAcpmIds || [])];

    // Detectar si hay hallazgos o no conformidades que requieran enlace con la Matriz ACPM
    const nonConformingItems = inspection.checklistItems.filter(ci => ci.status === 'NO_CONFORME');
    if (nonConformingItems.length > 0) {
      nonConformingItems.forEach((item, idx) => {
        const nextNum = acpmActions.length + 1 + idx;
        const generatedCode = `ACPM-${new Date().getFullYear()}-${String(nextNum).padStart(3, '0')}`;
        generatedAcpmCodes.push(generatedCode);

        addFinding({
          title: `Desviación en inspección ${inspection.consecutive}: ${item.findingDescription || item.question}`,
          description: `Hallazgo detectado en inspección periódica con COPASST en área "${inspection.areaLocation}": ${item.findingDescription || item.question}. Medida correctiva: ${item.correctiveAction || 'Subsanar condición y verificar en siguiente acta'}.`,
          originModule: 'SST',
          originType: 'INSPECTION',
          originDetail: `Inspección de Seguridad Paritaria 4.2.4 (${inspection.consecutive} - ${inspection.category})`,
          processName: 'Inspecciones Planeadas y Control Operacional',
          siteName: inspection.areaLocation || organization.name,
          legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 (Estándar 4.2.4)',
          severity: item.severity || 'MAYOR',
          status: 'EN_ACPM',
          reportedBy: inspection.inspectors.copasstRepresentativeName || 'COPASST / Inspector SST'
        }, true);
      });
    }

    const newInspection: PeriodicSafetyInspection = {
      ...inspection,
      id: newInspId,
      linkedAcpmIds: Array.from(new Set(generatedAcpmCodes)),
      status: nonConformingItems.length > 0 ? 'CON_HALLAZGOS_EN_ACPM' : inspection.status
    };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safetyInspections: [newInspection, ...prev.safetyInspections]
    }));
    showNotification(
      nonConformingItems.length > 0
        ? `Inspección ${newInspection.consecutive} registrada y ${nonConformingItems.length} hallazgo(s) transferidos automáticamente a la Matriz ACPM`
        : `Inspección de seguridad ${newInspection.consecutive} con COPASST registrada`,
      'success'
    );
  };

  const closeSafetyInspection = (id: string) => {
    if (blockedByDemo()) return;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safetyInspections: prev.safetyInspections.map(i => i.id === id ? { ...i, status: 'CERRADA_EFECTIVA' } : i)
    }));
    showNotification('Inspección de seguridad cerrada satisfactoriamente', 'info');
  };

  const addEquipmentCard = (card: Omit<EquipmentAssetCard, 'id'>) => {
    if (blockedByDemo()) return;
    const newCard: EquipmentAssetCard = {
      ...card,
      id: `ast-${Date.now()}`
    };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      equipmentCards: [newCard, ...prev.equipmentCards]
    }));
    showNotification(`Ficha de equipo/maquinaria ${newCard.assetCode} incorporada a la hoja de vida técnica`, 'success');
  };

  const updateEquipmentCard = (id: string, updates: Partial<EquipmentAssetCard>) => {
    if (blockedByDemo()) return;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      equipmentCards: prev.equipmentCards.map(c => c.id === id ? { ...c, ...updates } : c)
    }));
    showNotification('Hoja de vida del equipo actualizada', 'info');
  };

  const addMaintenanceOrder = (order: Omit<MaintenanceWorkOrder, 'id'>) => {
    if (blockedByDemo()) return;
    const newOrder: MaintenanceWorkOrder = {
      ...order,
      id: `ot-${Date.now()}`
    };
    setPreventionControlsGlobalState(prev => {
      const updatedOrders = [newOrder, ...prev.maintenanceOrders];
      let updatedCards = prev.equipmentCards;
      if (newOrder.status === 'EJECUTADA_CONFORME') {
        updatedCards = prev.equipmentCards.map(c => {
          if (c.assetCode === newOrder.assetCode) {
            const nextDate = new Date();
            nextDate.setDate(nextDate.getDate() + c.maintenanceIntervalDays);
            return {
              ...c,
              lastMaintenanceDate: newOrder.executionDate || new Date().toISOString().substring(0, 10),
              nextScheduledDate: nextDate.toISOString().substring(0, 10),
              operationalStatus: 'OPERATIVO_SEGURO'
            };
          }
          return c;
        });
      }
      return {
        ...prev,
        maintenanceOrders: updatedOrders,
        equipmentCards: updatedCards
      };
    });
    showNotification(`Orden de trabajo ${newOrder.orderNumber} registrada y hoja de vida actualizada`, 'success');
  };

  const addEppDelivery = (delivery: Omit<EppDeliveryRecord, 'id'>) => {
    if (blockedByDemo()) return;
    const hash = delivery.workerDigitalSignatureHash || `SIG-EPP-${delivery.workerDocId.replace(/\D/g, '')}-${Date.now()}`;
    const newDelivery: EppDeliveryRecord = {
      ...delivery,
      id: `dot-${Date.now()}`,
      workerDigitalSignatureHash: hash
    };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      eppDeliveries: [newDelivery, ...prev.eppDeliveries]
    }));
    showNotification(`Planilla de entrega de EPP ${newDelivery.consecutive} registrada con firma digital de ${newDelivery.workerName}`, 'success');
  };

  const updatePreventionProcedureSection = (id: number, content: string) => {
    if (blockedByDemo()) return;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...s, content, isCustomized: true } : s)
      }
    }));
    showNotification(`Sección ${id} del Procedimiento de Prevención y Control actualizada`, 'info');
  };

  const resetPreventionProcedureSectionToDefault = (id: number) => {
    if (blockedByDemo()) return;
    const defaultSec = initialPreventionControlsProcedure.sections.find(s => s.id === id);
    if (!defaultSec) return;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...defaultSec, isCustomized: false } : s)
      }
    }));
    showNotification(`Sección ${id} restablecida al contenido normativo original`, 'info');
  };

  const approvePreventionProcedure = (role: 'employer' | 'sstLeader' | 'copasstPresident') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const hash = `SHA256-${role.toUpperCase()}-${Date.now()}-PR-SGSST-CTL-001`;

    setPreventionControlsGlobalState(prev => {
      const nextSigs = { ...prev.procedure.digitalSignatures };
      if (role === 'employer') {
        nextSigs.employer = { ...nextSigs.employer, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'sstLeader') {
        nextSigs.sstLeader = { ...nextSigs.sstLeader, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'copasstPresident') {
        nextSigs.copasstPresident = { ...nextSigs.copasstPresident, signed: true, date: nowIso, signatureHash: hash };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          digitalSignatures: nextSigs
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['4.2.1', '4.2.2', '4.2.3', '4.2.4', '4.2.5', '4.2.6'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-ctl-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma digital tripartita de ${role} registrada en el Procedimiento PR-SGSST-CTL-001`, 'success');
  };

  const registerPreventionInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PR-SGSST-CTL-001';
    const docTitle = 'Procedimiento Oficial para la Aplicación de Medidas de Prevención y Control Jerarquizadas, Permisos de Alto Riesgo, Inspecciones Periódicas, Mantenimiento y Gestión Integral de EPP (18 Secciones)';
    const description = 'Procedimiento institucional de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.24, Res. 0312 Estándares 4.2.1 al 4.2.6 con custodia obligatoria a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'CTL',
      processId: 'CTL',
      processName: 'Medidas de Prevención y Control Operacional',
      typeCode: 'PR',
      documentTypeId: 'PR',
      typeName: 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Ing. Carlos Mendoza Vélez',
      authorName: 'Ing. Carlos Mendoza Vélez',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '002',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Dr. Roberto José Gómez Morales (Representante Legal)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setPreventionControlsGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        archivedTo20YearsRepository: true,
        repositoryRecordId: newDoc.id
      }
    }));

    setSstStandards(prev => prev.map(s => {
      if (['4.2.1', '4.2.2', '4.2.3', '4.2.4', '4.2.5', '4.2.6'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento ${docCode} archivado con éxito en el Repositorio Documental a 20 Años (Dec. 1072 Art. 2.2.4.6.13)`, 'success');
  };

  // Handlers para el Capítulo 5: Gestión de Amenazas y Emergencias (5.1.1, 5.1.2 y 5.1.3)
  const addThreat = (threat: Omit<ThreatIdentificationItem, 'id'>) => {
    if (blockedByDemo()) return;
    const newThreat: ThreatIdentificationItem = {
      ...threat,
      id: `amn-${Date.now()}`
    };
    const newVuln: ThreatVulnerabilityMatrixItem = {
      id: `vuln-${Date.now()}`,
      threatCode: newThreat.code,
      threatName: newThreat.name,
      threatOrigin: newThreat.origin,
      threatRating: newThreat.rating,
      vulnerabilityPeople: 'VERDE_BUENO',
      vulnerabilityResources: 'AMARILLO_REGULAR',
      vulnerabilitySystems: 'VERDE_BUENO',
      diamondColorSummary: '2 Verde, 1 Amarillo',
      overallRiskLevel: 'MEDIO',
      requiredActionSummary: `Protocolo preventivo y PON específico para la amenaza ${newThreat.name}.`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      threats: [newThreat, ...prev.threats],
      vulnerabilityMatrix: [newVuln, ...prev.vulnerabilityMatrix]
    }));
    showNotification(`Amenaza ${newThreat.code} - ${newThreat.name} incorporada a la matriz de análisis`, 'success');
  };

  const updateThreat = (id: string, updates: Partial<ThreatIdentificationItem>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      threats: prev.threats.map(t => t.id === id ? { ...t, ...updates } : t)
    }));
    showNotification('Amenaza actualizada en la matriz de identificación', 'info');
  };

  const updateVulnerabilityMatrixItem = (id: string, updates: Partial<ThreatVulnerabilityMatrixItem>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      vulnerabilityMatrix: prev.vulnerabilityMatrix.map(v => v.id === id ? { ...v, ...updates } : v)
    }));
    showNotification('Evaluación de vulnerabilidad actualizada', 'info');
  };

  const addPonProcedure = (pon: Omit<EmergencyOperationProcedure, 'id'>) => {
    if (blockedByDemo()) return;
    const newPon: EmergencyOperationProcedure = {
      ...pon,
      id: `pon-${Date.now()}`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      pons: [newPon, ...prev.pons]
    }));
    showNotification(`Procedimiento Operativo Normalizado ${newPon.code} aprobado e incorporado`, 'success');
  };

  const updatePonProcedure = (id: string, updates: Partial<EmergencyOperationProcedure>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      pons: prev.pons.map(p => p.id === id ? { ...p, ...updates } : p)
    }));
    showNotification('Procedimiento PON actualizado', 'info');
  };

  const addEvacuationPlan = (plan: Omit<EvacuationRoutePlan, 'id'>) => {
    if (blockedByDemo()) return;
    const newPlan: EvacuationRoutePlan = {
      ...plan,
      id: `eva-${Date.now()}`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      evacuationPlans: [newPlan, ...prev.evacuationPlans]
    }));
    showNotification(`Ruta y plano de evacuación para ${newPlan.areaLocation} registrado`, 'success');
  };

  const updateEvacuationPlan = (id: string, updates: Partial<EvacuationRoutePlan>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      evacuationPlans: prev.evacuationPlans.map(e => e.id === id ? { ...e, ...updates } : e)
    }));
    showNotification('Plan de evacuación actualizado', 'info');
  };

  const addBrigadeMember = (member: Omit<BrigadeMember, 'id'>) => {
    if (blockedByDemo()) return;
    const newMember: BrigadeMember = {
      ...member,
      id: `brg-${Date.now()}`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      brigadeMembers: [newMember, ...prev.brigadeMembers]
    }));
    showNotification(`Brigadista ${newMember.fullName} (${newMember.brigadeRole}) incorporado a la Brigada de Emergencias`, 'success');
  };

  const updateBrigadeMember = (id: string, updates: Partial<BrigadeMember>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      brigadeMembers: prev.brigadeMembers.map(m => m.id === id ? { ...m, ...updates } : m)
    }));
    showNotification('Ficha de brigadista actualizada', 'info');
  };

  const addBrigadeTraining = (training: Omit<BrigadeTrainingCourse, 'id'>) => {
    if (blockedByDemo()) return;
    const newTraining: BrigadeTrainingCourse = {
      ...training,
      id: `cap-brg-${Date.now()}`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      brigadeTrainings: [newTraining, ...prev.brigadeTrainings]
    }));
    showNotification(`Capacitación certificada de brigada ${newTraining.code} registrada (${newTraining.trainingEntity})`, 'success');
  };

  const addEmergencyResource = (resource: Omit<EmergencyResourceItem, 'id'>) => {
    if (blockedByDemo()) return;
    const newResource: EmergencyResourceItem = {
      ...resource,
      id: `res-${Date.now()}`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      resources: [newResource, ...prev.resources]
    }));
    showNotification(`Equipo de emergencia ${newResource.code} (${newResource.type}) registrado en inventario operativo`, 'success');
  };

  const updateEmergencyResource = (id: string, updates: Partial<EmergencyResourceItem>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      resources: prev.resources.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
    showNotification('Registro de inspección y estado de equipo de emergencia actualizado', 'info');
  };

  const recordEmergencyDrill = (drill: Omit<EmergencyDrillRecord, 'id'>) => {
    if (blockedByDemo()) return;
    const newDrill: EmergencyDrillRecord = {
      ...drill,
      id: `dril-${Date.now()}`
    };
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      drills: [newDrill, ...prev.drills]
    }));

    // Si el simulacro requiere acciones de mejora, crear ACPM vinculada
    if (newDrill.correctiveActionsRequired && newDrill.correctiveActionsRequired.length > 0 && !newDrill.linkedAcpmId) {
      const acpmId = `ACPM-${new Date().getFullYear()}-${String(acpmActions.length + 1).padStart(3, '0')}`;
      newDrill.linkedAcpmId = acpmId;
      createManualAcpm({
        findingId: newDrill.id,
        findingCode: newDrill.consecutive,
        title: `Plan de Mejora Derivado de Simulacro de Evacuación ${newDrill.consecutive}`,
        originModule: 'SST',
        associatedRequirement: 'Decreto 1072/15 Art. 2.2.4.6.25 Parágrafo 2 / Res. 0312 Estándar 5.1.3',
        causeAnalysisMethod: '5_WHY',
        rootCauses: ['Desconocimiento de ruta alterna por parte de visitantes', 'Señalización insuficiente en sala de espera'],
        immediateAction: 'Socialización inmediata de plano de evacuación en garita de control.',
        correctiveAction: `Oportunidades identificadas en simulacro: ${newDrill.correctiveActionsRequired.join('; ')}`,
        responsibleName: newDrill.sstLeaderName,
        responsibleEmail: 'sst@agaesolutions.com',
        dueDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().substring(0, 10),
        priority: 'MEDIA',
        status: 'ABIERTA',
        evidences: []
      });
    }

    setSstStandards(prev => prev.map(s => {
      if (s.code === '5.1.3') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-simulacro-${newDrill.consecutive.toLowerCase()}`]))
        };
      }
      return s;
    }));

    showNotification(`Simulacro Anual ${newDrill.consecutive} evaluado con puntaje ${newDrill.overallDrillScore}/100 y censo de ${newDrill.totalPeopleEvacuated} personas`, 'success');
  };

  const updateEmergencyProcedureSection = (id: number, content: string) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...s, content, isCustomized: true } : s)
      }
    }));
    showNotification(`Sección ${id} del Plan de Emergencias actualizada`, 'info');
  };

  const resetEmergencyProcedureSectionToDefault = (id: number) => {
    if (blockedByDemo()) return;
    const defaultSec = initialEmergencyProcedure.sections.find(s => s.id === id);
    if (!defaultSec) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...defaultSec, isCustomized: false } : s)
      }
    }));
    showNotification(`Sección ${id} restablecida al contenido normativo original`, 'info');
  };

  const approveEmergencyProcedure = (role: 'employer' | 'sstLeader' | 'copasstPresident') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const hash = `SHA256-${role.toUpperCase()}-${Date.now()}-PR-SGSST-EME-001`;

    setEmergencyManagementGlobalState(prev => {
      const nextSigs = { ...prev.procedure.digitalSignatures };
      if (role === 'employer') {
        nextSigs.employer = { ...nextSigs.employer, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'sstLeader') {
        nextSigs.sstLeader = { ...nextSigs.sstLeader, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'copasstPresident') {
        nextSigs.copasstPresident = { ...nextSigs.copasstPresident, signed: true, date: nowIso, signatureHash: hash };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          digitalSignatures: nextSigs
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['5.1.1', '5.1.2', '5.1.3'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-eme-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma digital tripartita de ${role} registrada en el Plan de Emergencias PR-SGSST-EME-001`, 'success');
  };

  const registerEmergencyInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PR-SGSST-EME-001';
    const docTitle = 'Plan Oficial de Prevención, Preparación y Respuesta ante Emergencias, Organización de Brigadas y Evaluación de Simulacros (18 Secciones)';
    const description = 'Procedimiento institucional de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.25, Ley 1523/12 y Res. 0312 Estándares 5.1.1 al 5.1.3 con archivo obligatorio a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'EME',
      processId: 'EME',
      processName: 'Gestión de Amenazas y Emergencias',
      typeCode: 'PR',
      documentTypeId: 'PR',
      typeName: 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Ing. Carlos Mendoza Vélez',
      authorName: 'Ing. Carlos Mendoza Vélez',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '003',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Dr. Roberto José Gómez Morales (Representante Legal)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        archivedTo20YearsRepository: true,
        repositoryRecordId: newDoc.id
      }
    }));

    setSstStandards(prev => prev.map(s => {
      if (['5.1.1', '5.1.2', '5.1.3'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Plan de Emergencias ${docCode} archivado con éxito en el Repositorio Documental a 20 Años (Dec. 1072 Art. 2.2.4.6.13)`, 'success');
  };

  // Handlers para el Capítulo 6: Verificación del SG-SST (6.1.1 al 6.1.5)
  const addTechnicalIndicator = (ind: Omit<TechnicalIndicatorRecord, 'id' | 'latestCalculatedValue' | 'latestStatus' | 'trend' | 'lastCalculatedDate'>) => {
    if (blockedByDemo()) return;
    const latestMeas = ind.measurements[ind.measurements.length - 1];
    const newInd: TechnicalIndicatorRecord = {
      ...ind,
      id: `ind-${Date.now()}`,
      latestCalculatedValue: latestMeas ? latestMeas.calculatedValue : 0,
      latestStatus: latestMeas ? latestMeas.status : 'CUMPLIDO',
      trend: 'ESTABLE',
      lastCalculatedDate: new Date().toISOString().substring(0, 10)
    };
    setVerificationGlobalState(prev => ({
      ...prev,
      indicators: [newInd, ...prev.indicators]
    }));
    showNotification(`Ficha Técnica de Indicador ${newInd.code} (${newInd.category}) registrada`, 'success');
  };

  const updateTechnicalIndicator = (id: string, updates: Partial<TechnicalIndicatorRecord>) => {
    if (blockedByDemo()) return;
    setVerificationGlobalState(prev => ({
      ...prev,
      indicators: prev.indicators.map(i => i.id === id ? { ...i, ...updates } : i)
    }));
    showNotification('Ficha técnica de indicador actualizada', 'info');
  };

  const recordIndicatorMeasurement = (id: string, measurement: TechnicalIndicatorRecord['measurements'][0]) => {
    if (blockedByDemo()) return;
    setVerificationGlobalState(prev => ({
      ...prev,
      indicators: prev.indicators.map(ind => {
        if (ind.id !== id) return ind;
        const updatedMeasurements = [...ind.measurements, measurement];
        const prevValue = ind.latestCalculatedValue;
        const trend = measurement.calculatedValue > prevValue ? 'MEJORANDO' : measurement.calculatedValue < prevValue ? 'DETERIORANDO' : 'ESTABLE';
        return {
          ...ind,
          measurements: updatedMeasurements,
          latestCalculatedValue: measurement.calculatedValue,
          latestStatus: measurement.status,
          trend,
          lastCalculatedDate: new Date().toISOString().substring(0, 10)
        };
      })
    }));
    showNotification(`Medición del periodo ${measurement.period} registrada para el indicador`, 'success');
  };

  const addInternalAuditProgram = (audit: Omit<InternalAuditProgram, 'id'>) => {
    if (blockedByDemo()) return;
    const newAudit: InternalAuditProgram = {
      ...audit,
      id: `aud-${Date.now()}`
    };
    setVerificationGlobalState(prev => ({
      ...prev,
      auditPrograms: [newAudit, ...prev.auditPrograms]
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '6.1.4') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-auditoria-${newAudit.consecutive.toLowerCase()}`]))
        };
      }
      return s;
    }));

    showNotification(`Programa y Plan de Auditoría Interna ${newAudit.consecutive} registrado`, 'success');
  };

  const updateInternalAuditProgram = (id: string, updates: Partial<InternalAuditProgram>) => {
    if (blockedByDemo()) return;
    setVerificationGlobalState(prev => ({
      ...prev,
      auditPrograms: prev.auditPrograms.map(a => a.id === id ? { ...a, ...updates } : a)
    }));
    showNotification('Programa de auditoría interna actualizado', 'info');
  };

  const socializeAuditToCopasst = (auditId: string, actRef: string) => {
    if (blockedByDemo()) return;
    const nowStr = new Date().toISOString().substring(0, 10);
    setVerificationGlobalState(prev => ({
      ...prev,
      auditPrograms: prev.auditPrograms.map(a => a.id === auditId ? {
        ...a,
        socializedToCopasstDate: nowStr,
        copasstConsultationActaRef: actRef,
        status: 'SOCIALIZADA_Y_CERRADA'
      } : a)
    }));
    showNotification(`Auditoría socializada formalmente en sesión del COPASST (Acta ${actRef})`, 'success');
  };

  const addAnnualManagementReview = (review: Omit<AnnualManagementReview, 'id'>) => {
    if (blockedByDemo()) return;
    const newReview: AnnualManagementReview = {
      ...review,
      id: `rad-${Date.now()}`
    };
    setVerificationGlobalState(prev => ({
      ...prev,
      managementReviews: [newReview, ...prev.managementReviews]
    }));

    setSstStandards(prev => prev.map(s => {
      if (s.code === '6.1.5') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-revision-direccion-${newReview.consecutive.toLowerCase()}`]))
        };
      }
      return s;
    }));

    showNotification(`Acta oficial de Revisión por la Alta Dirección ${newReview.consecutive} registrada`, 'success');
  };

  const updateAnnualManagementReview = (id: string, updates: Partial<AnnualManagementReview>) => {
    if (blockedByDemo()) return;
    setVerificationGlobalState(prev => ({
      ...prev,
      managementReviews: prev.managementReviews.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
    showNotification('Acta de revisión por la alta dirección actualizada', 'info');
  };

  const signManagementReviewParty = (reviewId: string, party: 'generalManager' | 'sstLeader' | 'copasstPresident') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const hash = `SHA256-RAD-${party.toUpperCase()}-${Date.now()}`;
    setVerificationGlobalState(prev => ({
      ...prev,
      managementReviews: prev.managementReviews.map(r => {
        if (r.id !== reviewId) return r;
        const updatedSigs = { ...r.digitalSignatures };
        updatedSigs[party] = { signed: true, date: nowIso, hash };
        return {
          ...r,
          digitalSignatures: updatedSigs
        };
      })
    }));
    showNotification(`Firma digital de ${party} registrada en el Acta de Revisión Directiva`, 'success');
  };

  const updateVerificationProcedureSection = (id: number, content: string) => {
    if (blockedByDemo()) return;
    setVerificationGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...s, content, isCustomized: true } : s)
      }
    }));
    showNotification(`Sección ${id} del Procedimiento de Verificación actualizada`, 'info');
  };

  const resetVerificationProcedureSectionToDefault = (id: number) => {
    if (blockedByDemo()) return;
    const defaultSec = initialVerificationProcedure.sections.find(s => s.id === id);
    if (!defaultSec) return;
    setVerificationGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.id === id ? { ...defaultSec, isCustomized: false } : s)
      }
    }));
    showNotification(`Sección ${id} restablecida al contenido normativo original`, 'info');
  };

  const approveVerificationProcedure = (role: 'employer' | 'sstLeader' | 'copasstPresident') => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const hash = `SHA256-${role.toUpperCase()}-${Date.now()}-PR-SGSST-VER-001`;

    setVerificationGlobalState(prev => {
      const nextSigs = { ...prev.procedure.digitalSignatures };
      if (role === 'employer') {
        nextSigs.employer = { ...nextSigs.employer, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'sstLeader') {
        nextSigs.sstLeader = { ...nextSigs.sstLeader, signed: true, date: nowIso, signatureHash: hash };
      } else if (role === 'copasstPresident') {
        nextSigs.copasstPresident = { ...nextSigs.copasstPresident, signed: true, date: nowIso, signatureHash: hash };
      }
      return {
        ...prev,
        procedure: {
          ...prev.procedure,
          digitalSignatures: nextSigs
        }
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['6.1.1', '6.1.2', '6.1.3', '6.1.4', '6.1.5'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, 'evi-procedimiento-ver-18sec']))
        };
      }
      return s;
    }));

    showNotification(`Firma digital tripartita de ${role} registrada en el Procedimiento PR-SGSST-VER-001`, 'success');
  };

  const registerVerificationInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PR-SGSST-VER-001';
    const docTitle = 'Procedimiento Oficial para la Medición de Indicadores de Estructura, Proceso y Resultado, Auditoría Interna Anual y Revisión por la Alta Dirección (18 Secciones)';
    const description = 'Procedimiento institucional de 18 secciones conforme al Decreto 1072/15 Arts. 2.2.4.6.19 al 31 y Res. 0312 Estándares 6.1.1 al 6.1.5 con custodia obligatoria a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'VER',
      processId: 'VER',
      processName: 'Verificación del SG-SST',
      typeCode: 'PR',
      documentTypeId: 'PR',
      typeName: 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Ing. Carlos Mendoza Vélez',
      authorName: 'Ing. Carlos Mendoza Vélez',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '003',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Dr. Roberto José Gómez Morales (Representante Legal)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setVerificationGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        archivedTo20YearsRepository: true,
        repositoryRecordId: newDoc.id
      }
    }));

    setSstStandards(prev => prev.map(s => {
      if (['6.1.1', '6.1.2', '6.1.3', '6.1.4', '6.1.5'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento ${docCode} archivado con éxito en el Repositorio Documental a 20 Años (Dec. 1072 Art. 2.2.4.6.13)`, 'success');
  };

  // =========================================================================
  // MEJORAMIENTO DEL SG-SST (Estándares 7.1.1 al 7.1.4 - 10.0% del SG-SST)
  // =========================================================================
  const addImprovementAction = (action: Omit<SstImprovementAction, 'id'>) => {
    const newAction: SstImprovementAction = {
      ...action,
      id: `acpm-${Date.now()}`
    };
    setImprovementGlobalState(prev => ({
      ...prev,
      actions: [newAction, ...prev.actions]
    }));
    showNotification(`Acción ${newAction.code} registrada exitosamente`, 'success');
  };

  const updateImprovementAction = (id: string, updates: Partial<SstImprovementAction>) => {
    setImprovementGlobalState(prev => ({
      ...prev,
      actions: prev.actions.map(a => a.id === id ? { ...a, ...updates } : a)
    }));
    showNotification(`Acción ACPM actualizada correctamente`, 'info');
  };

  const closeImprovementAction = (id: string, notes?: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setImprovementGlobalState(prev => ({
      ...prev,
      actions: prev.actions.map(a => a.id === id ? {
        ...a,
        status: 'CERRADA_PENDIENTE_EFICACIA',
        actualCloseDate: nowIso,
        actionPlan: a.actionPlan.map(p => ({ ...p, status: 'COMPLETADA', completionDate: p.completionDate || nowIso }))
      } : a)
    }));
    showNotification(`Acción ACPM cerrada, programada para verificación de eficacia`, 'success');
  };

  const addArlRecommendation = (rec: Omit<ArlAuthorityRecommendation, 'id'>) => {
    const newRec: ArlAuthorityRecommendation = {
      ...rec,
      id: `rec-${Date.now()}`
    };
    setImprovementGlobalState(prev => ({
      ...prev,
      arlRecommendations: [newRec, ...prev.arlRecommendations]
    }));
    showNotification(`Recomendación ${newRec.code} de ARL registrada`, 'success');
  };

  const updateArlRecommendation = (id: string, updates: Partial<ArlAuthorityRecommendation>) => {
    setImprovementGlobalState(prev => ({
      ...prev,
      arlRecommendations: prev.arlRecommendations.map(r => r.id === id ? { ...r, ...updates } : r)
    }));
    showNotification(`Recomendación técnica de ARL actualizada`, 'info');
  };

  const updateInstitutionalImprovementPlan = (updates: Partial<InstitutionalImprovementPlan>) => {
    setImprovementGlobalState(prev => ({
      ...prev,
      institutionalPlan: { ...prev.institutionalPlan, ...updates }
    }));
    showNotification(`Plan de Mejoramiento Institucional actualizado`, 'info');
  };

  const recordInstitutionalPlanSubmission = (filingNumber: string, arlDocketNumber: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setImprovementGlobalState(prev => ({
      ...prev,
      institutionalPlan: {
        ...prev.institutionalPlan,
        filingNumber,
        filingDate: nowIso,
        arlDocketNumber,
        arlTransmissionDate: nowIso,
        status: 'CONCLUIDO_CONFORME'
      }
    }));
    showNotification(`Plan de Mejoramiento radicado en MinTrabajo (${filingNumber}) y ARL (${arlDocketNumber})`, 'success');
  };

  const recordEfficacyEvaluation = (actionId: string, verdict: 'EFICAZ' | 'NO_EFICAZ', evaluatorName: string, notes: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setImprovementGlobalState(prev => ({
      ...prev,
      actions: prev.actions.map(a => a.id === actionId ? {
        ...a,
        efficacyVerdict: verdict,
        efficacyEvaluationDate: nowIso,
        efficacyEvaluatorName: evaluatorName,
        efficacyNotes: notes,
        status: verdict === 'EFICAZ' ? 'EFICAZ_CERRADA' : 'NO_EFICAZ_REABIERTA',
        recurrenceDetected: verdict === 'NO_EFICAZ'
      } : a)
    }));
    showNotification(
      verdict === 'EFICAZ'
        ? 'Acción evaluada como EFICAZ y cerrada definitivamente'
        : 'Acción declarada NO EFICAZ: Reabierta para nuevo análisis de causa raíz',
      verdict === 'EFICAZ' ? 'success' : 'warning'
    );
  };

  const updateImprovementProcedureSection = (sectionNumber: number, content: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setImprovementGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.sectionNumber === sectionNumber ? {
          ...s,
          content,
          lastUpdated: nowIso
        } : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} del Procedimiento PR-SGSST-MEJ-001 actualizada`, 'success');
  };

  const resetImprovementProcedureSectionToDefault = (sectionNumber: number) => {
    const defaultSec = initialImprovementProcedure.sections.find(s => s.sectionNumber === sectionNumber);
    if (!defaultSec) return;
    setImprovementGlobalState(prev => ({
      ...prev,
      procedure: {
        ...prev.procedure,
        sections: prev.procedure.sections.map(s => s.sectionNumber === sectionNumber ? defaultSec : s)
      }
    }));
    showNotification(`Sección ${sectionNumber} restablecida al contenido normativo original`, 'info');
  };

  const approveImprovementProcedure = (role: 'employer' | 'sstLeader' | 'copasst') => {
    const nowIso = new Date().toISOString();
    setImprovementGlobalState(prev => {
      const proc = { ...prev.procedure };
      if (role === 'employer') {
        proc.employerSignature = { ...proc.employerSignature, signed: true, signedAt: nowIso };
      } else if (role === 'sstLeader') {
        proc.sstLeaderSignature = { ...proc.sstLeaderSignature, signed: true, signedAt: nowIso };
      } else if (role === 'copasst') {
        proc.copasstSignature = { ...proc.copasstSignature, signed: true, signedAt: nowIso };
      }
      return { ...prev, procedure: proc };
    });
    showNotification(`Firma digital tripartita de ${role} registrada en PR-SGSST-MEJ-001`, 'success');
  };

  const registerImprovementInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PR-SGSST-MEJ-001';
    const docTitle = 'Procedimiento Oficial para la Gestión de Acciones Preventivas, Correctivas y de Mejora Continua (ACPM) y No Conformidades';
    const description = 'Procedimiento institucional de 18 secciones conforme al Decreto 1072/15 Art. 2.2.4.6.33, 2.2.4.6.34 y Res. 0312 Estándares 7.1.1 al 7.1.4 con retención legal a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'MEJ',
      processId: 'MEJ',
      processName: 'Mejora Continua y ACPM',
      typeCode: 'PR',
      documentTypeId: 'PR',
      typeName: 'Procedimiento',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Ing. Marcela Rincón Ortiz',
      authorName: 'Ing. Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '003',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 4',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Lic. Fernando Ortiz Salazar (Representante Legal)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (['7.1.1', '7.1.2', '7.1.3', '7.1.4'].includes(s.code)) {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Procedimiento ${docCode} formalizado y archivado a 20 Años en el Repositorio Documental Central`, 'success');
  };

  // -------------------------------------------------------------
  // Plan Anual de Trabajo del SG-SST (Estándar 2.1.4)
  // -------------------------------------------------------------
  const addAnnualPlanActivity = (activity: Omit<AnnualPlanActivityItem, 'id' | 'code' | 'history'>) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const newCount = annualWorkPlanDocument.activities.length + 1;
    const code = `PAT-${String(newCount).padStart(3, '0')}`;
    const newId = `pat-act-${Date.now()}`;

    const newActivity: AnnualPlanActivityItem = {
      ...activity,
      id: newId,
      code,
      history: [
        {
          id: `h-${Date.now()}`,
          date: nowIso,
          user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
          action: 'CREADA',
          detail: `Actividad registrada en el Plan Anual para ${activity.scheduledMonths.length} meses programados`
        }
      ]
    };

    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: [newActivity, ...prev.activities]
    }));
    showNotification(`Actividad ${code} agregada exitosamente al Plan Anual de Trabajo`, 'success');
  };

  const updateAnnualPlanActivity = (id: string, updates: Partial<AnnualPlanActivityItem>) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: prev.activities.map(act => {
        if (act.id !== id) return act;
        const newHistory = [
          {
            id: `h-${Date.now()}`,
            date: nowIso,
            user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
            action: 'EDITADA' as const,
            detail: 'Parámetros de la actividad actualizados en el plan'
          },
          ...act.history
        ];
        return { ...act, ...updates, history: newHistory };
      })
    }));
    showNotification(`Actividad del Plan Anual actualizada`, 'info');
  };

  const duplicateAnnualPlanActivity = (id: string) => {
    const original = annualWorkPlanDocument.activities.find(a => a.id === id);
    if (!original) return;
    const nowIso = new Date().toISOString().substring(0, 10);
    const newCount = annualWorkPlanDocument.activities.length + 1;
    const code = `PAT-${String(newCount).padStart(3, '0')}`;
    const newId = `pat-act-${Date.now()}`;

    const duplicated: AnnualPlanActivityItem = {
      ...original,
      id: newId,
      code,
      title: `${original.title} (Copia)`,
      history: [
        {
          id: `h-${Date.now()}`,
          date: nowIso,
          user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
          action: 'CREADA',
          detail: `Duplicada a partir de la actividad ${original.code}`
        }
      ]
    };

    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: [duplicated, ...prev.activities]
    }));
    showNotification(`Actividad duplicada como ${code}`, 'success');
  };

  const deactivateAnnualPlanActivity = (id: string, reason: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: prev.activities.map(act => {
        if (act.id !== id) return act;
        return {
          ...act,
          isActive: false,
          deactivationReason: reason,
          history: [
            {
              id: `h-${Date.now()}`,
              date: nowIso,
              user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
              action: 'DESACTIVADA',
              detail: `Desactivada con justificación: ${reason}`
            },
            ...act.history
          ]
        };
      })
    }));
    showNotification(`Actividad desactivada con justificación legal registrada`, 'warning');
  };

  const reactivateAnnualPlanActivity = (id: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: prev.activities.map(act => {
        if (act.id !== id) return act;
        return {
          ...act,
          isActive: true,
          deactivationReason: undefined,
          history: [
            {
              id: `h-${Date.now()}`,
              date: nowIso,
              user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
              action: 'REACTIVADA',
              detail: 'Actividad reincorporada al Plan Anual de Trabajo'
            },
            ...act.history
          ]
        };
      })
    }));
    showNotification(`Actividad reactivada en el Plan Anual`, 'success');
  };

  const recordActivityOccurrenceExecution = (activityId: string, month: number, executionData: Partial<MonthScheduleItem>) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: prev.activities.map(act => {
        if (act.id !== activityId) return act;
        const updatedOccurrences = act.monthlyOccurrences.map(occ => {
          if (occ.month !== month) return occ;
          return {
            ...occ,
            ...executionData,
            executionDate: executionData.executionDate || nowIso,
            registeredBy: executionData.registeredBy || 'Ing. Marcela Rincón Ortiz (Líder SG-SST)'
          };
        });

        const statusLabel = executionData.status === 'CUMPLIDA_VERIFICADA' ? 'Cumplida y Verificada' : 'Ejecutada';
        return {
          ...act,
          monthlyOccurrences: updatedOccurrences,
          history: [
            {
              id: `h-${Date.now()}`,
              date: nowIso,
              user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
              action: executionData.status === 'CUMPLIDA_VERIFICADA' ? 'VERIFICADA' : 'EJECUTADA',
              detail: `Mes ${month} registrado como ${statusLabel}. Evidencia: ${executionData.evidenceFileName || 'Registro interno'}`
            },
            ...act.history
          ]
        };
      })
    }));
    showNotification(`Ejecución del mes ${month} registrada exitosamente`, 'success');

    // Sincronizar con el Centro "¿Qué tengo pendiente?"
    if (executionData.status === 'CUMPLIDA_VERIFICADA') {
      setTasks(prev => prev.map(t => {
        if (t.linkedId === activityId || t.linkedId === `pat-act-${activityId.toLowerCase()}` || t.title.toLowerCase().includes(activityId.toLowerCase())) {
          return { ...t, status: 'COMPLETADA' };
        }
        return t;
      }));
    }
  };

  const reprogramActivityOccurrence = (activityId: string, month: number, newDate: string, reason: string) => {
    const nowIso = new Date().toISOString().substring(0, 10);
    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      activities: prev.activities.map(act => {
        if (act.id !== activityId) return act;
        const updatedOccurrences = act.monthlyOccurrences.map(occ => {
          if (occ.month !== month) return occ;
          return {
            ...occ,
            status: 'REPROGRAMADA' as const,
            reprogrammedReason: reason,
            reprogrammedNewDate: newDate
          };
        });

        return {
          ...act,
          monthlyOccurrences: updatedOccurrences,
          history: [
            {
              id: `h-${Date.now()}`,
              date: nowIso,
              user: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
              action: 'REPROGRAMADA',
              detail: `Mes ${month} reprogramado para ${newDate}. Motivo: ${reason}`
            },
            ...act.history
          ]
        };
      })
    }));

    // Sincronizar fecha en tareas pendientes
    if (newDate) {
      setTasks(prev => prev.map(t => {
        if (t.linkedId === activityId || t.linkedId === `pat-act-${activityId.toLowerCase()}` || t.title.toLowerCase().includes(activityId.toLowerCase())) {
          return { ...t, dueDate: newDate };
        }
        return t;
      }));
    }

    showNotification(`Ocurrencia reprogramada para el ${newDate}`, 'warning');
  };

  const approveAnnualWorkPlan = (role: 'sstLeader' | 'copasst' | 'employer') => {
    const nowIso = new Date().toISOString();
    setAnnualWorkPlanDocument(prev => {
      const doc = { ...prev };
      if (role === 'sstLeader') {
        doc.sstLeaderSignature = { ...doc.sstLeaderSignature, signed: true, signedAt: nowIso };
      } else if (role === 'copasst') {
        doc.copasstSignature = { ...doc.copasstSignature, signed: true, signedAt: nowIso };
      } else if (role === 'employer') {
        doc.employerSignature = { ...doc.employerSignature, signed: true, signedAt: nowIso };
      }

      const allSigned = doc.sstLeaderSignature.signed && doc.copasstSignature.signed && doc.employerSignature.signed;
      if (allSigned) {
        doc.status = 'APROBADO_VIGENTE';
      }
      return doc;
    });
    showNotification(`Firma digital de ${role} registrada en el Plan Anual de Trabajo`, 'success');
  };

  const resetAnnualWorkPlanToDefault = () => {
    setAnnualWorkPlanDocument(createDefaultAnnualWorkPlanDocument(2026));
    showNotification(`Plan Anual de Trabajo restablecido al catálogo normativo de 14 categorías`, 'info');
  };

  const registerAnnualPlanInRepository = () => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const docCode = 'PL-SGSST-PAT-2026';
    const docTitle = 'Plan Anual de Trabajo del SG-SST 2026 Firmado con Metas, Recursos y Cronograma';
    const description = 'Documento oficial del Plan Anual de Trabajo 2026 conforme al Decreto 1072/15 Art. 2.2.4.6.8 num 7, 2.2.4.6.12 num 5 y Res. 0312 Estándar 2.1.4 con retención legal a 20 años.';

    const newDoc: ControlledDocument = {
      id: `doc-${docCode.toLowerCase()}-${Date.now()}`,
      code: docCode,
      title: docTitle,
      description,
      system: 'SGSST',
      processCode: 'PLA',
      processId: 'PLA',
      processName: 'Planificación Estratégica del SG-SST',
      typeCode: 'PL',
      documentTypeId: 'PL',
      typeName: 'Plan Anual',
      originModule: 'SST',
      isControlledDocument: true,
      responsibleRole: 'Líder SG-SST',
      responsible: 'Ing. Marcela Rincón Ortiz',
      authorName: 'Ing. Marcela Rincón Ortiz',
      status: 'VIGENTE',
      storageSupport: 'DIGITAL_CLOUD',
      currentVersion: '002',
      versionHistory: [],
      retentionYears: 20,
      retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 1',
      retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13',
      retentionStartEvent: 'FECHA_EMISION',
      isMandatory20Years: true,
      confidentiality: 'INTERNO',
      physicalLocation: 'Bóveda Digital Central SG-SST AGAE / Repositorio 20 Años',
      approvedDate: nowIso,
      approvedAt: nowIso,
      approvedBy: 'Lic. Fernando Ortiz Salazar (Representante Legal)',
      createdDate: nowIso,
      createdAt: nowIso,
      lastUpdatedDate: nowIso,
      updatedAt: nowIso
    };

    setDocumentManagementState(prev => {
      const updated = [newDoc, ...prev.documents];
      return {
        ...prev,
        documents: updated,
        metrics: calculateDocumentMetrics(updated)
      };
    });

    setSstStandards(prev => prev.map(s => {
      if (s.code === '2.1.4') {
        return {
          ...s,
          status: 'CUMPLE',
          evidenceIds: Array.from(new Set([...s.evidenceIds, `evi-${docCode.toLowerCase()}-20y`]))
        };
      }
      return s;
    }));

    showNotification(`Plan Anual ${docCode} formalizado y archivado a 20 Años en el Repositorio Documental Central`, 'success');
  };

  return (
    <AppContext.Provider
      value={{
        // Caracterización Inteligente & Motor de Aplicabilidad
        characterization,
        applicabilityProfile,
        validationDecisions,
        characterizationHistory,
        updateCharacterization,
        applyCharacterizationToPlatform,
        addValidationDecision,
        loadCharacterizationArchetype,
        isCharacterizationWizardOpen,
        setIsCharacterizationWizardOpen,
        activeWizardStep,
        setActiveWizardStep,

        draftSavedAt,
        draftVersion,
        restoredDraftStep,
        saveWizardModules,
        resetCharacterizationDraft,

        // Portal View, Checkout & Email
        portalView,
        setPortalView,
        lastActivationEmail,
        sendActivationEmail,
        isEmailModalOpen,
        setIsEmailModalOpen,
        isCheckoutModalOpen,
        setIsCheckoutModalOpen,

        organization,
        updateOrganization,
        toggleModule,
        activeTab,
        setActiveTab: guardedSetActiveTab,
        sstTargetSubTab,
        setSstTargetSubTab,
        assets,
        addAsset,
        findings,
        addFinding,
        acpmActions,
        updateAcpmStatus,
        addAcpmRootCause,
        attachEvidenceToAcpm,
        uploadAndAttachEvidenceToAcpm,
        detachEvidenceFromAcpm,
        verifyAcpmEfficacy,
        createManualAcpm,
        evidences,
        addEvidence,
        tasks,
        toggleTaskStatus,
        addTask,
        audits,
        updateAuditChecklistItem,
        generateFindingFromAuditItem,
        ghgRecords,
        addGhgRecord,
        pgirsRecords,
        addPgirsRecord,
        pesvVehicles,
        pesvDrivers,
        addPesvVehicle,
        addPesvDriver,

        // Base Maestra de Trabajadores
        workers,
        addWorker,
        updateWorker,
        recordLaborChange,
        addWorkerDocument,
        recordEppDelivery,
        recordTrainingAttendance,
        recordCommitteeAssignment,
        recordOccupationalExam,
        deleteWorker,
        getWorkerById,
        getWorkerByDoc,
        assignWorkerAsSstResponsible,

        sstHazards,
        addSstHazard,
        sstStandards,
        updateStandardStatus,
        attachEvidenceToStandard,
        sstResponsible,
        updateSstResponsible,
        sstBudgetItems,
        addSstBudgetItem,
        updateSstBudgetItem,
        deleteSstBudgetItem,
        sstBudgetState,
        updateSstBudgetApproval,
        flagBudgetItemObservation,
        resolveBudgetItemObservation,
        signBudgetParty,
        addCopasstBudgetReview,
        updateFinancialOfficerConfig,
        currentSimulatedRole,
        setCurrentSimulatedRole,

        // Seguridad Social & PILA
        pilaRecords,
        addPilaRecord,
        deletePilaRecord,

        // COPASST / Vigía de SST
        copasstState,
        setCopasstMechanism,
        updateVigiaProfile,
        addVigiaActuation,
        registerCopasstCandidate,
        castCopasstVote,
        closeCopasstElection,
        setEmployerRepresentatives,
        saveCopasstConformationAct,
        saveCopasstInstallationAct,
        addCopasstMeeting,
        updateCopasstMeeting,
        signMeetingMember,
        signMeetingAllMembers,
        uploadScannedMeetingAct,
        updateCopasstDocumentNotes,
        toggleCopasstCommitmentStatus,
        createCopasstFinding,
        addCopasstTraining,

        // Comité de Convivencia Laboral - CCL (Estándar 1.1.8 - Resolución 3461 de 2025)
        cclState,
        registerCclComplaint,
        updateCclComplaintStage,
        recordCclHearing,
        recordCclDialogueSession,
        addCclCommitment,
        toggleCclCommitmentStatus,
        addCclFollowUp,
        closeCclComplaint,
        registerCclCandidate,
        castCclVote,
        closeCclElection,
        setEmployerCclRepresentatives,
        signCclConfidentiality,
        signCclMeetingMember,
        signCclMeetingAllMembers,
        uploadScannedCclMeetingAct,
        addCclMeeting,
        updateCclMeeting,
        updateCclRegulation,
        updateCclDocumentNotes,
        updateCclProtocol,

        // Capacitación, Formación, Inducción y Aula Virtual (Estándar 1.2 - Dec. 1072 & Res. 0312)
        trainingState,
        addTrainingActivity,
        updateTrainingActivity,
        rescheduleTrainingActivity,
        markTrainingNotExecuted,
        recordTrainingExecution,
        completeVirtualCourseForWorker,
        assignWorkerInduction,
        completeWorkerInduction,
        approveAiTrainingSuggestion,
        discardAiTrainingSuggestion,
        addVirtualCourse,
        updateVirtualCourse,

        // Política y Objetivos del SG-SST (Estándares 2.1.1 y 2.1.2)
        policyObjectivesState,
        updateSstPolicy,
        signSstPolicyLegalRep,
        addSstPolicyRevision,
        addSstObjective,
        updateSstObjective,
        deleteSstObjective,
        addSstObjectiveFollowUp,
        addSstObjectiveDeviation,

        // Evaluación Inicial del SG-SST (Decreto 1072/2015 Art. 2.2.4.6.16 & Estándar 2.1.3)
        initialEvaluationState,
        updateInitialEvaluationItem,
        addInitialEvaluationAction,
        updateInitialEvaluationAction,
        setInitialEvaluationOverallStatus,
        updateInitialEvaluationConclusions,
        finalizeEvaluationSnapshot,
        exportEvaluationActionToAcpm,

        // Archivo y Retención Documental (Decreto 1072/2015 Art. 2.2.4.6.12 & 2.2.4.6.13, Estándar 2.2.1)
        documentManagementState,
        updateControlProcedureSection,
        resetControlProcedureSectionToDefault,
        updateControlProcedureApproval,
        approveDocumentControlProcedure,
        addControlledDocument,
        updateControlledDocument,
        createNewDocumentVersion,
        addExternalDocument,
        addDocumentTypeCatalog,
        addDocumentProcessCatalog,
        updateDocumentTypeCatalog,
        updateDocumentProcessCatalog,

        // Rendición de Cuentas sobre el Desempeño en SST (Estándar 2.3.1, Dec. 1072 Art. 2.2.4.6.8 Num. 3)
        accountabilityState,
        setCurrentAccountabilityPeriod,
        updateAccountabilityReport,
        submitAccountabilityForReview,
        reviewAndFinalizeAccountability,
        generateConsolidatedAccountabilityReport,
        registerAccountabilityReportInRepository,

        // Matriz de Requisitos Legales (Estándar 2.4.1, Dec. 1072 Art. 2.2.4.6.8 Num. 2 y Art. 2.2.4.6.12 Num. 15)
        legalMatrixState,
        updateLegalRequirement,
        addLegalRequirement,
        deleteLegalRequirement,
        evaluateLegalRequirement,
        updateLegalProcedureSection,
        resetLegalProcedureSectionToDefault,
        approveLegalProcedure,
        registerLegalMatrixInRepository,

        // Mecanismos de Comunicación Interna y Externa en SST (Estándar 2.5.1, Dec. 1072 Art. 2.2.4.6.14)
        communicationState,
        addCommunicationItem,
        updateCommunicationItem,
        deleteCommunicationItem,
        addCommunicationStakeholder,
        updateCommunicationStakeholder,
        addCommunicationChannel,
        updateCommunicationChannel,
        createQrReport,
        updateQrReport,
        addQrReportInternalNote,
        generateAcpmFromQrReport,
        updateCommunicationProcedureSection,
        resetCommunicationProcedureSectionToDefault,
        approveCommunicationProcedure,
        addCommunicationEffectivenessEvaluation,
        registerCommunicationInRepository,

        // Adquisiciones, Compras y Contratistas en SST (Estándares 2.6.1 y 2.7.1)
        procurementState,
        addProcurementRequisition,
        updateProcurementRequisition,
        evaluateProcurementConcept,
        verifyPhysicalReception,
        addEppHomologation,
        updateEppHomologation,
        addChemicalEvaluation,
        updateChemicalEvaluation,
        addContractorCompany,
        updateContractorCompany,
        addContractorWorker,
        updateContractorWorker,
        createWorkPermit,
        closeWorkPermit,
        addContractorEvaluation,
        generateAcpmFromContractorEvaluation,
        updateProcurementProcedureSection,
        resetProcurementProcedureSectionToDefault,
        approveProcurementProcedure,
        registerProcurementInRepository,

        // Gestión del Cambio (Estándar 2.8.1, Dec. 1072 Art. 2.2.4.6.26)
        changeManagementRecords,
        changeProcedure,
        addChangeRequest,
        updateChangeStatus,
        addHazardAssessmentToChange,
        registerCopasstConceptToChange,
        addTransitionActionItem,
        toggleTransitionActionItem,
        completePostVerification,
        signChangeRequest,
        generateAcpmFromChange,
        updateChangeProcedureSection,
        resetChangeProcedureSectionToDefault,
        approveChangeProcedure,
        registerChangeInRepository,

        // Gestión de la Salud y Medicina Laboral (Estándares 3.1.1 al 3.1.9, Dec. 1072 Art. 2.2.4.6.24)
        occupationalHealthState,
        addOccupationalExam,
        updateOccupationalExam,
        addProfesiogramItem,
        updateProfesiogramItem,
        transmitProfesiogramToIps,
        addMedicalRestriction,
        updateMedicalRestriction,
        generateAcpmFromRestriction,
        addHealthPromotionSession,
        addHygieneInspection,
        updateHealthProcedureSection,
        resetHealthProcedureSectionToDefault,
        approveHealthProcedure,
        registerHealthInRepository,

        // Registro, Reporte e Investigación de ATEL (Estándares 3.2.1, 3.2.2 y 3.2.3, Dec. 1072 Art. 2.2.4.6.32 y Res. 1401 de 2007)
        atelGlobalState,
        addAtelRecord,
        updateAtelRecord,
        addInvestigationToAtel,
        transmitInvestigationToArl,
        generateAcpmFromAtel,
        updateAtelProcedureSection,
        resetAtelProcedureSectionToDefault,
        approveAtelProcedure,
        registerAtelInRepository,

        // Vigilancia Epidemiológica e Indicadores Mínimos (Estándares 3.3.1 y 3.3.2, Res. 0312 Art. 30)
        epidemiologyGlobalState,
        addAbsenteeismRecord,
        updateAbsenteeismRecord,
        updateMonthlyIndicatorAnalysis,
        generateAcpmFromIndicatorAlert,
        updateEpidemiologyProcedureSection,
        resetEpidemiologyProcedureSectionToDefault,
        approveEpidemiologyProcedure,
        registerEpidemiologyInRepository,

        // Gestión de Peligros, Evaluación de Riesgos, SGA e Higiene (Estándares 4.1.1 al 4.1.4)
        hazardsGlobalState,
        addGtc45Hazard,
        updateGtc45Hazard,
        deleteGtc45Hazard,
        addUnsafeConditionReport,
        updateUnsafeConditionStatus,
        recordMatrixUpdateTrigger,
        addChemicalProduct,
        updateChemicalProduct,
        addHygieneMeasurement,
        updateHygieneMeasurement,
        updateHazardsProcedureSection,
        resetHazardsProcedureSectionToDefault,
        approveHazardsProcedure,
        registerHazardsInRepository,

        // Medidas de Prevención y Control (Estándares 4.2.1 al 4.2.6)
        preventionControlsGlobalState,
        addHierarchyControl,
        updateHierarchyControl,
        addBehaviorObservation,
        addOperationalWorkPermit,
        closeOperationalWorkPermit,
        addSafetyInspection,
        closeSafetyInspection,
        addEquipmentCard,
        updateEquipmentCard,
        addMaintenanceOrder,
        addEppDelivery,
        updatePreventionProcedureSection,
        resetPreventionProcedureSectionToDefault,
        approvePreventionProcedure,
        registerPreventionInRepository,

        // Gestión de Amenazas y Emergencias (Estándares 5.1.1, 5.1.2 y 5.1.3 - 10.0% del SG-SST)
        emergencyManagementGlobalState,
        addThreat,
        updateThreat,
        updateVulnerabilityMatrixItem,
        addPonProcedure,
        updatePonProcedure,
        addEvacuationPlan,
        updateEvacuationPlan,
        addBrigadeMember,
        updateBrigadeMember,
        addBrigadeTraining,
        addEmergencyResource,
        updateEmergencyResource,
        recordEmergencyDrill,
        updateEmergencyProcedureSection,
        resetEmergencyProcedureSectionToDefault,
        approveEmergencyProcedure,
        registerEmergencyInRepository,

        // Verificación del SG-SST (Estándares 6.1.1 al 6.1.5 - 5.0% del SG-SST)
        verificationGlobalState,
        addTechnicalIndicator,
        updateTechnicalIndicator,
        recordIndicatorMeasurement,
        addInternalAuditProgram,
        updateInternalAuditProgram,
        socializeAuditToCopasst,
        addAnnualManagementReview,
        updateAnnualManagementReview,
        signManagementReviewParty,
        updateVerificationProcedureSection,
        resetVerificationProcedureSectionToDefault,
        approveVerificationProcedure,
        registerVerificationInRepository,

        // Mejoramiento del SG-SST (Estándares 7.1.1 al 7.1.4 - 10.0% del SG-SST)
        improvementGlobalState,
        addImprovementAction,
        updateImprovementAction,
        closeImprovementAction,
        addArlRecommendation,
        updateArlRecommendation,
        updateInstitutionalImprovementPlan,
        recordInstitutionalPlanSubmission,
        recordEfficacyEvaluation,
        updateImprovementProcedureSection,
        resetImprovementProcedureSectionToDefault,
        approveImprovementProcedure,
        registerImprovementInRepository,

        // Plan Anual de Trabajo del SG-SST (Estándar 2.1.4)
        annualWorkPlanDocument,
        annualPlanMetrics,
        addAnnualPlanActivity,
        updateAnnualPlanActivity,
        duplicateAnnualPlanActivity,
        deactivateAnnualPlanActivity,
        reactivateAnnualPlanActivity,
        recordActivityOccurrenceExecution,
        reprogramActivityOccurrence,
        approveAnnualWorkPlan,
        resetAnnualWorkPlanToDefault,
        registerAnnualPlanInRepository,

        searchQuery,
        setSearchQuery,
        notification,
        showNotification
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
