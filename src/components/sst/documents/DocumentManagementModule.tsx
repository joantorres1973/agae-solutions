'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { UniversalSignTrigger } from '@/components/common/UniversalSignatureModal';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  ControlledDocument,
  DocumentControlProcedure,
  ProcedureSection,
  DocumentTypeCatalogItem,
  DocumentProcessCatalogItem
} from '@/types/document-management';
import {
  FolderArchive,
  FileText,
  FileCheck2,
  Settings,
  ShieldCheck,
  Search,
  Filter,
  Plus,
  Download,
  Printer,
  ExternalLink,
  History,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  Edit3,
  RotateCcw,
  Save,
  Trash2,
  Building2,
  Users,
  Lock,
  Calendar,
  Sparkles,
  ArrowRight,
  Layers,
  FileSpreadsheet,
  FileCode,
  Tag,
  Check
} from 'lucide-react';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { CompanyDocumentFooter } from '@/components/common/CompanyDocumentHeader';
import { exportMasterDocumentListExcel } from '@/lib/export-matrices-excel';
import { determineSstCategory } from '@/lib/applicability-engine';
import { isStandardApplicable } from '@/lib/sst-standards-data';
import {
  createCleanInstitutionalDocuments,
  calculateDocumentMetrics,
  generateNextDocumentCode,
  DOCUMENT_TYPE_HIERARCHY_ORDER,
  DEFAULT_DOCUMENT_TYPES,
  DEFAULT_DOCUMENT_PROCESSES
} from '@/lib/document-management-mock';

const DOCUMENT_REQUIRED_STANDARDS: Record<string, string[]> = {
  'PO-SGSST-GEN-001': ['2.1.1'],
  'PO-SGSST-GEN-002': ['2.1.1'],
  'PR-SGSST-GEN-001': ['2.2.1'],
  'PR-SGSST-LEG-002': ['2.7.1'],
  'PR-SGSST-COM-003': ['2.8.1'],
  'PR-SGSST-PRO-004': ['2.9.1', '2.10.1'],
  'PR-SGSST-CAM-005': ['2.11.1'],
  'PR-SGSST-MED-006': ['3.1.4'],
  'PR-SGSST-ACC-007': ['3.2.1'],
  'PR-SGSST-PEL-008': ['4.1.1'],
  'PR-SGSST-AUD-009': ['6.1.2'],
  'PR-SGSST-MEJ-010': ['7.1.1'],
  'PL-SGSST-PLA-001': ['2.1.4'],
  'PL-SGSST-PLA-002': ['1.1.3'],
  'PL-SGSST-IND-003': ['2.2.1'],
  'PL-SGSST-EME-004': ['5.1.1'],
  'PG-SGSST-CAP-001': ['1.2.1'],
  'PG-SGSST-PVE-002': ['3.1.6', '3.3.1'],
  'MT-SGSST-LEG-001': ['2.7.1'],
  'MT-SGSST-PEL-002': ['4.1.1', '4.1.2'],
  'FT-SGSST-GEN-001': ['1.1.1'],
  'FT-SGSST-GEN-002': ['2.3.1'],
  'FT-SGSST-GEN-003': ['2.6.1'],
  'FT-SGSST-COP-004': ['1.1.6'],
  'FT-SGSST-CCL-005': ['1.1.8'],
  'FT-SGSST-CAP-006': ['1.2.1'],
  'FT-SGSST-MED-007': ['3.1.4'],
  'FT-SGSST-EPP-008': ['4.2.1', '4.2.6'],
  'FT-SGSST-INS-009': ['4.2.4', '4.2.5'],
  'FT-SGSST-MEJ-010': ['7.1.1']
};

interface DocumentManagementModuleProps {
  initialTab?: 'REPOSITORY' | 'PROCEDURE' | 'CODING' | 'RETENTION';
  onNavigateToModule?: (targetTab: string, sstSubTab?: string) => void;
  hideHeader?: boolean;
}

export const DocumentManagementModule: React.FC<DocumentManagementModuleProps> = ({
  initialTab = 'REPOSITORY',
  onNavigateToModule,
  hideHeader = false
}) => {
  const {
    organization,
    characterization,
    documentManagementState,
    policyObjectivesState,
    sstResponsible,
    sstStandards,
    annualWorkPlanDocument,
    sstBudgetState,
    initialEvaluationState,
    accountabilityState,
    emergencyManagementGlobalState,
    copasstState,
    cclState,
    isCleanClientEnvironment,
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
    showNotification,
    setActiveTab: setGlobalActiveTab,
    setSstTargetSubTab
  } = useApp();
  const { defaultLegalRep, defaultSstLeader, sanitizeResponsible } = useMasterWorkerDefaults();

  const [activeTab, setActiveTab] = useState<'REPOSITORY' | 'PROCEDURE' | 'CODING' | 'RETENTION'>(initialTab);

  // Filters for Repository
  const [searchQuery, setSearchQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState<string>('ALL');
  const [processFilter, setProcessFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [categoryQuickFilter, setCategoryQuickFilter] = useState<'ALL' | 'PO' | 'PR' | 'PL_PG' | 'MT' | 'FT_RG'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [retentionFilter, setRetentionFilter] = useState<'ALL' | '20_YEARS' | 'OTHER'>('ALL');
  const [showAll60Docs, setShowAll60Docs] = useState<boolean>(false);

  const applicableStandardsCount = useMemo(() => {
    return determineSstCategory(characterization).standardsCount;
  }, [characterization]);

  const applicableStdCodes = useMemo(() => {
    const set = new Set<string>();
    (sstStandards || []).forEach(s => {
      if (isStandardApplicable(s, applicableStandardsCount)) {
        set.add(s.code);
      }
    });
    return set;
  }, [sstStandards, applicableStandardsCount]);

  // Modals state
  const [selectedDocForDetail, setSelectedDocForDetail] = useState<ControlledDocument | null>(null);
  const [selectedDocForVersionHistory, setSelectedDocForVersionHistory] = useState<ControlledDocument | null>(null);
  const [selectedDocForNewVersion, setSelectedDocForNewVersion] = useState<ControlledDocument | null>(null);
  const [selectedDocForRetentionEdit, setSelectedDocForRetentionEdit] = useState<ControlledDocument | null>(null);
  const [isExternalDocModalOpen, setIsExternalDocModalOpen] = useState(false);
  const [isApproveProcedureModalOpen, setIsApproveProcedureModalOpen] = useState(false);
  const [isPrintProcedureView, setIsPrintProcedureView] = useState(false);
  const [isPrintMasterListView, setIsPrintMasterListView] = useState(false);

  // Retention & Custody Configuration Form State
  const [retentionEditYears, setRetentionEditYears] = useState<number>(20);
  const [retentionEditBasis, setRetentionEditBasis] = useState<string>('');
  const [retentionEditSupport, setRetentionEditSupport] = useState<ControlledDocument['storageSupport']>('DIGITAL_CLOUD');
  const [retentionEditLocation, setRetentionEditLocation] = useState<string>('');
  const [retentionEditCustodian, setRetentionEditCustodian] = useState<string>('');
  const [retentionEditConfidentiality, setRetentionEditConfidentiality] = useState<ControlledDocument['confidentiality']>('INTERNO');
  const [retentionEditDisposition, setRetentionEditDisposition] = useState<string>('CONSERVACION_TOTAL');
  const [retentionEditRationale, setRetentionEditRationale] = useState<string>('');

  // New Version Form State
  const [newVersionSummary, setNewVersionSummary] = useState('');
  const [newVersionApprover, setNewVersionApprover] = useState(defaultLegalRep);

  // External Doc Form State
  const [extTitle, setExtTitle] = useState('');
  const [extDescription, setExtDescription] = useState('');
  const [extSystem, setExtSystem] = useState<ControlledDocument['system']>('SGSST');
  const [extProcessId, setExtProcessId] = useState('GEN');
  const [extTypeId, setExtTypeId] = useState('RG');
  const [extSource, setExtSource] = useState('');
  const [extIssueDate, setExtIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [extCode, setExtCode] = useState('');
  const [extResponsible, setExtResponsible] = useState('Líder SG-SST');
  const [extRetentionYears, setExtRetentionYears] = useState(5);
  const [extRetentionBasis, setExtRetentionBasis] = useState('Registro externo de cumplimiento legal y operativo');
  const [extConfidentiality, setExtConfidentiality] = useState<ControlledDocument['confidentiality']>('INTERNO');
  const [extLocation, setExtLocation] = useState('Repositorio Central AGAE (Nube Segura)');

  // Procedure Editing State
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionContent, setEditingSectionContent] = useState('');

  // Approval Form State
  const [approvalName, setApprovalName] = useState(defaultLegalRep);
  const [approvalRole, setApprovalRole] = useState('Representante Legal / Gerente General');

  // New Type / Process catalog form states
  const [newTypePrefix, setNewTypePrefix] = useState('');
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeDesc, setNewTypeDesc] = useState('');

  const [newProcessCode, setNewProcessCode] = useState('');
  const [newProcessName, setNewProcessName] = useState('');
  const [newProcessDesc, setNewProcessDesc] = useState('');

  // Simulator State
  const [simType, setSimType] = useState('PR');
  const [simSystem, setSimSystem] = useState<'SGSST' | 'AMBIENTAL' | 'PESV' | 'CALIDAD' | 'GENERAL'>('SGSST');
  const [simProcess, setSimProcess] = useState('GEN');

  // Catalogs (con respaldo automático del catálogo ordenado)
  const typeCatalog = useMemo(() => {
    const raw = documentManagementState.typeCatalog || [];
    const byCode = new Map<string, DocumentTypeCatalogItem>();
    DEFAULT_DOCUMENT_TYPES.forEach(t => byCode.set(t.code, t));
    raw.forEach(t => {
      if (!byCode.has(t.code)) byCode.set(t.code, t);
    });
    return Array.from(byCode.values()).sort(
      (a, b) => (DOCUMENT_TYPE_HIERARCHY_ORDER[a.code] ?? 99) - (DOCUMENT_TYPE_HIERARCHY_ORDER[b.code] ?? 99)
    );
  }, [documentManagementState.typeCatalog]);

  const processCatalog = useMemo(() => {
    const raw = documentManagementState.processCatalog || [];
    const byCode = new Map<string, DocumentProcessCatalogItem>();
    DEFAULT_DOCUMENT_PROCESSES.forEach(p => byCode.set(p.code, p));
    raw.forEach(p => {
      if (!byCode.has(p.code)) byCode.set(p.code, p);
    });
    return Array.from(byCode.values());
  }, [documentManagementState.processCatalog]);

  // Helper maps for Catalogs
  const typeMap = useMemo(() => {
    const map = new Map<string, string>();
    typeCatalog.forEach(t => map.set(t.code, t.name));
    return map;
  }, [typeCatalog]);

  const processMap = useMemo(() => {
    const map = new Map<string, string>();
    processCatalog.forEach(p => map.set(p.code, p.name));
    return map;
  }, [processCatalog]);

  // Documentos Institucionales Consolidados, Codificados y Ordenados Jerárquicamente
  const effectiveDocuments = useMemo(() => {
    const baseCleanDocs = createCleanInstitutionalDocuments(defaultSstLeader, defaultLegalRep);
    const baseById = new Map<string, ControlledDocument>();
    const baseByCode = new Map<string, ControlledDocument>();
    baseCleanDocs.forEach(d => {
      baseById.set(d.id, d);
      baseByCode.set(d.code, d);
    });

    const sanitizePersonName = (val?: string, fallbackRole: 'LEADER' | 'REP' = 'LEADER') => {
      const fallback = fallbackRole === 'REP'
        ? (defaultLegalRep || 'Representante Legal')
        : (defaultSstLeader || 'Responsable del SG-SST');
      if (!val) return fallback;
      const demoPatterns = [
        'Marcela Rincón',
        'Fernando Ortiz',
        'Santiago Morales',
        'Carlos Mario Mendoza',
        'Juan Carlos Pérez',
        'Andrés Felipe Salazar'
      ];
      if (demoPatterns.some(p => val.includes(p))) return fallback;
      return val;
    };

    const rawDocs = Array.isArray(documentManagementState.documents) ? documentManagementState.documents : [];
    const mergedMap = new Map<string, ControlledDocument>();

    // 1. Sembrar todos los documentos institucionales base de la plataforma con su codificación estructurada
    baseCleanDocs.forEach(baseDoc => {
      mergedMap.set(baseDoc.code, { ...baseDoc });
    });

    // 2. Incorporar ediciones del usuario o documentos externos/adicionales guardados en el estado
    rawDocs.forEach(savedDoc => {
      const matchedBase = baseById.get(savedDoc.id) || baseByCode.get(savedDoc.code);
      if (matchedBase) {
        // Conservar el código estructurado oficial y fusionar cambios de versión o retención del usuario
        mergedMap.set(matchedBase.code, {
          ...matchedBase,
          currentVersion: savedDoc.currentVersion || matchedBase.currentVersion,
          versionHistory: savedDoc.versionHistory?.length ? savedDoc.versionHistory : matchedBase.versionHistory,
          retentionYears: savedDoc.retentionYears ?? matchedBase.retentionYears,
          retentionBasis: savedDoc.retentionBasis || matchedBase.retentionBasis,
          retentionLegalBasis: savedDoc.retentionLegalBasis || matchedBase.retentionLegalBasis,
          isMandatory20Years: savedDoc.isMandatory20Years ?? matchedBase.isMandatory20Years,
          storageSupport: savedDoc.storageSupport || matchedBase.storageSupport,
          physicalLocation: savedDoc.physicalLocation || matchedBase.physicalLocation,
          confidentiality: savedDoc.confidentiality || matchedBase.confidentiality,
          finalDispositionMethod: savedDoc.finalDispositionMethod || matchedBase.finalDispositionMethod,
          responsible: sanitizePersonName(savedDoc.responsible, 'LEADER'),
          responsibleRole: sanitizePersonName(savedDoc.responsibleRole, 'LEADER')
        });
      } else {
        // Documento externo o personalizado creado por la empresa
        mergedMap.set(savedDoc.code, {
          ...savedDoc,
          responsible: sanitizePersonName(savedDoc.responsible, 'LEADER'),
          responsibleRole: sanitizePersonName(savedDoc.responsibleRole, 'LEADER')
        });
      }
    });

    // 3. Incorporar automáticamente las Políticas Adicionales creadas en el Módulo 2.1.1 (PO-SGSST-GEN-002, 003, 004...)
    const extraPolicies = (policyObjectivesState?.policy?.additionalPolicies || []).filter(p => p.isActive !== false);
    let nextExtraSeq = 3;
    extraPolicies.forEach((pol, idx) => {
      const isSpaPolicy =
        pol.code === 'PO-SGSST-GEN-002' ||
        pol.code === 'POL-SPA-01' ||
        pol.id === 'pol-add-spa-01' ||
        (pol.title || '').toLowerCase().includes('alcohol') ||
        (pol.category || '').toLowerCase().includes('alcohol');

      const polCode = isSpaPolicy
        ? 'PO-SGSST-GEN-002'
        : pol.code && /^PO-[A-Z]+-[A-Z]+-\d{3}$/.test(pol.code) && pol.code !== 'PO-SGSST-GEN-001'
          ? pol.code
          : `PO-SGSST-GEN-${String(nextExtraSeq++).padStart(3, '0')}`;

      const existingBase = mergedMap.get(polCode);
      const isSigned = Boolean(pol.signedByLegalRep || policyObjectivesState?.policy?.signedByLegalRep);
      const todayIso = new Date().toISOString().split('T')[0];
      mergedMap.set(polCode, {
        ...(existingBase || {}),
        id: existingBase?.id || `doc-add-pol-${pol.id || idx}`,
        code: polCode,
        title: pol.title || existingBase?.title || `Política Organizacional Complementaria #${idx + 1}`,
        description: pol.scope || existingBase?.description || 'Política adicional adoptada por la organización dentro del SG-SST.',
        system: 'SGSST',
        processCode: 'GEN',
        processId: 'GEN',
        processName: 'General y Dirección',
        typeCode: 'PO',
        documentTypeId: 'PO',
        typeName: 'Política',
        currentVersion: (pol.version || existingBase?.currentVersion || '001').padStart(3, '0'),
        status: isSigned ? 'VIGENTE' : 'EN_ELABORACION',
        originModule: '2.1.1 Política SG-SST',
        originRouteTab: 'sst',
        createdDate: pol.issuedDate || existingBase?.createdDate || todayIso,
        approvedDate: isSigned ? (pol.issuedDate || existingBase?.approvedDate || todayIso) : undefined,
        lastUpdatedDate: pol.lastRevisionDate || pol.issuedDate || existingBase?.lastUpdatedDate || todayIso,
        authorName: defaultSstLeader || 'Responsable del SG-SST',
        reviewerName: defaultSstLeader || 'Responsable del SG-SST',
        approverName: defaultLegalRep || 'Representante Legal',
        approvedBy: defaultLegalRep || 'Representante Legal',
        responsibleRole: defaultLegalRep || 'Representante Legal',
        responsible: defaultLegalRep || 'Representante Legal',
        retentionYears: 5,
        retentionLegalBasis: pol.legalReference || existingBase?.retentionLegalBasis || 'Art. 2.2.4.6.5, 2.2.4.6.6 y 2.2.4.6.12 Num. 1 del Decreto 1072 de 2015',
        retentionBasis: pol.legalReference || existingBase?.retentionBasis || 'Art. 2.2.4.6.5, 2.2.4.6.6 y 2.2.4.6.12 Num. 1 del Decreto 1072 de 2015',
        retentionStartEvent: 'FECHA_EMISION',
        isControlledDocument: true,
        isMandatory20Years: false,
        storageSupport: existingBase?.storageSupport || 'DIGITAL_CLOUD',
        physicalLocation: existingBase?.physicalLocation || 'Repositorio Central AGAE / Módulo 2.1.1 Directrices y Políticas',
        confidentiality: 'PUBLICO',
        isExternalDocument: false,
        isExternal: false,
        versionHistory: existingBase?.versionHistory || []
      });
    });

    // 3B. Sincronizar Plan Integral de Emergencias (PL-SGSST-EME-001) y Procedimiento (PR-SGSST-EME-001)
    const todayIsoSync = new Date().toISOString().split('T')[0];
    const normalizeVerNum = (v?: string) => {
      const n = String(v || '001').replace(/[^0-9]/g, '');
      return (n || '001').padStart(3, '0');
    };

    if (emergencyManagementGlobalState?.emergencyPlanDoc) {
      const ep = emergencyManagementGlobalState.emergencyPlanDoc;
      const existingPlan = mergedMap.get(ep.code);
      mergedMap.set(ep.code, {
        ...(existingPlan || {}),
        id: existingPlan?.id || 'doc-plan-emergencias-1072',
        code: ep.code,
        title: ep.title,
        description: 'Plan de Prevención, Preparación y Respuesta ante Emergencias conforme al Decreto 1072 de 2015 Art. 2.2.4.6.25.',
        system: 'SGSST',
        processCode: 'EME',
        processId: 'EME',
        processName: 'Gestión de Emergencias',
        typeCode: 'PL',
        documentTypeId: 'PL',
        typeName: 'Plan',
        currentVersion: normalizeVerNum(ep.version),
        status: ep.status === 'APROBADO' ? 'VIGENTE' : 'EN_ELABORACION',
        originModule: '5.1 Plan de Emergencias (Dec. 1072)',
        originRouteTab: 'sst',
        createdDate: existingPlan?.createdDate || todayIsoSync,
        approvedDate: ep.approvalDate || existingPlan?.approvedDate,
        lastUpdatedDate: ep.approvalDate || todayIsoSync,
        authorName: ep.preparedBy || defaultSstLeader || 'Responsable del SG-SST',
        reviewerName: ep.reviewedBy || 'Líder de Brigada / COPASST',
        approverName: ep.approvedBy || defaultLegalRep || 'Representante Legal',
        approvedBy: ep.approvedBy || defaultLegalRep || 'Representante Legal',
        responsibleRole: ep.preparedBy || defaultSstLeader || 'Responsable del SG-SST',
        responsible: ep.preparedBy || defaultSstLeader || 'Responsable del SG-SST',
        retentionYears: 20,
        retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 y Art. 2.2.4.6.13',
        retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 y Art. 2.2.4.6.13',
        retentionStartEvent: 'FECHA_EMISION',
        isControlledDocument: true,
        isMandatory20Years: true,
        storageSupport: 'DIGITAL_CLOUD',
        physicalLocation: 'Repositorio Central AGAE / Módulo 5.1 Emergencias',
        confidentiality: 'INTERNO',
        isExternalDocument: false,
        isExternal: false,
        versionHistory: (ep.versionHistory || []).map(vh => ({
          version: normalizeVerNum(vh.version),
          date: vh.savedAt,
          approvedDate: vh.savedAt,
          changesSummary: vh.reason,
          changeSummary: vh.reason,
          changedBy: vh.savedBy,
          approvedBy: ep.approvedBy || defaultLegalRep || 'Representante Legal',
          status: 'VIGENTE' as const
        }))
      });
    }

    if (emergencyManagementGlobalState?.procedure) {
      const eproc = emergencyManagementGlobalState.procedure;
      const existingEproc = mergedMap.get(eproc.code);
      const isSignedAll =
        Boolean(eproc.digitalSignatures?.employer?.signed) &&
        Boolean(eproc.digitalSignatures?.sstLeader?.signed);
      mergedMap.set(eproc.code, {
        ...(existingEproc || {}),
        id: existingEproc?.id || 'doc-proc-eme-001',
        code: eproc.code,
        title: eproc.title,
        description: existingEproc?.description || 'Procedimiento Oficial de 18 secciones para la Prevención, Preparación y Respuesta ante Emergencias.',
        system: 'SGSST',
        processCode: 'EME',
        processId: 'EME',
        processName: 'Gestión de Emergencias',
        typeCode: 'PR',
        documentTypeId: 'PR',
        typeName: 'Procedimiento',
        currentVersion: normalizeVerNum(eproc.version),
        status: isSignedAll || eproc.archivedTo20YearsRepository ? 'VIGENTE' : (existingEproc?.status || 'VIGENTE'),
        originModule: '5.1 Gestión de Emergencias',
        originRouteTab: 'sst',
        createdDate: existingEproc?.createdDate || eproc.approvalDate || todayIsoSync,
        approvedDate: eproc.approvalDate || existingEproc?.approvedDate,
        lastUpdatedDate: eproc.approvalDate || todayIsoSync,
        authorName: eproc.digitalSignatures?.sstLeader?.name || defaultSstLeader || 'Responsable del SG-SST',
        reviewerName: eproc.digitalSignatures?.copasstPresident?.name || 'COPASST',
        approverName: eproc.digitalSignatures?.employer?.name || defaultLegalRep || 'Representante Legal',
        approvedBy: eproc.digitalSignatures?.employer?.name || defaultLegalRep || 'Representante Legal',
        responsibleRole: defaultSstLeader || 'Responsable del SG-SST',
        responsible: defaultSstLeader || 'Responsable del SG-SST',
        retentionYears: 20,
        retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 y Art. 2.2.4.6.13',
        retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 y Art. 2.2.4.6.13',
        retentionStartEvent: 'FECHA_EMISION',
        isControlledDocument: true,
        isMandatory20Years: true,
        storageSupport: 'DIGITAL_CLOUD',
        physicalLocation: 'Repositorio Central AGAE / Módulo 5.1 Emergencias',
        confidentiality: 'INTERNO',
        isExternalDocument: false,
        isExternal: false,
        versionHistory: existingEproc?.versionHistory || []
      });
    }

    // 3C. Sincronizar todos los PON creados en ARMA TU PON
    (emergencyManagementGlobalState?.pons || []).forEach(pon => {
      const existingPon = mergedMap.get(pon.code);
      const isPonVigente = pon.status === 'VIGENTE' || pon.status === 'APROBADO';
      mergedMap.set(pon.code, {
        ...(existingPon || {}),
        id: existingPon?.id || `doc-pon-${pon.id}`,
        code: pon.code,
        title: pon.title,
        description: pon.objective || `Procedimiento Operativo Normalizado para ${pon.threatRef}`,
        system: 'SGSST',
        processCode: 'EME',
        processId: 'EME',
        processName: 'Gestión de Emergencias',
        typeCode: 'PR',
        documentTypeId: 'PR',
        typeName: 'Procedimiento (PON)',
        currentVersion: normalizeVerNum(pon.version),
        status: isPonVigente ? 'VIGENTE' : 'EN_ELABORACION',
        originModule: '5.1 ARMA TU PON',
        originRouteTab: 'sst',
        createdDate: pon.approvedDate || existingPon?.createdDate || todayIsoSync,
        approvedDate: isPonVigente ? (pon.approvedDate || todayIsoSync) : undefined,
        lastUpdatedDate: (pon.updatedAt || pon.approvedDate || todayIsoSync).slice(0, 10),
        authorName: pon.approvedBy || defaultSstLeader || 'Responsable del SG-SST',
        reviewerName: defaultSstLeader || 'Responsable del SG-SST',
        approverName: pon.approvedBy || defaultLegalRep || 'Representante Legal',
        approvedBy: pon.approvedBy || defaultLegalRep || 'Representante Legal',
        responsibleRole: defaultSstLeader || 'Responsable del SG-SST',
        responsible: defaultSstLeader || 'Responsable del SG-SST',
        retentionYears: 20,
        retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 6',
        retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Num. 6',
        retentionStartEvent: 'FECHA_EMISION',
        isControlledDocument: true,
        isMandatory20Years: true,
        storageSupport: 'DIGITAL_CLOUD',
        physicalLocation: 'Repositorio Central AGAE / Módulo ARMA TU PON',
        confidentiality: 'PUBLICO',
        isExternalDocument: false,
        isExternal: false,
        versionHistory: (pon.versionHistory || []).map(vh => ({
          version: normalizeVerNum(vh.version),
          date: vh.updatedAt.slice(0, 10),
          approvedDate: vh.updatedAt.slice(0, 10),
          changesSummary: vh.summary,
          changeSummary: vh.summary,
          changedBy: vh.updatedBy || defaultSstLeader || 'Profesional SST',
          approvedBy: defaultLegalRep || 'Representante Legal',
          status: 'VIGENTE' as const
        }))
      });
    });

    // 3D. Sincronizar Documentos Híbridos de COPASST / Vigía SST y CCL
    const syncHybridList = (list: any[], originModule: string, processCode: string, processName: string) => {
      (list || []).forEach(hdoc => {
        if (!hdoc?.code) return;
        const existingH = mergedMap.get(hdoc.code);
        const typePrefix = hdoc.code.split('-')[0] || 'FT';
        const isSignedOrApproved = hdoc.status === 'FIRMADO' || hdoc.status === 'APROBADO';
        mergedMap.set(hdoc.code, {
          ...(existingH || {}),
          id: existingH?.id || `doc-hyb-${hdoc.id}`,
          code: hdoc.code,
          title: hdoc.title,
          description: `Documento oficial generado en ${originModule} (Período ${hdoc.periodStart || ''} – ${hdoc.periodEnd || ''}).`,
          system: 'SGSST',
          processCode,
          processId: processCode,
          processName,
          typeCode: typePrefix === 'INF' ? 'RG' : typePrefix,
          documentTypeId: typePrefix === 'INF' ? 'RG' : typePrefix,
          typeName: typePrefix === 'INF' ? 'Informe / Registro' : 'Formato / Acta',
          currentVersion: normalizeVerNum(hdoc.version),
          status: isSignedOrApproved ? 'VIGENTE' : 'EN_ELABORACION',
          originModule,
          originRouteTab: 'sst',
          createdDate: (hdoc.createdAt || todayIsoSync).slice(0, 10),
          approvedDate: isSignedOrApproved ? (hdoc.updatedAt || todayIsoSync).slice(0, 10) : undefined,
          lastUpdatedDate: (hdoc.updatedAt || todayIsoSync).slice(0, 10),
          authorName: defaultSstLeader || 'Responsable del SG-SST',
          reviewerName: defaultSstLeader || 'Responsable del SG-SST',
          approverName: defaultLegalRep || 'Representante Legal',
          approvedBy: defaultLegalRep || 'Representante Legal',
          responsibleRole: defaultSstLeader || 'Responsable del SG-SST',
          responsible: defaultSstLeader || 'Responsable del SG-SST',
          retentionYears: 20,
          retentionLegalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 (Conservación 20 años)',
          retentionBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 (Conservación 20 años)',
          retentionStartEvent: 'FECHA_EMISION',
          isControlledDocument: true,
          isMandatory20Years: true,
          storageSupport: 'DIGITAL_CLOUD',
          physicalLocation: `Repositorio Central AGAE / ${originModule}`,
          confidentiality: processCode === 'CCL' ? 'CONFIDENCIAL' : 'INTERNO',
          isExternalDocument: false,
          isExternal: false,
          versionHistory: (hdoc.previousVersions || []).map((pv: any) => ({
            version: normalizeVerNum(pv.version),
            date: String(pv.updatedAt || todayIsoSync).slice(0, 10),
            changesSummary: pv.reason || 'Actualización documental',
            changedBy: defaultSstLeader || 'Responsable del SG-SST',
            approvedBy: defaultLegalRep || 'Representante Legal'
          }))
        });
      });
    };

    syncHybridList(copasstState?.hybridDocuments || [], '1.1.6 COPASST / Vigía SST', 'COP', 'COPASST / Vigía SST');
    syncHybridList(cclState?.hybridDocuments || [], '1.1.8 Comité de Convivencia Laboral', 'CCL', 'Comité de Convivencia Laboral');

    // 4. Sincronizar estados vivos según el diligenciamiento real de la plataforma en modo cliente limpio
    const docsList = Array.from(mergedMap.values()).map(doc => {
      // Asegurar módulo de origen exacto para FT-SGSST-MED-007
      const normalizedDoc =
        doc.code === 'FT-SGSST-MED-007'
          ? { ...doc, originModule: '3.1.4 Evaluaciones Médicas Ocupacionales', originRouteTab: 'sst' }
          : doc;

      if (!isCleanClientEnvironment) return normalizedDoc;

      if (normalizedDoc.code === 'PO-SGSST-GEN-001') {
        const isPolVigente =
          policyObjectivesState?.policy?.status === 'APROBADA_Y_FIRMADA' ||
          Boolean(policyObjectivesState?.policy?.signedByLegalRep);
        return { ...normalizedDoc, status: (isPolVigente ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'PO-SGSST-GEN-002') {
        const spaPol = (policyObjectivesState?.policy?.additionalPolicies || []).find(
          p =>
            p.code === 'PO-SGSST-GEN-002' ||
            p.code === 'POL-SPA-01' ||
            p.id === 'pol-add-spa-01' ||
            (p.title || '').toLowerCase().includes('alcohol')
        );
        const isSpaVigente =
          Boolean(spaPol?.signedByLegalRep) ||
          policyObjectivesState?.policy?.status === 'APROBADA_Y_FIRMADA' ||
          Boolean(policyObjectivesState?.policy?.signedByLegalRep);
        return { ...normalizedDoc, status: (isSpaVigente ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'PR-SGSST-GEN-001') {
        const isProcVigente = documentManagementState.procedure?.status === 'VIGENTE';
        return { ...normalizedDoc, status: (isProcVigente ? 'VIGENTE' : 'VIGENTE') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'PL-SGSST-PLA-001') {
        const hasPat = (annualWorkPlanDocument?.activities?.length || 0) > 0;
        return { ...normalizedDoc, status: (hasPat ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'PL-SGSST-PLA-002') {
        const hasBudget = Boolean(
          sstBudgetState?.status === 'APROBADO_GERENCIA' ||
          sstStandards?.some(s => s.id === 'std-1.1.3' && (s.status === 'CUMPLE' || s.status === 'EN_PROCESO'))
        );
        return { ...normalizedDoc, status: (hasBudget ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'PL-SGSST-IND-003') {
        const hasObjectives = (policyObjectivesState?.objectives?.length || 0) > 0;
        return { ...normalizedDoc, status: (hasObjectives ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'FT-SGSST-GEN-001') {
        const hasResp = Boolean(sstResponsible?.fullName && sstResponsible?.docNumber);
        return { ...normalizedDoc, status: (hasResp ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'FT-SGSST-GEN-002') {
        const hasEval = Boolean(
          initialEvaluationState?.items?.some(i => i.status === 'CUMPLE' || i.status === 'NO_CUMPLE') ||
          sstStandards?.some(s => s.id === 'std-2.1.3' && s.status === 'CUMPLE')
        );
        return { ...normalizedDoc, status: (hasEval ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      if (normalizedDoc.code === 'FT-SGSST-GEN-003') {
        const hasAcc = Boolean((accountabilityState?.reports?.length || 0) > 0);
        return { ...normalizedDoc, status: (hasAcc ? 'VIGENTE' : 'EN_ELABORACION') as ControlledDocument['status'] };
      }
      return normalizedDoc;
    });

    // 5. Filtrar documentos base según los estándares aplicables de la organización (3, 7, 21 o 60 Est.)
    const scopedDocsList =
      applicableStandardsCount >= 60 || showAll60Docs
        ? docsList
        : docsList.filter(doc => {
            if (doc.isExternal) return true;
            const reqStds = DOCUMENT_REQUIRED_STANDARDS[doc.code];
            if (!reqStds || reqStds.length === 0) return true;
            return reqStds.some(code => applicableStdCodes.has(code));
          });

    // 6. Ordenar jerárquica y lógicamente: PO -> PR -> PL -> PG -> MT -> FT -> RG y luego por consecutivo numérico
    return scopedDocsList.sort((a, b) => {
      const typeA = a.typeCode || a.documentTypeId || '';
      const typeB = b.typeCode || b.documentTypeId || '';
      const orderA = DOCUMENT_TYPE_HIERARCHY_ORDER[typeA] ?? 99;
      const orderB = DOCUMENT_TYPE_HIERARCHY_ORDER[typeB] ?? 99;
      if (orderA !== orderB) return orderA - orderB;

      const seqA = parseInt((a.code.split('-')[3] || '0'), 10) || 0;
      const seqB = parseInt((b.code.split('-')[3] || '0'), 10) || 0;
      if (seqA !== seqB) return seqA - seqB;

      return a.code.localeCompare(b.code);
    });
  }, [
    documentManagementState.documents,
    documentManagementState.procedure?.status,
    policyObjectivesState,
    sstResponsible,
    sstStandards,
    annualWorkPlanDocument,
    sstBudgetState,
    initialEvaluationState,
    accountabilityState,
    emergencyManagementGlobalState,
    copasstState,
    cclState,
    isCleanClientEnvironment,
    defaultSstLeader,
    defaultLegalRep,
    applicableStandardsCount,
    applicableStdCodes,
    showAll60Docs
  ]);

  // Contadores por nivel jerárquico documental
  const categoryCounts = useMemo(() => {
    let po = 0;
    let pr = 0;
    let plPg = 0;
    let mt = 0;
    let ftRg = 0;
    effectiveDocuments.forEach(d => {
      const t = d.typeCode || d.documentTypeId || '';
      if (t === 'PO') po++;
      else if (t === 'PR' || t === 'MN' || t === 'IN') pr++;
      else if (t === 'PL' || t === 'PG') plPg++;
      else if (t === 'MT') mt++;
      else ftRg++;
    });
    return { total: effectiveDocuments.length, po, pr, plPg, mt, ftRg };
  }, [effectiveDocuments]);

  // Filtered Documents
  const filteredDocuments = useMemo(() => {
    return effectiveDocuments.filter(doc => {
      const pCode = doc.processCode || doc.processId || '';
      const tCode = doc.typeCode || doc.documentTypeId || '';
      const is20Y = doc.retentionYears >= 20 || Boolean(doc.isMandatory20Years);

      if (categoryQuickFilter === 'PO' && tCode !== 'PO') return false;
      if (categoryQuickFilter === 'PR' && tCode !== 'PR' && tCode !== 'MN' && tCode !== 'IN') return false;
      if (categoryQuickFilter === 'PL_PG' && tCode !== 'PL' && tCode !== 'PG') return false;
      if (categoryQuickFilter === 'MT' && tCode !== 'MT') return false;
      if (categoryQuickFilter === 'FT_RG' && !['FT', 'LC', 'AC', 'IF', 'RG'].includes(tCode)) return false;

      if (systemFilter !== 'ALL' && doc.system !== systemFilter) return false;
      if (processFilter !== 'ALL' && pCode !== processFilter) return false;
      if (typeFilter !== 'ALL' && tCode !== typeFilter) return false;
      if (statusFilter !== 'ALL' && doc.status !== statusFilter) return false;
      if (retentionFilter === '20_YEARS' && !is20Y) return false;
      if (retentionFilter === 'OTHER' && is20Y) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const responsible = doc.responsible || doc.responsibleRole || '';
        const matchesCode = (doc.code || '').toLowerCase().includes(q);
        const matchesTitle = (doc.title || '').toLowerCase().includes(q);
        const matchesResp = responsible.toLowerCase().includes(q);
        const matchesProc = (processMap.get(pCode) || '').toLowerCase().includes(q);
        const matchesType = (typeMap.get(tCode) || '').toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesResp && !matchesProc && !matchesType) {
          return false;
        }
      }

      return true;
    });
  }, [effectiveDocuments, categoryQuickFilter, systemFilter, processFilter, typeFilter, statusFilter, retentionFilter, searchQuery, processMap, typeMap]);

  // Handlers
  const handleStartEditSection = (section: ProcedureSection) => {
    setEditingSectionId(section.id);
    setEditingSectionContent(section.content);
  };

  const handleSaveSection = (sectionId: string) => {
    updateControlProcedureSection(sectionId, editingSectionContent);
    setEditingSectionId(null);
  };

  const handleCancelEditSection = () => {
    setEditingSectionId(null);
    setEditingSectionContent('');
  };

  const handleCreateNewVersion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocForNewVersion) return;
    if (!newVersionSummary.trim()) {
      showNotification('Debe ingresar el motivo o resumen del cambio de versión', 'warning');
      return;
    }
    createNewDocumentVersion(selectedDocForNewVersion.id, newVersionSummary, newVersionApprover);
    setSelectedDocForNewVersion(null);
    setNewVersionSummary('');
  };

  const handleCreateExternalDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extTitle.trim()) {
      showNotification('Debe ingresar el título del documento externo', 'warning');
      return;
    }
    addExternalDocument({
      title: extTitle,
      description: extDescription,
      system: extSystem,
      processId: extProcessId,
      documentTypeId: extTypeId,
      responsible: extResponsible,
      externalSource: extSource || 'Entidad Externa / Tercero',
      externalIssueDate: extIssueDate,
      externalCode: extCode || undefined,
      retentionYears: extRetentionYears,
      retentionBasis: extRetentionBasis,
      confidentiality: extConfidentiality,
      physicalLocation: extLocation
    });
    setIsExternalDocModalOpen(false);
    setExtTitle('');
    setExtDescription('');
    setExtSource('');
    setExtCode('');
  };

  const handleApproveProcedure = () => {
    approveDocumentControlProcedure(approvalName, approvalRole);
    setIsApproveProcedureModalOpen(false);
  };

  const handleAddType = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPrefix = newTypePrefix.trim().toUpperCase();
    if (!cleanPrefix || !newTypeName.trim()) return;
    addDocumentTypeCatalog({
      id: `type-${cleanPrefix}`,
      code: cleanPrefix,
      prefix: cleanPrefix,
      name: newTypeName.trim(),
      description: newTypeDesc.trim(),
      isActive: true
    });
    setNewTypePrefix('');
    setNewTypeName('');
    setNewTypeDesc('');
  };

  const handleAddProcess = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newProcessCode.trim().toUpperCase();
    if (!cleanCode || !newProcessName.trim()) return;
    addDocumentProcessCatalog({
      id: `proc-${cleanCode}`,
      code: cleanCode,
      name: newProcessName.trim(),
      description: newProcessDesc.trim(),
      isActive: true
    });
    setNewProcessCode('');
    setNewProcessName('');
    setNewProcessDesc('');
  };

  // Exportar Listado Maestro a Excel (.xlsx) con encabezado, fórmulas y firmas
  const handleExportCSV = async () => {
    try {
      await exportMasterDocumentListExcel({
        documents: filteredDocuments,
        processMap,
        typeMap,
        organization,
        sstResponsible
      });
      showNotification('Listado Maestro Documental exportado en Excel (.xlsx) con encabezado, fórmulas y firmas', 'success');
    } catch (err) {
      console.error('Error exportando Listado Maestro a Excel:', err);
      showNotification('Error al generar el archivo Excel del Listado Maestro', 'warning');
    }
  };

  const handleNavigateToOrigin = (doc: ControlledDocument) => {
    // 1. Procedimiento de Control Documental o Retención Central (PR-SGSST-GEN-001)
    if (
      doc.code === 'PR-SGSST-GEN-001' ||
      doc.originModule?.includes('2.2.1') ||
      doc.originModule?.includes('Archivo y Retención') ||
      doc.originModule?.includes('Retención Documental') ||
      doc.id === 'doc-001'
    ) {
      setActiveTab('PROCEDURE');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      showNotification(`Abriendo ${doc.code}: ${doc.title}`, 'info');
      return;
    }

    const origin = (doc.originModule || '').toLowerCase();
    const code = (doc.code || '').toUpperCase();
    const tCode = (doc.typeCode || doc.documentTypeId || '').toUpperCase();
    const route = (doc.originRouteTab || '').toLowerCase();
    const title = (doc.title || '').toLowerCase();

    let targetTab = 'sst';
    let sstSub: string | undefined = undefined;
    let subView = '';
    let policyId: string | undefined = undefined;
    let label = doc.title || doc.originModule;

    // 1. Políticas del SG-SST (PO-SGSST-GEN-001, PO-SGSST-GEN-002 y Políticas Adicionales)
    if (code === 'PO-SGSST-GEN-001') {
      targetTab = 'sst';
      sstSub = 'POLICY';
      subView = 'POLICY_MAIN';
      label = 'Política Integral del SG-SST (PO-SGSST-GEN-001)';
    } else if (code === 'PO-SGSST-GEN-002' || (code.startsWith('PO-') && title.includes('alcohol'))) {
      targetTab = 'sst';
      sstSub = 'POLICY';
      subView = 'POLICY_SPA';
      label = 'Política de Prevención de Alcohol, Tabaco y Sustancias Psicoactivas (PO-SGSST-GEN-002)';
    } else if (code.startsWith('PO-') || origin.includes('2.1.1') || origin.includes('política')) {
      targetTab = 'sst';
      sstSub = 'POLICY';
      subView = 'POLICY_CUSTOM';
      policyId = doc.id.startsWith('doc-add-pol-') ? doc.id.replace('doc-add-pol-', '') : doc.code;
      label = `${doc.title} (${doc.code})`;
    }
    // 2. Plan de Objetivos e Indicadores (PL-SGSST-IND-003 / 2.1.2)
    else if (code === 'PL-SGSST-IND-003' || origin.includes('2.1.2') || origin.includes('objetivo') || code.includes('-IND-')) {
      targetTab = 'sst';
      sstSub = 'POLICY';
      subView = 'OBJECTIVES';
      label = 'Plan de Objetivos e Indicadores del SG-SST (PL-SGSST-IND-003)';
    }
    // 3. Plan Anual de Trabajo del SG-SST (PL-SGSST-PLA-001 / 2.1.4)
    else if (code === 'PL-SGSST-PLA-001' || origin.includes('2.1.4') || origin.includes('plan anual') || title.includes('plan anual de trabajo')) {
      targetTab = 'sst';
      sstSub = 'ANNUAL_PLAN';
      subView = 'ANNUAL_PLAN';
      label = 'Plan Anual de Trabajo del SG-SST (PL-SGSST-PLA-001)';
    }
    // 4. Plan de Presupuesto Anual SST (PL-SGSST-PLA-002 / 1.1.3)
    else if (code === 'PL-SGSST-PLA-002' || origin.includes('1.1.3') || origin.includes('presupuesto') || title.includes('presupuesto')) {
      targetTab = 'sst';
      sstSub = 'BUDGET';
      subView = 'BUDGET_MODAL';
      label = 'Plan de Presupuesto Anual del SG-SST (PL-SGSST-PLA-002)';
    }
    // 5. Carta Oficial de Asignación del Responsable del SG-SST (FT-SGSST-GEN-001 / 1.1.1)
    else if (code === 'FT-SGSST-GEN-001' || origin.includes('1.1.1') || origin.includes('responsable')) {
      targetTab = 'sst';
      sstSub = 'RESPONSIBLE';
      subView = 'LETTER';
      label = 'Carta Oficial de Asignación del Responsable SG-SST (FT-SGSST-GEN-001)';
    }
    // 6. Formato de Evaluación Inicial del SG-SST (FT-SGSST-GEN-002 / 2.1.3)
    else if (code === 'FT-SGSST-GEN-002' || origin.includes('2.1.3') || origin.includes('evaluación inicial')) {
      targetTab = 'sst';
      sstSub = 'EVALUATION';
      subView = 'CHECKLIST';
      label = 'Formato de Evaluación Inicial del SG-SST (FT-SGSST-GEN-002)';
    }
    // 7. Formato de Rendición de Cuentas Anual (FT-SGSST-GEN-003 / 2.3.1)
    else if (code === 'FT-SGSST-GEN-003' || origin.includes('2.3.1') || origin.includes('rendición') || code.includes('-REN-')) {
      targetTab = 'sst';
      sstSub = 'ACCOUNTABILITY';
      subView = 'INDIVIDUAL_REVIEWS';
      label = 'Formato de Rendición de Cuentas Anual (FT-SGSST-GEN-003)';
    }
    // 8. Actas de Conformación y Reuniones COPASST / Vigía (FT-SGSST-COP-004 / 1.1.6)
    else if (code === 'FT-SGSST-COP-004' || origin.includes('1.1.6') || origin.includes('copasst') || code.includes('-COP-')) {
      targetTab = 'sst';
      sstSub = 'COMMITTEES';
      subView = 'CONFORMATION';
      label = 'Actas de Conformación y Reuniones del COPASST / Vigía (FT-SGSST-COP-004)';
    }
    // 9. Actas de Constitución y Reuniones CCL (FT-SGSST-CCL-005 / 1.1.8)
    else if (code === 'FT-SGSST-CCL-005' || origin.includes('1.1.8') || origin.includes('convivencia') || origin.includes('ccl') || code.includes('-CCL-')) {
      targetTab = 'sst';
      sstSub = 'CCL';
      subView = 'CONFORMATION';
      label = 'Actas de Constitución y Reuniones del CCL (FT-SGSST-CCL-005)';
    }
    // 10. Requisitos Legales: Procedimiento (PR-SGSST-LEG-002) vs Matriz Legal (MT-SGSST-LEG-001)
    else if (code === 'PR-SGSST-LEG-002' || ((origin.includes('2.4.1') || code.includes('-LEG-')) && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'LEGAL_MATRIX';
      subView = 'PROCEDURE';
      label = 'Procedimiento de Requisitos Legales (PR-SGSST-LEG-002)';
    } else if (code === 'MT-SGSST-LEG-001' || origin.includes('2.4.1') || origin.includes('legal') || code.includes('-LEG-')) {
      targetTab = 'sst';
      sstSub = 'LEGAL_MATRIX';
      subView = 'MATRIX';
      label = 'Matriz de Requisitos Legales (MT-SGSST-LEG-001)';
    }
    // 11. Comunicación, Participación y Reporte SST: Procedimiento (PR-SGSST-COM-003) vs Matriz/Reportes
    else if (code === 'PR-SGSST-COM-003' || ((origin.includes('2.5.1') || code.includes('-COM-')) && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'COMMUNICATION';
      subView = 'PROCEDURE';
      label = 'Procedimiento de Comunicación y Participación SST (PR-SGSST-COM-003)';
    } else if (origin.includes('2.5.1') || origin.includes('comunicación') || code.includes('-COM-')) {
      targetTab = 'sst';
      sstSub = 'COMMUNICATION';
      subView = 'MATRIX';
      label = 'Matriz y Canales de Comunicación SST (2.5.1)';
    }
    // 12. Adquisiciones, Compras y Contratistas: Procedimiento (PR-SGSST-PRO-004) vs Módulo
    else if (code === 'PR-SGSST-PRO-004' || code === 'PR-SGSST-ADQ-001' || ((origin.includes('2.6') || origin.includes('2.7') || code.includes('-PRO-')) && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'PROCUREMENT';
      subView = 'PROCEDURE';
      label = 'Procedimiento de Compras, Proveedores y Contratistas (PR-SGSST-PRO-004)';
    } else if (origin.includes('2.6') || origin.includes('2.7') || origin.includes('compras') || origin.includes('proveedores') || code.includes('-PRO-')) {
      targetTab = 'sst';
      sstSub = 'PROCUREMENT';
      subView = 'REQUISITIONS';
      label = '2.6 y 2.7 Gestión de Compras y Contratistas';
    }
    // 13. Gestión del Cambio: Procedimiento (PR-SGSST-CAM-005) vs Bandeja de Cambios
    else if (code === 'PR-SGSST-CAM-005' || ((origin.includes('2.8.1') || code.includes('-CAM-')) && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'CHANGE_MANAGEMENT';
      subView = 'PROCEDURE';
      label = 'Procedimiento para la Gestión del Cambio (PR-SGSST-CAM-005)';
    } else if (origin.includes('2.8.1') || origin.includes('cambio') || code.includes('-CAM-')) {
      targetTab = 'sst';
      sstSub = 'CHANGE_MANAGEMENT';
      subView = 'TRAY';
      label = '2.8.1 Gestión del Cambio en SST';
    }
    // 14. Medicina del Trabajo: Procedimiento (PR-SGSST-MED-006) vs Consolidado de Evaluaciones Médicas (FT-SGSST-MED-007)
    else if (code === 'PR-SGSST-MED-006' || (code.includes('-MED-') && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'HEALTH';
      subView = 'PROCEDURE';
      label = 'Procedimiento de Evaluaciones Médicas Ocupacionales (PR-SGSST-MED-006)';
    } else if (code === 'FT-SGSST-MED-007' || origin.includes('3.1') || origin.includes('evaluaciones médicas')) {
      targetTab = 'sst';
      sstSub = 'HEALTH';
      subView = 'EXAMS';
      label = 'Consolidado de Evaluaciones Médicas Ocupacionales (FT-SGSST-MED-007)';
    }
    // 15. Investigación de ATEL: Procedimiento (PR-SGSST-ACC-007) vs Dossier de Investigación
    else if (code === 'PR-SGSST-ACC-007' || ((origin.includes('3.2') || code.includes('-ACC-') || code.includes('-ATE-')) && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'ATEL';
      subView = 'PROCEDURE';
      label = 'Procedimiento de Reporte e Investigación de ATEL (PR-SGSST-ACC-007)';
    } else if (origin.includes('3.2') || origin.includes('atel') || origin.includes('accidente') || code.includes('-ACC-') || code.includes('-ATE-')) {
      targetTab = 'sst';
      sstSub = 'ATEL';
      subView = 'INVESTIGATION_DOSSIER';
      label = '3.2 Investigación de Incidentes, Accidentes y Enfermedad Laboral';
    }
    // 16. Vigilancia Epidemiológica: Programa/Procedimiento (PG-SGSST-PVE-002)
    else if (code === 'PG-SGSST-PVE-002' || origin.includes('3.3') || origin.includes('vigilancia') || origin.includes('epidemiolog') || code.includes('-PVE-') || code.includes('-EPI-')) {
      targetTab = 'sst';
      sstSub = 'EPIDEMIOLOGY';
      subView = tCode === 'PG' || tCode === 'PR' ? 'PROCEDURE' : 'DASHBOARD';
      label = 'Programa de Vigilancia Epidemiológica y Ausentismo (PG-SGSST-PVE-002)';
    }
    // 17. Peligros y Riesgos GTC 45: Procedimiento (PR-SGSST-PEL-008) vs Matriz IPEVR (MT-SGSST-PEL-002)
    else if (code === 'PR-SGSST-PEL-008' || ((origin.includes('4.1') || code.includes('-PEL-')) && tCode === 'PR')) {
      targetTab = 'riesgos';
      sstSub = undefined;
      subView = 'PROCEDURE';
      label = 'Procedimiento Metodológico GTC 45 (PR-SGSST-PEL-008)';
    } else if (code === 'MT-SGSST-PEL-002' || origin.includes('4.1.1') || origin.includes('4.1.2') || origin.includes('peligro') || origin.includes('gtc 45') || origin.includes('gtc45') || code.includes('-PEL-') || route === 'hazards') {
      targetTab = 'riesgos';
      sstSub = undefined;
      subView = 'MATRIX';
      label = 'Matriz de Identificación de Peligros y Valoración de Riesgos GTC 45 (MT-SGSST-PEL-002)';
    }
    // 18. Plan de Emergencias (PL-SGSST-EME-004 / 5.1.1)
    else if (code === 'PL-SGSST-EME-004' || origin.includes('5.1') || origin.includes('emergencia') || code.includes('-EME-')) {
      targetTab = 'sst';
      sstSub = 'EMERGENCY';
      subView = 'procedure';
      label = 'Plan de Prevención, Preparación y Respuesta ante Emergencias (PL-SGSST-EME-004)';
    }
    // 19. Auditoría Anual y Revisión por la Alta Dirección (PR-SGSST-AUD-009 / 6.1.2)
    else if (code === 'PR-SGSST-AUD-009' || origin.includes('6.1') || origin.includes('auditor') || code.includes('-AUD-') || code.includes('-REV-')) {
      targetTab = 'sst';
      sstSub = 'VERIFICATION';
      subView = tCode === 'PR' ? 'procedure' : 'audit';
      label = 'Procedimiento de Auditoría Anual y Revisión por la Alta Dirección (PR-SGSST-AUD-009)';
    }
    // 20. Mejoramiento Continuo y ACPM: Procedimiento (PR-SGSST-MEJ-010) vs Formato Matriz de ACPM (FT-SGSST-MEJ-010)
    else if (code === 'PR-SGSST-MEJ-010' || ((origin.includes('7.1') || code.includes('-MEJ-')) && tCode === 'PR')) {
      targetTab = 'sst';
      sstSub = 'IMPROVEMENT';
      subView = 'PROCEDURE_18_SEC';
      label = 'Procedimiento de Acciones Preventivas, Correctivas y de Mejora (PR-SGSST-MEJ-010)';
    } else if (code === 'FT-SGSST-MEJ-010' || origin.includes('7.1') || origin.includes('acpm') || origin.includes('mejora') || code.includes('-MEJ-') || code.includes('-ACP-') || route === 'acpm') {
      targetTab = 'acpm';
      sstSub = undefined;
      subView = 'MATRIX';
      label = 'Matriz de ACPM (FT-SGSST-MEJ-010)';
    }
    // 21. Capacitación: Programa Anual (PG-SGSST-CAP-001) vs Formato de Asistencia e Inducción (FT-SGSST-CAP-006)
    else if (code === 'FT-SGSST-CAP-006' || (code.includes('-CAP-') && tCode === 'FT')) {
      targetTab = 'capacitacion';
      sstSub = undefined;
      subView = 'ATTENDANCE_FORMAT';
      label = 'Formato de Registro de Asistencia, Inducción y Certificación (FT-SGSST-CAP-006)';
    } else if (code === 'PG-SGSST-CAP-001' || origin.includes('1.2') || origin.includes('capacitación') || origin.includes('aula') || code.includes('-CAP-')) {
      targetTab = 'capacitacion';
      sstSub = undefined;
      subView = 'PROGRAM';
      label = 'Programa Anual de Capacitación en SST (PG-SGSST-CAP-001)';
    }
    // 22. Formato de Entrega y Dotación de EPP (FT-SGSST-EPP-008) y Expediente Digital de Trabajadores
    else if (code === 'FT-SGSST-EPP-008' || code.includes('-EPP-') || origin.includes('epp')) {
      targetTab = 'trabajadores';
      sstSub = undefined;
      subView = 'EPP_DELIVERY_FORMAT';
      label = 'Formato de Entrega, Reposición y Dotación de EPP (FT-SGSST-EPP-008)';
    } else if (origin.includes('trabajador') || route === 'workers') {
      targetTab = 'trabajadores';
      sstSub = undefined;
      subView = 'SST_DOSSIER';
      label = 'Expediente Digital de Trabajadores';
    }
    // 23. Formato Lista de Chequeo de Inspecciones (FT-SGSST-INS-009)
    else if (code === 'FT-SGSST-INS-009' || origin.includes('4.1.4') || origin.includes('4.2.4') || origin.includes('inspección') || code.includes('-INS-') || route === 'inspections') {
      targetTab = 'inspecciones';
      sstSub = undefined;
      subView = 'TEMPLATES';
      label = 'Formatos y Listas de Chequeo de Inspecciones de Seguridad (FT-SGSST-INS-009)';
    }
    // 24. Otros sistemas (PESV, Ambiental, ISO)
    else if ((doc.system as string) === 'PESV' || origin.includes('pesv') || origin.includes('vial')) {
      targetTab = 'pesv';
      label = 'Seguridad Vial (PESV)';
    } else if ((doc.system as string) === 'AMBIENTAL' || origin.includes('ambiental')) {
      targetTab = 'ambiental';
      label = 'Gestión Ambiental';
    } else if ((doc.system as string) === 'ISO' || origin.includes('iso')) {
      targetTab = 'iso';
      label = 'Sistemas ISO';
    } else if (origin.includes('documentos') || doc.isExternalDocument) {
      setSelectedDocForDetail(doc);
      return;
    } else if (route) {
      targetTab = route;
    }

    const deeplinkPayload = {
      code,
      id: doc.id,
      title: doc.title,
      typeCode: tCode,
      originModule: doc.originModule,
      targetTab,
      sstSub,
      subView,
      policyId,
      ts: Date.now()
    };

    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('agae_doc_deeplink', JSON.stringify(deeplinkPayload));
        if (sstSub) {
          sessionStorage.setItem('agae_sst_target_subtab', sstSub);
        }
        window.dispatchEvent(new CustomEvent('agae-doc-deeplink', { detail: deeplinkPayload }));
      } catch {
        // ignore storage errors
      }
    }

    // Ejecutar navegación preservando contexto
    if (onNavigateToModule) {
      onNavigateToModule(targetTab, sstSub);
    } else {
      if (sstSub) {
        setSstTargetSubTab?.(sstSub);
        setGlobalActiveTab?.('sst');
      } else if (targetTab) {
        setGlobalActiveTab?.(targetTab);
      }
    }

    showNotification(`Abriendo ${label}`, 'info');
  };

  const handleOpenRetentionModal = (doc: ControlledDocument) => {
    setSelectedDocForRetentionEdit(doc);
    setRetentionEditYears(doc.retentionYears || 20);
    setRetentionEditBasis(doc.retentionBasis || doc.retentionLegalBasis || 'Art. 2.2.4.6.13 del Decreto 1072 de 2015');
    setRetentionEditSupport(doc.storageSupport || 'DIGITAL_CLOUD');
    setRetentionEditLocation(doc.physicalLocation || 'Repositorio Central Digital AGAE / Servidor Cifrado');
    setRetentionEditCustodian(doc.responsible || doc.responsibleRole || 'Líder SG-SST');
    setRetentionEditConfidentiality(doc.confidentiality || 'INTERNO');
    setRetentionEditDisposition(doc.finalDispositionMethod || 'CONSERVACION_TOTAL');
    setRetentionEditRationale('');
  };

  const handleSaveRetentionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocForRetentionEdit) return;
    if (!retentionEditRationale.trim()) {
      showNotification('Para garantizar la integridad y auditoría del estándar, ingresa el motivo o justificación técnica del ajuste.', 'warning');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const prevNotes = selectedDocForRetentionEdit.notes || '';
    const updatedNotes = `${prevNotes} [Control Conservación ${todayStr}]: Ajuste a ${retentionEditYears} años (${retentionEditDisposition}). Motivo: ${retentionEditRationale.trim()}`.trim();

    updateControlledDocument(selectedDocForRetentionEdit.id, {
      retentionYears: retentionEditYears,
      retentionBasis: retentionEditBasis,
      retentionLegalBasis: retentionEditBasis,
      isMandatory20Years: retentionEditYears >= 20,
      storageSupport: retentionEditSupport,
      physicalLocation: retentionEditLocation,
      responsible: retentionEditCustodian,
      responsibleRole: retentionEditCustodian,
      confidentiality: retentionEditConfidentiality,
      finalDispositionMethod: retentionEditDisposition as any,
      notes: updatedNotes
    });

    showNotification(`Parámetros de retención y custodia actualizados para ${selectedDocForRetentionEdit.code}`, 'success');
    setSelectedDocForRetentionEdit(null);
  };

  const metrics = useMemo(
    () => calculateDocumentMetrics(effectiveDocuments),
    [effectiveDocuments]
  );

  return (
    <div className="space-y-6">
      {/* HEADER PRINCIPAL O BARRA DE SUBPESTAÑAS LIGERA */}
      {hideHeader ? (
        <div className="bg-white rounded-xl p-2.5 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveTab('REPOSITORY')}
              className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'REPOSITORY'
                ? 'bg-slate-900 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <FolderArchive className="w-4 h-4 text-indigo-500" />
              <span>Listado Maestro ({effectiveDocuments.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('PROCEDURE')}
              className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'PROCEDURE'
                ? 'bg-slate-900 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <FileText className="w-4 h-4 text-blue-500" />
              <span>Procedimiento de Control (PR-SGSST-GEN-001)</span>
            </button>

            <button
              onClick={() => setActiveTab('CODING')}
              className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'CODING'
                ? 'bg-slate-900 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <Tag className="w-4 h-4 text-purple-500" />
              <span>Codificación & Catálogos</span>
            </button>

            <button
              onClick={() => setActiveTab('RETENTION')}
              className={`px-3.5 py-2 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'RETENTION'
                ? 'bg-slate-900 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Matriz de Retención (20 Años)</span>
            </button>
          </div>

          {documentManagementState.procedure.status !== 'VIGENTE' && (
            <div className="flex items-center gap-2 pr-1">
              <button
                onClick={() => setIsApproveProcedureModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Aprobar Procedimiento</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="p-3 rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs shrink-0">
                <FolderArchive className="w-7 h-7" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-black text-slate-900 tracking-tight">
                    Listado Maestro de Documentos
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 uppercase tracking-wide">
                    Estándar 2.2.1 • Res. 0312 de 2019
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    Dec. 1072 de 2015 Arts. 2.2.4.6.12 y 2.2.4.6.13
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    {documentManagementState.procedure.status === 'VIGENTE' ? 'Procedimiento Vigente' : 'En Elaboración'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 max-w-4xl leading-relaxed">
                  Control y archivo documental del SG-SST, codificación sistemática, listado maestro y garantía de retención y custodia mínima a 20 años.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {documentManagementState.procedure.status !== 'VIGENTE' ? (
                <button
                  onClick={() => setIsApproveProcedureModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Aprobar Procedimiento</span>
                </button>
              ) : (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Formalizado (PR-SGSST-GEN-001)</span>
                </div>
              )}
            </div>
          </div>

          {/* NAVIGATION SUBTABS */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('REPOSITORY')}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'REPOSITORY'
                ? 'bg-indigo-700 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>Listado Maestro ({effectiveDocuments.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('PROCEDURE')}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'PROCEDURE'
                ? 'bg-indigo-700 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Procedimiento de Control (PR-SGSST-GEN-001)</span>
            </button>

            <button
              onClick={() => setActiveTab('CODING')}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'CODING'
                ? 'bg-indigo-700 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Configuración de Codificación</span>
            </button>

            <button
              onClick={() => setActiveTab('RETENTION')}
              className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-2 ${activeTab === 'RETENTION'
                ? 'bg-indigo-700 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Matriz de Retención Legal (20 Años)</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 1: REPOSITORIO & LISTADO MAESTRO DOCUMENTAL */}
      {/* ============================================================== */}
      {activeTab === 'REPOSITORY' && (
        <div className="space-y-6">
          {/* KPI CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Documentos</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{metrics.totalDocuments}</div>
              <span className="text-[10px] text-slate-500">Series activas en sistema</span>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 shadow-sm">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Vigentes</span>
              <div className="text-2xl font-black text-emerald-950 mt-1">{metrics.activeDocuments}</div>
              <span className="text-[10px] text-emerald-700 font-semibold">Uso operativo autorizado</span>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 shadow-sm">
              <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">En Elaboración</span>
              <div className="text-2xl font-black text-amber-950 mt-1">{metrics.draftDocuments ?? 0}</div>
              <span className="text-[10px] text-amber-700">Pendiente diligenciar o firmar</span>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200/80 shadow-sm">
              <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">Retención 20 Años</span>
              <div className="text-2xl font-black text-indigo-950 mt-1">{metrics.mandatory20YearsCount ?? 0}</div>
              <span className="text-[10px] text-indigo-700 font-semibold">Art. 2.2.4.6.13 Dec 1072</span>
            </div>

            <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200/80 shadow-sm">
              <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">Origen Externo</span>
              <div className="text-2xl font-black text-purple-950 mt-1">{metrics.externalDocuments}</div>
              <span className="text-[10px] text-purple-700">Normas, guías y ARL</span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 shadow-sm">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Obsoletos / Historial</span>
              <div className="text-2xl font-black text-slate-800 mt-1">{metrics.obsoleteDocuments}</div>
              <span className="text-[10px] text-slate-500">Trazabilidad inmutable</span>
            </div>
          </div>

          {/* ACTION BAR: SEARCH, FILTERS & BUTTONS */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Buscar por código (ej: PO-SGSST-GEN-001, PR-SGSST-GEN-001), título o tipo..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {applicableStandardsCount < 60 && (
                  <button
                    type="button"
                    onClick={() => setShowAll60Docs(prev => !prev)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                      showAll60Docs
                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                        : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                    }`}
                    title="Alternar entre documentos requeridos para tus estándares aplicables y el catálogo completo de 60 estándares"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                      {showAll60Docs
                        ? `Mostrando catálogo completo (Volver a ${applicableStandardsCount} Est.)`
                        : `Alcance: ${applicableStandardsCount} Est. (${effectiveDocuments.length} docs)`}
                    </span>
                  </button>
                )}

                <button
                  onClick={() => setIsExternalDocModalOpen(true)}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Incorporar Documento Externo</span>
                </button>

                <button
                  onClick={handleExportCSV}
                  className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs transition-colors flex items-center gap-1.5"
                  title="Descargar Listado Maestro de Documentos en Excel (.xlsx) con encabezado, fórmulas y firmas"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Descargar Excel (.xlsx)</span>
                </button>

                <button
                  onClick={() => setIsPrintMasterListView(true)}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Listado Maestro PDF</span>
                </button>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Sistema</label>
                <select
                  value={systemFilter}
                  onChange={(e) => setSystemFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="ALL">Todos los Sistemas</option>
                  <option value="SGSST">SG-SST (Seguridad y Salud)</option>
                  <option value="AMBIENTAL">Gestión Ambiental</option>
                  <option value="PESV">Seguridad Vial (PESV)</option>
                  <option value="CALIDAD">Gestión de Calidad</option>
                  <option value="GENERAL">General Organización</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Proceso</label>
                <select
                  value={processFilter}
                  onChange={(e) => setProcessFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="ALL">Todos los Procesos ({processCatalog.length})</option>
                  {processCatalog.map(p => (
                    <option key={p.code} value={p.code}>{p.code} - {p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Tipo Documental</label>
                <select
                  value={typeFilter}
                  onChange={(e) => { setTypeFilter(e.target.value); setCategoryQuickFilter('ALL'); }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="ALL">Todos los Tipos ({typeCatalog.length})</option>
                  {typeCatalog.map(t => (
                    <option key={t.code} value={t.code}>{t.code} - {t.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Estado</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="ALL">Todos los Estados</option>
                  <option value="VIGENTE">Vigente</option>
                  <option value="EN_ELABORACION">En Elaboración</option>
                  <option value="PENDIENTE_REVISION">Pendiente Revisión</option>
                  <option value="PENDIENTE_APROBACION">Pendiente Aprobación</option>
                  <option value="OBSOLETO">Obsoleto</option>
                  <option value="ARCHIVADO">Archivado</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Criterio Retención</label>
                <select
                  value={retentionFilter}
                  onChange={(e) => setRetentionFilter(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs text-slate-800"
                >
                  <option value="ALL">Cualquier Retención</option>
                  <option value="20_YEARS">⭐ Obligatorio 20 Años (Art. 2.2.4.6.13)</option>
                  <option value="OTHER">Otras Retenciones (1 - 5 años)</option>
                </select>
              </div>
            </div>
          </div>

          {/* MASTER DOCUMENT LIST TABLE */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Listado Maestro de Documentos y Registros Controlados</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Total de registros encontrados: <strong>{filteredDocuments.length}</strong> de {effectiveDocuments.length}
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500">
                Corte: {new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                  <tr>
                    <th className="p-3">Código Documental</th>
                    <th className="p-3">Nombre del Documento</th>
                    <th className="p-3">Sistema / Proceso</th>
                    <th className="p-3">Tipo Documental</th>
                    <th className="p-3">Módulo de Origen</th>
                    <th className="p-3">Versión</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Custodia & Retención</th>
                    <th className="p-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDocuments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500">
                        No se encontraron documentos que coincidan con los filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredDocuments.map(doc => {
                      const pCode = doc.processCode || doc.processId || '';
                      const tCode = doc.typeCode || doc.documentTypeId || '';
                      const is20Years = doc.retentionYears >= 20 || Boolean(doc.isMandatory20Years);
                      const isExt = Boolean(doc.isExternalDocument || doc.isExternal);
                      const resp = doc.responsible || doc.responsibleRole || 'Líder SG-SST';

                      const statusColor =
                        doc.status === 'VIGENTE' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                          doc.status === 'EN_ELABORACION' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                            doc.status === 'OBSOLETO' ? 'bg-slate-100 text-slate-600 border-slate-200' :
                              'bg-blue-50 text-blue-800 border-blue-200';

                      const typeBadgeClass =
                        tCode === 'PO' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                          tCode === 'PR' || tCode === 'MN' || tCode === 'IN' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                            tCode === 'PL' || tCode === 'PG' ? 'bg-violet-50 text-violet-800 border-violet-200' :
                              tCode === 'MT' ? 'bg-teal-50 text-teal-800 border-teal-200' :
                                'bg-amber-50 text-amber-900 border-amber-200';

                      return (
                        <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleNavigateToOrigin(doc)}
                              className={`px-2 py-1 rounded border ${typeBadgeClass} hover:opacity-85 transition-opacity cursor-pointer`}
                              title={`Abrir documento ${doc.code}`}
                            >
                              {doc.code}
                            </button>
                            {isExt && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                Externo
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-semibold text-slate-900 max-w-xs">
                            <button
                              type="button"
                              onClick={() => handleNavigateToOrigin(doc)}
                              className="text-left hover:text-indigo-700 transition-colors cursor-pointer line-clamp-2"
                              title={`Ir directamente a ${doc.title}`}
                            >
                              {doc.title}
                            </button>
                            <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                              Responsable: {resp}
                            </div>
                          </td>
                          <td className="p-3 text-slate-700 whitespace-nowrap">
                            <span className="font-semibold block text-[11px]">{doc.system}</span>
                            <span className="text-[10px] text-slate-500">{processMap.get(pCode) || pCode}</span>
                          </td>
                          <td className="p-3 text-slate-700 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${typeBadgeClass}`}>
                              <span>{typeMap.get(tCode) || tCode}</span>
                              <span className="font-mono opacity-80">[{tCode}]</span>
                            </span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleNavigateToOrigin(doc)}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                              title={`Abrir módulo o registro de origen (${doc.originModule})`}
                            >
                              <span>{doc.originModule}</span>
                              <ExternalLink className="w-3 h-3 text-indigo-500 shrink-0" />
                            </button>
                          </td>
                          <td className="p-3 whitespace-nowrap font-mono font-bold text-slate-800">
                            v{doc.currentVersion}
                            {doc.versionHistory.length > 0 && (
                              <span className="ml-1 text-[10px] text-slate-500 font-normal" title={`${doc.versionHistory.length} versiones anteriores archivadas`}>
                                ({doc.versionHistory.length} ant.)
                              </span>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusColor}`}>
                              {doc.status === 'EN_ELABORACION' ? 'EN ELABORACIÓN' : doc.status}
                            </span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenRetentionModal(doc)}
                              className="text-left cursor-pointer hover:opacity-85 transition-opacity"
                              title="Clic para configurar plazo de retención, custodia y disposición final"
                            >
                              {is20Years ? (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1 w-fit transition-colors shadow-2xs">
                                  <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                                  <span>20 Años (Art. 2.2.4.6.13)</span>
                                  <Settings className="w-2.5 h-2.5 text-amber-500 ml-0.5" />
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1 w-fit transition-colors">
                                  <span>{doc.retentionYears} años ({doc.confidentiality})</span>
                                  <Settings className="w-2.5 h-2.5 text-slate-400 ml-0.5" />
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedDocForDetail(doc)}
                                className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                                title="Ver ficha técnica y auditoría"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedDocForVersionHistory(doc)}
                                className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                                title="Historial inmutable de versiones"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 2: PROCEDIMIENTO DE CONTROL DOCUMENTAL (PR-SGSST-GEN-001) */}
      {/* ============================================================== */}
      {activeTab === 'PROCEDURE' && (
        <div className="space-y-6">
          {/* PROCEDURE BANNER & ACTIONS */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                  {documentManagementState.procedure.code || documentManagementState.procedure.documentCode}
                </span>
                <span className="text-xs font-mono font-semibold text-slate-500">
                  Versión {documentManagementState.procedure.version}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${documentManagementState.procedure.status === 'VIGENTE'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}>
                  {documentManagementState.procedure.status}
                </span>
              </div>
              <h2 className="text-lg font-black text-slate-900 mt-1">
                {documentManagementState.procedure.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Emisión: {documentManagementState.procedure.issueDate} • Última actualización: {documentManagementState.procedure.lastUpdatedAt || documentManagementState.procedure.lastReviewDate}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsPrintProcedureView(true)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>Imprimir / Descargar PDF</span>
              </button>
            </div>
          </div>

          {/* BOX DE FIRMAS Y RESPONSABILIDADES DEL PROCEDIMIENTO */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              <span>Flujo de Elaboración, Revisión y Aprobación del Procedimiento</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* ELABORÓ */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Elaboró</span>
                <div className="font-bold text-slate-900 mt-1">
                  {sanitizeResponsible(documentManagementState.procedure.preparedBy.name, 'SST')}
                </div>
                <div className="text-[11px] text-slate-600">
                  {documentManagementState.procedure.preparedBy.role}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  Fecha: {documentManagementState.procedure.preparedBy.date}
                </div>
                <div className="mt-2 text-[10px] font-semibold text-emerald-700 bg-emerald-50 p-1.5 rounded border border-emerald-200">
                  ✓ {documentManagementState.procedure.preparedBy.signatureText || 'Revisión Técnica Cumplida'}
                </div>
              </div>

              {/* REVISÓ */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Revisó</span>
                <div className="font-bold text-slate-900 mt-1">
                  {sanitizeResponsible(documentManagementState.procedure.reviewedBy.name, 'COPASST')}
                </div>
                <div className="text-[11px] text-slate-600">
                  {documentManagementState.procedure.reviewedBy.role}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  Fecha: {documentManagementState.procedure.reviewedBy.date}
                </div>
                <div className="mt-2 text-[10px] font-semibold text-emerald-700 bg-emerald-50 p-1.5 rounded border border-emerald-200">
                  ✓ {documentManagementState.procedure.reviewedBy.signatureText || 'Revisión Paritaria Conforme'}
                </div>
              </div>

              {/* APROBÓ */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Aprobó</span>
                <div className="font-bold text-slate-900 mt-1">
                  {sanitizeResponsible(documentManagementState.procedure.approvedBy.name, 'LEGAL')}
                </div>
                <div className="text-[11px] text-slate-600">
                  {documentManagementState.procedure.approvedBy.role}
                </div>
                <div className="text-[10px] text-slate-500 mt-1">
                  Fecha: {documentManagementState.procedure.approvedBy.date}
                </div>
                <div className={`mt-2 text-[10px] font-semibold p-1.5 rounded border ${documentManagementState.procedure.status === 'VIGENTE'
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : 'text-amber-700 bg-amber-50 border-amber-200'
                  }`}>
                  {documentManagementState.procedure.status === 'VIGENTE'
                    ? `✓ ${documentManagementState.procedure.approvedBy.signatureText || 'Aprobado Formalmente'}`
                    : 'Pendiente de Aprobación por Gerencia'}
                </div>
              </div>
            </div>
          </div>

          {/* INSTRUCTION BANNER */}
          <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>
                <strong>Procedimiento 100% Editable y Adaptable:</strong> Cada una de las 19 secciones normativas puede ser editada por la organización para ajustar la metodología, prefijos y reglas específicas de su operación.
              </span>
            </div>
          </div>

          {/* 19 SECCIONES DEL PROCEDIMIENTO */}
          <div className="space-y-4">
            {documentManagementState.procedure.sections.map((section, idx) => {
              const isEditing = editingSectionId === section.id;
              const isCustom = section.isCustom || section.isCustomized;

              return (
                <div
                  key={section.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm transition-all hover:border-slate-300"
                >
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-800 text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{section.title}</h4>
                      {isCustom && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Editado por la empresa
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isEditing ? (
                        <>
                          <button
                            onClick={() => handleStartEditSection(section)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          {isCustom && (
                            <button
                              onClick={() => resetControlProcedureSectionToDefault(section.id)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 font-bold text-xs flex items-center gap-1 transition-colors"
                              title="Restablecer al texto sugerido legal"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleSaveSection(section.id)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 transition-colors shadow-sm"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Guardar</span>
                          </button>
                          <button
                            onClick={handleCancelEditSection}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                          >
                            Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section Content */}
                  {isEditing ? (
                    <div className="mt-3">
                      <textarea
                        rows={8}
                        value={editingSectionContent}
                        onChange={(e) => setEditingSectionContent(e.target.value)}
                        className="w-full p-3 rounded-xl border border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-xs font-mono text-slate-800 leading-relaxed bg-indigo-50/20"
                      />
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/50 p-3.5 rounded-xl border border-slate-100">
                      {section.content}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* CONTROL DE CAMBIOS Y VERSIONES DEL PROCEDIMIENTO */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <CompanyDocumentFooter
              version={documentManagementState.procedure.version}
              date={documentManagementState.procedure.issueDate}
              elaboratedBy={documentManagementState.procedure.preparedBy.name}
              approvedBy={documentManagementState.procedure.approvedBy.name}
              approvedDate={documentManagementState.procedure.approvedBy.date}
              defaultChangeDescription="Emisión oficial del Procedimiento de Control de Documentos y Conservación de Registros conforme a los Artículos 2.2.4.6.12 y 2.2.4.6.13 del Decreto 1072 de 2015 y Estándar 2.5.1 de la Resolución 0312 de 2019."
              className="mt-0 pt-0 border-t-0"
            />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 3: CONFIGURACIÓN DE CODIFICACIÓN & CATÁLOGOS */}
      {/* ============================================================== */}
      {activeTab === 'CODING' && (
        <div className="space-y-6">
          {/* EXPLANATORY BANNER */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-indigo-600" />
              <span>Estructura de Codificación Automática y Configurable</span>
            </h3>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
              La plataforma asigna códigos únicos inmutables bajo la regla:
              <span className="font-mono font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded mx-1 border border-indigo-200">
                [TIPO]-[SISTEMA]-[PROCESO]-[CONSECUTIVO]
              </span>.
              Los consecutivos se incrementan automáticamente por serie documental. Los códigos históricos permanecen inalterables ante revisiones o cambios de versión.
            </p>
          </div>

          {/* SIMULADOR INTERACTIVO */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-slate-50 border border-indigo-200 shadow-sm">
            <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block mb-1">
              Simulador Interactivo de Codificación
            </span>
            <h4 className="text-sm font-bold text-slate-900 mb-3">
              Pruebe cómo generará la plataforma el siguiente código
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mb-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Tipo Documental</label>
                <select
                  value={simType}
                  onChange={(e) => setSimType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                >
                  {typeCatalog.map(t => (
                    <option key={t.code} value={t.code}>{t.code} - {t.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Sistema de Gestión</label>
                <select
                  value={simSystem}
                  onChange={(e) => setSimSystem(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                >
                  <option value="SGSST">SGSST (Seguridad y Salud en el Trabajo)</option>
                  <option value="AMBIENTAL">AMBIENTAL (Gestión Ambiental)</option>
                  <option value="PESV">PESV (Seguridad Vial)</option>
                  <option value="CALIDAD">CALIDAD (Gestión de la Calidad)</option>
                  <option value="GENERAL">GENERAL (Empresa)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Proceso Relacionado</label>
                <select
                  value={simProcess}
                  onChange={(e) => setSimProcess(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                >
                  {processCatalog.map(p => (
                    <option key={p.code} value={p.code}>{p.code} - {p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Generated Code Result */}
            <div className="p-4 rounded-xl bg-white border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Próximo Código Automático de la Serie:</span>
                <span className="text-xl font-mono font-black text-indigo-900 tracking-wider">
                  {generateNextDocumentCode(simType, simSystem, simProcess, effectiveDocuments)}
                </span>
              </div>
              <div className="text-[11px] text-slate-600">
                Serie documental: <strong>{typeMap.get(simType)} [{simType}]</strong> en el proceso <strong>{processMap.get(simProcess)} [{simProcess}]</strong>.
              </div>
            </div>
          </div>

          {/* CATÁLOGO DE TIPOS DOCUMENTALES */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Catálogo de Tipos Documentales ({typeCatalog.length})</h4>
                <p className="text-[11px] text-slate-500">Prefijos utilizados para identificar la naturaleza del documento</p>
              </div>
            </div>

            {/* Add New Type Form */}
            <form onSubmit={handleAddType} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <input
                  type="text"
                  maxLength={4}
                  required
                  placeholder="Prefijo (ej: GU)"
                  value={newTypePrefix}
                  onChange={(e) => setNewTypePrefix(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  required
                  placeholder="Nombre del tipo (ej: Guía Técnica)"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full h-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Tipo</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {typeCatalog.map(t => (
                <div key={t.code} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-indigo-900 bg-indigo-100/70 px-1.5 py-0.5 rounded text-[11px]">
                      {t.code}
                    </span>
                    <span className="ml-2 font-semibold text-slate-800 text-[11px]">{t.name}</span>
                  </div>
                  {t.isSystemDefault || t.isDefault ? (
                    <span className="text-[9px] font-bold text-slate-600 bg-slate-200 px-1 py-0.5 rounded">Base</span>
                  ) : (
                    <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1 py-0.5 rounded">Empresa</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CATÁLOGO DE PROCESOS */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Catálogo de Procesos ({processCatalog.length})</h4>
                <p className="text-[11px] text-slate-500">Acrónimos de procesos y comités vinculados a la gestión documental</p>
              </div>
            </div>

            {/* Add New Process Form */}
            <form onSubmit={handleAddProcess} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <input
                  type="text"
                  maxLength={5}
                  required
                  placeholder="Código (ej: TAL)"
                  value={newProcessCode}
                  onChange={(e) => setNewProcessCode(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-mono uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <input
                  type="text"
                  required
                  placeholder="Nombre del proceso (ej: Talento Humano)"
                  value={newProcessName}
                  onChange={(e) => setNewProcessName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2"
                />
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full h-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Proceso</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {processCatalog.map(p => (
                <div key={p.code} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-slate-900 bg-slate-200 px-1.5 py-0.5 rounded text-[11px]">
                      {p.code}
                    </span>
                    <span className="ml-1.5 font-semibold text-slate-800 text-[11px] block mt-1">{p.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUBTAB 4: MATRIZ DE RETENCIÓN LEGAL (20 AÑOS - DEC. 1072) */}
      {/* ============================================================== */}
      {activeTab === 'RETENTION' && (
        <div className="space-y-6">
          {/* BANNER RETENCIÓN 20 AÑOS */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 text-white border border-amber-900/60 shadow-xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30">
                Artículo 2.2.4.6.13 del Decreto 1072 de 2015
              </span>
            </div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-amber-400" />
              <span>Conservación Obligatoria de 20 Años vs Otras Reglas de Archivo</span>
            </h2>
            <p className="text-xs text-amber-100/90 mt-1 max-w-3xl leading-relaxed">
              La normatividad colombiana <strong>NO asigna indiscriminadamente 20 años a todos los documentos</strong>. Establece taxativamente un periodo mínimo de veinte (20) años, contados a partir del momento en que cese la relación laboral del trabajador con la empresa, exclusivamente para los cinco grupos de registros descritos a continuación:
            </p>
          </div>

          {/* 5 CATEGORÍAS OBLIGATORIAS DE 20 AÑOS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-white font-bold text-[9px] rounded-bl-lg uppercase tracking-wider">
                20 Años Obligatorio
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm mb-2">
                1
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Evaluaciones Médicas Ocupacionales
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Conceptos médicos de ingreso, periódicos y retiro, pruebas complementarias y perfil sociodemográfico de la población trabajadora.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
                <strong>Base legal:</strong> Art. 2.2.4.6.13 Numeral 1 • Custodia médica confidencial.
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-white font-bold text-[9px] rounded-bl-lg uppercase tracking-wider">
                20 Años Obligatorio
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm mb-2">
                2
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Monitoreos Ambientales e Higiene
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Resultados de mediciones higiénicas de ruido, iluminación, material particulado, gases y agentes químicos o biológicos en los puestos de trabajo.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
                <strong>Base legal:</strong> Art. 2.2.4.6.13 Numeral 2 • Enfoque preventivo e histórico.
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-white font-bold text-[9px] rounded-bl-lg uppercase tracking-wider">
                20 Años Obligatorio
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm mb-2">
                3
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Capacitación, Formación y Entrenamiento
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Registros individuales y colectivos de asistencia, planes de capacitación anual, evaluaciones de eficacia y certificados de entrenamiento en SST.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
                <strong>Base legal:</strong> Art. 2.2.4.6.13 Numeral 3 • Trazabilidad de competencias.
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-white font-bold text-[9px] rounded-bl-lg uppercase tracking-wider">
                20 Años Obligatorio
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm mb-2">
                4
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Suministro de EPP y Fichas Técnicas
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Registros de entrega firmados por trabajador con fecha, referencia, reposición periódica y fichas técnicas de los elementos de protección personal.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
                <strong>Base legal:</strong> Art. 2.2.4.6.13 Numeral 4 • Evidencia probatoria legal.
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border-2 border-amber-300 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 px-2 py-0.5 bg-amber-500 text-white font-bold text-[9px] rounded-bl-lg uppercase tracking-wider">
                20 Años Obligatorio
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm mb-2">
                5
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Investigaciones de ATEL
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Investigaciones de accidentes graves y mortales, incidentes de trabajo y reportes de enfermedades laborales diagnosticadas, con planes de acción.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500">
                <strong>Base legal:</strong> Art. 2.2.4.6.13 Numeral 5 • Soporte ante ARL y MinTrabajo.
              </div>
            </div>

            {/* COMPARATIVA OTRAS REGLAS */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-300 shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-sm mb-2">
                ℹ
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Otras Reglas de Retención (1 a 5 Años)
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Las actas del COPASST y CCL se conservan por <strong>5 años</strong>. Las inspecciones operativas rutinarias y listas de chequeo preoperacionales tienen retención operativa de <strong>1 año</strong>.
              </p>
              <div className="mt-3 pt-3 border-t border-slate-200 text-[10px] text-slate-500">
                <strong>Principio:</strong> Conservación proporcional según valor probatorio y técnico.
              </div>
            </div>
          </div>

          {/* TABLA DE REGLAS DE CONSERVACIÓN */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <h4 className="text-sm font-bold text-slate-900 mb-3">
              Catálogo de Reglas y Fundamentos de Conservación Documental
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                  <tr>
                    <th className="p-3">Categoría Documental</th>
                    <th className="p-3">Periodo</th>
                    <th className="p-3">Cómputo</th>
                    <th className="p-3">Fundamento Normativo</th>
                    <th className="p-3">Custodia</th>
                    <th className="p-3">Confidencialidad</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documentManagementState.retentionRules.map(rule => (
                    <tr key={rule.id} className="hover:bg-slate-50/80">
                      <td className="p-3 font-semibold text-slate-900">{rule.categoryName || rule.category}</td>
                      <td className="p-3 font-mono font-bold whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${rule.retentionYears >= 20 ? 'bg-amber-100 text-amber-900 font-black' : 'bg-slate-100 text-slate-800'
                          }`}>
                          {rule.retentionYears} años
                        </span>
                      </td>
                      <td className="p-3 text-slate-600">{rule.retentionStartRule || rule.computationStart}</td>
                      <td className="p-3 text-slate-700 max-w-xs">{rule.legalBasis}</td>
                      <td className="p-3 text-slate-700">{rule.custodianRole || rule.custodian}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                          {rule.confidentiality}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: DETALLE Y FICHA DEL DOCUMENTO CONTROLADO */}
      {/* ============================================================== */}
      {selectedDocForDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-indigo-50 text-indigo-900 border border-indigo-200">
                  {selectedDocForDetail.code}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">{selectedDocForDetail.title}</h3>
              </div>
              <button
                onClick={() => setSelectedDocForDetail(null)}
                className="text-slate-400 hover:text-slate-700 p-1 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 block">Sistema</span>
                <span className="font-bold text-slate-900">{selectedDocForDetail.system}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 block">Proceso</span>
                <span className="font-bold text-slate-900">
                  {processMap.get(selectedDocForDetail.processCode || selectedDocForDetail.processId || '') || selectedDocForDetail.processCode}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 block">Tipo Documental</span>
                <span className="font-bold text-slate-900">
                  {typeMap.get(selectedDocForDetail.typeCode || selectedDocForDetail.documentTypeId || '') || selectedDocForDetail.typeCode}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 block">Versión Vigente</span>
                <span className="font-mono font-bold text-slate-900">v{selectedDocForDetail.currentVersion}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 block">Estado</span>
                <span className="font-bold text-emerald-700">{selectedDocForDetail.status}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 block">Periodo Retención</span>
                <span className="font-bold text-amber-900">{selectedDocForDetail.retentionYears} años</span>
              </div>
            </div>

            <div className="text-xs space-y-2">
              <div>
                <span className="font-bold text-slate-700 block">Descripción y Propósito:</span>
                <p className="text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  {selectedDocForDetail.description || selectedDocForDetail.notes || 'Documento formal de gestión de AGAE SOLUTIONS.'}
                </p>
              </div>

              <div>
                <span className="font-bold text-slate-700 block">Fundamento Legal de Retención:</span>
                <p className="text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  {selectedDocForDetail.retentionBasis || selectedDocForDetail.retentionLegalBasis}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="font-bold text-slate-700 block">Ubicación de Custodia:</span>
                  <span className="text-slate-600">{selectedDocForDetail.physicalLocation || 'Archivo Digital Central AGAE / Nube Segura'}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700 block">Nivel de Confidencialidad:</span>
                  <span className="text-slate-600">{selectedDocForDetail.confidentiality}</span>
                </div>
              </div>
            </div>

            {/* Historial de versiones */}
            <div className="pt-3 border-t border-slate-200">
              <span className="text-xs font-bold text-slate-800 block mb-2 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-indigo-600" />
                <span>Historial de Versiones Anteriores ({selectedDocForDetail.versionHistory.length})</span>
              </span>
              {selectedDocForDetail.versionHistory.length === 0 ? (
                <p className="text-[11px] text-slate-400">Esta es la versión inicial del documento (no hay versiones obsoletas).</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDocForDetail.versionHistory.map(vh => (
                    <div key={vh.version} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                      <div>
                        <span className="font-mono font-bold text-slate-700">v{vh.version}</span>
                        <span className="ml-2 text-slate-600">{vh.changeSummary}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{vh.approvedDate} • {sanitizeResponsible(vh.approvedBy, 'LEGAL')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const doc = selectedDocForDetail;
                    setSelectedDocForDetail(null);
                    setSelectedDocForVersionHistory(doc);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Consultar evolución y versiones archivadas"
                >
                  <History className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Historial de versiones</span>
                </button>
                {selectedDocForDetail.code === 'PR-SGSST-GEN-001' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDocForDetail(null);
                      setActiveTab('PROCEDURE');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-teal-200"
                  >
                    <FileText className="w-3.5 h-3.5 text-teal-600" />
                    <span>Ver 19 Secciones del Procedimiento</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const doc = selectedDocForDetail;
                    setSelectedDocForDetail(null);
                    handleOpenRetentionModal(doc);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer border border-amber-200"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Configurar Conservación</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const doc = selectedDocForDetail;
                    setSelectedDocForDetail(null);
                    handleNavigateToOrigin(doc);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <span>Ir al Módulo de Origen</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDocForDetail(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: HISTORIAL DE VERSIONES Y CONTROL DE CAMBIOS */}
      {/* ============================================================== */}
      {selectedDocForVersionHistory && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-indigo-50 text-indigo-900 border border-indigo-200">
                    {selectedDocForVersionHistory.code}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Versión Actual: v{selectedDocForVersionHistory.currentVersion} ({selectedDocForVersionHistory.status})
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Historial de Versiones & Control de Cambios
                </h3>
                <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                  {selectedDocForVersionHistory.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDocForVersionHistory(null)}
                className="text-slate-400 hover:text-slate-700 p-1 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Versión Oficial Vigente */}
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-50/80 to-teal-50/50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm text-emerald-900 bg-white px-2.5 py-0.5 rounded-md border border-emerald-300 shadow-xs">
                    v{selectedDocForVersionHistory.currentVersion}
                  </span>
                  <span className="text-xs font-bold text-emerald-900">Versión Oficial Vigente</span>
                </div>
                <span className="text-[11px] text-emerald-800 font-medium">
                  Aprobado: {selectedDocForVersionHistory.approvedDate || selectedDocForVersionHistory.lastUpdatedDate}
                </span>
              </div>
              <div className="text-xs text-slate-700 space-y-1">
                <p className="text-[11px]">
                  <strong>Aprobador Oficial:</strong> {sanitizeResponsible(selectedDocForVersionHistory.approverName, 'LEGAL')}
                </p>
                <p className="text-[11px]">
                  <strong>Elaborado por:</strong> {sanitizeResponsible(selectedDocForVersionHistory.authorName, 'SST')}
                </p>
                {selectedDocForVersionHistory.versionHistory[0]?.changeSummary && (
                  <p className="text-[11px] text-slate-600 italic bg-white/70 p-2 rounded border border-emerald-100 mt-1">
                    "{selectedDocForVersionHistory.versionHistory[0].changeSummary}"
                  </p>
                )}
              </div>
            </div>

            {/* Registro Inmutable de Versiones */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Línea Trazable de Modificaciones ({selectedDocForVersionHistory.versionHistory.length} versiones registradas)</span>
                </h4>
                <span className="text-[10px] text-slate-400">ISO 9001 / ISO 45001 Numeral 7.5</span>
              </div>

              {selectedDocForVersionHistory.versionHistory.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  Documento en versión inicial 001. No existen versiones obsoletas previas registradas.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selectedDocForVersionHistory.versionHistory.map((vh, vIdx) => {
                    const isCurrent = vh.version === selectedDocForVersionHistory.currentVersion;
                    return (
                      <div
                        key={vIdx}
                        className={`p-3 rounded-xl border text-xs transition-all ${isCurrent
                          ? 'bg-emerald-50/40 border-emerald-200 ring-1 ring-emerald-400/20'
                          : 'bg-slate-50/80 border-slate-200 hover:bg-white'
                          }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-800 text-[11px]">
                              v{vh.version}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${isCurrent
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-slate-200 text-slate-700'
                              }`}>
                              {isCurrent ? 'VIGENTE' : 'OBSOLETO / HISTÓRICO'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {vh.approvedDate} • {sanitizeResponsible(vh.approvedBy, 'LEGAL')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 leading-relaxed bg-white/80 p-2 rounded border border-slate-100">
                          {vh.changeSummary || 'Sin resumen registrado'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Aviso de Custodia Legal */}
            <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80 text-[10px] text-amber-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Regla de Retención Legal:</strong> Las versiones obsoletas se preservan inmutables en el repositorio histórico durante {selectedDocForVersionHistory.retentionYears} años para fines probatorios de auditoría (Dec. 1072/15 Art. 2.2.4.6.13).
              </span>
            </div>

            {/* Botones de Acción */}
            <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-100 gap-2">
              <button
                type="button"
                onClick={() => {
                  const doc = selectedDocForVersionHistory;
                  setSelectedDocForVersionHistory(null);
                  setSelectedDocForNewVersion(doc);
                  setNewVersionSummary('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Generar Nueva Versión Controlada</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const doc = selectedDocForVersionHistory;
                    setSelectedDocForVersionHistory(null);
                    handleNavigateToOrigin(doc);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <span>Ir al Módulo de Origen</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDocForVersionHistory(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: CREAR NUEVA VERSIÓN DE DOCUMENTO */}
      {/* ============================================================== */}
      {selectedDocForNewVersion && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateNewVersion} className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase block">Control de Cambios</span>
                <h3 className="text-base font-bold text-slate-900">
                  Nueva Versión para {selectedDocForNewVersion.code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDocForNewVersion(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 block">Versión Actual</span>
                  <span className="font-mono font-bold text-slate-900">v{selectedDocForNewVersion.currentVersion} (Pasará a Obsoleta)</span>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <div>
                  <span className="text-[10px] text-slate-500 block">Nueva Versión</span>
                  <span className="font-mono font-bold text-emerald-700">
                    v{String(parseInt(selectedDocForNewVersion.currentVersion, 10) + 1).padStart(3, '0')} (Vigente)
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Descripción o Motivo del Cambio <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={newVersionSummary}
                  onChange={(e) => setNewVersionSummary(e.target.value)}
                  placeholder="Ej: Actualización del procedimiento conforme al simulacro y revisión anual..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Aprobado Por</label>
                <MasterWorkerDropdown
                  value={newVersionApprover}
                  onChange={setNewVersionApprover}
                  required
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedDocForNewVersion(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-sm"
              >
                Aprobar y Emitir Nueva Versión
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CONFIGURACIÓN Y CONTROL DE CONSERVACIÓN DOCUMENTAL (DEC. 1072) */}
      {/* ============================================================== */}
      {selectedDocForRetentionEdit && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRetentionEdit}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4 animate-in fade-in zoom-in duration-200"
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-amber-50 text-amber-900 border border-amber-200">
                    {selectedDocForRetentionEdit.code}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                    v{selectedDocForRetentionEdit.currentVersion} • {selectedDocForRetentionEdit.status}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Control y Conservación Documental (Dec. 1072/15)
                </h3>
                <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                  {selectedDocForRetentionEdit.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDocForRetentionEdit(null)}
                className="text-slate-400 hover:text-slate-700 p-1 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-1">
              <span className="font-bold flex items-center gap-1.5 text-amber-950">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span>Normativa Aplicable de Archivo y Custodia</span>
              </span>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Según el <strong>Decreto 1072 de 2015 Art. 2.2.4.6.13</strong>, los registros médicos, mediciones higiénicas, capacitaciones, dotación de EPP e investigaciones ATEL deben conservarse mínimo <strong>20 años</strong> a partir del cese de la relación laboral. Las actas y auditorías se archivan por 5 años.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Plazo Mínimo de Retención <span className="text-rose-500">*</span>
                </label>
                <select
                  value={retentionEditYears}
                  onChange={(e) => {
                    const yrs = parseInt(e.target.value, 10);
                    setRetentionEditYears(yrs);
                    if (yrs >= 20) {
                      setRetentionEditBasis('Artículo 2.2.4.6.13 del Decreto 1072 de 2015 (Conservación obligatoria a 20 años desde el cese laboral)');
                      setRetentionEditDisposition('CONSERVACION_TOTAL');
                    } else if (yrs === 5) {
                      setRetentionEditBasis('Artículo 2.2.4.6.12 del Decreto 1072 de 2015 • Res. 0312 de 2019 Estándar 2.2.1');
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                >
                  <option value={20}>⭐ 20 Años (Obligatorio Art. 2.2.4.6.13 Dec. 1072)</option>
                  <option value={10}>10 Años (Normativa Contable / Fiscal / Comercial)</option>
                  <option value={5}>5 Años (Actas de COPASST, CCL y Auditorías)</option>
                  <option value={2}>2 Años (Programas de Gestión y Evaluaciones)</option>
                  <option value={1}>1 Año (Inspecciones Operativas y Preoperacionales)</option>
                  <option value={50}>Conservación Permanente / Histórica</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Soporte y Formato de Almacenamiento <span className="text-rose-500">*</span>
                </label>
                <select
                  value={retentionEditSupport}
                  onChange={(e) => setRetentionEditSupport(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 font-semibold"
                >
                  <option value="DIGITAL_CLOUD">Digital Centralizado (Nube Cifrada AGAE)</option>
                  <option value="FISICO">Físico Impreso (Archivo Central / Garita)</option>
                  <option value="HIBRIDO">Híbrido (Documento Físico Firmado + Digital Nube)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Responsable de Custodia <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={retentionEditCustodian}
                  onChange={(e) => setRetentionEditCustodian(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  placeholder="Ej: Líder SG-SST / Gestión Humana"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nivel de Confidencialidad <span className="text-rose-500">*</span>
                </label>
                <select
                  value={retentionEditConfidentiality}
                  onChange={(e) => setRetentionEditConfidentiality(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                >
                  <option value="INTERNO">INTERNO (Uso de la organización y auditores)</option>
                  <option value="CONFIDENCIAL">CONFIDENCIAL (Reserva médica o legal)</option>
                  <option value="PUBLICO">PÚBLICO (Políticas y divulgación masiva)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">
                  Ubicación Física o Digital de Archivo
                </label>
                <input
                  type="text"
                  required
                  value={retentionEditLocation}
                  onChange={(e) => setRetentionEditLocation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  placeholder="Ej: Repositorio Central Digital AGAE / Garita Principal / Archivo Central Piso 2"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">
                  Fundamento Normativo de Retención <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={retentionEditBasis}
                  onChange={(e) => setRetentionEditBasis(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  placeholder="Ej: Decreto 1072 de 2015 Artículo 2.2.4.6.13 Numeral 1..."
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">
                  Criterio de Disposición Final
                </label>
                <select
                  value={retentionEditDisposition}
                  onChange={(e) => setRetentionEditDisposition(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                >
                  <option value="CONSERVACION_TOTAL">Conservación Total Permanente (Archivo Histórico Inmutable)</option>
                  <option value="SELECCION_MUESTREO">Selección o Muestreo Periódico Técnico</option>
                  <option value="DIGITALIZACION_CERTIFICADA">Digitalización Certificada con Firma y Destrucción Reglada del Físico</option>
                  <option value="ELIMINACION_REGLADA">Eliminación Controlada al Vencimiento con Acta Formal del COPASST</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">
                  Motivo o Justificación del Ajuste (Para Registro de Auditoría) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={retentionEditRationale}
                  onChange={(e) => setRetentionEditRationale(e.target.value)}
                  placeholder="Ej: Adecuación formal de retención legal según revisión periódica de TRD..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Requisito de trazabilidad: este registro se conserva de forma inmutable en el historial del documento.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const doc = selectedDocForRetentionEdit;
                  setSelectedDocForRetentionEdit(null);
                  handleNavigateToOrigin(doc);
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-indigo-500" />
                <span>Ver en Módulo de Origen</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDocForRetentionEdit(null)}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar Parámetros de Conservación</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: REGISTRAR DOCUMENTO EXTERNO */}
      {/* ============================================================== */}
      {isExternalDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateExternalDoc} className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase block">Entrada de Documentación</span>
                <h3 className="text-base font-bold text-slate-900">
                  Incorporar Documento o Registro de Origen Externo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsExternalDocModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nombre del Documento Externo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Ficha de Seguridad del Químico Solvente X / Norma Técnica NTC 4114"
                  value={extTitle}
                  onChange={(e) => setExtTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Entidad Emisora / Fuente</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: ARL Sura / ICONTEC / Proveedor"
                    value={extSource}
                    onChange={(e) => setExtSource(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Código del Emisor (Opcional)</label>
                  <input
                    type="text"
                    placeholder="Ej: NTC-4114 / CERT-2026-99"
                    value={extCode}
                    onChange={(e) => setExtCode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Sistema</label>
                  <select
                    value={extSystem}
                    onChange={(e) => setExtSystem(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="SGSST">SGSST</option>
                    <option value="AMBIENTAL">AMBIENTAL</option>
                    <option value="PESV">PESV</option>
                    <option value="GENERAL">GENERAL</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Proceso</label>
                  <select
                    value={extProcessId}
                    onChange={(e) => setExtProcessId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    {processCatalog.map(p => (
                      <option key={p.code} value={p.code}>{p.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tipo</label>
                  <select
                    value={extTypeId}
                    onChange={(e) => setExtTypeId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    {typeCatalog.map(t => (
                      <option key={t.code} value={t.code}>{t.code}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Periodo de Retención (Años)</label>
                  <select
                    value={extRetentionYears}
                    onChange={(e) => setExtRetentionYears(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value={1}>1 año (Operativo transitorio)</option>
                    <option value={5}>5 años (General de gestión)</option>
                    <option value={20}>20 años (Obligatorio Art. 2.2.4.6.13)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Confidencialidad</label>
                  <select
                    value={extConfidentiality}
                    onChange={(e) => setExtConfidentiality(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="PUBLICO">Público</option>
                    <option value="INTERNO">Interno</option>
                    <option value="CONFIDENCIAL">Confidencial</option>
                    <option value="MEDICA_RESTRINGIDA">Médica Restringida</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Responsable de Custodia</label>
                <input
                  type="text"
                  required
                  value={extResponsible}
                  onChange={(e) => setExtResponsible(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Fundamento de Retención</label>
                <input
                  type="text"
                  value={extRetentionBasis}
                  onChange={(e) => setExtRetentionBasis(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsExternalDocModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-sm"
              >
                Codificar e Incorporar al Repositorio
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: FORMALIZACIÓN Y APROBACIÓN DEL PROCEDIMIENTO */}
      {/* ============================================================== */}
      {isApproveProcedureModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2 font-black text-xl">
                ✓
              </div>
              <h3 className="text-base font-black text-slate-900">
                Aprobar y Formalizar Procedimiento
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Al formalizar el <strong>PR-SGSST-GEN-001</strong>, pasará a estado <strong>VIGENTE</strong> y se certificará automáticamente el cumplimiento del <strong>Estándar 2.2.1</strong> del SG-SST (Decreto 1072 de 2015).
              </p>
            </div>

            <div className="space-y-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Aprobador (Gerencia)</label>
                <MasterWorkerDropdown
                  value={approvalName}
                  onChange={(val) => setApprovalName(val)}
                  required
                  placeholder="Seleccione aprobador de la base de trabajadores..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Cargo</label>
                <input
                  type="text"
                  required
                  value={approvalRole}
                  onChange={(e) => setApprovalRole(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsApproveProcedureModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Cancelar
              </button>
              <UniversalSignTrigger
                label="Firmar y Emitir como Vigente"
                title="Firma y Emisión de Procedimiento de Control Documental (2.2.1)"
                signerName={approvalName || 'Responsable SG-SST'}
                signerRole={approvalRole || 'Gerencia / SG-SST'}
                docKey={`doc_proc_${organization?.nit || 'default'}`}
                onSigned={handleApproveProcedure}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-700/20 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VISTA LIMPIA PARA IMPRESIÓN DEL PROCEDIMIENTO EN PDF */}
      {/* ============================================================== */}
      {isPrintProcedureView && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto p-8 print:p-0">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <span className="text-xs font-bold text-slate-500">Vista de Impresión / Descarga PDF</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Guardar como PDF</span>
                </button>
                <button
                  onClick={() => setIsPrintProcedureView(false)}
                  className="px-3 py-2 rounded-lg bg-slate-200 text-slate-800 font-bold text-xs"
                >
                  Cerrar Vista
                </button>
              </div>
            </div>

            {/* Encabezado Corporativo Oficial */}
            <div className="border-2 border-[#0f766e] overflow-hidden text-xs bg-white">
              <div className="grid grid-cols-12 divide-x divide-slate-300 items-stretch">
                <div className="col-span-3 p-3 flex flex-col items-center justify-center font-bold text-sm bg-[#f0fdfa]">
                  <CompanyDocumentLogo showCompanyName={true} align="center" size="sm" allowQuickUpload={false} />
                </div>
                <div className="col-span-6 p-4 flex flex-col items-center justify-center text-center bg-white">
                  <span className="text-[10px] font-extrabold text-[#0f766e] uppercase">
                    SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase mt-0.5">
                    {documentManagementState.procedure.title}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-700 mt-0.5">
                    Estándar 2.5.1 (Res. 0312/2019) • Decreto 1072/2015 Arts. 2.2.4.6.12 y 2.2.4.6.13
                  </span>
                </div>
                <div className="col-span-3 p-2.5 text-[10.5px] flex flex-col justify-center space-y-1 text-left bg-white">
                  <div className="flex justify-between gap-2"><strong>Código:</strong> <span>{documentManagementState.procedure.code || documentManagementState.procedure.documentCode}</span></div>
                  <div className="flex justify-between gap-2"><strong>Versión:</strong> <span>v{documentManagementState.procedure.version}</span></div>
                  <div className="flex justify-between gap-2"><strong>Fecha:</strong> <span>{documentManagementState.procedure.issueDate}</span></div>
                  <div className="flex justify-between gap-2"><strong>Estado:</strong> <span>{documentManagementState.procedure.status}</span></div>
                  <div className="flex justify-between gap-2"><strong>Responsable:</strong> <span className="text-right">{sanitizeResponsible(documentManagementState.procedure.preparedBy.name, 'SST')}</span></div>
                </div>
              </div>
            </div>

            {/* Contenido Completo del Procedimiento */}
            <div className="space-y-6 text-xs text-slate-800 leading-relaxed">
              {documentManagementState.procedure.sections.map((sec, i) => (
                <div key={sec.id} className="space-y-1.5">
                  <h4 className="font-bold text-sm text-slate-900 border-b border-slate-300 pb-1">
                    {i + 1}. {sec.title}
                  </h4>
                  <div className="whitespace-pre-line pl-2">{sec.content}</div>
                </div>
              ))}
            </div>

            {/* Control de Cambios y Firmas Oficiales */}
            <CompanyDocumentFooter
              version={documentManagementState.procedure.version}
              date={documentManagementState.procedure.issueDate}
              elaboratedBy={documentManagementState.procedure.preparedBy.name}
              approvedBy={documentManagementState.procedure.approvedBy.name}
              approvedDate={documentManagementState.procedure.approvedBy.date}
              defaultChangeDescription="Emisión oficial del Procedimiento de Control de Documentos y Conservación de Registros conforme a los Artículos 2.2.4.6.12 y 2.2.4.6.13 del Decreto 1072 de 2015 y Estándar 2.5.1 de la Resolución 0312 de 2019."
            />
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VISTA LIMPIA PARA IMPRESIÓN DEL LISTADO MAESTRO EN PDF */}
      {/* ============================================================== */}
      {isPrintMasterListView && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto p-8 print:p-0">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <span className="text-xs font-bold text-slate-500">Vista de Impresión del Listado Maestro</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Guardar como PDF</span>
                </button>
                <button
                  onClick={() => setIsPrintMasterListView(false)}
                  className="px-3 py-2 rounded-lg bg-slate-200 text-slate-800 font-bold text-xs"
                >
                  Cerrar Vista
                </button>
              </div>
            </div>

            {/* Header del Listado Maestro */}
            <div className="border-2 border-[#0f766e] overflow-hidden text-xs bg-white">
              <div className="grid grid-cols-12 divide-x divide-slate-300 items-stretch">
                <div className="col-span-3 p-3 flex flex-col items-center justify-center font-bold text-sm bg-[#f0fdfa]">
                  <CompanyDocumentLogo showCompanyName={true} align="center" size="sm" allowQuickUpload={false} />
                </div>
                <div className="col-span-6 p-4 flex flex-col items-center justify-center text-center bg-white">
                  <span className="text-[10px] font-extrabold text-[#0f766e] uppercase">
                    SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase mt-0.5">
                    LISTADO MAESTRO DE DOCUMENTOS Y REGISTROS CONTROLADOS
                  </span>
                  <span className="text-[10px] font-semibold text-slate-700 mt-0.5">
                    Estándar 2.5.1 (Res. 0312/2019) • Decreto 1072/2015 Art. 2.2.4.6.12
                  </span>
                </div>
                <div className="col-span-3 p-2.5 text-[10.5px] flex flex-col justify-center space-y-1 text-left bg-white">
                  <div className="flex justify-between gap-2"><strong>Código:</strong> <span>FT-SGSST-GEN-001</span></div>
                  <div className="flex justify-between gap-2"><strong>Versión:</strong> <span>v001</span></div>
                  <div className="flex justify-between gap-2"><strong>Fecha:</strong> <span>{new Date().toISOString().split('T')[0]}</span></div>
                  <div className="flex justify-between gap-2"><strong>Estado:</strong> <span>APROBADO</span></div>
                  <div className="flex justify-between gap-2"><strong>Responsable:</strong> <span className="text-right">{defaultSstLeader || 'Responsable SG-SST'}</span></div>
                </div>
              </div>
            </div>

            {/* Tabla Completa */}
            <table className="w-full text-left text-xs border border-slate-800 divide-y divide-slate-800">
              <thead className="bg-slate-100 font-bold text-[10px]">
                <tr className="divide-x divide-slate-800">
                  <th className="p-2">CÓDIGO</th>
                  <th className="p-2">TÍTULO DEL DOCUMENTO</th>
                  <th className="p-2">PROCESO</th>
                  <th className="p-2">TIPO</th>
                  <th className="p-2">VER.</th>
                  <th className="p-2">ESTADO</th>
                  <th className="p-2">RETENCIÓN</th>
                  <th className="p-2">RESPONSABLE CUSTODIA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredDocuments.map(doc => {
                  const pCode = doc.processCode || doc.processId || '';
                  const tCode = doc.typeCode || doc.documentTypeId || '';
                  const resp = sanitizeResponsible(doc.responsible || doc.responsibleRole || 'Líder SG-SST', 'SST');
                  const is20Years = doc.retentionYears >= 20 || Boolean(doc.isMandatory20Years);

                  return (
                    <tr key={doc.id} className="divide-x divide-slate-800 text-[11px]">
                      <td className="p-2 font-mono font-bold whitespace-nowrap">{doc.code}</td>
                      <td className="p-2 font-semibold">{doc.title}</td>
                      <td className="p-2">{pCode}</td>
                      <td className="p-2">{tCode}</td>
                      <td className="p-2 font-mono text-center">v{doc.currentVersion}</td>
                      <td className="p-2">{doc.status}</td>
                      <td className="p-2 whitespace-nowrap">
                        {doc.retentionYears} años {is20Years ? '(Dec. 1072)' : ''}
                      </td>
                      <td className="p-2">{resp}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <CompanyDocumentFooter
              version="001"
              date={new Date().toISOString().split('T')[0]}
              defaultChangeDescription="Emisión y consolidación del Listado Maestro de Documentos y Registros Controlados del SG-SST conforme al Decreto 1072 de 2015 Art. 2.2.4.6.12 y Estándar 2.5.1 de la Resolución 0312 de 2019."
            />
          </div>
        </div>
      )}
    </div>
  );
};
