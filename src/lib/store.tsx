'use client';

import { useAuth, getProvisionedAccounts } from './auth';
import { authHeaders } from './auth-token';
import {
  starkingOrganization,
  starkingMasterWorkers,
  starkingSstResponsible,
  starkingCompanyCharacterization,
  isStarkingAccount,
  STARKING_NAME,
  STARKING_NIT,
  STARKING_LEADER_NAME
} from './starking-data';
import {
  clearDraft,
  loadDraft,
  loadDraftForNewCompanyWizard,
  saveDraft,
  loadTenantCharacterization,
  saveTenantCharacterization,
  loadTenantDatabase,
  saveTenantDatabase,
  normalizeNitKey,
  legacyNitKey,
  getSessionTenantKey,
  resolveTenantSaveKey
} from './characterization-draft';
import { getPlanLimits, hasEnvironmentalCore, huellaCarbonoEnPlan, isTabOutsidePlan, MODULE_LABELS, planName, tabModuleLabel } from './plan-rules';
import type { ServiceModality, ServiceOptionId } from './pricing-calculator';
import React, { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { getTabLabel, NavigationHistoryEntry } from './navigation-utils';
import {
  Organization,
  Site,
  Process,
  SharedAsset,
  Finding,
  FindingTreatmentType,
  FindingImmediateCorrection,
  AcpmAction,
  AcpmWhysAnalysis,
  AcpmIshikawaAnalysis,
  Evidence,
  EvidenceCategory,
  EvidenceEntityLink,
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
  ArchivedBudgetVersion,
  BudgetApprovalHistory,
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
  SstObjectivesDocumentMeta,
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
  AtelEventType,
  AtelSeverity,
  InvestigationRes1401Details,
  EpidemiologyGlobalState,
  AbsenteeismMedicalRecord,
  MonthlyIndicatorValue,
  MinIndicatorType,
  EpidemiologicalSurveillanceProgram,
  PveProgramActivity,
  PveEvolutionRecord
} from '@/types';
import { initialPilaRecords } from './mock-pila-data';
import { initialCopasstGlobalState } from './copasst-mock-data';
import { createCleanCopasstState, buildStableCopasstToken } from './copasst-clean-state';
import type { CopasstHybridDocument, CopasstUploadedProcessDoc } from '@/types/copasst';
import type { CopasstDocumentCustomContent, CopasstDocumentSignature } from '@/types/copasst';
import { initialCclGlobalState } from './ccl-mock-data';
import { INITIAL_TRAINING_STATE } from './training-mock-data';
import { INITIAL_SST_POLICY, INITIAL_SST_OBJECTIVES } from './policy-objectives-mock';
import { INITIAL_EVALUATION_STATE, INITIAL_EVALUATION_ITEMS_DATA, calculateInitialEvaluationMetrics } from './initial-evaluation-mock';
import {
  ManagerialApprovalRecord,
  ManagerialApproverConfig,
  ApprovalModuleType
} from '@/types/managerial-approvals';
import {
  INITIAL_MANAGERIAL_APPROVALS,
  INITIAL_MANAGERIAL_APPROVER_CONFIG
} from './managerial-approvals-mock';
import {
  INITIAL_DOCUMENT_MANAGEMENT_STATE,
  generateNextDocumentCode,
  calculateDocumentMetrics,
  DEFAULT_CONTROL_PROCEDURE,
  createCleanInstitutionalDocuments
} from './document-management-mock';
import {
  INITIAL_ACCOUNTABILITY_STATE,
  calculateWorkerPatMetrics,
  generateAccountabilityDocCode,
  generateDefaultActivitiesForWorker,
  DEFAULT_PAT_ACTIVITIES,
  generateRoleChecklistForWorker,
  calculateChecklistMetrics
} from './accountability-mock';
import {
  INITIAL_LEGAL_MATRIX_STATE,
  DEFAULT_LEGAL_REQUIREMENTS,
  calculateLegalMatrixMetrics,
  DEFAULT_LEGAL_PROCEDURE
} from './legal-matrix-mock';
import {
  initialCommunicationState,
  calculateCommunicationMetrics
} from './communication-mock';
import { getPublicQrReports, savePublicQrReport, resolveCurrentTenantId } from './qr-reports-storage';
import {
  safeSetLocalStorageItem,
  fetchPublicAulaState,
  confirmAulaPendingResults,
  pushTenantCloudState,
  fetchTenantCloudStateWithLegacy,
  stripServerMetadata,
  type LegacyTenantCandidate,
  type AulaPendingResult
} from './cloud-tenant-sync';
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
  IndustrialHygieneMeasurement,
  Gtc45ResidualEvaluation
} from '@/types/hazards-identification';
import {
  initialGtc45Hazards,
  initialUnsafeReports,
  initialRevisionLogs,
  initialChemicalProducts,
  initialHygieneMeasurements,
  initialHazardsProcedure,
  calculateGtc45Risk,
  buildSuggestedProcessesFromCharacterization,
  generateSuggestedHazardsForCharacterization,
  validateIpevrConfigurationReadiness
} from './hazards-identification-mock';
import {
  HierarchyControlApplication,
  BehaviorObservation,
  SafeWorkProcedure,
  SafeWorkProcedureDissemination,
  SstHighRiskWorkPermit,
  PeriodicSafetyInspection,
  EquipmentAssetCard,
  MaintenanceWorkOrder,
  EppMatrixDefinition,
  SmartRoleEppMatrix,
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
  EmergencyManagementGlobalState,
  EmergencyDirectoryContact,
  EmergencyPlanDocument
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
  AnnualPlanCalculatedMetrics,
  AnnualPlanCategory,
  LinkedModuleReference,
  LinkToAnnualPlanConfig
} from '@/types/annual-work-plan';
import {
  createDefaultAnnualWorkPlanDocument,
  calculateAnnualPlanMetrics,
  generateMonthlyOccurrences,
  generateOccurrencesForPeriodicity,
  formatPeriodicityLabel,
  MONTH_NAMES
} from './annual-work-plan-mock';
import { resolvePatCategoryAndModule } from './pat-resolver';
import {
  isMockDemoWorker,
  isMockDemoHazardItem,
  isMockDemoUnsafeReport,
  isMockDemoRevisionLog,
  isMockDemoChemicalProduct,
  isMockDemoHygieneItem,
  isMockAndinaProcessesList
} from './store-utils/demo-filters';
import { deduplicateWorkers } from './store-utils/workers';
import { createCleanClientSstResponsible, sanitizeClientSstResponsible } from './store-utils/sst-responsible';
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
  initialSstBudgetState,
  getApplicableStandardsForCategory,
  getStandardDisplayInfo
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
  determineSstCategory,
  withDerivedValues,
  calculatePesvLevel,
  evaluateApplicability,
  detectCharacterizationDiffs
} from './applicability-engine';
import { syncInspectionRecordsToCoreState, syncInspectionsWithServer, getStoredInspectionRecords, INSPECTION_RECORDS_KEY } from './inspections-storage';
import { AGENDA_STORAGE_KEY } from './user-agenda-storage';

const SEED_VIRTUAL_COURSE_IDS = new Set([
  'CUR-IND-001',
  'CUR-BIO-001',
  'CUR-PESV-001',
  'CUR-EXT-001',
  'CUR-PSICO-001'
]);

function stripSeedVirtualCourses(courses?: VirtualCourse[]): VirtualCourse[] {
  return Array.isArray(courses)
    ? courses.filter(c => c && !SEED_VIRTUAL_COURSE_IDS.has(c.id) && !SEED_VIRTUAL_COURSE_IDS.has(c.code))
    : [];
}

/**
 * Convierte un reporte móvil QR / Reportes Centrales a la estructura UnsafeConditionReport
 * para gestión formal y trazabilidad en la Matriz IPEVR (Estándar 4.1.2)
 */
export function mapQrReportToUnsafeCondition(targetReport: SstQrReport): UnsafeConditionReport {
  const isHighSeverity = targetReport.priority === 'CRITICA_INMEDIATA' || targetReport.priority === 'ALTA';
  const isMedSeverity = targetReport.priority === 'MEDIA';
  const nowStr = new Date().toISOString().substring(0, 10);
  const repDate = targetReport.reportDate ? targetReport.reportDate.split(' ')[0] : nowStr;

  const reportType: UnsafeConditionReport['reportType'] =
    targetReport.reportType === 'ACTO_INSEGURO' ? 'ACTO_INSEGURO' :
      targetReport.reportType === 'INCIDENTE_TRABAJO' ? 'INCIDENTE_SIN_LESION' :
        targetReport.reportType === 'PROPUESTA_MEJORA' ? 'SUGERENCIA_PREVENTIVA' : 'CONDICION_INSEGURA';

  const status: UnsafeConditionReport['status'] =
    targetReport.status === 'CERRADO' ? 'CERRADO_EFECTIVO' :
      (targetReport.linkedHazardId || targetReport.linkedHazardCode || targetReport.linkedIpevrStatus === 'VINCULADO_EXISTENTE' || targetReport.linkedIpevrStatus === 'NUEVO_PELIGRO_SOLICITADO')
        ? 'EN_INTERVENCION'
        : 'EN_REVISION_COPASST';

  return {
    id: targetReport.id,
    consecutive: targetReport.consecutive,
    reportDate: repDate,
    reportedBy: targetReport.isAnonymous ? 'Colaborador Anónimo (QR)' : (targetReport.reporterName || 'Colaborador'),
    reporterRole: targetReport.reporterRole || 'Personal Operativo / Visitante',
    reporterDocId: 'S/I (Reporte Móvil)',
    locationArea: `${targetReport.siteName ? targetReport.siteName + ' - ' : ''}${targetReport.location || 'Área General'}`,
    reportType,
    hazardClassification: 'CONDICIONES_SEGURIDAD',
    description: targetReport.description,
    potentialConsequence: targetReport.immediateActionTaken
      ? `Acción inmediata: ${targetReport.immediateActionTaken}. Requiere control y revisión en matriz IPEVR.`
      : 'Reporte canalizado desde módulo de Reportes para revisión y control en Matriz IPEVR.',
    severity: isHighSeverity ? 'ALTA' : isMedSeverity ? 'MEDIA' : 'BAJA',
    photoUrl: targetReport.evidencePhotoUrl,
    status,
    copasstConcept: targetReport.closureJustification || (targetReport.internalNotes?.find(n => n.comment?.includes('IPEVR'))?.comment) || 'Reporte canalizado desde módulo de Reportes para gestión en Matriz IPEVR (GTC 45).',
    linkedAcpmId: targetReport.linkedAcpmCode || targetReport.linkedAcpmId,
    qrReportId: targetReport.id,
    linkedHazardId: targetReport.linkedHazardId,
    linkedHazardCode: targetReport.linkedHazardCode,
    linkedHazardDescription: targetReport.linkedHazardDescription,
    ipevrActionType: targetReport.linkedIpevrStatus === 'NUEVO_PELIGRO_SOLICITADO' ? 'NUEVO_PELIGRO_SOLICITADO' : targetReport.linkedHazardId ? 'VINCULADO_EXISTENTE' : undefined,
    closureAnalysis: targetReport.closureJustification,
    closureEvidenceUrl: targetReport.closureEvidenceUrl,
    closureVerifiedBy: targetReport.closureVerifiedBy,
    closedDate: targetReport.closedAt ? targetReport.closedAt.split(' ')[0] : undefined
  };
}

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
  applyCharacterizationToPlatform: (selectedModules: ModuleType[], customChar?: CompanyCharacterization) => void;
  isCleanClientEnvironment: boolean;
  setIsCleanClientEnvironment: (isClean: boolean) => void;
  resetToCleanClientEnvironment: (
    customChar?: Partial<CompanyCharacterization>,
    modules?: ModuleType[],
    portalUser?: any,
    options?: { syncToCloud?: boolean; silent?: boolean }
  ) => void;
  loadDemoEnvironment: () => void;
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
  setPortalView: (view: PortalView, updateHistory?: boolean) => void;

  // Checkout & Correo de Activación con Credenciales
  lastActivationEmail: ActivationEmailData | null;
  sendActivationEmail: (data: ActivationEmailData) => void;
  isEmailModalOpen: boolean;
  setIsEmailModalOpen: (open: boolean) => void;
  isCheckoutModalOpen: boolean;
  setIsCheckoutModalOpen: (open: boolean) => void;
  quoteState: {
    serviceModality: ServiceModality;
    selectedModules: ModuleType[];
    outsourcedSystems: ServiceOptionId[];
    billingCycle: 'MENSUAL' | 'ANUAL';
    characterizationSnapshot?: CompanyCharacterization;
  };
  updateQuoteState: (updates: Partial<{
    serviceModality: ServiceModality;
    selectedModules: ModuleType[];
    outsourcedSystems: ServiceOptionId[];
    billingCycle: 'MENSUAL' | 'ANUAL';
    characterizationSnapshot?: CompanyCharacterization;
  }>) => void;

  // Organization
  organization: Organization;
  updateOrganization: (org: Partial<Organization>) => void;
  addOrganizationSite: (site: Omit<Site, 'id'>) => void;
  updateOrganizationSite: (siteId: string, updates: Partial<Site>) => void;
  deleteOrganizationSite: (siteId: string) => void;
  addOrganizationProcess: (process: Omit<Process, 'id'>) => Process;
  updateOrganizationProcess: (processId: string, updates: Partial<Process>) => void;
  deleteOrganizationProcess: (processId: string) => void;
  resetOrganizationProcesses: (processes: Process[]) => void;
  addOrganizationArea: (areaName: string) => void;
  deleteOrganizationArea: (areaName: string) => void;
  updateOrganizationArea: (oldName: string, newName: string) => void;
  toggleModule: (module: ModuleType) => void;

  // Navigation & Historial Global Interno
  activeTab: string;
  setActiveTab: (tab: string) => void;
  sstTargetSubTab: string | null;
  setSstTargetSubTab: (subTab: string | null) => void;
  navigationHistory: NavigationHistoryEntry[];
  canGoBack: boolean;
  navigateBack: () => void;
  navigateHome: () => void;
  previousViewLabel: string | null;

  // Cambios sin Guardar & Modal de Salida
  hasUnsavedChanges: boolean;
  setHasUnsavedChanges: (dirty: boolean) => void;
  registerUnsavedChanges: (key: string, isDirty: boolean) => void;
  unregisterUnsavedChanges: (key: string) => void;
  isExitConfirmOpen: boolean;
  pendingExitAction: (() => void) | null;
  confirmExitMessage: string;
  confirmDiscardAndExit: () => void;
  cancelExit: () => void;
  requestNavigationWithConfirm: (action: () => void, customMsg?: string) => void;

  // Modals & Popups Registry
  openModalsCount: number;
  registerModal: (id: string, closeFn: () => void, label?: string) => () => void;
  closeTopModal: () => boolean;

  // Shared Assets (Principio: Un dato -> Múltiples usos)
  assets: SharedAsset[];
  addAsset: (asset: Omit<SharedAsset, 'id'>) => void;
  updateAsset: (assetId: string, updates: Partial<SharedAsset>) => void;
  recordAssetInspection: (assetId: string, inspectionData: Omit<PeriodicSafetyInspection, 'id' | 'consecutive'> & { id?: string; consecutive?: string }) => PeriodicSafetyInspection;
  createMaintenanceOrderForAsset: (assetId: string, orderData: Omit<MaintenanceWorkOrder, 'id' | 'orderNumber' | 'creationDate'>, options?: { patConfig?: LinkToAnnualPlanConfig; syncToAgenda?: boolean }) => MaintenanceWorkOrder;
  attachEvidenceToMaintenanceOrder: (orderId: string, evidenceData: { evidenceUrl: string; evidenceName?: string; evidenceType?: 'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO'; evidenceNotes?: string }) => void;

  // Findings (Motor Central de Hallazgos)
  findings: Finding[];
  addFinding: (finding: Omit<Finding, 'id' | 'code' | 'createdAt'>, sendDirectToAcpm?: boolean) => string;
  triageFinding: (
    findingId: string,
    treatment: 'CORRECCION_INMEDIATA' | 'CREAR_ACPM' | 'DESCARTAR',
    payload: {
      immediateActionDescription?: string;
      immediateResponsible?: string;
      immediateEvidenceNotes?: string;
      actionType?: 'CORRECTIVA' | 'PREVENTIVA' | 'MEJORA';
      acpmTitle?: string;
      priority?: 'ALTA' | 'MEDIA' | 'BAJA';
      responsibleName?: string;
      responsibleEmail?: string;
      dueDate?: string;
      allocatedBudget?: number;
      causeAnalysisMethod?: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO';
      immediateAction?: string;
      correctiveAction?: string;
      dismissalReason?: string;
    }
  ) => void;

  // ACPM (Matriz Central ACPM)
  acpmActions: AcpmAction[];
  updateAcpmStatus: (id: string, newStatus: AcpmStatus, comment?: string) => void;
  addAcpmRootCause: (id: string, method: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS', causes: string[]) => void;
  saveAcpmCauseAnalysis: (
    id: string,
    method: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO',
    causes: string[],
    whysAnalysis?: AcpmWhysAnalysis,
    options?: {
      advanceStatus?: boolean;
      customComment?: string;
      isAiAssisted?: boolean;
      authorName?: string;
      correctiveAction?: string;
      immediateAction?: string;
      title?: string;
      silent?: boolean;
    }
  ) => void;
  attachEvidenceToAcpm: (acpmId: string, evidenceId: string, category?: EvidenceCategory) => void;
  uploadAndAttachEvidenceToAcpm: (acpmId: string, evidenceData: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'> & { evidenceCategory?: EvidenceCategory }) => Evidence;
  detachEvidenceFromAcpm: (acpmId: string, evidenceId: string) => void;
  verifyAcpmEfficacy: (
    acpmId: string,
    result: 'EFICAZ' | 'NO_EFICAZ',
    notes: string,
    verifierName: string,
    verificationMethod?: string,
    updatedCauseAnalysis?: {
      method?: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO';
      causes?: string[];
      whysAnalysis?: AcpmWhysAnalysis;
      ishikawaAnalysis?: AcpmIshikawaAnalysis;
      correctiveAction?: string;
      immediateAction?: string;
    },
    efficacyCriterion?: string
  ) => void;
  reopenAcpmAction: (id: string, reason: string, reopenerName: string) => void;
  advanceAcpmStage: (id: string, newStage: 'ANALISIS' | 'PLAN_ACCION' | 'EJECUCION' | 'VERIFICACION' | 'CIERRE', comment?: string) => void;
  validateAcpmCauses: (id: string, validatorName: string, roleOrLicense?: string) => void;
  saveAcpmIshikawaAnalysis: (id: string, ishikawa: AcpmIshikawaAnalysis, options?: { authorName?: string; isAiAssisted?: boolean; isValidated?: boolean; advanceStatus?: boolean; correctiveAction?: string; immediateAction?: string }) => void;
  updateAcpmDates: (id: string, dates: { openDate?: string; executionDate?: string; dueDate?: string }, reason?: string) => void;
  createManualAcpm: (action: Omit<AcpmAction, 'id' | 'code' | 'history'>) => void;

  // Evidences (Motor Polimórfico Central)
  evidences: Evidence[];
  addEvidence: (evidence: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'>) => Evidence;
  validateEvidence: (evidenceId: string, validatedBy: string, status?: 'VALIDADO' | 'RECIBIDO') => void;
  linkEvidenceToEntity: (evidenceId: string, link: EvidenceEntityLink) => void;

  // Tasks (Centro "¿Qué tengo pendiente?")
  tasks: Task[];
  toggleTaskStatus: (taskId: string) => void;
  addTask: (task: Omit<Task, 'id'>) => Task;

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
  reopenBudgetApproval: (reason: string, role?: SimulatedRole, userName?: string) => void;
  createNewBudgetVersion: (reason?: string, userName?: string) => void;
  toggleRequiresFinancialReview: (requires: boolean) => void;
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
  bulkAddWorkers: (
    workersData: Array<Omit<MasterWorker, 'id' | 'createdAt' | 'updatedAt' | 'auditTrail' | 'laborHistory'> & { initialLaborNotes?: string }>,
    userName?: string
  ) => { createdCount: number; createdWorkers: MasterWorker[]; skippedCount: number };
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
  purgeWorkers: () => void;
  getWorkerById: (id: string) => MasterWorker | undefined;
  getWorkerByDoc: (docNumber: string) => MasterWorker | undefined;
  assignWorkerAsSstResponsible: (workerId: string) => void;

  // Seguridad Social & Planillas PILA (Estándares 1.1.4 y 1.1.5)
  pilaRecords: PilaPayrollRecord[];
  addPilaRecord: (record: Omit<PilaPayrollRecord, 'id' | 'uploadedAt'>) => PilaPayrollRecord;
  deletePilaRecord: (id: string) => void;

  // COPASST / Vigía de SST (Estándares 1.1.6 y 1.1.7 - Dec. 1072 / Res. 0312 / Res. 2013)
  copasstState: CopasstGlobalState;
  copasstSyncStatus: { status: 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'; lastSavedAt?: string; error?: string };
  updateCopasstProcessConfig: (updates: { periodStart?: string; periodEnd?: string; periodYears?: number; convocationDate?: string; nominationStartDate?: string; nominationEndDate?: string; candidatesPublicationDate?: string; votingStartDate?: string; votingEndDate?: string; scrutinyDate?: string; nominationsClosed?: boolean; isVotingOpen?: boolean }) => void;
  registerCopasstCandidateFromServer: (pub: any) => void;
  saveCopasstHybridDocument: (doc: CopasstHybridDocument) => void;
  deleteCopasstHybridDocument: (docId: string) => void;
  addCopasstUploadedDocument: (doc: CopasstUploadedProcessDoc) => void;
  removeCopasstUploadedDocument: (docId: string) => void;
  setCopasstMechanism: (mechanism: CopasstMechanismType) => void;
  updateVigiaProfile: (profile: Partial<VigiaProfile>) => void;
  addVigiaActuation: (actuation: Omit<VigiaActuation, 'id' | 'registeredBy'>) => void;
  registerCopasstCandidate: (workerId: string, proposalBrief?: string) => void;
  castCopasstVote: (voterDocNumber: string, candidateId: string) => { success: boolean; message: string };
  closeCopasstElection: () => void;
  reopenCopasstNominations: () => void;
  syncCopasstVotesFromServer: (payload: {
    voteCounts?: Record<string, number>;
    voteCountsByWorkerId?: Record<string, number>;
    blankVotes?: number;
    voterAuditLog?: Array<{ voterDocNumber: string; votedAt: string; receiptCode?: string }>;
  }) => void;
  setEmployerRepresentatives: (principalWorkerId: string, suplenteWorkerId?: string) => void;
  saveCopasstConformationAct: (actNumber: string, actDate: string) => void;
  saveCopasstInstallationAct: (presidentWorkerId: string, secretaryWorkerId: string, date: string) => void;
  addCopasstMeeting: (meeting: Omit<CopasstMeeting, 'id' | 'actaCode'>) => CopasstMeeting;
  updateCopasstMeeting: (meetingId: string, updatedData: Partial<CopasstMeeting>) => void;
  signMeetingMember: (meetingId: string, workerId: string, signatureDataUrl?: string) => void;
  signMeetingAllMembers: (meetingId: string) => void;
  uploadScannedMeetingAct: (meetingId: string, fileData: { fileName: string; fileBase64: string; fileSize: string }) => void;
  updateCopasstDocumentNotes: (docType: 'CONFORMATION' | 'INSTALLATION' | 'ELECTION' | 'VIGIA', notes: string) => void;
  updateCopasstDocumentContent: (docKey: string, content: CopasstDocumentCustomContent) => void;
  saveCopasstDocumentSignature: (docKey: string, signature: Omit<CopasstDocumentSignature, 'id' | 'signedAt' | 'signatureToken'>) => void;
  removeCopasstDocumentSignature: (docKey: string, workerId: string) => void;
  toggleCopasstCommitmentStatus: (commitmentId: string, newStatus: CopasstMeetingCommitment['status']) => void;
  createCopasstFinding: (finding: Omit<CopasstFindingItem, 'id' | 'status' | 'sentToAcpm'>, sendDirectToAcpm?: boolean) => void;
  addCopasstTraining: (training: Omit<CopasstTrainingCourse, 'id'>) => void;

  // Comité de Convivencia Laboral - CCL (Estándar 1.1.8 - Resolución 3461 de 2025)
  cclState: CclGlobalState;
  cclSyncStatus: { status: 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'; lastSavedAt?: string; error?: string };
  updateCclProcessConfig: (config: {
    periodStart?: string;
    periodEnd?: string;
    convocationDate?: string;
    nominationStartDate?: string;
    nominationEndDate?: string;
    votingStartDate?: string;
    votingEndDate?: string;
    scrutinyDate?: string;
  }) => void;
  saveCclHybridDocument: (doc: CopasstHybridDocument) => void;
  deleteCclHybridDocument: (docId: string) => void;
  addCclUploadedDocument: (doc: CopasstUploadedProcessDoc) => void;
  removeCclUploadedDocument: (docId: string) => void;
  createCclFinding: (finding: {
    date: string;
    area: string;
    description: string;
    riskLevel: 'BAJO' | 'MEDIO' | 'ALTO';
    correctiveAction: string;
    responsibleName: string;
    dueDate: string;
  }) => void;
  addCclTraining: (training: {
    date: string;
    topic: string;
    hours: number;
    attendeesCount: number;
    instructor: string;
    evidenceFileName?: string;
  }) => void;
  addCclActuation: (actuation: {
    date: string;
    description: string;
    responsibleName: string;
    evidenceNotes?: string;
  }) => void;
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
  reopenCclNominations: () => void;
  openCclVoting: () => void;
  syncCclVotesFromServer: (payload: {
    voteCounts?: Record<string, number>;
    voteCountsByWorkerId?: Record<string, number>;
    blankVotes?: number;
    voterAuditLog?: Array<{ voterDocNumber: string; votedAt: string; receiptCode?: string }>;
  }) => void;
  setEmployerCclRepresentatives: (principalWorkerId: string, alternateWorkerId: string) => void;
  signCclConfidentiality: (workerId: string) => void;
  signCclMeetingMember: (meetingId: string, workerId: string, signatureDataUrl?: string) => void;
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
      evidenceFileUrls?: string[];
      evidenceFileType?: 'LISTA_FISICA_FIRMADA' | 'CAPTURA_REUNION_VIRTUAL' | 'REPORTE_ASISTENCIA_DIGITAL' | 'OTRO';
      observations?: string;
    }
  ) => void;
  completeVirtualCourseForWorker: (data: {
    courseId: string;
    workerDocNumber: string;
    workerName: string;
    scorePercentage: number;
    answers: Record<string, number>;
    inductionId?: string;
    tenantNit?: string;
    /** Resultado ya calificado por el servidor (Aula Virtual pública): usar su código y fecha */
    certificateCode?: string;
    issueDate?: string;
    /** Sin notificación por cada resultado (al incorporar varios pendientes) */
    silent?: boolean;
  }) => { success: boolean; certificate?: VirtualCertificate; message: string };
  assignWorkerInduction: (
    workerId: string,
    type: 'INDUCCION' | 'REINDUCCION',
    dueDate: string,
    modality?: 'AULA_VIRTUAL' | 'PRESENCIAL',
    linkedVirtualCourseId?: string
  ) => InductionPackage | null | void;
  completeWorkerInduction: (inductionId: string, score: number, evaluatorName: string, evidenceFileName?: string) => void;
  deleteWorkerInduction: (inductionId: string) => void;
  approveAiTrainingSuggestion: (suggestionId: string, scheduledMonth: number, scheduledDate: string) => void;
  discardAiTrainingSuggestion: (suggestionId: string) => void;
  addVirtualCourse: (course: Omit<VirtualCourse, 'id' | 'code' | 'version' | 'publicEnrollmentUrlToken'>) => VirtualCourse;
  updateVirtualCourse: (courseId: string, updates: Partial<VirtualCourse>) => void;
  deleteVirtualCourse: (courseId: string) => void;
  adminVirtualCourses: VirtualCourse[];

  // Política y Objetivos del SG-SST (Estándares 2.1.1 y 2.1.2 - Dec. 1072 & Res. 0312)
  policyObjectivesState: SstPolicyObjectivesState;
  updateSstPolicy: (policyUpdates: Partial<SstPolicyDocument>) => void;
  signSstPolicyLegalRep: () => void;
  addSstPolicyRevision: (revision: Omit<SstPolicyRevisionRecord, 'id'>) => void;
  addSstObjective: (objectiveData: Omit<SstObjectiveItem, 'id' | 'createdAt' | 'updatedAt' | 'followUps' | 'deviations'>) => SstObjectiveItem;
  updateSstObjective: (id: string, updates: Partial<SstObjectiveItem>) => void;
  updateObjectivesDocMeta: (updates: Partial<SstObjectivesDocumentMeta>) => void;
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
  reopenInitialEvaluation: (reason?: string) => void;

  // Aprobaciones Gerenciales Transversales (Decreto 1072 Art. 2.2.4.6.16 & 2.2.4.6.8)
  managerialApprovals: ManagerialApprovalRecord[];
  managerialApproverConfig: ManagerialApproverConfig;
  updateManagerialApproverConfig: (config: Partial<ManagerialApproverConfig>) => void;
  sendEvaluationToManagerialApproval: (notes?: string, customApproverName?: string, customApproverRole?: string) => void;
  decideManagerialApproval: (approvalId: string, decision: 'APROBAR' | 'DEVOLVER', observations: string, approverName?: string, approverRole?: string) => void;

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
  addControlledDocument: (doc: Omit<ControlledDocument, 'id' | 'code' | 'currentVersion' | 'versionHistory' | 'createdAt' | 'updatedAt'> & { customConsecutive?: number; customCode?: string }) => ControlledDocument;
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
  syncWorkersToAccountability: (silent?: boolean) => number;
  attachEvidenceToAccountabilityActivity: (activityId: string, fileName: string, evidenceTitle?: string, uploadedBy?: string) => void;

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
  addQrReportInternalNote: (reportId: string, noteText: string, author?: string, reportSnapshot?: SstQrReport) => void;
  closeQrReport: (
    reportId: string,
    closureData: { justification: string; verifiedBy: string; evidenceUrl?: string },
    reportSnapshot?: SstQrReport
  ) => void;
  generateAcpmFromQrReport: (reportId: string, acpmData: {
    title: string;
    immediateAction: string;
    correctiveAction: string;
    responsibleName: string;
    responsibleEmail: string;
    dueDate: string;
    priority: 'ALTA' | 'MEDIA' | 'BAJA';
    rootCauses?: string[];
  }, reportSnapshot?: SstQrReport) => string;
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
  approveProcurementProcedure: (approverName: string, options?: { newVersion?: string; responsibleName?: string; changeReason?: string }) => void;
  registerProcurementInRepository: (type: 'PROCEDIMIENTO' | 'MANUAL_CONTRATISTAS' | 'EVALUACION_PERIODO') => void;

  // Gestión del Cambio (Estándar 2.8.1, Dec. 1072 Art. 2.2.4.6.26)
  changeManagementRecords: ChangeManagementRecord[];
  changeProcedure: ChangeProcedure18Sections;
  addChangeRequest: (
    request: Omit<ChangeManagementRecord, 'id' | 'code' | 'status' | 'hazardAssessments' | 'transitionPlan' | 'signatures' | 'retentionYears'> & {
      status?: ChangeStatus;
      hazardAssessments?: PreChangeHazardAssessment[];
      transitionPlan?: TransitionActionItem[];
    }
  ) => void;
  updateChangeStatus: (id: string, newStatus: ChangeStatus) => void;
  updateChangeRecord: (id: string, updates: Partial<ChangeManagementRecord>) => void;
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
  addOccupationalExam: (exam: Omit<OccupationalMedicalExamRecord, 'id' | 'status'>) => OccupationalMedicalExamRecord;
  updateOccupationalExam: (id: string, updates: Partial<OccupationalMedicalExamRecord>) => void;
  updateHealthDiagnostic: (updates: Partial<OccupationalHealthState['diagnostic']>) => void;
  updateHealthCustody: (updates: Partial<OccupationalHealthState['custody']>) => void;
  addProfesiogramItem: (item: Omit<ProfesiogramItem, 'id'>) => void;
  updateProfesiogramItem: (id: string, updates: Partial<ProfesiogramItem>) => void;
  transmitProfesiogramToIps: (id: string) => void;
  addMedicalRestriction: (res: Omit<MedicalRestrictionCase, 'id'>) => void;
  updateMedicalRestriction: (id: string, updates: Partial<MedicalRestrictionCase>) => void;
  generateAcpmFromRestriction: (restrictionId: string, description: string, responsibleName: string, dueDate: string) => string;
  addHealthPromotionSession: (programId: string, participants: number) => void;
  addPreventiveHealthActivity: (act: Omit<NonNullable<OccupationalHealthState['preventiveActivities']>[number], 'id'>) => void;
  updatePreventiveHealthActivity: (id: string, updates: Partial<NonNullable<OccupationalHealthState['preventiveActivities']>[number]>) => void;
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
  promoteQrReportToAtel: (reportId: string, eventTypeOverride?: AtelEventType) => string;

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
  addPveProgram: (program: Omit<EpidemiologicalSurveillanceProgram, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => void;
  updatePveProgram: (id: string, updates: Partial<EpidemiologicalSurveillanceProgram>) => void;
  deletePveProgram: (id: string) => void;
  addPveActivity: (programId: string, activity: Omit<PveProgramActivity, 'id' | 'programId'>) => void;
  updatePveActivity: (programId: string, activityId: string, updates: Partial<PveProgramActivity>) => void;
  addPveEvolutionRecord: (programId: string, record: Omit<PveEvolutionRecord, 'id'>) => void;
  updateSociodemographicPdf: (fileName: string, fileUrl?: string) => void;
  generateAcpmFromPve: (programId: string, description: string, responsibleName: string, dueDate: string) => string;

  // Gestión de Peligros, Evaluación de Riesgos, SGA e Higiene (Estándares 4.1.1 al 4.1.4)

  hazardsGlobalState: HazardsIdentificationGlobalState;
  addGtc45Hazard: (item: Omit<Gtc45HazardItem, 'id'>) => void;
  updateGtc45Hazard: (id: string, updates: Partial<Gtc45HazardItem>) => void;
  deleteGtc45Hazard: (id: string) => void;
  syncSuggestedHazardsWithOrganizationAreas: () => void;
  addHazardResidualEvaluation: (hazardId: string, evaluation: Gtc45ResidualEvaluation) => void;
  addUnsafeConditionReport: (report: Omit<UnsafeConditionReport, 'id' | 'consecutive'>) => void;
  updateUnsafeConditionStatus: (
    id: string,
    status: UnsafeConditionReport['status'],
    copasstConcept?: string,
    linkedAcpmId?: string,
    closureData?: {
      closureAnalysis?: string;
      closureEvidenceUrl?: string;
      closureEvidenceName?: string;
      closureVerifiedBy?: string;
      copasstActaNumber?: string;
      closedDate?: string;
    }
  ) => void;
  linkReportToIpevr: (reportId: string) => void;
  linkUnsafeReportToHazard: (reportId: string, hazardId: string, hazardCode: string, notes?: string) => void;
  requestNewHazardFromUnsafeReport: (reportId: string, notes?: string) => void;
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
  addSafeWorkProcedure: (procedure: Omit<SafeWorkProcedure, 'id'>, autoApproveAndSendToDocs?: boolean) => SafeWorkProcedure;
  updateSafeWorkProcedure: (id: string, updates: Partial<SafeWorkProcedure>) => void;
  approveAndPublishSafeWorkProcedure: (id: string, approverName?: string) => void;
  recordSafeWorkProcedureDissemination: (procedureId: string, records: Omit<SafeWorkProcedureDissemination, 'id'>[]) => void;
  addOperationalWorkPermit: (permit: Omit<SstHighRiskWorkPermit, 'id'>) => void;
  closeOperationalWorkPermit: (id: string, remarks: string) => void;
  addSafetyInspection: (inspection: Omit<PeriodicSafetyInspection, 'id'>) => void;
  closeSafetyInspection: (id: string) => void;
  addEquipmentCard: (card: Omit<EquipmentAssetCard, 'id'>) => void;
  updateEquipmentCard: (id: string, updates: Partial<EquipmentAssetCard>) => void;
  addMaintenanceOrder: (order: Omit<MaintenanceWorkOrder, 'id'>, patConfig?: LinkToAnnualPlanConfig) => MaintenanceWorkOrder | undefined;
  updateMaintenanceOrder: (orderId: string, updates: Partial<MaintenanceWorkOrder>) => void;
  saveRoleEppMatrix: (matrix: Omit<SmartRoleEppMatrix, 'id'>, patConfig?: LinkToAnnualPlanConfig) => SmartRoleEppMatrix | undefined;
  upsertEppCatalogItem: (item: EppMatrixDefinition) => void;
  addEppDelivery: (delivery: Omit<EppDeliveryRecord, 'id'>, patConfig?: LinkToAnnualPlanConfig) => void;
  updatePreventionProcedureSection: (id: number, content: string) => void;
  resetPreventionProcedureSectionToDefault: (id: number) => void;
  approvePreventionProcedure: (role: 'employer' | 'sstLeader' | 'copasstPresident') => void;
  registerPreventionInRepository: () => void;

  // Gestión de Amenazas y Emergencias (Estándares 5.1.1, 5.1.2 y 5.1.3 - 10.0% del SG-SST)
  emergencyManagementGlobalState: EmergencyManagementGlobalState;
  addThreat: (threat: Omit<ThreatIdentificationItem, 'id'>, initialVuln?: Partial<ThreatVulnerabilityMatrixItem>) => void;
  updateThreat: (id: string, updates: Partial<ThreatIdentificationItem>) => void;
  deleteThreat: (id: string, threatCode?: string) => void;
  updateVulnerabilityMatrixItem: (id: string, updates: Partial<ThreatVulnerabilityMatrixItem>) => void;
  addPonProcedure: (pon: Omit<EmergencyOperationProcedure, 'id'>) => EmergencyOperationProcedure | undefined;
  updatePonProcedure: (id: string, updates: Partial<EmergencyOperationProcedure>) => void;
  deletePonProcedure: (id: string) => void;
  addEvacuationPlan: (plan: Omit<EvacuationRoutePlan, 'id'>) => void;
  updateEvacuationPlan: (id: string, updates: Partial<EvacuationRoutePlan>) => void;
  addBrigadeMember: (member: Omit<BrigadeMember, 'id'>) => void;
  updateBrigadeMember: (id: string, updates: Partial<BrigadeMember>) => void;
  addBrigadeTraining: (training: Omit<BrigadeTrainingCourse, 'id'>) => void;
  addEmergencyResource: (resource: Omit<EmergencyResourceItem, 'id'>) => void;
  updateEmergencyResource: (id: string, updates: Partial<EmergencyResourceItem>) => void;
  recordEmergencyDrill: (drill: Omit<EmergencyDrillRecord, 'id'>) => EmergencyDrillRecord | undefined;
  updateEmergencyDrill: (id: string, updates: Partial<EmergencyDrillRecord>) => void;
  updateEmergencyProcedureSection: (id: number, content: string) => void;
  saveEmergencyDirectoryContact: (contact: EmergencyDirectoryContact) => void;
  deleteEmergencyDirectoryContact: (id: string) => void;
  resetEmergencyProcedureSectionToDefault: (id: number) => void;
  approveEmergencyProcedure: (role: 'employer' | 'sstLeader' | 'copasstPresident') => void;
  saveEmergencyPlanDoc: (doc: EmergencyPlanDocument) => void;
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
  addAnnualPlanActivity: (activity: Omit<AnnualPlanActivityItem, 'id' | 'code' | 'history'>) => AnnualPlanActivityItem;
  updateAnnualPlanActivity: (id: string, updates: Partial<AnnualPlanActivityItem>) => void;
  duplicateAnnualPlanActivity: (id: string) => void;
  deactivateAnnualPlanActivity: (id: string, reason: string) => void;
  reactivateAnnualPlanActivity: (id: string) => void;
  recordActivityOccurrenceExecution: (activityId: string, month: number, executionData: Partial<MonthScheduleItem>, occurrenceId?: string) => void;
  reprogramActivityOccurrence: (activityId: string, month: number, newDate: string, reason: string, occurrenceId?: string) => void;
  linkModuleActivityToAnnualPlan: (params: {
    config: LinkToAnnualPlanConfig;
    title: string;
    description?: string;
    objective?: string;
    category: AnnualPlanCategory;
    legalBasis?: string;
    expectedEvidences?: string;
    originRecordId: string;
    originRecordCode?: string;
    linkedModule: LinkedModuleReference;
  }) => AnnualPlanActivityItem | null;
  syncModuleExecutionToAnnualPlan: (params: {
    originId?: string;
    originCode?: string;
    category?: AnnualPlanCategory;
    moduleCode?: LinkedModuleReference['code'];
    titleMatch?: string;
    executionDate: string;
    responsibleName?: string;
    evidenceFileName?: string;
    evidenceUrl?: string;
    description?: string;
    targetMonth?: number;
    targetStatus?: 'EJECUTADA_PENDIENTE_VERIFICACION' | 'CUMPLIDA_VERIFICADA';
  }) => void;
  syncModuleRescheduleToAnnualPlan: (params: {
    originId?: string;
    originCode?: string;
    newDate: string;
    reason: string;
    userName?: string;
  }) => void;
  approveAnnualWorkPlan: (role: 'sstLeader' | 'copasst' | 'employer') => void;
  resetAnnualWorkPlanToDefault: () => void;
  registerAnnualPlanInRepository: () => void;

  // Global search & filters
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedIndicatorObjectiveCode: string | null;
  setSelectedIndicatorObjectiveCode: (code: string | null) => void;

  // Notifications
  notification: { message: string; type: 'success' | 'info' | 'warning' } | null;
  showNotification: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Demo accounts (Portal Clientes): a few actions and some locked sections, then an invitation to hire AGAE.
  const { isDemo, consumeDemoAction, isTabLocked, openUpsell, user } = useAuth();
  const [isCleanClientEnvironment, setIsCleanClientEnvironment] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
            return false;
          }
          localStorage.setItem('agae_is_clean_client_env', 'true');
          return true;
        }
      } catch { }
      const stored = localStorage.getItem('agae_is_clean_client_env');
      if (stored !== null) return stored === 'true';
      return true;
    }
    return true;
  });

  const blockedByDemo = () => {
    if (isDemo) {
      openUpsell('Modo Demostración (Solo Lectura): La plataforma está en modo visualización. No está permitido crear, modificar ni eliminar información.');
      return true;
    }
    if (isTabOutsidePlan(activeTab, organization.activeModules)) {
      openUpsell(`El módulo ${tabModuleLabel(activeTab)} no está incluido en tu ${planName(organization.activeModules)}. Puedes explorarlo como demostración.`);
      return true;
    }
    return false;
  };

  const [organization, setOrganization] = useState<Organization>(() => {
    if (typeof window !== 'undefined') {
      try {
        let sessionNit = '';
        let sessionEmpresa = '';
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
            return starkingOrganization;
          }
          sessionNit = devUser?.nit || (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
          sessionEmpresa = devUser?.empresa || '';
        }
        const isClean = localStorage.getItem('agae_is_clean_client_env') === 'true';
        const rawTenantLogo = sessionNit ? localStorage.getItem(`agae_company_logo_${normalizeNitKey(sessionNit)}`) : null;
        const rawSavedLogo = localStorage.getItem('agae_company_logo');
        const savedLogo =
          (rawTenantLogo && !rawTenantLogo.includes('starking') ? rawTenantLogo : null) ||
          (rawSavedLogo && !rawSavedLogo.includes('starking') ? rawSavedLogo : null);
        const savedProcessesRaw = localStorage.getItem('agae_custom_processes_v1');
        const savedAreasRaw = localStorage.getItem('agae_custom_areas_v1');
        let customProcesses: Process[] | null = null;
        let customAreas: string[] | null = null;
        if (savedProcessesRaw) {
          try {
            const parsed = JSON.parse(savedProcessesRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              customProcesses = parsed;
            }
          } catch { }
        }
        if (savedAreasRaw) {
          try {
            const parsed = JSON.parse(savedAreasRaw);
            if (Array.isArray(parsed) && parsed.length > 0) {
              customAreas = parsed;
            }
          } catch { }
        }
        const tenantDb = sessionNit ? loadTenantDatabase(sessionNit) : null;
        if (tenantDb?.organization?.name) {
          return {
            ...tenantDb.organization,
            logoUrl: tenantDb.organization.logoUrl || savedLogo || undefined
          };
        }
        const tenantChar = sessionNit ? loadTenantCharacterization(sessionNit) : null;
        const draft = loadDraft();
        const draftMatchesSession = !sessionNit || normalizeNitKey(draft?.characterization?.identification?.nit) === normalizeNitKey(sessionNit);
        const candidateChar = tenantChar || (draftMatchesSession ? draft?.characterization : null);
        const draftOrgName = candidateChar?.identification?.razonSocial || sessionEmpresa || '';
        const isLegacyAndinaDraft =
          draftOrgName.includes('Logística & Manufactura Andina') ||
          draftOrgName.includes('Logistica & Manufactura Andina') ||
          candidateChar?.identification?.nit?.includes('901.458.923');

        if (isClean && draftOrgName && !isLegacyAndinaDraft && candidateChar) {
          const char = candidateChar;
          const classification = determineSstCategory(char);
          const totalWorkers = Number(char.size?.totalTrabajadores) || 0;
          const computedStandards = totalWorkers === 0 ? 7 : classification.standardsCount;
          const suggestedProcs = buildSuggestedProcessesFromCharacterization(char);
          return {
            ...initialOrganization,
            name: char.identification.razonSocial || sessionEmpresa,
            nit: char.identification.nit || sessionNit || '',
            ciiu: char.identification.codigoCiiu ? `${char.identification.codigoCiiu} - ${char.identification.actividadEconomicaPrincipal || ''}` : '',
            economicActivity: char.identification.actividadEconomicaPrincipal || '',
            riskLevelArl: char.sst?.claseRiesgoArl || 1,
            employeeCount: totalWorkers,
            contractorCount: char.size?.contratistas || 0,
            sstStandardCount: computedStandards,
            pesvLevel: char.calculatedPesvLevel === 'NO_APLICA' ? 'BASICO' : (char.calculatedPesvLevel || 'BASICO'),
            activeModules: tenantDb?.activeModules || initialOrganization.activeModules,
            sites: (() => {
              const isMockSite = (s: any) =>
                s.id === 'site-bogota' ||
                s.id === 'site-medellin' ||
                s.name?.includes('Fontibón') ||
                s.nombre?.includes('Fontibón') ||
                s.name?.includes('Guayabal') ||
                s.nombre?.includes('Guayabal');
              const cleanSites = (char.sites || [])
                .filter((s: any) => !isMockSite(s))
                .map((s: any) => ({
                  id: s.id,
                  name: s.nombre || s.name,
                  city: s.ciudad || s.city || char.identification.ciudad || 'Colombia',
                  address: s.ubicacion || s.address || '',
                  workerCount: s.numeroTrabajadores || s.workerCount || 1
                }));
              return cleanSites.length > 0 ? cleanSites : [{
                id: 'site-principal',
                name: 'Sede Principal',
                city: char.identification.ciudad || 'Colombia',
                address: '',
                workerCount: char.size?.totalTrabajadores || 1
              }];
            })(),
            processes: suggestedProcs,
            areas: suggestedProcs.map(p => p.name),
            logoUrl: tenantDb?.organization?.logoUrl || savedLogo || undefined
          };
        }
        if (savedLogo || customProcesses || customAreas) {
          return {
            ...initialOrganization,
            logoUrl: savedLogo || undefined,
            processes: customProcesses || initialOrganization.processes,
            areas: customAreas || initialOrganization.areas
          };
        }
      } catch (e) {
        // ignore
      }
    }
    return initialOrganization;
  });
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sstTargetSubTab, setSstTargetSubTab] = useState<string | null>(null);
  const [selectedIndicatorObjectiveCode, setSelectedIndicatorObjectiveCode] = useState<string | null>(null);

  // Sistema Global de Notificaciones y Feed de Actividad Reciente (Campanita)
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const showNotification = useCallback((message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4500);
    if (typeof window !== 'undefined' && message && !message.includes('Modo Demostración')) {
      try {
        const tid = resolveCurrentTenantId();
        const feedKey = tid && tid !== 'default' ? `agae_platform_updates_feed_v1_${tid}` : 'agae_platform_updates_feed_v1';
        const existingRaw = localStorage.getItem(feedKey);
        const existing: Array<{ id: string; message: string; type: string; createdAt?: string; timestamp: string; date: string; tab?: string }> = existingRaw
          ? JSON.parse(existingRaw)
          : [];
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
        const cleanMsg = message.replace(/^[✓🎉🔔⚠️]\s*/, '').trim();
        const isDuplicateRecent = existing[0] && existing[0].message === cleanMsg;
        if (!isDuplicateRecent) {
          const nextFeed = [
            {
              id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              message: cleanMsg,
              type,
              createdAt: now.toISOString(),
              timestamp: `${dateStr} ${timeStr}`,
              date: dateStr
            },
            ...existing
          ].slice(0, 30);
          localStorage.setItem(feedKey, JSON.stringify(nextFeed));
          window.dispatchEvent(new CustomEvent('agae-platform-notifications-updated', { detail: nextFeed }));
        }
      } catch { }
    }
  }, []);

  // Historial de Navegación Interno (Global Stack)
  const [navigationHistory, setNavigationHistory] = useState<NavigationHistoryEntry[]>([]);

  // Registro de Cambios sin Guardar & Diálogo de Confirmación
  const [unsavedMap, setUnsavedMap] = useState<Record<string, boolean>>({});
  const [manualDirty, setManualDirty] = useState<boolean>(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState<boolean>(false);
  const [pendingExitAction, setPendingExitAction] = useState<(() => void) | null>(null);
  const [confirmExitMessage, setConfirmExitMessage] = useState<string>(
    'Tienes cambios o modificaciones sin guardar en esta sección. Si decides salir ahora, los cambios no guardados se perderán.'
  );

  // Registro de Ventanas Emergentes (Modals/Popups)
  const [modalRegistry, setModalRegistry] = useState<Array<{ id: string; closeFn: () => void; label?: string }>>([]);

  const hasUnsavedChanges = useMemo(() => {
    return manualDirty || Object.values(unsavedMap).some(Boolean);
  }, [manualDirty, unsavedMap]);

  const setHasUnsavedChanges = useCallback((dirty: boolean) => {
    setManualDirty(dirty);
  }, []);

  const registerUnsavedChanges = useCallback((key: string, isDirty: boolean) => {
    setUnsavedMap(prev => ({ ...prev, [key]: isDirty }));
  }, []);

  const unregisterUnsavedChanges = useCallback((key: string) => {
    setUnsavedMap(prev => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }, []);

  const requestNavigationWithConfirm = useCallback((action: () => void, customMsg?: string) => {
    if (hasUnsavedChanges) {
      setPendingExitAction(() => action);
      if (customMsg) setConfirmExitMessage(customMsg);
      setIsExitConfirmOpen(true);
    } else {
      action();
    }
  }, [hasUnsavedChanges]);

  const confirmDiscardAndExit = useCallback(() => {
    setManualDirty(false);
    setUnsavedMap({});
    setIsExitConfirmOpen(false);
    if (pendingExitAction) {
      const act = pendingExitAction;
      setPendingExitAction(null);
      act();
    }
  }, [pendingExitAction]);

  const cancelExit = useCallback(() => {
    setIsExitConfirmOpen(false);
    setPendingExitAction(null);
  }, []);

  // Registrar y cerrar modales abiertos
  const registerModal = useCallback((id: string, closeFn: () => void, label?: string) => {
    setModalRegistry(prev => [...prev.filter(m => m.id !== id), { id, closeFn, label }]);
    return () => {
      setModalRegistry(prev => prev.filter(m => m.id !== id));
    };
  }, []);

  const closeTopModal = useCallback((): boolean => {
    if (modalRegistry.length > 0) {
      const top = modalRegistry[modalRegistry.length - 1];
      setModalRegistry(prev => prev.slice(0, prev.length - 1));
      try {
        top.closeFn();
      } catch (err) {
        console.error('Error closing modal:', err);
      }
      return true;
    }

    if (typeof document !== 'undefined') {
      const activeBackdrop = document.querySelector('[role="dialog"]:not([data-nav-confirm="true"]), .fixed.inset-0.z-50, .fixed.inset-0.z-60, .fixed.inset-0.z-70, .fixed.inset-0.z-80');
      if (activeBackdrop) {
        const closeBtn = activeBackdrop.querySelector<HTMLElement>('button[aria-label="Cerrar"], button[aria-label="Close"], button.close-modal-btn');
        if (closeBtn) {
          closeBtn.click();
          return true;
        }
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        return true;
      }
    }
    return false;
  }, [modalRegistry]);

  // Push al historial respetando unicidad consecutiva
  const pushHistoryEntry = useCallback((fromTab: string, fromSubTab: string | null) => {
    const fromLabel = getTabLabel(fromTab, fromSubTab);
    setNavigationHistory(prev => {
      if (prev.length > 0) {
        const last = prev[prev.length - 1];
        if (last.tab === fromTab && last.sstTargetSubTab === fromSubTab) {
          return prev;
        }
      }
      const updated = [...prev, { tab: fromTab, sstTargetSubTab: fromSubTab, label: fromLabel, timestamp: Date.now() }];
      return updated.slice(-30);
    });
  }, []);

  // Navegación Segura entre Módulos
  const guardedSetActiveTab = useCallback((tab: string) => {
    if (tab === activeTab) return;
    if (isTabLocked(tab)) {
      openUpsell('Esta sección está disponible para clientes de AGAE SOLUTIONS.');
      return;
    }

    const doSwitch = () => {
      pushHistoryEntry(activeTab, sstTargetSubTab);
      setActiveTab(tab);
      setSstTargetSubTab(null);
    };

    if (hasUnsavedChanges) {
      requestNavigationWithConfirm(doSwitch);
    } else {
      doSwitch();
    }
  }, [activeTab, sstTargetSubTab, isTabLocked, openUpsell, hasUnsavedChanges, pushHistoryEntry, requestNavigationWithConfirm]);

  const guardedSetSstTargetSubTab = useCallback((subTab: string | null) => {
    if (subTab === sstTargetSubTab) return;
    const doSwitch = () => {
      if (subTab) {
        pushHistoryEntry(activeTab, sstTargetSubTab);
      }
      setSstTargetSubTab(subTab);
    };

    if (hasUnsavedChanges) {
      requestNavigationWithConfirm(doSwitch);
    } else {
      doSwitch();
    }
  }, [activeTab, sstTargetSubTab, hasUnsavedChanges, pushHistoryEntry, requestNavigationWithConfirm]);

  // Ejecución de retroceso (Volver)
  const executeBack = useCallback(() => {
    // 1. Si hay un modal abierto, cerrarlo primero sin salir de la vista
    if (closeTopModal()) {
      return;
    }

    // 2. Si hay historial interno, regresar a la pantalla anterior
    if (navigationHistory.length > 0) {
      const last = navigationHistory[navigationHistory.length - 1];
      setNavigationHistory(prev => prev.slice(0, prev.length - 1));
      setActiveTab(last.tab);
      setSstTargetSubTab(last.sstTargetSubTab || null);
      return;
    }

    // 3. Si no existe pantalla anterior en el historial interno, regresar al panel principal
    if (activeTab !== 'inicio' && activeTab !== 'dashboard') {
      setActiveTab('inicio');
      setSstTargetSubTab(null);
      return;
    }

    // 4. Si ya está en inicio, nunca cerrar la plataforma ni salir de la sesión
    showNotification('Ya te encuentras en el panel principal de AGAE Integral 360+', 'info');
  }, [closeTopModal, navigationHistory, activeTab, showNotification]);

  const navigateBack = useCallback(() => {
    if (hasUnsavedChanges) {
      requestNavigationWithConfirm(executeBack);
    } else {
      executeBack();
    }
  }, [hasUnsavedChanges, requestNavigationWithConfirm, executeBack]);

  // Ejecución de ir al Inicio (Panel Principal)
  const executeHome = useCallback(() => {
    closeTopModal();
    if (activeTab === 'inicio' || activeTab === 'dashboard') {
      showNotification('Ya te encuentras en el panel principal', 'info');
      return;
    }
    pushHistoryEntry(activeTab, sstTargetSubTab);
    setActiveTab('inicio');
    setSstTargetSubTab(null);
  }, [closeTopModal, activeTab, showNotification, pushHistoryEntry, sstTargetSubTab]);

  const navigateHome = useCallback(() => {
    if (hasUnsavedChanges) {
      requestNavigationWithConfirm(executeHome);
    } else {
      executeHome();
    }
  }, [hasUnsavedChanges, requestNavigationWithConfirm, executeHome]);

  const canGoBack = navigationHistory.length > 0 || (activeTab !== 'inicio' && activeTab !== 'dashboard') || modalRegistry.length > 0;
  const previousViewLabel = navigationHistory.length > 0
    ? navigationHistory[navigationHistory.length - 1].label || 'Pantalla anterior'
    : (activeTab !== 'inicio' && activeTab !== 'dashboard' ? 'Panel Principal' : null);

  // Protección ante recargas y cierres de pestaña con cambios sin guardar
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'Tienes cambios sin guardar en la plataforma. ¿Deseas salir?';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Escuchar eventos globales personalizados de cambios sin guardar
  useEffect(() => {
    const handleCustomDirty = (e: Event) => {
      const customEvent = e as CustomEvent<{ isDirty: boolean; key?: string }>;
      if (customEvent.detail) {
        if (customEvent.detail.key) {
          registerUnsavedChanges(customEvent.detail.key, customEvent.detail.isDirty);
        } else {
          setHasUnsavedChanges(customEvent.detail.isDirty);
        }
      }
    };
    window.addEventListener('agae-unsaved-changes', handleCustomDirty);
    return () => window.removeEventListener('agae-unsaved-changes', handleCustomDirty);
  }, [registerUnsavedChanges, setHasUnsavedChanges]);
  const isInitialCleanMode = () => {
    if (typeof window === 'undefined') return true;
    try {
      const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
      if (devSessionStr) {
        const devUser = JSON.parse(devSessionStr);
        if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
          return false;
        }
        return true;
      }
    } catch { }
    return localStorage.getItem('agae_is_clean_client_env') !== 'false';
  };

  const getInitialTenantDb = () => {
    if (typeof window === 'undefined') return null;
    try {
      const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
      if (devSessionStr) {
        const devUser = JSON.parse(devSessionStr);
        if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
          return null;
        }
        const sessionNit = devUser?.nit || (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
        if (sessionNit) {
          return loadTenantDatabase(sessionNit);
        }
      }
    } catch { }
    return null;
  };

  const [assets, setAssets] = useState<SharedAsset[]>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.coreState && Array.isArray(tenantDb.coreState.assets)) {
        return tenantDb.coreState.assets.filter((a: any) => !a.id?.startsWith('asset-00'));
      }
      return [];
    }
    return initialSharedAssets;
  });

  const [findings, setFindings] = useState<Finding[]>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.coreState && Array.isArray(tenantDb.coreState.findings)) {
        return tenantDb.coreState.findings.filter((f: any) => !f.id?.startsWith('find-00') && !f.id?.startsWith('find-ins-insp-00'));
      }
      return [];
    }
    return initialFindings;
  });

  const [acpmActions, setAcpmActions] = useState<AcpmAction[]>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.coreState && Array.isArray(tenantDb.coreState.acpmActions)) {
        return tenantDb.coreState.acpmActions.filter((a: any) => !a.id?.startsWith('acpm-0') && !a.id?.startsWith('acpm-ins-insp-00'));
      }
      return [];
    }
    return initialAcpmActions;
  });

  const [evidences, setEvidences] = useState<Evidence[]>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.coreState && Array.isArray(tenantDb.coreState.evidences)) {
        return tenantDb.coreState.evidences.filter((e: any) =>
          !e.id?.startsWith('evi-demo') &&
          !e.id?.startsWith('evi-00') &&
          !e.id?.startsWith('evi-hv-') &&
          !e.id?.startsWith('evi-lic-') &&
          !e.id?.startsWith('evi-curso50-')
        );
      }
      return [];
    }
    return initialEvidences;
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.coreState && Array.isArray(tenantDb.coreState.tasks)) {
        const cleaned = tenantDb.coreState.tasks.filter((t: any) => !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00'));
        if (cleaned.length > 0) return cleaned;
      }
      if (typeof window !== 'undefined') {
        try {
          const savedTasksRaw = localStorage.getItem('agae_custom_tasks_v1');
          if (savedTasksRaw) {
            const parsedTasks = JSON.parse(savedTasksRaw);
            if (Array.isArray(parsedTasks)) {
              return parsedTasks.filter((t: any) => !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00'));
            }
          }
        } catch { }
      }
      return [];
    }
    return initialTasks;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_custom_tasks_v1', JSON.stringify(tasks));
      } catch { }
    }
  }, [tasks]);

  const [audits, setAudits] = useState<Audit[]>(() => {
    if (isInitialCleanMode()) return [];
    return initialAudits;
  });
  const [ghgRecords, setGhgRecords] = useState<GhgEmissionRecord[]>(() => {
    if (isInitialCleanMode()) return [];
    return initialGhgRecords;
  });
  const [pesvVehicles, setPesvVehicles] = useState<PesvVehicle[]>(() => {
    if (isInitialCleanMode()) return [];
    return initialPesvVehicles;
  });
  const [pesvDrivers, setPesvDrivers] = useState<PesvDriver[]>(() => {
    if (isInitialCleanMode()) return [];
    return initialPesvDrivers;
  });

  const [workers, setWorkers] = useState<MasterWorker[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
            return deduplicateWorkers(starkingMasterWorkers);
          }
          const sessionNit = devUser?.nit || (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
          if (sessionNit) {
            const tenantDb = loadTenantDatabase(sessionNit);
            if (tenantDb && Array.isArray(tenantDb.workers)) {
              return deduplicateWorkers(tenantDb.workers.filter((w: any) => !isMockDemoWorker(w)));
            }
            // En un entorno de usuario / empresa nueva con NIT, debe inicializarse vacío (en ceros)
            return [];
          }
        }
        if (isInitialCleanMode()) {
          return [];
        }
        const savedWorkersRaw = localStorage.getItem('agae_master_workers_v1');
        if (savedWorkersRaw) {
          const parsedWorkers = JSON.parse(savedWorkersRaw);
          if (Array.isArray(parsedWorkers)) {
            const cleaned = deduplicateWorkers(parsedWorkers.filter((w: any) => !isMockDemoWorker(w)));
            if (cleaned.length > 0) return cleaned;
          }
        }
      } catch { }
    }
    return isInitialCleanMode() ? [] : deduplicateWorkers(initialMasterWorkers);
  });

  const [pgirsRecords, setPgirsRecords] = useState<PgirsRecord[]>(() =>
    isInitialCleanMode() ? [] : initialPgirsRecords
  );
  const [sstHazards, setSstHazards] = useState<SstHazardItem[]>(() =>
    isInitialCleanMode() ? [] : initialSstHazards
  );
  const [sstStandards, setSstStandards] = useState<SstStandardDefinition[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          const sessionNit = devUser?.nit || (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
          const tenantDb = sessionNit ? loadTenantDatabase(sessionNit) : null;
          const tenantChar = sessionNit ? loadTenantCharacterization(sessionNit) : null;
          if (tenantChar) {
            const classification = determineSstCategory(tenantChar);
            const applicableDefs = getApplicableStandardsForCategory(
              classification.standardsCount,
              classification.normativeReference
            );
            const savedList = Array.isArray(tenantDb?.sstStandards) ? tenantDb!.sstStandards : [];
            return applicableDefs.map(std => {
              const savedStd = savedList.find((p: SstStandardDefinition) => p.code === std.code);
              return {
                ...std,
                status: (savedStd?.status as SstStandardStatus) || ('NO_EVALUADO' as SstStandardStatus),
                evidenceIds: savedStd?.evidenceIds ?? [],
                notes: savedStd?.notes ?? ''
              };
            });
          }
        }
        if (localStorage.getItem('agae_is_clean_client_env') === 'false') {
          return master60Standards;
        }
      } catch { }
    }
    return master60Standards.map(s => ({
      ...s,
      status: 'NO_EVALUADO' as SstStandardStatus,
      evidenceIds: [],
      notes: ''
    }));
  });

  const [sstResponsible, setSstResponsible] = useState<SstResponsibleProfile>(() => {
    if (isInitialCleanMode()) {
      if (typeof window !== 'undefined') {
        try {
          const savedResp = localStorage.getItem('agae_sst_responsible_v1');
          if (savedResp) {
            return sanitizeClientSstResponsible(JSON.parse(savedResp));
          }
        } catch { }
      }
      return createCleanClientSstResponsible('');
    }
    return initialSstResponsible;
  });
  const [sstBudgetItems, setSstBudgetItems] = useState<SstBudgetItem[]>(() =>
    isInitialCleanMode() ? [] : initialSstBudgetItems
  );
  const [sstBudgetState, setSstBudgetState] = useState<SstBudgetState>(() =>
    isInitialCleanMode()
      ? {
        ...initialSstBudgetState,
        status: 'BORRADOR',
        approvalDate: undefined,
        approvedBy: undefined,
        approvalNotes: undefined,
        financialOfficerName: '',
        financialOfficerDoc: '',
        archivedVersions: [],
        signatures: {},
        copasstReviews: [],
        history: []
      }
      : initialSstBudgetState
  );
  const [currentSimulatedRole, setCurrentSimulatedRole] = useState<SimulatedRole>('LIDER_SST');

  // Seguridad Social & Planillas PILA (Estándares 1.1.4 y 1.1.5)
  const [pilaRecords, setPilaRecords] = useState<PilaPayrollRecord[]>(() =>
    isInitialCleanMode() ? [] : initialPilaRecords
  );

  const [copasstSyncStatus, setCopasstSyncStatus] = useState<{ status: 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'; lastSavedAt?: string; error?: string }>({ status: 'IDLE' });

  // COPASST o Vigía de SST (Estándares 1.1.6 y 1.1.7)
  const [copasstState, setCopasstState] = useState<CopasstGlobalState>(() => {
    if (!isInitialCleanMode()) return initialCopasstGlobalState;
    try {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.copasstState && typeof tenantDb.copasstState === 'object') {
        const cleanBase = createCleanCopasstState();
        return {
          ...cleanBase,
          ...tenantDb.copasstState,
          election: {
            ...cleanBase.election,
            ...(tenantDb.copasstState.election || {})
          }
        };
      }
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('agae_copasst_state_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            const cleanBase = createCleanCopasstState();
            return {
              ...cleanBase,
              ...parsed,
              election: { ...cleanBase.election, ...(parsed.election || {}) }
            };
          }
        }
      }
    } catch { }
    return createCleanCopasstState();
  });

  const [cclSyncStatus, setCclSyncStatus] = useState<{ status: 'IDLE' | 'SAVING' | 'SAVED' | 'ERROR'; lastSavedAt?: string; error?: string }>({ status: 'IDLE' });

  // Comité de Convivencia Laboral - CCL (Estándar 1.1.8 - Resolución 3461 de 2025)
  const [cclState, setCclState] = useState<CclGlobalState>(() => {
    const createCleanCclState = (): CclGlobalState => ({
      ...initialCclGlobalState,
      complaints: [],
      members: [],
      meetings: [],
      hybridDocuments: [],
      uploadedDocuments: [],
      findings: [],
      trainings: [],
      actuations: [],
      election: {
        ...initialCclGlobalState.election,
        isVotingOpen: false,
        isClosed: false,
        nominationsClosed: false,
        resultsPublished: false,
        closedAt: undefined,
        closedBy: undefined,
        totalEligibleVoters: 0,
        votesSubmitted: 0,
        blankVotes: 0,
        nullVotes: 0,
        voterAuditLog: [],
        candidates: []
      }
    });
    try {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.cclState && typeof tenantDb.cclState === 'object') {
        const cleanBase = isInitialCleanMode() ? createCleanCclState() : initialCclGlobalState;
        return {
          ...cleanBase,
          ...tenantDb.cclState,
          election: {
            ...cleanBase.election,
            ...(tenantDb.cclState.election || {})
          }
        };
      }
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('agae_ccl_state_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            const cleanBase = isInitialCleanMode() ? createCleanCclState() : initialCclGlobalState;
            return {
              ...cleanBase,
              ...parsed,
              election: { ...cleanBase.election, ...(parsed.election || {}) }
            };
          }
        }
      }
    } catch { }
    return isInitialCleanMode() ? createCleanCclState() : initialCclGlobalState;
  });

  // Programa de Capacitación, Inducción y Aula Virtual (Estándar 1.2)
  const [trainingState, setTrainingState] = useState<TrainingGlobalState>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.trainingState) {
        return {
          ...tenantDb.trainingState,
          virtualCourses: stripSeedVirtualCourses(tenantDb.trainingState.virtualCourses)
        };
      }
      return {
        ...INITIAL_TRAINING_STATE,
        activities: [],
        planActivities: [],
        attendanceRecords: [],
        inductions: [],
        certificates: [],
        evaluationRecords: [],
        virtualCourses: []
      };
    }
    return INITIAL_TRAINING_STATE;
  });

  // Cursos globales del Aula Virtual asignados desde el panel Super-Admin de AGAE
  const [adminVirtualCourses, setAdminVirtualCourses] = useState<VirtualCourse[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!user) {
      setAdminVirtualCourses([]);
      return;
    }
    const nitKey = normalizeNitKey(organization?.nit || user.nit || '');
    if (!nitKey || nitKey === 'default' || nitKey === 'demo') {
      setAdminVirtualCourses([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/aula-admin.php?accion=listar&tenant=${encodeURIComponent(nitKey)}`, {
      cache: 'no-store',
      headers: authHeaders()
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!cancelled && data?.ok && Array.isArray(data.cursos)) {
          setAdminVirtualCourses(data.cursos);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, organization?.nit]);

  // Política y Objetivos del SG-SST (Estándares 2.1.1 y 2.1.2)
  const [policyObjectivesState, setPolicyObjectivesState] = useState<SstPolicyObjectivesState>(() => {
    const tenantDb = getInitialTenantDb();
    if (tenantDb?.policyObjectivesState && tenantDb.policyObjectivesState.policy) {
      return {
        policy: {
          ...INITIAL_SST_POLICY,
          ...tenantDb.policyObjectivesState.policy,
          additionalPolicies: Array.isArray(tenantDb.policyObjectivesState.policy.additionalPolicies)
            ? tenantDb.policyObjectivesState.policy.additionalPolicies
            : []
        },
        objectives: Array.isArray(tenantDb.policyObjectivesState.objectives)
          ? tenantDb.policyObjectivesState.objectives
          : []
      };
    }
    if (isInitialCleanMode()) {
      return {
        policy: {
          ...INITIAL_SST_POLICY,
          status: 'BORRADOR' as any,
          signedByLegalRep: false,
          signedAt: '',
          additionalPolicies: []
        },
        objectives: []
      };
    }
    return {
      policy: INITIAL_SST_POLICY,
      objectives: INITIAL_SST_OBJECTIVES
    };
  });

  // Evaluación Inicial del SG-SST (Decreto 1072/2015 Art. 2.2.4.6.16)
  const [initialEvaluationState, setInitialEvaluationState] = useState<InitialEvaluationState>(() =>
    isInitialCleanMode()
      ? {
        ...INITIAL_EVALUATION_STATE,
        status: 'EN_ELABORACION',
        evaluatorName: 'Responsable SG-SST',
        evaluatorLicense: 'Pendiente de Registro',
        approverName: 'Gerencia General',
        items: INITIAL_EVALUATION_ITEMS_DATA.map(item => ({
          ...item,
          status: 'PENDIENTE',
          score: 0,
          isEvaluated: false,
          evaluatorNotes: '',
          evidences: []
        })),
        actions: [],
        history: []
      }
      : INITIAL_EVALUATION_STATE
  );

  // Aprobaciones Gerenciales Transversales
  const [managerialApprovals, setManagerialApprovals] = useState<ManagerialApprovalRecord[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        if (localStorage.getItem('agae_is_clean_client_env') !== 'false') {
          const saved = localStorage.getItem('agae_managerial_approvals_v1');
          if (saved) return JSON.parse(saved);
          return [];
        }
      } catch (e) {
        console.error('Error loading managerial approvals', e);
      }
    }
    return INITIAL_MANAGERIAL_APPROVALS;
  });

  const [managerialApproverConfig, setManagerialApproverConfig] = useState<ManagerialApproverConfig>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_managerial_approver_config_v1');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error loading approver config', e);
      }
    }
    return INITIAL_MANAGERIAL_APPROVER_CONFIG;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_managerial_approvals_v1', JSON.stringify(managerialApprovals));
      } catch (e) {
        console.error(e);
      }
    }
  }, [managerialApprovals]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_managerial_approver_config_v1', JSON.stringify(managerialApproverConfig));
      } catch (e) {
        console.error(e);
      }
    }
  }, [managerialApproverConfig]);

  // Archivo y Retención Documental (Decreto 1072/2015 Art. 2.2.4.6.12 y 2.2.4.6.13, Estándar 2.2.1)
  const [documentManagementState, setDocumentManagementState] = useState<DocumentManagementState>(() => {
    if (isInitialCleanMode()) {
      const cleanDocs = createCleanInstitutionalDocuments(
        sstResponsible.fullName || 'Responsable del SG-SST',
        sstResponsible.managerName || 'Representante Legal'
      );
      return {
        ...INITIAL_DOCUMENT_MANAGEMENT_STATE,
        documents: cleanDocs,
        metrics: calculateDocumentMetrics(cleanDocs)
      };
    }
    return INITIAL_DOCUMENT_MANAGEMENT_STATE;
  });

  // Rendición de Cuentas sobre el Desempeño en SST (Estándar 2.3.1, Dec. 1072 Art. 2.2.4.6.8 Num. 3)
  const [accountabilityState, setAccountabilityState] = useState<AccountabilityState>(() => {
    if (isInitialCleanMode()) {
      const tenantDb = getInitialTenantDb();
      if (tenantDb?.accountabilityState) {
        const saved = tenantDb.accountabilityState as AccountabilityState;
        return {
          ...INITIAL_ACCOUNTABILITY_STATE,
          ...saved,
          patActivities: Array.isArray(saved.patActivities)
            ? saved.patActivities.filter((a: any) => !a.id?.startsWith('pat-0') && !a.assignedWorkerId?.startsWith('wrk-00'))
            : [],
          reports: Array.isArray(saved.reports)
            ? saved.reports.filter((r: any) => !r.workerId?.startsWith('wrk-00') && !r.id?.startsWith('rep-00') && !r.id?.startsWith('rep-2026-00'))
            : [],
          consolidatedReports: Array.isArray(saved.consolidatedReports)
            ? saved.consolidatedReports.filter((c: any) => !c.id?.startsWith('cons-202'))
            : []
        };
      }
      return {
        ...INITIAL_ACCOUNTABILITY_STATE,
        patActivities: [],
        reports: [],
        consolidatedReports: []
      };
    }
    return INITIAL_ACCOUNTABILITY_STATE;
  });

  // Matriz de Requisitos Legales (Estándar 2.4.1, Dec. 1072 Art. 2.2.4.6.8 Num. 2 y Art. 2.2.4.6.12 Num. 15)
  const [legalMatrixState, setLegalMatrixState] = useState<LegalMatrixState>(INITIAL_LEGAL_MATRIX_STATE);

  // Mecanismos de Comunicación Interna y Externa en SST (Estándar 2.5.1, Dec. 1072 Art. 2.2.4.6.14)
  const [communicationState, setCommunicationState] = useState<CommunicationState>(() => {
    if (isInitialCleanMode()) {
      return {
        ...initialCommunicationState,
        stakeholders: [],
        channels: [],
        reports: [],
        effectiveness: []
      };
    }
    return initialCommunicationState;
  });

  // Adquisiciones, Compras y Contratistas en SST (Estándares 2.6.1 y 2.7.1, Dec. 1072 Arts. 2.2.4.6.27 y 2.2.4.6.28)
  const [procurementState, setProcurementState] = useState<ProcurementContractorsState>(() =>
    isInitialCleanMode()
      ? {
        ...initialProcurementState,
        requisitions: [],
        homologations: [],
        chemicalEvaluations: [],
        contractorCompanies: [],
        contractorWorkers: [],
        highRiskPermits: [],
        performanceEvaluations: []
      }
      : initialProcurementState
  );

  // Gestión del Cambio (Estándar 2.8.1, Dec. 1072 Art. 2.2.4.6.26)
  const [changeManagementRecords, setChangeManagementRecords] = useState<ChangeManagementRecord[]>(() =>
    isInitialCleanMode() ? [] : initialChangeManagementRecords
  );
  const [changeProcedure, setChangeProcedure] = useState<ChangeProcedure18Sections>(initialChangeProcedure18Sections);

  // Gestión de la Salud y Medicina Laboral (Estándares 3.1.1 al 3.1.9, Dec. 1072 Art. 2.2.4.6.24)
  const [occupationalHealthState, setOccupationalHealthState] = useState<OccupationalHealthState>(() =>
    isInitialCleanMode()
      ? {
        ...initialOccupationalHealthState,
        exams: [],
        restrictions: [],
        promotions: [],
        hygiene: []
      }
      : initialOccupationalHealthState
  );

  // Registro, Reporte e Investigación de ATEL (Estándares 3.2.1 al 3.2.3, Res. 1401 de 2007)
  const [atelGlobalState, setAtelGlobalState] = useState<AtelGlobalState>(() =>
    isInitialCleanMode()
      ? { ...initialAtelGlobalState, records: [] }
      : initialAtelGlobalState
  );

  // Vigilancia Epidemiológica e Indicadores Mínimos (Estándares 3.3.1 y 3.3.2, Res. 0312 Art. 30)
  const [epidemiologyGlobalState, setEpidemiologyGlobalState] = useState<EpidemiologyGlobalState>(() =>
    isInitialCleanMode()
      ? { ...initialEpidemiologyGlobalState, absenteeismRecords: [], pvePrograms: [], sociodemographicPdfFileName: '' }
      : initialEpidemiologyGlobalState
  );

  // Gestión de Peligros, Evaluación de Riesgos, SGA e Higiene (Estándares 4.1.1 al 4.1.4)

  const [hazardsGlobalState, setHazardsGlobalState] = useState<HazardsIdentificationGlobalState>(() => {
    if (isInitialCleanMode()) {
      const tenantChar = loadTenantCharacterization(organization.nit);
      const baseChar = tenantChar || {
        identification: {
          razonSocial: organization.name,
          codigoCiiu: organization.ciiu?.split(' - ')[0] || '',
          actividadEconomicaPrincipal: organization.economicActivity || '',
          claseRiesgoArl: organization.riskLevelArl
        },
        size: {
          totalTrabajadores: organization.employeeCount
        },
        sst: {
          claseRiesgoArl: organization.riskLevelArl
        }
      };
      const cleanProcs = isMockAndinaProcessesList(organization.processes)
        ? buildSuggestedProcessesFromCharacterization(baseChar, null, organization.areas)
        : organization.processes;
      return {
        hazards: generateSuggestedHazardsForCharacterization(
          baseChar,
          cleanProcs,
          organization.areas,
          {
            economicActivity: organization.economicActivity,
            ciiu: organization.ciiu,
            name: organization.name,
            employeeCount: organization.employeeCount,
            contractorCount: organization.contractorCount,
            mainSiteName: organization.sites?.[0]?.name
          }
        ),
        unsafeReports: [],
        revisionLogs: [],
        chemicals: [],
        hygieneMeasurements: [],
        procedure: initialHazardsProcedure
      };
    }
    return {
      hazards: initialGtc45Hazards,
      unsafeReports: initialUnsafeReports,
      revisionLogs: initialRevisionLogs,
      chemicals: initialChemicalProducts,
      hygieneMeasurements: initialHygieneMeasurements,
      procedure: initialHazardsProcedure
    };
  });
  void ({
    hazards: initialGtc45Hazards,
    unsafeReports: initialUnsafeReports,
    revisionLogs: initialRevisionLogs,
    chemicals: initialChemicalProducts,
    hygieneMeasurements: initialHygieneMeasurements,
    procedure: initialHazardsProcedure
  });

  // Medidas de Prevención y Control (Estándares 4.2.1 al 4.2.6)
  const [preventionControlsGlobalState, setPreventionControlsGlobalState] = useState<PreventionControlsGlobalState>(() =>
    isInitialCleanMode()
      ? {
        hierarchyControls: [],
        behaviorObservations: [],
        safeWorkProcedures: [],
        workPermits: [],
        safetyInspections: [],
        equipmentCards: [],
        maintenanceOrders: [],
        eppCatalog: [],
        eppDeliveries: [],
        procedure: initialPreventionControlsProcedure
      }
      : {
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
      }
  );

  // Gestión de Amenazas y Emergencias (Estándares 5.1.1, 5.1.2 y 5.1.3)
  const [emergencyManagementGlobalState, setEmergencyManagementGlobalState] = useState<EmergencyManagementGlobalState>(() => {
    if (isInitialCleanMode()) {
      try {
        const tenantDb = getInitialTenantDb();
        if (tenantDb?.emergencyManagementGlobalState && typeof tenantDb.emergencyManagementGlobalState === 'object') {
          return {
            threats: [],
            vulnerabilityMatrix: [],
            pons: [],
            evacuationPlans: [],
            brigadeMembers: [],
            brigadeTrainings: [],
            resources: [],
            drills: [],
            emergencyDirectory: [],
            procedure: initialEmergencyProcedure,
            ...tenantDb.emergencyManagementGlobalState
          };
        }
        if (typeof window !== 'undefined') {
          const saved = localStorage.getItem('agae_emergency_state_v1');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && typeof parsed === 'object') {
              return {
                threats: [],
                vulnerabilityMatrix: [],
                pons: [],
                evacuationPlans: [],
                brigadeMembers: [],
                brigadeTrainings: [],
                resources: [],
                drills: [],
                emergencyDirectory: [],
                procedure: initialEmergencyProcedure,
                ...parsed
              };
            }
          }
        }
      } catch { }
      return {
        threats: [],
        vulnerabilityMatrix: [],
        pons: [],
        evacuationPlans: [],
        brigadeMembers: [],
        brigadeTrainings: [],
        resources: [],
        drills: [],
        emergencyDirectory: [],
        procedure: initialEmergencyProcedure
      };
    }
    return {
        threats: initialThreats,
        vulnerabilityMatrix: initialVulnerabilityMatrix,
        pons: initialPons,
        evacuationPlans: initialEvacuationPlans,
        brigadeMembers: initialBrigadeMembers,
        brigadeTrainings: initialBrigadeTrainings,
        resources: initialEmergencyResources,
        drills: initialEmergencyDrills,
        procedure: initialEmergencyProcedure
      };
  });

  // Verificación del SG-SST (Estándares 6.1.1 al 6.1.5)
  const [verificationGlobalState, setVerificationGlobalState] = useState<VerificationGlobalState>(() =>
    isInitialCleanMode()
      ? {
        indicators: [],
        auditPrograms: [],
        managementReviews: [],
        procedure: initialVerificationProcedure
      }
      : {
        indicators: initialIndicators,
        auditPrograms: initialAuditPrograms,
        managementReviews: initialManagementReviews,
        procedure: initialVerificationProcedure
      }
  );

  // Mejoramiento del SG-SST (Estándares 7.1.1 al 7.1.4)
  const [improvementGlobalState, setImprovementGlobalState] = useState<ImprovementGlobalState>(() =>
    isInitialCleanMode()
      ? {
        ...initialImprovementGlobalState,
        acpmItems: [],
        arlRecommendations: [],
        improvementPlans: [],
        effectivenessChecks: []
      }
      : initialImprovementGlobalState
  );

  // Plan Anual de Trabajo del SG-SST (Estándar 2.1.4)
  const [annualWorkPlanDocument, setAnnualWorkPlanDocument] = useState<AnnualWorkPlanDocument>(() => {
    const baseDoc = createDefaultAnnualWorkPlanDocument(2026);
    const initialTenantDb = getInitialTenantDb();
    const savedTenantPat = initialTenantDb?.annualWorkPlanDocument;
    if (savedTenantPat && Array.isArray(savedTenantPat.activities) && savedTenantPat.activities.length > 0) {
      return savedTenantPat;
    }
    if (typeof window !== 'undefined') {
      try {
        const rawSavedPat = localStorage.getItem('agae_annual_work_plan_v1');
        if (rawSavedPat) {
          const parsedSavedPat = JSON.parse(rawSavedPat);
          if (parsedSavedPat && Array.isArray(parsedSavedPat.activities) && parsedSavedPat.activities.length > 0) {
            const nonDemoActs = parsedSavedPat.activities.filter(
              (a: any) =>
                !(
                  /^pat-(2026|act)-\d{3}$/.test(a.id || '') &&
                  (a.primaryResponsible?.includes('Marcela Rincón') ||
                    a.primaryResponsible?.includes('Fernando Ortiz Salazar'))
                )
            );
            if (!isInitialCleanMode() || nonDemoActs.length > 0) {
              return isInitialCleanMode() ? { ...parsedSavedPat, activities: nonDemoActs } : parsedSavedPat;
            }
          }
        }
      } catch { }
    }
    if (isInitialCleanMode()) {
      return {
        ...baseDoc,
        companyName: organization.name || 'Mi Empresa',
        companyNit: organization.nit || '',
        status: 'BORRADOR',
        activities: [],
        sstLeaderSignature: {
          ...baseDoc.sstLeaderSignature,
          name: sstResponsible.fullName || 'Responsable del SG-SST',
          licenseOrId: sstResponsible.licenseNumber ? `Licencia SST ${sstResponsible.licenseNumber}` : 'Pendiente de registro',
          signed: false,
          signedAt: undefined
        },
        copasstSignature: {
          ...baseDoc.copasstSignature,
          name: 'Representante COPASST / Vigía SST',
          signed: false,
          signedAt: undefined
        },
        employerSignature: {
          ...baseDoc.employerSignature,
          name: sstResponsible.managerName || 'Representante Legal',
          licenseOrId: sstResponsible.managerDocNumber ? `C.C. ${sstResponsible.managerDocNumber}` : '',
          signed: false,
          signedAt: undefined
        }
      };
    }
    return baseDoc;
  });

  const annualPlanMetrics = useMemo(() => {
    return calculateAnnualPlanMetrics(annualWorkPlanDocument, new Date().getMonth() + 1);
  }, [annualWorkPlanDocument]);

  const addAnnualPlanActivity = useCallback((activity: Omit<AnnualPlanActivityItem, 'id' | 'code' | 'history'>): AnnualPlanActivityItem => {
    const nowIso = new Date().toISOString().substring(0, 10);
    const newCount = annualWorkPlanDocument.activities.length + 1;
    const code = `PAT-${String(newCount).padStart(3, '0')}`;
    const newId = `pat-act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const authorUser = sstResponsible.fullName || activity.primaryResponsible || 'Responsable SG-SST';

    const newActivity: AnnualPlanActivityItem = {
      ...activity,
      id: newId,
      code,
      history: [
        {
          id: `h-${Date.now()}`,
          date: nowIso,
          user: authorUser,
          action: 'CREADA',
          detail: `Actividad registrada en el Plan Anual para ${activity.scheduledMonths.length} meses programados`
        }
      ]
    };

    setAnnualWorkPlanDocument(prev => {
      const exists = prev.activities.some(
        a => a.id === newId || (a.title.trim().toLowerCase() === activity.title.trim().toLowerCase() && a.category === activity.category)
      );
      if (exists) return prev;
      const nextDoc = {
        ...prev,
        activities: [newActivity, ...prev.activities]
      };
      if (typeof window !== 'undefined') {
        try {
          safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(nextDoc));
          const activeNitKey = normalizeNitKey(organization.nit);
          if (activeNitKey) {
            saveTenantDatabase(activeNitKey, { annualWorkPlanDocument: nextDoc });
          }
        } catch { }
      }
      return nextDoc;
    });

    setSstStandards(prev => {
      const next = prev.map(s => {
        if (s.id === 'std-2.1.4' || s.id === 'std-art3-4' || s.id === 'std-art9-8' || s.actionType === 'ANNUAL_PLAN') {
          const nextStatus: SstStandardStatus = s.status === 'CUMPLE' ? 'CUMPLE' : 'EN_PROCESO';
          return {
            ...s,
            status: nextStatus,
            notes: s.notes || `Actividad ${code} (${activity.title}) programada en el Plan Anual de Trabajo.`
          };
        }
        return s;
      });
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_sst_standards_v1', JSON.stringify(next));
          const activeNitKey = normalizeNitKey(organization.nit);
          if (activeNitKey) {
            saveTenantDatabase(activeNitKey, { sstStandards: next });
          }
        } catch { }
      }
      return next;
    });

    showNotification(`Actividad ${code} agregada exitosamente al Plan Anual de Trabajo`, 'success');
    return newActivity;
  }, [annualWorkPlanDocument.activities.length, sstResponsible.fullName, organization.nit, showNotification]);

  const pushPatNotificationToFeed = useCallback((item: {
    title: string;
    detail: string;
    moduleLabel: string;
    severity?: 'INFO' | 'SUCCESS' | 'WARNING';
    emailTo?: string;
  }) => {
    if (typeof window === 'undefined') return;
    try {
      const tid = resolveCurrentTenantId();
      const feedKey = tid && tid !== 'default' ? `agae_platform_updates_feed_v1_${tid}` : 'agae_platform_updates_feed_v1';
      const feedRaw = localStorage.getItem(feedKey);
      const existingFeed = feedRaw ? JSON.parse(feedRaw) : [];
      const nowIso = new Date().toISOString();
      const newEntry = {
        id: `pat-feed-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        date: nowIso.substring(0, 10),
        createdAt: nowIso,
        timestamp: nowIso,
        message: `${item.title}${item.detail ? ` — ${item.detail}` : ''}`,
        title: item.title,
        description: item.detail + (item.emailTo ? ` (Notificación enviada a: ${item.emailTo})` : ''),
        module: item.moduleLabel,
        type: item.severity || 'INFO',
        read: false
      };
      const updatedFeed = [newEntry, ...(Array.isArray(existingFeed) ? existingFeed : [])].slice(0, 80);
      localStorage.setItem(feedKey, JSON.stringify(updatedFeed));
      window.dispatchEvent(new CustomEvent('agae-platform-notifications-updated', { detail: updatedFeed }));
    } catch { }
  }, []);

  const linkModuleActivityToAnnualPlan = useCallback((params: {
    config: LinkToAnnualPlanConfig;
    title: string;
    description?: string;
    objective?: string;
    category: AnnualPlanCategory;
    legalBasis?: string;
    expectedEvidences?: string;
    originRecordId: string;
    originRecordCode?: string;
    linkedModule: LinkedModuleReference;
  }): AnnualPlanActivityItem | null => {
    const {
      config,
      title,
      description,
      objective,
      category,
      legalBasis,
      expectedEvidences,
      originRecordId,
      originRecordCode,
      linkedModule
    } = params;

    if (!config || !config.enabled) return null;

    const nowIso = new Date().toISOString().substring(0, 10);
    const authorUser = sstResponsible.fullName || config.responsibleName || 'Responsable SG-SST';
    const startDate = config.startDate || nowIso;
    const startMonth = Math.max(1, Math.min(12, parseInt(startDate.split('-')[1] || '1', 10) || 1));

    // MODO 1: Vincular con una actividad YA EXISTENTE en el Plan Anual
    if (config.mode === 'EXISTING' && config.existingActivityId) {
      let updatedRef: AnnualPlanActivityItem | null = null;
      setAnnualWorkPlanDocument(prev => {
        const nextActivities = prev.activities.map(act => {
          if (act.id !== config.existingActivityId) return act;

          const hasMonthOcc = act.monthlyOccurrences.some(occ => occ.month === startMonth);
          const nextOccurrences: MonthScheduleItem[] = hasMonthOcc
            ? act.monthlyOccurrences.map(occ => {
              if (occ.month !== startMonth) return occ;
              return {
                ...occ,
                scheduledDate: startDate || occ.scheduledDate,
                linkedModuleId: originRecordId,
                observations: `Vinculada a ${linkedModule.label} (${originRecordCode || originRecordId}): ${title}`
              };
            })
            : [
              ...act.monthlyOccurrences,
              {
                id: `occ-${act.code.toLowerCase()}-m${startMonth}-${Date.now()}`,
                month: startMonth,
                monthName: MONTH_NAMES[startMonth - 1],
                scheduledDate: startDate,
                periodLabel: `${formatPeriodicityLabel(act.periodicity)} - ${MONTH_NAMES[startMonth - 1]}`,
                status: 'PROGRAMADA' as const,
                linkedModuleId: originRecordId,
                observations: `Vinculada desde ${linkedModule.label} (${originRecordCode || originRecordId})`
              }
            ].sort((a, b) => a.month - b.month);

          const nextScheduledMonths = Array.from(new Set([...act.scheduledMonths, startMonth])).sort((a, b) => a - b);

          const updatedAct: AnnualPlanActivityItem = {
            ...act,
            scheduledMonths: nextScheduledMonths,
            monthlyOccurrences: nextOccurrences,
            linkedModule: act.linkedModule || {
              ...linkedModule,
              referenceId: originRecordId,
              referenceName: title
            },
            originRecordId: act.originRecordId || originRecordId,
            originRecordCode: act.originRecordCode || originRecordCode,
            history: [
              {
                id: `h-link-${Date.now()}`,
                date: nowIso,
                user: authorUser,
                action: 'EDITADA',
                detail: `Actividad operativa [${originRecordCode || originRecordId}] "${title}" vinculada desde ${linkedModule.label} para ${MONTH_NAMES[startMonth - 1]} (${startDate}).`
              },
              ...act.history
            ]
          };
          updatedRef = updatedAct;
          return updatedAct;
        });

        const nextDoc = { ...prev, activities: nextActivities };
        if (typeof window !== 'undefined') {
          try {
            safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(nextDoc));
            const activeNitKey = normalizeNitKey(organization.nit);
            if (activeNitKey) saveTenantDatabase(activeNitKey, { annualWorkPlanDocument: nextDoc });
          } catch { }
        }
        return nextDoc;
      });

      pushPatNotificationToFeed({
        title: `Actividad vinculada al Plan Anual (${originRecordCode || 'SG-SST'})`,
        detail: `"${title}" quedó conectada con el Plan Anual de Trabajo para ${startDate}. Responsable: ${config.responsibleName || authorUser}.`,
        moduleLabel: linkedModule.label,
        severity: 'INFO',
        emailTo: config.emailNotificationEnabled ? (config.responsibleName || authorUser) : undefined
      });
      return updatedRef;
    }

    // MODO 2: Crear una actividad NUEVA en el Plan Anual con generación automática de ocurrencias independientes
    const newCount = annualWorkPlanDocument.activities.length + 1;
    const code = `PAT-${String(newCount).padStart(3, '0')}`;
    const newId = `pat-act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const parsedStartYear = parseInt(startDate.split('-')[0] || '', 10);
    const effectiveYear =
      Number.isFinite(parsedStartYear) && parsedStartYear >= 2000
        ? parsedStartYear
        : annualWorkPlanDocument.year;
    const effectiveEndDate = config.endDate || `${effectiveYear}-12-31`;

    const occurrences = generateOccurrencesForPeriodicity({
      activityCode: code,
      periodicity: config.periodicity,
      startDate,
      endDate: effectiveEndDate,
      scheduledMonths: config.scheduledMonths,
      customScheduledDates: config.customScheduledDates,
      year: effectiveYear,
      originRecordId
    });

    const derivedMonths = Array.from(new Set(occurrences.map(o => o.month))).sort((a, b) => a - b);

    const newActivity: AnnualPlanActivityItem = {
      id: newId,
      code,
      category,
      title,
      description: description || `Actividad programada y sincronizada desde ${linkedModule.label}.`,
      objective: objective || config.targetGoal || `Garantizar la ejecución y verificación de ${title} dentro del SG-SST.`,
      legalBasis: legalBasis || 'Decreto 1072 de 2015 Art. 2.2.4.6.8 num. 7 y Resolución 0312 de 2019 Est. 2.4.1',
      requirementType: 'OBLIGACION_LEGAL',
      applicabilityCondition: 'Actividad operativa vinculada al Plan Anual de Trabajo.',
      periodicity: config.periodicity,
      primaryResponsible: config.responsibleName || authorUser,
      supportResponsible: config.supportResponsible || 'COPASST / Líder SG-SST',
      startDate,
      endDate: effectiveEndDate,
      scheduledMonths: derivedMonths,
      monthlyOccurrences: occurrences,
      customScheduledDates: config.periodicity === 'PERSONALIZADA' ? config.customScheduledDates : undefined,
      targetGoal: config.targetGoal || '100% de ejecución verificada',
      emailNotificationEnabled: config.emailNotificationEnabled ?? true,
      methodology: `Ejecución operativa en ${linkedModule.label} con sincronización automática de evidencias y cumplimiento.`,
      resources: {
        human: config.resourcesHuman || config.responsibleName || authorUser,
        technical: config.resourcesTechnical || `Módulo ${linkedModule.label} - Plataforma AGAE`,
        financial: config.resourcesFinancial || 0
      },
      expectedEvidences: expectedEvidences || 'Registro ejecutado y soporte documental verificado en el módulo de origen.',
      verificationCriterion: config.targetGoal || 'Actividad finalizada y verificada con soporte en el módulo operativo.',
      priority: config.priority || 'ALTA',
      linkedModule: {
        ...linkedModule,
        referenceId: originRecordId,
        referenceName: title
      },
      originRecordId,
      originRecordCode,
      observations: `Creada y vinculada desde ${linkedModule.label} (${originRecordCode || originRecordId}). Frecuencia: ${formatPeriodicityLabel(config.periodicity)} (${occurrences.length} ejecuciones independientes).`,
      isActive: true,
      history: [
        {
          id: `h-${Date.now()}`,
          date: nowIso,
          user: authorUser,
          action: 'CREADA',
          detail: `Vinculada desde ${linkedModule.label} (${originRecordCode || originRecordId}) con frecuencia ${formatPeriodicityLabel(config.periodicity)} y ${occurrences.length} ejecución(es) independiente(s).`
        }
      ]
    };

    setAnnualWorkPlanDocument(prev => {
      const nextDoc = {
        ...prev,
        activities: [newActivity, ...prev.activities]
      };
      if (typeof window !== 'undefined') {
        try {
          safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(nextDoc));
          const activeNitKey = normalizeNitKey(organization.nit);
          if (activeNitKey) saveTenantDatabase(activeNitKey, { annualWorkPlanDocument: nextDoc });
        } catch { }
      }
      return nextDoc;
    });

    pushPatNotificationToFeed({
      title: `Nueva Actividad en Plan Anual: ${code}`,
      detail: `"${title}" (${formatPeriodicityLabel(config.periodicity)} • ${occurrences.length} ejecución(es) independiente(s)). Responsable: ${newActivity.primaryResponsible}.`,
      moduleLabel: linkedModule.label,
      severity: 'SUCCESS',
      emailTo: config.emailNotificationEnabled ? newActivity.primaryResponsible : undefined
    });

    return newActivity;
  }, [annualWorkPlanDocument.activities.length, annualWorkPlanDocument.year, sstResponsible.fullName, organization.nit, pushPatNotificationToFeed]);

  const syncModuleExecutionToAnnualPlan = useCallback((params: {
    originId?: string;
    originCode?: string;
    category?: AnnualPlanCategory;
    moduleCode?: LinkedModuleReference['code'];
    titleMatch?: string;
    executionDate: string;
    responsibleName?: string;
    evidenceFileName?: string;
    evidenceUrl?: string;
    description?: string;
    targetMonth?: number;
    targetStatus?: 'EJECUTADA_PENDIENTE_VERIFICACION' | 'CUMPLIDA_VERIFICADA';
  }) => {
    const execDate = params.executionDate || new Date().toISOString().substring(0, 10);
    const execMonth = params.targetMonth || Math.max(1, Math.min(12, parseInt(execDate.split('-')[1] || '1', 10) || (new Date().getMonth() + 1)));
    const authorUser = params.responsibleName || sstResponsible.fullName || 'Responsable SG-SST';
    const nextOccStatus = params.targetStatus || 'EJECUTADA_PENDIENTE_VERIFICACION';

    setAnnualWorkPlanDocument(prev => {
      let matchedAny = false;
      const nextActivities = prev.activities.map(act => {
        if (!act.isActive) return act;

        const matchesDirectOrigin =
          (params.originId && (
            act.originRecordId === params.originId ||
            act.linkedModule?.referenceId === params.originId ||
            act.monthlyOccurrences.some(o => o.linkedModuleId === params.originId)
          )) ||
          (params.originCode && (
            act.originRecordCode === params.originCode ||
            act.linkedModule?.referenceId === params.originCode ||
            act.monthlyOccurrences.some(o => o.linkedModuleId === params.originCode)
          ));

        const matchesTitleAndModule =
          !matchesDirectOrigin &&
          !!params.titleMatch &&
          (!params.moduleCode || act.linkedModule?.code === params.moduleCode) &&
          (act.title || '').toLowerCase().includes(params.titleMatch.toLowerCase());

        const matchesCategoryFallback =
          !matchesDirectOrigin &&
          !matchesTitleAndModule &&
          !params.originId &&
          !params.originCode &&
          params.category &&
          act.category === params.category &&
          (!params.moduleCode || act.linkedModule?.code === params.moduleCode);

        const matchesTitleFallback =
          !matchesDirectOrigin &&
          params.titleMatch &&
          act.title.toLowerCase().includes(params.titleMatch.toLowerCase());

        if (!matchesDirectOrigin && !matchesTitleAndModule && !matchesCategoryFallback) {
          return act;
        }

        // Identificar ÚNICAMENTE la ocurrencia del mes de ejecución (nunca marcar meses futuros si se ejecutó una sola vez)
        let targetOccId: string | undefined;

        // 1. Ocurrencia en el mes de ejecución explícitamente vinculada a este originId / originCode
        const exactMonthLinkedOcc = act.monthlyOccurrences.find(
          o =>
            o.month === execMonth &&
            o.status !== 'CUMPLIDA_VERIFICADA' &&
            o.status !== 'CANCELADA' &&
            ((params.originId && o.linkedModuleId === params.originId) ||
              (params.originCode && o.linkedModuleId === params.originCode))
        );
        if (exactMonthLinkedOcc) {
          targetOccId = exactMonthLinkedOcc.id;
        } else {
          // 2. Ocurrencia pendiente del mes exacto de ejecución
          const monthPendingOcc = act.monthlyOccurrences.find(
            o =>
              o.month === execMonth &&
              o.status !== 'CUMPLIDA_VERIFICADA' &&
              o.status !== 'EJECUTADA_PENDIENTE_VERIFICACION' &&
              o.status !== 'CANCELADA'
          ) || act.monthlyOccurrences.find(
            o => o.month === execMonth && o.status !== 'CUMPLIDA_VERIFICADA' && o.status !== 'CANCELADA'
          );

          if (monthPendingOcc) {
            targetOccId = monthPendingOcc.id;
          } else if (act.monthlyOccurrences.length === 1) {
            // 3. Solo si es una actividad ÚNICA (1 sola ocurrencia en el año), permitir marcarla aunque se ejecute en otro mes
            const singleOcc = act.monthlyOccurrences[0];
            if (singleOcc && singleOcc.status !== 'CUMPLIDA_VERIFICADA' && singleOcc.status !== 'CANCELADA') {
              targetOccId = singleOcc.id;
            }
          }
        }

        if (!targetOccId) return act;
        matchedAny = true;

        const nextOccurrences = act.monthlyOccurrences.map(occ => {
          if (occ.id !== targetOccId) return occ;
          return {
            ...occ,
            status: nextOccStatus,
            executionDate: execDate,
            registeredBy: authorUser,
            executionDescription: params.description || `Ejecución sincronizada automáticamente desde ${act.linkedModule?.label || 'módulo operativo'}.`,
            evidenceFileName: params.evidenceFileName || occ.evidenceFileName || `Soporte-${params.originCode || act.code}-${execDate}.pdf`,
            evidenceUrl: params.evidenceUrl || occ.evidenceUrl,
            linkedModuleId: params.originId || params.originCode || occ.linkedModuleId,
            ...(nextOccStatus === 'CUMPLIDA_VERIFICADA'
              ? { verifiedBy: authorUser, verifiedDate: execDate }
              : {}),
            observations: params.description || `Ejecutada en módulo operativo (${execDate}) — Pendiente verificación en Plan de Trabajo.`
          };
        });

            return {
              ...act,
              monthlyOccurrences: nextOccurrences,
              history: [
                {
                  id: `h-sync-${Date.now()}`,
                  date: execDate,
                  user: authorUser,
                  action: (nextOccStatus === 'CUMPLIDA_VERIFICADA' ? 'VERIFICADA' : 'EJECUTADA') as 'VERIFICADA' | 'EJECUTADA',
                  detail: `Sincronización desde módulo operativo (${MONTH_NAMES[execMonth - 1]}): ${params.description || 'Actividad ejecutada'} — ${nextOccStatus === 'EJECUTADA_PENDIENTE_VERIFICACION' ? 'Pendiente verificación' : 'Verificada'}. Evidencia: ${params.evidenceFileName || params.originCode || 'Registrada'}`
                },
                ...act.history
              ]
            };
          });

      if (!matchedAny) return prev;

      const nextDoc = { ...prev, activities: nextActivities };
      if (typeof window !== 'undefined') {
        try {
          safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(nextDoc));
          const activeNitKey = normalizeNitKey(organization.nit);
          if (activeNitKey) saveTenantDatabase(activeNitKey, { annualWorkPlanDocument: nextDoc });
        } catch { }
      }
      return nextDoc;
    });

    pushPatNotificationToFeed({
      title: `Cumplimiento Sincronizado en Plan Anual`,
      detail: `${params.description || 'Actividad ejecutada y verificada'} (${execDate}). Evidencia: ${params.evidenceFileName || params.originCode || 'Validada'}.`,
      moduleLabel: 'Plan Anual de Trabajo',
      severity: 'SUCCESS'
    });
  }, [sstResponsible.fullName, organization.nit, pushPatNotificationToFeed]);

  const syncModuleRescheduleToAnnualPlan = useCallback((params: {
    originId?: string;
    originCode?: string;
    newDate: string;
    reason: string;
    userName?: string;
  }) => {
    if (!params.newDate) return;
    const nowIso = new Date().toISOString().substring(0, 10);
    const authorUser = params.userName || sstResponsible.fullName || 'Responsable SG-SST';
    const newMonth = Math.max(1, Math.min(12, parseInt(params.newDate.split('-')[1] || '1', 10) || 1));

    setAnnualWorkPlanDocument(prev => {
      let changed = false;
      const nextActivities = prev.activities.map(act => {
        const matches =
          (params.originId && (
            act.originRecordId === params.originId ||
            act.linkedModule?.referenceId === params.originId ||
            act.monthlyOccurrences.some(o => o.linkedModuleId === params.originId)
          )) ||
          (params.originCode && (
            act.originRecordCode === params.originCode ||
            act.linkedModule?.referenceId === params.originCode ||
            act.monthlyOccurrences.some(o => o.linkedModuleId === params.originCode)
          ));

        if (!matches) return act;
        changed = true;

        // Encontrar la ocurrencia vinculada o la primera pendiente para actualizar sin duplicar eventos
        const linkedOcc = act.monthlyOccurrences.find(
          o =>
            (params.originId && o.linkedModuleId === params.originId) ||
            (params.originCode && o.linkedModuleId === params.originCode)
        ) || act.monthlyOccurrences.find(o => o.status === 'PROGRAMADA' || o.status === 'REPROGRAMADA' || o.status === 'VENCIDA');

        const targetOccId = linkedOcc?.id;
        const nextOccurrences = act.monthlyOccurrences.map(occ => {
          if (occ.id !== targetOccId) return occ;
          return {
            ...occ,
            month: newMonth,
            monthName: MONTH_NAMES[newMonth - 1],
            status: 'REPROGRAMADA' as const,
            reprogrammedNewDate: params.newDate,
            reprogrammedReason: params.reason
          };
        });

        const nextScheduledMonths = Array.from(new Set(nextOccurrences.map(o => o.month))).sort((a, b) => a - b);

        return {
          ...act,
          scheduledMonths: nextScheduledMonths,
          monthlyOccurrences: nextOccurrences,
          history: [
            {
              id: `h-resc-${Date.now()}`,
              date: nowIso,
              user: authorUser,
              action: 'REPROGRAMADA' as const,
              detail: `Reprogramada desde módulo de origen para ${params.newDate}. Motivo: ${params.reason}`
            },
            ...act.history
          ]
        };
      });

      if (!changed) return prev;
      const nextDoc = { ...prev, activities: nextActivities };
      if (typeof window !== 'undefined') {
        try {
          safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(nextDoc));
          const activeNitKey = normalizeNitKey(organization.nit);
          if (activeNitKey) saveTenantDatabase(activeNitKey, { annualWorkPlanDocument: nextDoc });
        } catch { }
      }
      return nextDoc;
    });

    pushPatNotificationToFeed({
      title: `Actividad Reprogramada en Calendario y Plan Anual`,
      detail: `Nueva fecha programada: ${params.newDate}. Motivo: ${params.reason}.`,
      moduleLabel: 'Plan Anual / Calendario',
      severity: 'WARNING'
    });
  }, [sstResponsible.fullName, organization.nit, pushPatNotificationToFeed]);
  // Caracterización Inteligente & Motor de Aplicabilidad
  // Saved draft (browser only). The public landing does not render characterization data, so there is no hydration mismatch.
  const [initialDraft] = useState(() => {
    if (typeof window === 'undefined') return null;
    const d = loadDraft();
    const draftName = d?.characterization?.identification?.razonSocial || '';
    if (
      draftName.includes('Logística & Manufactura Andina') ||
      draftName.includes('Logistica & Manufactura Andina') ||
      d?.characterization?.identification?.nit?.includes('901.458.923')
    ) {
      clearDraft();
      return null;
    }
    return d;
  });
  const [characterization, setCharacterization] = useState<CompanyCharacterization>(() => {
    if (typeof window !== 'undefined') {
      try {
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          if (isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa)) {
            return starkingCompanyCharacterization;
          }
          const sessionNit = devUser?.nit || (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
          const tenantChar = sessionNit ? loadTenantCharacterization(sessionNit) : null;
          if (tenantChar) {
            return withDerivedValues({ ...defaultCompanyCharacterization, ...tenantChar });
          }
          if (sessionNit && normalizeNitKey(initialDraft?.characterization?.identification?.nit) !== normalizeNitKey(sessionNit)) {
            return defaultCompanyCharacterization;
          }
        }
      } catch { }
    }
    return initialDraft ? withDerivedValues({ ...defaultCompanyCharacterization, ...initialDraft.characterization }) : defaultCompanyCharacterization;
  });
  const [applicabilityProfile, setApplicabilityProfile] = useState(() => evaluateApplicability(characterization));
  const [validationDecisions, setValidationDecisions] = useState<ValidationDecision[]>(initialValidationDecisions);
  const [characterizationHistory, setCharacterizationHistory] = useState<CharacterizationVersion[]>(initialCharacterizationHistory);
  const [isCharacterizationWizardOpen, setIsCharacterizationWizardOpen] = useState(false);
  const [activeWizardStep, setActiveWizardStep] = useState(initialDraft?.step || 1);

  // Portal View (Página Principal / Landing / Wizard / Demo / App)
  const [portalView, setPortalViewState] = useState<PortalView>('landing');

  const setPortalView = useCallback((view: PortalView, updateHistory = true) => {
    setPortalViewState(view);
    if (typeof window !== 'undefined' && updateHistory) {
      const targetUrl = view === 'landing' ? '/' : `/?vista=${view}`;
      const currentUrl = window.location.pathname + window.location.search;
      if (currentUrl !== targetUrl) {
        window.history.pushState({ portalView: view }, '', targetUrl);
      }
    }
  }, []);

  // --- Characterization draft state (managed directly by SmartCharacterizationWizard) ---
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(initialDraft?.savedAt ?? null);
  const [draftVersion, setDraftVersion] = useState(0);
  const [restoredDraftStep, setRestoredDraftStep] = useState<number | null>(initialDraft ? initialDraft.step || 1 : null);
  const draftReady = useRef(typeof window !== 'undefined');

  // --- Persistencia Transversal Aislada por Empresa (Multi-Tenant) ---
  const isPlatformHydrated = useRef(false);
  const isCloudHydrationInFlight = useRef(false);
  // Si un autoguardado se omitió mientras cargaban los datos de la nube, se repite al terminar la carga
  // (antes se perdía: los efectos no se volvían a ejecutar hasta el siguiente cambio).
  const saveSkippedDuringHydration = useRef(false);
  const [hydrationEpoch, setHydrationEpoch] = useState(0);
  // Trabajadores agregados mientras cargaban los datos de la nube: se conservan al restaurar la lista
  const workerIdsAddedDuringHydration = useRef<Set<string>>(new Set());
  // Resultados del Aula Virtual pública que el servidor dejó en la bandeja de la empresa
  const [pendingAulaResults, setPendingAulaResults] = useState<{ tenantKey: string; items: AulaPendingResult[] } | null>(null);
  const processedAulaBatch = useRef<object | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      let activeSessionNit = '';
      let isSessionStarking = false;
      try {
        const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
        if (devSessionStr) {
          const devUser = JSON.parse(devSessionStr);
          isSessionStarking = isStarkingAccount(devUser?.usuario) || isStarkingAccount(devUser?.empresa);
          activeSessionNit = devUser?.nit || (devUser?.usuario?.startsWith('admin.') ? devUser.usuario.replace('admin.', '') : '');
        }
      } catch { }

      const tenantDb = activeSessionNit && !isSessionStarking ? loadTenantDatabase(activeSessionNit) : null;
      const isClean = localStorage.getItem('agae_is_clean_client_env') === 'true';

      // Si hay una empresa cliente activa, usar exclusivamente su propia base de datos aislada
      const parsed = activeSessionNit && !isSessionStarking
        ? (tenantDb?.coreState || { findings: [], acpmActions: [], assets: [], evidences: [], tasks: [] })
        : (() => {
          syncInspectionRecordsToCoreState();
          const saved = localStorage.getItem('agae_solutions_core_state_v1');
          return saved ? JSON.parse(saved) : null;
        })();

      if (parsed) {
        if (Array.isArray(parsed.findings)) {
          setFindings(isClean ? parsed.findings.filter((f: any) => !f.id?.startsWith('find-00') && !f.id?.startsWith('find-ins-')) : parsed.findings);
        }
        if (Array.isArray(parsed.acpmActions)) {
          setAcpmActions(isClean ? parsed.acpmActions.filter((a: any) => !a.id?.startsWith('acpm-0') && !a.id?.startsWith('acpm-ins-') && !a.code?.includes('ACPM-INS-')) : parsed.acpmActions);
        }
        if (Array.isArray(parsed.assets)) {
          if (!isClean) {
            const existingCodes = new Set(parsed.assets.map((a: any) => String(a.code || '').toUpperCase().trim()));
            const missingSeedAssets = initialSharedAssets.filter(
              seed => !existingCodes.has(String(seed.code || '').toUpperCase().trim())
            );
            setAssets([...parsed.assets, ...missingSeedAssets]);
          } else {
            setAssets(parsed.assets);
          }
        }
        if (Array.isArray(parsed.tasks)) {
          setTasks(isClean ? parsed.tasks.filter((t: any) => !t.id?.startsWith('task-onb-') && !t.id?.startsWith('task-00')) : parsed.tasks);
        }

        // Reconciliar inspecciones realizadas desde QR / Inspecciones móviles con el catálogo de Activos
        try {
          const storedInspections = getStoredInspectionRecords();
          if (Array.isArray(storedInspections) && storedInspections.length > 0) {
            const completedAssetInspections = storedInspections.filter(
              r => r.status === 'REALIZADA' && (r.assetId || r.assetCode || r.optionalAssetTag || (r.code && r.code.includes('INSP-')))
            );

            if (completedAssetInspections.length > 0) {
              setAssets(prev => prev.map(asset => {
                const normCode = (asset.code || '').toUpperCase().trim();
                const matches = completedAssetInspections.filter(r =>
                  (r.assetId && r.assetId === asset.id) ||
                  (r.assetCode && r.assetCode.toUpperCase().trim() === normCode) ||
                  (r.optionalAssetTag && r.optionalAssetTag.toUpperCase().trim() === normCode) ||
                  (r.code && r.code.toUpperCase().includes(normCode))
                );
                if (matches.length === 0) return asset;
                matches.sort((a, b) => (b.executionDate || b.createdAt || '').localeCompare(a.executionDate || a.createdAt || ''));
                const latest = matches[0];
                const latestDate = latest.executionDate || latest.createdAt?.substring(0, 10) || asset.lastInspectionDate;
                const hasIssues = (latest.findingsCount || 0) > 0 || (latest.criticalFindings || 0) > 0;
                const nextDate = new Date(new Date(latestDate).getTime() + 30 * 86400000).toISOString().substring(0, 10);
                return {
                  ...asset,
                  lastInspectionDate: latestDate,
                  nextInspectionDate: nextDate,
                  status: hasIssues ? 'REVISION_PENDIENTE' : 'OPERATIVO'
                };
              }));

              setPreventionControlsGlobalState(prev => {
                const existingCodes = new Set((prev?.safetyInspections || []).map(i => i.consecutive || i.id));
                const newItems: PeriodicSafetyInspection[] = [];
                completedAssetInspections.forEach(rec => {
                  const code = rec.code || rec.id;
                  syncModuleExecutionToAnnualPlan({
                    originId: rec.id,
                    originCode: rec.code,
                    category: 'INSPECCIONES_SEGURIDAD',
                    moduleCode: 'INSPECTIONS',
                    executionDate: rec.executionDate || rec.scheduledDate || new Date().toISOString().substring(0, 10),
                    responsibleName: rec.inspectorSst || 'Inspector SST',
                    evidenceFileName: `Acta-Inspeccion-${code}.pdf`,
                    description: `Inspección finalizada y firmada (${code}): ${rec.areaLocation || 'Inspección SST'}`
                  });
                  if (existingCodes.has(code)) return;
                  existingCodes.add(code);
                  const hasIssues = (rec.findingsCount || 0) > 0 || (rec.criticalFindings || 0) > 0;
                  newItems.push({
                    id: rec.id || `insp-qr-${Date.now()}`,
                    consecutive: code,
                    inspectionDate: rec.executionDate || rec.scheduledDate || new Date().toISOString().substring(0, 10),
                    category: rec.category === 'EQUIPOS_EMERGENCIA' || rec.category === 'BOTIQUINES'
                      ? 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES'
                      : rec.category === 'VEHICULOS'
                        ? 'MAQUINARIA_PESADA_MONTACARGAS'
                        : 'HERRAMIENTAS_MANUALES_Y_DE_PODER',
                    areaLocation: rec.areaLocation || 'Área Operativa',
                    scheduledFrequency: 'MENSUAL',
                    inspectors: {
                      sstLeaderName: rec.inspectorSst || 'Inspector SST (Código QR)',
                      copasstRepresentativeName: 'Delegado COPASST',
                      areaSupervisorName: 'Supervisor de Área'
                    },
                    copasstActaRef: 'Inspección Móvil QR Registrada',
                    checklistItems: (rec.items || []).map((it, idx) => ({
                      id: it.criterionId || `item-${idx}`,
                      code: it.code || `${idx + 1}`,
                      question: it.question,
                      status: it.response === 'CONFORME' ? 'CONFORME' : it.response === 'NO_CONFORME' ? 'NO_CONFORME' : 'NO_APLICA',
                      findingDescription: it.observations,
                      severity: it.findingCriticality === 'CRITICO' ? 'CRITICA' : it.findingCriticality === 'ALTO' ? 'MAYOR' : 'MENOR',
                      correctiveAction: it.immediateAction
                    })),
                    compliancePercentage: rec.complianceScore ?? 100,
                    criticalFindingsCount: rec.criticalFindings || 0,
                    totalFindingsCount: rec.findingsCount || 0,
                    linkedAcpmIds: [],
                    status: hasIssues ? 'CON_HALLAZGOS_EN_ACPM' : 'EJECUTADA_CONFORME',
                    assetId: rec.assetId,
                    assetCode: rec.assetCode || rec.optionalAssetTag,
                    assetName: rec.templateName?.replace('Inspección de Activo: ', '').replace('Inspección Técnica • ', '') || undefined,
                    signatureUrl: rec.signatureDataUrl || rec.signatures?.sstSignatureUrl,
                    signatures: rec.signatures || (rec.signatureDataUrl ? {
                      sstSigned: true,
                      sstSignatureUrl: rec.signatureDataUrl,
                      sstSignedAt: rec.executionDate || rec.scheduledDate,
                      executedByName: rec.executedByName || rec.inspectorSst || 'Inspector Responsable',
                      executedByRole: rec.executedByRole || 'Líder SST / Inspector'
                    } : undefined)
                  });
                });
                if (newItems.length === 0) return prev;
                return {
                  ...prev,
                  safetyInspections: [...newItems, ...(prev?.safetyInspections || [])]
                };
              });
            }
          }
        } catch (e) {
          console.warn('Error reconciliando inspecciones con activos:', e);
        }

        if (Array.isArray(parsed.evidences)) {
          setEvidences(parsed.evidences);
        }

        if (activeSessionNit && !isSessionStarking) {
          let cleanTenantWorkers = Array.isArray(tenantDb?.workers)
            ? deduplicateWorkers(tenantDb!.workers.filter((w: any) => !isMockDemoWorker(w)))
            : [];
          if (cleanTenantWorkers.length === 0) {
            try {
              const localRaw = localStorage.getItem('agae_master_workers_v1');
              const lastCompanyUser = localStorage.getItem('agae_active_company_user');
              let sessionUsuario = '';
              const devSessionStr = sessionStorage.getItem('agae360-dev-session') || localStorage.getItem('agae360-dev-session');
              if (devSessionStr) sessionUsuario = JSON.parse(devSessionStr)?.usuario || '';
              if (localRaw && (!lastCompanyUser || !sessionUsuario || lastCompanyUser === sessionUsuario)) {
                const parsedLocal = JSON.parse(localRaw);
                if (Array.isArray(parsedLocal) && parsedLocal.length > 0) {
                  cleanTenantWorkers = deduplicateWorkers(parsedLocal.filter((w: any) => !isMockDemoWorker(w)));
                  if (cleanTenantWorkers.length > 0) {
                    saveTenantDatabase(activeSessionNit, { workers: cleanTenantWorkers });
                  }
                }
              }
            } catch { }
          }
          setWorkers(cleanTenantWorkers);
          if (tenantDb?.workers && cleanTenantWorkers.length !== tenantDb.workers.length) {
            saveTenantDatabase(activeSessionNit, { workers: cleanTenantWorkers });
          }
          const cleanWorkerIds = new Set(cleanTenantWorkers.filter((w: any) => w.status === 'ACTIVO' && w.hasSstResponsibilities).map((w: any) => w.id));
          const cleanWorkerDocs = new Set(cleanTenantWorkers.filter((w: any) => w.status === 'ACTIVO' && w.hasSstResponsibilities).map((w: any) => w.docNumber).filter(Boolean));
          if (tenantDb?.accountabilityState) {
            const savedAcc = tenantDb.accountabilityState as AccountabilityState;
            setAccountabilityState({
              ...INITIAL_ACCOUNTABILITY_STATE,
              ...savedAcc,
              patActivities: Array.isArray(savedAcc.patActivities)
                ? savedAcc.patActivities.filter((a: any) => !a.id?.startsWith('pat-0') && !a.assignedWorkerId?.startsWith('wrk-00'))
                : [],
              reports: Array.isArray(savedAcc.reports)
                ? savedAcc.reports.filter((r: any) =>
                  !r.workerId?.startsWith('wrk-00') &&
                  !r.id?.startsWith('rep-00') &&
                  !r.id?.startsWith('rep-2026-00') &&
                  (cleanWorkerIds.has(r.workerId) || (r.workerDocNumber && cleanWorkerDocs.has(r.workerDocNumber)))
                )
                : [],
              consolidatedReports: Array.isArray(savedAcc.consolidatedReports)
                ? savedAcc.consolidatedReports.filter((c: any) => !c.id?.startsWith('cons-202'))
                : []
            });
          } else {
            setAccountabilityState({
              ...INITIAL_ACCOUNTABILITY_STATE,
              patActivities: [],
              reports: [],
              consolidatedReports: []
            });
          }
          if (tenantDb?.policyObjectivesState && tenantDb.policyObjectivesState.policy) {
            setPolicyObjectivesState({
              policy: {
                ...INITIAL_SST_POLICY,
                ...tenantDb.policyObjectivesState.policy,
                additionalPolicies: Array.isArray(tenantDb.policyObjectivesState.policy.additionalPolicies)
                  ? tenantDb.policyObjectivesState.policy.additionalPolicies
                  : []
              },
              objectives: Array.isArray(tenantDb.policyObjectivesState.objectives)
                ? tenantDb.policyObjectivesState.objectives
                : []
            });
          }
          if (tenantDb?.trainingState) {
            const savedTraining = tenantDb.trainingState;
            setTrainingState({
              ...INITIAL_TRAINING_STATE,
              ...savedTraining,
              activities: Array.isArray(savedTraining.activities) ? savedTraining.activities : [],
              planActivities: Array.isArray(savedTraining.planActivities)
                ? savedTraining.planActivities.filter((a: any) => !a.id?.startsWith('act-cap-0'))
                : [],
              attendanceRecords: Array.isArray(savedTraining.attendanceRecords) ? savedTraining.attendanceRecords : [],
              inductions: Array.isArray(savedTraining.inductions)
                ? savedTraining.inductions.filter((ind: any) =>
                  !ind.id?.startsWith('ind-00') &&
                  !ind.workerName?.includes('Carlos Alberto Mendoza') &&
                  !ind.workerName?.includes('Mariana Restrepo') &&
                  (cleanWorkerIds.has(ind.workerId) || (ind.workerDocNumber && cleanWorkerDocs.has(ind.workerDocNumber)))
                )
                : [],
              certificates: Array.isArray(savedTraining.certificates)
                ? savedTraining.certificates.filter((cert: any) =>
                  !cert.id?.startsWith('cert-00') &&
                  !cert.companyName?.includes('Andina de Seguridad') &&
                  !cert.workerName?.includes('Carlos Alberto Mendoza') &&
                  !cert.workerName?.includes('Carlos Mario Mendoza') &&
                  (cleanWorkerIds.has(cert.workerId) || (cert.workerDocNumber && cleanWorkerDocs.has(cert.workerDocNumber)))
                )
                : [],
              evaluationRecords: Array.isArray(savedTraining.evaluationRecords) ? savedTraining.evaluationRecords : [],
              virtualCourses: stripSeedVirtualCourses(savedTraining.virtualCourses)
            });
          } else {
            setTrainingState(prev => ({
              ...prev,
              activities: [],
              planActivities: [],
              attendanceRecords: [],
              inductions: [],
              certificates: [],
              evaluationRecords: [],
              virtualCourses: []
            }));
          }
        } else {
          const savedWorkers = localStorage.getItem('agae_master_workers_v1');
          if (savedWorkers) {
            try {
              const parsedWorkers = JSON.parse(savedWorkers);
              if (Array.isArray(parsedWorkers)) {
                setWorkers(deduplicateWorkers(isClean ? parsedWorkers.filter((w: any) => !isMockDemoWorker(w)) : parsedWorkers));
              }
            } catch { }
          }
        }

        // Cargar Plan Anual de Trabajo persistido si existe
        let currentPat = annualWorkPlanDocument;
        try {
          const fallbackSavedPat = (() => {
            const savedPat = localStorage.getItem('agae_annual_work_plan_v1');
            return savedPat ? JSON.parse(savedPat) : null;
          })();
          const tenantPat = activeSessionNit && !isSessionStarking ? tenantDb?.annualWorkPlanDocument : null;
          const parsedPat =
            tenantPat && Array.isArray(tenantPat.activities) && tenantPat.activities.length > 0
              ? tenantPat
              : fallbackSavedPat || tenantPat;

          if (parsedPat && Array.isArray(parsedPat.activities)) {
            const sanitizeResp = (val?: string) => {
              if (!val) return '';
              if (
                val.includes('Marcela Rincón') ||
                val.includes('Fernando Ortiz Salazar') ||
                val.includes('Carlos Andrés Mendoza') ||
                val.includes('Diana Carolina Vargas')
              ) {
                return sstResponsible.fullName || 'Responsable del SG-SST';
              }
              return val;
            };

            const cleanedActivities = isClean
              ? parsedPat.activities
                .filter((a: any) => {
                  const isUntouchedDemo =
                    /^pat-(2026|act)-\d{3}$/.test(a.id || '') &&
                    (a.primaryResponsible?.includes('Marcela Rincón') ||
                      a.primaryResponsible?.includes('Fernando Ortiz Salazar'));
                  return !isUntouchedDemo;
                })
                .map((a: any) => ({
                  ...a,
                  primaryResponsible: sanitizeResp(a.primaryResponsible),
                  supportResponsible: sanitizeResp(a.supportResponsible)
                }))
              : parsedPat.activities;

            currentPat = { ...parsedPat, activities: cleanedActivities };
            setAnnualWorkPlanDocument(currentPat);

            if (cleanedActivities.length > 0) {
              const hasExecuted = cleanedActivities.some((act: any) =>
                Array.isArray(act.monthlyOccurrences) &&
                act.monthlyOccurrences.some(
                  (occ: any) =>
                    occ.status === 'CUMPLIDA_VERIFICADA' ||
                    occ.status === 'EJECUTADA_PENDIENTE_VERIFICACION'
                )
              );
              const isApproved =
                parsedPat.status === 'APROBADO_VIGENTE' ||
                parsedPat.sstLeaderSignature?.signed ||
                parsedPat.employerSignature?.signed;
              setSstStandards(prev =>
                prev.map(s => {
                  if (s.id === 'std-2.1.4' || s.id === 'std-art3-4' || s.id === 'std-art9-8' || s.actionType === 'ANNUAL_PLAN') {
                    if (hasExecuted || isApproved || s.status === 'CUMPLE') {
                      return { ...s, status: 'CUMPLE' };
                    }
                    if (s.status === 'NO_EVALUADO') {
                      return { ...s, status: 'EN_PROCESO' };
                    }
                  }
                  return s;
                })
              );
            }
          }
        } catch { }

        if (Array.isArray(parsed.tasks) && !isClean) {
          let patModified = false;
          const reconciledTasks = parsed.tasks.map((t: Task) => {
            const resolved = resolvePatCategoryAndModule(t.type, t.linkedModuleCode, t.module);
            let updatedTask: Task = {
              ...t,
              targetTab: t.targetTab || resolved.targetTab,
              linkedSubTab: t.linkedSubTab || resolved.targetSubTab
            };

            // Verificar si ya existe en las actividades del PAT
            const alreadyInPat = currentPat.activities.some(
              a => (t.linkedPatActivityId && a.id === t.linkedPatActivityId) ||
                a.title.trim().toLowerCase() === t.title.trim().toLowerCase()
            );

            if (!alreadyInPat && t.linkToPat !== false) {
              const dueDate = t.dueDate || '2026-10-23';
              const scheduledMonth = Math.min(12, Math.max(1, new Date(dueDate).getMonth() + 1));
              const monthNames = [
                'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
              ];
              const patCount = currentPat.activities.length + 1;
              const patCode = `PAT-${String(patCount).padStart(3, '0')}`;
              const patId = `pat-act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

              const newPatAct: AnnualPlanActivityItem = {
                id: patId,
                code: patCode,
                category: resolved.category,
                title: t.title,
                description: t.description || `${t.title} programada en ${t.siteName || 'Sede Principal'}. Responsable: ${t.responsible}.`,
                objective: resolved.objective,
                legalBasis: resolved.legalBasis,
                requirementType: 'OBLIGACION_LEGAL',
                periodicity: 'PUNTUAL',
                primaryResponsible: t.responsible,
                startDate: dueDate,
                endDate: dueDate,
                scheduledMonths: [scheduledMonth],
                monthlyOccurrences: [
                  {
                    id: `occ-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                    month: scheduledMonth,
                    monthName: monthNames[scheduledMonth - 1] || 'Mes',
                    scheduledDate: dueDate,
                    status: t.status === 'COMPLETADA' ? 'CUMPLIDA_VERIFICADA' : 'PROGRAMADA',
                    linkedModuleId: t.id,
                    observations: `Actividad vinculada a ${resolved.displayModule}`
                  }
                ],
                methodology: resolved.methodology,
                resources: {
                  human: t.responsible,
                  technical: 'Plataforma AGAE SG-SST',
                  financial: 0
                },
                expectedEvidences: resolved.expectedEvidences,
                verificationCriterion: resolved.verificationCriterion,
                priority: t.priority === 'CRITICA' || t.priority === 'ALTA' ? 'ALTA' : t.priority === 'MEDIA' ? 'MEDIA' : 'BAJA',
                linkedModule: resolved.linkedModule,
                observations: `Conciliada automáticamente desde Mi Gestión. Estándar: ${t.linkedModuleCode || '2.1.4'}`,
                isActive: true,
                history: [
                  {
                    id: `h-${Date.now()}`,
                    date: new Date().toISOString().substring(0, 10),
                    user: 'Sistema AGAE SG-SST',
                    action: 'CREADA',
                    detail: 'Actividad vinculada automáticamente al Plan Anual de Trabajo'
                  }
                ]
              };

              currentPat = {
                ...currentPat,
                activities: [newPatAct, ...currentPat.activities]
              };
              updatedTask.linkedPatActivityId = patId;
              updatedTask.linkedPatActivityCode = patCode;
              patModified = true;
            }

            return updatedTask;
          });

          setTasks(reconciledTasks);
          if (patModified) {
            setAnnualWorkPlanDocument(currentPat);
            try {
              localStorage.setItem('agae_annual_work_plan_v1', JSON.stringify(currentPat));
            } catch { }
          }
        }
        // Sincronizar reportes ciudadanos públicos QR y conciliar vinculación con ACPM
        const publicQrReports = getPublicQrReports();
        const currentActions: AcpmAction[] = (Array.isArray(parsed.acpmActions) && parsed.acpmActions.length > 0)
          ? parsed.acpmActions
          : initialAcpmActions;

        if (publicQrReports.length > 0) {
          const reconciledPub = publicQrReports.map(r => {
            const match = currentActions.find(a =>
              (a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
              (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
              (r.linkedAcpmCode && a.code === r.linkedAcpmCode)
            );
            if (match) {
              return {
                ...r,
                status: 'VINCULADO_ACPM' as const,
                linkedAcpmId: r.linkedAcpmId || match.id,
                linkedAcpmCode: r.linkedAcpmCode || match.code,
                requiresAcpm: true
              };
            }
            return r;
          });

          try {
            localStorage.setItem('agae_qr_public_reports_v1', JSON.stringify(reconciledPub));
          } catch { }

          setCommunicationState(prev => {
            const existingKeys = new Set(prev.reports.map(r => r.consecutive || r.id));
            const fresh = reconciledPub.filter(r => !existingKeys.has(r.consecutive || r.id));
            const updatedExisting = prev.reports.map(r => {
              const match = currentActions.find(a =>
                (a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
                (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
                (r.linkedAcpmCode && a.code === r.linkedAcpmCode)
              );
              if (match) {
                return {
                  ...r,
                  status: 'VINCULADO_ACPM' as const,
                  linkedAcpmId: r.linkedAcpmId || match.id,
                  linkedAcpmCode: r.linkedAcpmCode || match.code,
                  requiresAcpm: true
                };
              }
              return r;
            });

            return {
              ...prev,
              reports: [...fresh, ...updatedExisting]
            };
          });
        }
      }

      // Hidratar y reconciliar Peligros, SGA, Higiene y Reportes de Trabajadores (Estándares 4.1.1 - 4.1.4)
      try {
        const savedHazards = localStorage.getItem('agae_hazards_global_state_v1');
        const customUserHazards = localStorage.getItem('agae_custom_user_hazards');
        let parsedCustom: Gtc45HazardItem[] = [];
        try {
          if (customUserHazards) parsedCustom = JSON.parse(customUserHazards);
        } catch (e) { }

        let currentHazards: HazardsIdentificationGlobalState = savedHazards
          ? JSON.parse(savedHazards)
          : {
            hazards: initialGtc45Hazards,
            unsafeReports: initialUnsafeReports,
            revisionLogs: initialRevisionLogs,
            chemicals: initialChemicalProducts,
            hygieneMeasurements: initialHygieneMeasurements,
            procedure: initialHazardsProcedure
          };

        // Reconciliar con peligros creados por el usuario para garantizar que NUNCA se borren
        if (Array.isArray(parsedCustom) && parsedCustom.length > 0) {
          const existingIds = new Set((currentHazards.hazards || []).map(h => h.id));
          const missingCustom = parsedCustom.filter(h => !existingIds.has(h.id));
          if (missingCustom.length > 0) {
            currentHazards = {
              ...currentHazards,
              hazards: [...missingCustom, ...(currentHazards.hazards || [])]
            };
          }
        }

        // Reconciliar con reportes públicos QR vinculados a IPEVR
        const publicReports = getPublicQrReports();
        const ipevrLinkedReports = publicReports.filter(
          r => r.linkedIpevr || r.requiresHazardMatrixReview || r.linkedHazardId || r.linkedHazardCode
        );

        if (ipevrLinkedReports.length > 0) {
          const existingReports = currentHazards.unsafeReports || [];
          const existingKeys = new Set(
            existingReports.map(r => r.id || r.consecutive || r.qrReportId)
          );

          const freshUnsafe = ipevrLinkedReports
            .filter(qr => !existingKeys.has(qr.id) && !existingKeys.has(qr.consecutive))
            .map(mapQrReportToUnsafeCondition);

          const updatedExisting = existingReports.map(r => {
            const match = ipevrLinkedReports.find(qr => qr.id === r.id || qr.consecutive === r.consecutive || qr.id === r.qrReportId);
            if (!match) return r;
            return {
              ...r,
              photoUrl: r.photoUrl || match.evidencePhotoUrl,
              linkedHazardId: r.linkedHazardId || match.linkedHazardId,
              linkedHazardCode: r.linkedHazardCode || match.linkedHazardCode,
              linkedHazardDescription: r.linkedHazardDescription || match.linkedHazardDescription,
              ipevrActionType: r.ipevrActionType || (match.linkedIpevrStatus === 'NUEVO_PELIGRO_SOLICITADO' ? 'NUEVO_PELIGRO_SOLICITADO' : match.linkedHazardId ? 'VINCULADO_EXISTENTE' : undefined)
            };
          });

          currentHazards = {
            ...currentHazards,
            unsafeReports: [...freshUnsafe, ...updatedExisting]
          };
        }

        const isCleanEnvHydration = localStorage.getItem('agae_is_clean_client_env') !== 'false';
        if (isCleanEnvHydration) {
          const cleanAreas = (organization.areas || []).filter(Boolean);
          const cleanProcs = isMockAndinaProcessesList(organization.processes)
            ? buildSuggestedProcessesFromCharacterization(characterization, null, cleanAreas)
            : organization.processes;
          if (isMockAndinaProcessesList(organization.processes)) {
            setOrganization(prev => {
              const preservedAreas = (prev.areas || []).filter(Boolean);
              return {
                ...prev,
                processes: cleanProcs,
                areas: preservedAreas.length > 0 ? preservedAreas : cleanProcs.map(p => p.name)
              };
            });
          }

          let filteredHazards = (currentHazards.hazards || []).filter(h => !isMockDemoHazardItem(h));
          const customUserHazards = filteredHazards.filter(h => !h.id?.startsWith('gtc-sug-'));
          const suggestedHazards = filteredHazards.filter(h => h.id?.startsWith('gtc-sug-'));
          const areaSet = new Set(cleanAreas.map(a => a.trim().toLowerCase()));
          const hasMismatchedSuggestedAreas =
            cleanAreas.length > 0 &&
            suggestedHazards.length > 0 &&
            (
              suggestedHazards.some(h => !areaSet.has((h.process || '').trim().toLowerCase())) ||
              cleanAreas.some(a => !filteredHazards.some(h => (h.process || '').trim().toLowerCase() === a.trim().toLowerCase()))
            );

          if (filteredHazards.length === 0 || suggestedHazards.length === filteredHazards.length || hasMismatchedSuggestedAreas) {
            const freshlySuggested = generateSuggestedHazardsForCharacterization(
              characterization,
              cleanProcs,
              cleanAreas,
              {
                economicActivity: organization.economicActivity,
                ciiu: organization.ciiu,
                name: organization.name,
                employeeCount: organization.employeeCount,
                contractorCount: organization.contractorCount,
                mainSiteName: organization.sites?.[0]?.name
              }
            );
            filteredHazards = [...customUserHazards, ...freshlySuggested];
          }

          currentHazards = {
            ...currentHazards,
            hazards: filteredHazards,
            unsafeReports: (currentHazards.unsafeReports || []).filter(r => !isMockDemoUnsafeReport(r)),
            revisionLogs: (currentHazards.revisionLogs || []).filter(rev => !isMockDemoRevisionLog(rev)),
            chemicals: (currentHazards.chemicals || []).filter(c => !isMockDemoChemicalProduct(c)),
            hygieneMeasurements: (currentHazards.hygieneMeasurements || []).filter(m => !isMockDemoHygieneItem(m))
          };

          setCommunicationState(prev => ({
            ...prev,
            reports: (prev.reports || []).filter(r => !isMockDemoUnsafeReport(r))
          }));

          try {
            localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(currentHazards));
            if (Array.isArray(parsedCustom)) {
              const cleanedCustom = parsedCustom.filter(h => !isMockDemoHazardItem(h));
              localStorage.setItem('agae_custom_user_hazards', JSON.stringify(cleanedCustom));
            }
          } catch { }
        }

        setHazardsGlobalState(currentHazards);
      } catch (errHazards) {
        console.warn('Error al hidratar estado de Peligros e IPEVR:', errHazards);
      }
    } catch (e) {
      console.warn('No se pudo hidratar estado local de AGAE:', e);
    } finally {
      isPlatformHydrated.current = true;
    }
  }, []);

  // Escuchar eventos en vivo de nuevos reportes QR (multiventana y formulario móvil público)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleNewPublicReport = (e: Event) => {
      const customEvent = e as CustomEvent<SstQrReport>;
      const report = customEvent.detail;
      if (!report) return;

      setCommunicationState(prev => {
        if (prev.reports.some(r => r.id === report.id || r.consecutive === report.consecutive)) {
          return prev;
        }
        return {
          ...prev,
          reports: [report, ...prev.reports]
        };
      });

      // Si el reporte requiere revisión en matriz IPEVR o está vinculado, incorporar a hazardsGlobalState
      const isIpevrLinked = !!report.linkedIpevr || !!report.requiresHazardMatrixReview || !!report.linkedHazardId || !!report.linkedHazardCode;
      if (isIpevrLinked) {
        setHazardsGlobalState(prev => {
          if (prev.unsafeReports.some(r => r.id === report.id || r.consecutive === report.consecutive || r.qrReportId === report.id)) {
            return prev;
          }
          return {
            ...prev,
            unsafeReports: [mapQrReportToUnsafeCondition(report), ...prev.unsafeReports]
          };
        });
      }

      const newFinding: Finding = {
        id: `find-${report.id}`,
        code: report.consecutive,
        title: `${report.reportType.replace(/_/g, ' ')}: ${report.description.slice(0, 90)}`,
        originModule: 'SST',
        originType: 'REPORTE_QR',
        originDetail: `Reporte Móvil QR - ${report.siteName} (${report.location})`,
        siteName: report.siteName,
        processName: 'Operaciones / SST',
        severity:
          report.priority === 'CRITICA_INMEDIATA'
            ? 'CRITICA'
            : report.priority === 'ALTA'
              ? 'MAYOR'
              : report.priority === 'MEDIA'
                ? 'MENOR'
                : 'OBSERVACION',
        description: report.description,
        reportedBy: report.isAnonymous ? 'Colaborador Anónimo (QR)' : report.reporterName || 'Colaborador QR',
        createdAt: report.reportDate,
        status: 'ABIERTO',
        legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.14',
        photos: report.evidencePhotoUrl ? [report.evidencePhotoUrl] : []
      };

      setFindings(prev => {
        if (prev.some(f => f.code === report.consecutive)) return prev;
        return [newFinding, ...prev];
      });

      showNotification(`✓ Nuevo reporte QR recibido: ${report.consecutive} (${report.siteName})`, 'info');
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'agae_qr_public_reports_v1' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setCommunicationState(prev => {
              const existingIds = new Set(prev.reports.map(r => r.id));
              const fresh = parsed.filter((r: SstQrReport) => !existingIds.has(r.id));
              if (fresh.length === 0) return prev;
              return {
                ...prev,
                reports: [...fresh, ...prev.reports]
              };
            });

            // Reconciliar con hazardsGlobalState.unsafeReports
            const ipevrLinked = parsed.filter(
              (r: SstQrReport) => r.linkedIpevr || r.requiresHazardMatrixReview || r.linkedHazardId || r.linkedHazardCode
            );
            if (ipevrLinked.length > 0) {
              setHazardsGlobalState(prev => {
                const existingKeys = new Set(prev.unsafeReports.map(r => r.id || r.consecutive || r.qrReportId));
                const fresh = ipevrLinked
                  .filter((qr: SstQrReport) => !existingKeys.has(qr.id) && !existingKeys.has(qr.consecutive))
                  .map(mapQrReportToUnsafeCondition);
                if (fresh.length === 0) return prev;
                return {
                  ...prev,
                  unsafeReports: [...fresh, ...prev.unsafeReports]
                };
              });
            }
          }
        } catch { }
      }

      if (
        e.key === 'agae_inspection_records_v2' ||
        e.key === 'agae_inspection_records_v1' ||
        e.key === 'agae_solutions_core_state_v1'
      ) {
        handleInspectionSync(e);
      }
    };

    const handleReportsSynced = (e: Event) => {
      const customEvent = e as CustomEvent<{ reports: SstQrReport[]; newReports: SstQrReport[] }>;
      const { reports: allSynced } = customEvent.detail || {};
      if (Array.isArray(allSynced) && allSynced.length > 0) {
        setCommunicationState(prev => {
          const existingIds = new Set(prev.reports.map(r => r.id || r.consecutive));
          const fresh = allSynced.filter(r => !existingIds.has(r.id) && !existingIds.has(r.consecutive));
          if (fresh.length === 0) return prev;
          return {
            ...prev,
            reports: [...fresh, ...prev.reports]
          };
        });

        const ipevrLinked = allSynced.filter(
          r => r.linkedIpevr || r.requiresHazardMatrixReview || r.linkedHazardId || r.linkedHazardCode
        );
        if (ipevrLinked.length > 0) {
          setHazardsGlobalState(prev => {
            const existingKeys = new Set(prev.unsafeReports.map(r => r.id || r.consecutive || r.qrReportId));
            const fresh = ipevrLinked
              .filter(qr => !existingKeys.has(qr.id) && !existingKeys.has(qr.consecutive))
              .map(mapQrReportToUnsafeCondition);
            if (fresh.length === 0) return prev;
            return {
              ...prev,
              unsafeReports: [...fresh, ...prev.unsafeReports]
            };
          });
        }
      }
    };

    const handleInspectionSync = (e: Event) => {
      try {
        syncInspectionRecordsToCoreState();
        const coreRaw = localStorage.getItem('agae_solutions_core_state_v1');
        if (coreRaw) {
          const parsed = JSON.parse(coreRaw);
          if (Array.isArray(parsed.findings)) {
            setFindings(parsed.findings);
          }
          if (Array.isArray(parsed.acpmActions)) {
            setAcpmActions(parsed.acpmActions);
          }
          if (Array.isArray(parsed.assets)) {
            setAssets(parsed.assets);
          }
        }

        // Reconciliar con inspecciones almacenadas
        try {
          const storedInspections = getStoredInspectionRecords();
          if (Array.isArray(storedInspections) && storedInspections.length > 0) {
            const completedAssetInspections = storedInspections.filter(
              r => r.status === 'REALIZADA' && (r.assetId || r.assetCode || r.optionalAssetTag || (r.code && r.code.includes('INSP-')))
            );

            if (completedAssetInspections.length > 0) {
              setAssets(prev => prev.map(asset => {
                const normCode = (asset.code || '').toUpperCase().trim();
                const matches = completedAssetInspections.filter(r =>
                  (r.assetId && r.assetId === asset.id) ||
                  (r.assetCode && r.assetCode.toUpperCase().trim() === normCode) ||
                  (r.optionalAssetTag && r.optionalAssetTag.toUpperCase().trim() === normCode) ||
                  (r.code && r.code.toUpperCase().includes(normCode))
                );
                if (matches.length === 0) return asset;
                matches.sort((a, b) => (b.executionDate || b.createdAt || '').localeCompare(a.executionDate || a.createdAt || ''));
                const latest = matches[0];
                const latestDate = latest.executionDate || latest.createdAt?.substring(0, 10) || asset.lastInspectionDate;
                const hasIssues = (latest.findingsCount || 0) > 0 || (latest.criticalFindings || 0) > 0;
                const nextDate = new Date(new Date(latestDate).getTime() + 30 * 86400000).toISOString().substring(0, 10);
                return {
                  ...asset,
                  lastInspectionDate: latestDate,
                  nextInspectionDate: nextDate,
                  status: hasIssues ? 'REVISION_PENDIENTE' : 'OPERATIVO'
                };
              }));

              setPreventionControlsGlobalState(prev => {
                const existingCodes = new Set((prev?.safetyInspections || []).map(i => i.consecutive || i.id));
                const newItems: PeriodicSafetyInspection[] = [];
                completedAssetInspections.forEach(rec => {
                  const code = rec.code || rec.id;
                  syncModuleExecutionToAnnualPlan({
                    originId: rec.id,
                    originCode: rec.code,
                    category: 'INSPECCIONES_SEGURIDAD',
                    moduleCode: 'INSPECTIONS',
                    executionDate: rec.executionDate || rec.scheduledDate || new Date().toISOString().substring(0, 10),
                    responsibleName: rec.inspectorSst || 'Inspector SST',
                    evidenceFileName: `Acta-Inspeccion-${code}.pdf`,
                    description: `Inspección finalizada y firmada (${code}): ${rec.areaLocation || 'Inspección SST'}`
                  });
                  if (existingCodes.has(code)) return;
                  existingCodes.add(code);
                  const hasIssues = (rec.findingsCount || 0) > 0 || (rec.criticalFindings || 0) > 0;
                  newItems.push({
                    id: rec.id || `insp-qr-${Date.now()}`,
                    consecutive: code,
                    inspectionDate: rec.executionDate || rec.scheduledDate || new Date().toISOString().substring(0, 10),
                    category: rec.category === 'EQUIPOS_EMERGENCIA' || rec.category === 'BOTIQUINES'
                      ? 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES'
                      : rec.category === 'VEHICULOS'
                        ? 'MAQUINARIA_PESADA_MONTACARGAS'
                        : 'HERRAMIENTAS_MANUALES_Y_DE_PODER',
                    areaLocation: rec.areaLocation || 'Área Operativa',
                    scheduledFrequency: 'MENSUAL',
                    inspectors: {
                      sstLeaderName: rec.inspectorSst || 'Inspector SST (Código QR)',
                      copasstRepresentativeName: 'Delegado COPASST',
                      areaSupervisorName: 'Supervisor de Área'
                    },
                    copasstActaRef: 'Inspección Móvil QR Registrada',
                    checklistItems: (rec.items || []).map((it, idx) => ({
                      id: it.criterionId || `item-${idx}`,
                      code: it.code || `${idx + 1}`,
                      question: it.question,
                      status: it.response === 'CONFORME' ? 'CONFORME' : it.response === 'NO_CONFORME' ? 'NO_CONFORME' : 'NO_APLICA',
                      findingDescription: it.observations,
                      severity: it.findingCriticality === 'CRITICO' ? 'CRITICA' : it.findingCriticality === 'ALTO' ? 'MAYOR' : 'MENOR',
                      correctiveAction: it.immediateAction
                    })),
                    compliancePercentage: rec.complianceScore ?? 100,
                    criticalFindingsCount: rec.criticalFindings || 0,
                    totalFindingsCount: rec.findingsCount || 0,
                    linkedAcpmIds: [],
                    status: hasIssues ? 'CON_HALLAZGOS_EN_ACPM' : 'EJECUTADA_CONFORME',
                    assetId: rec.assetId,
                    assetCode: rec.assetCode || rec.optionalAssetTag,
                    assetName: rec.templateName?.replace('Inspección de Activo: ', '').replace('Inspección Técnica • ', '') || undefined,
                    signatureUrl: rec.signatureDataUrl || rec.signatures?.sstSignatureUrl,
                    signatures: rec.signatures || (rec.signatureDataUrl ? {
                      sstSigned: true,
                      sstSignatureUrl: rec.signatureDataUrl,
                      sstSignedAt: rec.executionDate || rec.scheduledDate,
                      executedByName: rec.executedByName || rec.inspectorSst || 'Inspector Responsable',
                      executedByRole: rec.executedByRole || 'Líder SST / Inspector'
                    } : undefined)
                  });
                });
                if (newItems.length === 0) return prev;
                return {
                  ...prev,
                  safetyInspections: [...newItems, ...(prev?.safetyInspections || [])]
                };
              });
            }
          }
        } catch (e) {
          console.warn('Error en handleInspectionSync reconciliando activos:', e);
        }

        // Consultar servidor DonWeb / Relay en segundo plano para traer inspecciones móviles
        syncInspectionsWithServer().then(res => {
          if (res.updated) {
            syncInspectionRecordsToCoreState();
            const updatedRaw = localStorage.getItem('agae_solutions_core_state_v1');
            if (updatedRaw) {
              const updatedParsed = JSON.parse(updatedRaw);
              if (Array.isArray(updatedParsed.findings)) setFindings(updatedParsed.findings);
              if (Array.isArray(updatedParsed.acpmActions)) setAcpmActions(updatedParsed.acpmActions);
              if (Array.isArray(updatedParsed.assets)) setAssets(updatedParsed.assets);
            }
          }
        }).catch(() => { });
      } catch { }
    };

    const handleAssetInspected = (e: Event) => {
      const customEvt = e as CustomEvent<{
        assetId?: string;
        assetCode?: string;
        inspection?: any;
      }>;
      const { assetId, assetCode, inspection } = customEvt.detail || {};
      if (!assetId && !assetCode) return;

      const todayStr = inspection?.executionDate || new Date().toISOString().substring(0, 10);
      const nextDate = new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10);
      const hasIssues = (inspection?.findingsCount || 0) > 0 || (inspection?.criticalFindings || 0) > 0;
      const newStatus = hasIssues ? 'REVISION_PENDIENTE' : 'OPERATIVO';

      setAssets(prev =>
        prev.map(a => {
          const normA = (a.code || '').toUpperCase().trim();
          const normTarget = (assetCode || '').toUpperCase().trim();
          if (a.id === assetId || normA === normTarget || normA.includes(normTarget) || normTarget.includes(normA)) {
            return {
              ...a,
              lastInspectionDate: todayStr,
              nextInspectionDate: nextDate,
              status: newStatus
            };
          }
          return a;
        })
      );

      // Sincronizar en historial de inspecciones del SG-SST
      if (inspection) {
        setPreventionControlsGlobalState(prev => {
          const safeInspections = prev?.safetyInspections || [];
          const exists = safeInspections.some(
            i => i.id === inspection.id || i.consecutive === inspection.code
          );
          if (exists) return prev;
          const periodicItem: PeriodicSafetyInspection = {
            id: inspection.id || `insp-qr-${Date.now()}`,
            consecutive: inspection.code || `INSP-${assetCode}`,
            inspectionDate: todayStr,
            category:
              inspection.category === 'EQUIPOS_EMERGENCIA' || inspection.category === 'BOTIQUINES'
                ? 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES'
                : inspection.category === 'VEHICULOS'
                  ? 'MAQUINARIA_PESADA_MONTACARGAS'
                  : 'HERRAMIENTAS_MANUALES_Y_DE_PODER',
            areaLocation: inspection.areaLocation || 'Área Operativa',
            scheduledFrequency: 'MENSUAL',
            inspectors: {
              sstLeaderName: inspection.inspectorSst || 'Líder SST (Inspección QR)',
              copasstRepresentativeName: 'Delegado COPASST',
              areaSupervisorName: 'Supervisor de Área'
            },
            copasstActaRef: 'Inspección Móvil por Código QR',
            checklistItems: (inspection.items || []).map((it: any, idx: number) => ({
              id: it.criterionId || `item-${idx}`,
              code: it.code || `${idx + 1}`,
              question: it.question,
              status: it.response === 'CONFORME' ? 'CONFORME' : it.response === 'NO_CONFORME' ? 'NO_CONFORME' : 'NO_APLICA',
              findingDescription: it.observations,
              severity: it.findingCriticality === 'CRITICO' ? 'CRITICA' : it.findingCriticality === 'ALTO' ? 'MAYOR' : 'MENOR',
              correctiveAction: it.immediateAction
            })),
            compliancePercentage: inspection.complianceScore ?? 100,
            criticalFindingsCount: inspection.criticalFindings || 0,
            totalFindingsCount: inspection.findingsCount || 0,
            linkedAcpmIds: [],
            status: hasIssues ? 'CON_HALLAZGOS_EN_ACPM' : 'EJECUTADA_CONFORME',
            assetId,
            assetCode,
            assetName: inspection.templateName?.replace('Inspección de Activo: ', '').replace('Inspección Técnica • ', '') || undefined,
            signatureUrl: inspection.signatureDataUrl || inspection.signatures?.sstSignatureUrl,
            signatures: inspection.signatures || (inspection.signatureDataUrl ? {
              sstSigned: true,
              sstSignatureUrl: inspection.signatureDataUrl,
              sstSignedAt: inspection.executionDate || inspection.scheduledDate,
              executedByName: inspection.executedByName || inspection.inspectorSst || 'Inspector Responsable',
              executedByRole: inspection.executedByRole || 'Líder SST / Inspector'
            } : undefined)
          };
          return {
            ...prev,
            safetyInspections: [periodicItem, ...safeInspections]
          };
        });
      }

      showNotification(`✓ Inspección QR registrada para el activo ${assetCode || assetId}. Ficha y vigencia actualizadas.`, hasIssues ? 'warning' : 'success');
    };

    const handleCoreStateUpdate = (e: Event) => {
      const customEvt = e as CustomEvent<{ findings?: Finding[]; acpmActions?: AcpmAction[] }>;
      if (customEvt.detail) {
        if (Array.isArray(customEvt.detail.findings)) {
          setFindings(customEvt.detail.findings);
        }
        if (Array.isArray(customEvt.detail.acpmActions)) {
          setAcpmActions(customEvt.detail.acpmActions);
        }
      }
    };

    window.addEventListener('agae-qr-report-submitted', handleNewPublicReport);
    window.addEventListener('agae-qr-reports-synced', handleReportsSynced);
    window.addEventListener('agae-inspection-completed', handleInspectionSync);
    window.addEventListener('agae-inspections-sync-completed', handleInspectionSync);
    window.addEventListener('agae-inspection-updated', handleInspectionSync);
    window.addEventListener('agae-asset-inspected', handleAssetInspected);
    window.addEventListener('agae-core-state-updated', handleCoreStateUpdate);
    window.addEventListener('storage', handleStorageChange);

    // Sincronización inicial en segundo plano de inspecciones remotas desde el servidor/cloud
    syncInspectionsWithServer().then(res => {
      if (res.updated) {
        syncInspectionRecordsToCoreState();
        const updatedRaw = localStorage.getItem('agae_solutions_core_state_v1');
        if (updatedRaw) {
          const updatedParsed = JSON.parse(updatedRaw);
          if (Array.isArray(updatedParsed.findings)) setFindings(updatedParsed.findings);
          if (Array.isArray(updatedParsed.acpmActions)) setAcpmActions(updatedParsed.acpmActions);
          if (Array.isArray(updatedParsed.assets)) setAssets(updatedParsed.assets);
        }
      }
    }).catch(() => { });

    return () => {
      window.removeEventListener('agae-qr-report-submitted', handleNewPublicReport);
      window.removeEventListener('agae-qr-reports-synced', handleReportsSynced);
      window.removeEventListener('agae-inspection-completed', handleInspectionSync);
      window.removeEventListener('agae-inspections-sync-completed', handleInspectionSync);
      window.removeEventListener('agae-inspection-updated', handleInspectionSync);
      window.removeEventListener('agae-asset-inspected', handleAssetInspected);
      window.removeEventListener('agae-core-state-updated', handleCoreStateUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        const toSave = {
          findings,
          acpmActions,
          assets,
          evidences,
          tasks,
          savedAt: new Date().toISOString()
        };
        safeSetLocalStorageItem('agae_solutions_core_state_v1', JSON.stringify(toSave));
        if (isCleanClientEnvironment) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey) {
            saveTenantDatabase(activeNitKey, { coreState: toSave });
            pushTenantCloudState({ coreState: toSave }, activeNitKey).catch(() => { });
          }
        }
      } catch (e) {
        console.warn('Error al guardar estado en localStorage:', e);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, findings, acpmActions, assets, evidences, tasks, isCleanClientEnvironment, organization.nit, characterization.identification?.nit, user]);

  const persistWorkersImmediately = useCallback((nextWorkers: MasterWorker[], allowEmpty = false) => {
    if (typeof window === 'undefined') return;
    try {
      const deduped = deduplicateWorkers(nextWorkers);
      if (isCloudHydrationInFlight.current) {
        // Se envían igual (el servidor fusiona por trabajador y no borra a nadie), y se recuerdan
        // para no perderlos de la pantalla cuando llegue la lista de la nube.
        deduped.forEach(w => workerIdsAddedDuringHydration.current.add(w.id));
      }
      safeSetLocalStorageItem('agae_master_workers_v1', JSON.stringify(deduped));
      const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
      if (activeNitKey) {
        saveTenantDatabase(activeNitKey, { workers: deduped });
        if (deduped.length > 0 || allowEmpty) {
          pushTenantCloudState(
            { workers: deduped },
            activeNitKey,
            allowEmpty ? { allowEmptyWorkers: true } : undefined
          ).catch(() => { });
        }
      }
    } catch (e) {
      console.warn('Error al persistir Trabajadores inmediatamente:', e);
    }
  }, [organization.nit, characterization.identification?.nit, user]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        const dedupedWorkers = deduplicateWorkers(workers);
        safeSetLocalStorageItem('agae_master_workers_v1', JSON.stringify(dedupedWorkers));
        if (isCleanClientEnvironment && dedupedWorkers.length > 0 && user) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey) {
            saveTenantDatabase(activeNitKey, { workers: dedupedWorkers });
            pushTenantCloudState({ workers: dedupedWorkers }, activeNitKey).catch(() => { });
          }
        }
      } catch (e) {
        console.warn('Error al guardar Trabajadores en localStorage:', e);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, workers, isCleanClientEnvironment, organization.nit, characterization.identification?.nit, user]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(annualWorkPlanDocument));
        safeSetLocalStorageItem('agae_policy_objectives_v1', JSON.stringify(policyObjectivesState));
        if (isCleanClientEnvironment) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey) {
            saveTenantDatabase(activeNitKey, { annualWorkPlanDocument, accountabilityState, policyObjectivesState, trainingState });
            pushTenantCloudState({ annualWorkPlanDocument, accountabilityState, policyObjectivesState, trainingState }, activeNitKey).catch(() => { });
          }
        }
      } catch (e) {
        console.warn('Error al guardar Plan Anual en localStorage:', e);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, annualWorkPlanDocument, accountabilityState, policyObjectivesState, trainingState, isCleanClientEnvironment, organization.nit, characterization.identification?.nit, user]);

  // Persistencia automática en localStorage + BD (/api/estado-empresa.php) para COPASST / Vigía SST
  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        safeSetLocalStorageItem('agae_copasst_state_v1', JSON.stringify(copasstState));
        if (isCleanClientEnvironment) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey && activeNitKey !== 'default') {
            saveTenantDatabase(activeNitKey, { copasstState });
            setCopasstSyncStatus(prev => ({ ...prev, status: 'SAVING', error: undefined }));
            pushTenantCloudState({ copasstState }, activeNitKey)
              .then(ok => {
                if (ok) {
                  setCopasstSyncStatus({
                    status: 'SAVED',
                    lastSavedAt: new Date().toLocaleTimeString('es-CO', { hour12: false })
                  });
                } else {
                  setCopasstSyncStatus({
                    status: 'ERROR',
                    error: 'No se pudo confirmar el guardado en la base de datos.'
                  });
                }
              })
              .catch(() => {
                setCopasstSyncStatus({
                  status: 'ERROR',
                  error: 'Error de conexión al guardar COPASST en el servidor.'
                });
              });
          }
        }
      } catch (e) {
        console.warn('Error al guardar estado COPASST:', e);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, copasstState, isCleanClientEnvironment, organization.nit, characterization.identification?.nit, user]);

  // Persistencia automática en localStorage + BD (/api/estado-empresa.php) para CCL
  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        safeSetLocalStorageItem('agae_ccl_state_v1', JSON.stringify(cclState));
        if (isCleanClientEnvironment) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey && activeNitKey !== 'default') {
            saveTenantDatabase(activeNitKey, { cclState });
            setCclSyncStatus(prev => ({ ...prev, status: 'SAVING', error: undefined }));
            pushTenantCloudState({ cclState }, activeNitKey)
              .then(ok => {
                if (ok) {
                  setCclSyncStatus({
                    status: 'SAVED',
                    lastSavedAt: new Date().toLocaleTimeString('es-CO', { hour12: false })
                  });
                } else {
                  setCclSyncStatus({
                    status: 'ERROR',
                    error: 'No se pudo confirmar el guardado del CCL en la base de datos.'
                  });
                }
              })
              .catch(() => {
                setCclSyncStatus({
                  status: 'ERROR',
                  error: 'Error de conexión al guardar CCL en el servidor.'
                });
              });
          }
        }
      } catch (e) {
        console.warn('Error al guardar estado CCL:', e);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, cclState, isCleanClientEnvironment, organization.nit, characterization.identification?.nit, user]);

  // Persistencia automática en localStorage + BD (/api/estado-empresa.php) para Amenazas y PON
  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        safeSetLocalStorageItem('agae_emergency_state_v1', JSON.stringify(emergencyManagementGlobalState));
        if (isCleanClientEnvironment) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey && activeNitKey !== 'default') {
            saveTenantDatabase(activeNitKey, { emergencyManagementGlobalState });
            pushTenantCloudState({ emergencyManagementGlobalState }, activeNitKey).catch(() => { });
          }
        }
      } catch (e) {
        console.warn('Error al guardar estado de Emergencias y PON:', e);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, emergencyManagementGlobalState, isCleanClientEnvironment, organization.nit, characterization.identification?.nit, user]);

  // Sincronización en tiempo real entre pestañas (Aula Virtual -> Tablero SST)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const activeNitKey = normalizeNitKey(organization.nit || characterization.identification?.nit || user?.nit);
    if (!activeNitKey || activeNitKey === 'default' || activeNitKey === 'demo') return;

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('agae_training_sync');
      channel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.nitKey !== activeNitKey) return;
        if (msg.trainingState) {
          setTrainingState(prev => ({
            ...prev,
            ...msg.trainingState
          }));
        }
        if (Array.isArray(msg.workers) && msg.workers.length > 0) {
          setWorkers(msg.workers);
        }
      };
    }

    const handleFocusSync = () => {
      try {
        const savedDb = loadTenantDatabase(activeNitKey);
        if (savedDb?.trainingState) {
          const savedCerts = savedDb.trainingState.certificates || [];
          setTrainingState(prev => {
            const prevCertCount = prev.certificates?.length || 0;
            const savedInds = savedDb.trainingState.inductions || [];
            const hasMoreCerts = savedCerts.length > prevCertCount;
            const hasUpdatedInds = savedInds.some((si: any) => {
              const pi = prev.inductions?.find(p => p.id === si.id);
              return pi && (pi.status !== si.status || pi.evaluationScore !== si.evaluationScore);
            });
            if (!hasMoreCerts && !hasUpdatedInds) return prev;
            return {
              ...prev,
              ...savedDb.trainingState
            };
          });
        }
      } catch { }
    };

    window.addEventListener('focus', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      if (channel) channel.close();
    };
  }, [organization.nit, characterization.identification?.nit, user]);

  // Hidratación pública para enlaces de Aula Virtual (?aula=...&nit=...) sin sesión iniciada
  useEffect(() => {
    if (typeof window === 'undefined' || user) return;
    const params = new URLSearchParams(window.location.search);
    const aulaParam = params.get('aula') || params.get('curso');
    const nitParam = params.get('nit');
    if (!aulaParam || !nitParam) return;

    const nitKey = normalizeNitKey(nitParam);
    if (!nitKey || nitKey === 'default' || nitKey === 'demo') return;

    const applyTenantData = (db: any) => {
      if (!db || typeof db !== 'object') return;
      if (db.organization && typeof db.organization === 'object') {
        setOrganization(prev => ({ ...prev, ...db.organization }));
      } else {
        setOrganization(prev => ({ ...prev, nit: nitParam }));
      }
      if (Array.isArray(db.workers) && db.workers.length > 0) {
        setWorkers(db.workers);
      }
      if (db.trainingState && typeof db.trainingState === 'object') {
        setTrainingState(prev => ({
          ...INITIAL_TRAINING_STATE,
          ...db.trainingState,
          virtualCourses: stripSeedVirtualCourses(db.trainingState.virtualCourses)
        }));
      }
    };

    const localDb = loadTenantDatabase(nitKey);
    if (localDb) {
      applyTenantData(localDb);
    }

    // Sin sesión solo se puede leer el catálogo público de cursos (no la base completa de la empresa)
    fetchPublicAulaState(nitKey)
      .then(cloudDb => {
        if (cloudDb) applyTenantData(cloudDb);
      })
      .catch(() => { });
  }, [user]);

  // Sincronización automática de datos institucionales reales en la Política SST (Razón Social, NIT, Rep. Legal y Líder SST)
  useEffect(() => {
    if (!isPlatformHydrated.current) return;
    const orgName = organization.name?.trim();
    const orgNit = organization.nit?.trim();
    const legalRep = sstResponsible.managerName?.trim() || characterization.identification?.representanteLegal?.trim();
    const legalRepDoc = sstResponsible.managerDocNumber?.trim();
    const leaderName = sstResponsible.fullName?.trim();
    const leaderLicense = sstResponsible.licenseNumber?.trim();

    setPolicyObjectivesState(prev => {
      let changed = false;
      const nextPolicy = { ...prev.policy };

      if (orgName && orgName !== 'Mi Empresa' && (!nextPolicy.companyName || nextPolicy.companyName === 'Mi Empresa' || (isCleanClientEnvironment && nextPolicy.companyName === STARKING_NAME))) {
        nextPolicy.companyName = orgName;
        changed = true;
      }
      if (orgNit && orgNit !== '901695240' && (!nextPolicy.nit || nextPolicy.nit === '901695240' || nextPolicy.nit === STARKING_NIT)) {
        nextPolicy.nit = orgNit;
        changed = true;
      }
      if (legalRep && (!nextPolicy.legalRepName || nextPolicy.legalRepName === 'Representante Legal' || (isCleanClientEnvironment && nextPolicy.legalRepName.includes('Fernando Ortiz')))) {
        nextPolicy.legalRepName = legalRep;
        changed = true;
      }
      if (legalRepDoc && (!nextPolicy.legalRepDoc || nextPolicy.legalRepDoc === 'Pendiente')) {
        nextPolicy.legalRepDoc = legalRepDoc;
        changed = true;
      }
      if (leaderName && leaderName !== 'Pendiente de Asignar' && (!nextPolicy.leaderSstName || nextPolicy.leaderSstName === 'Responsable SST' || nextPolicy.leaderSstName === 'Responsable SG-SST' || (isCleanClientEnvironment && nextPolicy.leaderSstName.includes('Marcela Rincón')))) {
        nextPolicy.leaderSstName = leaderName;
        changed = true;
      }
      if (leaderLicense && leaderLicense !== 'Pendiente de Registro' && (!nextPolicy.leaderSstLicense || nextPolicy.leaderSstLicense === 'Pendiente de registro')) {
        nextPolicy.leaderSstLicense = leaderLicense;
        changed = true;
      }

      return changed ? { ...prev, policy: nextPolicy } : prev;
    });

    // Sincronizar también el Plan Anual de Trabajo con los nombres reales de la empresa y trabajadores
    const sstWorker = workers.find(w => w.status !== 'INACTIVO' && w.sstRoleCategory === 'RESPONSABLE_SST') || workers.find(w => w.status !== 'INACTIVO' && w.hasSstResponsibilities);
    const legalWorker = workers.find(w => w.status !== 'INACTIVO' && w.sstRoleCategory === 'ALTA_DIRECCION');
    const copasstWorker = workers.find(w => w.status !== 'INACTIVO' && w.sstRoleCategory === 'COMITES_BRIGADAS');

    const resolvedLeader = (sstWorker ? `${sstWorker.firstName} ${sstWorker.lastName}`.trim() : '') || (leaderName && leaderName !== 'Pendiente de Asignar' ? leaderName : '');
    const resolvedLegal = (legalWorker ? `${legalWorker.firstName} ${legalWorker.lastName}`.trim() : '') || legalRep || '';
    const resolvedCopasst = copasstWorker ? `${copasstWorker.firstName} ${copasstWorker.lastName}`.trim() : '';

    setAnnualWorkPlanDocument(prev => {
      let patChanged = false;
      const nextPat = { ...prev };

      if (orgName && orgName !== 'Mi Empresa' && (!nextPat.companyName || nextPat.companyName === 'AGAE SOLUTIONS S.A.S.' || nextPat.companyName === 'Mi Empresa')) {
        nextPat.companyName = orgName;
        patChanged = true;
      }
      if (orgNit && orgNit !== '901695240' && (!nextPat.companyNit || nextPat.companyNit === '901.482.391-7' || nextPat.companyNit === '901695240')) {
        nextPat.companyNit = orgNit;
        patChanged = true;
      }
      if (resolvedLeader && (!nextPat.sstLeaderSignature.name || nextPat.sstLeaderSignature.name.includes('Marcela Rincón') || nextPat.sstLeaderSignature.name === 'Responsable del SG-SST')) {
        nextPat.sstLeaderSignature = {
          ...nextPat.sstLeaderSignature,
          name: resolvedLeader,
          licenseOrId: leaderLicense ? `Licencia SST ${leaderLicense}` : nextPat.sstLeaderSignature.licenseOrId
        };
        patChanged = true;
      }
      if (resolvedLegal && (!nextPat.employerSignature.name || nextPat.employerSignature.name.includes('Fernando Ortiz') || nextPat.employerSignature.name === 'Representante Legal')) {
        nextPat.employerSignature = {
          ...nextPat.employerSignature,
          name: resolvedLegal,
          licenseOrId: legalRepDoc ? `C.C. ${legalRepDoc}` : nextPat.employerSignature.licenseOrId
        };
        patChanged = true;
      }
      if (resolvedCopasst && (!nextPat.copasstSignature.name || nextPat.copasstSignature.name.includes('Carlos Mendoza') || nextPat.copasstSignature.name.includes('Representante COPASST'))) {
        nextPat.copasstSignature = {
          ...nextPat.copasstSignature,
          name: resolvedCopasst
        };
        patChanged = true;
      }
      return patChanged ? nextPat : prev;
    });
  }, [organization.name, organization.nit, characterization.identification?.representanteLegal, sstResponsible.fullName, sstResponsible.licenseNumber, sstResponsible.managerName, sstResponsible.managerDocNumber, workers, isCleanClientEnvironment]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isPlatformHydrated.current) return;
    if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
    const timer = setTimeout(() => {
      if (isCloudHydrationInFlight.current) { saveSkippedDuringHydration.current = true; return; }
      try {
        safeSetLocalStorageItem('agae_hazards_global_state_v1', JSON.stringify(hazardsGlobalState));
        safeSetLocalStorageItem('agae_sst_standards_v1', JSON.stringify(sstStandards));
        safeSetLocalStorageItem('agae_sst_responsible_v1', JSON.stringify(sstResponsible));
        if (isCleanClientEnvironment) {
          const activeNitKey = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
          if (activeNitKey) {
            saveTenantDatabase(activeNitKey, {
              hazardsGlobalState,
              organization,
              characterization,
              sstStandards,
              sstResponsible,
              activeModules: organization.activeModules
            });
            pushTenantCloudState(
              {
                hazardsGlobalState,
                organization,
                characterization,
                sstStandards,
                sstResponsible,
                activeModules: organization.activeModules
              },
              activeNitKey
            ).catch(() => { });
          }
        }
      } catch (e) {
        console.warn('Error al guardar Gestión de Peligros y Estándares en localStorage:', e);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [hydrationEpoch, hazardsGlobalState, sstStandards, sstResponsible, isCleanClientEnvironment, organization, characterization, user]);

  // Restaurar estado multi-dispositivo aislado desde el servidor (/api/estado-empresa.php) al iniciar sesión
  useEffect(() => {
    if (typeof window === 'undefined' || !user || user.rol === 'demo') return;
    if (isStarkingAccount(user.usuario) || isStarkingAccount(user.empresa)) return;
    // Misma llave que usan TODOS los guardados (resolveTenantSaveKey → getSessionTenantKey)
    const tenantKey = getSessionTenantKey(user);
    if (!tenantKey || tenantKey === 'default') return;
    const userNitKey = normalizeNitKey(user.nit);

    // ¿El estado encontrado en una llave antigua es de esta empresa?
    const normName = (s?: string) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const sessionCompanyName = normName(user.empresa);
    const stateBelongsToSession = (state: Record<string, any>): boolean => {
      const stateNit = normalizeNitKey(state.organization?.nit || state.characterization?.identification?.nit);
      if (userNitKey) return stateNit === userNitKey;
      if (!sessionCompanyName || sessionCompanyName === 'empresacliente' || sessionCompanyName === 'miempresa') return false;
      const names = [normName(state.organization?.name), normName(state.characterization?.identification?.razonSocial)].filter(Boolean);
      return names.some(n => n === sessionCompanyName || n.startsWith(sessionCompanyName) || sessionCompanyName.startsWith(n));
    };

    // Llaves antiguas donde pudieron quedar los datos antes de unificar la llave:
    // 1) algoritmo viejo solo-dígitos ("prueba2" → "2"): compartida entre empresas → exige identidad.
    // 2) NIT de la organización cacheado en ESTE navegador por ESTE mismo usuario.
    const legacyCandidates: LegacyTenantCandidate[] = [];
    const oldDigitsKey = legacyNitKey(user.nit || user.usuario);
    if (oldDigitsKey && oldDigitsKey !== tenantKey) {
      legacyCandidates.push({ key: oldDigitsKey, accept: stateBelongsToSession });
    }
    const lastCompanyUserForLegacy = localStorage.getItem('agae_active_company_user');
    const cachedOrgKey = normalizeNitKey(organization.nit || characterization.identification?.nit);
    if (cachedOrgKey && cachedOrgKey !== tenantKey && lastCompanyUserForLegacy === user.usuario) {
      legacyCandidates.push({
        key: cachedOrgKey,
        accept: state => stateBelongsToSession(state) ||
          (!userNitKey && normalizeNitKey(state.organization?.nit || state.characterization?.identification?.nit) === cachedOrgKey)
      });
    }

    isCloudHydrationInFlight.current = true;
    let hydrationResolved = false;
    let pendingAulaFromCloud: AulaPendingResult[] = [];
    fetchTenantCloudStateWithLegacy(tenantKey, legacyCandidates)
      .then(({ state: cloudState, migratedFrom, status }) => {
        // Solo con respuesta real del servidor se repiten los guardados omitidos (nunca tras 401/403/sin red)
        hydrationResolved = status === 'found' || status === 'empty';
        if (cloudState && Array.isArray(cloudState.aulaResultadosPendientes)) {
          pendingAulaFromCloud = cloudState.aulaResultadosPendientes;
        }
        if (!cloudState) {
          // Solo una respuesta "empty" CONFIRMADA por el servidor significa empresa nueva.
          // Sin sesión (401), sin permiso (403) o sin conexión NO se toca nada: el aviso de sesión
          // expirada lo gestiona auth.tsx (evento AUTH_EXPIRED_EVENT).
          if (status !== 'empty') return;
          const hasLocalTenant = Boolean(loadTenantDatabase(tenantKey) || loadTenantCharacterization(tenantKey));
          if (!hasLocalTenant) {
            resetToCleanClientEnvironment(undefined, ['SST'], user, { syncToCloud: false, silent: false });
          }
          return;
        }
        // Si la cuenta tiene NIT, el estado del servidor debe corresponder estrictamente a ese NIT.
        // (Cuentas sin NIT usan su usuario como llave y su organización tiene un NIT distinto: es válido.)
        const cloudNitKey = normalizeNitKey(
          cloudState.organization?.nit || cloudState.characterization?.identification?.nit
        );
        if (userNitKey && cloudNitKey && cloudNitKey !== userNitKey) return;

        if (migratedFrom) {
          // Re-guardar bajo la llave canónica para que los próximos refrescos la encuentren directamente.
          // La llave antigua NO se borra (respaldo).
          console.info(`[AGAE] Migrando datos de la empresa desde la llave antigua "${migratedFrom}" a "${tenantKey}"`);
          pushTenantCloudState(stripServerMetadata(cloudState), tenantKey).catch(() => { });
        }

        if (cloudState.characterization && cloudState.characterization.identification) {
          const classification = determineSstCategory(cloudState.characterization);
          const totalW = Number(cloudState.characterization.size?.totalTrabajadores) || 0;
          const computedCount = totalW === 0 ? 7 : classification.standardsCount;
          const enrichedChar: CompanyCharacterization = {
            ...defaultCompanyCharacterization,
            ...cloudState.characterization,
            calculatedSstStandards: computedCount,
            sstClassification: classification,
            isPlatformConfigured: true
          };
          setCharacterization(enrichedChar);
          setApplicabilityProfile(evaluateApplicability(enrichedChar));
          saveTenantCharacterization(tenantKey, enrichedChar);

          const applicableDefs = getApplicableStandardsForCategory(
            classification.standardsCount,
            classification.normativeReference
          );
          const cloudStds = Array.isArray(cloudState.sstStandards) ? cloudState.sstStandards : [];
          const mergedStandards = applicableDefs.map(std => {
            const savedStd = cloudStds.find((s: SstStandardDefinition) => s.code === std.code);
            return {
              ...std,
              status: (savedStd?.status as SstStandardStatus) || ('NO_EVALUADO' as SstStandardStatus),
              evidenceIds: savedStd?.evidenceIds ?? [],
              notes: savedStd?.notes ?? ''
            };
          });
          setSstStandards(mergedStandards);
          safeSetLocalStorageItem('agae_sst_standards_v1', JSON.stringify(mergedStandards));

          if (cloudState.organization && cloudState.organization.name) {
            const cloudLogo = cloudState.organization.logoUrl;
            if (cloudLogo && typeof window !== 'undefined' && !cloudLogo.includes('/logo-starking')) {
              try {
                localStorage.setItem('agae_company_logo', cloudLogo);
                localStorage.setItem(`agae_company_logo_${tenantKey}`, cloudLogo);
                const fullClean = String(cloudState.organization.nit || '').replace(/[^0-9a-zA-Z]/g, '');
                if (fullClean) localStorage.setItem(`agae_company_logo_${fullClean}`, cloudLogo);
              } catch { }
            }
            setOrganization(prev => ({
              ...prev,
              ...cloudState.organization,
              logoUrl: cloudState.organization.logoUrl || prev.logoUrl,
              sstStandardCount: computedCount,
              employeeCount: totalW || cloudState.organization.employeeCount || 0
            }));
          }
        } else if (cloudState.organization && cloudState.organization.name) {
          const cloudLogo = cloudState.organization.logoUrl;
          if (cloudLogo && typeof window !== 'undefined' && !cloudLogo.includes('/logo-starking')) {
            try {
              localStorage.setItem('agae_company_logo', cloudLogo);
              localStorage.setItem(`agae_company_logo_${tenantKey}`, cloudLogo);
              const fullClean = String(cloudState.organization.nit || '').replace(/[^0-9a-zA-Z]/g, '');
              if (fullClean) localStorage.setItem(`agae_company_logo_${fullClean}`, cloudLogo);
            } catch { }
          }
          setOrganization(prev => ({
            ...prev,
            ...cloudState.organization,
            logoUrl: cloudState.organization.logoUrl || prev.logoUrl
          }));
        }

        if (cloudState.sstResponsible && typeof cloudState.sstResponsible === 'object') {
          const cleanResp = sanitizeClientSstResponsible(
            cloudState.sstResponsible,
            user.nombre || cloudState.characterization?.identification?.representanteLegal || ''
          );
          setSstResponsible(cleanResp);
          safeSetLocalStorageItem('agae_sst_responsible_v1', JSON.stringify(cleanResp));
        }

        if (Array.isArray(cloudState.workers)) {
          const cleanedCloudWorkers = deduplicateWorkers(cloudState.workers.filter((w: any) => !isMockDemoWorker(w)));
          const pendingWorkerIds = workerIdsAddedDuringHydration.current;
          if (pendingWorkerIds.size > 0) {
            // Conservar los trabajadores agregados mientras cargaba la nube (ya se enviaron al servidor)
            const cloudIds = new Set(cleanedCloudWorkers.map((w: MasterWorker) => w.id));
            setWorkers(prev => {
              const addedMeanwhile = prev.filter(w => pendingWorkerIds.has(w.id) && !cloudIds.has(w.id));
              return addedMeanwhile.length > 0 ? deduplicateWorkers([...addedMeanwhile, ...cleanedCloudWorkers]) : cleanedCloudWorkers;
            });
            saveSkippedDuringHydration.current = true;
          } else if (cleanedCloudWorkers.length > 0) {
            setWorkers(cleanedCloudWorkers);
            safeSetLocalStorageItem('agae_master_workers_v1', JSON.stringify(cleanedCloudWorkers));
          }
        }
        if (cloudState.annualWorkPlanDocument && Array.isArray(cloudState.annualWorkPlanDocument.activities)) {
          const cleanedCloudActs = cloudState.annualWorkPlanDocument.activities.filter(
            (a: any) =>
              !(
                /^pat-(2026|act)-\d{3}$/.test(a.id || '') &&
                (a.primaryResponsible?.includes('Marcela Rincón') ||
                  a.primaryResponsible?.includes('Fernando Ortiz Salazar'))
              )
          );
          if (cleanedCloudActs.length > 0) {
            setAnnualWorkPlanDocument(prev => {
              const nextDoc = {
                ...prev,
                ...cloudState.annualWorkPlanDocument,
                activities: cleanedCloudActs
              };
              safeSetLocalStorageItem('agae_annual_work_plan_v1', JSON.stringify(nextDoc));
              return nextDoc;
            });
          }
        }
        if (cloudState.coreState && typeof cloudState.coreState === 'object') {
          if (Array.isArray(cloudState.coreState.findings)) setFindings(cloudState.coreState.findings);
          if (Array.isArray(cloudState.coreState.acpmActions)) setAcpmActions(cloudState.coreState.acpmActions);
          if (Array.isArray(cloudState.coreState.assets)) setAssets(cloudState.coreState.assets);
          if (Array.isArray(cloudState.coreState.evidences)) setEvidences(cloudState.coreState.evidences);
          if (Array.isArray(cloudState.coreState.tasks)) setTasks(cloudState.coreState.tasks);
          safeSetLocalStorageItem('agae_solutions_core_state_v1', JSON.stringify(cloudState.coreState));
        }
        if (cloudState.hazardsGlobalState && Array.isArray(cloudState.hazardsGlobalState.hazards)) {
          setHazardsGlobalState(cloudState.hazardsGlobalState);
          safeSetLocalStorageItem('agae_hazards_global_state_v1', JSON.stringify(cloudState.hazardsGlobalState));
        }
        if (cloudState.accountabilityState && typeof cloudState.accountabilityState === 'object') {
          const savedAcc = cloudState.accountabilityState as AccountabilityState;
          setAccountabilityState(prev => ({
            ...prev,
            ...savedAcc,
            patActivities: Array.isArray(savedAcc.patActivities)
              ? savedAcc.patActivities.filter((a: any) => !a.id?.startsWith('pat-0') && !a.assignedWorkerId?.startsWith('wrk-00'))
              : prev.patActivities,
            reports: Array.isArray(savedAcc.reports)
              ? savedAcc.reports.filter((r: any) => !r.workerId?.startsWith('wrk-00') && !r.id?.startsWith('rep-00') && !r.id?.startsWith('rep-2026-00'))
              : prev.reports,
            consolidatedReports: Array.isArray(savedAcc.consolidatedReports)
              ? savedAcc.consolidatedReports.filter((c: any) => !c.id?.startsWith('cons-202'))
              : prev.consolidatedReports
          }));
        }
        if (cloudState.policyObjectivesState && cloudState.policyObjectivesState.policy) {
          setPolicyObjectivesState(prev => ({
            ...prev,
            policy: {
              ...prev.policy,
              ...cloudState.policyObjectivesState.policy,
              additionalPolicies: Array.isArray(cloudState.policyObjectivesState.policy.additionalPolicies)
                ? cloudState.policyObjectivesState.policy.additionalPolicies
                : prev.policy.additionalPolicies || []
            },
            objectives: Array.isArray(cloudState.policyObjectivesState.objectives)
              ? cloudState.policyObjectivesState.objectives
              : prev.objectives
          }));
        }
        if (cloudState.emergencyManagementGlobalState && typeof cloudState.emergencyManagementGlobalState === 'object') {
          const restoredEmerg: EmergencyManagementGlobalState = {
            threats: [],
            vulnerabilityMatrix: [],
            pons: [],
            evacuationPlans: [],
            brigadeMembers: [],
            brigadeTrainings: [],
            resources: [],
            drills: [],
            emergencyDirectory: [],
            procedure: initialEmergencyProcedure,
            ...cloudState.emergencyManagementGlobalState
          };
          setEmergencyManagementGlobalState(restoredEmerg);
          safeSetLocalStorageItem('agae_emergency_state_v1', JSON.stringify(restoredEmerg));
        }
        if (cloudState.copasstState && typeof cloudState.copasstState === 'object') {
          const cleanBase = createCleanCopasstState(cloudState.organization?.nit || tenantKey);
          const restoredCopasst: CopasstGlobalState = {
            ...cleanBase,
            ...cloudState.copasstState,
            election: {
              ...cleanBase.election,
              ...(cloudState.copasstState.election || {}),
              publicVotingUrlToken:
                cloudState.copasstState.election?.publicVotingUrlToken ||
                buildStableCopasstToken(cloudState.organization?.nit || tenantKey, cloudState.copasstState.periodStart)
            }
          };
          setCopasstState(restoredCopasst);
          safeSetLocalStorageItem('agae_copasst_state_v1', JSON.stringify(restoredCopasst));
          setCopasstSyncStatus({
            status: 'SAVED',
            lastSavedAt: new Date().toLocaleTimeString('es-CO', { hour12: false })
          });
        }
        if (cloudState.cclState && typeof cloudState.cclState === 'object') {
          const cleanCclBase: CclGlobalState = {
            ...initialCclGlobalState,
            complaints: [],
            members: [],
            meetings: [],
            hybridDocuments: [],
            uploadedDocuments: [],
            findings: [],
            trainings: [],
            actuations: [],
            election: {
              ...initialCclGlobalState.election,
              isVotingOpen: false,
              isClosed: false,
              nominationsClosed: false,
              resultsPublished: false,
              closedAt: undefined,
              closedBy: undefined,
              totalEligibleVoters: 0,
              votesSubmitted: 0,
              blankVotes: 0,
              nullVotes: 0,
              voterAuditLog: [],
              candidates: []
            }
          };
          const restoredCcl: CclGlobalState = {
            ...cleanCclBase,
            ...cloudState.cclState,
            election: {
              ...cleanCclBase.election,
              ...(cloudState.cclState.election || {}),
              publicVotingUrlToken:
                cloudState.cclState.election?.publicVotingUrlToken ||
                buildStableCopasstToken(cloudState.organization?.nit || tenantKey, cloudState.cclState.periodStart)
            }
          };
          setCclState(restoredCcl);
          safeSetLocalStorageItem('agae_ccl_state_v1', JSON.stringify(restoredCcl));
          setCclSyncStatus({
            status: 'SAVED',
            lastSavedAt: new Date().toLocaleTimeString('es-CO', { hour12: false })
          });
        }
        if (cloudState.trainingState && typeof cloudState.trainingState === 'object') {
          const sanitizedCloudTraining = {
            ...cloudState.trainingState,
            virtualCourses: stripSeedVirtualCourses(cloudState.trainingState.virtualCourses)
          };
          setTrainingState(prev => ({
            ...prev,
            ...sanitizedCloudTraining
          }));
          safeSetLocalStorageItem('agae_training_state_v1', JSON.stringify(sanitizedCloudTraining));
        }
        saveTenantDatabase(tenantKey, cloudState);
      })
      .catch(() => { })
      .finally(() => {
        setTimeout(() => {
          isCloudHydrationInFlight.current = false;
          workerIdsAddedDuringHydration.current = new Set();
          const repeatSaves = hydrationResolved && saveSkippedDuringHydration.current;
          saveSkippedDuringHydration.current = false;
          if (repeatSaves) setHydrationEpoch(n => n + 1);
          // Con los datos de la nube ya aplicados, incorporar los resultados del Aula Virtual pública
          if (hydrationResolved && pendingAulaFromCloud.length > 0) {
            setPendingAulaResults({ tenantKey, items: pendingAulaFromCloud });
          }
        }, 750);
      });
  }, [user?.usuario, user?.nit]);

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

  const [lastActivationEmail, setLastActivationEmail] = useState<ActivationEmailData | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [quoteState, setQuoteState] = useState<{
    serviceModality: ServiceModality;
    selectedModules: ModuleType[];
    outsourcedSystems: ServiceOptionId[];
    billingCycle: 'MENSUAL' | 'ANUAL';
    characterizationSnapshot?: CompanyCharacterization;
  }>(() => {
    try {
      const draft = loadDraft();
      return {
        serviceModality: (draft?.serviceModality as ServiceModality) || 'SOFTWARE_TERCERIZACION',
        selectedModules: draft?.selectedModules || ['SST'],
        outsourcedSystems: (draft?.outsourcedSystems as ServiceOptionId[]) || ['SST'],
        billingCycle: draft?.billingCycle || 'MENSUAL',
        characterizationSnapshot: draft?.characterization
      };
    } catch {
      return {
        serviceModality: 'SOFTWARE_TERCERIZACION',
        selectedModules: ['SST'],
        outsourcedSystems: ['SST'],
        billingCycle: 'MENSUAL'
      };
    }
  });

  const updateQuoteState = useCallback((updates: Partial<{
    serviceModality: ServiceModality;
    selectedModules: ModuleType[];
    outsourcedSystems: ServiceOptionId[];
    billingCycle: 'MENSUAL' | 'ANUAL';
    characterizationSnapshot?: CompanyCharacterization;
  }>) => {
    setQuoteState(prev => {
      const next = { ...prev, ...updates };
      const targetChar = updates.characterizationSnapshot || next.characterizationSnapshot || characterization;
      try {
        saveDraft({
          characterization: targetChar,
          step: activeWizardStep,
          selectedModules: next.selectedModules,
          serviceModality: next.serviceModality,
          outsourcedSystems: next.outsourcedSystems,
          billingCycle: next.billingCycle
        });
      } catch { }
      return next;
    });
  }, [characterization, activeWizardStep]);

  const sendActivationEmail = (data: ActivationEmailData) => {
    setLastActivationEmail(data);
    setIsEmailModalOpen(true);
    showNotification(`✓ Credenciales generadas y enviadas a ${data.email}`, 'success');
  };

  const [searchQuery, setSearchQuery] = useState<string>('');

  // Motor de actualización de Caracterización y re-evaluación
  const updateCharacterization = (
    newValues: Partial<CompanyCharacterization>,
    author = 'Marcela Rincón (Líder HSEQ)',
    reason = 'Ajuste en variables de la caracterización'
  ) => {
    if (portalView !== 'wizard' && blockedByDemo()) return;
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

      // Recalcular variables estructuradas y clasificación normativa Res. 0312 de 2019
      Object.assign(merged, withDerivedValues(merged));

      const classification = merged.sstClassification || determineSstCategory(merged);
      const computedCount = classification.standardsCount;
      const ciiuCode = (merged.identification?.codigoCiiu || classification.ciiuCode || '').trim();
      const econAct = (merged.identification?.actividadEconomicaPrincipal || classification.economicActivity || '').trim();
      if (econAct && !merged.identification.actividadEconomicaPrincipal) {
        merged.identification.actividadEconomicaPrincipal = econAct;
      }

      // Sincronizar datos básicos y clasificación automática del SG-SST con la Organización
      setOrganization(org => ({
        ...org,
        name: merged.identification?.razonSocial || org.name,
        nit: merged.identification?.nit || org.nit,
        ciiu: ciiuCode ? `${ciiuCode}${econAct ? ` - ${econAct}` : ''}` : org.ciiu,
        economicActivity: econAct || org.economicActivity,
        employeeCount: merged.size?.totalTrabajadores ?? org.employeeCount,
        riskLevelArl: (Number(merged.sst?.claseRiesgoArl || merged.identification?.claseRiesgoArl) as 1 | 2 | 3 | 4 | 5) || org.riskLevelArl,
        sstStandardCount: computedCount
      }));

      // Habilitar automáticamente el conjunto de estándares de la categoría en sstStandards conservando estados y evidencias
      const updatedCatalog = getApplicableStandardsForCategory(computedCount, classification.normativeReference);
      setSstStandards(prevStds => {
        const byCode = new Map(prevStds.map(s => [s.code, s]));
        return updatedCatalog.map(def => {
          const existing = byCode.get(def.code);
          if (!existing) return def;
          return {
            ...def,
            status: existing.status,
            evidenceIds: existing.evidenceIds,
            notes: existing.notes
          };
        });
      });

      if (merged.identification?.nit) {
        saveTenantCharacterization(merged.identification.nit, merged);
      }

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

  // Entorno Limpio para Clientes Nuevos vs. Entorno de Demostración
  // Entorno Limpio para Clientes Nuevos vs. Entorno de Demostración
  const resetToCleanClientEnvironment = useCallback((
    customChar?: Partial<CompanyCharacterization>,
    modules?: ModuleType[],
    portalUser?: any,
    options?: { syncToCloud?: boolean; silent?: boolean }
  ) => {
    // 0. Purgar cualquier residuo en localStorage que mencione Logística Andina o sesiones de otra empresa
    if (typeof window !== 'undefined') {
      try {
        const rawDraft = localStorage.getItem('agae-caracterizacion-borrador-v1');
        if (rawDraft && (rawDraft.includes('Logística & Manufactura Andina') || rawDraft.includes('Logistica & Manufactura Andina') || rawDraft.includes('Andina') || rawDraft.includes('901.458.923'))) {
          localStorage.removeItem('agae-caracterizacion-borrador-v1');
        }
        localStorage.removeItem('agae_system_users_v2');
        localStorage.removeItem('agae_sst_responsible_name');
        localStorage.removeItem('agae_sst_responsible_job');
        const currentLogo = localStorage.getItem('agae_company_logo');
        if (currentLogo && currentLogo.includes('starking')) {
          localStorage.removeItem('agae_company_logo');
        }
        localStorage.removeItem('agae_custom_sites_v1');
        localStorage.removeItem('agae_annual_work_plan_v1');
        window.dispatchEvent(new CustomEvent('agae-system-users-updated'));
      } catch { }
    }

    let draftChar: any = null;
    try {
      const d = loadDraft();
      if (d && d.characterization) {
        const dName = d.characterization.identification?.razonSocial || '';
        if (!dName.includes('Logística & Manufactura Andina') && !dName.includes('Logistica & Manufactura Andina')) {
          draftChar = d.characterization;
        }
      }
    } catch { }

    // Si customChar viene explícitamente (al crear/caracterizar una empresa nueva en Wizard o Checkout)
    // y el portalUser activo en sesión pertenece a OTRA empresa distinta, ignorar portalUser por completo
    // para jamás mezclar datos de la empresa anterior con la empresa nueva.
    const customNitKey = normalizeNitKey(customChar?.identification?.nit);
    // Solo el NIT real de la cuenta identifica "otra empresa". Una cuenta sin NIT (ej. usuario "prueba2")
    // que caracteriza su empresa NO es otra empresa: debe guardar bajo su propia llave de sesión.
    const portalNitKey = normalizeNitKey(portalUser?.nit);
    const effectivePortalUser =
      customNitKey && portalNitKey && customNitKey !== portalNitKey
        ? null
        : portalUser;

    const provisionedAccounts = typeof window !== 'undefined' ? getProvisionedAccounts() : [];
    const matchedAccount = effectivePortalUser
      ? provisionedAccounts.find(a => a.usuario.toLowerCase() === effectivePortalUser.usuario?.toLowerCase())
      : null;

    // Reconocimiento inmediato de Starking Group S.A.S. (ing.alejatorres@gmail.com)
    const isStk = isStarkingAccount(effectivePortalUser?.usuario) ||
      isStarkingAccount(effectivePortalUser?.empresa) ||
      isStarkingAccount(matchedAccount?.usuario) ||
      isStarkingAccount(matchedAccount?.empresa);

    if (isStk && !customNitKey) {
      setOrganization(starkingOrganization);
      setWorkers(starkingMasterWorkers);
      setSstResponsible(starkingSstResponsible);
      setCharacterization(starkingCompanyCharacterization);
      const stkHazards = generateSuggestedHazardsForCharacterization(starkingCompanyCharacterization, starkingOrganization.processes);
      const stkCleanHazardsState: HazardsIdentificationGlobalState = {
        hazards: stkHazards,
        unsafeReports: [],
        revisionLogs: [],
        chemicals: [],
        hygieneMeasurements: [],
        procedure: initialHazardsProcedure
      };
      setHazardsGlobalState(stkCleanHazardsState);
      setCommunicationState(prev => ({
        ...prev,
        stakeholders: [],
        channels: [],
        reports: [],
        effectiveness: []
      }));
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(stkCleanHazardsState));
          localStorage.setItem('agae_custom_user_hazards', JSON.stringify([]));
          localStorage.setItem('agae_qr_public_reports_v1', JSON.stringify([]));
        } catch { }
      }
      setIsCleanClientEnvironment(true);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_master_workers_v1', JSON.stringify(starkingMasterWorkers));
          localStorage.setItem('agae_is_clean_client_env', 'true');
          localStorage.setItem('agae_company_logo', starkingOrganization.logoUrl || '');
        } catch { }
      }
      return;
    }

    const isMockName = (name?: string) => {
      if (!name) return true;
      const l = name.toLowerCase();
      return (
        l.includes('logística & manufactura andina') ||
        l.includes('logistica & manufactura andina') ||
        l.includes('industrias andinas s.a.s') ||
        l.includes('empresa demo') ||
        l.includes('agae solutions s.a.s.') ||
        l.includes('empresa cliente') ||
        l === 'mi empresa'
      );
    };

    const isMockNit = (nit?: string) => {
      if (!nit) return true;
      return nit.includes('901.458.923') || nit.includes('901.482.391') || nit.includes('901.000.000');
    };

    // Determinar NIT real primero dando prioridad absoluta a customChar cuando se crea una empresa nueva
    let cleanNit = '';
    if (customChar?.identification?.nit && !isMockNit(customChar.identification.nit)) {
      cleanNit = customChar.identification.nit;
    } else if (effectivePortalUser?.nit && !isMockNit(effectivePortalUser.nit)) {
      cleanNit = effectivePortalUser.nit;
    } else if (matchedAccount?.nit && !isMockNit(matchedAccount.nit)) {
      cleanNit = matchedAccount.nit;
    } else if (effectivePortalUser?.usuario?.startsWith('admin.')) {
      cleanNit = effectivePortalUser.usuario.replace('admin.', '');
    } else if (!effectivePortalUser && draftChar?.identification?.nit && !isMockNit(draftChar.identification.nit)) {
      cleanNit = draftChar.identification.nit;
    }

    // Cargar únicamente la caracterización archivada de ESTE NIT (nunca mezclar borrador de otro NIT)
    const tenantChar = cleanNit ? loadTenantCharacterization(cleanNit) : null;
    const matchingDraftChar =
      draftChar && (!cleanNit || normalizeNitKey(draftChar?.identification?.nit) === normalizeNitKey(cleanNit))
        ? draftChar
        : null;
    const savedForThisTenant = tenantChar || matchingDraftChar;

    // Determinar nombre de empresa real del propietario dando prioridad a customChar cuando se crea una empresa nueva
    let companyName = 'Mi Empresa';
    if (customChar?.identification?.razonSocial && !isMockName(customChar.identification.razonSocial)) {
      companyName = customChar.identification.razonSocial;
    } else if (savedForThisTenant?.identification?.razonSocial && !isMockName(savedForThisTenant.identification.razonSocial)) {
      companyName = savedForThisTenant.identification.razonSocial;
    } else if (effectivePortalUser?.empresa && !isMockName(effectivePortalUser.empresa)) {
      companyName = effectivePortalUser.empresa;
    } else if (matchedAccount?.empresa && !isMockName(matchedAccount.empresa)) {
      companyName = matchedAccount.empresa;
    } else if (effectivePortalUser?.nombre && effectivePortalUser.nombre !== 'Usuario') {
      companyName = `Empresa de ${effectivePortalUser.nombre}`;
    }

    // Caracterización base completamente limpia y aislada para esta empresa
    const baseClean = defaultCompanyCharacterization;
    const char: CompanyCharacterization = {
      ...baseClean,
      ...(savedForThisTenant || {}),
      ...(customChar || {}),
      identification: {
        ...baseClean.identification,
        ...(savedForThisTenant?.identification || {}),
        ...(customChar?.identification || {}),
        razonSocial: companyName,
        nit: cleanNit,
        representanteLegal:
          customChar?.identification?.representanteLegal ||
          savedForThisTenant?.identification?.representanteLegal ||
          (effectivePortalUser?.nombre && effectivePortalUser.nombre !== 'Usuario' ? effectivePortalUser.nombre : 'Gerente General'),
        emailContacto:
          customChar?.identification?.emailContacto ||
          savedForThisTenant?.identification?.emailContacto ||
          (effectivePortalUser?.email || (effectivePortalUser?.usuario?.includes('@') ? effectivePortalUser.usuario : ''))
      }
    };

    // Si no había caracterización previa para este NIT, asegurar que tamaño y sedes no hereden valores demo
    if (!savedForThisTenant && !customChar) {
      char.identification.codigoCiiu = '';
      char.identification.actividadEconomicaPrincipal = '';
      char.size = {
        ...baseClean.size,
        totalTrabajadores: 1,
        trabajadoresDirectos: 1,
        contratistas: 0,
        numeroSedes: 1
      };
      char.sst = {
        ...baseClean.sst,
        claseRiesgoArl: 1
      };
      char.sites = baseClean.sites.map((s, idx) => ({
        ...s,
        id: `site-${idx + 1}`,
        nombre: 'Sede Principal',
        ciudad: 'Colombia',
        ubicacion: '',
        numeroTrabajadores: 1
      })).slice(0, 1);
    }

    // Llave de empresa simétrica con la restauración: con sesión → llave de sesión; sin sesión → NIT.
    const tenantStorageKey = cleanNit
      ? (effectivePortalUser
        ? resolveTenantSaveKey(effectivePortalUser, cleanNit, cleanNit) || normalizeNitKey(cleanNit)
        : normalizeNitKey(cleanNit))
      : '';

    if (cleanNit) {
      saveTenantCharacterization(cleanNit, char);
      if (tenantStorageKey && tenantStorageKey !== normalizeNitKey(cleanNit)) {
        saveTenantCharacterization(tenantStorageKey, char);
      }
    }

    const existingTenantDb = cleanNit
      ? (loadTenantDatabase(tenantStorageKey) || loadTenantDatabase(cleanNit))
      : null;
    const selectedModules = modules || existingTenantDb?.activeModules || ['SST'];
    const ciiuCode = char.identification?.codigoCiiu || '';
    const economicActivity = char.identification?.actividadEconomicaPrincipal || '';
    const totalWorkers = char.size?.totalTrabajadores || 0;
    const pesvLevel = char.calculatedPesvLevel === 'NO_APLICA' ? 'BASICO' : (char.calculatedPesvLevel || 'BASICO');

    // 1. Marcar entorno como limpio de cliente en almacenamiento del navegador
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_is_clean_client_env', 'true');
        localStorage.setItem('agae_inspection_records_v2', JSON.stringify([]));
        localStorage.setItem('agae_user_personal_agenda_v1', JSON.stringify([]));
        localStorage.setItem('agae_managerial_approvals_v1', JSON.stringify([]));
        localStorage.setItem('agae_qr_public_reports_v1', JSON.stringify([]));
        window.dispatchEvent(new CustomEvent('agae-inspections-updated'));
        window.dispatchEvent(new CustomEvent('agae-agenda-updated'));
      } catch (e) {
        console.warn('Error saving clean env keys:', e);
      }
    }
    setIsCleanClientEnvironment(true);

    // 2. Parametrizar Organización con datos limpios de la empresa (cero sedes ajenas)
    const isMockSite = (s: any) =>
      s.id === 'site-bogota' ||
      s.id === 'site-medellin' ||
      s.name?.includes('Fontibón') ||
      s.nombre?.includes('Fontibón') ||
      s.name?.includes('Guayabal') ||
      s.nombre?.includes('Guayabal');

    const cleanCharSites = (char.sites || []).filter((s: any) => !isMockSite(s));

    const sites: Site[] = cleanCharSites.length > 0
      ? cleanCharSites.map((s: any) => ({
        id: s.id || `site-${Date.now()}`,
        name: s.nombre || s.name || 'Sede Principal',
        city: s.ciudad || s.city || char.identification?.ciudad || 'Colombia',
        address: s.ubicacion || s.address || '',
        workerCount: s.numeroTrabajadores || s.workerCount || totalWorkers
      }))
      : [{
        id: 'site-principal',
        name: 'Sede Principal',
        city: char.identification?.ciudad || 'Colombia',
        address: '',
        workerCount: totalWorkers
      }];

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_custom_sites_v1', JSON.stringify(sites));
      } catch { }
    }

    const rawRisk = char.identification?.claseRiesgoArl ?? char.sst?.claseRiesgoArl ?? 1;
    const riskNum = typeof rawRisk === 'string'
      ? (rawRisk === 'I' ? 1 : rawRisk === 'II' ? 2 : rawRisk === 'III' ? 3 : rawRisk === 'IV' ? 4 : rawRisk === 'V' ? 5 : Number(rawRisk) || 1)
      : (Number(rawRisk) || 1);

    // Clasificación normativa oficial según Resolución 0312 de 2019
    const classification = determineSstCategory(char);
    const computedStandards = totalWorkers === 0 ? 7 : classification.standardsCount;
    const existingAreasFromTenant = Array.isArray(existingTenantDb?.organization?.areas) && existingTenantDb.organization.areas.length > 0
      ? existingTenantDb.organization.areas
      : undefined;
    const suggestedProcesses = buildSuggestedProcessesFromCharacterization(char, undefined, existingAreasFromTenant);
    const suggestedAreas = existingAreasFromTenant || suggestedProcesses.map(p => p.name);

    const preservedLogo = (() => {
      if (existingTenantDb?.organization?.logoUrl && !existingTenantDb.organization.logoUrl.includes('starking')) {
        return existingTenantDb.organization.logoUrl;
      }
      if (typeof window !== 'undefined') {
        try {
          if (cleanNit) {
            const byNit = localStorage.getItem(`agae_company_logo_${normalizeNitKey(cleanNit)}`);
            if (byNit && !byNit.includes('starking')) return byNit;
          }
          const globalLogo = localStorage.getItem('agae_company_logo');
          if (globalLogo && !globalLogo.includes('starking')) return globalLogo;
        } catch { }
      }
      return undefined;
    })();

    if (typeof window !== 'undefined' && preservedLogo) {
      try {
        localStorage.setItem('agae_company_logo', preservedLogo);
        if (cleanNit) {
          localStorage.setItem(`agae_company_logo_${normalizeNitKey(cleanNit)}`, preservedLogo);
        }
      } catch { }
    }

    const cleanOrg: Organization = {
      ...initialOrganization,
      name: companyName,
      nit: cleanNit,
      ciiu: ciiuCode ? `${ciiuCode} - ${economicActivity}` : '',
      economicActivity: economicActivity,
      riskLevelArl: (Math.max(1, Math.min(5, riskNum))) as 1 | 2 | 3 | 4 | 5,
      employeeCount: totalWorkers,
      contractorCount: char.size?.contratistas || 0,
      sstStandardCount: computedStandards,
      pesvLevel: pesvLevel,
      activeModules: selectedModules,
      huellaCarbonoHabilitada: huellaCarbonoEnPlan(selectedModules).habilitada,
      processes: suggestedProcesses,
      areas: suggestedAreas,
      sites,
      logoUrl: preservedLogo
    };

    const cleanChar: CompanyCharacterization = {
      ...char,
      calculatedSstStandards: computedStandards,
      sstClassification: classification,
      isPlatformConfigured: true
    };

    setOrganization(cleanOrg);
    setCharacterization(cleanChar);
    setApplicabilityProfile(evaluateApplicability(cleanChar));

    // 3. Trabajadores en cliente nuevo: Preservar trabajadores reales de esta empresa si ya existen en su base aislada
    const existingCleanWorkers = Array.isArray(existingTenantDb?.workers)
      ? existingTenantDb!.workers.filter((w: any) => !isMockDemoWorker(w))
      : [];
    setWorkers(existingCleanWorkers);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_master_workers_v1', JSON.stringify(existingCleanWorkers));
        const suggestedHazardsForStorage = generateSuggestedHazardsForCharacterization(
          cleanChar,
          suggestedProcesses,
          suggestedAreas,
          { economicActivity: cleanOrg.economicActivity, ciiu: cleanOrg.ciiu, mainSiteName: cleanOrg.sites?.[0]?.name }
        );
        localStorage.setItem('agae_custom_processes_v1', JSON.stringify(suggestedProcesses));
        localStorage.setItem('agae_custom_areas_v1', JSON.stringify(suggestedAreas));
        localStorage.setItem('agae_custom_user_hazards', JSON.stringify([]));
        localStorage.setItem('agae_qr_public_reports_v1', JSON.stringify([]));
        localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify({
          hazards: suggestedHazardsForStorage,
          unsafeReports: [],
          revisionLogs: [],
          chemicals: [],
          hygieneMeasurements: [],
          procedure: initialHazardsProcedure
        }));
      } catch { }
    }

    // Configurar Perfil Responsable SST separado de la Gerencia (100% limpio sin documentos precargados)
    const cleanRespProfile = createCleanClientSstResponsible(
      effectivePortalUser?.nombre || cleanChar.identification?.representanteLegal || ''
    );
    setSstResponsible(cleanRespProfile);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_sst_responsible_v1', JSON.stringify(cleanRespProfile));
      } catch { }
    }

    // 4. Limpieza estricta de módulos operacionales (cero registros demo falsos)
    setAssets([]);
    setFindings([]);
    setAcpmActions([]);
    setEvidences([]);
    setAudits([]);
    setGhgRecords([]);
    setPesvVehicles([]);
    setPesvDrivers([]);
    setPgirsRecords([]);
    setSstHazards([]);
    setSstBudgetItems([]);
    setSstBudgetState(prev => ({
      ...prev,
      status: 'BORRADOR',
      approvalDate: undefined,
      approvedBy: undefined,
      approvalNotes: undefined,
      archivedVersions: [],
      signatures: {},
      copasstReviews: [],
      history: []
    }));
    setPilaRecords([]);
    setManagerialApprovals([]);
    setChangeManagementRecords([]);
    setDocumentManagementState(prev => {
      const cleanDocs = createCleanInstitutionalDocuments(
        cleanRespProfile.fullName || 'Responsable del SG-SST',
        cleanRespProfile.managerName || 'Representante Legal'
      );
      return {
        ...prev,
        documents: cleanDocs,
        metrics: calculateDocumentMetrics(cleanDocs)
      };
    });
    setAccountabilityState(prev => ({
      ...prev,
      patActivities: [],
      reports: [],
      consolidatedReports: []
    }));
    setPolicyObjectivesState(prev => ({
      ...prev,
      policy: {
        ...prev.policy,
        status: 'BORRADOR' as any,
        isSigned: false,
        signedBy: '',
        signatureDate: '',
        socializations: []
      },
      objectives: []
    }));
    setVerificationGlobalState(prev => ({
      ...prev,
      indicators: [],
      auditPrograms: [],
      managementReviews: []
    }));
    setImprovementGlobalState(prev => ({
      ...prev,
      acpmItems: [],
      arlRecommendations: [],
      improvementPlans: [],
      effectivenessChecks: []
    }));
    const existingPatDoc = existingTenantDb?.annualWorkPlanDocument;
    const existingCleanPatActivities = Array.isArray(existingPatDoc?.activities)
      ? existingPatDoc.activities.filter(
        (a: any) =>
          !(
            /^pat-(2026|act)-\d{3}$/.test(a.id || '') &&
            (a.primaryResponsible?.includes('Marcela Rincón') ||
              a.primaryResponsible?.includes('Fernando Ortiz Salazar'))
          )
      )
      : [];

    setAnnualWorkPlanDocument(prev => ({
      ...prev,
      ...(existingPatDoc || {}),
      companyName: companyName,
      companyNit: cleanNit,
      status: existingPatDoc?.status || 'BORRADOR',
      activities: existingCleanPatActivities
    }));

    setAtelGlobalState(prev => ({
      ...prev,
      records: []
    }));

    setEpidemiologyGlobalState(prev => ({
      ...prev,
      absenteeismRecords: [],
      pvePrograms: [],
      sociodemographicPdfFileName: ''
    }));

    setOccupationalHealthState(prev => ({
      ...prev,
      exams: [],
      restrictions: [],
      promotions: [],
      hygiene: []
    }));

    setCommunicationState(prev => ({
      ...prev,
      stakeholders: [],
      channels: [],
      reports: [],
      effectiveness: []
    }));

    setProcurementState(prev => ({
      ...prev,
      requisitions: [],
      homologations: [],
      chemicalEvaluations: [],
      contractorCompanies: [],
      contractorWorkers: [],
      highRiskPermits: [],
      performanceEvaluations: []
    }));

    const cleanHazardsState: HazardsIdentificationGlobalState = {
      unsafeReports: [],
      revisionLogs: [],
      chemicals: [],
      hygieneMeasurements: [],
      procedure: initialHazardsProcedure,
      hazards: generateSuggestedHazardsForCharacterization(
        cleanChar,
        suggestedProcesses,
        suggestedAreas,
        { economicActivity: cleanOrg.economicActivity, ciiu: cleanOrg.ciiu, mainSiteName: cleanOrg.sites?.[0]?.name }
      )
    };
    setHazardsGlobalState(cleanHazardsState);

    setPreventionControlsGlobalState(prev => ({
      ...prev,
      hierarchyControls: [],
      behaviorObservations: [],
      safeWorkProcedures: [],
      workPermits: [],
      safetyInspections: [],
      equipmentCards: [],
      maintenanceOrders: [],
      eppCatalog: [],
      eppDeliveries: []
    }));

    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      threats: [],
      vulnerabilityMatrix: [],
      pons: [],
      evacuationPlans: [],
      brigadeMembers: [],
      brigadeTrainings: [],
      emergencyResources: [],
      emergencyDrills: []
    }));

    // 5. Configurar comités según la regla legal de número de trabajadores
    setCopasstState(prev => ({
      ...prev,
      mechanismType: totalWorkers <= 10 ? 'VIGIA_SST' : 'COPASST',
      members: [],
      meetings: [],
      vigiaActuations: [],
      election: {
        ...prev.election,
        isVotingOpen: false,
        isClosed: false,
        nominationsClosed: false,
        resultsPublished: false,
        closedAt: undefined,
        closedBy: undefined,
        totalEligibleVoters: totalWorkers,
        voterAuditLog: [],
        candidates: []
      }
    }));

    setCclState(prev => ({
      ...prev,
      cases: [],
      members: [],
      meetings: [],
      commitments: [],
      election: {
        ...prev.election,
        isVotingOpen: false,
        isClosed: false,
        nominationsClosed: false,
        resultsPublished: false,
        closedAt: undefined,
        closedBy: undefined,
        totalEligibleVoters: totalWorkers,
        votesSubmitted: 0,
        blankVotes: 0,
        nullVotes: 0,
        voterAuditLog: [],
        candidates: []
      }
    }));

    setTrainingState(prev => {
      if (existingTenantDb?.trainingState) {
        return {
          ...existingTenantDb.trainingState,
          virtualCourses: stripSeedVirtualCourses(existingTenantDb.trainingState.virtualCourses)
        };
      }
      return {
        ...prev,
        activities: [],
        planActivities: [],
        attendanceRecords: [],
        inductions: [],
        certificates: [],
        evaluationRecords: [],
        virtualCourses: []
      };
    });

    // 6. Resetear Estándares Mínimos y Autoevaluación Res. 0312 a línea base 0%
    // Cargando estrictamente los estándares aplicables de la categoría determinada (Art. 3, 7, 8, 9, 15, 16)
    const applicableDefs = getApplicableStandardsForCategory(
      classification.standardsCount,
      classification.normativeReference
    );
    const cleanStandards = applicableDefs.map(s => ({
      ...s,
      status: 'NO_EVALUADO' as SstStandardStatus,
      evidenceIds: [],
      notes: ''
    }));
    const effectiveStandards =
      Array.isArray(existingTenantDb?.sstStandards) && existingTenantDb!.sstStandards.length > 0
        ? existingTenantDb!.sstStandards
        : cleanStandards;
    setSstStandards(effectiveStandards);

    setInitialEvaluationState({
      id: `eval-${Date.now()}`,
      version: 1,
      evaluationPeriod: new Date().getFullYear().toString(),
      status: 'EN_ELABORACION',
      evaluatorName: effectivePortalUser?.nombre || 'Responsable Asignado',
      evaluatorRole: 'Responsable SG-SST',
      evaluatorLicense: 'Pendiente de Registro',
      approverName: cleanChar.identification?.representanteLegal || 'Gerencia General',
      approverRole: 'Representante Legal',
      startedAt: new Date().toISOString().substring(0, 10),
      updatedAt: new Date().toISOString().substring(0, 10),
      items: INITIAL_EVALUATION_ITEMS_DATA.map(item => ({
        ...item,
        status: 'PENDIENTE',
        score: 0,
        isEvaluated: false,
        evaluatorNotes: '',
        evidences: []
      })),
      actions: [],
      technicalConclusions: 'Autoevaluación inicial en proceso para determinar la línea base de cumplimiento legal.',
      technicalRecommendations: 'Completar la verificación y soporte probatorio de cada estándar mínimo aplicable.',
      history: []
    });

    // 7. Matriz de Requisitos Legales inicializada en 0% para evaluación genuina
    const cleanRequirements: LegalRequirementItem[] = DEFAULT_LEGAL_REQUIREMENTS.map(r => ({
      ...r,
      controlImplementationStatus: 'NO_IMPLEMENTADO',
      complianceStatus: 'PENDIENTE_EVALUACION' as any,
      existingEvidenceDescription: ''
    }));
    setLegalMatrixState(prev => ({
      ...prev,
      requirements: cleanRequirements,
      alerts: [],
      lastFullEvaluationDate: new Date().toISOString().substring(0, 10),
      metrics: calculateLegalMatrixMetrics(cleanRequirements)
    }));

    // 8. En alertas aun no debe salir nada si el usuario acaba de adquirir la plataforma:
    // Las tareas operativas y compromisos inician vacíos para que la campanita de notificaciones
    // presente exclusivamente el recordatorio de bienvenida y diligenciamiento de perfil.
    setTasks([]);
    setFindings([]);
    setAcpmActions([]);
    setAssets([]);
    setEvidences([]);

    // 9. Guardar estado base completamente limpio en su propia base de datos aislada por NIT y en el servidor
    if (typeof window !== 'undefined') {
      try {
        const coreState = {
          findings: [],
          acpmActions: [],
          assets: [],
          evidences: [],
          tasks: [],
          savedAt: new Date().toISOString()
        };
        const preservedPatDoc = {
          ...createDefaultAnnualWorkPlanDocument(2026),
          ...(existingPatDoc || {}),
          companyName: companyName,
          companyNit: cleanNit,
          status: existingPatDoc?.status || ('BORRADOR' as const),
          activities: existingCleanPatActivities
        };
        localStorage.setItem('agae_solutions_core_state_v1', JSON.stringify(existingTenantDb?.coreState || coreState));
        localStorage.setItem('agae_sst_standards_v1', JSON.stringify(effectiveStandards));
        localStorage.setItem('agae_annual_work_plan_v1', JSON.stringify(preservedPatDoc));
        localStorage.setItem('agae_inspection_records_v2', JSON.stringify([]));
        localStorage.setItem('agae_user_personal_agenda_v1', JSON.stringify([]));
        localStorage.setItem('agae_master_workers_v1', JSON.stringify(existingCleanWorkers));
        localStorage.setItem('agae_custom_processes_v1', JSON.stringify(suggestedProcesses));
        localStorage.setItem('agae_custom_areas_v1', JSON.stringify(suggestedAreas));
        localStorage.setItem('agae_custom_user_hazards', JSON.stringify([]));
        localStorage.setItem('agae_qr_public_reports_v1', JSON.stringify([]));
        localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(existingTenantDb?.hazardsGlobalState || cleanHazardsState));
        localStorage.setItem('agae_is_clean_client_env', 'true');

        if (cleanNit) {
          // Con sesión iniciada se guarda bajo la llave de sesión (la misma con que se restaura al refrescar)
          const tenantKey = tenantStorageKey;
          const cleanPayload = {
            organization: cleanOrg,
            characterization: cleanChar,
            sstStandards: effectiveStandards,
            annualWorkPlanDocument: preservedPatDoc,
            activeModules: selectedModules,
            workers: existingCleanWorkers,
            coreState: existingTenantDb?.coreState || coreState,
            hazardsGlobalState: existingTenantDb?.hazardsGlobalState || cleanHazardsState,
            accountabilityState: existingTenantDb?.accountabilityState || {
              ...INITIAL_ACCOUNTABILITY_STATE,
              patActivities: [],
              reports: [],
              consolidatedReports: []
            }
          };
          saveTenantDatabase(tenantKey, cleanPayload);
          if (!existingTenantDb && options?.syncToCloud) {
            pushTenantCloudState(cleanPayload, tenantKey).catch(() => { });
          }
        }

        window.dispatchEvent(new CustomEvent('agae-agenda-events-updated'));
        window.dispatchEvent(new CustomEvent('agae-inspections-updated'));
        window.dispatchEvent(new CustomEvent('agae-core-state-updated', { detail: { findings: [], acpmActions: [] } }));
      } catch (e) {
        console.warn('Error saving clean core state:', e);
      }
    }

    if (!options?.silent) {
      showNotification(
        `✓ Entorno limpio configurado exitosamente para "${companyName}" (${computedStandards} estándares Res. 0312).`,
        'success'
      );
    }
  }, [characterization, showNotification]);

  // Cargar conjunto de datos demo de ejemplo para pruebas y previsualización
  const loadDemoEnvironment = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_is_clean_client_env', 'false');
        localStorage.removeItem('agae_sst_standards_v1');
        localStorage.removeItem('agae_inspection_records_v2');
        localStorage.removeItem('agae_user_personal_agenda_v1');
        localStorage.removeItem('agae_managerial_approvals_v1');
        localStorage.removeItem('agae_master_workers_v1');
        localStorage.removeItem('agae_solutions_core_state_v1');
        localStorage.removeItem('agae_custom_processes_v1');
        localStorage.removeItem('agae_custom_areas_v1');
        window.dispatchEvent(new CustomEvent('agae-inspections-updated'));
        window.dispatchEvent(new CustomEvent('agae-agenda-updated'));
        window.dispatchEvent(new CustomEvent('agae-processes-updated'));
        window.dispatchEvent(new CustomEvent('agae-areas-updated'));
      } catch { }
    }
    setIsCleanClientEnvironment(false);
    setOrganization(initialOrganization);
    setWorkers(initialMasterWorkers);
    setAssets(initialSharedAssets);
    setFindings(initialFindings);
    setAcpmActions(initialAcpmActions);
    setEvidences(initialEvidences);
    setTasks(initialTasks);
    setAudits(initialAudits);
    setSstStandards(master60Standards);
    setInitialEvaluationState(INITIAL_EVALUATION_STATE);
    setLegalMatrixState(INITIAL_LEGAL_MATRIX_STATE);
    setManagerialApprovals(INITIAL_MANAGERIAL_APPROVALS);
    setCopasstState(initialCopasstGlobalState);
    setCclState(initialCclGlobalState);
    setTrainingState(INITIAL_TRAINING_STATE);
    setHazardsGlobalState({
      hazards: initialGtc45Hazards,
      unsafeReports: initialUnsafeReports,
      revisionLogs: initialRevisionLogs,
      chemicals: initialChemicalProducts,
      hygieneMeasurements: initialHygieneMeasurements,
      procedure: initialHazardsProcedure
    });
    setPreventionControlsGlobalState({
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
    showNotification('✓ Datos demo de ejemplo cargados en la plataforma para previsualización.');
  }, [showNotification]);

  // Transición posterior a la compra: La caracterización autoconfigura la plataforma sin volver a pedir datos
  const applyCharacterizationToPlatform = (selectedModules: ModuleType[], customChar?: CompanyCharacterization) => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const targetChar = customChar || quoteState.characterizationSnapshot || characterization;

    // 1. Marcar caracterización como configurada
    setCharacterization(prev => ({
      ...prev,
      ...targetChar,
      isPlatformConfigured: true,
      configuredAt: timestamp
    }));

    // 2. Ejecutar reinicio a entorno limpio con las variables de la empresa caracterizada
    resetToCleanClientEnvironment(targetChar, selectedModules, user, { syncToCloud: true });
  };

  const lastProcessedSessionUserRef = useRef<string | null>(null);

  // Detección automática al iniciar sesión: Para TODO usuario que no sea demo, garantizar perfil propio, aislado y limpio
  useEffect(() => {
    if (!user) {
      lastProcessedSessionUserRef.current = null;
      return;
    }
    if (user.rol === 'demo') return;

    // Ejecutar ÚNICAMENTE cuando cambia el usuario de la sesión (evita bucles infinitos y destrucción de datos)
    const sessionUserKey = `${user.usuario || ''}::${user.nit || ''}`;
    if (lastProcessedSessionUserRef.current === sessionUserKey) return;
    lastProcessedSessionUserRef.current = sessionUserKey;

    if (isStarkingAccount(user.usuario) || isStarkingAccount(user.empresa)) {
      setIsCleanClientEnvironment(true);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_is_clean_client_env', 'true');
        } catch { }
      }
      setOrganization(starkingOrganization);
      setWorkers(deduplicateWorkers(starkingMasterWorkers));
      setSstResponsible(starkingSstResponsible);
      setCharacterization(starkingCompanyCharacterization);
      const stkHazards = generateSuggestedHazardsForCharacterization(starkingCompanyCharacterization, starkingOrganization.processes);
      const stkCleanHazardsState: HazardsIdentificationGlobalState = {
        hazards: stkHazards,
        unsafeReports: [],
        revisionLogs: [],
        chemicals: [],
        hygieneMeasurements: [],
        procedure: initialHazardsProcedure
      };
      setHazardsGlobalState(stkCleanHazardsState);
      setCommunicationState(prev => ({
        ...prev,
        stakeholders: [],
        channels: [],
        reports: [],
        effectiveness: []
      }));
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(stkCleanHazardsState));
          localStorage.setItem('agae_custom_user_hazards', JSON.stringify([]));
          localStorage.setItem('agae_qr_public_reports_v1', JSON.stringify([]));
          localStorage.setItem('agae_master_workers_v1', JSON.stringify(starkingMasterWorkers));
          localStorage.setItem('agae_company_logo', starkingOrganization.logoUrl || '');
        } catch { }
      }
      return;
    }

    const isClean = typeof window !== 'undefined' && localStorage.getItem('agae_is_clean_client_env') === 'true';
    const isLegacyAndina =
      organization.name.includes('Logística & Manufactura Andina') ||
      organization.name.includes('Logistica & Manufactura Andina') ||
      organization.nit === '901.458.923-4';

    // Llave de sesión: la misma que usan los guardados y la restauración en la nube
    const userNitKey = getSessionTenantKey(user);
    const accountNitKey = normalizeNitKey(user.nit);
    const orgNitKey = normalizeNitKey(organization.nit);
    const lastCompanyUser = typeof window !== 'undefined' ? localStorage.getItem('agae_active_company_user') : null;

    if (
      !isClean ||
      isLegacyAndina ||
      (user.usuario && lastCompanyUser !== user.usuario) ||
      (accountNitKey && orgNitKey !== accountNitKey)
    ) {
      if (typeof window !== 'undefined' && user.usuario) {
        try {
          localStorage.setItem('agae_active_company_user', user.usuario);
          localStorage.setItem('agae_is_clean_client_env', 'true');
        } catch { }
      }

      const tenantDb = userNitKey ? loadTenantDatabase(userNitKey) : null;
      const tenantChar = userNitKey ? loadTenantCharacterization(userNitKey) : null;

      // 1. Solo inicializar entorno limpio localmente si ya existe caché local de esta empresa;
      // si no existe en localStorage, esperar a que fetchTenantCloudState restaure desde la nube (sin sobrescribir).
      if (tenantDb || tenantChar) {
        resetToCleanClientEnvironment(
          tenantChar || undefined,
          tenantDb?.activeModules || ['SST'],
          user,
          { syncToCloud: false, silent: true }
        );
      }

      // 2. Si esta empresa ya tenía registros propios en su base de datos aislada, restaurarlos
      if (tenantDb) {
        if (Array.isArray(tenantDb.workers)) {
          let cleanWorkers = deduplicateWorkers(tenantDb.workers.filter((w: any) => !isMockDemoWorker(w)));
          if (cleanWorkers.length === 0 && typeof window !== 'undefined' && (!user.usuario || lastCompanyUser === user.usuario)) {
            try {
              const localRaw = localStorage.getItem('agae_master_workers_v1');
              if (localRaw) {
                const parsedLocal = JSON.parse(localRaw);
                if (Array.isArray(parsedLocal) && parsedLocal.length > 0) {
                  cleanWorkers = deduplicateWorkers(parsedLocal.filter((w: any) => !isMockDemoWorker(w)));
                  if (cleanWorkers.length > 0 && userNitKey) {
                    saveTenantDatabase(userNitKey, { workers: cleanWorkers });
                  }
                }
              }
            } catch { }
          }
          setWorkers(cleanWorkers);
        }
        if (tenantDb.coreState) {
          if (Array.isArray(tenantDb.coreState.findings)) setFindings(tenantDb.coreState.findings);
          if (Array.isArray(tenantDb.coreState.acpmActions)) setAcpmActions(tenantDb.coreState.acpmActions);
          if (Array.isArray(tenantDb.coreState.assets)) setAssets(tenantDb.coreState.assets);
          if (Array.isArray(tenantDb.coreState.evidences)) setEvidences(tenantDb.coreState.evidences);
          if (Array.isArray(tenantDb.coreState.tasks)) setTasks(tenantDb.coreState.tasks);
        }
        if (Array.isArray(tenantDb.sstStandards) && tenantDb.sstStandards.length > 0 && tenantChar) {
          const classification = determineSstCategory(tenantChar);
          const applicableDefs = getApplicableStandardsForCategory(
            classification.standardsCount,
            classification.normativeReference
          );
          setSstStandards(
            applicableDefs.map(std => {
              const savedStd = tenantDb.sstStandards!.find((s: SstStandardDefinition) => s.code === std.code);
              return {
                ...std,
                status: (savedStd?.status as SstStandardStatus) || ('NO_EVALUADO' as SstStandardStatus),
                evidenceIds: savedStd?.evidenceIds ?? [],
                notes: savedStd?.notes ?? ''
              };
            })
          );
        }
        if (tenantDb.sstResponsible && typeof tenantDb.sstResponsible === 'object') {
          const restoredResp = sanitizeClientSstResponsible(
            tenantDb.sstResponsible,
            user.nombre || tenantChar?.identification?.representanteLegal || ''
          );
          setSstResponsible(restoredResp);
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('agae_sst_responsible_v1', JSON.stringify(restoredResp));
            } catch { }
          }
        }
        if (tenantDb.hazardsGlobalState && Array.isArray(tenantDb.hazardsGlobalState.hazards)) {
          setHazardsGlobalState(tenantDb.hazardsGlobalState);
        }
        if (tenantDb.annualWorkPlanDocument && Array.isArray(tenantDb.annualWorkPlanDocument.activities)) {
          setAnnualWorkPlanDocument(tenantDb.annualWorkPlanDocument);
        }
        if (tenantDb.trainingState && typeof tenantDb.trainingState === 'object') {
          setTrainingState({
            ...tenantDb.trainingState,
            virtualCourses: stripSeedVirtualCourses(tenantDb.trainingState.virtualCourses)
          });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.usuario, user?.nit]);

  // Sincronización reactiva en entorno limpio: sugerir riesgos según áreas definidas, procesos y actividad económica y mantener 0 reportes/químicos/higiene demo
  useEffect(() => {
    if (!isCleanClientEnvironment) return;

    const currentDefinedAreas = (organization.areas || []).map(a => a.trim()).filter(Boolean);

    if (isMockAndinaProcessesList(organization.processes)) {
      const cleanProcs = buildSuggestedProcessesFromCharacterization(characterization, undefined, currentDefinedAreas);
      setOrganization(prev => ({
        ...prev,
        processes: cleanProcs,
        areas: currentDefinedAreas.length > 0 ? currentDefinedAreas : cleanProcs.map(p => p.name)
      }));
    }

    setCommunicationState(prev => {
      if ((prev.reports || []).some(r => isMockDemoUnsafeReport(r))) {
        return {
          ...prev,
          reports: (prev.reports || []).filter(r => !isMockDemoUnsafeReport(r))
        };
      }
      return prev;
    });

    setHazardsGlobalState(prev => {
      const hasMockHazard = (prev.hazards || []).some(h => isMockDemoHazardItem(h));
      const hasMockReport = (prev.unsafeReports || []).some(r => isMockDemoUnsafeReport(r));
      const hasMockRev = (prev.revisionLogs || []).some(rev => isMockDemoRevisionLog(rev));
      const hasMockChem = (prev.chemicals || []).some(c => isMockDemoChemicalProduct(c));
      const hasMockHyg = (prev.hygieneMeasurements || []).some(m => isMockDemoHygieneItem(m));

      const nonMockHazards = (prev.hazards || []).filter(h => !isMockDemoHazardItem(h));
      const suggestedItems = nonMockHazards.filter(h => h.id?.startsWith('gtc-sug-') || h.code?.startsWith('PEL-SUG-'));
      const customUserHazards = nonMockHazards.filter(h => !(h.id?.startsWith('gtc-sug-') || h.code?.startsWith('PEL-SUG-')));

      const hasOutdatedSuggestedProcess =
        currentDefinedAreas.length > 0 &&
        (
          suggestedItems.some(h => !currentDefinedAreas.some(a => a.toLowerCase() === (h.process || '').trim().toLowerCase())) ||
          currentDefinedAreas.some(a => !nonMockHazards.some(h => (h.process || '').trim().toLowerCase() === a.toLowerCase()))
        );

      const needsSuggestedHazards = nonMockHazards.length === 0 || hasOutdatedSuggestedProcess;

      if (!hasMockHazard && !hasMockReport && !hasMockRev && !hasMockChem && !hasMockHyg && !needsSuggestedHazards) {
        return prev;
      }

      const activeProcs = isMockAndinaProcessesList(organization.processes)
        ? buildSuggestedProcessesFromCharacterization(characterization, undefined, currentDefinedAreas)
        : organization.processes;

      const freshSuggested = generateSuggestedHazardsForCharacterization(
        characterization,
        activeProcs,
        currentDefinedAreas,
        { economicActivity: organization.economicActivity, ciiu: organization.ciiu, mainSiteName: organization.sites?.[0]?.name }
      );

      // Conservar sugeridos ya validados cuyo proceso sí pertenezca a las áreas actuales
      const validatedByArea = new Map<string, typeof suggestedItems[number]>();
      suggestedItems.forEach(item => {
        if (item.status !== 'EN_REVISION' && currentDefinedAreas.some(a => a.toLowerCase() === (item.process || '').trim().toLowerCase())) {
          validatedByArea.set(`${(item.process || '').toLowerCase()}::${item.classification}`, item);
        }
      });

      const mergedSuggested = freshSuggested.map(fresh => {
        const prevValidated = validatedByArea.get(`${(fresh.process || '').toLowerCase()}::${fresh.classification}`);
        return prevValidated ? prevValidated : fresh;
      });

      const updated: HazardsIdentificationGlobalState = {
        ...prev,
        hazards: needsSuggestedHazards
          ? [...customUserHazards, ...mergedSuggested]
          : nonMockHazards,
        unsafeReports: (prev.unsafeReports || []).filter(r => !isMockDemoUnsafeReport(r)),
        revisionLogs: (prev.revisionLogs || []).filter(rev => !isMockDemoRevisionLog(rev)),
        chemicals: (prev.chemicals || []).filter(c => !isMockDemoChemicalProduct(c)),
        hygieneMeasurements: (prev.hygieneMeasurements || []).filter(m => !isMockDemoHygieneItem(m))
      };

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(updated));
        } catch { }
      }

      return updated;
    });
  }, [isCleanClientEnvironment, characterization, organization.processes, organization.areas, organization.economicActivity, organization.ciiu, organization.sites]);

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
    if (typeof window !== 'undefined') {
      if (newValues.logoUrl !== undefined) {
        try {
          const targetNit = newValues.nit || organization.nit;
          const fullCleanNit = (targetNit || '').replace(/[^0-9a-zA-Z]/g, '');
          if (newValues.logoUrl) {
            localStorage.setItem('agae_company_logo', newValues.logoUrl);
            if (targetNit) {
              localStorage.setItem(`agae_company_logo_${normalizeNitKey(targetNit)}`, newValues.logoUrl);
            }
            if (fullCleanNit) {
              localStorage.setItem(`agae_company_logo_${fullCleanNit}`, newValues.logoUrl);
            }
          } else {
            localStorage.removeItem('agae_company_logo');
            if (targetNit) {
              localStorage.removeItem(`agae_company_logo_${normalizeNitKey(targetNit)}`);
            }
            if (fullCleanNit) {
              localStorage.removeItem(`agae_company_logo_${fullCleanNit}`);
            }
          }
          window.dispatchEvent(new CustomEvent('agae-company-logo-updated', { detail: newValues.logoUrl || null }));
        } catch (e) {
          // ignore storage errors
        }
      }
      if (newValues.processes !== undefined) {
        try {
          localStorage.setItem('agae_custom_processes_v1', JSON.stringify(newValues.processes));
          window.dispatchEvent(new CustomEvent('agae-processes-updated', { detail: newValues.processes }));
        } catch (e) {
          // ignore storage errors
        }
      }
      if (newValues.areas !== undefined) {
        try {
          localStorage.setItem('agae_custom_areas_v1', JSON.stringify(newValues.areas));
          window.dispatchEvent(new CustomEvent('agae-areas-updated', { detail: newValues.areas }));
        } catch (e) {
          // ignore storage errors
        }
      }
    }
    setOrganization(prev => {
      const next = { ...prev, ...newValues };
      // Si cambiaron trabajadores, clase de riesgo o CIIU, recalcular automáticamente los estándares aplicables (Res. 0312 de 2019)
      if (
        newValues.employeeCount !== undefined ||
        newValues.riskLevelArl !== undefined ||
        newValues.ciiu !== undefined ||
        newValues.economicActivity !== undefined
      ) {
        const parsedCiiu = (next.ciiu || '').split(' - ')[0].trim();
        const isUpa = Boolean(
          characterization.identification?.esUnidadProduccionAgropecuaria === true ||
          characterization.size?.esUnidadProduccionAgropecuaria === true
        );
        const classification = determineSstCategory({
          workers: next.employeeCount || 1,
          risk: (next.riskLevelArl || 1) as 1 | 2 | 3 | 4 | 5,
          isUpa,
          permanentWorkersUpa: characterization.size?.trabajadoresPermanentesUpa,
          ciiuCode: parsedCiiu,
          economicActivity: next.economicActivity
        });
        next.sstStandardCount = newValues.sstStandardCount ?? classification.standardsCount;

        const updatedCatalog = getApplicableStandardsForCategory(next.sstStandardCount, classification.normativeReference);
        setSstStandards(prevStds => {
          const byCode = new Map(prevStds.map(s => [s.code, s]));
          return updatedCatalog.map(def => {
            const existing = byCode.get(def.code);
            if (!existing) return def;
            return {
              ...def,
              status: existing.status,
              evidenceIds: existing.evidenceIds,
              notes: existing.notes
            };
          });
        });
      }
      return next;
    });
    showNotification('Caracterización empresarial actualizada satisfactoriamente');
  };

  const addOrganizationSite = (newSiteData: Omit<Site, 'id'>) => {
    if (blockedByDemo()) return;
    const newSite: Site = {
      id: `site-${Date.now()}`,
      name: newSiteData.name.trim() || 'Nueva Sede',
      city: newSiteData.city.trim() || 'Colombia',
      address: newSiteData.address.trim() || '',
      workerCount: Number(newSiteData.workerCount) || 1
    };
    const updated = [...(organization.sites || []), newSite];
    updateOrganization({ sites: updated });
    try {
      localStorage.setItem('agae_custom_sites_v1', JSON.stringify(updated));
    } catch { }
    showNotification(`✓ Sede "${newSite.name}" agregada exitosamente`, 'success');
  };

  const updateOrganizationSite = (siteId: string, updates: Partial<Site>) => {
    if (blockedByDemo()) return;
    const updated = (organization.sites || []).map(s => s.id === siteId ? { ...s, ...updates } : s);
    updateOrganization({ sites: updated });
    try {
      localStorage.setItem('agae_custom_sites_v1', JSON.stringify(updated));
    } catch { }
    showNotification(`✓ Sede actualizada correctamente`, 'success');
  };

  const deleteOrganizationSite = (siteId: string) => {
    if (blockedByDemo()) return;
    if ((organization.sites || []).length <= 1) {
      showNotification('Debe haber al menos una sede registrada', 'warning');
      return;
    }
    const updated = (organization.sites || []).filter(s => s.id !== siteId);
    updateOrganization({ sites: updated });
    try {
      localStorage.setItem('agae_custom_sites_v1', JSON.stringify(updated));
    } catch { }
    showNotification(`✓ Sede eliminada`, 'info');
  };

  const addOrganizationProcess = (newProcessData: Omit<Process, 'id'>): Process => {
    if (blockedByDemo()) return { id: '', code: '', name: '', type: 'MISIONAL', leader: '' };
    const newProcess: Process = {
      id: `proc-${Date.now()}`,
      code: (newProcessData.code || 'PR-01').trim().toUpperCase(),
      name: newProcessData.name.trim() || 'Nuevo Proceso',
      type: newProcessData.type || 'MISIONAL',
      leader: newProcessData.leader?.trim() || 'Por Designar',
      description: newProcessData.description?.trim() || ''
    };
    const currentProcesses = organization.processes || [];
    const updated = [...currentProcesses, newProcess];
    updateOrganization({ processes: updated });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_processes_v1', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agae-processes-updated', { detail: updated }));
      }
    } catch { }
    showNotification(`✓ Proceso "${newProcess.name}" (${newProcess.code}) registrado exitosamente`, 'success');
    return newProcess;
  };

  const updateOrganizationProcess = (processId: string, updates: Partial<Process>) => {
    if (blockedByDemo()) return;
    const currentProcesses = organization.processes || [];
    const updated = currentProcesses.map(p => p.id === processId ? { ...p, ...updates } : p);
    updateOrganization({ processes: updated });

    // Sincronizar trabajadores vinculados si cambió el nombre del proceso
    if (updates.name) {
      setWorkers(prev => prev.map(w => w.processId === processId ? { ...w, processName: updates.name! } : w));
    }

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_processes_v1', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agae-processes-updated', { detail: updated }));
      }
    } catch { }
    showNotification(`✓ Proceso actualizado exitosamente`, 'success');
  };

  const deleteOrganizationProcess = (processId: string) => {
    if (blockedByDemo()) return;
    const currentProcesses = organization.processes || [];
    if (currentProcesses.length <= 1) {
      showNotification('Debe existir al menos un proceso registrado en la organización', 'warning');
      return;
    }
    const procToDelete = currentProcesses.find(p => p.id === processId);
    // Verificar si hay trabajadores asignados a este proceso
    const assignedWorkers = workers.filter(w => w.processId === processId);
    if (assignedWorkers.length > 0) {
      showNotification(`No se puede eliminar "${procToDelete?.name || processId}" porque tiene ${assignedWorkers.length} trabajador(es) vinculado(s). Reasigna los trabajadores a otro proceso primero.`, 'warning');
      return;
    }
    const updated = currentProcesses.filter(p => p.id !== processId);
    updateOrganization({ processes: updated });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_processes_v1', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agae-processes-updated', { detail: updated }));
      }
    } catch { }
    showNotification(`✓ Proceso "${procToDelete?.name || processId}" eliminado`, 'info');
  };

  const resetOrganizationProcesses = (processes: Process[]) => {
    if (blockedByDemo()) return;
    updateOrganization({ processes });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_processes_v1', JSON.stringify(processes));
        window.dispatchEvent(new CustomEvent('agae-processes-updated', { detail: processes }));
      }
    } catch { }
    showNotification(`✓ Catálogo de procesos reconfigurado (${processes.length} procesos)`, 'success');
  };

  const addOrganizationArea = (areaName: string) => {
    if (blockedByDemo()) return;
    const clean = areaName.trim();
    if (!clean) return;
    const currentAreas = organization.areas || initialOrganization.areas || [];
    if (currentAreas.some(a => a.toLowerCase() === clean.toLowerCase())) {
      showNotification(`El área "${clean}" ya se encuentra registrada`, 'warning');
      return;
    }
    const updated = [...currentAreas, clean];
    updateOrganization({ areas: updated });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_areas_v1', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agae-areas-updated', { detail: updated }));
      }
    } catch { }
    showNotification(`✓ Área "${clean}" agregada con éxito`, 'success');
  };

  const deleteOrganizationArea = (areaName: string) => {
    if (blockedByDemo()) return;
    const currentAreas = organization.areas || initialOrganization.areas || [];
    if (currentAreas.length <= 1) {
      showNotification('Debe haber al menos un área o departamento registrado', 'warning');
      return;
    }
    const linkedCount = workers.filter(w => w.area === areaName).length;
    if (linkedCount > 0) {
      showNotification(`No se puede eliminar "${areaName}" porque tiene ${linkedCount} trabajador(es) asignado(s). Reasigna los trabajadores a otra área primero.`, 'warning');
      return;
    }
    const updated = currentAreas.filter(a => a !== areaName);
    updateOrganization({ areas: updated });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_areas_v1', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agae-areas-updated', { detail: updated }));
      }
    } catch { }
    showNotification(`✓ Área "${areaName}" eliminada`, 'info');
  };

  const updateOrganizationArea = (oldName: string, newName: string) => {
    if (blockedByDemo()) return;
    const cleanNew = newName.trim();
    if (!cleanNew) return;
    const currentAreas = organization.areas || initialOrganization.areas || [];
    const updated = currentAreas.map(a => a === oldName ? cleanNew : a);
    updateOrganization({ areas: updated });
    // Sincronizar trabajadores con esta área
    setWorkers(prev => prev.map(w => w.area === oldName ? { ...w, area: cleanNew } : w));
    // Sincronizar riesgos/peligros que tengan esta área como proceso
    setHazardsGlobalState(prev => {
      if (!(prev.hazards || []).some(h => h.process === oldName)) return prev;
      const next = {
        ...prev,
        hazards: prev.hazards.map(h => h.process === oldName ? { ...h, process: cleanNew } : h)
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(next));
        } catch { }
      }
      return next;
    });
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_custom_areas_v1', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('agae-areas-updated', { detail: updated }));
      }
    } catch { }
    showNotification(`✓ Área actualizada`, 'success');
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

  const updateAsset = (assetId: string, updates: Partial<SharedAsset>) => {
    if (blockedByDemo()) return;
    setAssets(prev => prev.map(a => a.id === assetId ? { ...a, ...updates } : a));
    showNotification('Ficha del activo actualizada satisfactoriamente');
  };

  const recordAssetInspection = (
    assetId: string,
    inspectionData: Omit<PeriodicSafetyInspection, 'id' | 'consecutive'> & {
      id?: string;
      consecutive?: string;
    }
  ): PeriodicSafetyInspection => {
    const asset = assets.find(a => a.id === assetId);
    const count = preventionControlsGlobalState.safetyInspections.length + 1;
    const defaultConsecutive = `INSP-ACT-${new Date().getFullYear()}-${String(count).padStart(3, '0')}`;
    const newInspection: PeriodicSafetyInspection = {
      ...inspectionData,
      id: inspectionData.id || `insp-act-${Date.now()}`,
      consecutive: inspectionData.consecutive || defaultConsecutive,
      assetId,
      assetCode: asset?.code,
      assetName: asset?.name,
      signatureUrl: inspectionData.signatureUrl,
      signatures: inspectionData.signatures
    };

    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safetyInspections: [newInspection, ...prev.safetyInspections]
    }));

    // Actualizar fecha de inspección y estado del activo
    // Regla: no marcar como operativo si hay hallazgos críticos o pendientes
    const hasCritical = newInspection.criticalFindingsCount > 0;
    const hasTotal = newInspection.totalFindingsCount > 0;
    const newStatus: SharedAsset['status'] = hasCritical
      ? 'REVISION_PENDIENTE'
      : hasTotal
        ? 'REVISION_PENDIENTE'
        : 'OPERATIVO';

    const nextDate = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

    setAssets(prev => prev.map(a => {
      if (a.id !== assetId) return a;
      return {
        ...a,
        lastInspectionDate: inspectionData.inspectionDate,
        nextInspectionDate: nextDate,
        status: newStatus
      };
    }));

    showNotification(
      `Inspección ${newInspection.consecutive} registrada para ${asset?.code || 'activo'}. Cumplimiento: ${newInspection.compliancePercentage.toFixed(0)}%`,
      hasCritical ? 'warning' : 'success'
    );
    syncModuleExecutionToAnnualPlan({
      originId: newInspection.id,
      originCode: newInspection.consecutive,
      category: 'INSPECCIONES_SEGURIDAD',
      moduleCode: 'INSPECTIONS',
      executionDate: newInspection.inspectionDate,
      responsibleName: newInspection.inspectors?.sstLeaderName || 'Inspector SST',
      evidenceFileName: `Inspeccion-${newInspection.consecutive}.pdf`,
      description: `Inspección de activo ${asset?.code || ''} (${newInspection.consecutive}) finalizada con cumplimiento del ${newInspection.compliancePercentage.toFixed(0)}%.`
    });
    return newInspection;
  };

  const createMaintenanceOrderForAsset = (
    assetId: string,
    orderData: Omit<MaintenanceWorkOrder, 'id' | 'orderNumber' | 'creationDate'>,
    options?: { patConfig?: LinkToAnnualPlanConfig; syncToAgenda?: boolean }
  ): MaintenanceWorkOrder => {
    const asset = assets.find(a => a.id === assetId);
    const count = preventionControlsGlobalState.maintenanceOrders.length + 1;
    const orderNumber = `OT-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
    const timestamp = new Date().toISOString().split('T')[0];

    const newOrder: MaintenanceWorkOrder = {
      ...orderData,
      id: `ot-${Date.now()}`,
      orderNumber,
      assetCode: asset?.code || orderData.assetCode,
      assetName: asset?.name || orderData.assetName,
      creationDate: timestamp
    };

    setPreventionControlsGlobalState(prev => ({
      ...prev,
      maintenanceOrders: [newOrder, ...prev.maintenanceOrders]
    }));

    // Actualizar estado y fechas del activo según la ejecución del mantenimiento
    if (orderData.status === 'EJECUTADA_CONFORME') {
      setAssets(prev => prev.map(a => {
        if (a.id !== assetId) return a;
        return {
          ...a,
          status: 'OPERATIVO',
          lastInspectionDate: orderData.executionDate || a.lastInspectionDate,
          nextInspectionDate: orderData.nextRecommendedMaintenanceDate || a.nextInspectionDate
        };
      }));
    } else if (orderData.type === 'CORRECTIVO') {
      setAssets(prev => prev.map(a => a.id === assetId ? { ...a, status: 'MANTENIMIENTO' } : a));
    }

    // Si viene con evidencia, registrarla de forma transversal en el repositorio central de evidencias del SG-SST
    if (orderData.evidenceUrl) {
      const newEvidence: Evidence = {
        id: `evi-maint-${Date.now()}`,
        title: `Evidencia de Mantenimiento ${orderNumber} - ${asset?.name || orderData.assetName} (${asset?.code || orderData.assetCode})`,
        fileType: orderData.evidenceType === 'FOTO' ? 'IMAGE' : orderData.evidenceType === 'CERTIFICADO' ? 'CERTIFICATE' : 'DOCUMENT',
        fileName: orderData.evidenceName || `Mantenimiento-${orderNumber}.pdf`,
        fileSize: '1.2 MB',
        uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        uploadedBy: orderData.technicianName || 'Técnico de Mantenimiento',
        url: orderData.evidenceUrl,
        tags: ['MANTENIMIENTO', 'ACTIVOS', asset?.category || 'EQUIPOS', '4.2.4'],
        evidenceCategory: 'EJECUCION',
        linkedEntityCount: 1,
        linkedEntities: [
          {
            entityType: 'ASSET',
            entityId: assetId,
            entityLabel: `${asset?.code || orderData.assetCode} - ${asset?.name || orderData.assetName}`,
            linkedAt: new Date().toISOString()
          }
        ],
        status: 'VALIDADO'
      };
      setEvidences(prev => [newEvidence, ...prev]);
    }

    showNotification(
      orderData.status === 'EJECUTADA_CONFORME'
        ? `✓ Mantenimiento ${orderNumber} registrado y ejecutado con evidencia para ${asset?.code || 'activo'}`
        : `Orden de Mantenimiento ${orderNumber} registrada para ${asset?.code || 'activo'}`,
      'success'
    );
    // Sincronizar fecha con Mi Agenda (tasks)
    if (options?.syncToAgenda !== false) {
      const agendaDate = orderData.scheduledDate || orderData.executionDate || timestamp;
      setTasks(prev => [
        {
          id: `task-maint-${newOrder.id}`,
          title: `Mantenimiento ${orderData.type}: ${asset?.code || orderData.assetCode} - ${asset?.name || orderData.assetName}`,
          description: orderData.descriptionOfWork,
          module: 'SST',
          type: 'INSPECCION',
          responsible: orderData.responsibleInternal || orderData.technicianName || 'Responsable SG-SST',
          siteName: asset?.siteName || 'Sede Principal',
          dueDate: agendaDate,
          priority: orderData.type === 'CORRECTIVO' ? 'ALTA' : 'MEDIA',
          status: orderData.status === 'EJECUTADA_CONFORME' ? 'COMPLETADA' : 'PENDIENTE',
          targetTab: 'activos'
        },
        ...prev
      ]);
    }

    // Vincular con Plan Anual de Trabajo (PAT) si aplica
    if (options?.patConfig?.enabled) {
      linkModuleActivityToAnnualPlan({
        config: options.patConfig,
        title: `Mantenimiento ${orderData.type} • ${asset?.code || orderData.assetCode} (${asset?.name || orderData.assetName})`,
        description: orderData.descriptionOfWork,
        objective: `Garantizar condiciones operativas seguras de ${asset?.name || orderData.assetName} conforme al Estándar 4.2.5.`,
        category: 'INSPECCIONES_SEGURIDAD',
        legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 Par. 2 y Res. 0312 de 2019 Estándar 4.2.5',
        originRecordId: newOrder.id,
        originRecordCode: orderNumber,
        linkedModule: { code: 'INSPECTIONS', label: 'Mantenimiento 4.2.5 / Activos' }
      });
    }

    if (orderData.status === 'EJECUTADA_CONFORME') {
      updateStandardStatus('std-4.2.5', 'CUMPLE', `Orden de mantenimiento ${orderNumber} ejecutada conforme.`);
      syncModuleExecutionToAnnualPlan({
        originId: newOrder.id,
        originCode: newOrder.orderNumber,
        category: 'INSPECCIONES_SEGURIDAD',
        moduleCode: 'INSPECTIONS',
        titleMatch: asset?.code || orderData.assetCode,
        executionDate: orderData.executionDate || timestamp,
        responsibleName: orderData.technicianName || 'Técnico de Mantenimiento',
        evidenceFileName: orderData.evidenceName || `Mantenimiento-${orderNumber}.pdf`,
        evidenceUrl: orderData.evidenceUrl,
        description: `Mantenimiento ${orderData.type} (${orderNumber}) ejecutado y validado en ${asset?.name || orderData.assetName}.`
      });
    }
    return newOrder;
  };

  const attachEvidenceToMaintenanceOrder = (
    orderId: string,
    evidenceData: {
      evidenceUrl: string;
      evidenceName?: string;
      evidenceType?: 'FOTO' | 'DOCUMENTO' | 'CERTIFICADO' | 'FACTURA' | 'REPORTE_TECNICO';
      evidenceNotes?: string;
    }
  ) => {
    let targetOrder: MaintenanceWorkOrder | undefined;
    setPreventionControlsGlobalState(prev => {
      const updated = prev.maintenanceOrders.map(ot => {
        if (ot.id === orderId || ot.orderNumber === orderId) {
          targetOrder = {
            ...ot,
            evidenceUrl: evidenceData.evidenceUrl,
            evidenceName: evidenceData.evidenceName || ot.evidenceName,
            evidenceType: evidenceData.evidenceType || ot.evidenceType,
            evidenceNotes: evidenceData.evidenceNotes || ot.evidenceNotes
          };
          return targetOrder;
        }
        return ot;
      });
      return { ...prev, maintenanceOrders: updated };
    });

    if (evidenceData.evidenceUrl) {
      const newEvidence: Evidence = {
        id: `evi-maint-${Date.now()}`,
        title: `Evidencia de Mantenimiento ${targetOrder?.orderNumber || orderId} - ${targetOrder?.assetName || 'Activo'}`,
        fileType: evidenceData.evidenceType === 'FOTO' ? 'IMAGE' : evidenceData.evidenceType === 'CERTIFICADO' ? 'CERTIFICATE' : 'DOCUMENT',
        fileName: evidenceData.evidenceName || `Mantenimiento-${targetOrder?.orderNumber || 'Soporte'}.pdf`,
        fileSize: '1.4 MB',
        uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        uploadedBy: targetOrder?.technicianName || 'Técnico de Mantenimiento',
        url: evidenceData.evidenceUrl,
        tags: ['MANTENIMIENTO', 'ACTIVOS', '4.2.4'],
        evidenceCategory: 'EJECUCION',
        linkedEntityCount: 1,
        status: 'VALIDADO'
      };
      setEvidences(prev => [newEvidence, ...prev]);
    }

    showNotification(`Evidencia adjuntada a la orden de mantenimiento con éxito`, 'success');
  };

  // Motor Central de Hallazgos -> Registro original y triaje profesional o transferencia a ACPM
  const addFinding = (findingData: Omit<Finding, 'id' | 'code' | 'createdAt'>, sendDirectToAcpm = false): string => {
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
        actionType: findingData.severity === 'CRITICA' ? 'CORRECTIVA' : 'PREVENTIVA',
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
            action: `Acción ACPM generada desde ${findingData.originType} (${findingData.originModule} - ${findingData.originDetail || 'Registro'})`,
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
    } else {
      // Registrar tarea de triaje en "¿Qué tengo pendiente?"
      setTasks(prev => [
        {
          id: `task-tr-${Date.now()}`,
          title: `Triaje de Hallazgo ${findingCode}: ${findingData.title.slice(0, 48)}`,
          module: findingData.originModule,
          type: 'ACPM',
          dueDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
          responsible: 'Líder SG-SST',
          priority: findingData.severity === 'CRITICA' ? 'CRITICA' : 'ALTA',
          status: 'PENDIENTE',
          linkedId: findingId,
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
      treatmentType: sendDirectToAcpm ? 'CREAR_ACPM' : 'PENDIENTE_TRIAJE',
      linkedAcpmId
    };

    setFindings(prev => [newFinding, ...prev]);
    showNotification(
      sendDirectToAcpm
        ? `Hallazgo ${findingCode} registrado y transferido a Matriz ACPM`
        : `Hallazgo ${findingCode} registrado en la Matriz Central. Pendiente de triaje por el profesional.`
    );
    return findingId;
  };

  // Triaje profesional de hallazgos: Corrección inmediata vs. ACPM formal vs. Descartar
  const triageFinding = (
    findingId: string,
    treatment: 'CORRECCION_INMEDIATA' | 'CREAR_ACPM' | 'DESCARTAR',
    payload: {
      immediateActionDescription?: string;
      immediateResponsible?: string;
      immediateEvidenceNotes?: string;
      actionType?: 'CORRECTIVA' | 'PREVENTIVA' | 'MEJORA';
      acpmTitle?: string;
      priority?: 'ALTA' | 'MEDIA' | 'BAJA';
      responsibleName?: string;
      responsibleEmail?: string;
      dueDate?: string;
      allocatedBudget?: number;
      causeAnalysisMethod?: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO';
      immediateAction?: string;
      correctiveAction?: string;
      dismissalReason?: string;
    }
  ) => {
    if (blockedByDemo()) return;
    const targetFinding = findings.find(f => f.id === findingId);
    if (!targetFinding) return;

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const professionalName = 'Ing. Carlos Mendoza (Líder SST)';

    if (treatment === 'CORRECCION_INMEDIATA') {
      const immediateCorr: FindingImmediateCorrection = {
        actionDescription: payload.immediateActionDescription || 'Corrección inmediata en campo ejecutada satisfactoriamente.',
        responsibleName: payload.immediateResponsible || professionalName,
        completionDate: timestamp,
        evidenceNotes: payload.immediateEvidenceNotes || 'Verificado cumplimiento y subsanación en campo.'
      };

      setFindings(prev => prev.map(f => {
        if (f.id !== findingId) return f;
        return {
          ...f,
          status: 'CORREGIDO_INMEDIATO',
          treatmentType: 'CORRECCION_INMEDIATA',
          immediateCorrection: immediateCorr,
          treatmentNotes: immediateCorr.actionDescription,
          treatmentDate: timestamp,
          treatedBy: professionalName
        };
      }));

      // Marcar tarea de triaje como completada si existía
      setTasks(prev => prev.map(t => {
        if (t.linkedId === findingId) return { ...t, status: 'COMPLETADA' };
        return t;
      }));

      showNotification(`Hallazgo ${targetFinding.code} corregido inmediatamente en campo. Cierre registrado sin duplicidad de ACPM.`, 'success');
      return;
    }

    if (treatment === 'DESCARTAR') {
      setFindings(prev => prev.map(f => {
        if (f.id !== findingId) return f;
        return {
          ...f,
          status: 'DESCARTADO',
          treatmentType: 'DESCARTAR',
          treatmentNotes: payload.dismissalReason || 'Desestimado con concepto técnico profesional.',
          treatmentDate: timestamp,
          treatedBy: professionalName
        };
      }));

      // Marcar tarea de triaje como completada si existía
      setTasks(prev => prev.map(t => {
        if (t.linkedId === findingId) return { ...t, status: 'COMPLETADA' };
        return t;
      }));

      showNotification(`Hallazgo ${targetFinding.code} desestimado conforme a criterio técnico.`, 'info');
      return;
    }

    if (treatment === 'CREAR_ACPM') {
      const nextConsecutive = String(acpmActions.length + 1).padStart(3, '0');
      const actionCode = `ACPM-${new Date().getFullYear()}-${nextConsecutive}`;
      const acpmId = `acpm-${Date.now()}`;
      const title = payload.acpmTitle || targetFinding.title;

      const newAcpm: AcpmAction = {
        id: acpmId,
        code: actionCode,
        findingId: targetFinding.id,
        findingCode: targetFinding.code,
        title: title.startsWith('Acción:') ? title : `Acción: ${title}`,
        originModule: targetFinding.originModule,
        actionType: payload.actionType || (targetFinding.severity === 'CRITICA' ? 'CORRECTIVA' : 'PREVENTIVA'),
        associatedRequirement: targetFinding.legalCriterion || 'Requisito del Sistema Integrado HSEQ',
        causeAnalysisMethod: payload.causeAnalysisMethod || '5_WHY',
        rootCauses: [
          `Desviación detectada: ${targetFinding.description.slice(0, 150)}`,
          'Pendiente de análisis detallado por equipo investigador.'
        ],
        immediateAction: payload.immediateAction || 'Asegurar el área o proceso involucrado.',
        correctiveAction: payload.correctiveAction || 'Implementar control definitivo para evitar recurrencia.',
        responsibleName: payload.responsibleName || targetFinding.reportedBy || professionalName,
        responsibleEmail: payload.responsibleEmail || 'hseq@andina.com.co',
        dueDate: payload.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        priority: payload.priority || (targetFinding.severity === 'CRITICA' ? 'ALTA' : 'MEDIA'),
        status: 'ABIERTA',
        allocatedBudget: payload.allocatedBudget || 0,
        evidences: [],
        history: [
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: professionalName,
            action: `ACPM generada formalmente tras triaje de hallazgo ${targetFinding.code} (${targetFinding.originType})`,
            newState: 'ABIERTA',
            comment: `Tratamiento: ${payload.actionType || 'CORRECTIVA'}`
          }
        ]
      };

      setAcpmActions(prev => [newAcpm, ...prev]);

      // Actualizar hallazgo vinculándolo
      setFindings(prev => prev.map(f => {
        if (f.id !== findingId) return f;
        return {
          ...f,
          status: 'EN_ACPM',
          treatmentType: 'CREAR_ACPM',
          linkedAcpmId: acpmId,
          treatmentNotes: `Canalizado a ${actionCode} (${newAcpm.actionType})`,
          treatmentDate: timestamp,
          treatedBy: professionalName
        };
      }));

      // Agregar tarea
      setTasks(prev => [
        {
          id: `task-${Date.now()}`,
          title: `Completar Análisis de Causas y Plan para ${actionCode}`,
          module: targetFinding.originModule,
          type: 'ACPM',
          dueDate: newAcpm.dueDate,
          responsible: newAcpm.responsibleName,
          priority: newAcpm.priority === 'ALTA' ? 'CRITICA' : 'ALTA',
          status: 'PENDIENTE',
          linkedId: acpmId,
          siteName: targetFinding.siteName
        },
        ...prev.map(t => (t.linkedId === findingId ? { ...t, status: 'COMPLETADA' as const } : t))
      ]);

      showNotification(`Acción ${actionCode} creada y vinculada al hallazgo ${targetFinding.code} exitosamente.`, 'success');
    }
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

    // Sincronizar hallazgo y reporte QR si la acción se cierra
    const targetAcpm = acpmActions.find(a => a.id === id);
    if (targetAcpm) {
      if (newStatus === 'CERRADA') {
        setFindings(prev => prev.map(f => {
          if (f.id === targetAcpm.findingId || f.code === targetAcpm.findingCode) {
            return { ...f, status: 'RESUELTO' };
          }
          return f;
        }));

        setCommunicationState(prev => ({
          ...prev,
          reports: prev.reports.map(r => {
            if (
              r.id === targetAcpm.findingId ||
              r.consecutive === targetAcpm.findingCode ||
              r.linkedAcpmId === targetAcpm.id ||
              r.linkedAcpmCode === targetAcpm.code
            ) {
              return {
                ...r,
                status: 'VINCULADO_ACPM',
                linkedAcpmId: targetAcpm.id,
                linkedAcpmCode: targetAcpm.code,
                updatedAt: timestamp
              };
            }
            return r;
          })
        }));

        try {
          const pubReports = getPublicQrReports();
          const matched = pubReports.find(r =>
            r.id === targetAcpm.findingId ||
            r.consecutive === targetAcpm.findingCode ||
            r.linkedAcpmId === targetAcpm.id ||
            r.linkedAcpmCode === targetAcpm.code
          );
          if (matched) {
            savePublicQrReport({
              ...matched,
              status: 'VINCULADO_ACPM',
              linkedAcpmId: targetAcpm.id,
              linkedAcpmCode: targetAcpm.code,
              updatedAt: timestamp
            });
          }
        } catch (e) {
          console.warn('Error sincronizando reporte cerrado:', e);
        }
      }
    }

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

  const saveAcpmCauseAnalysis = (
    id: string,
    method: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO',
    causes: string[],
    whysAnalysis?: AcpmWhysAnalysis,
    options?: {
      advanceStatus?: boolean;
      customComment?: string;
      isAiAssisted?: boolean;
      authorName?: string;
      correctiveAction?: string;
      immediateAction?: string;
      title?: string;
      silent?: boolean;
    }
  ) => {
    if (!options?.silent && blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const author = options?.authorName || (options?.isAiAssisted ? 'Asistente IA SST (Co-piloto HSEQ)' : 'Profesional SST con Licencia');
    const comment = options?.customComment || (options?.isAiAssisted
      ? `Análisis de Causa Raíz (5 Porqués) asistido por IA HSEQ y validado por el profesional.`
      : `Análisis de Causa Raíz redactado formalmente por el profesional.`);

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      const shouldAdvance = options?.advanceStatus !== false && (acpm.status === 'ABIERTA' || (acpm.status as string) === 'EN_ANALISIS_DE_CAUSA');
      const newStatus = shouldAdvance ? 'EN_EJECUCION' : acpm.status;
      return {
        ...acpm,
        title: options?.title?.trim() || acpm.title,
        correctiveAction: options?.correctiveAction?.trim() || acpm.correctiveAction,
        immediateAction: options?.immediateAction?.trim() || acpm.immediateAction,
        causeAnalysisMethod: method,
        rootCauses: causes,
        whysAnalysis: whysAnalysis || acpm.whysAnalysis,
        status: newStatus,
        history: options?.silent
          ? acpm.history
          : [
            ...acpm.history,
            {
              id: `h-${Date.now()}`,
              timestamp,
              userName: author,
              action: `Análisis de causa registrado [${method}] ${options?.isAiAssisted ? '(Asistido por IA)' : '(Redactado por Profesional)'}`,
              previousState: acpm.status,
              newState: newStatus,
              comment: comment
            }
          ]
      };
    }));

    if (!options?.silent) {
      showNotification(
        options?.isAiAssisted
          ? 'Análisis de causa y 5 porqués asistido por IA guardado con éxito'
          : 'Análisis de causa y 5 porqués registrado satisfactoriamente',
        'success'
      );
    }
  };

  const attachEvidenceToAcpm = (acpmId: string, evidenceId: string, category?: EvidenceCategory) => {
    if (blockedByDemo()) return;
    const evidence = evidences.find(e => e.id === evidenceId);
    if (!evidence) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const updatedEvidence: Evidence = category ? { ...evidence, evidenceCategory: category } : evidence;

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;
      const exists = acpm.evidences.some(e => e.id === evidenceId);
      if (exists) return acpm;
      return {
        ...acpm,
        evidences: [...acpm.evidences, updatedEvidence],
        stage: category === 'EFICACIA' ? 'VERIFICACION' : (acpm.stage === 'PLAN_ACCION' ? 'EJECUCION' : acpm.stage),
        status: acpm.status === 'EN_EJECUCION' || acpm.status === 'PENDIENTE_EVIDENCIA' ? 'PENDIENTE_VERIFICACION' : acpm.status,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: 'Responsable de Acción',
            action: `Evidencia vinculada [${category || 'EJECUCIÓN'}]: ${evidence.title}.`,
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
    evidenceData: Omit<Evidence, 'id' | 'uploadedAt' | 'linkedEntityCount'> & { evidenceCategory?: EvidenceCategory }
  ): Evidence => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newEvidence: Evidence = {
      ...evidenceData,
      id: `evi-${Date.now()}`,
      uploadedAt: timestamp,
      linkedEntityCount: 1,
      evidenceCategory: evidenceData.evidenceCategory || 'EJECUCION'
    };

    setEvidences(prev => [newEvidence, ...prev]);

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;
      return {
        ...acpm,
        evidences: [...acpm.evidences, newEvidence],
        stage: newEvidence.evidenceCategory === 'EFICACIA' ? 'VERIFICACION' : (acpm.stage === 'PLAN_ACCION' ? 'EJECUCION' : acpm.stage),
        status: acpm.status === 'EN_EJECUCION' || acpm.status === 'PENDIENTE_EVIDENCIA' || acpm.status === 'ABIERTA'
          ? 'PENDIENTE_VERIFICACION'
          : acpm.status,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: newEvidence.uploadedBy || 'Responsable HSEQ',
            action: `Evidencia cargada y vinculada [${newEvidence.evidenceCategory || 'EJECUCION'}]: "${newEvidence.title}" (${newEvidence.fileName}).`,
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
  const verifyAcpmEfficacy = (
    acpmId: string,
    result: 'EFICAZ' | 'NO_EFICAZ',
    notes: string,
    verifierName: string,
    verificationMethod?: string,
    updatedCauseAnalysis?: {
      method?: '5_WHY' | 'ISHIKAWA' | 'ARBOL_CAUSAS' | 'OTRO';
      causes?: string[];
      whysAnalysis?: AcpmWhysAnalysis;
      ishikawaAnalysis?: AcpmIshikawaAnalysis;
      correctiveAction?: string;
      immediateAction?: string;
    },
    efficacyCriterion?: string
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const newStatus: AcpmStatus = result === 'EFICAZ' ? 'CERRADA' : 'REABIERTA';
    const methodText = verificationMethod || 'Inspección de seguimiento y verificación en campo';

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== acpmId) return acpm;

      const newMethod = updatedCauseAnalysis?.method || acpm.causeAnalysisMethod;
      const newCauses = updatedCauseAnalysis?.causes && updatedCauseAnalysis.causes.length > 0 ? updatedCauseAnalysis.causes : acpm.rootCauses;
      const newWhys = updatedCauseAnalysis?.whysAnalysis || acpm.whysAnalysis;
      const newIshikawa = updatedCauseAnalysis?.ishikawaAnalysis || acpm.ishikawaAnalysis;
      const aiTag = newWhys?.isAiAssisted || newIshikawa?.isAiAssisted ? ' [Causas Asistidas por IA]' : ' [Causas Validadas por Profesional]';

      return {
        ...acpm,
        correctiveAction: updatedCauseAnalysis?.correctiveAction?.trim() || acpm.correctiveAction,
        immediateAction: updatedCauseAnalysis?.immediateAction?.trim() || acpm.immediateAction,
        status: newStatus,
        stage: result === 'EFICAZ' ? 'CIERRE' : 'ANALISIS',
        verificationResult: result,
        verificationNotes: notes,
        verificationMethod: methodText,
        verifiedAt: timestamp,
        verifiedBy: verifierName,
        efficacyCriterion: efficacyCriterion || acpm.efficacyCriterion,
        causeAnalysisMethod: newMethod,
        rootCauses: newCauses,
        whysAnalysis: newWhys,
        ishikawaAnalysis: newIshikawa,
        reopenCount: result === 'NO_EFICAZ' ? (acpm.reopenCount || 0) + 1 : acpm.reopenCount,
        reopenReason: result === 'NO_EFICAZ' ? notes : acpm.reopenReason,
        reopenedAt: result === 'NO_EFICAZ' ? timestamp : acpm.reopenedAt,
        reopenedBy: result === 'NO_EFICAZ' ? verifierName : acpm.reopenedBy,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: verifierName,
            action: result === 'EFICAZ'
              ? `Verificación de eficacia: EFICAZ mediante [${methodText}]${aiTag}. Cierre formal de ciclo PHVA.`
              : `Verificación de eficacia: NO EFICAZ mediante [${methodText}]. Reabierta para nuevo ciclo de análisis de causa.`,
            previousState: acpm.status,
            newState: newStatus,
            comment: notes
          }
        ]
      };
    }));

    // Si fue eficaz, actualizar estado del hallazgo de origen y reporte vinculado
    const targetAcpm = acpmActions.find(a => a.id === acpmId);
    if (result === 'EFICAZ') {
      const todayIso = new Date().toISOString().substring(0, 10);
      syncModuleExecutionToAnnualPlan({
        originId: acpmId,
        originCode: targetAcpm?.code,
        category: 'MEJORA_CONTINUA_ACPM',
        moduleCode: 'IMPROVEMENT',
        executionDate: todayIso,
        responsibleName: verifierName,
        evidenceFileName: targetAcpm?.evidences?.[0]?.fileName || `Cierre-Eficaz-${targetAcpm?.code || acpmId}.pdf`,
        description: `Acción ACPM ${targetAcpm?.code || ''} cerrada y validada como EFICAZ mediante ${methodText}.`
      });
    }
    if (targetAcpm) {
      setFindings(prev => prev.map(f => {
        if (f.id === targetAcpm.findingId || f.code === targetAcpm.findingCode) {
          return { ...f, status: result === 'EFICAZ' ? 'RESUELTO' : 'EN_ACPM' };
        }
        return f;
      }));

      // Mantener reporte QR como VINCULADO_ACPM con datos de la acción cerrada
      setCommunicationState(prev => ({
        ...prev,
        reports: prev.reports.map(r => {
          if (
            r.id === targetAcpm.findingId ||
            r.consecutive === targetAcpm.findingCode ||
            r.linkedAcpmId === targetAcpm.id ||
            r.linkedAcpmCode === targetAcpm.code
          ) {
            return {
              ...r,
              status: 'VINCULADO_ACPM',
              linkedAcpmId: targetAcpm.id,
              linkedAcpmCode: targetAcpm.code,
              updatedAt: timestamp
            };
          }
          return r;
        })
      }));

      try {
        const pubReports = getPublicQrReports();
        const matched = pubReports.find(r =>
          r.id === targetAcpm.findingId ||
          r.consecutive === targetAcpm.findingCode ||
          r.linkedAcpmId === targetAcpm.id ||
          r.linkedAcpmCode === targetAcpm.code
        );
        if (matched) {
          savePublicQrReport({
            ...matched,
            status: 'VINCULADO_ACPM',
            linkedAcpmId: targetAcpm.id,
            linkedAcpmCode: targetAcpm.code,
            updatedAt: timestamp
          });
        }
      } catch (e) {
        console.warn('Error sincronizando reporte verificado:', e);
      }
    }
    showNotification(
      result === 'EFICAZ'
        ? 'Acción ACPM verificada como EFICAZ y cerrada formalmente con análisis causal validado'
        : 'Acción ACPM calificada como NO EFICAZ: Reabierta para reformulación de causas y plan correctivo',
      result === 'EFICAZ' ? 'success' : 'warning'
    );
  };

  const reopenAcpmAction = (id: string, reason: string, reopenerName: string) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      const nextCycle = (acpm.reopenCount || 0) + 1;
      return {
        ...acpm,
        status: 'REABIERTA',
        stage: 'ANALISIS',
        reopenCount: nextCycle,
        reopenReason: reason,
        reopenedAt: timestamp,
        reopenedBy: reopenerName,
        verificationResult: 'NO_EFICAZ',
        causeValidated: false, // Requiere nueva validación humana
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: reopenerName,
            action: `Acción ACPM reabierta formalmente por no eficacia / reincidencia (Ciclo ${nextCycle + 1}). Regresa a etapa de Análisis de Causa.`,
            previousState: acpm.status,
            newState: 'REABIERTA',
            comment: reason
          }
        ]
      };
    }));
    showNotification('Acción ACPM reabierta formalmente para nuevo ciclo de análisis causal', 'warning');
  };

  const advanceAcpmStage = (
    id: string,
    newStage: 'ANALISIS' | 'PLAN_ACCION' | 'EJECUCION' | 'VERIFICACION' | 'CIERRE',
    comment?: string
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      let newStatus: AcpmStatus = acpm.status;
      if (newStage === 'ANALISIS') newStatus = 'EN_ANALISIS';
      else if (newStage === 'PLAN_ACCION') newStatus = 'EN_ANALISIS';
      else if (newStage === 'EJECUCION') newStatus = 'EN_EJECUCION';
      else if (newStage === 'VERIFICACION') newStatus = 'PENDIENTE_VERIFICACION';
      else if (newStage === 'CIERRE' && acpm.verificationResult === 'EFICAZ') newStatus = 'CERRADA';

      return {
        ...acpm,
        stage: newStage,
        status: newStatus,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: 'Líder HSEQ',
            action: `Transición de etapa de flujo a: ${newStage}`,
            previousState: acpm.stage || 'ANALISIS',
            newState: newStage,
            comment: comment || `Avance de etapa a ${newStage}`
          }
        ]
      };
    }));
    showNotification(`Etapa del flujo ACPM avanzada a: ${newStage}`);
  };

  const validateAcpmCauses = (id: string, validatorName: string, roleOrLicense?: string) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const certString = roleOrLicense ? `${validatorName} (${roleOrLicense})` : validatorName;
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      return {
        ...acpm,
        causeValidated: true,
        causeValidatedBy: certString,
        causeValidatedAt: timestamp,
        stage: acpm.stage === 'ANALISIS' ? 'PLAN_ACCION' : (acpm.stage || 'PLAN_ACCION'),
        status: acpm.status === 'ABIERTA' || acpm.status === 'EN_ANALISIS' ? 'EN_EJECUCION' : acpm.status,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: certString,
            action: `Análisis de Causa Raíz (${acpm.causeAnalysisMethod}) validado y aprobado oficialmente por el profesional responsable.`,
            previousState: acpm.status,
            newState: acpm.status === 'ABIERTA' || acpm.status === 'EN_ANALISIS' ? 'EN_EJECUCION' : acpm.status,
            comment: 'Causas validadas y aprobadas como soporte técnico oficial para la eliminación de la condición subestándar.'
          }
        ]
      };
    }));
    showNotification(`Análisis de causa validado y aprobado por ${certString}`, 'success');
  };

  const saveAcpmIshikawaAnalysis = (
    id: string,
    ishikawa: AcpmIshikawaAnalysis,
    options?: { authorName?: string; isAiAssisted?: boolean; isValidated?: boolean; advanceStatus?: boolean; correctiveAction?: string; immediateAction?: string }
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const author = options?.authorName || (options?.isAiAssisted ? 'Asistente IA SST (Diagrama Ishikawa)' : 'Profesional SST con Licencia');
    const flatCauses: string[] = [
      ...(ishikawa.manpower || ishikawa.manoDeObra || []).map((c: string) => `Mano de Obra: ${c}`),
      ...(ishikawa.machinery || ishikawa.maquinaria || []).map((c: string) => `Maquinaria: ${c}`),
      ...(ishikawa.methods || ishikawa.metodos || []).map((c: string) => `Métodos: ${c}`),
      ...(ishikawa.materials || ishikawa.materiales || []).map((c: string) => `Materiales: ${c}`),
      ...(ishikawa.environment || ishikawa.medioAmbiente || []).map((c: string) => `Medio Ambiente: ${c}`),
      ...(ishikawa.measurement || ishikawa.medicion || []).map((c: string) => `Medición: ${c}`)
    ];
    if (ishikawa.rootCauseConclusion) {
      flatCauses.push(`Causa Raíz Conclusiva: ${ishikawa.rootCauseConclusion}`);
    }

    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      return {
        ...acpm,
        correctiveAction: options?.correctiveAction?.trim() || acpm.correctiveAction,
        immediateAction: options?.immediateAction?.trim() || acpm.immediateAction,
        causeAnalysisMethod: 'ISHIKAWA',
        ishikawaAnalysis: ishikawa,
        rootCauses: flatCauses,
        causeValidated: options?.isValidated ?? acpm.causeValidated,
        causeValidatedBy: options?.isValidated ? author : acpm.causeValidatedBy,
        causeValidatedAt: options?.isValidated ? timestamp : acpm.causeValidatedAt,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: author,
            action: `Análisis de Causa Raíz por Diagrama de Ishikawa (6M) registrado ${options?.isAiAssisted ? '(Asistido por IA)' : '(Validado por Profesional)'}`,
            previousState: acpm.status,
            newState: acpm.status,
            comment: ishikawa.rootCauseConclusion || 'Espina de pescado 6M consolidada'
          }
        ]
      };
    }));
    showNotification('Diagrama de Ishikawa (6M) guardado satisfactoriamente', 'success');
  };

  const updateAcpmDates = (
    id: string,
    dates: { openDate?: string; executionDate?: string; dueDate?: string },
    reason?: string
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setAcpmActions(prev => prev.map(acpm => {
      if (acpm.id !== id) return acpm;
      const changes: string[] = [];
      if (dates.openDate && dates.openDate !== acpm.openDate) changes.push(`Apertura: ${dates.openDate}`);
      if (dates.executionDate && dates.executionDate !== acpm.executionDate) changes.push(`Ejecución: ${dates.executionDate}`);
      if (dates.dueDate && dates.dueDate !== acpm.dueDate) changes.push(`Vencimiento: ${acpm.dueDate} ➔ ${dates.dueDate}`);

      return {
        ...acpm,
        openDate: dates.openDate || acpm.openDate,
        executionDate: dates.executionDate || acpm.executionDate,
        dueDate: dates.dueDate || acpm.dueDate,
        history: [
          ...acpm.history,
          {
            id: `h-${Date.now()}`,
            timestamp,
            userName: 'Líder HSEQ',
            action: `Fechas actualizadas/reprogramadas: ${changes.join(', ')}`,
            comment: reason || 'Ajuste de cronograma y coherencia temporal'
          }
        ]
      };
    }));
    const targetAcpmForDates = acpmActions.find(a => a.id === id);
    if (dates.dueDate || dates.executionDate) {
      syncModuleRescheduleToAnnualPlan({
        originId: id,
        originCode: targetAcpmForDates?.code,
        newDate: (dates.dueDate || dates.executionDate)!,
        reason: reason || 'Ajuste de cronograma de acción ACPM',
        userName: 'Líder HSEQ'
      });
    }
    showNotification('Fechas de la acción ACPM actualizadas con registro de auditoría', 'info');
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
      linkedEntityCount: evidenceData.linkedEntities?.length || 1,
      status: evidenceData.status || 'RECIBIDO'
    };
    setEvidences(prev => [newEvidence, ...prev]);
    showNotification(`Evidencia "${newEvidence.title}" almacenada en el Motor Central`);
    return newEvidence;
  };

  const validateEvidence = (evidenceId: string, validatedBy: string, status: 'VALIDADO' | 'RECIBIDO' = 'VALIDADO') => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setEvidences(prev => prev.map(e => {
      if (e.id !== evidenceId) return e;
      return {
        ...e,
        status,
        validatedAt: status === 'VALIDADO' ? timestamp : undefined,
        validatedBy: status === 'VALIDADO' ? validatedBy : undefined
      };
    }));
    showNotification(
      status === 'VALIDADO'
        ? `✓ Evidencia validada técnicamente por ${validatedBy}`
        : 'Estado de evidencia restablecido a RECIBIDO',
      'success'
    );
  };

  const linkEvidenceToEntity = (evidenceId: string, link: EvidenceEntityLink) => {
    if (blockedByDemo()) return;
    setEvidences(prev => prev.map(e => {
      if (e.id !== evidenceId) return e;
      const existing = e.linkedEntities || [];
      const alreadyLinked = existing.some(l => l.entityType === link.entityType && l.entityId === link.entityId);
      if (alreadyLinked) return e;
      const updated = [...existing, link];
      return {
        ...e,
        linkedEntities: updated,
        linkedEntityCount: updated.length
      };
    }));
    showNotification(`✓ Evidencia vinculada exitosamente a ${link.entityLabel}`, 'success');
  };

  const toggleTaskStatus = (taskId: string) => {
    if (blockedByDemo()) return;
    const current = tasks.find(t => t.id === taskId);
    if (!current) return;
    const isCompleted = current.status !== 'COMPLETADA';
    const nextStatus: Task['status'] = isCompleted ? 'COMPLETADA' : 'PENDIENTE';

    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      return { ...t, status: nextStatus };
    }));

    // Sincronizar automáticamente con el Plan Anual de Trabajo (PAT)
    const task = current;
    const todayIso = new Date().toISOString().substring(0, 10);

    setAnnualWorkPlanDocument(prev => {
      let changed = false;
      const updatedActivities = prev.activities.map(act => {
        const isTargetAct =
          (task.linkedPatActivityId && act.id === task.linkedPatActivityId) ||
          act.monthlyOccurrences.some(o => o.linkedModuleId === taskId || o.linkedModuleId === task.id) ||
          (act.title.trim().toLowerCase() === task.title.trim().toLowerCase());

        if (!isTargetAct) return act;
        changed = true;

        const updatedOccurrences = act.monthlyOccurrences.map(occ => {
          if (isCompleted) {
            return {
              ...occ,
              status: 'CUMPLIDA_VERIFICADA' as const,
              executionDate: todayIso,
              registeredBy: task.responsible || 'Responsable SST',
              executionDescription: occ.executionDescription || `Completada desde Mi Gestión: ${task.title}`
            };
          } else {
            return {
              ...occ,
              status: 'PROGRAMADA' as const,
              executionDate: undefined
            };
          }
        });

        return {
          ...act,
          monthlyOccurrences: updatedOccurrences
        };
      });

      if (!changed) return prev;
      return {
        ...prev,
        activities: updatedActivities
      };
    });
  };

  const addTask = (taskData: Omit<Task, 'id'>): Task => {
    const taskId = `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const resolved = resolvePatCategoryAndModule(
      taskData.type,
      taskData.linkedModuleCode,
      taskData.module
    );

    const newTask: Task = {
      ...taskData,
      id: taskId,
      targetTab: taskData.targetTab || resolved.targetTab,
      linkedSubTab: taskData.linkedSubTab || resolved.targetSubTab,
      linkedPatActivityId: taskData.linkedPatActivityId,
      linkedPatActivityCode: taskData.linkedPatActivityCode,
      linkToPat: false
    };

    if (!blockedByDemo()) {
      setTasks(prev => [newTask, ...prev]);
      showNotification(`Tarea "${taskData.title}" registrada exitosamente en Mi Gestión`, 'success');
    }

    return newTask;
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

    const planLimits = getPlanLimits(characterization?.calculatedSstStandards, organization.riskLevelArl);
    const activeWorkersCount = workers.filter(w => w.status !== 'INACTIVO').length;
    if (workerData.status !== 'INACTIVO' && activeWorkersCount >= planLimits.maxWorkers) {
      showNotification(
        `Límite alcanzado (${planLimits.maxWorkers} trabajadores activos) para tu ${planLimits.planLabel}. Actualiza a un plan superior para registrar más colaboradores.`,
        'warning'
      );
      return undefined as unknown as MasterWorker;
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

    const nextAddedWorkers = deduplicateWorkers([newWorker, ...workers]);
    setWorkers(nextAddedWorkers);
    persistWorkersImmediately(nextAddedWorkers);

    // Sincronización automática con Rendición de Cuentas (Estándar 2.3.1)
    if (newWorker.hasSstResponsibilities) {
      setAccountabilityState(prev => {
        const currentPeriod = prev.currentPeriod;
        const exists = prev.reports.some(
          r => (r.workerId === newWorker.id || r.workerDocNumber === newWorker.docNumber) && r.period === currentPeriod
        );
        if (exists) return prev;
        const nextConsecutive = prev.reports.length + 1;
        const reportCode = `RC-${currentPeriod}-${String(nextConsecutive).padStart(3, '0')}`;
        const newReport: AccountabilityReport = {
          id: `rep-sync-${Date.now()}-${newWorker.id}`,
          code: reportCode,
          period: currentPeriod,
          workerId: newWorker.id,
          workerName: `${newWorker.firstName} ${newWorker.lastName}`,
          workerDocNumber: newWorker.docNumber,
          workerPosition: newWorker.position,
          workerArea: newWorker.area,
          roleCategory: newWorker.sstRoleCategory || 'TRABAJADORES_FUNCIONES_SST',
          sstRoleTitle: newWorker.sstRoleTitle || `${newWorker.position} (Funciones SST)`,
          assignedResponsibilities: newWorker.sstResponsibilitiesNotes
            ? [newWorker.sstResponsibilitiesNotes]
            : [
              `Ejecución y reporte de las actividades asignadas en el Plan Anual de Trabajo vigencia ${currentPeriod}.`,
              'Reporte oportuno de condiciones subestándar, actos inseguros y presuntos incidentes de trabajo.',
              'Participación en capacitaciones, simulacros y comités del SG-SST.'
            ],
          status: 'PENDIENTE',
          dueDate: `${currentPeriod}-11-30`,
          managementDescription: '',
          achievedResults: '',
          unexecutedCauses: '',
          difficultiesFaced: '',
          resourcesRequired: '',
          incidentHighlights: '',
          proposedImprovements: '',
          commitmentsNextPeriod: '',
          registeredInRepository: false,
          historyLog: [
            {
              id: `h-${Date.now()}`,
              timestamp: new Date().toISOString(),
              action: 'Formulario individual de Rendición de Cuentas generado automáticamente',
              author: 'Sistema AGAE'
            }
          ]
        };
        return {
          ...prev,
          reports: [...prev.reports, newReport]
        };
      });
    }

    showNotification(
      `Trabajador(a) ${newWorker.firstName} ${newWorker.lastName} registrado(a) exitosamente en la Base Maestra`,
      'success'
    );
    return newWorker;
  };

  const bulkAddWorkers = (
    workersData: Array<Omit<MasterWorker, 'id' | 'createdAt' | 'updatedAt' | 'auditTrail' | 'laborHistory'> & { initialLaborNotes?: string }>,
    userName = 'Carga Masiva Excel / Talento Humano'
  ): { createdCount: number; createdWorkers: MasterWorker[]; skippedCount: number } => {
    if (blockedByDemo()) throw new Error('Acción bloqueada en modo demostración');

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const today = now.substring(0, 10);
    const existingDocSet = new Set(workers.map(w => w.docNumber.replace(/\D/g, '')));

    const newWorkers: MasterWorker[] = [];
    const newReports: AccountabilityReport[] = [];
    const newAreasToRegister = new Set<string>();
    let skippedCount = 0;

    const planLimits = getPlanLimits(characterization?.calculatedSstStandards, organization.riskLevelArl);
    const currentActiveCount = workers.filter(w => w.status !== 'INACTIVO').length;
    let addedActiveCount = 0;
    let planLimitReached = false;

    workersData.forEach((workerData, index) => {
      const cleanDoc = workerData.docNumber.replace(/\D/g, '');
      if (!cleanDoc || existingDocSet.has(cleanDoc)) {
        skippedCount++;
        return;
      }
      const isAddingActive = workerData.status !== 'INACTIVO';
      if (isAddingActive && currentActiveCount + addedActiveCount >= planLimits.maxWorkers) {
        skippedCount++;
        planLimitReached = true;
        return;
      }
      if (isAddingActive) {
        addedActiveCount++;
      }
      existingDocSet.add(cleanDoc);

      const workerId = `wrk-${Date.now()}-${index}`;

      if (workerData.area && workerData.area.trim()) {
        newAreasToRegister.add(workerData.area.trim());
      }

      const initialHistoryEntry: WorkerLaborHistoryEntry = {
        id: `lh-${Date.now()}-${index}`,
        changeDate: workerData.hireDate || today,
        newPosition: workerData.position,
        newArea: workerData.area,
        reason: 'INGRESO',
        registeredBy: userName,
        notes: workerData.initialLaborNotes || 'Importación inicial desde archivo Excel a la Base Maestra.'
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
            id: `aud-${Date.now()}-${index}`,
            timestamp: now,
            userName,
            action: 'CREACION',
            reason: 'Registro masivo en la Base Maestra desde archivo Excel.'
          }
        ],
        createdAt: today,
        updatedAt: today
      };

      newWorkers.push(newWorker);

      // Sincronización automática con Rendición de Cuentas (Estándar 2.3.1)
      if (newWorker.hasSstResponsibilities) {
        const currentPeriod = accountabilityState.currentPeriod || String(new Date().getFullYear());
        const reportCode = `RC-${currentPeriod}-${String(accountabilityState.reports.length + newReports.length + 1).padStart(3, '0')}`;
        newReports.push({
          id: `rep-sync-${Date.now()}-${newWorker.id}`,
          code: reportCode,
          period: currentPeriod,
          workerId: newWorker.id,
          workerName: `${newWorker.firstName} ${newWorker.lastName}`,
          workerDocNumber: newWorker.docNumber,
          workerPosition: newWorker.position,
          workerArea: newWorker.area,
          roleCategory: newWorker.sstRoleCategory || 'TRABAJADORES_FUNCIONES_SST',
          sstRoleTitle: newWorker.sstRoleTitle || `${newWorker.position} (Funciones SST)`,
          assignedResponsibilities: newWorker.sstResponsibilitiesNotes
            ? [newWorker.sstResponsibilitiesNotes]
            : [
              `Ejecución y reporte de las actividades asignadas en el Plan Anual de Trabajo vigencia ${currentPeriod}.`,
              'Reporte oportuno de condiciones subestándar, actos inseguros y presuntos incidentes de trabajo.',
              'Participación en capacitaciones, simulacros y comités del SG-SST.'
            ],
          status: 'PENDIENTE',
          dueDate: `${currentPeriod}-11-30`,
          managementDescription: '',
          achievedResults: '',
          unexecutedCauses: '',
          difficultiesFaced: '',
          resourcesRequired: '',
          incidentHighlights: '',
          proposedImprovements: '',
          commitmentsNextPeriod: '',
          registeredInRepository: false,
          historyLog: [
            {
              id: `h-${Date.now()}-${index}`,
              timestamp: new Date().toISOString(),
              action: 'Formulario individual de Rendición de Cuentas generado automáticamente tras carga masiva',
              author: 'Sistema AGAE'
            }
          ]
        });
      }
    });

    if (planLimitReached) {
      showNotification(
        `Algunos trabajadores fueron omitidos porque se alcanzó el límite máximo de ${planLimits.maxWorkers} trabajadores activos para tu ${planLimits.planLabel}.`,
        'warning'
      );
    }

    if (newWorkers.length > 0) {
      const nextBulkWorkers = deduplicateWorkers([...newWorkers, ...workers]);
      setWorkers(nextBulkWorkers);
      persistWorkersImmediately(nextBulkWorkers);

      if (newReports.length > 0) {
        setAccountabilityState(prev => ({
          ...prev,
          reports: [...prev.reports, ...newReports]
        }));
      }

      // Si llegaron áreas que no existían en la organización, incorporarlas
      if (newAreasToRegister.size > 0) {
        const currentAreas = organization.areas || [];
        const mergedAreas = Array.from(new Set([...currentAreas, ...Array.from(newAreasToRegister)]));
        if (mergedAreas.length > currentAreas.length) {
          updateOrganization({ areas: mergedAreas });
        }
      }

      showNotification(
        `Se han importado ${newWorkers.length} trabajador(es) exitosamente a la Base Maestra.${skippedCount > 0 ? ` (${skippedCount} omitidos por documento repetido)` : ''}`,
        'success'
      );
    } else if (skippedCount > 0) {
      showNotification('No se agregaron trabajadores: todos los documentos del archivo ya se encuentran registrados', 'warning');
    }

    return {
      createdCount: newWorkers.length,
      createdWorkers: newWorkers,
      skippedCount
    };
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

    // Sincronizar automáticamente con Rendición de Cuentas según hasSstResponsibilities
    if (updates.hasSstResponsibilities === true) {
      setAccountabilityState(prev => {
        const currentPeriod = prev.currentPeriod;
        const targetWorker = workers.find(w => w.id === id);
        const wDoc = updates.docNumber || targetWorker?.docNumber || '';
        const wName = updates.firstName && updates.lastName
          ? `${updates.firstName} ${updates.lastName}`
          : targetWorker ? `${targetWorker.firstName} ${targetWorker.lastName}` : 'Colaborador';
        const wPos = updates.position || targetWorker?.position || 'Cargo SST';
        const wArea = updates.area || targetWorker?.area || 'Operaciones';
        const wCat = updates.sstRoleCategory || targetWorker?.sstRoleCategory || 'TRABAJADORES_FUNCIONES_SST';
        const wRole = updates.sstRoleTitle || targetWorker?.sstRoleTitle || `${wPos} (Funciones SST)`;
        const wNotes = updates.sstResponsibilitiesNotes || targetWorker?.sstResponsibilitiesNotes;

        const exists = prev.reports.some(
          r => (r.workerId === id || (wDoc && r.workerDocNumber === wDoc)) && r.period === currentPeriod
        );

        if (exists) {
          return {
            ...prev,
            reports: prev.reports.map(r =>
              (r.workerId === id || (wDoc && r.workerDocNumber === wDoc)) && r.period === currentPeriod
                ? {
                  ...r,
                  workerName: wName,
                  workerPosition: wPos,
                  workerArea: wArea,
                  roleCategory: wCat,
                  sstRoleTitle: wRole,
                  assignedResponsibilities: wNotes ? [wNotes] : r.assignedResponsibilities
                }
                : r
            )
          };
        }

        const nextConsecutive = prev.reports.length + 1;
        const reportCode = `RC-${currentPeriod}-${String(nextConsecutive).padStart(3, '0')}`;
        const newReport: AccountabilityReport = {
          id: `rep-sync-${Date.now()}-${id}`,
          code: reportCode,
          period: currentPeriod,
          workerId: id,
          workerName: wName,
          workerDocNumber: wDoc,
          workerPosition: wPos,
          workerArea: wArea,
          roleCategory: wCat,
          sstRoleTitle: wRole,
          assignedResponsibilities: wNotes
            ? [wNotes]
            : [
              `Ejecución y reporte de las actividades asignadas en el Plan Anual de Trabajo vigencia ${currentPeriod}.`,
              'Reporte oportuno de condiciones subestándar, actos inseguros y presuntos incidentes de trabajo.',
              'Participación en capacitaciones, simulacros y comités del SG-SST.'
            ],
          status: 'PENDIENTE',
          dueDate: `${currentPeriod}-11-30`,
          managementDescription: '',
          achievedResults: '',
          unexecutedCauses: '',
          difficultiesFaced: '',
          resourcesRequired: '',
          incidentHighlights: '',
          proposedImprovements: '',
          commitmentsNextPeriod: '',
          registeredInRepository: false,
          historyLog: [
            {
              id: `h-${Date.now()}`,
              timestamp: new Date().toISOString(),
              action: 'Formulario individual de Rendición de Cuentas generado automáticamente',
              author: 'Sistema AGAE'
            }
          ]
        };
        return {
          ...prev,
          reports: [...prev.reports, newReport]
        };
      });
    } else if (updates.hasSstResponsibilities === false) {
      // Si se remueven responsabilidades SST, removerlo del listado de Rendición de Cuentas
      setAccountabilityState(prev => ({
        ...prev,
        reports: prev.reports.filter(r => r.workerId !== id)
      }));
    }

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

  const purgeWorkers = () => {
    if (blockedByDemo()) return;
    setWorkers([]);
    const activeNit = resolveTenantSaveKey(user, organization.nit, characterization.identification?.nit);
    if (activeNit) {
      saveTenantDatabase(activeNit, { workers: [] });
      pushTenantCloudState({ workers: [] }, activeNit, { allowEmptyWorkers: true }).catch(() => { });
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_master_workers_v1', JSON.stringify([]));
      } catch { }
    }
    showNotification('Base de datos de trabajadores restablecida en ceros');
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
    setSstStandards(prev => {
      const next = prev.map(s => {
        if (s.id !== standardId && s.code !== standardId && `std-${s.code}` !== standardId) return s;
        return { ...s, status, notes: notes !== undefined ? notes : s.notes };
      });
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_sst_standards_v1', JSON.stringify(next));
          if (isCleanClientEnvironment) {
            const activeNitKey = normalizeNitKey(organization.nit || characterization.identification?.nit || user?.nit);
            if (activeNitKey) {
              saveTenantDatabase(activeNitKey, { sstStandards: next });
            }
          }
        } catch { }
      }
      return next;
    });
    showNotification(`Estado de Estándar actualizado a: ${status}`);
  };

  const attachEvidenceToStandard = (standardId: string, evidenceId: string) => {
    if (blockedByDemo()) return;
    setSstStandards(prev => {
      const next = prev.map(s => {
        if (s.id !== standardId && s.code !== standardId && `std-${s.code}` !== standardId) return s;
        if (s.evidenceIds.includes(evidenceId)) return s;
        return { ...s, evidenceIds: [...s.evidenceIds, evidenceId] };
      });
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_sst_standards_v1', JSON.stringify(next));
          if (isCleanClientEnvironment) {
            const activeNitKey = normalizeNitKey(organization.nit || characterization.identification?.nit || user?.nit);
            if (activeNitKey) {
              saveTenantDatabase(activeNitKey, { sstStandards: next });
            }
          }
        } catch { }
      }
      return next;
    });
    showNotification('Evidencia vinculada exitosamente al Estándar');
  };

  const updateSstResponsible = (profileUpdate: Partial<SstResponsibleProfile>) => {
    if (blockedByDemo()) return;
    setSstResponsible(prev => {
      const next = { ...prev, ...profileUpdate };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_sst_responsible_v1', JSON.stringify(next));
          if (isCleanClientEnvironment) {
            const activeNitKey = normalizeNitKey(organization.nit || characterization.identification?.nit || user?.nit);
            if (activeNitKey) {
              saveTenantDatabase(activeNitKey, { sstResponsible: next });
            }
          }
        } catch { }
      }

      // Sincronizar automáticamente Estándares 1.1.1 y 1.2.3 con el Dashboard Principal
      setSstStandards(stdsPrev => {
        const hasRealName = Boolean(
          next.fullName &&
          next.fullName.trim() &&
          next.fullName !== 'Pendiente de Designación por Gerencia'
        );
        const hasRealLicense = Boolean(
          next.licenseNumber &&
          next.licenseNumber.trim() &&
          next.licenseNumber !== 'Pendiente de Designación'
        );
        const hasHvDoc = Boolean(next.hvEvidenceId && next.hvEvidenceId !== 'evi-hv-resp-01');
        const hasLicDoc = Boolean(next.licenseEvidenceId && next.licenseEvidenceId !== 'evi-lic-resp-01');
        const hasCourseDoc = Boolean(next.courseEvidenceId && next.courseEvidenceId !== 'evi-curso50-resp-01');
        const isFullySigned = Boolean(next.signedByManager && next.signedByResponsible);

        const std111Status: SstStandardStatus =
          hasRealName && Boolean(next.docNumber?.trim()) && hasRealLicense && hasHvDoc && hasLicDoc && isFullySigned
            ? 'CUMPLE'
            : hasRealName || hasRealLicense || hasHvDoc || hasLicDoc || next.signedByManager || next.signedByResponsible
              ? 'EN_PROCESO'
              : 'NO_EVALUADO';

        const std123Status: SstStandardStatus =
          hasCourseDoc
            ? 'CUMPLE'
            : Boolean(next.course50hDate || next.course20hDate || next.courseEntity)
              ? 'EN_PROCESO'
              : 'NO_EVALUADO';

        const updatedStds = stdsPrev.map(s => {
          if (s.code === '1.1.1' || s.id === 'std-1.1.1') {
            const evIds = [
              ...(hasHvDoc && next.hvEvidenceId ? [next.hvEvidenceId] : []),
              ...(hasLicDoc && next.licenseEvidenceId ? [next.licenseEvidenceId] : []),
              ...(next.assignmentLetterEvidenceId ? [next.assignmentLetterEvidenceId] : [])
            ];
            return {
              ...s,
              status: std111Status,
              evidenceIds: Array.from(new Set([...s.evidenceIds.filter(id => !id.startsWith('evi-hv-resp-') && !id.startsWith('evi-lic-resp-')), ...evIds])),
              notes:
                std111Status === 'CUMPLE'
                  ? `Responsable SG-SST designado (${next.fullName}, Lic. ${next.licenseNumber}) con soportes cargados y carta firmada.`
                  : std111Status === 'EN_PROCESO'
                    ? `Perfil de responsable en proceso de diligenciamiento/cargue documental (${next.fullName || 'Sin nombre'}).`
                    : s.notes
            };
          }
          if (s.code === '1.2.3' || s.id === 'std-1.2.3') {
            const evIds = hasCourseDoc && next.courseEvidenceId ? [next.courseEvidenceId] : [];
            return {
              ...s,
              status: std123Status,
              evidenceIds: Array.from(new Set([...s.evidenceIds.filter(id => !id.startsWith('evi-curso50-resp-')), ...evIds])),
              notes:
                std123Status === 'CUMPLE'
                  ? `Certificado de curso virtual de 50h/20h cargado y verificado (${next.courseEntity || 'Entidad certificadora'}).`
                  : std123Status === 'EN_PROCESO'
                    ? `Datos de curso 50h/20h registrados; pendiente adjuntar soporte PDF.`
                    : s.notes
            };
          }
          return s;
        });

        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('agae_sst_standards_v1', JSON.stringify(updatedStds));
            if (isCleanClientEnvironment) {
              const activeNitKey = normalizeNitKey(organization.nit || characterization.identification?.nit || user?.nit);
              if (activeNitKey) {
                saveTenantDatabase(activeNitKey, { sstStandards: updatedStds });
              }
            }
          } catch { }
        }
        return updatedStds;
      });

      return next;
    });
    showNotification('Perfil del Responsable SG-SST actualizado satisfactoriamente');
  };

  const addSstBudgetItem = (itemData: Omit<SstBudgetItem, 'id'>) => {
    if (blockedByDemo()) return;
    const newItem: SstBudgetItem = {
      ...itemData,
      id: `b-${itemData.system.toLowerCase()}-${Date.now()}`
    };
    setSstBudgetItems(prev => [newItem, ...prev]);
    const std113 = sstStandards.find(s => s.code === '1.1.3');
    if (std113 && std113.status !== 'CUMPLE') {
      updateStandardStatus(std113.id, 'EN_PROCESO', `Rubro presupuestal "${newItem.concept}" registrado en el presupuesto del SG-SST.`);
    }
    showNotification(`Rubro presupuestal "${newItem.concept}" agregado exitosamente`);
  };

  const updateSstBudgetItem = (id: string, itemData: Partial<SstBudgetItem>) => {
    if (blockedByDemo()) return;
    setSstBudgetItems(prev => prev.map(i => i.id === id ? { ...i, ...itemData } : i));
    const std113 = sstStandards.find(s => s.code === '1.1.3');
    if (std113 && std113.status === 'NO_EVALUADO') {
      updateStandardStatus(std113.id, 'EN_PROCESO', 'Ejecución presupuestal del SG-SST en actualización.');
    }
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
    if (newStatus === 'APROBADO_GERENCIA') {
      updateStandardStatus('std-1.1.3', 'CUMPLE', `Presupuesto del SG-SST aprobado formalmente por Gerencia (${userName}) el ${timestamp}.`);
    } else if (newStatus === 'EN_REVISION') {
      updateStandardStatus('std-1.1.3', 'EN_PROCESO', `Presupuesto del SG-SST remitido a revisión gerencial el ${timestamp}.`);
    }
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

      const allSigned = Boolean(
        updatedSignatures.manager &&
        (prev.requiresFinancialReview ? updatedSignatures.financial : true) &&
        updatedSignatures.sstLeader
      );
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

      if (allSigned) {
        updateStandardStatus('std-1.1.3', 'CUMPLE', `Presupuesto del SG-SST firmado digitalmente por todas las partes requeridas.`);
      } else {
        updateStandardStatus('std-1.1.3', 'EN_PROCESO', `Firma digital de ${partyLabel} registrada en el presupuesto del SG-SST.`);
      }

      return {
        ...prev,
        signatures: updatedSignatures,
        status: allSigned ? 'APROBADO_GERENCIA' : prev.status,
        history: [historyEntry, ...prev.history]
      };
    });

    showNotification(`Firma digital de ${signerData.name} estampada con éxito`);
  };

  const reopenBudgetApproval = (
    reason: string,
    role: SimulatedRole = currentSimulatedRole,
    userName = 'Usuario Autorizado'
  ) => {
    if (blockedByDemo()) return;
    if (!reason?.trim()) {
      showNotification('El motivo de reapertura es obligatorio', 'warning');
      return;
    }
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setSstBudgetState(prev => {
      const historyEntry: BudgetApprovalHistory = {
        id: `bh-reopen-${Date.now()}`,
        timestamp,
        role: (role === 'GERENCIA' ? 'GERENCIA' : role === 'DIRECTOR_FINANCIERO' ? 'DIRECTOR_FINANCIERO' : 'LIDER_SST') as any,
        userName,
        action: 'Reapertura de aprobación presupuestal para ajustes (Pre-Cierre)',
        comment: reason.trim()
      };
      return {
        ...prev,
        status: 'BORRADOR',
        reopenReason: reason.trim(),
        reopenedBy: userName,
        reopenedAt: timestamp,
        approvalDate: undefined,
        approvedBy: undefined,
        signatures: {
          ...prev.signatures,
          manager: undefined,
          financial: undefined
        },
        history: [historyEntry, ...prev.history]
      };
    });
    showNotification(`Aprobación reabierta: "${reason.trim()}"`, 'info');
  };

  const createNewBudgetVersion = (
    reason = 'Nueva versión presupuestal para ajustes y recalibración',
    userName = 'Líder SG-SST'
  ) => {
    if (blockedByDemo()) return;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);
    setSstBudgetState(prev => {
      const currentVersion = prev.version || 1;
      const totalPlanned = sstBudgetItems.reduce((acc, curr) => acc + curr.plannedAmount, 0);
      const totalExecuted = sstBudgetItems.reduce((acc, curr) => acc + curr.executedAmount, 0);

      const archivedCopy: ArchivedBudgetVersion = {
        id: `bver-v${currentVersion}-${Date.now()}`,
        version: currentVersion,
        fiscalYear: prev.fiscalYear,
        archivedAt: timestamp,
        archivedBy: userName,
        reason,
        totalPlanned,
        totalExecuted,
        items: JSON.parse(JSON.stringify(sstBudgetItems)),
        signatures: { ...prev.signatures },
        copasstReviews: [...prev.copasstReviews]
      };

      const newVersion = currentVersion + 1;
      const historyEntry: BudgetApprovalHistory = {
        id: `bh-ver-${Date.now()}`,
        timestamp,
        role: 'LIDER_SST',
        userName,
        action: `Creación de Nueva Versión v${newVersion}.0 (Versión v${currentVersion}.0 original archivada legalmente)`,
        comment: reason
      };

      return {
        ...prev,
        version: newVersion,
        status: 'BORRADOR',
        approvalDate: undefined,
        approvedBy: undefined,
        approvalNotes: undefined,
        reopenReason: undefined,
        reopenedBy: undefined,
        reopenedAt: undefined,
        signatures: {
          sstLeader: undefined,
          financial: undefined,
          manager: undefined
        },
        archivedVersions: [archivedCopy, ...(prev.archivedVersions || [])],
        history: [historyEntry, ...prev.history]
      };
    });
    showNotification(`Se generó la Versión v${(sstBudgetState.version || 1) + 1}.0. El original firmado se archivó en el historial.`);
  };

  const toggleRequiresFinancialReview = (requires: boolean) => {
    if (blockedByDemo()) return;
    setSstBudgetState(prev => ({
      ...prev,
      requiresFinancialReview: requires
    }));
    showNotification(
      requires
        ? 'Revisión por Contabilidad / Área Financiera ACTIVADA para esta empresa'
        : 'Revisión por Contabilidad DESACTIVADA (Flujo simplificado: Líder SST -> Gerencia)'
    );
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
    updateStandardStatus('std-1.1.6', 'CUMPLE', 'Vigía de Seguridad y Salud en el Trabajo designado y formalizado.');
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
    updateStandardStatus('std-1.1.6', 'CUMPLE', `Actuación mensual del Vigía SST registrada (${actuationData.type}).`);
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

    // 3. Registrar el voto: secreto garantizado (el voto se suma al candidato o voto en blanco, la cédula se anota en el padrón de participación)
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setCopasstState(prev => {
      const isBlank = candidateId === 'VOTO_EN_BLANCO' || candidateId === 'BLANCO';
      const updatedCandidates = prev.election.candidates.map(c =>
        c.id === candidateId ? { ...c, votesCount: c.votesCount + 1 } : c
      );
      const nextBlank = isBlank ? (prev.election.blankVotes || 0) + 1 : (prev.election.blankVotes || 0);
      const totalCast =
        updatedCandidates.reduce((sum, c) => sum + (c.votesCount || 0), 0) +
        nextBlank +
        (prev.election.nullVotes || 0);
      return {
        ...prev,
        election: {
          ...prev.election,
          blankVotes: nextBlank,
          votesSubmitted: totalCast,
          voterAuditLog: [
            ...prev.election.voterAuditLog,
            { voterDocNumber, votedAt: now, ipAddress: '127.0.0.1' }
          ],
          candidates: updatedCandidates
        }
      };
    });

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

  const reopenCopasstNominations = () => {
    if (blockedByDemo()) return;
    const validWorkerIds = new Set(workers.map(w => w.id));
    setCopasstState(prev => ({
      ...prev,
      election: {
        ...prev.election,
        isVotingOpen: false,
        isClosed: false,
        nominationsClosed: false,
        resultsPublished: false,
        closedAt: undefined,
        closedBy: undefined,
        totalEligibleVoters: workers.filter(w => w.status === 'ACTIVO').length,
        candidates: prev.election.candidates.filter(c => validWorkerIds.has(c.workerId))
      }
    }));
  };

  const syncCopasstVotesFromServer = (payload: {
    voteCounts?: Record<string, number>;
    voteCountsByWorkerId?: Record<string, number>;
    blankVotes?: number;
    voterAuditLog?: Array<{ voterDocNumber: string; votedAt: string; receiptCode?: string }>;
  }) => {
    const counts = payload.voteCounts || {};
    const byWorker = payload.voteCountsByWorkerId || {};
    const serverBlank = Number(payload.blankVotes || 0);
    const serverLog = Array.isArray(payload.voterAuditLog) ? payload.voterAuditLog : [];
    setCopasstState(prev => {
      const existingDocs = new Set(
        (prev.election.voterAuditLog || []).map(l => (l.voterDocNumber || '').replace(/\D/g, ''))
      );
      const mergedLog = [...(prev.election.voterAuditLog || [])];
      serverLog.forEach(entry => {
        const cleanDoc = (entry.voterDocNumber || '').replace(/\D/g, '');
        if (cleanDoc && !existingDocs.has(cleanDoc)) {
          mergedLog.push({
            voterDocNumber: entry.voterDocNumber,
            votedAt: entry.votedAt,
            ipAddress: 'Enlace Público'
          });
          existingDocs.add(cleanDoc);
        }
      });
      const updatedCandidates = (prev.election.candidates || []).map(c => {
        const vById = Number(counts[c.id] || 0);
        const vByWorker = Number(byWorker[c.workerId] || 0);
        const serverVotes = Math.max(vById, vByWorker);
        return serverVotes > (c.votesCount || 0) ? { ...c, votesCount: serverVotes } : c;
      });
      const nextBlank = Math.max(prev.election.blankVotes || 0, serverBlank);
      const totalCast =
        updatedCandidates.reduce((sum, c) => sum + (c.votesCount || 0), 0) +
        nextBlank +
        (prev.election.nullVotes || 0);
      return {
        ...prev,
        election: {
          ...prev.election,
          blankVotes: nextBlank,
          votesSubmitted: totalCast,
          voterAuditLog: mergedLog,
          candidates: updatedCandidates
        }
      };
    });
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

    updateStandardStatus('std-1.1.6', 'CUMPLE', `Reunión ordinaria del COPASST (${actaCode}) registrada con compromisos.`);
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

  const signMeetingMember = (meetingId: string, workerId: string, signatureDataUrl?: string) => {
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
              signatureToken: token,
              ...(signatureDataUrl ? { signatureDataUrl, signatureMethod: 'TABLERO_TACTIL' as const } : { signatureMethod: 'MANUAL_FISICA' as const }),
              ...(signatureDataUrl ? { signatureDataUrl, signatureMethod: 'TABLERO_TACTIL' as const } : { signatureMethod: 'MANUAL_FISICA' as const })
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

  const updateCopasstDocumentContent = (docKey: string, docContent: CopasstDocumentCustomContent) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setCopasstState(prev => ({
      ...prev,
      documentCustomContent: {
        ...(prev.documentCustomContent || {}),
        [docKey]: {
          ...(prev.documentCustomContent?.[docKey] || {}),
          ...docContent,
          updatedAt: now
        }
      }
    }));
    showNotification('Contenido ampliado del acta guardado en el sistema', 'success');
  };

  const saveCopasstDocumentSignature = (
    docKey: string,
    signature: Omit<CopasstDocumentSignature, 'id' | 'signedAt' | 'signatureToken'>
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const token = `SIG-DOC-${signature.workerId.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;
    const newEntry: CopasstDocumentSignature = {
      ...signature,
      id: `doc-sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      signedAt: now,
      signatureToken: token
    };
    setCopasstState(prev => {
      const existing = prev.documentSignatures?.[docKey] || [];
      const filtered = existing.filter(s => s.workerId !== signature.workerId);
      return {
        ...prev,
        documentSignatures: {
          ...(prev.documentSignatures || {}),
          [docKey]: [...filtered, newEntry]
        }
      };
    });
    showNotification(`Firma de ${signature.workerName} registrada en el acta`, 'success');
  };

  const removeCopasstDocumentSignature = (docKey: string, workerId: string) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => {
      const existing = prev.documentSignatures?.[docKey] || [];
      return {
        ...prev,
        documentSignatures: {
          ...(prev.documentSignatures || {}),
          [docKey]: existing.filter(s => s.workerId !== workerId)
        }
      };
    });
    showNotification('Firma retirada del acta', 'info');
  };

  const updateCopasstProcessConfig = (updates: {
    periodStart?: string;
    periodEnd?: string;
    periodYears?: number;
    convocationDate?: string;
    nominationStartDate?: string;
    nominationEndDate?: string;
    candidatesPublicationDate?: string;
    votingStartDate?: string;
    votingEndDate?: string;
    scrutinyDate?: string;
    nominationsClosed?: boolean;
    isVotingOpen?: boolean;
  }) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      periodStart: updates.periodStart ?? prev.periodStart,
      periodEnd: updates.periodEnd ?? prev.periodEnd,
      periodYears: updates.periodYears ?? prev.periodYears,
      election: {
        ...prev.election,
        periodStart: updates.periodStart ?? prev.election.periodStart,
        periodEnd: updates.periodEnd ?? prev.election.periodEnd,
        convocationDate: updates.convocationDate ?? prev.election.convocationDate,
        nominationStartDate: updates.nominationStartDate ?? prev.election.nominationStartDate,
        nominationEndDate: updates.nominationEndDate ?? prev.election.nominationEndDate,
        candidatesPublicationDate: updates.candidatesPublicationDate ?? prev.election.candidatesPublicationDate,
        votingStartDate: updates.votingStartDate ?? prev.election.votingStartDate,
        votingEndDate: updates.votingEndDate ?? prev.election.votingEndDate,
        scrutinyDate: updates.scrutinyDate ?? prev.election.scrutinyDate,
        nominationsClosed: updates.nominationsClosed ?? prev.election.nominationsClosed,
        isVotingOpen: updates.isVotingOpen ?? prev.election.isVotingOpen
      }
    }));
    showNotification('Configuración del proceso y fechas guardada.', 'success');
  };

  const registerCopasstCandidateFromServer = (pub: any) => {
    if (!pub || !pub.workerId) return;
    setCopasstState(prev => {
      const existing = prev.election.candidates || [];
      const alreadyExists = existing.some(c => c.workerId === pub.workerId || (pub.id && c.id === pub.id));
      if (alreadyExists) return prev;
      const newCandidate: CopasstCandidate = {
        id: pub.id || `cand-pub-${Date.now()}`,
        workerId: pub.workerId,
        workerName: pub.workerName,
        area: pub.area,
        registrationDate: pub.registrationDate || new Date().toISOString().substring(0, 10),
        proposalBrief: pub.proposalBrief || 'Postulación voluntaria mediante enlace público',
        status: 'ACEPTADO',
        workflowStatus: pub.workflowStatus || 'CANDIDATO_HABILITADO',
        nominationModality: pub.nominationModality || 'AUTOPOSTULACION',
        votesCount: Number(pub.votesCount || 0),
        isElected: Boolean(pub.isElected)
      };
      return {
        ...prev,
        election: {
          ...prev.election,
          candidates: [...existing, newCandidate]
        }
      };
    });
  };

  const saveCopasstHybridDocument = (doc: CopasstHybridDocument) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => {
      const list = prev.hybridDocuments || [];
      const exists = list.some(d => d.id === doc.id);
      return {
        ...prev,
        hybridDocuments: exists ? list.map(d => (d.id === doc.id ? doc : d)) : [doc, ...list]
      };
    });
    showNotification(`Documento "${doc.title}" (${doc.version}) guardado en el expediente.`, 'success');
  };

  const deleteCopasstHybridDocument = (docId: string) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      hybridDocuments: (prev.hybridDocuments || []).filter(d => d.id !== docId)
    }));
    showNotification('Borrador eliminado del expediente.', 'info');
  };

  const addCopasstUploadedDocument = (doc: CopasstUploadedProcessDoc) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      uploadedDocuments: [doc, ...(prev.uploadedDocuments || [])]
    }));
    showNotification(`Documento "${doc.name}" guardado en el proceso.`, 'success');
  };

  const removeCopasstUploadedDocument = (docId: string) => {
    if (blockedByDemo()) return;
    setCopasstState(prev => ({
      ...prev,
      uploadedDocuments: (prev.uploadedDocuments || []).filter(d => d.id !== docId)
    }));
    showNotification('Documento retirado del expediente.', 'info');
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
      const isBlank = candidateId === 'BLANCO' || candidateId === 'VOTO_EN_BLANCO';
      const updatedCandidates = prev.election.candidates.map(cand => {
        if (cand.id === candidateId) {
          return { ...cand, votesCount: cand.votesCount + 1 };
        }
        return cand;
      });
      const nextBlank = isBlank ? (prev.election.blankVotes || 0) + 1 : (prev.election.blankVotes || 0);
      const totalCast =
        updatedCandidates.reduce((sum, c) => sum + (c.votesCount || 0), 0) +
        nextBlank +
        (prev.election.nullVotes || 0);

      return {
        ...prev,
        election: {
          ...prev.election,
          votesSubmitted: totalCast,
          blankVotes: nextBlank,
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
    const todayDate = new Date().toISOString().split('T')[0];
    const termEnd = `${new Date().getFullYear() + 2}-${todayDate.slice(5)}`;
    if (updatedCandidates[0]) {
      const idx = newMembers.findIndex(m => m.party === 'TRABAJADORES' && m.isPrincipal);
      if (idx !== -1) {
        newMembers[idx] = { ...newMembers[idx], workerId: updatedCandidates[0].workerId };
      } else {
        newMembers.push({
          id: `mem-ccl-trk-prin-${Date.now()}`,
          workerId: updatedCandidates[0].workerId,
          party: 'TRABAJADORES',
          role: 'SECRETARIO',
          isPrincipal: true,
          appointmentDate: todayDate,
          termEndDate: termEnd,
          status: 'ACTIVO',
          signedConfidentialityAgreement: false
        });
      }
    }
    if (updatedCandidates[1]) {
      const idx = newMembers.findIndex(m => m.party === 'TRABAJADORES' && !m.isPrincipal);
      if (idx !== -1) {
        newMembers[idx] = { ...newMembers[idx], workerId: updatedCandidates[1].workerId };
      } else {
        newMembers.push({
          id: `mem-ccl-trk-supl-${Date.now()}`,
          workerId: updatedCandidates[1].workerId,
          party: 'TRABAJADORES',
          role: 'VOCAL_SUPLENTE',
          isPrincipal: false,
          appointmentDate: todayDate,
          termEndDate: termEnd,
          status: 'ACTIVO',
          signedConfidentialityAgreement: false
        });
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

    updateStandardStatus('std-1.1.8', 'CUMPLE', `Comité de Convivencia Laboral conformado mediante escrutinio electoral el ${now}.`);
    showNotification('Jornada electoral del CCL cerrada. Escrutinio oficial generado e inmutable.', 'success');
  };

  const reopenCclNominations = () => {
    if (blockedByDemo()) return;
    const validWorkerIds = new Set(workers.map(w => w.id));
    setCclState(prev => ({
      ...prev,
      election: {
        ...prev.election,
        isVotingOpen: false,
        isClosed: false,
        nominationsClosed: false,
        resultsPublished: false,
        closedAt: undefined,
        closedBy: undefined,
        totalEligibleVoters: workers.filter(w => w.status === 'ACTIVO').length,
        candidates: prev.election.candidates.filter(c => validWorkerIds.has(c.workerId))
      }
    }));
  };

  const openCclVoting = () => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      election: {
        ...prev.election,
        nominationsClosed: true,
        isVotingOpen: true,
        isClosed: false,
        resultsPublished: false,
        totalEligibleVoters: workers.filter(w => w.status === 'ACTIVO').length
      }
    }));
    showNotification('Urna electoral del CCL abierta para votación secreta', 'success');
  };

  const syncCclVotesFromServer = (payload: {
    voteCounts?: Record<string, number>;
    voteCountsByWorkerId?: Record<string, number>;
    blankVotes?: number;
    voterAuditLog?: Array<{ voterDocNumber: string; votedAt: string; receiptCode?: string }>;
  }) => {
    const counts = payload.voteCounts || {};
    const byWorker = payload.voteCountsByWorkerId || {};
    const serverBlank = Number(payload.blankVotes || 0);
    const serverLog = Array.isArray(payload.voterAuditLog) ? payload.voterAuditLog : [];
    setCclState(prev => {
      const existingDocs = new Set(
        (prev.election.voterAuditLog || []).map(l => (l.voterDocNumber || '').replace(/\D/g, ''))
      );
      const mergedLog = [...(prev.election.voterAuditLog || [])];
      serverLog.forEach(entry => {
        const cleanDoc = (entry.voterDocNumber || '').replace(/\D/g, '');
        if (cleanDoc && !existingDocs.has(cleanDoc)) {
          mergedLog.push({
            voterDocNumber: entry.voterDocNumber,
            votedAt: entry.votedAt,
            ipAddress: 'Enlace Público'
          });
          existingDocs.add(cleanDoc);
        }
      });
      const updatedCandidates = (prev.election.candidates || []).map(c => {
        const vById = Number(counts[c.id] || 0);
        const vByWorker = Number(byWorker[c.workerId] || 0);
        const serverVotes = Math.max(vById, vByWorker);
        return serverVotes > (c.votesCount || 0) ? { ...c, votesCount: serverVotes } : c;
      });
      const nextBlank = Math.max(prev.election.blankVotes || 0, serverBlank);
      const totalCast =
        updatedCandidates.reduce((sum, c) => sum + (c.votesCount || 0), 0) +
        nextBlank +
        (prev.election.nullVotes || 0);
      return {
        ...prev,
        election: {
          ...prev.election,
          blankVotes: nextBlank,
          votesSubmitted: totalCast,
          voterAuditLog: mergedLog,
          candidates: updatedCandidates
        }
      };
    });
  };

  const setEmployerCclRepresentatives = (principalWorkerId: string, alternateWorkerId: string) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().split('T')[0];

    setCclState(prev => {
      const termEnd = prev.periodEnd || new Date(Date.now() + 2 * 365 * 86400000).toISOString().split('T')[0];
      let hasPrincipal = false;
      let hasAlternate = false;
      const updatedMembers = prev.members.map(m => {
        if (m.party === 'EMPLEADOR' && m.isPrincipal) {
          hasPrincipal = true;
          return { ...m, workerId: principalWorkerId, appointmentDate: today, termEndDate: termEnd };
        }
        if (m.party === 'EMPLEADOR' && !m.isPrincipal) {
          hasAlternate = true;
          return { ...m, workerId: alternateWorkerId, appointmentDate: today, termEndDate: termEnd };
        }
        return m;
      });

      if (!hasPrincipal && principalWorkerId) {
        updatedMembers.push({
          id: `ccl-emp-prin-${Date.now()}`,
          workerId: principalWorkerId,
          party: 'EMPLEADOR',
          role: 'PRESIDENTE',
          isPrincipal: true,
          appointmentDate: today,
          termEndDate: termEnd,
          signedConfidentialityAgreement: false,
          status: 'ACTIVO'
        });
      }
      if (!hasAlternate && alternateWorkerId) {
        updatedMembers.push({
          id: `ccl-emp-alt-${Date.now()}`,
          workerId: alternateWorkerId,
          party: 'EMPLEADOR',
          role: 'VOCAL_SUPLENTE',
          isPrincipal: false,
          appointmentDate: today,
          termEndDate: termEnd,
          signedConfidentialityAgreement: false,
          status: 'ACTIVO'
        });
      }

      return {
        ...prev,
        presidentWorkerId: principalWorkerId || prev.presidentWorkerId,
        members: updatedMembers
      };
    });

    showNotification('Representantes del empleador ante el CCL designados mediante carta oficial');
  };

  const updateCclProcessConfig = (config: {
    periodStart?: string;
    periodEnd?: string;
    convocationDate?: string;
    nominationStartDate?: string;
    nominationEndDate?: string;
    votingStartDate?: string;
    votingEndDate?: string;
    scrutinyDate?: string;
  }) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      periodStart: config.periodStart ?? prev.periodStart,
      periodEnd: config.periodEnd ?? prev.periodEnd,
      lastUpdatedAt: new Date().toISOString(),
      election: {
        ...prev.election,
        convocationDate: config.convocationDate ?? prev.election.convocationDate,
        nominationStartDate: config.nominationStartDate ?? prev.election.nominationStartDate,
        nominationEndDate: config.nominationEndDate ?? prev.election.nominationEndDate,
        votingStartDate: config.votingStartDate ?? prev.election.votingStartDate,
        votingEndDate: config.votingEndDate ?? prev.election.votingEndDate,
        scrutinyDate: config.scrutinyDate ?? prev.election.scrutinyDate
      }
    }));
    showNotification('Configuración de fechas y período del CCL guardada.', 'success');
  };

  const saveCclHybridDocument = (doc: CopasstHybridDocument) => {
    if (blockedByDemo()) return;
    setCclState(prev => {
      const list = prev.hybridDocuments || [];
      const exists = list.some(d => d.id === doc.id);
      return {
        ...prev,
        lastUpdatedAt: new Date().toISOString(),
        hybridDocuments: exists ? list.map(d => (d.id === doc.id ? doc : d)) : [doc, ...list]
      };
    });
  };

  const deleteCclHybridDocument = (docId: string) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      hybridDocuments: (prev.hybridDocuments || []).filter(d => d.id !== docId)
    }));
  };

  const addCclUploadedDocument = (doc: CopasstUploadedProcessDoc) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      uploadedDocuments: [doc, ...(prev.uploadedDocuments || [])]
    }));
  };

  const removeCclUploadedDocument = (docId: string) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      uploadedDocuments: (prev.uploadedDocuments || []).filter(d => d.id !== docId)
    }));
  };

  const createCclFinding = (finding: {
    date: string;
    area: string;
    description: string;
    riskLevel: 'BAJO' | 'MEDIO' | 'ALTO';
    correctiveAction: string;
    responsibleName: string;
    dueDate: string;
  }) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      findings: [
        { ...finding, id: `ccl-find-${Date.now()}`, status: 'ABIERTO' },
        ...(prev.findings || [])
      ]
    }));
    showNotification('Hallazgo / medida preventiva del CCL registrada.', 'success');
  };

  const addCclTraining = (training: {
    date: string;
    topic: string;
    hours: number;
    attendeesCount: number;
    instructor: string;
    evidenceFileName?: string;
  }) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      trainings: [
        { ...training, id: `ccl-trn-${Date.now()}` },
        ...(prev.trainings || [])
      ]
    }));
    showNotification('Capacitación de convivencia laboral registrada.', 'success');
  };

  const addCclActuation = (actuation: {
    date: string;
    description: string;
    responsibleName: string;
    evidenceNotes?: string;
  }) => {
    if (blockedByDemo()) return;
    setCclState(prev => ({
      ...prev,
      lastUpdatedAt: new Date().toISOString(),
      actuations: [
        { ...actuation, id: `ccl-act-${Date.now()}` },
        ...(prev.actuations || [])
      ]
    }));
    showNotification('Actuación preventiva del CCL registrada.', 'success');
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

    updateStandardStatus('std-1.1.8', 'CUMPLE', `Reunión del Comité de Convivencia Laboral (${actaCode}) registrada.`);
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

  const signCclMeetingMember = (meetingId: string, workerId: string, signatureDataUrl?: string) => {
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
              signatureToken: token,
              ...(signatureDataUrl ? { signatureDataUrl, signatureMethod: 'TABLERO_TACTIL' as const } : { signatureMethod: 'MANUAL_FISICA' as const })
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

    const std121 = sstStandards.find(s => s.code === '1.2.1');
    if (std121 && std121.status !== 'CUMPLE') {
      updateStandardStatus(std121.id, 'EN_PROCESO', `Actividad de capacitación "${newActivity.topic}" programada en el Plan Anual.`);
    }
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

    const targetRescheduledTraining = trainingState.planActivities.find(a => a.id === activityId);
    syncModuleRescheduleToAnnualPlan({
      originId: activityId,
      originCode: targetRescheduledTraining?.code,
      newDate,
      reason,
      userName
    });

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
      evidenceFileUrls?: string[];
      evidenceFileType?: 'LISTA_FISICA_FIRMADA' | 'CAPTURA_REUNION_VIRTUAL' | 'REPORTE_ASISTENCIA_DIGITAL' | 'OTRO';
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
          evidenceFileUrls: [...(a.evidenceFileUrls || []), ...(actualData.evidenceFileUrls || [])],
          evidenceFileType: actualData.evidenceFileType || a.evidenceFileType,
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
      syncModuleExecutionToAnnualPlan({
        originId: targetActivity.id,
        originCode: targetActivity.code,
        category: 'CAPACITACION_ENTRENAMIENTO',
        moduleCode: 'TRAINING',
        executionDate: actualData.actualDate,
        responsibleName: targetActivity.facilitator || sstResponsible.fullName,
        evidenceFileName: actualData.evidenceFileNames?.[0] || `Asistencia-${targetActivity.code}.pdf`,
        evidenceUrl: actualData.evidenceFileUrls?.[0],
        description: `Capacitación ejecutada (${targetActivity.code} - ${targetActivity.topic}) con ${actualData.attendees.filter(a => a.attended).length} asistentes registrados.`
      });
    }

    updateStandardStatus('std-1.2.1', 'CUMPLE', `Capacitación ejecutada el ${actualData.actualDate} con registro de asistencia verificado.`);
    showNotification('Ejecución registrada, asistencias contabilizadas y perfiles de trabajadores actualizados automáticamente', 'success');
  };

  const completeVirtualCourseForWorker = (data: {
    courseId: string;
    workerDocNumber: string;
    workerName: string;
    scorePercentage: number;
    answers: Record<string, number>;
    certificateCode?: string;
    issueDate?: string;
    silent?: boolean;
  }): { success: boolean; certificate?: VirtualCertificate; message: string } => {
    const course = trainingState.virtualCourses.find(c => c.id === data.courseId) || adminVirtualCourses.find(c => c.id === data.courseId);
    if (!course) {
      return { success: false, message: 'Curso no encontrado en el catálogo del Aula Virtual.' };
    }
    // Un resultado del servidor que ya se había incorporado (p. ej. la confirmación no alcanzó a salir)
    if (data.certificateCode && trainingState.certificates.some(c => c.code === data.certificateCode)) {
      return { success: true, message: `Certificado ${data.certificateCode} ya registrado.` };
    }

    const passed = data.scorePercentage >= course.minPassingPercentage;
    const today = data.issueDate || new Date().toISOString().split('T')[0];
    const matchedWorker = workers.find(w => w.docNumber.trim() === data.workerDocNumber.trim());
    const isInductionCourse = course.category === 'INDUCCION_GENERAL' || course.id === 'CUR-IND-001' || course.title.toLowerCase().includes('inducci');

    if (!passed) {
      // Actualizar registro de inducción si reprobó para trazabilidad legal (ej. 70/100)
      setTrainingState(prev => {
        const updatedInductions = (prev.inductions || []).map(ind => {
          const matchesDoc = ind.workerDocNumber.trim() === data.workerDocNumber.trim();
          const matchesId = matchedWorker && ind.workerId === matchedWorker.id;
          const matchesCourse = !ind.linkedVirtualCourseId || ind.linkedVirtualCourseId === course.id || isInductionCourse;

          if ((matchesDoc || matchesId) && matchesCourse) {
            return {
              ...ind,
              status: 'REPROBADO' as const,
              evaluationScore: data.scorePercentage,
              completedDate: today,
              evaluatorName: 'Aula Virtual AGAE (Automatizada)',
              attemptsCount: (ind.attemptsCount || 0) + 1
            };
          }
          return ind;
        });

        return {
          ...prev,
          inductions: updatedInductions
        };
      });

      if (!data.silent) showNotification(`Evaluación completada con ${data.scorePercentage}%. No alcanzó el puntaje mínimo de ${course.minPassingPercentage}%. Registro guardado en estado REPROBADO. Puede reintentar el examen.`, 'warning');
      return {
        success: false,
        message: `No aprobado (${data.scorePercentage}%). Se requiere mínimo ${course.minPassingPercentage}%. Puede reintentar la evaluación en el Aula Virtual.`
      };
    }

    const certIndex = (trainingState.certificates.length + 1).toString().padStart(6, '0');
    const certCode = data.certificateCode || `AGA-CAP-${new Date().getFullYear()}-${certIndex}`;
    const certUrl = `https://agae-solutions.com/certificados/verificar/${certCode}`;

    const newCertificate: VirtualCertificate = {
      id: data.certificateCode ? `cert-${data.certificateCode}` : `cert-${Date.now()}`,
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

      // Si el curso es de inducción o el colaborador tiene inducción asociada, sincronizar con su expediente
      if (isInductionCourse) {
        setWorkers(prevWorkers =>
          prevWorkers.map(w => {
            if (w.id !== matchedWorker.id) return w;
            const newIndEntry = {
              id: `ind-wrk-${Date.now()}`,
              type: 'INDUCCION' as const,
              date: today,
              evaluationScore: data.scorePercentage,
              approved: true,
              trainerName: 'Aula Virtual AGAE',
              evidenceFileName: `${certCode}.pdf`,
              notes: `Inducción en SG-SST evaluada y aprobada con ${data.scorePercentage}/100 en Aula Virtual AGAE (Decreto 1072 de 2015 Art. 2.2.4.6.11).`
            };
            return {
              ...w,
              inductions: [newIndEntry, ...(w.inductions || [])]
            };
          })
        );
        updateStandardStatus('std-1.2.2', 'CUMPLE', `Inducción en SG-SST aprobada con ${data.scorePercentage}/100 por ${matchedWorker.firstName} ${matchedWorker.lastName} el ${today} en Aula Virtual AGAE.`);
      }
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

      // Actualizar automáticamente registro de inducción del trabajador
      let foundMatchingInduction = false;
      const updatedInductions = (prev.inductions || []).map(ind => {
        const matchesDoc = ind.workerDocNumber.trim() === data.workerDocNumber.trim();
        const matchesId = matchedWorker && ind.workerId === matchedWorker.id;
        const matchesCourse = !ind.linkedVirtualCourseId || ind.linkedVirtualCourseId === course.id || isInductionCourse;

        if ((matchesDoc || matchesId) && matchesCourse) {
          foundMatchingInduction = true;
          return {
            ...ind,
            status: 'EVALUADO_APROBADO' as const,
            evaluationScore: data.scorePercentage,
            completedDate: today,
            certificateCode: certCode,
            evaluatorName: 'Aula Virtual AGAE (Automatizada)',
            isRegisteredInProfile: true,
            attemptsCount: (ind.attemptsCount || 0) + 1
          };
        }
        return ind;
      });

      const finalInductions = (!foundMatchingInduction && isInductionCourse && matchedWorker)
        ? [
          {
            id: `ind-${Date.now()}`,
            workerId: matchedWorker.id,
            workerName: `${matchedWorker.firstName} ${matchedWorker.lastName}`,
            workerDocNumber: matchedWorker.docNumber,
            workerPosition: matchedWorker.position,
            workerArea: matchedWorker.area,
            hireDate: matchedWorker.hireDate || today,
            type: 'INDUCCION' as const,
            modality: 'AULA_VIRTUAL' as const,
            linkedVirtualCourseId: course.id,
            status: 'EVALUADO_APROBADO' as const,
            assignedDate: today,
            dueDate: today,
            completedDate: today,
            generalTopicsCovered: ['Política SG-SST', 'Peligros y Riesgos', 'Emergencias', 'COPASST', 'EPP'],
            jobSpecificTopicsCovered: [`Procedimientos específicos: ${matchedWorker.position}`],
            evaluationScore: data.scorePercentage,
            evaluatorName: 'Aula Virtual AGAE (Automatizada)',
            certificateCode: certCode,
            isRegisteredInProfile: true,
            attemptsCount: 1
          },
          ...updatedInductions
        ]
        : updatedInductions;

      return {
        ...prev,
        certificates: [newCertificate, ...prev.certificates],
        planActivities: updatedActivities,
        inductions: finalInductions
      };
    });

    const linkedPlanAct = trainingState.planActivities.find(a => a.linkedVirtualCourseId === course.id);
    if (linkedPlanAct) {
      const attendedNow = linkedPlanAct.attendees.filter(a => a.attended).length + 1;
      if (attendedNow >= Math.max(1, linkedPlanAct.scheduledWorkerCount)) {
        syncModuleExecutionToAnnualPlan({
          originId: linkedPlanAct.id,
          originCode: linkedPlanAct.code,
          category: 'CAPACITACION_ENTRENAMIENTO',
          moduleCode: 'TRAINING',
          executionDate: today,
          responsibleName: course.facilitatorName,
          evidenceFileName: `${certCode}.pdf`,
          evidenceUrl: certUrl,
          description: `Capacitación virtual "${course.title}" (${linkedPlanAct.code}) finalizada y asistencia certificada.`
        });
      }
    }

    if (!data.silent) showNotification(`¡Aprobado con ${data.scorePercentage}%! Certificado digital ${certCode} emitido e incorporado a la inducción y expediente laboral`, 'success');
    return {
      success: true,
      certificate: newCertificate,
      message: `¡Felicitaciones! Ha aprobado satisfactoriamente con ${data.scorePercentage}%. Su certificado ha sido emitido.`
    };
  };

  // Incorporar los resultados del Aula Virtual pública (presentados en dispositivos sin sesión) con la
  // misma lógica que un resultado local: certificado, inducción, asistencia, expediente y estándar 1.2.2.
  useEffect(() => {
    if (!pendingAulaResults || pendingAulaResults.items.length === 0) return;
    if (processedAulaBatch.current === pendingAulaResults) return; // cada lote se aplica una sola vez
    processedAulaBatch.current = pendingAulaResults;
    const { tenantKey: pendingTenantKey, items } = pendingAulaResults;
    let applied = 0;
    let approved = 0;
    items.forEach(r => {
      if (!r || !r.courseId || !r.docNumber) return;
      const res = completeVirtualCourseForWorker({
        courseId: String(r.courseId),
        workerDocNumber: String(r.docNumber),
        workerName: String(r.workerName || 'Participante Aula Virtual'),
        scorePercentage: Number(r.scorePercentage) || 0,
        answers: r.answers || {},
        certificateCode: r.passed && r.certificateCode ? String(r.certificateCode) : undefined,
        issueDate: r.issueDate || undefined,
        silent: true
      });
      applied++;
      if (res.success) approved++;
    });
    if (applied > 0) {
      showNotification(`Aula Virtual: se incorporaron ${applied} evaluación(es) presentada(s) en línea (${approved} aprobada(s)).`, 'success');
    }
    // Confirmar después de que el autoguardado haya enviado los cambios al servidor
    const ids = items.map(r => r.id).filter(Boolean);
    setTimeout(() => { confirmAulaPendingResults(pendingTenantKey, ids).catch(() => { }); }, 4000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAulaResults]);

  const assignWorkerInduction = (
    workerId: string,
    type: 'INDUCCION' | 'REINDUCCION',
    dueDate: string,
    modality: 'AULA_VIRTUAL' | 'PRESENCIAL' = 'AULA_VIRTUAL',
    linkedVirtualCourseId?: string
  ): InductionPackage | null => {
    if (blockedByDemo()) return null;
    const wrk = workers.find(w => w.id === workerId);
    if (!wrk) return null;

    const today = new Date().toISOString().split('T')[0];
    const newId = `ind-${Date.now()}`;
    const courseId = linkedVirtualCourseId || 'CUR-IND-001';
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agaesolutions.com';
    const publicUrl = `${origin}/?aula=${encodeURIComponent(courseId)}&doc=${encodeURIComponent(wrk.docNumber)}&ind=${newId}`;

    const newInduction: InductionPackage = {
      id: newId,
      workerId: wrk.id,
      workerName: `${wrk.firstName} ${wrk.lastName}`,
      workerDocNumber: wrk.docNumber,
      workerPosition: wrk.position,
      workerArea: wrk.area,
      hireDate: wrk.hireDate,
      type,
      modality,
      linkedVirtualCourseId: modality === 'AULA_VIRTUAL' ? courseId : undefined,
      publicEnrollmentUrl: modality === 'AULA_VIRTUAL' ? publicUrl : undefined,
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
      evaluatorName: modality === 'AULA_VIRTUAL' ? 'Aula Virtual AGAE (Automatizada)' : 'Líder SG-SST',
      isRegisteredInProfile: false,
      attemptsCount: 0
    };

    setTrainingState(prev => ({
      ...prev,
      inductions: [newInduction, ...prev.inductions]
    }));

    setTasks(prev => [
      {
        id: `tsk-ind-${Date.now()}`,
        title: `${type === 'INDUCCION' ? 'Inducción' : 'Reinducción'} SST (${modality === 'AULA_VIRTUAL' ? 'Aula Virtual' : 'Presencial'}): ${wrk.firstName} ${wrk.lastName}`,
        module: 'SST',
        type: 'CAPACITACION',
        dueDate,
        priority: 'ALTA',
        status: 'PENDIENTE',
        responsible: modality === 'AULA_VIRTUAL' ? 'Aula Virtual AGAE' : 'Líder SST',
        siteName: wrk.siteName,
        linkedId: wrk.docNumber
      },
      ...prev
    ]);

    showNotification(
      `${type === 'INDUCCION' ? 'Inducción' : 'Reinducción'} asignada a ${wrk.firstName} ${wrk.lastName} (${modality === 'AULA_VIRTUAL' ? 'Vía Aula Virtual' : 'Presencial'}).`,
      'success'
    );

    return newInduction;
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

    updateStandardStatus('std-1.2.2', 'CUMPLE', `Inducción/reinducción completada y evaluada con puntaje ${score}/100 el ${today}.`);
    showNotification('Inducción calificada, certificada y archivada en el perfil del trabajador', 'success');
  };

  const deleteWorkerInduction = (inductionId: string) => {
    if (blockedByDemo()) return;
    setTrainingState(prev => ({
      ...prev,
      inductions: prev.inductions.filter(i => i.id !== inductionId)
    }));
    showNotification('Inducción eliminada de la nómina', 'info');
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

  const deleteVirtualCourse = (courseId: string) => {
    if (blockedByDemo()) return;
    setTrainingState(prev => ({
      ...prev,
      virtualCourses: prev.virtualCourses.filter(c => c.id !== courseId)
    }));
    showNotification('Curso virtual eliminado del catálogo.', 'info');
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
        additionalPolicies: (prev.policy.additionalPolicies || []).map(ap =>
          ap.isActive && !ap.signedByLegalRep
            ? { ...ap, signedByLegalRep: true, signedAt: now }
            : ap
        ),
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
    syncModuleExecutionToAnnualPlan({
      category: 'ORGANIZACION_ADMINISTRACION',
      titleMatch: 'Política',
      executionDate: today,
      responsibleName: policyObjectivesState.policy.legalRepName || sstResponsible.fullName,
      evidenceFileName: `Politica-SST-v${policyObjectivesState.policy.version}-${today}.pdf`,
      description: `Política y Objetivos del SG-SST aprobada, firmada y publicada formalmente (${today}).`
    });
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

  const updateObjectivesDocMeta = (updates: Partial<SstObjectivesDocumentMeta>) => {
    if (blockedByDemo()) return;
    const yearStr = String(new Date().getFullYear());
    setPolicyObjectivesState(prev => ({
      ...prev,
      objectivesDocMeta: {
        vigencia: prev.objectivesDocMeta?.vigencia || yearStr,
        status: prev.objectivesDocMeta?.status || 'VIGENTE',
        version: prev.objectivesDocMeta?.version || '01',
        documentVersions: prev.objectivesDocMeta?.documentVersions || [],
        ...prev.objectivesDocMeta,
        ...updates
      }
    }));
    showNotification('Documento de Objetivos del SG-SST actualizado', 'success');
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

  const reopenInitialEvaluation = (reason?: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    setInitialEvaluationState(prev => ({
      ...prev,
      version: prev.version + 1,
      status: 'EN_ELABORACION',
      updatedAt: now,
      finalizedAt: undefined,
      managerialObservations: reason ? `Ajustes para nueva versión: ${reason}` : undefined
    }));
    updateStandardStatus(
      'std-2.1.3',
      'EN_PROCESO',
      `Evaluación Inicial reabierta para actualización de versión técnica.`
    );
    showNotification(`Evaluación Inicial reabierta como versión ${initialEvaluationState.version + 1}.0 en elaboración.`, 'info');
  };

  // ==============================================================
  // APROBACIONES GERENCIALES TRANSVERSALES (Dec. 1072 Art. 2.2.4.6.16 & 8)
  // ==============================================================
  const sendEvaluationToManagerialApproval = (notes?: string, customApproverName?: string, customApproverRole?: string) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    const nowDetailed = new Date().toLocaleString('es-CO');
    const approverName = customApproverName || managerialApproverConfig.approverName;
    const approverRole = customApproverRole || managerialApproverConfig.approverRole;

    const metrics = calculateInitialEvaluationMetrics(initialEvaluationState.items);

    const gapsList = initialEvaluationState.items
      .filter(item => item.status !== 'CUMPLE')
      .map(item => ({
        code: item.code,
        aspect: item.aspect,
        status: item.status,
        gapDescription: item.identifiedGap || `Brecha identificada en ${item.code}: ${item.aspect}`,
        responsibleValidator: item.responsibleValidator || initialEvaluationState.evaluatorName
      }));

    const proposedActionsList = initialEvaluationState.actions.length > 0
      ? initialEvaluationState.actions.map(act => ({
        code: act.criterionCode,
        action: act.requiredAction,
        responsible: act.responsible,
        dueDate: act.dueDate,
        resourcesNeeded: act.resourcesNeeded
      }))
      : initialEvaluationState.items
        .filter(item => item.status !== 'CUMPLE' && item.recommendedAction)
        .map(item => ({
          code: item.code,
          action: item.recommendedAction || 'Formular plan de intervención técnica y verificación de evidencia.',
          responsible: item.responsibleValidator || initialEvaluationState.evaluatorName,
          dueDate: '2026-04-30',
          resourcesNeeded: 'Presupuesto SG-SST y tiempo técnico asignado'
        }));

    const approvalSummary = {
      period: initialEvaluationState.evaluationPeriod,
      scorePercentage: metrics.complianceScorePercentage,
      totalCriteria: metrics.totalCriteria,
      compliantCount: metrics.compliantCriteria,
      gapsCount: gapsList.length,
      actionsCount: proposedActionsList.length,
      conclusions: initialEvaluationState.technicalConclusions || 'Diagnóstico inicial integral completado conforme al Decreto 1072 de 2015 Art. 2.2.4.6.16.',
      recommendations: initialEvaluationState.technicalRecommendations || 'Aprobar las acciones correctivas e incorporarlas en el Plan de Trabajo Anual y Presupuesto SG-SST.',
      gapsList,
      proposedActionsList
    };

    const existingIndex = managerialApprovals.findIndex(a => a.moduleKey === 'EVALUACION_INICIAL' && a.status === 'PENDIENTE');
    const approvalId = existingIndex >= 0 ? managerialApprovals[existingIndex].id : `appr-eval-${Date.now()}`;

    const newApprovalRecord: ManagerialApprovalRecord = {
      id: approvalId,
      moduleKey: 'EVALUACION_INICIAL',
      documentCode: 'IF-SGSST-GEN-001',
      title: 'Evaluación Inicial Integral SG-SST (Dec. 1072 Art. 2.2.4.6.16)',
      version: initialEvaluationState.version || 1,
      status: 'PENDIENTE',
      submittedBy: initialEvaluationState.evaluatorName,
      submittedRole: initialEvaluationState.evaluatorRole,
      submittedAt: nowDetailed,
      evaluatorNotes: notes || 'Evaluación inicial remitida para revisión gerencial, aval de brechas y asignación formal de recursos.',
      targetApproverName: approverName,
      targetApproverRole: approverRole,
      summary: approvalSummary,
      history: [
        {
          id: `hist-${Date.now()}`,
          action: 'SOLICITUD_REMITIDA',
          userName: initialEvaluationState.evaluatorName,
          userRole: initialEvaluationState.evaluatorRole,
          timestamp: nowDetailed,
          observations: notes || 'Remisión para revisión y aprobación de la Gerencia General.'
        }
      ]
    };

    setManagerialApprovals(prev => {
      const idx = prev.findIndex(a => a.moduleKey === 'EVALUACION_INICIAL' && a.status === 'PENDIENTE');
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = newApprovalRecord;
        return updated;
      }
      return [newApprovalRecord, ...prev];
    });

    setInitialEvaluationState(prev => ({
      ...prev,
      status: 'PENDIENTE_VALIDACION',
      updatedAt: now,
      approverName,
      approverRole
    }));

    addTask({
      title: 'Aprobación Gerencial: Evaluación Inicial SG-SST (IF-SGSST-GEN-001)',
      description: `Revisar y avalar la evaluación inicial. Cumplimiento actual: ${metrics.complianceScorePercentage}%. Brechas identificadas: ${gapsList.length}.`,
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      responsible: approverName,
      priority: 'ALTA',
      status: 'PENDIENTE',
      module: 'SST',
      type: 'AUDITORIA',
      siteName: organization.name,
      targetTab: 'APPROVALS'
    });

    showNotification('Evaluación Inicial enviada exitosamente a la Gerencia General para aprobación formal', 'success');
  };

  const decideManagerialApproval = (
    approvalId: string,
    decision: 'APROBAR' | 'DEVOLVER',
    observations: string,
    approverName?: string,
    approverRole?: string
  ) => {
    if (blockedByDemo()) return;
    const now = new Date().toISOString().split('T')[0];
    const nowDetailed = new Date().toLocaleString('es-CO');
    const finalApproverName = approverName || managerialApproverConfig.approverName;
    const finalApproverRole = approverRole || managerialApproverConfig.approverRole;

    const record = managerialApprovals.find(a => a.id === approvalId);
    if (!record) {
      showNotification('No se encontró el registro de aprobación.', 'warning');
      return;
    }

    if (decision === 'APROBAR') {
      const updatedRecord: ManagerialApprovalRecord = {
        ...record,
        status: 'APROBADO',
        decision: {
          decision: 'APROBADO',
          decidedBy: finalApproverName,
          decidedByRole: finalApproverRole,
          decidedAt: nowDetailed,
          observations,
          digitalSignatureHash: `SHA256-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        },
        history: [
          ...record.history,
          {
            id: `hist-${Date.now()}`,
            action: 'APROBADO_FORMALMENTE',
            userName: finalApproverName,
            userRole: finalApproverRole,
            timestamp: nowDetailed,
            observations
          }
        ]
      };

      setManagerialApprovals(prev => prev.map(a => a.id === approvalId ? updatedRecord : a));

      if (record.moduleKey === 'EVALUACION_INICIAL') {
        const metrics = calculateInitialEvaluationMetrics(initialEvaluationState.items);
        const snapRecord = {
          id: `hist-${Date.now()}`,
          periodYear: initialEvaluationState.evaluationPeriod,
          evaluationDate: now,
          version: initialEvaluationState.version,
          evaluatorName: initialEvaluationState.evaluatorName,
          evaluatorRole: initialEvaluationState.evaluatorRole,
          approverName: finalApproverName,
          complianceScorePercentage: metrics.complianceScorePercentage,
          totalGaps: metrics.totalGaps,
          status: 'FINALIZADA' as const,
          technicalConclusions: initialEvaluationState.technicalConclusions
        };

        setInitialEvaluationState(prev => ({
          ...prev,
          status: 'FINALIZADA',
          finalizedAt: now,
          approverName: finalApproverName,
          approverRole: finalApproverRole,
          managerialObservations: undefined,
          returnedAt: undefined,
          returnedBy: undefined,
          history: [snapRecord, ...prev.history]
        }));

        updateStandardStatus(
          'std-2.1.3',
          'CUMPLE',
          `Evaluación Inicial aprobada formalmente por Gerencia (${finalApproverName}) el ${now}. Cumplimiento: ${metrics.complianceScorePercentage}%.`
        );
      }

      showNotification(`Aprobación formal registrada exitosamente por ${finalApproverName}.`, 'success');
    } else {
      // DEVOLVER
      const updatedRecord: ManagerialApprovalRecord = {
        ...record,
        status: 'DEVUELTO',
        decision: {
          decision: 'DEVUELTO',
          decidedBy: finalApproverName,
          decidedByRole: finalApproverRole,
          decidedAt: nowDetailed,
          observations
        },
        history: [
          ...record.history,
          {
            id: `hist-${Date.now()}`,
            action: 'DEVUELTO_CON_OBSERVACIONES',
            userName: finalApproverName,
            userRole: finalApproverRole,
            timestamp: nowDetailed,
            observations
          }
        ]
      };

      setManagerialApprovals(prev => prev.map(a => a.id === approvalId ? updatedRecord : a));

      if (record.moduleKey === 'EVALUACION_INICIAL') {
        setInitialEvaluationState(prev => ({
          ...prev,
          status: 'DEVUELTA_CON_OBSERVACIONES',
          managerialObservations: observations,
          returnedAt: nowDetailed,
          returnedBy: `${finalApproverName} (${finalApproverRole})`,
          updatedAt: now
        }));

        addTask({
          title: `Ajustar Evaluación Inicial SG-SST (Observaciones de Gerencia)`,
          description: `Gerencia devolvió la evaluación con observaciones: "${observations}". Ajustar brechas y propuesta.`,
          dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          responsible: record.submittedBy,
          priority: 'ALTA',
          status: 'PENDIENTE',
          module: 'SST',
          type: 'AUDITORIA',
          siteName: organization.name,
          targetTab: 'sst-initial-eval'
        });
      }

      showNotification(`Evaluación devuelta al responsable con observaciones para su ajuste.`, 'info');
    }
  };

  const updateManagerialApproverConfig = (config: Partial<ManagerialApproverConfig>) => {
    if (blockedByDemo()) return;
    setManagerialApproverConfig(prev => ({ ...prev, ...config }));

    if (config.approverName || config.approverRole) {
      setInitialEvaluationState(prev => ({
        ...prev,
        approverName: config.approverName || prev.approverName,
        approverRole: config.approverRole || prev.approverRole
      }));
    }

    showNotification('Estructura de aprobadores y responsables gerenciales actualizada.', 'success');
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
    docData: Omit<ControlledDocument, 'id' | 'code' | 'currentVersion' | 'versionHistory' | 'createdDate' | 'lastUpdatedDate'> & { customConsecutive?: number; customCode?: string }
  ): ControlledDocument => {
    const now = new Date().toISOString().split('T')[0];
    const typeCode = docData.typeCode || docData.documentTypeId || 'RG';
    const processCode = docData.processCode || docData.processId || 'GEN';
    const normalizedTitle = (docData.title || '').trim().toLowerCase();

    const existingDoc = documentManagementState.documents.find(
      d =>
        (docData.customCode && d.code === docData.customCode) ||
        (d.title.trim().toLowerCase() === normalizedTitle &&
          d.system === docData.system &&
          d.typeCode === typeCode &&
          d.processCode === processCode)
    );

    if (existingDoc) {
      const nextVerNum = (parseInt(existingDoc.currentVersion, 10) || 1) + 1;
      const nextVersion = String(nextVerNum).padStart(3, '0');
      const updatedExisting: ControlledDocument = {
        ...existingDoc,
        description: docData.description || existingDoc.description,
        responsible: docData.responsible || existingDoc.responsible,
        status: docData.status || existingDoc.status,
        fileUrl: docData.fileUrl || existingDoc.fileUrl,
        currentVersion: nextVersion,
        versionHistory: [
          ...(existingDoc.versionHistory || []),
          {
            version: existingDoc.currentVersion,
            approvedDate: existingDoc.lastUpdatedDate || now,
            changeSummary: `Actualización automática desde módulo (${docData.processName || processCode})`,
            approvedBy: docData.responsible || existingDoc.responsible || 'Líder SG-SST',
            status: existingDoc.status,
            fileUrl: existingDoc.fileUrl
          }
        ],
        lastUpdatedDate: now,
        updatedAt: now
      };
      setDocumentManagementState(prev => {
        const updatedDocs = prev.documents.map(d => (d.id === existingDoc.id ? updatedExisting : d));
        return {
          ...prev,
          documents: updatedDocs,
          metrics: calculateDocumentMetrics(updatedDocs)
        };
      });
      showNotification(`Documento ${existingDoc.code} actualizado a versión V${nextVersion} (sin duplicar).`, 'success');
      return updatedExisting;
    }

    const generatedCode =
      docData.customCode ||
      generateNextDocumentCode(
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

    const std221 = sstStandards.find(s => s.code === '2.2.1');
    if (std221 && std221.status !== 'CUMPLE') {
      updateStandardStatus(std221.id, newDoc.status === 'VIGENTE' ? 'CUMPLE' : 'EN_PROCESO', `Documento controlado ${newDoc.code} registrado en el repositorio documental.`);
    }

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
        const hasChecklistProgress = Array.isArray(updates.checklistItems)
          && updates.checklistItems.some(i => i.complianceStatus && i.complianceStatus !== 'SIN_EVALUAR');
        const newStatus = (r.status === 'PENDIENTE' && (updates.managementDescription || updates.achievedResults || hasChecklistProgress))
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

    const std231 = sstStandards.find(s => s.code === '2.3.1');
    if (std231 && std231.status !== 'CUMPLE') {
      updateStandardStatus(std231.id, 'EN_PROCESO', 'Rendición de cuentas individual remitida para revisión gerencial.');
    }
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

  const syncWorkersToAccountability = (): number => {
    let addedCount = 0;
    setAccountabilityState(prev => {
      const currentPeriod = prev.currentPeriod;
      const existingReports = [...prev.reports];
      
      const eligibleWorkers = workers.filter(w => w.status === 'ACTIVO' && w.hasSstResponsibilities);
      const newReportsToAdd: AccountabilityReport[] = [];

      eligibleWorkers.forEach(w => {
        const alreadyExists = existingReports.some(
          r => (r.workerId === w.id || r.workerDocNumber === w.docNumber) && r.period === currentPeriod
        );
        if (!alreadyExists) {
          addedCount++;
          const nextConsecutive = existingReports.length + newReportsToAdd.length + 1;
          const reportCode = `RC-${currentPeriod}-${String(nextConsecutive).padStart(3, '0')}`;
          
          const defaultResponsibilities = w.sstResponsibilitiesNotes
            ? [w.sstResponsibilitiesNotes]
            : [
                `Ejecución y reporte de las actividades asignadas en el Plan Anual de Trabajo vigencia ${currentPeriod}.`,
                'Reporte oportuno de condiciones subestándar, actos inseguros y presuntos incidentes de trabajo.',
                'Participación en capacitaciones, simulacros y comités del SG-SST.'
              ];

          const newReport: AccountabilityReport = {
            id: `rep-sync-${Date.now()}-${w.id}`,
            code: reportCode,
            period: currentPeriod,
            workerId: w.id,
            workerName: `${w.firstName} ${w.lastName}`,
            workerDocNumber: w.docNumber,
            workerPosition: w.position,
            workerArea: w.area,
            roleCategory: w.sstRoleCategory || 'TRABAJADORES_FUNCIONES_SST',
            sstRoleTitle: w.sstRoleTitle || `${w.position} (Funciones SST)`,
            assignedResponsibilities: defaultResponsibilities,
            status: 'PENDIENTE',
            dueDate: `${currentPeriod}-11-30`,
            managementDescription: '',
            achievedResults: '',
            unexecutedCauses: '',
            difficultiesFaced: '',
            resourcesRequired: '',
            incidentHighlights: '',
            proposedImprovements: '',
            commitmentsNextPeriod: '',
            registeredInRepository: false,
            historyLog: [
              {
                id: `h-sync-${Date.now()}`,
                timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
                action: 'Responsable sincronizado desde Base Maestra de Trabajadores',
                author: 'Sistema SG-SST AGAE',
                note: `Cargo: ${w.position} | Rol SST: ${w.sstRoleTitle || w.sstRoleCategory || 'Funciones Específicas'}`
              }
            ]
          };
          newReportsToAdd.push(newReport);
        }
      });

      // Generar actividades y evidencias predeterminadas para los trabajadores elegibles que no tengan en la vigencia
      const newPatActivitiesToAdd: AnnualPlanActivity[] = [];
      eligibleWorkers.forEach(w => {
        const hasActivities = prev.patActivities.some(
          a => (a.assignedWorkerId === w.id || (w.docNumber && a.assignedWorkerId === w.docNumber)) && a.period === currentPeriod
        );
        if (!hasActivities) {
          const defaultActs = generateDefaultActivitiesForWorker(
            w.id,
            `${w.firstName} ${w.lastName}`,
            w.position,
            w.sstRoleCategory || 'TRABAJADORES_FUNCIONES_SST',
            currentPeriod
          );
          newPatActivitiesToAdd.push(...defaultActs);
        }
      });

      // Sincronizar evidencias y módulos de origen para las actividades existentes que carezcan de soporte
      let updatedEvidencesCount = 0;
      const updatedExistingActivities = prev.patActivities.map(act => {
        const defaultMatch = DEFAULT_PAT_ACTIVITIES.find(d => d.code === act.code);
        if (defaultMatch && (act.evidenceFileNames.length === 0 || act.verificationStatus !== 'VERIFICADA_EFICAZ')) {
          updatedEvidencesCount++;
          return {
            ...act,
            originModule: act.originModule || defaultMatch.originModule,
            evidenceIds: act.evidenceIds && act.evidenceIds.length > 0 ? act.evidenceIds : defaultMatch.evidenceIds,
            evidenceFileNames: act.evidenceFileNames && act.evidenceFileNames.length > 0 ? act.evidenceFileNames : defaultMatch.evidenceFileNames,
            verificationStatus: defaultMatch.verificationStatus,
            resultsObtained: act.resultsObtained || defaultMatch.resultsObtained
          };
        }
        return act;
      });

      return {
        ...prev,
        reports: [...existingReports, ...newReportsToAdd],
        patActivities: [...updatedExistingActivities, ...newPatActivitiesToAdd]
      };
    });

    if (addedCount > 0) {
      showNotification(`Se sincronizaron ${addedCount} responsables con funciones SST a la vigencia actual`, 'success');
    } else {
      showNotification('Evidencias y módulos técnicos del SG-SST sincronizados y actualizados exitosamente', 'success');
    }
    return addedCount;
  };

  const attachEvidenceToAccountabilityActivity = (
    activityId: string,
    fileName: string,
    evidenceTitle?: string,
    uploadedBy: string = 'Responsable SG-SST'
  ) => {
    // 1. Guardar en repositorio global de evidencias
    addEvidence({
      title: evidenceTitle || `Soporte Documental: ${fileName}`,
      fileName,
      fileType: fileName.endsWith('.pdf') ? 'PDF' : fileName.endsWith('.jpg') || fileName.endsWith('.png') ? 'IMAGE' : 'DOCUMENT',
      fileSize: '1.8 MB',
      uploadedBy,
      url: '#',
      tags: ['RENDICION_CUENTAS', 'PAT', 'EVIDENCIA_SST']
    });

    // 2. Registrar en la actividad del plan anual en accountabilityState
    setAccountabilityState(prev => {
      const exists = prev.patActivities.some(act => act.id === activityId || act.code === activityId);
      if (exists) {
        return {
          ...prev,
          patActivities: prev.patActivities.map(act => {
            if (act.id !== activityId && act.code !== activityId) return act;
            const fileExists = act.evidenceFileNames.includes(fileName);
            return {
              ...act,
              executionStatus: 'EJECUTADA',
              verificationStatus: 'VERIFICADA_EFICAZ',
              evidenceFileNames: fileExists ? act.evidenceFileNames : [...act.evidenceFileNames, fileName],
              evidenceIds: [...act.evidenceIds, `evi-${Date.now()}`]
            };
          })
        };
      } else {
        const newAct: AnnualPlanActivity = {
          id: activityId,
          code: `PAT-SST-${prev.currentPeriod}-${Date.now().toString().slice(-4)}`,
          title: evidenceTitle || `Soporte de Gestión: ${fileName}`,
          category: 'POLITICA_OBJETIVOS',
          processName: 'Gestión Integral HSEQ',
          assignedWorkerId: prev.reports.find(r => r.workerName === uploadedBy)?.workerId || 'wrk-001',
          assignedWorkerName: uploadedBy,
          assignedWorkerPosition: 'Responsable SG-SST',
          period: prev.currentPeriod,
          quarter: 'Q1',
          dueDate: `${prev.currentPeriod}-03-31`,
          completedDate: new Date().toISOString().substring(0, 10),
          executionStatus: 'EJECUTADA',
          verificationStatus: 'VERIFICADA_EFICAZ',
          evidenceIds: [`evi-${Date.now()}`],
          evidenceFileNames: [fileName],
          originModule: 'DOCUMENTATION'
        };
        return {
          ...prev,
          patActivities: [...prev.patActivities, newAct]
        };
      }
    });

    showNotification(`Evidencia ${fileName} vinculada exitosamente a la actividad`, 'success');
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

    // Inyectar en hallazgos con originType: 'REPORTE_QR' para indicadores y triaje ACPM
    const newFinding: Finding = {
      id: `find-${newReport.id}`,
      code: consecutive,
      title: `${newReport.reportType.replace(/_/g, ' ')}: ${newReport.description.slice(0, 90)}`,
      originModule: 'SST',
      originType: 'REPORTE_QR',
      originDetail: `Reporte Móvil QR - ${newReport.siteName} (${newReport.location})`,
      siteName: newReport.siteName,
      processName: 'Operaciones / SST',
      severity:
        newReport.priority === 'CRITICA_INMEDIATA'
          ? 'CRITICA'
          : newReport.priority === 'ALTA'
          ? 'MAYOR'
          : newReport.priority === 'MEDIA'
          ? 'MENOR'
          : 'OBSERVACION',
      description: newReport.description,
      reportedBy: newReport.isAnonymous ? 'Colaborador Anónimo (QR)' : newReport.reporterName || 'Colaborador QR',
      createdAt: nowStr,
      status: 'ABIERTO',
      legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.14',
      photos: newReport.evidencePhotoUrl ? [newReport.evidencePhotoUrl] : []
    };

    setFindings(prev => [newFinding, ...prev.filter(f => f.code !== consecutive)]);

    // Persistir en almacenamiento público QR
    savePublicQrReport(newReport);

    // Si el reporte requiere revisión en matriz IPEVR o está vinculado, incorporar a hazardsGlobalState
    if (newReport.requiresHazardMatrixReview || newReport.linkedIpevr) {
      setHazardsGlobalState(prev => ({
        ...prev,
        unsafeReports: [mapQrReportToUnsafeCondition(newReport), ...prev.unsafeReports]
      }));
    }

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

    if (updates.linkedIpevr || updates.requiresHazardMatrixReview || updates.linkedHazardId || updates.linkedHazardCode) {
      setHazardsGlobalState(prev => {
        const existing = prev.unsafeReports.find(r => r.id === reportId || r.qrReportId === reportId);
        if (existing) {
          return {
            ...prev,
            unsafeReports: prev.unsafeReports.map(r => (r.id === reportId || r.qrReportId === reportId) ? {
              ...r,
              linkedHazardId: updates.linkedHazardId || r.linkedHazardId,
              linkedHazardCode: updates.linkedHazardCode || r.linkedHazardCode,
              status: updates.status === 'CERRADO' ? 'CERRADO_EFECTIVO' : r.status
            } : r)
          };
        }
        const qr = communicationState.reports.find(r => r.id === reportId);
        if (qr) {
          const mergedQr = { ...qr, ...updates };
          return {
            ...prev,
            unsafeReports: [mapQrReportToUnsafeCondition(mergedQr), ...prev.unsafeReports]
          };
        }
        return prev;
      });
    }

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

  const closeQrReport = (
    reportId: string,
    closureData: { justification: string; verifiedBy: string; evidenceUrl?: string },
    reportSnapshot?: SstQrReport
  ) => {
    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');
    setCommunicationState(prev => {
      const exists = prev.reports.some(r => r.id === reportId);
      const baseList = exists || !reportSnapshot ? prev.reports : [reportSnapshot, ...prev.reports];
      return {
        ...prev,
        reports: baseList.map(r => {
          if (r.id !== reportId) return r;
          return {
            ...r,
            status: 'CERRADO' as const,
            updatedAt: nowStr,
            internalNotes: [
              ...(r.internalNotes || []),
              {
                id: `close-${Date.now()}`,
                author: closureData.verifiedBy || 'Responsable SG-SST',
                date: nowStr,
                comment: `[CIERRE DE REPORTE] ${closureData.justification}${closureData.evidenceUrl ? ' (Con evidencia adjunta)' : ''}`
              }
            ]
          };
        }),
        lastUpdated: nowStr
      };
    });
    showNotification('Reporte cerrado correctamente y registrado en el historial.', 'success');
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
    // 1. Buscar en communicationState.reports O en reportes públicos QR de localStorage
    let targetReport = communicationState.reports.find(r => r.id === reportId || r.consecutive === reportId);
    if (!targetReport) {
      const publicReports = getPublicQrReports();
      targetReport = publicReports.find(r => r.id === reportId || r.consecutive === reportId);
    }
    if (!targetReport) return '';

    // Evitar acciones duplicadas si ya existe acción en la matriz central ACPM
    const existingAction = acpmActions.find(a =>
      a.findingCode === targetReport!.consecutive ||
      a.findingId === targetReport!.id ||
      (targetReport!.linkedAcpmCode && a.code === targetReport!.linkedAcpmCode) ||
      (targetReport!.linkedAcpmId && a.id === targetReport!.linkedAcpmId)
    );

    if (existingAction) {
      showNotification(`El reporte ${targetReport.consecutive} ya se encuentra vinculado a la acción ${existingAction.code}.`, 'info');
      return existingAction.id;
    }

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
          linkedEntityCount: 1,
          linkedEntities: [
            {
              entityType: 'FINDING',
              entityId: targetReport.id,
              entityLabel: targetReport.consecutive,
              linkedAt: nowStr
            }
          ]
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

    // Actualizar o inyectar estado del hallazgo originado en QR
    setFindings(prev => {
      const match = prev.find(f => f.code === targetReport!.consecutive || f.id === targetReport!.id || f.id === `find-${targetReport!.id}`);
      if (match) {
        return prev.map(f => (f.id === match.id || f.code === targetReport!.consecutive) ? {
          ...f,
          status: 'EN_ACPM',
          linkedAcpmId: acpmId
        } : f);
      } else {
        const injectedFinding: Finding = {
          id: `find-${targetReport!.id}`,
          code: targetReport!.consecutive,
          title: `${targetReport!.reportType.replace(/_/g, ' ')}: ${targetReport!.description.slice(0, 90)}`,
          originModule: 'SST',
          originType: 'REPORTE_QR',
          originDetail: `Reporte Móvil QR - ${targetReport!.siteName} (${targetReport!.location})`,
          siteName: targetReport!.siteName,
          processName: 'Operaciones / SST',
          severity: targetReport!.priority === 'CRITICA_INMEDIATA' ? 'CRITICA' : targetReport!.priority === 'ALTA' ? 'MAYOR' : 'MENOR',
          description: targetReport!.description,
          reportedBy: targetReport!.isAnonymous ? 'Colaborador Anónimo (QR)' : targetReport!.reporterName || 'Colaborador QR',
          createdAt: targetReport!.reportDate,
          status: 'EN_ACPM',
          linkedAcpmId: acpmId,
          legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.14',
          photos: targetReport!.evidencePhotoUrl ? [targetReport!.evidencePhotoUrl] : []
        };
        return [injectedFinding, ...prev];
      }
    });

    const updatedReportObj: SstQrReport = {
      ...targetReport,
      status: 'VINCULADO_ACPM',
      linkedAcpmId: acpmId,
      linkedAcpmCode: acpmCode,
      requiresAcpm: true,
      internalNotes: [
        ...(targetReport.internalNotes || []),
        {
          id: `note-${Date.now()}`,
          author: 'Sistema AGAE (Integración ACPM)',
          date: nowStr,
          comment: `Se generó y vinculó la Acción Central ${acpmCode} en la Matriz de ACPM.`
        }
      ],
      updatedAt: nowStr
    };

    // Vincular en el reporte QR y cambiar estado a VINCULADO_ACPM
    setCommunicationState(prev => {
      const exists = prev.reports.some(r => r.id === targetReport!.id || r.consecutive === targetReport!.consecutive);
      return {
        ...prev,
        reports: exists
          ? prev.reports.map(r => (r.id === targetReport!.id || r.consecutive === targetReport!.consecutive) ? updatedReportObj : r)
          : [updatedReportObj, ...prev.reports],
        lastUpdated: nowStr
      };
    });

    // Guardar permanentemente en localStorage
    savePublicQrReport(updatedReportObj);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('agae-qr-report-updated', { detail: updatedReportObj }));
      window.dispatchEvent(new CustomEvent('agae-core-state-updated'));
    }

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
    return newExam;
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
      records: prev.records.map(r => {
        if (r.id !== atelId) return r;
        const existingPlan = r.investigation?.actionPlan || [];
        const alreadyInPlan = existingPlan.some(a => a.id === newAcpmAction.id);
        const updatedActionPlan = alreadyInPlan ? existingPlan : [
          ...existingPlan,
          {
            id: newAcpmAction.id,
            hierarchyLevel: 'INGENIERIA' as const,
            measureDescription: description || 'Medida correctiva derivada de la investigación oficial.',
            responsibleName: responsibleName || 'Responsable SG-SST',
            targetDate: dueDate || nowStr,
            status: 'PENDIENTE' as const
          }
        ];
        return {
          ...r,
          linkedAcpmId: newAcpmAction.id,
          investigation: r.investigation ? {
            ...r.investigation,
            actionPlan: updatedActionPlan
          } : undefined
        };
      })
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

  const promoteQrReportToAtel = (reportId: string, eventTypeOverride?: AtelEventType): string => {
    let targetReport = communicationState.reports.find(r => r.id === reportId);
    if (!targetReport) {
      const publicReports = getPublicQrReports();
      targetReport = publicReports.find(r => r.id === reportId);
    }
    if (!targetReport) {
      showNotification('Reporte QR no encontrado', 'warning');
      return '';
    }

    // Check if already promoted
    const existing = atelGlobalState.records.find(
      r => r.qrReportId === targetReport!.id ||
           (targetReport!.linkedAtelId && r.id === targetReport!.linkedAtelId) ||
           (targetReport!.linkedAtelCode && r.code === targetReport!.linkedAtelCode)
    );
    if (existing) {
      showNotification(`El reporte ya se encuentra radicado en ATEL bajo el consecutivo ${existing.code}`, 'info');
      return existing.id;
    }

    const count = atelGlobalState.records.length + 1;
    const code = `ATEL-2026-${String(count).padStart(3, '0')}`;
    const furatNumber = `FURAT-2026-${String(count).padStart(3, '0')}`;

    let eventType: AtelEventType = eventTypeOverride || 'ACCIDENTE_TRABAJO';
    if (!eventTypeOverride) {
      if (targetReport.reportType === 'INCIDENTE_TRABAJO') {
        eventType = 'INCIDENTE_CASI_ACCIDENTE';
      } else {
        eventType = 'ACCIDENTE_TRABAJO';
      }
    }

    const severity: AtelSeverity = targetReport.priority === 'CRITICA_INMEDIATA' ? 'GRAVE' : 'LEVE';
    const nowIso = new Date().toISOString().substring(0, 10);
    const eventDate = targetReport.reportDate ? targetReport.reportDate.substring(0, 10) : nowIso;
    const siteName = targetReport.siteName || 'Sede Principal';
    const initialEvidences: any[] = targetReport.evidencePhotoUrl ? [
      {
        id: `evi-${Date.now()}-photo`,
        name: 'Registro fotográfico original del reporte',
        type: 'FOTOGRAFIA',
        url: targetReport.evidencePhotoUrl,
        uploadedAt: nowIso,
        uploadedBy: targetReport.reporterName || 'Trabajador Reportante',
        fileSize: '1.2 MB',
        notes: 'Evidencia gráfica remitida en el reporte inicial del evento.'
      }
    ] : [];

    const newAtelRecord: AtelRecord = {
      id: `atel-${Date.now()}`,
      code,
      eventType,
      severity,
      workerId: 'worker-qr-gen',
      workerName: targetReport.isAnonymous ? 'Trabajador Reportante (Reserva de Identidad)' : (targetReport.reporterName || 'Trabajador en Turno'),
      documentNumber: 'CC 1.020.334.890',
      position: targetReport.reporterRole || 'Operario de Planta y Logística',
      area: targetReport.location || targetReport.siteName || 'Planta Operativa',
      siteName,
      eventDate,
      furatNumber,
      reportStatus: 'PENDIENTE_RADICAR',
      investigationStatus: 'PENDIENTE_INVESTIGACION',
      daysOfDisability: severity === 'GRAVE' ? 15 : 0,
      qrReportId: targetReport.id,
      qrReportCode: targetReport.consecutive,
      furatDetails: {
        filingNumber: furatNumber,
        eventDateTime: targetReport.reportDate || `${eventDate} 08:30`,
        reportDateTime: `${nowIso} 09:00`,
        isReportWithin2BusinessDays: true,
        arlName: 'ARL Positiva Compañía de Seguros S.A.',
        epsName: 'EPS Sanitas / Sura EPS',
        afpName: 'Porvenir S.A.',
        accidentSite: 'DENTRO_EMPRESA',
        siteZone: 'URBANA',
        areaName: targetReport.location || 'Área Operativa',
        activityBeingPerformed: 'Labores operativas y de manufactura según cargo',
        wasRegularTask: true,
        accidentType: 'PROPIO_TRABAJO',
        bodyPartAffected: targetReport.affectedPeople || 'Por evaluar en valoración médica inicial IPS',
        injuryType: 'Contusión / Laceración / Lesión en investigación',
        accidentAgent: 'Instalaciones / Maquinaria o Elemento en sitio de trabajo',
        accidentMechanism: 'Evento reportado vía canal QR de seguridad',
        eventNarrative: targetReport.description + (targetReport.immediateActionTaken ? ` | Acción Inmediata: ${targetReport.immediateActionTaken}` : ''),
        witnesses: []
      },
      investigation: {
        investigationCode: `INV-1401-2026-${String(count).padStart(3, '0')}`,
        investigationDate: nowIso,
        startDate: nowIso,
        isWithin15CalendarDays: true,
        leadInvestigator: 'Ing. Marcela Rincón Ortiz (Líder SG-SST)',
        team: {
          immediateSupervisor: {
            name: 'Carlos Alberto Mendoza Gutiérrez',
            role: 'Jefe Inmediato / Supervisor de Producción',
            documentNumber: '79.654.120',
            signatureSigned: false
          },
          sstLeader: {
            name: 'Ing. Marcela Rincón Ortiz',
            role: 'Responsable SG-SST',
            documentNumber: '1.020.784.952',
            licenseNumber: 'LIC-SST-2023-08941',
            signatureSigned: true,
            signedAt: nowIso
          },
          copasstRepresentative: {
            name: 'Carlos Mendoza',
            role: 'Representante COPASST',
            documentNumber: '80.124.589',
            signatureSigned: false
          }
        },
        methodology: 'ISHIKAWA_ESPINA_PESCADO',
        chronologicalEventSequence: [
          `${eventDate} - Ocurrencia de evento reportado en ${targetReport.location || 'puesto de trabajo'}.`,
          `${eventDate} - Comunicación inmediata al área de SST y atención inicial.`
        ],
        expandedNarrative: targetReport.description,
        evidences: initialEvidences,
        immediateCauses: {
          unsafeActs: [],
          unsafeConditions: []
        },
        basicCauses: {
          personalFactors: [],
          jobFactors: []
        },
        managementControlFailures: [],
        ishikawaAnalysis: {
          manpower: [],
          machinery: [],
          methods: [],
          materials: [],
          environment: [],
          measurement: []
        },
        whysAnalysis: [
          { question: '¿Por qué ocurrió el evento?', answer: targetReport.description || 'Contacto imprevisto' },
          { question: '¿Por qué se produjo la condición de riesgo?', answer: '' },
          { question: '¿Por qué falló la barrera preventiva?', answer: '' },
          { question: '¿Por qué no se identificó en la inspección?', answer: '' },
          { question: '¿Por qué (Causa Raíz Sistémica)?', answer: '' }
        ],
        rootCauseSummary: '',
        conclusions: '',
        actionPlan: [],
        transmittedToArl: false,
        closureStatus: 'ABIERTA'
      }
    };

    setAtelGlobalState(prev => {
      const updatedRecords = [newAtelRecord, ...prev.records];
      const currentMonth = eventDate.substring(0, 7);
      const updatedStats = prev.monthlyStats.map(stat => {
        if (stat.month !== currentMonth) return stat;
        const newAccidents = newAtelRecord.eventType === 'ACCIDENTE_TRABAJO' ? stat.accidentsCount + 1 : stat.accidentsCount;
        const newIncidents = newAtelRecord.eventType === 'INCIDENTE_CASI_ACCIDENTE' ? stat.incidentsCount + 1 : stat.incidentsCount;
        const newDiseases = newAtelRecord.eventType === 'ENFERMEDAD_LABORAL' ? stat.occupationalDiseasesCount + 1 : stat.occupationalDiseasesCount;
        const newDays = stat.disabilityDaysLost + newAtelRecord.daysOfDisability;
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

    const updatedQr: SstQrReport = {
      ...targetReport,
      linkedAtelId: newAtelRecord.id,
      linkedAtelCode: newAtelRecord.code,
      status: targetReport.status === 'RECIBIDO' ? 'EN_EVALUACION' : targetReport.status,
      internalNotes: [
        ...(targetReport.internalNotes || []),
        {
          id: `note-atel-${Date.now()}`,
          author: 'Líder SG-SST (Sistema ATEL)',
          date: nowIso,
          comment: `Reporte radicado oficialmente como evento ATEL ${newAtelRecord.code} (${newAtelRecord.eventType}) con FURAT ${furatNumber}.`
        }
      ],
      updatedAt: new Date().toISOString()
    };

    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => r.id === updatedQr.id ? updatedQr : r),
      lastUpdated: new Date().toISOString()
    }));

    savePublicQrReport(updatedQr);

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

    showNotification(`Reporte ${targetReport.consecutive} radicado formalmente en ATEL como ${newAtelRecord.code}`, 'success');
    return newAtelRecord.id;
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

    setHazardsGlobalState(prev => {
      const nextState = {
        ...prev,
        hazards: [newHazard, ...prev.hazards]
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(nextState));
          const userCustom: Gtc45HazardItem[] = JSON.parse(localStorage.getItem('agae_custom_user_hazards') || '[]');
          localStorage.setItem('agae_custom_user_hazards', JSON.stringify([newHazard, ...userCustom.filter(h => h.id !== newHazard.id)]));
        } catch (e) {
          console.warn('Error al persistir peligro en localStorage:', e);
        }
      }
      return nextState;
    });

    showNotification(`Peligro ${newHazard.code} registrado en la Matriz IPEVR (GTC 45) con Nivel de Riesgo ${calc.riskInterpretation}`, 'success');
  };

  const updateGtc45Hazard = (id: string, updates: Partial<Gtc45HazardItem>) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => {
      const updatedHazards = prev.hazards.map(h => {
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
      });
      const nextState = {
        ...prev,
        hazards: updatedHazards
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(nextState));
          const userCustom: Gtc45HazardItem[] = JSON.parse(localStorage.getItem('agae_custom_user_hazards') || '[]');
          const updatedCustom = userCustom.map(h => h.id === id ? { ...h, ...updates } : h);
          localStorage.setItem('agae_custom_user_hazards', JSON.stringify(updatedCustom));
        } catch (e) {
          console.warn('Error al persistir actualización de peligro:', e);
        }
      }
      return nextState;
    });

    showNotification('Peligro actualizado en la Matriz IPEVR bajo GTC 45', 'info');
  };

  const deleteGtc45Hazard = (id: string) => {
    if (blockedByDemo()) return;
    setHazardsGlobalState(prev => {
      const nextState = {
        ...prev,
        hazards: prev.hazards.filter(h => h.id !== id)
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(nextState));
          const userCustom: Gtc45HazardItem[] = JSON.parse(localStorage.getItem('agae_custom_user_hazards') || '[]');
          localStorage.setItem('agae_custom_user_hazards', JSON.stringify(userCustom.filter(h => h.id !== id)));
        } catch (e) {}
      }
      return nextState;
    });

    showNotification('Peligro eliminado de la matriz', 'warning');
  };

  const addHazardResidualEvaluation = (hazardId: string, evaluation: Gtc45ResidualEvaluation) => {
    if (blockedByDemo()) return;
    const calc = calculateGtc45Risk(evaluation.deficiencyLevel, evaluation.exposureLevel, evaluation.consequenceLevel);
    const enrichedEvaluation: Gtc45ResidualEvaluation = {
      ...evaluation,
      isEvaluated: true,
      probabilityLevel: calc.np,
      probabilityInterpretation: calc.probInterpretation,
      riskLevel: calc.nr,
      riskInterpretation: calc.riskInterpretation,
      acceptability: calc.acceptability
    };

    setHazardsGlobalState(prev => ({
      ...prev,
      hazards: prev.hazards.map(h => {
        if (h.id !== hazardId) return h;
        const history = h.evaluationHistory || [];
        const updatedMeasures = (h.interventionMeasuresDetails || []).map(m => {
          if (m.proposedMeasure && !m.proposedMeasure.toLowerCase().includes('no aplica')) {
            return {
              ...m,
              status: 'VERIFICADO',
              verificationNotes: evaluation.justification || 'Verificado en campo mediante evaluación residual GTC 45'
            };
          }
          return m;
        });

        return {
          ...h,
          residualEvaluation: enrichedEvaluation,
          evaluationHistory: [enrichedEvaluation, ...history],
          lastReviewDate: evaluation.evaluationDate || new Date().toISOString().substring(0, 10),
          controlStatus: 'VERIFICADA',
          status: 'CONTROLADO',
          interventionMeasuresDetails: updatedMeasures.length > 0 ? updatedMeasures : h.interventionMeasuresDetails
        };
      })
    }));

    showNotification(`Revaloración y Riesgo Residual registrados para peligro (Nivel Residual: ${calc.riskInterpretation})`, 'success');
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
    linkedAcpmId?: string,
    closureData?: {
      closureAnalysis?: string;
      closureEvidenceUrl?: string;
      closureEvidenceName?: string;
      closureVerifiedBy?: string;
      copasstActaNumber?: string;
      closedDate?: string;
    }
  ) => {
    if (blockedByDemo()) return;
    const nowStr = new Date().toISOString().substring(0, 10);
    setHazardsGlobalState(prev => {
      const exists = prev.unsafeReports.some(r => r.id === id || r.consecutive === id || r.qrReportId === id);
      let list = prev.unsafeReports;
      if (!exists) {
        const qr = communicationState.reports.find(r => r.id === id || r.consecutive === id) ||
                   getPublicQrReports().find(r => r.id === id || r.consecutive === id);
        if (qr) {
          list = [mapQrReportToUnsafeCondition(qr), ...prev.unsafeReports];
        }
      }

      return {
        ...prev,
        unsafeReports: list.map(r => {
          if (r.id !== id && r.consecutive !== id && r.qrReportId !== id) return r;
          return {
            ...r,
            status,
            copasstConcept: copasstConcept || r.copasstConcept,
            copasstReviewDate: copasstConcept ? nowStr : r.copasstReviewDate,
            copasstActaNumber: closureData?.copasstActaNumber || r.copasstActaNumber,
            linkedAcpmId: linkedAcpmId || r.linkedAcpmId,
            closedDate: status === 'CERRADO_EFECTIVO' ? (closureData?.closedDate || nowStr) : r.closedDate,
            closureAnalysis: closureData?.closureAnalysis || r.closureAnalysis,
            closureEvidenceUrl: closureData?.closureEvidenceUrl || r.closureEvidenceUrl,
            closureEvidenceName: closureData?.closureEvidenceName || r.closureEvidenceName,
            closureVerifiedBy: closureData?.closureVerifiedBy || r.closureVerifiedBy
          };
        })
      };
    });

    // Sincronizar con el reporte en comunicación y storage
    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => {
        if (r.id !== id && r.consecutive !== id) return r;
        const updated: SstQrReport = {
          ...r,
          status: status === 'CERRADO_EFECTIVO' ? 'CERRADO' : r.status,
          closedAt: status === 'CERRADO_EFECTIVO' ? (closureData?.closedDate || nowStr) : r.closedAt,
          closureJustification: closureData?.closureAnalysis || r.closureJustification,
          closureEvidenceUrl: closureData?.closureEvidenceUrl || r.closureEvidenceUrl,
          closureVerifiedBy: closureData?.closureVerifiedBy || r.closureVerifiedBy
        };
        savePublicQrReport(updated);
        return updated;
      })
    }));

    showNotification(
      status === 'CERRADO_EFECTIVO'
        ? `✓ Reporte cerrado formalmente con análisis técnico y evidencia verificada.`
        : `Estado del reporte actualizado a ${status}`,
      status === 'CERRADO_EFECTIVO' ? 'success' : 'info'
    );
  };

  const linkReportToIpevr = (reportId: string) => {
    if (blockedByDemo()) return;
    // 1. Buscar el reporte original en communicationState o localStorage
    let targetReport = communicationState.reports.find(r => r.id === reportId || r.consecutive === reportId);
    if (!targetReport) {
      const publicReports = getPublicQrReports();
      targetReport = publicReports.find(r => r.id === reportId || r.consecutive === reportId);
    }
    if (!targetReport) {
      showNotification('No se encontró el reporte especificado.', 'warning');
      return;
    }

    const nowStr = new Date().toISOString().substring(0, 16).replace('T', ' ');

    // 2. Marcar el reporte original como vinculado a IPEVR
    const updatedReport: SstQrReport = {
      ...targetReport,
      requiresHazardMatrixReview: true,
      linkedIpevr: true,
      linkedIpevrDate: nowStr,
      linkedIpevrStatus: targetReport.linkedIpevrStatus || 'PENDIENTE_GESTION',
      internalNotes: [
        ...(targetReport.internalNotes || []),
        {
          id: `note-${Date.now()}`,
          author: 'Líder SG-SST',
          date: nowStr,
          comment: 'Reporte vinculado a la Matriz IPEVR (GTC 45) para gestión en Estándar 4.1.2.'
        }
      ],
      updatedAt: nowStr
    };

    // Actualizar en el estado de comunicación
    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.some(r => r.id === targetReport!.id || r.consecutive === targetReport!.consecutive)
        ? prev.reports.map(r => (r.id === targetReport!.id || r.consecutive === targetReport!.consecutive) ? updatedReport : r)
        : [updatedReport, ...prev.reports],
      lastUpdated: nowStr
    }));

    // Guardar en almacenamiento público permanente
    savePublicQrReport(updatedReport);

    // 3. Conservar UN ÚNICO reporte original: asegurar entrada sincronizada en hazardsGlobalState.unsafeReports (sin duplicados)
    setHazardsGlobalState(prev => {
      const existingIndex = prev.unsafeReports.findIndex(
        r => r.id === targetReport!.id || r.consecutive === targetReport!.consecutive || r.qrReportId === targetReport!.id
      );

      if (existingIndex >= 0) {
        const updatedList = [...prev.unsafeReports];
        updatedList[existingIndex] = {
          ...updatedList[existingIndex],
          qrReportId: targetReport!.id,
          photoUrl: updatedList[existingIndex].photoUrl || targetReport!.evidencePhotoUrl,
          linkedAcpmId: updatedList[existingIndex].linkedAcpmId || targetReport!.linkedAcpmCode || targetReport!.linkedAcpmId
        };
        return { ...prev, unsafeReports: updatedList };
      }

      const newUnsafeReport = mapQrReportToUnsafeCondition(updatedReport);

      return {
        ...prev,
        unsafeReports: [newUnsafeReport, ...prev.unsafeReports]
      };
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('agae-qr-report-updated', { detail: updatedReport }));
      window.dispatchEvent(new CustomEvent('agae-core-state-updated'));
    }

    showNotification(`✓ Reporte ${targetReport.consecutive} vinculado con éxito a la Matriz IPEVR (Estándar 4.1.2).`, 'success');
  };

  const linkUnsafeReportToHazard = (reportId: string, hazardId: string, hazardCode: string, notes?: string) => {
    if (blockedByDemo()) return;
    const nowStr = new Date().toISOString().substring(0, 10);

    // Actualizar en hazardsGlobalState sin modificar la valoración cuantitativa del riesgo
    setHazardsGlobalState(prev => {
      const hazard = prev.hazards.find(h => h.id === hazardId || h.code === hazardCode);
      const exists = prev.unsafeReports.some(r => r.id === reportId || r.consecutive === reportId || r.qrReportId === reportId);
      let list = prev.unsafeReports;
      if (!exists) {
        const qr = communicationState.reports.find(r => r.id === reportId || r.consecutive === reportId) ||
                   getPublicQrReports().find(r => r.id === reportId || r.consecutive === reportId);
        if (qr) {
          list = [mapQrReportToUnsafeCondition(qr), ...prev.unsafeReports];
        }
      }

      return {
        ...prev,
        unsafeReports: list.map(r => {
          if (r.id !== reportId && r.consecutive !== reportId && r.qrReportId !== reportId) return r;
          return {
            ...r,
            linkedHazardId: hazardId,
            linkedHazardCode: hazardCode,
            linkedHazardDescription: hazard ? `${hazard.process} - ${hazard.activity}: ${hazard.hazardDescription}` : undefined,
            ipevrActionType: 'VINCULADO_EXISTENTE',
            copasstConcept: notes ? `${r.copasstConcept || ''}\n[${nowStr}] ${notes}`.trim() : r.copasstConcept,
            status: r.status === 'REGISTRADO' ? 'EN_INTERVENCION' : r.status
          };
        })
      };
    });

    // Sincronizar en el reporte original en comunicación / storage
    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => {
        if (r.id !== reportId && r.consecutive !== reportId) return r;
        const updated: SstQrReport = {
          ...r,
          linkedIpevr: true,
          linkedHazardId: hazardId,
          linkedHazardCode: hazardCode,
          linkedIpevrStatus: 'VINCULADO_EXISTENTE',
          internalNotes: [
            ...(r.internalNotes || []),
            {
              id: `note-${Date.now()}`,
              author: 'Líder SG-SST (4.1.2)',
              date: nowStr,
              comment: `Reporte vinculado formalmente al peligro existente ${hazardCode}. ${notes || ''}`
            }
          ]
        };
        savePublicQrReport(updated);
        return updated;
      })
    }));

    showNotification(`✓ Reporte vinculado al peligro existente ${hazardCode} sin alterar la valoración del riesgo.`, 'success');
  };

  const requestNewHazardFromUnsafeReport = (reportId: string, notes?: string) => {
    if (blockedByDemo()) return;
    const nowStr = new Date().toISOString().substring(0, 10);

    setHazardsGlobalState(prev => {
      const exists = prev.unsafeReports.some(r => r.id === reportId || r.consecutive === reportId || r.qrReportId === reportId);
      let list = prev.unsafeReports;
      if (!exists) {
        const qr = communicationState.reports.find(r => r.id === reportId || r.consecutive === reportId) ||
                   getPublicQrReports().find(r => r.id === reportId || r.consecutive === reportId);
        if (qr) {
          list = [mapQrReportToUnsafeCondition(qr), ...prev.unsafeReports];
        }
      }

      return {
        ...prev,
        unsafeReports: list.map(r => {
          if (r.id !== reportId && r.consecutive !== reportId && r.qrReportId !== reportId) return r;
          return {
            ...r,
            ipevrActionType: 'NUEVO_PELIGRO_SOLICITADO',
            copasstConcept: notes ? `${r.copasstConcept || ''}\n[${nowStr}] ${notes}`.trim() : (r.copasstConcept || `Solicitada identificación de nuevo peligro en Matriz GTC 45 derivada de ${r.consecutive}.`),
            status: 'EN_INTERVENCION'
          };
        })
      };
    });

    setCommunicationState(prev => ({
      ...prev,
      reports: prev.reports.map(r => {
        if (r.id !== reportId && r.consecutive !== reportId) return r;
        const updated: SstQrReport = {
          ...r,
          linkedIpevr: true,
          linkedIpevrStatus: 'NUEVO_PELIGRO_SOLICITADO',
          internalNotes: [
            ...(r.internalNotes || []),
            {
              id: `note-${Date.now()}`,
              author: 'Líder SG-SST (4.1.2)',
              date: nowStr,
              comment: `Se solicitó la identificación de un nuevo peligro en la Matriz GTC 45 a partir de este reporte. ${notes || ''}`
            }
          ]
        };
        savePublicQrReport(updated);
        return updated;
      })
    }));

    showNotification(`✓ Solicitud de identificación de nuevo peligro registrada para el reporte.`, 'success');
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

  const addMaintenanceOrder = (order: Omit<MaintenanceWorkOrder, 'id'>, patConfig?: LinkToAnnualPlanConfig) => {
    if (blockedByDemo()) return undefined;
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
    if (patConfig?.enabled) {
      linkModuleActivityToAnnualPlan({
        config: patConfig,
        title: `Mantenimiento ${newOrder.type} • ${newOrder.assetCode} (${newOrder.assetName})`,
        description: newOrder.descriptionOfWork,
        objective: `Garantizar condiciones operativas seguras (${newOrder.assetCode}) conforme al Estándar 4.2.5.`,
        category: 'INSPECCIONES_SEGURIDAD',
        legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 Par. 2 y Res. 0312 de 2019 Estándar 4.2.5',
        originRecordId: newOrder.id,
        originRecordCode: newOrder.orderNumber,
        linkedModule: { code: 'INSPECTIONS', label: 'Mantenimiento 4.2.5 / Activos' }
      });
    }
    return newOrder;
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
  const addThreat = (
    threat: Omit<ThreatIdentificationItem, 'id'>,
    initialVuln?: Partial<ThreatVulnerabilityMatrixItem>
  ) => {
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
      vulnerabilityPeople: initialVuln?.vulnerabilityPeople || 'VERDE_BUENO',
      vulnerabilityResources: initialVuln?.vulnerabilityResources || 'AMARILLO_REGULAR',
      vulnerabilitySystems: initialVuln?.vulnerabilitySystems || 'VERDE_BUENO',
      diamondColorSummary: initialVuln?.diamondColorSummary || '2 Verde, 1 Amarillo',
      overallRiskLevel: initialVuln?.overallRiskLevel || 'MEDIO',
      requiredActionSummary:
        initialVuln?.requiredActionSummary ||
        `Protocolo preventivo y PON específico para la amenaza ${newThreat.name}.`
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
    return newPon;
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
    return newDrill;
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

  const saveEmergencyDirectoryContact = (contact: EmergencyDirectoryContact) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => {
      const list = prev.emergencyDirectory || [];
      const exists = list.some(c => c.id === contact.id);
      const nextItem = { ...contact, updatedAt: new Date().toISOString() };
      return {
        ...prev,
        emergencyDirectory: exists ? list.map(c => (c.id === contact.id ? nextItem : c)) : [nextItem, ...list]
      };
    });
    showNotification(`Contacto "${contact.entityName}" guardado en el Directorio de Emergencias.`, 'success');
  };

  const deleteEmergencyDirectoryContact = (id: string) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      emergencyDirectory: (prev.emergencyDirectory || []).filter(c => c.id !== id)
    }));
    showNotification('Contacto eliminado del Directorio de Emergencias.', 'info');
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

  const saveEmergencyPlanDoc = (doc: EmergencyPlanDocument) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      emergencyPlanDoc: doc
    }));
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


  const updateChangeRecord = (id: string, updates: Partial<ChangeManagementRecord>) => {
    if (blockedByDemo()) return;
    setChangeManagementRecords(prev => prev.map(r => (r.id === id ? { ...r, ...updates } : r)));
  };

  const updateHealthDiagnostic = (updates: Partial<OccupationalHealthState['diagnostic']>) => {
    if (blockedByDemo()) return;
    setOccupationalHealthState(prev => ({
      ...prev,
      diagnostic: { ...prev.diagnostic, ...updates }
    }));
  };

  const updateHealthCustody = (updates: Partial<OccupationalHealthState['custody']>) => {
    if (blockedByDemo()) return;
    setOccupationalHealthState(prev => ({
      ...prev,
      custody: { ...prev.custody, ...updates }
    }));
  };

  const addPreventiveHealthActivity = (act: Omit<NonNullable<OccupationalHealthState['preventiveActivities']>[number], 'id'>) => {
    if (blockedByDemo()) return;
    const newAct = { ...act, id: `pyp-${Date.now()}` };
    setOccupationalHealthState(prev => ({
      ...prev,
      preventiveActivities: [newAct, ...(prev.preventiveActivities || [])]
    }));
  };

  const updatePreventiveHealthActivity = (id: string, updates: Partial<NonNullable<OccupationalHealthState['preventiveActivities']>[number]>) => {
    if (blockedByDemo()) return;
    setOccupationalHealthState(prev => ({
      ...prev,
      preventiveActivities: (prev.preventiveActivities || []).map(a => (a.id === id ? { ...a, ...updates } : a))
    }));
    if ((updates as any).status === 'EJECUTADA') {
      syncModuleExecutionToAnnualPlan({
        originId: id,
        category: 'MEDICINA_SALUD_PREVENCION',
        moduleCode: 'HEALTH',
        executionDate: (updates as any).executedDate || new Date().toISOString().slice(0, 10),
        description: 'Actividad PyP ejecutada desde Medicina Laboral'
      });
    }
  };

  const addPveProgram = (program: Omit<EpidemiologicalSurveillanceProgram, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextNum = (epidemiologyGlobalState.pvePrograms?.length || 0) + 1;
    const newProg: EpidemiologicalSurveillanceProgram = {
      ...program,
      id: `pve-${Date.now()}`,
      code: `PVE-${String(nextNum).padStart(3, '0')}`,
      createdAt: today,
      updatedAt: today
    };
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      pvePrograms: [newProg, ...(prev.pvePrograms || [])]
    }));
    showNotification(`Programa PVE ${newProg.code} creado`, 'success');
  };

  const updatePveProgram = (id: string, updates: Partial<EpidemiologicalSurveillanceProgram>) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().slice(0, 10);
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      pvePrograms: (prev.pvePrograms || []).map(pr => (pr.id === id ? { ...pr, ...updates, updatedAt: today } : pr))
    }));
  };

  const deletePveProgram = (id: string) => {
    if (blockedByDemo()) return;
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      pvePrograms: (prev.pvePrograms || []).filter(pr => pr.id !== id)
    }));
  };

  const addPveActivity = (programId: string, activity: Omit<PveProgramActivity, 'id' | 'programId'>) => {
    if (blockedByDemo()) return;
    const newAct: PveProgramActivity = { ...activity, id: `pve-act-${Date.now()}`, programId };
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      pvePrograms: (prev.pvePrograms || []).map(pr =>
        pr.id === programId ? { ...pr, activities: [...(pr.activities || []), newAct] } : pr
      )
    }));
  };

  const updatePveActivity = (programId: string, activityId: string, updates: Partial<PveProgramActivity>) => {
    if (blockedByDemo()) return;
    const targetProg = (epidemiologyGlobalState.pvePrograms || []).find(pr => pr.id === programId);
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      pvePrograms: (prev.pvePrograms || []).map(pr =>
        pr.id === programId
          ? {
              ...pr,
              activities: (pr.activities || []).map(a => (a.id === activityId ? { ...a, ...updates } : a))
            }
          : pr
      )
    }));
    if (updates.status === 'EJECUTADA') {
      syncModuleExecutionToAnnualPlan({
        originId: activityId,
        originCode: targetProg?.code,
        category: 'MEDICINA_SALUD_PREVENCION',
        moduleCode: 'EPIDEMIOLOGY',
        executionDate: updates.executedDate || new Date().toISOString().slice(0, 10),
        evidenceFileName: updates.evidenceFileName,
        description: `Actividad PVE ejecutada en ${targetProg?.name || 'Programa PVE'}`
      });
    }
  };

  const addPveEvolutionRecord = (programId: string, record: Omit<PveEvolutionRecord, 'id'>) => {
    if (blockedByDemo()) return;
    const newRec: PveEvolutionRecord = { ...record, id: `pve-evo-${Date.now()}` };
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      pvePrograms: (prev.pvePrograms || []).map(pr =>
        pr.id === programId ? { ...pr, evolutionHistory: [newRec, ...(pr.evolutionHistory || [])] } : pr
      )
    }));
  };

  const updateSociodemographicPdf = (fileName: string, fileUrl?: string) => {
    if (blockedByDemo()) return;
    setEpidemiologyGlobalState(prev => ({
      ...prev,
      sociodemographicPdfFileName: fileName,
      sociodemographicPdfUrl: fileUrl
    }));
  };

  const generateAcpmFromPve = (programId: string, description: string, responsibleName: string, dueDate: string) => {
    const code = `ACPM-PVE-${String(acpmActions.length + 1).padStart(3, '0')}`;
    createManualAcpm({
      findingId: programId,
      findingCode: code,
      title: description.slice(0, 90),
      originModule: 'SST',
      associatedRequirement: 'Resolución 0312 de 2019 - PVE',
      causeAnalysisMethod: '5_WHY',
      rootCauses: ['Desviación identificada en Programa de Vigilancia Epidemiológica'],
      immediateAction: description,
      correctiveAction: description,
      responsibleName,
      responsibleEmail: 'sst@agaesolutions.com',
      dueDate,
      priority: 'ALTA',
      status: 'ABIERTA',
      evidences: []
    });
    return code;
  };

  const addSafeWorkProcedure = (procedure: Omit<SafeWorkProcedure, 'id'>, _autoApproveAndSendToDocs?: boolean): SafeWorkProcedure => {
    const newProc: SafeWorkProcedure = { ...procedure, id: `pts-${Date.now()}` };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safeWorkProcedures: [newProc, ...(prev.safeWorkProcedures || [])]
    }));
    showNotification(`Procedimiento de Trabajo Seguro ${newProc.code} creado`, 'success');
    return newProc;
  };

  const updateSafeWorkProcedure = (id: string, updates: Partial<SafeWorkProcedure>) => {
    if (blockedByDemo()) return;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safeWorkProcedures: (prev.safeWorkProcedures || []).map(pr => (pr.id === id ? { ...pr, ...updates } : pr))
    }));
  };

  const approveAndPublishSafeWorkProcedure = (id: string, approverName?: string) => {
    if (blockedByDemo()) return;
    const today = new Date().toISOString().slice(0, 10);
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safeWorkProcedures: (prev.safeWorkProcedures || []).map(pr =>
        pr.id === id
          ? {
              ...pr,
              status: 'VIGENTE' as any,
              approvedBy: approverName || sstResponsible.fullName,
              approvalDate: today
            }
          : pr
      )
    }));
    showNotification('Procedimiento de Trabajo Seguro aprobado y publicado', 'success');
  };

  const recordSafeWorkProcedureDissemination = (procedureId: string, records: Omit<SafeWorkProcedureDissemination, 'id'>[]) => {
    if (blockedByDemo()) return;
    const withIds: SafeWorkProcedureDissemination[] = records.map((r, i) => ({
      ...r,
      id: `diss-${Date.now()}-${i}`
    }));
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      safeWorkProcedures: (prev.safeWorkProcedures || []).map(pr =>
        pr.id === procedureId
          ? { ...pr, disseminations: [...(pr.disseminations || []), ...withIds] }
          : pr
      )
    }));
  };

  const updateMaintenanceOrder = (orderId: string, updates: Partial<MaintenanceWorkOrder>) => {
    if (blockedByDemo()) return;
    let updatedTarget: MaintenanceWorkOrder | undefined;
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      maintenanceOrders: (prev.maintenanceOrders || []).map(o => {
        if (o.id === orderId) {
          updatedTarget = { ...o, ...updates };
          return updatedTarget;
        }
        return o;
      })
    }));
    if (updates.status === 'EJECUTADA_CONFORME') {
      const todayStr = new Date().toISOString().split('T')[0];
      setTasks(prev => prev.map(t => (t.id === `task-maint-${orderId}` ? { ...t, status: 'COMPLETADA' } : t)));
      if (updatedTarget) {
        const tgt = updatedTarget;
        setAssets(prev => prev.map(a => {
          if (a.id !== tgt.assetId && a.code !== tgt.assetCode) return a;
          return {
            ...a,
            status: 'OPERATIVO',
            lastInspectionDate: updates.executionDate || tgt.executionDate || todayStr,
            nextInspectionDate: updates.nextRecommendedMaintenanceDate || tgt.nextRecommendedMaintenanceDate || a.nextInspectionDate
          };
        }));
        if (updates.evidenceUrl) {
          setEvidences(prev => [
            {
              id: `evi-maint-${Date.now()}`,
              title: `Evidencia de Mantenimiento ${tgt.orderNumber} - ${tgt.assetName} (${tgt.assetCode})`,
              fileType: updates.evidenceType === 'FOTO' ? 'IMAGE' : updates.evidenceType === 'CERTIFICADO' ? 'CERTIFICATE' : 'DOCUMENT',
              fileName: updates.evidenceName || `Mantenimiento-${tgt.orderNumber}.pdf`,
              fileSize: '1.2 MB',
              uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
              uploadedBy: updates.technicianName || tgt.technicianName || 'Técnico de Mantenimiento',
              url: updates.evidenceUrl!,
              tags: ['MANTENIMIENTO', 'ACTIVOS', '4.2.5'],
              evidenceCategory: 'EJECUCION',
              linkedEntityCount: 1,
              linkedEntities: [
                {
                  entityType: 'ASSET',
                  entityId: tgt.assetId || tgt.assetCode,
                  entityLabel: `${tgt.assetCode} - ${tgt.assetName}`,
                  linkedAt: new Date().toISOString()
                }
              ],
              status: 'VALIDADO'
            },
            ...prev
          ]);
        }
        updateStandardStatus('std-4.2.5', 'CUMPLE', `Orden de mantenimiento ${tgt.orderNumber} ejecutada conforme.`);
        syncModuleExecutionToAnnualPlan({
          originId: tgt.id,
          originCode: tgt.orderNumber,
          category: 'INSPECCIONES_SEGURIDAD',
          moduleCode: 'INSPECTIONS',
          titleMatch: tgt.assetCode,
          executionDate: updates.executionDate || tgt.executionDate || todayStr,
          responsibleName: updates.technicianName || tgt.technicianName || 'Técnico de Mantenimiento',
          evidenceFileName: updates.evidenceName || `Mantenimiento-${tgt.orderNumber}.pdf`,
          evidenceUrl: updates.evidenceUrl,
          description: updates.descriptionOfWork || tgt.descriptionOfWork
        });
      }
      showNotification('Mantenimiento ejecutado, historial actualizado y sincronizado con Mi Agenda y Plan Anual.', 'success');
    }
  };

  const saveRoleEppMatrix = (matrix: Omit<SmartRoleEppMatrix, 'id'>, patConfig?: LinkToAnnualPlanConfig): SmartRoleEppMatrix | undefined => {
    if (blockedByDemo()) return undefined;
    const saved: SmartRoleEppMatrix = { ...matrix, id: `epp-mtx-${Date.now()}` };
    setPreventionControlsGlobalState(prev => ({
      ...prev,
      smartRoleEppMatrices: [saved, ...((prev as any).smartRoleEppMatrices || [])]
    } as any));
    if (patConfig?.enabled) {
      linkModuleActivityToAnnualPlan({
        config: patConfig,
        title: `Matriz, Suministro e Inspección de EPP - Cargo: ${matrix.jobRole}`,
        category: 'INSPECCIONES_SEGURIDAD',
        originRecordId: saved.id,
        linkedModule: { code: 'INSPECTIONS', label: 'Matriz EPP 4.2.6' }
      });
    }
    return saved;
  };

  const upsertEppCatalogItem = (item: EppMatrixDefinition) => {
    if (blockedByDemo()) return;
    setPreventionControlsGlobalState(prev => {
      const list = prev.eppCatalog || [];
      const exists = list.some(i => i.id === item.id || i.eppCode === item.eppCode);
      return {
        ...prev,
        eppCatalog: exists ? list.map(i => (i.id === item.id || i.eppCode === item.eppCode ? item : i)) : [item, ...list]
      };
    });
  };

  const deleteThreat = (id: string) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      threats: (prev.threats || []).filter(t => t.id !== id)
    }));
  };

  const deletePonProcedure = (id: string) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      pons: (prev.pons || []).filter(pn => pn.id !== id)
    }));
  };

  const updateEmergencyDrill = (id: string, updates: Partial<EmergencyDrillRecord>) => {
    if (blockedByDemo()) return;
    setEmergencyManagementGlobalState(prev => ({
      ...prev,
      drills: (prev.drills || []).map(d => (d.id === id ? { ...d, ...updates } : d))
    }));
  };


  const syncSuggestedHazardsWithOrganizationAreas = () => {
    if (blockedByDemo()) return;
    const validation = validateIpevrConfigurationReadiness(organization, characterization);
    if (!validation.isComplete) {
      const missingList = validation.missingFields.map(f => f.label).join(', ');
      showNotification(
        `Antes de sugerir peligros y riesgos en la Matriz IPEVR, complete la configuración de la empresa (${missingList}).`,
        'warning'
      );
      return;
    }

    const currentDefinedAreas = validation.summary.areaNames;
    const activeProcs = buildSuggestedProcessesFromCharacterization(characterization, organization.processes, currentDefinedAreas);
    const freshSuggested = generateSuggestedHazardsForCharacterization(
      characterization,
      activeProcs,
      currentDefinedAreas,
      {
        economicActivity: organization.economicActivity,
        ciiu: organization.ciiu,
        name: organization.name,
        employeeCount: organization.employeeCount,
        contractorCount: organization.contractorCount,
        mainSiteName: organization.sites?.[0]?.name || 'Sede Principal',
        riskLevelArl: organization.riskLevelArl,
        sites: organization.sites
      }
    );

    setHazardsGlobalState(prev => {
      const customUserHazards = (prev.hazards || []).filter(
        h => !isMockDemoHazardItem(h) && !(h.id?.startsWith('gtc-sug-') || h.code?.startsWith('PEL-SUG-'))
      );
      const nextState = {
        ...prev,
        hazards: [...customUserHazards, ...freshSuggested]
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('agae_hazards_global_state_v1', JSON.stringify(nextState));
        } catch { }
      }
      return nextState;
    });

    showNotification(
      `✓ Se sugirieron ${freshSuggested.length} peligros y riesgos para CIIU ${validation.summary.ciiuCode}, Riesgo ARL ${validation.summary.riskLevelArl}, ${validation.summary.sitesCount} sede(s) y ${currentDefinedAreas.length} área(s).`,
      'success'
    );
  };

  return (
    <AppContext.Provider
      value={{
        syncSuggestedHazardsWithOrganizationAreas,
        // Caracterización Inteligente & Motor de Aplicabilidad
        characterization,
        applicabilityProfile,
        validationDecisions,
        characterizationHistory,
        updateCharacterization,
        applyCharacterizationToPlatform,
        isCleanClientEnvironment,
        setIsCleanClientEnvironment,
        resetToCleanClientEnvironment,
        loadDemoEnvironment,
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
        addOrganizationSite,
        updateOrganizationSite,
        deleteOrganizationSite,
        toggleModule,
        activeTab,
        setActiveTab: guardedSetActiveTab,
        sstTargetSubTab,
        setSstTargetSubTab: guardedSetSstTargetSubTab,
        navigationHistory,
        canGoBack,
        navigateBack,
        navigateHome,
        previousViewLabel,
        hasUnsavedChanges,
        setHasUnsavedChanges,
        registerUnsavedChanges,
        unregisterUnsavedChanges,
        isExitConfirmOpen,
        pendingExitAction,
        confirmExitMessage,
        confirmDiscardAndExit,
        cancelExit,
        requestNavigationWithConfirm,
        openModalsCount: modalRegistry.length,
        registerModal,
        closeTopModal,
        assets,
        addAsset,
        updateAsset,
        recordAssetInspection,
        createMaintenanceOrderForAsset,
        attachEvidenceToMaintenanceOrder,
        findings,
        addFinding,
        triageFinding,
        acpmActions,
        updateAcpmStatus,
        addAcpmRootCause,
        saveAcpmCauseAnalysis,
        attachEvidenceToAcpm,
        uploadAndAttachEvidenceToAcpm,
        detachEvidenceFromAcpm,
        verifyAcpmEfficacy,
        reopenAcpmAction,
        advanceAcpmStage,
        validateAcpmCauses,
        saveAcpmIshikawaAnalysis,
        updateAcpmDates,
        createManualAcpm,
        evidences,
        addEvidence,
        validateEvidence,
        linkEvidenceToEntity,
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
        reopenBudgetApproval,
        createNewBudgetVersion,
        toggleRequiresFinancialReview,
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
        copasstSyncStatus,
        updateCopasstProcessConfig,
        registerCopasstCandidateFromServer,
        saveCopasstHybridDocument,
        deleteCopasstHybridDocument,
        addCopasstUploadedDocument,
        removeCopasstUploadedDocument,
        setCopasstMechanism,
        updateVigiaProfile,
        addVigiaActuation,
        registerCopasstCandidate,
        castCopasstVote,
        closeCopasstElection,
        reopenCopasstNominations,
        syncCopasstVotesFromServer,
        setEmployerRepresentatives,
        saveCopasstConformationAct,
        saveCopasstInstallationAct,
        addCopasstMeeting,
        updateCopasstMeeting,
        signMeetingMember,
        signMeetingAllMembers,
        uploadScannedMeetingAct,
        updateCopasstDocumentNotes,
        updateCopasstDocumentContent,
        saveCopasstDocumentSignature,
        removeCopasstDocumentSignature,
        toggleCopasstCommitmentStatus,
        createCopasstFinding,
        addCopasstTraining,

        // Comité de Convivencia Laboral - CCL (Estándar 1.1.8 - Resolución 3461 de 2025)
        cclState,
        cclSyncStatus,
        updateCclProcessConfig,
        saveCclHybridDocument,
        deleteCclHybridDocument,
        addCclUploadedDocument,
        removeCclUploadedDocument,
        createCclFinding,
        addCclTraining,
        addCclActuation,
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
        reopenCclNominations,
        openCclVoting,
        syncCclVotesFromServer,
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
        deleteVirtualCourse,
        adminVirtualCourses,

        // Política y Objetivos del SG-SST (Estándares 2.1.1 y 2.1.2)
        policyObjectivesState,
        updateSstPolicy,
        signSstPolicyLegalRep,
        addSstPolicyRevision,
        addSstObjective,
        updateSstObjective,
        updateObjectivesDocMeta,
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
        reopenInitialEvaluation,

        // Aprobaciones Gerenciales Transversales
        managerialApprovals,
        managerialApproverConfig,
        updateManagerialApproverConfig,
        sendEvaluationToManagerialApproval,
        decideManagerialApproval,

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
        syncWorkersToAccountability,
        attachEvidenceToAccountabilityActivity,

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
        closeQrReport,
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
        promoteQrReportToAtel,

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
        addHazardResidualEvaluation,
        addUnsafeConditionReport,
        updateUnsafeConditionStatus,
        linkReportToIpevr,
        linkUnsafeReportToHazard,
        requestNewHazardFromUnsafeReport,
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
        saveEmergencyDirectoryContact,
        deleteEmergencyDirectoryContact,
        resetEmergencyProcedureSectionToDefault,
        approveEmergencyProcedure,
        saveEmergencyPlanDoc,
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
        selectedIndicatorObjectiveCode,
        setSelectedIndicatorObjectiveCode,
        notification,
        quoteState,
        updateQuoteState,
        addOrganizationProcess,
        updateOrganizationProcess,
        deleteOrganizationProcess,
        resetOrganizationProcesses,
        addOrganizationArea,
        deleteOrganizationArea,
        updateOrganizationArea,
        bulkAddWorkers,
        purgeWorkers,
        deleteWorkerInduction,
        linkModuleActivityToAnnualPlan,
        syncModuleExecutionToAnnualPlan,
        syncModuleRescheduleToAnnualPlan,
        updateChangeRecord,
        updateHealthDiagnostic,
        updateHealthCustody,
        addPreventiveHealthActivity,
        updatePreventiveHealthActivity,
        addPveProgram,
        updatePveProgram,
        deletePveProgram,
        addPveActivity,
        updatePveActivity,
        addPveEvolutionRecord,
        updateSociodemographicPdf,
        generateAcpmFromPve,
        addSafeWorkProcedure,
        updateSafeWorkProcedure,
        approveAndPublishSafeWorkProcedure,
        recordSafeWorkProcedureDissemination,
        updateMaintenanceOrder,
        saveRoleEppMatrix,
        upsertEppCatalogItem,
        deleteThreat,
        deletePonProcedure,
        updateEmergencyDrill,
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
