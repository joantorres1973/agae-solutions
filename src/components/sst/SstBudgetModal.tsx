'use client';

import React, { useState } from 'react';
import { useApp } from '@/lib/store';
import { exportBudgetMatrixExcel } from '@/lib/export-matrices-excel';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { UniversalSignatureModal } from '@/components/common/UniversalSignatureModal';
import {
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  Building,
  Car,
  HardHat,
  Plus,
  ShieldCheck,
  UserCheck,
  TrendingUp,
  FileText,
  Clock,
  Trash2,
  Edit2,
  X,
  Check,
  FileSpreadsheet,
  Printer,
  Layers,
  MessageSquare,
  Users,
  Settings,
  Send,
  AlertOctagon,
  Sparkles,
  FileCheck2,
  RotateCcw,
  History,
  ArrowLeft,
  Copy,
  Lock,
  Unlock,
  Leaf,
  Receipt,
  ChevronDown,
  ChevronUp,
  Percent,
  Calculator
} from 'lucide-react';
import {
  SstBudgetItem,
  BudgetItemExecution,
  BudgetSystem,
  BudgetResourceCategory,
  SimulatedRole,
  DigitalSignatureInfo,
  ArchivedBudgetVersion
} from '@/types/sst';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';

interface SstBudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SstBudgetModal: React.FC<SstBudgetModalProps> = ({ isOpen, onClose }) => {
  const {
    organization,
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
    updateStandardStatus,
    showNotification,
    sstResponsible
  } = useApp();

  const {
    defaultSstLeader,
    defaultSstLeaderNameOnly,
    defaultLegalRepNameOnly,
    sanitizeResponsible
  } = useMasterWorkerDefaults();

  const isPesvActive = organization.activeModules.includes('PESV');
  const requiresFin = Boolean(sstBudgetState.requiresFinancialReview);

  // Modal Subtabs: 'ITEMS' | 'COPASST' | 'REPORT' | 'HISTORY'
  const [modalTab, setModalTab] = useState<'ITEMS' | 'COPASST' | 'REPORT' | 'HISTORY'>('ITEMS');

  // Filter state: ALL, SST, PESV, AMBIENTAL, TRANSVERSAL
  const [selectedSystemFilter, setSelectedSystemFilter] = useState<'ALL' | 'SST' | 'PESV' | 'AMBIENTAL' | 'TRANSVERSAL'>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<SstBudgetItem | null>(null);

  // Observation dialog state
  const [observingItemId, setObservingItemId] = useState<string | null>(null);
  const [itemObservationText, setItemObservationText] = useState('');

  // General return / devolucion state for Gerencia
  const [generalDevolucionOpen, setGeneralDevolucionOpen] = useState(false);
  const [generalDevolucionComment, setGeneralDevolucionComment] = useState('');

  // Reopen approval modal state (with mandatory reason before closing)
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  // New version modal state (when fully signed)
  const [showNewVersionModal, setShowNewVersionModal] = useState(false);
  const [newVersionReason, setNewVersionReason] = useState('');

  // Archived version inspection
  const [viewingArchivedVersion, setViewingArchivedVersion] = useState<ArchivedBudgetVersion | null>(null);

  // Financial Config modal / toggle
  const [showFinConfig, setShowFinConfig] = useState(false);
  const [finTitle, setFinTitle] = useState(sstBudgetState.financialRoleTitle || 'Director Financiero / Contador Público');
  const [finName, setFinName] = useState(sanitizeResponsible(sstBudgetState.financialOfficerName, ''));
  const [finDoc, setFinDoc] = useState(sstBudgetState.financialOfficerDoc || '');

  // COPASST new review form state
  const [copMeetingDate, setCopMeetingDate] = useState(new Date().toISOString().split('T')[0]);
  const [copActaNumber, setCopActaNumber] = useState(`Acta Ordinaria No. 0${(sstBudgetState.copasstReviews?.length || 0) + 1}`);
  const [copReviewedBy, setCopReviewedBy] = useState('Secretaria y Presidente del COPASST');
  const [copObservations, setCopObservations] = useState('');
  const [copStatus, setCopStatus] = useState<'CONFORME' | 'CON_OBSERVACIONES'>('CONFORME');

  // Add Item form state
  const [formSystem, setFormSystem] = useState<BudgetSystem>('SST');
  const [formIsAllSystems, setFormIsAllSystems] = useState(false);
  const [formCategory, setFormCategory] = useState<BudgetResourceCategory>('CAPACITACION');
  const [formConcept, setFormConcept] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDecretoRel, setFormDecretoRel] = useState('Art. 2.2.4.6.8 Numeral 4 (Definición de recursos)');
  const [formPesvRel, setFormPesvRel] = useState('Res. 40595/2022 - Paso 3: Recursos PESV');
  const [formPlanned, setFormPlanned] = useState<number>(5000000);
  const [formExecuted, setFormExecuted] = useState<number>(0);
  const [formQuarter, setFormQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4' | 'ANUAL'>('ANUAL');
  const [formResponsible, setFormResponsible] = useState(defaultSstLeader);

  // Quick Execution management modal state
  const [itemForExecutionModal, setItemForExecutionModal] = useState<SstBudgetItem | null>(null);
  const [executionTab, setExecutionTab] = useState<'ADD_EXPENSE' | 'DIRECT_EDIT'>('ADD_EXPENSE');
  const [expenseAmount, setExpenseAmount] = useState<number>(0);
  const [expenseDescription, setExpenseDescription] = useState<string>('');
  const [expenseInvoice, setExpenseInvoice] = useState<string>('');
  const [expenseEvidenceName, setExpenseEvidenceName] = useState<string>('');
  const [expenseDate, setExpenseDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [directExecutedValue, setDirectExecutedValue] = useState<number>(0);
  const [directExecutedReason, setDirectExecutedReason] = useState<string>('');

  // Workflow visual bar collapse
  const [showWorkflowDetails, setShowWorkflowDetails] = useState<boolean>(false);

  if (!isOpen) return null;

  // Fully signed check: SST Leader + (Financial if requiresFin) + Manager
  const isFullySigned = Boolean(
    sstBudgetState.signatures.sstLeader &&
    (requiresFin ? sstBudgetState.signatures.financial : true) &&
    sstBudgetState.signatures.manager
  );

  // Can reopen before closing: approved or in review but not yet fully signed
  const canReopen = !isFullySigned && (
    sstBudgetState.status === 'APROBADO_GERENCIA' ||
    sstBudgetState.status === 'EN_REVISION' ||
    Boolean(sstBudgetState.signatures.manager) ||
    Boolean(sstBudgetState.signatures.financial)
  );

  // Filter items
  const filteredItems = sstBudgetItems.filter(item => {
    if (!isPesvActive && item.system === 'PESV') return false;
    if (selectedSystemFilter === 'ALL') return true;
    if (selectedSystemFilter === 'TRANSVERSAL') return item.isAllSystems;
    return item.system === selectedSystemFilter;
  });

  // Calculate totals
  const totalPlanned = filteredItems.reduce((acc, curr) => acc + curr.plannedAmount, 0);
  const totalCommitted = filteredItems.reduce((acc, curr) => acc + curr.committedAmount, 0);
  const totalExecuted = filteredItems.reduce((acc, curr) => acc + curr.executedAmount, 0);
  const totalAvailable = totalPlanned - totalExecuted;
  const executionPercentage = totalPlanned > 0 ? (totalExecuted / totalPlanned) * 100 : 0;

  // Counts by system
  const countAll = sstBudgetItems.length;
  const countSst = sstBudgetItems.filter(i => i.system === 'SST' && !i.isAllSystems).length;
  const countPesv = sstBudgetItems.filter(i => i.system === 'PESV' && !i.isAllSystems).length;
  const countAmb = sstBudgetItems.filter(i => i.system === 'AMBIENTAL' && !i.isAllSystems).length;
  const countTrans = sstBudgetItems.filter(i => i.isAllSystems).length;

  const getUserNameForRole = (role: SimulatedRole): string => {
    switch (role) {
      case 'GERENCIA':
        return sanitizeResponsible(sstBudgetState.signatures.manager?.name, defaultLegalRepNameOnly);
      case 'DIRECTOR_FINANCIERO':
        return sanitizeResponsible(sstBudgetState.financialOfficerName, 'Director Financiero');
      case 'LIDER_SST':
        return sanitizeResponsible(sstBudgetState.signatures.sstLeader?.name, defaultSstLeaderNameOnly);
      case 'AUDITOR_COPASST':
        return copReviewedBy || 'Representante COPASST';
      default:
        return 'Usuario';
    }
  };

  // Items with pending observations
  const observedItemsCount = sstBudgetItems.filter(i => i.hasObservation && !i.observationResolved).length;

  // Handlers
  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formConcept || formPlanned <= 0) return;

    const plannedVal = Number(formPlanned);
    const execVal = Math.max(0, Number(formExecuted) || 0);
    const autoStatus = execVal >= plannedVal ? 'EJECUTADO' : execVal > 0 ? 'EN_EJECUCION' : 'PROGRAMADO';

    if (editingItem) {
      updateSstBudgetItem(editingItem.id, {
        system: formSystem,
        isAllSystems: formIsAllSystems,
        category: formCategory,
        concept: formConcept,
        description: formDesc,
        decreto1072Rel: formDecretoRel,
        pesvRel: formSystem === 'PESV' || formIsAllSystems ? formPesvRel : undefined,
        plannedAmount: plannedVal,
        executedAmount: execVal,
        status: autoStatus,
        quarter: formQuarter,
        responsible: formResponsible
      });
      setEditingItem(null);
      setShowAddForm(false);
      showNotification(`Rubro "${formConcept}" actualizado satisfactoriamente`);
    } else {
      addSstBudgetItem({
        system: formSystem,
        isAllSystems: formIsAllSystems,
        category: formCategory,
        concept: formConcept,
        description: formDesc,
        decreto1072Rel: formDecretoRel,
        pesvRel: formSystem === 'PESV' || formIsAllSystems ? formPesvRel : undefined,
        plannedAmount: plannedVal,
        committedAmount: 0,
        executedAmount: execVal,
        quarter: formQuarter,
        responsible: formResponsible,
        status: autoStatus
      });
      setShowAddForm(false);
      showNotification(`Nuevo rubro agregado al presupuesto`);
    }

    // Reset fields
    setFormConcept('');
    setFormDesc('');
    setFormPlanned(5000000);
    setFormExecuted(0);
    setFormIsAllSystems(false);
  };

  const handleStartEdit = (item: SstBudgetItem) => {
    setEditingItem(item);
    setFormSystem(item.system);
    setFormIsAllSystems(Boolean(item.isAllSystems));
    setFormCategory(item.category);
    setFormConcept(item.concept);
    setFormDesc(item.description);
    setFormDecretoRel(item.decreto1072Rel);
    setFormPesvRel(item.pesvRel || 'Res. 40595/2022 - Paso 3: Recursos PESV');
    setFormPlanned(item.plannedAmount);
    setFormExecuted(item.executedAmount || 0);
    setFormQuarter(item.quarter);
    setFormResponsible(item.responsible);
    setShowAddForm(true);
  };

  const handleOpenExecutionModal = (item: SstBudgetItem) => {
    if (currentSimulatedRole === 'AUDITOR_COPASST') {
      showNotification('El rol Auditor / COPASST es de consulta y veeduría. Para registrar ejecuciones financieras, seleccione Líder SST, Finanzas o Gerencia.', 'info');
      return;
    }
    setItemForExecutionModal(item);
    setExecutionTab('ADD_EXPENSE');
    setExpenseAmount(0);
    setExpenseDescription('');
    setExpenseInvoice('');
    setExpenseEvidenceName('');
    setExpenseDate(new Date().toISOString().split('T')[0]);
    setDirectExecutedValue(item.executedAmount || 0);
    setDirectExecutedReason('');
  };

  const handleSaveExecution = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForExecutionModal) return;

    const currentItem = itemForExecutionModal;
    const user = getUserNameForRole(currentSimulatedRole);

    if (executionTab === 'ADD_EXPENSE') {
      const amountToAdd = Number(expenseAmount);
      if (!amountToAdd || amountToAdd <= 0) {
        showNotification('Ingresa un monto válido mayor a $0 para el desembolso', 'warning');
        return;
      }

      const newExecuted = (currentItem.executedAmount || 0) + amountToAdd;
      const newStatus = newExecuted >= currentItem.plannedAmount ? 'EJECUTADO' : 'EN_EJECUCION';
      const newAvailable = currentItem.plannedAmount - newExecuted;
      const newPercent = currentItem.plannedAmount > 0 ? (newExecuted / currentItem.plannedAmount) * 100 : 0;

      const newExecRecord: BudgetItemExecution = {
        id: `exec-${Date.now()}`,
        date: expenseDate || new Date().toISOString().split('T')[0],
        amount: amountToAdd,
        description: expenseDescription.trim() || 'Desembolso / Ejecución de recursos SST',
        invoiceNumber: expenseInvoice.trim() || undefined,
        evidenceName: expenseEvidenceName.trim() || undefined,
        registeredBy: user,
        role: currentSimulatedRole
      };

      const updatedExecutions = [...(currentItem.executions || []), newExecRecord];

      updateSstBudgetItem(currentItem.id, {
        executedAmount: newExecuted,
        status: newStatus,
        executions: updatedExecutions
      });

      updateSstBudgetApproval(
        sstBudgetState.status,
        `Desembolso en "${currentItem.concept}": +$${amountToAdd.toLocaleString('es-CO')} COP (${expenseDescription.trim() || 'Gasto'}). Soporte: ${expenseInvoice.trim() || 'S/N'}. Acumulado ejecutado: $${newExecuted.toLocaleString('es-CO')} COP (${newPercent.toFixed(1)}%).`,
        currentSimulatedRole,
        user
      );

      showNotification(`✓ Desembolso de $${amountToAdd.toLocaleString('es-CO')} COP registrado. Saldo disponible: $${newAvailable.toLocaleString('es-CO')} COP (${newPercent.toFixed(1)}% ejecutado).`, 'success');
    } else {
      // DIRECT_EDIT
      const newExecuted = Math.max(0, Number(directExecutedValue));
      const newStatus = newExecuted === 0 ? 'PROGRAMADO' : newExecuted >= currentItem.plannedAmount ? 'EJECUTADO' : 'EN_EJECUCION';
      const diff = newExecuted - (currentItem.executedAmount || 0);
      const newAvailable = currentItem.plannedAmount - newExecuted;
      const newPercent = currentItem.plannedAmount > 0 ? (newExecuted / currentItem.plannedAmount) * 100 : 0;

      const adjustmentRecord: BudgetItemExecution = {
        id: `exec-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        amount: diff,
        description: directExecutedReason.trim() || `Ajuste manual de acumulado a $${newExecuted.toLocaleString('es-CO')} COP`,
        invoiceNumber: expenseInvoice.trim() || undefined,
        evidenceName: expenseEvidenceName.trim() || undefined,
        registeredBy: user,
        role: currentSimulatedRole
      };

      const updatedExecutions = [...(currentItem.executions || []), adjustmentRecord];

      updateSstBudgetItem(currentItem.id, {
        executedAmount: newExecuted,
        status: newStatus,
        executions: updatedExecutions
      });

      updateSstBudgetApproval(
        sstBudgetState.status,
        `Ajuste de acumulado ejecutado en "${currentItem.concept}": $${newExecuted.toLocaleString('es-CO')} COP (${newPercent.toFixed(1)}%). Motivo: ${directExecutedReason.trim() || 'Ajuste contable'}`,
        currentSimulatedRole,
        user
      );

      showNotification(`✓ Monto ejecutado actualizado a $${newExecuted.toLocaleString('es-CO')} COP. Saldo disponible: $${newAvailable.toLocaleString('es-CO')} COP.`, 'success');
    }

    setItemForExecutionModal(null);
  };

  const handleDeleteExecutionRecord = (recordId: string) => {
    if (!itemForExecutionModal) return;
    const target = itemForExecutionModal.executions?.find(e => e.id === recordId);
    if (!target) return;
    if (!window.confirm(`¿Estás seguro de anular el desembolso de $${target.amount.toLocaleString('es-CO')} COP registrado el ${target.date}?`)) return;

    const updatedExecutions = (itemForExecutionModal.executions || []).filter(e => e.id !== recordId);
    const newExecuted = Math.max(0, (itemForExecutionModal.executedAmount || 0) - target.amount);
    const newStatus = newExecuted === 0 ? 'PROGRAMADO' : newExecuted >= itemForExecutionModal.plannedAmount ? 'EJECUTADO' : 'EN_EJECUCION';

    updateSstBudgetItem(itemForExecutionModal.id, {
      executedAmount: newExecuted,
      status: newStatus,
      executions: updatedExecutions
    });

    setItemForExecutionModal({
      ...itemForExecutionModal,
      executedAmount: newExecuted,
      status: newStatus,
      executions: updatedExecutions
    });

    showNotification(`Desembolso anulado. Nuevo ejecutado: $${newExecuted.toLocaleString('es-CO')} COP`, 'info');
  };

  const handleFlagObservation = (itemId: string) => {
    if (!itemObservationText.trim()) return;
    flagBudgetItemObservation(itemId, itemObservationText.trim());
    setObservingItemId(null);
    setItemObservationText('');
  };

  const handleSaveFinConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateFinancialOfficerConfig(finTitle, finName, finDoc);
    setShowFinConfig(false);
  };

  const handleSaveCopasstReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!copObservations.trim()) return;

    addCopasstBudgetReview({
      meetingDate: copMeetingDate,
      actaNumber: copActaNumber,
      reviewedBy: copReviewedBy,
      observations: copObservations,
      status: copStatus
    });

    setCopObservations('');
  };

  // Sign Budget Parties
  const handleSignAsParty = (party: 'manager' | 'financial' | 'sstLeader') => {
    const now = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const token = `SIG-${party.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}-SHA256`;

    if (party === 'manager') {
      signBudgetParty('manager', {
        name: sanitizeResponsible(sstBudgetState.signatures.manager?.name, defaultLegalRepNameOnly),
        title: 'Gerente General / Representante Legal',
        docNumber: sstBudgetState.signatures.manager?.docNumber || sstResponsible.managerDocNumber || '',
        signedAt: now,
        token
      });
      updateStandardStatus('std-1.1.3', 'CUMPLE', 'Presupuesto integrado aprobado con firma gerencial.');
    } else if (party === 'financial') {
      signBudgetParty('financial', {
        name: sanitizeResponsible(sstBudgetState.financialOfficerName, 'Director Financiero'),
        title: sstBudgetState.financialRoleTitle,
        docNumber: sstBudgetState.financialOfficerDoc,
        signedAt: now,
        token
      });
    } else {
      signBudgetParty('sstLeader', {
        name: defaultSstLeaderNameOnly,
        title: 'Líder del SG-SST',
        docNumber: sstResponsible.docNumber || '',
        licenseNumber: sstResponsible.licenseNumber || 'Vigente',
        signedAt: now,
        token
      });
    }
  };

  // Export to native Excel (.xlsx) with institutional header, formulas & signatures
  const handleDownloadExcel = async () => {
    try {
      await exportBudgetMatrixExcel({
        items: filteredItems,
        budgetState: sstBudgetState,
        organization,
        sstResponsible
      });
      showNotification('Matriz de Presupuesto SG-SST descargada en Excel (.xlsx) con encabezado, fórmulas y firmas');
    } catch (err) {
      console.error('Error exportando Presupuesto a Excel:', err);
      showNotification('Error al generar el archivo Excel del presupuesto', 'warning');
    }
  };

  const handlePrintPdf = () => {
    document.body.classList.add('printing-isolated-report');
    window.print();
    const cleanup = () => {
      document.body.classList.remove('printing-isolated-report');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(cleanup, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-slate-50 border border-slate-300 rounded-2xl max-w-6xl w-full max-h-[96vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
        
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Estándar 1.1.3 (Res. 0312)
                </span>
                <span className="text-[10px] font-semibold text-slate-600">
                  Decreto 1072 Art. 2.2.4.6.8 Num. 4 {isPesvActive ? '• PESV Res. 40595' : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <h2 className="text-base font-bold text-slate-900">
                  Presupuesto — Vigencia {sstBudgetState.fiscalYear}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200 font-mono">
                  v{sstBudgetState.version || 1}.0
                </span>
                {isFullySigned ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Cerrado & Firmado
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                    <Unlock className="w-3 h-3" /> En Trámite
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Download Buttons */}
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow border border-emerald-200"
              title="Descargar presupuesto con firmas y trazabilidad en Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Descargar en Excel (.xls)</span>
            </button>

            <button
              type="button"
              onClick={() => setModalTab('REPORT')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                modalTab === 'REPORT'
                  ? 'bg-orange-600 text-white border-orange-700 shadow'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
              title="Vista previa del Reporte Oficial para Imprimir / PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Reporte PDF / Firmado</span>
            </button>

            {/* Simulated Role Selector */}
            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
              <span className="text-[10px] text-slate-600 font-semibold uppercase hidden sm:inline">Rol:</span>
              <select
                value={currentSimulatedRole}
                onChange={(e) => setCurrentSimulatedRole(e.target.value as SimulatedRole)}
                className="bg-transparent text-teal-700 font-bold border-none text-xs focus:outline-none cursor-pointer"
              >
                <option value="GERENCIA">👔 Gerencia General (Aprobador)</option>
                {requiresFin && <option value="DIRECTOR_FINANCIERO">💼 {sstBudgetState.financialRoleTitle} (Revisión)</option>}
                <option value="LIDER_SST">👷 Líder SST (Formulador)</option>
                <option value="AUDITOR_COPASST">🛡️ Auditor / COPASST</option>
              </select>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar inside Modal */}
        <div className="flex flex-wrap items-center justify-between px-5 pt-3 pb-2 border-b border-slate-200 bg-white/80 shrink-0 text-xs font-semibold gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setModalTab('ITEMS')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                modalTab === 'ITEMS' ? 'bg-orange-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Rubros Presupuestales ({sstBudgetItems.length})</span>
              {observedItemsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-600 text-white animate-pulse">
                  {observedItemsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setModalTab('COPASST')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                modalTab === 'COPASST' ? 'bg-orange-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>COPASST: Trazabilidad Mensual ({sstBudgetState.copasstReviews?.length || 0})</span>
            </button>

            <button
              onClick={() => setModalTab('HISTORY')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                modalTab === 'HISTORY' ? 'bg-orange-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Historial y Versiones</span>
              {(sstBudgetState.archivedVersions?.length || 0) > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                  {sstBudgetState.archivedVersions?.length}
                </span>
              )}
            </button>
          </div>

          {/* Área Contable / Financiera selector toggle */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-200 transition-colors">
              <input
                type="checkbox"
                checked={requiresFin}
                onChange={(e) => toggleRequiresFinancialReview(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Área Contable/Financiera:</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${requiresFin ? 'bg-teal-100 text-teal-800' : 'bg-slate-200 text-slate-600'}`}>
                {requiresFin ? 'Aplica' : 'No Aplica'}
              </span>
            </label>
            {requiresFin && (
              <button
                type="button"
                onClick={() => setShowFinConfig(!showFinConfig)}
                className="flex items-center gap-1 text-[11px] text-slate-600 hover:text-teal-700 transition-colors px-2 py-1 rounded border border-slate-200 bg-white"
                title="Configurar denominación del cargo financiero (Director Financiero / Contador Público)"
              >
                <Settings className="w-3 h-3" />
                <span className="hidden sm:inline">{sstBudgetState.financialRoleTitle}</span>
              </button>
            )}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* Financial Config Dropdown Panel */}
          {showFinConfig && (
            <form onSubmit={handleSaveFinConfig} className="p-4 rounded-xl bg-white border border-teal-200 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-bold text-teal-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5" />
                  Configuración del Cargo Financiero (Adaptable a la Empresa)
                </span>
                <button type="button" onClick={() => setShowFinConfig(false)} className="text-slate-600 hover:text-slate-900">✕</button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Denominación del Cargo *</label>
                  <select
                    value={finTitle}
                    onChange={(e) => setFinTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  >
                    <option value="Director Financiero">Director Financiero</option>
                    <option value="Contador Público">Contador Público</option>
                    <option value="Director Administrativo y Financiero">Director Administrativo y Financiero</option>
                    <option value="Jefe de Presupuesto">Jefe de Presupuesto</option>
                    <option value="Gerente Administrativo">Gerente Administrativo</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre del Profesional *</label>
                  <input
                    type="text"
                    required
                    value={finName}
                    onChange={(e) => setFinName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Cédula / Tarjeta Profesional *</label>
                  <input
                    type="text"
                    required
                    value={finDoc}
                    onChange={(e) => setFinDoc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowFinConfig(false)}
                  className="px-3 py-1 rounded bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold"
                >
                  Guardar Cargo Financiero
                </button>
              </div>
            </form>
          )}

          {/* ============================================================== */}
          {/* TAB 1: ITEMS / RUBROS & IN-SITU OBSERVATIONS & EDIT */}
          {/* ============================================================== */}
          {modalTab === 'ITEMS' && (
            <div className="space-y-4">
              
              {/* Alert if there are observed items */}
              {observedItemsCount > 0 && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start justify-between gap-3 text-xs text-rose-800 animate-pulse">
                  <div className="flex items-start gap-2.5">
                    <AlertOctagon className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-bold block text-rose-700">
                        {observedItemsCount} Rubro(s) con Observaciones de Gerencia Pendientes de Subsanar:
                      </strong>
                      Los rubros objetados se encuentran resaltados a continuación. Puede editarlos directamente in-situ y hacer clic en <strong>"Marcar como Corregido"</strong> para notificar a la Gerencia y al Líder SST.
                    </div>
                  </div>
                </div>
              )}

              {/* Financial KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="glass-card p-3.5 rounded-xl border border-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider block">
                      Presupuesto Aprobado (Base)
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      Referencia Fija
                    </span>
                  </div>
                  <div className="text-lg font-black text-slate-900 mt-1 font-mono">
                    ${totalPlanned.toLocaleString('es-CO')} <span className="text-xs font-normal text-slate-600">COP</span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-medium block mt-1">
                    {filteredItems.length} rubros institucionales
                  </span>
                </div>

                <div className="glass-card p-3.5 rounded-xl border border-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                      Ejecutado Acumulado
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                      {executionPercentage.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-lg font-black text-emerald-700 mt-1 font-mono">
                    ${totalExecuted.toLocaleString('es-CO')} <span className="text-xs font-normal text-slate-600">COP</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                    <div
                      className={`h-1.5 rounded-full ${
                        totalAvailable < 0 ? 'bg-rose-500' : executionPercentage >= 100 ? 'bg-emerald-600' : 'bg-teal-500'
                      }`}
                      style={{ width: `${Math.min(executionPercentage, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="glass-card p-3.5 rounded-xl border border-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">
                      Saldo Disponible
                    </span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                      totalAvailable < 0 ? 'bg-rose-100 text-rose-800' : 'bg-sky-100 text-sky-800'
                    }`}>
                      {totalAvailable < 0 ? 'Sobregiro' : 'Remanente'}
                    </span>
                  </div>
                  <div className={`text-lg font-black mt-1 font-mono ${totalAvailable < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                    ${totalAvailable.toLocaleString('es-CO')} <span className="text-xs font-normal text-slate-600">COP</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium block mt-1">
                    {totalPlanned > 0 ? ((totalAvailable / totalPlanned) * 100).toFixed(1) : 0}% disponible por ejecutar
                  </span>
                </div>

                <div className="glass-card p-3.5 rounded-xl border border-slate-300 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block">
                        Estado y Compromisos
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        sstBudgetState.status === 'APROBADO_GERENCIA' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        sstBudgetState.status === 'EN_REVISION' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        sstBudgetState.status === 'RECHAZADO' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {sstBudgetState.status}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-1 font-mono">
                      ${totalCommitted.toLocaleString('es-CO')} <span className="text-xs font-normal text-slate-500">COP comprometido</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalTab('REPORT')}
                    className="text-[11px] text-teal-700 hover:underline text-left mt-2 flex items-center gap-1 font-semibold"
                  >
                    <span>Ver Reporte Oficial PDF Firmado</span>
                    <span>→</span>
                  </button>
                </div>
              </div>

              {/* ============================================================== */}
              {/* WORKFLOW ACTION BAR: FLUJO INTEGRADO DE REVISIÓN Y APROBACIÓN  */}
              {/* ============================================================== */}
              <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden transition-all">
                {/* Compact Bar Header */}
                <div className="p-3 bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Flujo Institucional:
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold border ${
                      isFullySigned ? 'bg-emerald-50 text-emerald-800 border-emerald-400' :
                      sstBudgetState.status === 'APROBADO_GERENCIA' ? 'bg-teal-50 text-teal-700 border-teal-600' :
                      sstBudgetState.status === 'EN_REVISION' ? 'bg-amber-50 text-amber-700 border-amber-600' :
                      sstBudgetState.status === 'RECHAZADO' ? 'bg-rose-50 text-rose-700 border-rose-600' :
                      'bg-slate-100 text-slate-700 border-slate-300'
                    }`}>
                      {isFullySigned ? '🔒 CERRADO & FIRMADO' :
                       sstBudgetState.status === 'APROBADO_GERENCIA' ? '✓ APROBADO GERENCIA' :
                       sstBudgetState.status === 'EN_REVISION' ? '⏳ EN REVISIÓN' :
                       sstBudgetState.status === 'RECHAZADO' ? '⚠️ DEVUELTO' :
                       '📝 BORRADOR'}
                    </span>

                    {/* Compact Signatures Summary Indicators */}
                    <div className="hidden sm:flex items-center gap-1.5 text-[11px] ml-1 pl-2 border-l border-slate-200">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                        sstBudgetState.signatures.sstLeader ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`} title="Firma técnica del Líder SST">
                        {sstBudgetState.signatures.sstLeader ? <Check className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3 text-amber-500" />}
                        Líder SST
                      </span>

                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                        !requiresFin ? 'bg-slate-100 text-slate-500' :
                        sstBudgetState.signatures.financial ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`} title="Revisión financiera / contable">
                        {!requiresFin ? 'Contable: N/A' : sstBudgetState.signatures.financial ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            Contable
                          </>
                        ) : (
                          <>
                            <Clock className="w-3 h-3 text-amber-500" />
                            Contable
                          </>
                        )}
                      </span>

                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                        sstBudgetState.signatures.manager ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`} title="Aprobación y firma por Gerencia General">
                        {sstBudgetState.signatures.manager ? <Check className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3 text-amber-500" />}
                        Gerencia
                      </span>
                    </div>

                    {sstBudgetState.reopenedAt && sstBudgetState.status === 'BORRADOR' && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-semibold" title={sstBudgetState.reopenReason}>
                        Reabierto por {sstBudgetState.reopenedBy}
                      </span>
                    )}
                  </div>

                  {/* Actions & Toggle button */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canReopen && (
                      <button
                        type="button"
                        onClick={() => {
                          setReopenReason('');
                          setShowReopenModal(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold transition-all flex items-center gap-1 shadow-sm"
                        title="Reabrir aprobación con motivo obligatorio"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                        <span>Reabrir</span>
                      </button>
                    )}

                    {isFullySigned && (
                      <button
                        type="button"
                        onClick={() => {
                          setNewVersionReason('');
                          setShowNewVersionModal(true);
                        }}
                        className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow"
                        title="Crear una nueva versión para modificar partidas presupuestales manteniendo la copia original firmada"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Nueva Versión (v{(sstBudgetState.version || 1) + 1}.0)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowWorkflowDetails(!showWorkflowDetails)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 border border-slate-300"
                    >
                      <span>{showWorkflowDetails ? 'Ocultar Firmas' : 'Ver Firmas / Gestionar'}</span>
                      {showWorkflowDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details: 3 Steps Visual Cards */}
                {showWorkflowDetails && (
                  <div className="p-4 bg-slate-50/50 space-y-4 border-t border-slate-100 animate-in fade-in">
                    <p className="text-xs text-slate-600">
                      {isFullySigned
                        ? 'Este presupuesto se encuentra formalmente cerrado y firmado. Para realizar modificaciones, se conserva el original y se crea una nueva versión.'
                        : canReopen
                        ? 'El presupuesto está en trámite de aprobaciones. Puede reabrir la aprobación para corregir partidas con motivo justificado.'
                        : 'El Líder SST formula y firma; Contabilidad revisa cuando aplique; Gerencia aprueba formalmente.'}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Step 1: Líder SST (Formula y Firma) */}
                      <div className={`p-3 rounded-xl border flex flex-col justify-between space-y-2.5 ${
                        sstBudgetState.signatures.sstLeader
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : 'bg-white border-slate-200'
                      }`}>
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-purple-700">1. Formulación & Firma Técnica</span>
                            {sstBudgetState.signatures.sstLeader ? (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 flex items-center gap-1">
                                <Check className="w-3 h-3" /> Firmado
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold border border-amber-300">
                                Pendiente
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-1">Líder del SG-SST</div>
                          <div className="text-[11px] text-slate-600">
                            {sstBudgetState.signatures.sstLeader
                              ? `${sanitizeResponsible(sstBudgetState.signatures.sstLeader.name, defaultSstLeaderNameOnly)} (${sstBudgetState.signatures.sstLeader.licenseNumber})`
                              : `${defaultSstLeaderNameOnly} (${sstResponsible.licenseNumber || 'Responsable SG-SST'})`}
                          </div>
                          {sstBudgetState.signatures.sstLeader && (
                            <div className="text-[10px] font-mono text-emerald-700 mt-1">
                              Firmado: {sstBudgetState.signatures.sstLeader.signedAt}
                            </div>
                          )}
                        </div>

                        {!sstBudgetState.signatures.sstLeader && (
                          <div>
                            {currentSimulatedRole === 'LIDER_SST' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSignAsParty('sstLeader');
                                  showNotification('✓ Firma técnica del Líder SST estampada exitosamente.', 'success');
                                }}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow transition-all flex items-center justify-center gap-1.5"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Firmar como Líder SST</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic block text-center">
                                Cambie al rol Líder SST para firmar
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Step 2: Área Contable / Financiera */}
                      <div className={`p-3 rounded-xl border flex flex-col justify-between space-y-2.5 ${
                        !requiresFin
                          ? 'bg-slate-100/70 border-slate-200 opacity-80'
                          : sstBudgetState.signatures.financial
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : 'bg-white border-slate-200'
                      }`}>
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-teal-700">2. Revisión Financiera / Contable</span>
                            {!requiresFin ? (
                              <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-600 font-bold">
                                No Aplica
                              </span>
                            ) : sstBudgetState.signatures.financial ? (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 flex items-center gap-1">
                                <Check className="w-3 h-3" /> Revisado
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold border border-amber-300">
                                Pendiente
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-1">
                            {requiresFin ? sstBudgetState.financialRoleTitle : 'Área Contable/Financiera'}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {requiresFin
                              ? (sstBudgetState.signatures.financial
                                  ? `${sstBudgetState.signatures.financial.name} (${sstBudgetState.signatures.financial.docNumber})`
                                  : `${sstBudgetState.financialOfficerName} (${sstBudgetState.financialOfficerDoc})`)
                              : 'Empresa sin área contable separada (opcional)'}
                          </div>
                          {requiresFin && sstBudgetState.signatures.financial && (
                            <div className="text-[10px] font-mono text-emerald-700 mt-1">
                              Firmado: {sstBudgetState.signatures.financial.signedAt}
                            </div>
                          )}
                        </div>

                        <div>
                          {!requiresFin ? (
                            <button
                              type="button"
                              onClick={() => toggleRequiresFinancialReview(true)}
                              className="w-full py-1 px-2 rounded text-[11px] text-teal-700 hover:underline text-center"
                            >
                              + Habilitar si la empresa cuenta con contador
                            </button>
                          ) : !sstBudgetState.signatures.financial ? (
                            currentSimulatedRole === 'DIRECTOR_FINANCIERO' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  handleSignAsParty('financial');
                                  showNotification(`✓ Concepto financiero y firma estampados por ${sstBudgetState.financialRoleTitle}.`, 'success');
                                }}
                                className="w-full py-1.5 px-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow transition-all flex items-center justify-center gap-1.5"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Firmar como {sstBudgetState.financialRoleTitle}</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic block text-center">
                                Cambie al rol {sstBudgetState.financialRoleTitle} para firmar
                              </span>
                            )
                          ) : null}
                        </div>
                      </div>

                      {/* Step 3: Gerencia General */}
                      <div className={`p-3 rounded-xl border flex flex-col justify-between space-y-2.5 ${
                        sstBudgetState.signatures.manager
                          ? 'bg-emerald-50/60 border-emerald-300'
                          : sstBudgetState.status === 'APROBADO_GERENCIA'
                          ? 'bg-teal-50/70 border-teal-300'
                          : 'bg-white border-slate-200'
                      }`}>
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-orange-700">3. Aprobación Legal & Firma</span>
                            {sstBudgetState.signatures.manager ? (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 flex items-center gap-1">
                                <Check className="w-3 h-3" /> Aprobado y Firmado
                              </span>
                            ) : sstBudgetState.status === 'APROBADO_GERENCIA' ? (
                              <span className="px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 font-bold border border-teal-300">
                                Aprobado (Falta Firma)
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold border border-amber-300">
                                Pendiente Aprobación
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-1">Gerencia General / Representante Legal</div>
                          <div className="text-[11px] text-slate-600">
                            {sstBudgetState.signatures.manager
                              ? `${sanitizeResponsible(sstBudgetState.signatures.manager.name, defaultLegalRepNameOnly)} (${sstBudgetState.signatures.manager.docNumber})`
                              : `${defaultLegalRepNameOnly}`}
                          </div>
                          {sstBudgetState.signatures.manager && (
                            <div className="text-[10px] font-mono text-emerald-700 mt-1">
                              Firmado: {sstBudgetState.signatures.manager.signedAt}
                            </div>
                          )}
                        </div>

                        <div>
                          {sstBudgetState.signatures.manager ? (
                            <span className="text-[10px] text-emerald-700 font-bold block text-center">
                              ✓ Aprobación y firma gerencial completas
                            </span>
                          ) : currentSimulatedRole === 'GERENCIA' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setGeneralDevolucionOpen(true)}
                                className="hidden"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const ev = new CustomEvent('open-budget-manager-sign');
                                  window.dispatchEvent(ev);
                                }}
                                className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow transition-all flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Aprobar y Firmar</span>
                              </button>
                              <BudgetManagerSignTrigger
                                managerName={sanitizeResponsible((sstBudgetState.signatures.manager as any)?.name, defaultLegalRepNameOnly)}
                                nit={organization?.nit || 'default'}
                                onSignComplete={() => {
                                  updateSstBudgetApproval(
                                    'APROBADO_GERENCIA',
                                    'Presupuesto anual formalmente aprobado por Gerencia General',
                                    'GERENCIA',
                                    sanitizeResponsible((sstBudgetState.signatures.manager as any)?.name, defaultLegalRepNameOnly)
                                  );
                                  handleSignAsParty('manager');
                                  updateStandardStatus('std-1.1.3', 'CUMPLE', 'Presupuesto integrado anual aprobado por Gerencia General (Dec. 1072 Art. 2.2.4.6.8 Numeral 4).');
                                  showNotification('🎉 ¡Presupuesto Anual Aprobado y Firmado Oficialmente por Gerencia General!', 'success');
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => setGeneralDevolucionOpen(!generalDevolucionOpen)}
                                className="py-1.5 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold"
                                title="Devolver con observaciones para correcciones"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-500 italic block text-center">
                              Cambie al rol Gerencia General para aprobar y firmar
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Gerencia general return form if toggled */}
                    {generalDevolucionOpen && (
                      <div className="pt-2 border-t border-slate-200 space-y-2 animate-in fade-in">
                        <label className="text-xs font-bold text-rose-700 block">
                          Observación General de Devolución para el Líder SST y Dirección Financiera:
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={generalDevolucionComment}
                            onChange={(e) => setGeneralDevolucionComment(e.target.value)}
                            placeholder="Ej: Se requiere justificar el incremento de partidas o ajustar montos en capacitación..."
                            className="flex-1 bg-white border border-rose-300 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-rose-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateSstBudgetApproval(
                                'RECHAZADO',
                                generalDevolucionComment || 'Devuelto por Gerencia General para ajustes presupuestales',
                                'GERENCIA',
                                sstBudgetState.signatures.manager?.name || 'Gerencia General'
                              );
                              setGeneralDevolucionOpen(false);
                              setGeneralDevolucionComment('');
                              showNotification('⚠️ Presupuesto devuelto a Líder SST con observaciones.', 'warning');
                            }}
                            className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0"
                          >
                            Confirmar Devolución
                          </button>
                          <button
                            type="button"
                            onClick={() => setGeneralDevolucionOpen(false)}
                            className="px-2 py-2 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 text-xs"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Filters and Add Button */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap rounded-lg bg-white p-0.5 border border-slate-200 text-xs font-semibold gap-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSystemFilter('ALL')}
                    className={`px-3 py-1.5 rounded-md transition-all ${
                      selectedSystemFilter === 'ALL' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Todos ({countAll})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSystemFilter('SST')}
                    className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
                      selectedSystemFilter === 'SST' ? 'bg-orange-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <HardHat className="w-3.5 h-3.5" />
                    <span>SG-SST ({countSst})</span>
                  </button>

                  {isPesvActive && (
                    <button
                      type="button"
                      onClick={() => setSelectedSystemFilter('PESV')}
                      className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
                        selectedSystemFilter === 'PESV' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Car className="w-3.5 h-3.5" />
                      <span>Vial PESV ({countPesv})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedSystemFilter('AMBIENTAL')}
                    className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
                      selectedSystemFilter === 'AMBIENTAL' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Leaf className="w-3.5 h-3.5" />
                    <span>Ambiental ({countAmb})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSystemFilter('TRANSVERSAL')}
                    className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1.5 ${
                      selectedSystemFilter === 'TRANSVERSAL' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Transversales ({countTrans})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(null);
                    setFormConcept('');
                    setFormDesc('');
                    setFormPlanned(5000000);
                    setFormIsAllSystems(false);
                    setShowAddForm(!showAddForm);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Nuevo Rubro</span>
                </button>
              </div>

              {/* Items Table */}
              <div className="glass-card rounded-xl border border-slate-300 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="p-3">Sistema / Categoría</th>
                        <th className="p-3">Concepto & Marco Legal</th>
                        <th className="p-3">Responsable</th>
                        <th className="p-3 text-right">
                          <div>Presupuestado</div>
                          <div className="text-[9px] text-slate-400 font-normal">Aprobado Base</div>
                        </th>
                        <th className="p-3 text-right">
                          <div>Ejecutado</div>
                          <div className="text-[9px] text-emerald-600 font-normal">Acumulado</div>
                        </th>
                        <th className="p-3 text-right">
                          <div>Saldo Disponible</div>
                          <div className="text-[9px] text-slate-400 font-normal">Remanente</div>
                        </th>
                        <th className="p-3 text-center">Avance</th>
                        <th className="p-3 text-center">Estado</th>
                        <th className="p-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredItems.map(item => {
                        const percent = item.plannedAmount > 0 ? (item.executedAmount / item.plannedAmount) * 100 : 0;
                        const isObserved = Boolean(item.hasObservation && !item.observationResolved);
                        const isResolved = Boolean(item.observationResolved);
                        const balance = item.plannedAmount - item.executedAmount;
                        const isOver = balance < 0;

                        return (
                          <tr
                            key={item.id}
                            className={`transition-all ${
                              isObserved
                                ? 'bg-rose-50 border-l-4 border-rose-500 ring-1 ring-rose-200'
                                : isResolved
                                ? 'bg-emerald-50 border-l-4 border-emerald-500'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="p-3 align-top whitespace-nowrap">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                                item.isAllSystems
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : item.system === 'SST'
                                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                                  : 'bg-teal-50 text-teal-700 border-teal-200'
                              }`}>
                                {item.isAllSystems ? 'TRANSVERSAL' : item.system} • {item.category}
                              </span>
                              <span className="block text-[10px] text-slate-500 mt-1 font-mono">
                                {item.quarter}
                              </span>
                            </td>

                            <td className="p-3 align-top max-w-sm">
                              <div className="font-semibold text-slate-900">{item.concept}</div>
                              <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{item.description}</div>
                              <div className="text-[10px] text-slate-500 font-mono mt-1">
                                {item.decreto1072Rel}
                                {item.pesvRel && <span> • {item.pesvRel}</span>}
                              </div>

                              {/* Observation Callout if flagged */}
                              {isObserved && (
                                <div className="mt-2 p-2 rounded bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
                                  <div className="font-bold flex items-center gap-1 text-rose-700">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    <span>Observación Gerencial:</span>
                                  </div>
                                  <p className="mt-0.5 italic">"{item.observationComment}"</p>
                                  
                                  <div className="mt-2 flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(item)}
                                      className="px-2 py-1 rounded bg-slate-50 hover:bg-slate-100 text-slate-900 font-semibold text-[10px] border border-slate-300"
                                    >
                                      Editar Rubro
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => resolveBudgetItemObservation(item.id)}
                                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shadow"
                                    >
                                      ✓ Marcar como Corregido / Subsanado
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Resolved Callout */}
                              {isResolved && (
                                <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                  <Check className="w-3 h-3 text-emerald-700" />
                                  <span>Subsanado y enviado a Gerencia ({item.resolvedAt})</span>
                                </div>
                              )}
                            </td>

                            <td className="p-3 align-top whitespace-nowrap text-[11px] text-slate-700">
                              {item.responsible}
                            </td>

                            {/* Presupuestado (Aprobado de Referencia) */}
                            <td className="p-3 align-top text-right whitespace-nowrap font-mono text-slate-900 font-semibold">
                              ${item.plannedAmount.toLocaleString('es-CO')}
                            </td>

                            {/* Ejecutado Acumulado con Trigger Interactivo */}
                            <td className="p-3 align-top text-right whitespace-nowrap">
                              <div className="font-mono text-emerald-700 font-bold">
                                ${item.executedAmount.toLocaleString('es-CO')}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenExecutionModal(item)}
                                className="mt-1 text-[10px] font-semibold text-teal-700 hover:text-teal-900 bg-teal-50 hover:bg-teal-100 px-2 py-0.5 rounded border border-teal-200 inline-flex items-center gap-1 transition-all"
                                title="Registrar gastos / desembolsos o editar ejecutado"
                              >
                                <Receipt className="w-2.5 h-2.5 text-teal-600" />
                                <span>{item.executions && item.executions.length > 0 ? `${item.executions.length} soporte(s)` : 'Registrar'}</span>
                              </button>
                            </td>

                            {/* Saldo Disponible */}
                            <td className="p-3 align-top text-right whitespace-nowrap">
                              <div className={`font-mono font-bold ${isOver ? 'text-rose-600' : 'text-slate-800'}`}>
                                {isOver ? '-' : ''}${Math.abs(balance).toLocaleString('es-CO')}
                              </div>
                              <span className={`inline-block text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                                isOver ? 'bg-rose-100 text-rose-800' : balance === 0 ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'
                              }`}>
                                {isOver ? 'Sobregiro' : balance === 0 ? 'Agotado' : 'Disponible'}
                              </span>
                            </td>

                            {/* Avance % */}
                            <td className="p-3 align-top text-center whitespace-nowrap">
                              <span className={`font-mono text-xs font-bold ${percent > 100 ? 'text-rose-600' : percent >= 80 ? 'text-amber-600' : 'text-slate-800'}`}>
                                {percent.toFixed(0)}%
                              </span>
                              <div className="w-16 bg-slate-100 rounded-full h-1.5 mx-auto mt-1 overflow-hidden">
                                <div
                                  className={`h-1.5 rounded-full ${percent > 100 ? 'bg-rose-500' : percent >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                  style={{ width: `${Math.min(percent, 100)}%` }}
                                />
                              </div>
                            </td>

                            {/* Estado */}
                            <td className="p-3 align-top text-center whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                item.status === 'EJECUTADO' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                item.status === 'EN_EJECUCION' ? 'bg-teal-50 text-teal-700 border border-teal-200' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {item.status}
                              </span>
                            </td>

                            {/* Acciones */}
                            <td className="p-3 align-top text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1">
                                {/* Botón directo de Ejecución */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenExecutionModal(item)}
                                  className="p-1.5 rounded bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200"
                                  title="Registrar gastos / desembolsos y ajustar ejecutado"
                                >
                                  <Receipt className="w-3 h-3" />
                                </button>

                                {/* Gerencia Observation button */}
                                {currentSimulatedRole === 'GERENCIA' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setObservingItemId(observingItemId === item.id ? null : item.id);
                                      setItemObservationText('');
                                    }}
                                    className="p-1.5 rounded bg-slate-100 text-amber-700 hover:bg-slate-200"
                                    title="Objetar / Devolver este rubro con observación"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                  </button>
                                )}

                                {/* In-situ Edit button */}
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(item)}
                                  className="p-1.5 rounded bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200"
                                  title="Editar este rubro"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => deleteSstBudgetItem(item.id)}
                                  className="p-1.5 rounded bg-slate-100 text-rose-700 hover:bg-rose-50"
                                  title="Eliminar rubro"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>

                              {/* Inline observation input box if active */}
                              {observingItemId === item.id && (
                                <div className="mt-2 text-left p-2 rounded bg-white border border-amber-200 space-y-1.5 shadow-md">
                                  <span className="text-[10px] font-bold text-amber-700 block">
                                    Objetar Rubro (Observación Gerencial):
                                  </span>
                                  <input
                                    type="text"
                                    autoFocus
                                    value={itemObservationText}
                                    onChange={(e) => setItemObservationText(e.target.value)}
                                    placeholder="Motivo de ajuste..."
                                    className="w-48 bg-slate-50 border border-slate-300 rounded p-1 text-xs text-slate-900"
                                  />
                                  <div className="flex justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setObservingItemId(null)}
                                      className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleFlagObservation(item.id)}
                                      className="px-2 py-0.5 rounded text-[10px] bg-amber-600 hover:bg-amber-500 text-white font-bold"
                                    >
                                      Enviar Observación
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* MODAL 1: NUEVO O EDITAR RUBRO (VENTANA EMERGENTE SIN SATURACIÓN VISUAL) */}
              {showAddForm && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                  <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
                    <form onSubmit={handleSaveItem}>
                      <div className="px-6 py-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                            <DollarSign className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold">
                              {editingItem ? `Editar Rubro Presupuestal` : 'Nuevo Rubro Presupuestal'}
                            </h3>
                            <p className="text-[11px] text-slate-300">
                              {editingItem ? editingItem.concept : 'Defina el monto aprobado de referencia y características del rubro'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddForm(false);
                            setEditingItem(null);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Sistema Principal *</label>
                            <select
                              value={formSystem}
                              onChange={(e) => setFormSystem(e.target.value as BudgetSystem)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-emerald-500"
                            >
                              <option value="SST">SG-SST (Dec. 1072 / Res. 0312)</option>
                              {isPesvActive && <option value="PESV">PESV Vial (Res. 40595/2022)</option>}
                              <option value="AMBIENTAL">Gestión Ambiental / RESPEL</option>
                            </select>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Categoría de Recurso *</label>
                            <select
                              value={formCategory}
                              onChange={(e) => setFormCategory(e.target.value as BudgetResourceCategory)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-emerald-500"
                            >
                              <option value="HUMANO">Recursos Humanos / Asesoría</option>
                              <option value="TECNICO">Recursos Técnicos / Mediciones</option>
                              <option value="FISICO">Recursos Físicos / Equipos</option>
                              <option value="MEDICO">Evaluaciones Médicas</option>
                              <option value="EPP">Elementos de Protección EPP</option>
                              <option value="CAPACITACION">Capacitación y Entrenamiento</option>
                              <option value="EMERGENCIAS">Plan de Emergencias / Brigada</option>
                              <option value="FINANCIERO">Financiero Directo</option>
                            </select>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Periodo / Periodicidad</label>
                            <select
                              value={formQuarter}
                              onChange={(e) => setFormQuarter(e.target.value as any)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-emerald-500"
                            >
                              <option value="ANUAL">Anual (Vigencia Completa)</option>
                              <option value="Q1">Trimestre 1 (Q1)</option>
                              <option value="Q2">Trimestre 2 (Q2)</option>
                              <option value="Q3">Trimestre 3 (Q3)</option>
                              <option value="Q4">Trimestre 4 (Q4)</option>
                            </select>
                          </div>

                          <div className="sm:col-span-3">
                            <label className="font-semibold text-slate-700 block mb-1">Concepto del Rubro *</label>
                            <input
                              type="text"
                              required
                              value={formConcept}
                              onChange={(e) => setFormConcept(e.target.value)}
                              placeholder="Ej: Mantenimiento preventivo e inspección de vehículos..."
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-emerald-500"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="font-semibold text-slate-700 block mb-1">
                              Presupuesto Aprobado de Referencia (COP) *
                            </label>
                            <input
                              type="number"
                              required
                              min={100000}
                              step={50000}
                              value={formPlanned}
                              onChange={(e) => setFormPlanned(Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500"
                            />
                            <span className="text-[10px] text-slate-500 mt-0.5 block">
                              Base fija oficial de referencia para cálculo de saldos y porcentajes
                            </span>
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">
                              Monto Ejecutado Acumulado (COP)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step={50000}
                              value={formExecuted}
                              onChange={(e) => setFormExecuted(Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-emerald-800 font-mono font-bold text-sm focus:ring-2 focus:ring-emerald-500"
                            />
                            <span className="text-[10px] text-slate-500 mt-0.5 block">
                              Se puede actualizar aquí o por desembolsos
                            </span>
                          </div>

                          {/* Live Calculation Feedback Card */}
                          <div className="sm:col-span-3 p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 gap-2 text-center">
                            <div>
                              <span className="text-[10px] text-slate-500 block uppercase font-bold">Presupuestado</span>
                              <span className="text-xs font-mono font-bold text-slate-800">
                                ${Number(formPlanned || 0).toLocaleString('es-CO')}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 block uppercase font-bold">Ejecutado</span>
                              <span className="text-xs font-mono font-bold text-emerald-700">
                                ${Number(formExecuted || 0).toLocaleString('es-CO')}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] text-slate-500 block uppercase font-bold">Saldo Disponible</span>
                              {(() => {
                                const bal = Number(formPlanned || 0) - Number(formExecuted || 0);
                                const pct = Number(formPlanned || 0) > 0 ? (Number(formExecuted || 0) / Number(formPlanned || 0)) * 100 : 0;
                                return (
                                  <div>
                                    <span className={`text-xs font-mono font-bold ${bal < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                                      ${bal.toLocaleString('es-CO')}
                                    </span>
                                    <span className="text-[10px] text-slate-500 ml-1">({pct.toFixed(0)}%)</span>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="font-semibold text-slate-700 block mb-1">Descripción y Justificación</label>
                            <input
                              type="text"
                              value={formDesc}
                              onChange={(e) => setFormDesc(e.target.value)}
                              placeholder="Detalles sobre entregables, cotizaciones o alcance..."
                              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="font-semibold text-slate-700 block mb-1">Responsable del Rubro</label>
                            <MasterWorkerDropdown
                              value={sanitizeResponsible(formResponsible, defaultSstLeader)}
                              onChange={(val) => setFormResponsible(val)}
                            />
                          </div>

                          <div className="sm:col-span-3 pt-1">
                            <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-lg bg-purple-50/50 border border-purple-200">
                              <input
                                type="checkbox"
                                checked={formIsAllSystems}
                                onChange={(e) => setFormIsAllSystems(e.target.checked)}
                                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-white border-slate-300"
                              />
                              <span className="text-xs text-purple-800 font-medium">
                                <strong>Aplicar a todos los sistemas integrados transversalmente</strong> (SST + Vial PESV + Ambiental + ISO)
                              </span>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddForm(false);
                            setEditingItem(null);
                          }}
                          className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition-all flex items-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>{editingItem ? 'Guardar Cambios' : 'Crear Rubro'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* MODAL 2: GESTIÓN DE EJECUCIÓN, DESEMBOLSOS Y EVIDENCIAS POR RUBRO */}
              {itemForExecutionModal && (
                <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                  <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
                    {/* Header */}
                    <div className="px-6 py-4 bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-white/10 text-teal-300">
                          <Receipt className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold">Gestión de Ejecución Presupuestal</h3>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-teal-200 border border-teal-400/30">
                              {itemForExecutionModal.system} • {itemForExecutionModal.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-teal-100 mt-0.5 max-w-md truncate">
                            {itemForExecutionModal.concept}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setItemForExecutionModal(null)}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Status Summary Bar */}
                    <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-sm">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Presupuesto Aprobado</span>
                        <span className="font-mono font-bold text-slate-900 text-xs">
                          ${itemForExecutionModal.plannedAmount.toLocaleString('es-CO')}
                        </span>
                        <span className="block text-[9px] text-slate-400">Referencia Fija</span>
                      </div>

                      <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-sm">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Ejecutado Actual</span>
                        <span className="font-mono font-bold text-emerald-700 text-xs">
                          ${itemForExecutionModal.executedAmount.toLocaleString('es-CO')}
                        </span>
                        <span className="block text-[9px] text-emerald-600 font-semibold">
                          {itemForExecutionModal.plannedAmount > 0
                            ? ((itemForExecutionModal.executedAmount / itemForExecutionModal.plannedAmount) * 100).toFixed(0)
                            : 0}% del total
                        </span>
                      </div>

                      {(() => {
                        const bal = itemForExecutionModal.plannedAmount - itemForExecutionModal.executedAmount;
                        const isOver = bal < 0;
                        return (
                          <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-sm">
                            <span className="text-[10px] text-slate-500 block uppercase font-bold">Saldo Disponible</span>
                            <span className={`font-mono font-bold text-xs ${isOver ? 'text-rose-600' : 'text-slate-900'}`}>
                              {isOver ? '-' : ''}${Math.abs(bal).toLocaleString('es-CO')}
                            </span>
                            <span className={`block text-[9px] font-semibold ${isOver ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {isOver ? 'Sobregiro' : 'Remanente'}
                            </span>
                          </div>
                        );
                      })()}

                      <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-sm">
                        <span className="text-[10px] text-slate-500 block uppercase font-bold">Estado</span>
                        <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                          itemForExecutionModal.status === 'EJECUTADO' ? 'bg-emerald-100 text-emerald-800' :
                          itemForExecutionModal.status === 'EN_EJECUCION' ? 'bg-teal-100 text-teal-800' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {itemForExecutionModal.status}
                        </span>
                        <span className="block text-[9px] text-slate-400 mt-0.5">Automático</span>
                      </div>
                    </div>

                    {/* Tabs inside Execution Modal */}
                    <div className="flex border-b border-slate-200 px-6 pt-3 bg-white gap-4 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setExecutionTab('ADD_EXPENSE')}
                        className={`pb-2.5 border-b-2 flex items-center gap-1.5 transition-all ${
                          executionTab === 'ADD_EXPENSE'
                            ? 'border-teal-600 text-teal-700'
                            : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Registrar Gasto / Desembolso</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setExecutionTab('DIRECT_EDIT')}
                        className={`pb-2.5 border-b-2 flex items-center gap-1.5 transition-all ${
                          executionTab === 'DIRECT_EDIT'
                            ? 'border-teal-600 text-teal-700'
                            : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Ajustar Monto Acumulado Directamente</span>
                      </button>
                    </div>

                    {/* Form Content */}
                    <form onSubmit={handleSaveExecution}>
                      <div className="p-6 space-y-4 max-h-[55vh] overflow-y-auto text-xs">
                        {executionTab === 'ADD_EXPENSE' ? (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">
                                  Valor del Desembolso (COP) *
                                </label>
                                <input
                                  type="number"
                                  required
                                  min={1000}
                                  step={1000}
                                  value={expenseAmount || ''}
                                  onChange={(e) => setExpenseAmount(Number(e.target.value))}
                                  placeholder="Ej: 850000"
                                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-900 font-mono font-bold text-sm focus:ring-2 focus:ring-teal-500"
                                />
                                {expenseAmount > 0 && (
                                  <span className="text-[10px] text-teal-700 mt-1 block font-mono">
                                    Nuevo total ejecutado será: ${(itemForExecutionModal.executedAmount + expenseAmount).toLocaleString('es-CO')} COP
                                  </span>
                                )}
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">Fecha del Gasto / Factura *</label>
                                <input
                                  type="date"
                                  required
                                  value={expenseDate}
                                  onChange={(e) => setExpenseDate(e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-teal-500"
                                />
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">
                                  N° Factura / Orden / Comprobante
                                </label>
                                <input
                                  type="text"
                                  value={expenseInvoice}
                                  onChange={(e) => setExpenseInvoice(e.target.value)}
                                  placeholder="Ej: FAC-9821 o OC-2026-04"
                                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-teal-500"
                                />
                              </div>

                              <div>
                                <label className="font-semibold text-slate-700 block mb-1">
                                  Nombre de Evidencia / Archivo Soporte
                                </label>
                                <input
                                  type="text"
                                  value={expenseEvidenceName}
                                  onChange={(e) => setExpenseEvidenceName(e.target.value)}
                                  placeholder="Ej: factura_epp_enero_firmada.pdf"
                                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-teal-500"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label className="font-semibold text-slate-700 block mb-1">
                                  Descripción / Concepto del Desembolso
                                </label>
                                <input
                                  type="text"
                                  value={expenseDescription}
                                  onChange={(e) => setExpenseDescription(e.target.value)}
                                  placeholder="Ej: Adquisición de 12 arneses dieléctricos certificados..."
                                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-teal-500"
                                />
                              </div>
                            </div>

                            {/* Previous Disbursements Table */}
                            <div className="pt-2">
                              <h4 className="font-bold text-slate-800 mb-2 flex items-center justify-between text-xs">
                                <span>Historial de Desembolsos y Evidencias ({itemForExecutionModal.executions?.length || 0})</span>
                                <span className="text-[10px] text-slate-500 font-normal">Trazabilidad oficial por rubro</span>
                              </h4>

                              {itemForExecutionModal.executions && itemForExecutionModal.executions.length > 0 ? (
                                <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                                  <table className="w-full text-left text-[11px]">
                                    <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-600 border-b border-slate-200">
                                      <tr>
                                        <th className="p-2">Fecha</th>
                                        <th className="p-2">Concepto / Soporte</th>
                                        <th className="p-2 text-right">Monto</th>
                                        <th className="p-2">Registrado Por</th>
                                        <th className="p-2 text-center">Acción</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {itemForExecutionModal.executions.map(exec => (
                                        <tr key={exec.id} className="hover:bg-slate-50">
                                          <td className="p-2 whitespace-nowrap font-mono text-slate-600">{exec.date}</td>
                                          <td className="p-2">
                                            <div className="font-semibold text-slate-800">{exec.description}</div>
                                            <div className="text-[10px] text-slate-500">
                                              {exec.invoiceNumber && <span className="font-mono">Doc: {exec.invoiceNumber}</span>}
                                              {exec.evidenceName && <span> • Archivo: {exec.evidenceName}</span>}
                                            </div>
                                          </td>
                                          <td className="p-2 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                                            ${exec.amount.toLocaleString('es-CO')}
                                          </td>
                                          <td className="p-2 text-[10px] text-slate-600">
                                            {exec.registeredBy}
                                          </td>
                                          <td className="p-2 text-center">
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteExecutionRecord(exec.id)}
                                              className="p-1 rounded text-rose-600 hover:bg-rose-50"
                                              title="Eliminar este desembolso"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <div className="p-3 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-center text-slate-500 text-[11px]">
                                  Aún no se han registrado desembolsos individuales para este rubro. Ingrese el primero arriba.
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                              <strong>Nota de Auditoría:</strong> Al ajustar directamente el valor acumulado, se recalculan el saldo y el porcentaje de avance inmediatamente. El cambio quedará registrado en el historial de trazabilidad del presupuesto.
                            </div>

                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">
                                Nuevo Valor Total Ejecutado (COP) *
                              </label>
                              <input
                                type="number"
                                required
                                min={0}
                                step={10000}
                                value={directExecutedValue}
                                onChange={(e) => setDirectExecutedValue(Number(e.target.value))}
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-emerald-800 font-mono font-bold text-sm focus:ring-2 focus:ring-teal-500"
                              />
                            </div>

                            {/* Recalculated Preview */}
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3 text-center">
                              <div>
                                <span className="text-[10px] text-slate-500 block uppercase font-bold">Nuevo Saldo Disponible</span>
                                {(() => {
                                  const newBal = itemForExecutionModal.plannedAmount - directExecutedValue;
                                  return (
                                    <span className={`text-xs font-mono font-bold ${newBal < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                                      ${newBal.toLocaleString('es-CO')} COP
                                    </span>
                                  );
                                })()}
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block uppercase font-bold">Nuevo Avance</span>
                                {(() => {
                                  const newPct = itemForExecutionModal.plannedAmount > 0
                                    ? (directExecutedValue / itemForExecutionModal.plannedAmount) * 100
                                    : 0;
                                  return (
                                    <span className="text-xs font-mono font-bold text-teal-700">
                                      {newPct.toFixed(1)}%
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>

                            <div>
                              <label className="font-semibold text-slate-700 block mb-1">
                                Motivo o Justificación del Ajuste * (Requerido para Trazabilidad)
                              </label>
                              <input
                                type="text"
                                required
                                value={directExecutedReason}
                                onChange={(e) => setDirectExecutedReason(e.target.value)}
                                placeholder="Ej: Conciliación contable de pagos ejecutados en el trimestre..."
                                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-slate-800 focus:ring-2 focus:ring-teal-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Footer Buttons */}
                      <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setItemForExecutionModal(null)}
                          className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition-all flex items-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {executionTab === 'ADD_EXPENSE' ? 'Guardar Desembolso' : 'Aplicar Ajuste'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB: HISTORIAL Y VERSIONES ARCHIVADAS DEL PRESUPUESTO          */}
          {/* ============================================================== */}
          {modalTab === 'HISTORY' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <History className="w-4 h-4 text-teal-700" />
                    Trazabilidad de Aprobaciones y Registro de Versiones Oficiales
                  </h3>
                  <span className="text-[11px] font-mono text-slate-600">
                    Versión Actual: v{sstBudgetState.version || 1}.0
                  </span>
                </div>
                <p className="text-xs text-slate-700">
                  Registro cronológico de quién formuló, revisó, aprobó o reabrió el presupuesto, junto con la custodia inmutable de versiones previas completamente firmadas.
                </p>
              </div>

              {/* Archived Versions Table */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    Versiones Previas Archivadas (Documentos Originales Intactos)
                  </h4>
                  <span className="text-[11px] text-slate-500 font-semibold">
                    {sstBudgetState.archivedVersions?.length || 0} versión(es) archivada(s)
                  </span>
                </div>

                {(!sstBudgetState.archivedVersions || sstBudgetState.archivedVersions.length === 0) ? (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-center text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-700">Actualmente no existen versiones anteriores archivadas.</p>
                    <p className="text-[11px] text-slate-500">
                      Cuando la versión v{sstBudgetState.version || 1}.0 esté completamente firmada y se cree una nueva versión para modificar rubros, la versión original quedará preservada aquí inmutable con todas sus firmas digitales y soportes legales.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                          <th className="p-2.5 font-bold">Versión</th>
                          <th className="p-2.5 font-bold">Fecha Archivo</th>
                          <th className="p-2.5 font-bold">Archivado Por</th>
                          <th className="p-2.5 font-bold">Motivo de la Nueva Versión</th>
                          <th className="p-2.5 font-bold text-right">Rubros / Total</th>
                          <th className="p-2.5 font-bold text-center">Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sstBudgetState.archivedVersions.map((v) => {
                          const vTotal = v.items.reduce((acc, curr) => acc + curr.plannedAmount, 0);
                          return (
                            <tr key={v.version} className="border-b border-slate-100 hover:bg-slate-50">
                              <td className="p-2.5 font-bold font-mono text-teal-700">
                                v{v.version}.0
                              </td>
                              <td className="p-2.5 text-slate-600 font-mono text-[11px]">
                                {v.archivedAt}
                              </td>
                              <td className="p-2.5 text-slate-700">
                                {v.archivedBy}
                              </td>
                              <td className="p-2.5 text-slate-600 max-w-xs truncate" title={v.reason}>
                                "{v.reason}"
                              </td>
                              <td className="p-2.5 text-right font-mono font-semibold text-slate-900">
                                {v.items.length} rubros • ${vTotal.toLocaleString('es-CO')}
                              </td>
                              <td className="p-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => setViewingArchivedVersion(v)}
                                  className="px-2.5 py-1 rounded bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-[11px] transition-colors"
                                >
                                  Ver Copia Original
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Approval & Actions Audit Trail */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                  Registro de Auditoría de Acciones y Aprobaciones
                </h4>

                <div className="space-y-2">
                  {(sstBudgetState.history || []).map((entry) => (
                    <div key={entry.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold border bg-teal-50 text-teal-800 border-teal-200">
                            {entry.action}
                          </span>
                          <span className="font-bold text-slate-800">{entry.userName}</span>
                          <span className="text-[11px] text-slate-500 font-medium">({entry.role})</span>
                        </div>
                        {entry.comment && (
                          <p className="text-slate-600 text-xs mt-1">
                            {entry.comment}
                          </p>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono shrink-0">
                        {entry.timestamp}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: COPASST (REVISIONES EN REUNIONES MENSUALES) */}
          {/* ============================================================== */}
          {modalTab === 'COPASST' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Users className="w-4 h-4 text-teal-700" />
                    Trazabilidad de Revisión de Recursos en Reuniones Mensuales del COPASST
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-semibold">
                    Res. 2013/86 & Dec. 1072 Art. 2.2.4.6.11
                  </span>
                </div>
                <p className="text-xs text-slate-700">
                  En cumplimiento de sus funciones de veeduría y promoción, el <strong>COPASST revisa la asignación y ejecución del presupuesto en cada una de sus reuniones mensuales ordinarias</strong>. Aquí se asienta la constancia formal de dicha revisión para el acta correspondiente.
                </p>
              </div>

              {/* Form to log monthly COPASST review */}
              <form onSubmit={handleSaveCopasstReview} className="glass-card p-4 rounded-xl border border-slate-300 space-y-3">
                <h4 className="text-xs font-bold text-teal-700 uppercase tracking-wider">
                  + Registrar Revisión de Presupuesto en Reunión Mensual del COPASST
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Fecha de la Reunión *</label>
                    <input
                      type="date"
                      required
                      value={copMeetingDate}
                      onChange={(e) => setCopMeetingDate(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Número de Acta *</label>
                    <input
                      type="text"
                      required
                      value={copActaNumber}
                      onChange={(e) => setCopActaNumber(e.target.value)}
                      placeholder="Ej: Acta Ordinaria No. 04"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Presentado / Revisado Por</label>
                    <input
                      type="text"
                      required
                      value={copReviewedBy}
                      onChange={(e) => setCopReviewedBy(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Concepto del COPASST</label>
                    <select
                      value={copStatus}
                      onChange={(e) => setCopStatus(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                    >
                      <option value="CONFORME">✓ Conforme y Viable</option>
                      <option value="CON_OBSERVACIONES">⚠️ Con Recomendaciones de Ajuste</option>
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="font-semibold text-slate-700 block mb-1">
                      Observaciones y Recomendaciones del COPASST en la Reunión *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={copObservations}
                      onChange={(e) => setCopObservations(e.target.value)}
                      placeholder="Ej: El comité constató la dotación de EPP del trimestre y recomendó priorizar la capacitación en manejo defensivo para conductores..."
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow"
                  >
                    Asentar Constancia en Historial del COPASST
                  </button>
                </div>
              </form>

              {/* Log History of COPASST Reviews */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Historial de Revisiones del COPASST Asentadas
                </h4>

                {(sstBudgetState.copasstReviews || []).map(rev => (
                  <div key={rev.id} className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-teal-700 font-bold">{rev.actaNumber}</span>
                        <span className="text-slate-600">• Fecha: {rev.meetingDate}</span>
                        <span className="text-slate-700 font-medium">({rev.reviewedBy})</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        rev.status === 'CONFORME'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {rev.status}
                      </span>
                    </div>

                    <p className="text-slate-700 text-xs italic bg-slate-50 p-2.5 rounded border border-slate-200">
                      "{rev.observations}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: REPORTE OFICIAL MEMBRETADO (PRINT / PDF) */}
          {/* ============================================================== */}
          {modalTab === 'REPORT' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2">
                <button
                  type="button"
                  onClick={() => setModalTab('ITEMS')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>← Volver a Rubros Presupuestales</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Guardar en PDF</span>
                </button>
              </div>

              {/* Printable Document Paper */}
              <div id="printable-isolated-document" className="bg-white text-slate-950 rounded-2xl p-6 sm:p-10 shadow-2xl font-sans text-xs leading-relaxed border border-slate-300 print:shadow-none print:border-none print:p-0">
                {/* Header */}
                <div className="border-b-2 border-slate-900 pb-4 mb-5 flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex items-center gap-4">
                    <CompanyDocumentLogo showCompanyName={false} align="left" size="md" />
                    <div>
                      <h1 className="text-base font-black uppercase text-slate-900 tracking-tight">
                        {organization.name}
                      </h1>
                      <p className="text-[11px] text-slate-600 font-mono">
                        NIT: {organization.nit} • Actividad Económica: {organization.ciiu}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Sede: {organization.sites[0]?.name} ({organization.sites[0]?.city})
                      </p>
                    </div>
                  </div>
                  <div className="text-right sm:self-start shrink-0">
                    <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-900 border border-slate-300 rounded font-mono text-[10px] font-bold">
                      FORMATO: FT-SST-003
                    </span>
                    <span className="block text-[10px] text-slate-600 mt-1 font-mono font-bold">
                      Presupuesto v{sstBudgetState.version || 1}.0 — Vigencia {sstBudgetState.fiscalYear}
                    </span>
                  </div>
                </div>

                <div className="text-center my-4 space-y-1">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                    ACTA OFICIAL DE ASIGNACIÓN Y EJECUCIÓN DE RECURSOS PARA EL SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST) {isPesvActive ? 'Y PLAN ESTRATÉGICO DE SEGURIDAD VIAL (PESV)' : ''}
                  </h2>
                  <p className="text-[11px] text-slate-600 italic">
                    Conforme al Decreto 1072 de 2015 (Art. 2.2.4.6.8 Numeral 4) y la Resolución 0312 de 2019 (Estándar 1.1.3) {isPesvActive ? 'y la Resolución 40595 de 2022' : ''}
                  </p>
                </div>

                {/* Table in Document */}
                <div className="my-5 overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-300 text-[10px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900 font-bold">
                        <th className="border border-slate-300 p-2 text-left">Sistema / Recurso</th>
                        <th className="border border-slate-300 p-2 text-left">Concepto & Marco Legal</th>
                        <th className="border border-slate-300 p-2 text-left">Periodo</th>
                        <th className="border border-slate-300 p-2 text-right">Presupuestado</th>
                        <th className="border border-slate-300 p-2 text-right">Ejecutado</th>
                        <th className="border border-slate-300 p-2 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredItems.map(item => (
                        <tr key={item.id} className="border border-slate-300">
                          <td className="border border-slate-300 p-2 font-bold">
                            {item.isAllSystems ? 'TRANSVERSAL' : item.system} • {item.category}
                          </td>
                          <td className="border border-slate-300 p-2">
                            <strong>{item.concept}</strong><br />
                            <span className="text-slate-600">{item.decreto1072Rel}</span>
                          </td>
                          <td className="border border-slate-300 p-2">{item.quarter}</td>
                          <td className="border border-slate-300 p-2 text-right font-mono font-bold">
                            ${item.plannedAmount.toLocaleString('es-CO')}
                          </td>
                          <td className="border border-slate-300 p-2 text-right font-mono">
                            ${item.executedAmount.toLocaleString('es-CO')}
                          </td>
                          <td className="border border-slate-300 p-2 text-center font-bold">{item.status}</td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-bold border-t-2 border-slate-200">
                        <td colSpan={3} className="p-2 text-right">TOTAL CONSOLIDADO {sstBudgetState.fiscalYear}:</td>
                        <td className="p-2 text-right font-mono">${totalPlanned.toLocaleString('es-CO')} COP</td>
                        <td className="p-2 text-right font-mono">${totalExecuted.toLocaleString('es-CO')} COP</td>
                        <td className="p-2 text-center font-mono">{executionPercentage.toFixed(1)}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* COPASST Review Log Section in Printable */}
                <div className="my-6 p-3 rounded border border-slate-300 bg-slate-50 text-[10px] space-y-1">
                  <strong>Constancias de Veeduría Mensual por el COPASST:</strong>
                  {(sstBudgetState.copasstReviews || []).map(r => (
                    <div key={r.id} className="border-b border-slate-200 pb-1 pt-1">
                      <strong>{r.actaNumber} ({r.meetingDate}):</strong> {r.observations} — <em>Concepto: {r.status}</em>
                    </div>
                  ))}
                </div>

                {/* Signatures Columns (2 or 3 depending on requiresFin) */}
                <div className={`grid ${requiresFin ? 'grid-cols-3' : 'grid-cols-2'} gap-6 pt-10 mt-6 border-t border-slate-300 text-[10px]`}>
                  {/* Gerencia */}
                  <div className="space-y-1 border-t border-slate-200 pt-2">
                    <p className="font-bold text-slate-900 leading-tight">
                      {sanitizeResponsible(sstBudgetState.signatures.manager?.name, defaultLegalRepNameOnly)}
                    </p>
                    <p className="text-slate-600">Representante Legal / Gerente General</p>
                    <p className="text-slate-600 font-mono">C.C. {sstBudgetState.signatures.manager?.docNumber || sstResponsible.managerDocNumber || 'N/A'}</p>
                    {sstBudgetState.signatures.manager && (
                      <p className="text-emerald-700 font-mono font-bold">
                        ✓ Firmado: {sstBudgetState.signatures.manager.signedAt}<br />
                        <span className="text-[9px] text-slate-600">{sstBudgetState.signatures.manager.token}</span>
                      </p>
                    )}
                  </div>

                  {/* Finanzas (Only if requiresFin) */}
                  {requiresFin && (
                    <div className="space-y-1 border-t border-slate-200 pt-2">
                      <p className="font-bold text-slate-900 leading-tight">
                        {sanitizeResponsible(sstBudgetState.financialOfficerName, 'Director Financiero')}
                      </p>
                      <p className="text-slate-600">{sstBudgetState.financialRoleTitle}</p>
                      <p className="text-slate-600 font-mono">Doc: {sstBudgetState.financialOfficerDoc}</p>
                      {sstBudgetState.signatures.financial && (
                        <p className="text-emerald-700 font-mono font-bold">
                          ✓ Firmado: {sstBudgetState.signatures.financial.signedAt}<br />
                          <span className="text-[9px] text-slate-600">{sstBudgetState.signatures.financial.token}</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* SST Leader */}
                  <div className="space-y-1 border-t border-slate-200 pt-2">
                    <p className="font-bold text-slate-900 leading-tight">
                      {sanitizeResponsible(sstBudgetState.signatures.sstLeader?.name, defaultSstLeaderNameOnly)}
                    </p>
                    <p className="text-slate-600">Líder del SG-SST</p>
                    <p className="text-slate-600 font-mono">Licencia: {sstBudgetState.signatures.sstLeader?.licenseNumber || sstResponsible.licenseNumber || 'N/A'}</p>
                    {sstBudgetState.signatures.sstLeader && (
                      <p className="text-emerald-700 font-mono font-bold">
                        ✓ Firmado: {sstBudgetState.signatures.sstLeader.signedAt}<br />
                        <span className="text-[9px] text-slate-600">{sstBudgetState.signatures.sstLeader.token}</span>
                      </p>
                    )}
                  </div>
                </div>

                {!requiresFin && (
                  <p className="text-[10px] text-slate-500 italic mt-4 text-center">
                    Nota: La organización no cuenta con departamento contable/financiero dedicado; la formulación técnica y la aprobación institucional son suscritas por el Líder del SG-SST y el Representante Legal conforme al Decreto 1072 de 2015.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ============================================================== */}
        {/* MODAL 1: REABRIR APROBACIÓN (MOTIVO OBLIGATORIO)              */}
        {/* ============================================================== */}
        {showReopenModal && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Reabrir Aprobación del Presupuesto</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReopenModal(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-600">
                Al reabrir la aprobación, el presupuesto regresará a estado <strong>BORRADOR</strong> para permitir ajustes o correcciones en las partidas. La reapertura y su justificación quedarán registradas en la auditoría.
              </p>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Motivo Obligatorio de Reapertura *
                </label>
                <textarea
                  rows={3}
                  required
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Describa detalladamente el motivo de la reapertura y los ajustes requeridos..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReopenModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!reopenReason.trim()}
                  onClick={() => {
                    if (!reopenReason.trim()) return;
                    reopenBudgetApproval(
                      reopenReason.trim(),
                      currentSimulatedRole,
                      getUserNameForRole(currentSimulatedRole)
                    );
                    setShowReopenModal(false);
                    setReopenReason('');
                    showNotification('✓ Aprobación reabierta. El presupuesto vuelve a estado Borrador para ajustes.', 'info');
                  }}
                  className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow transition-all"
                >
                  Confirmar Reapertura
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 2: CREAR NUEVA VERSIÓN (DOCUMENTO YA CERRADO Y FIRMADO)   */}
        {/* ============================================================== */}
        {showNewVersionModal && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
                    <Copy className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Crear Nueva Versión v{(sstBudgetState.version || 1) + 1}.0</h3>
                    <span className="text-[10px] text-slate-500 font-semibold">Conservando copia original v{sstBudgetState.version || 1}.0</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewVersionModal(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  Protección e Inmutabilidad Jurídica
                </p>
                <p className="text-[11px] text-emerald-800">
                  La versión actual <strong>v{sstBudgetState.version || 1}.0</strong> quedará archivada de forma definitiva con todas sus firmas originales intactas. La nueva versión <strong>v{(sstBudgetState.version || 1) + 1}.0</strong> permitirá incorporar modificaciones y requerirá un nuevo ciclo de firmas.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Motivo de la Nueva Versión / Modificación *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newVersionReason}
                  onChange={(e) => setNewVersionReason(e.target.value)}
                  placeholder="Ej: Adición presupuestal para exámenes médicos periódicos y adecuación de infraestructura..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-none focus:border-teal-500 focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewVersionModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!newVersionReason.trim()}
                  onClick={() => {
                    if (!newVersionReason.trim()) return;
                    createNewBudgetVersion(
                      newVersionReason.trim(),
                      getUserNameForRole(currentSimulatedRole)
                    );
                    setShowNewVersionModal(false);
                    setNewVersionReason('');
                    showNotification(`🎉 Versión v${(sstBudgetState.version || 1) + 1}.0 creada. La copia original firmada fue archivada exitosamente.`, 'success');
                  }}
                  className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold shadow transition-all"
                >
                  Crear Versión v{(sstBudgetState.version || 1) + 1}.0
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MODAL 3: VISUALIZAR VERSIÓN ARCHIVADA ORIGINAL (SOLO LECTURA)  */}
        {/* ============================================================== */}
        {viewingArchivedVersion && (
          <div className="fixed inset-0 z-60 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden animate-in zoom-in-95">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded bg-teal-100 text-teal-800 font-mono font-bold flex items-center justify-center text-xs">
                    v{viewingArchivedVersion.version}.0
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Copia Original Archivada — Versión v{viewingArchivedVersion.version}.0
                    </h3>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Archivado el {viewingArchivedVersion.archivedAt} por {viewingArchivedVersion.archivedBy}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingArchivedVersion(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-4 text-xs">
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                  <span className="font-bold block text-[11px] uppercase tracking-wider">Motivo de la Sustitución / Versión:</span>
                  <p className="italic mt-0.5">"{viewingArchivedVersion.reason}"</p>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px]">
                        <th className="p-2">Sistema</th>
                        <th className="p-2">Concepto</th>
                        <th className="p-2">Periodo</th>
                        <th className="p-2 text-right">Presupuestado</th>
                        <th className="p-2 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {viewingArchivedVersion.items.map((it) => (
                        <tr key={it.id} className="border-b border-slate-100">
                          <td className="p-2 font-semibold text-slate-700">{it.system}</td>
                          <td className="p-2 font-medium text-slate-900">{it.concept}</td>
                          <td className="p-2 text-slate-600">{it.quarter}</td>
                          <td className="p-2 text-right font-mono font-semibold text-slate-900">
                            ${it.plannedAmount.toLocaleString('es-CO')}
                          </td>
                          <td className="p-2 text-center text-slate-600 font-semibold">{it.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Signatures contained in this version */}
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block">
                    Firmas Digitales Estampadas en Esta Versión Original:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2 bg-white rounded border border-slate-200">
                      <strong>Gerencia General:</strong>
                      <p className="text-slate-700">{viewingArchivedVersion.signatures.manager?.name || 'Firmado'}</p>
                      <p className="text-slate-500 font-mono text-[10px]">{viewingArchivedVersion.signatures.manager?.signedAt}</p>
                    </div>
                    <div className="p-2 bg-white rounded border border-slate-200">
                      <strong>Área Financiera:</strong>
                      <p className="text-slate-700">{viewingArchivedVersion.signatures.financial?.name || 'No requerida / N/A'}</p>
                      <p className="text-slate-500 font-mono text-[10px]">{viewingArchivedVersion.signatures.financial?.signedAt || '-'}</p>
                    </div>
                    <div className="p-2 bg-white rounded border border-slate-200">
                      <strong>Líder SG-SST:</strong>
                      <p className="text-slate-700">{viewingArchivedVersion.signatures.sstLeader?.name || 'Firmado'}</p>
                      <p className="text-slate-500 font-mono text-[10px]">{viewingArchivedVersion.signatures.sstLeader?.signedAt}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 border-t border-slate-200 bg-slate-50 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingArchivedVersion(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
                >
                  Cerrar Visor
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const BudgetManagerSignTrigger: React.FC<{
  managerName: string;
  nit: string;
  onSignComplete: () => void;
}> = ({ managerName, nit, onSignComplete }) => {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('open-budget-manager-sign', handler);
    return () => window.removeEventListener('open-budget-manager-sign', handler);
  }, []);
  return (
    <UniversalSignatureModal
      isOpen={open}
      title="Aprobación y Firma de Presupuesto SG-SST (1.1.3)"
      signerName={managerName || 'Gerencia General'}
      signerRole="Gerencia General / Representante Legal"
      docKey={`budget_manager_${nit}`}
      onClose={() => setOpen(false)}
      onConfirmDigital={() => onSignComplete()}
      onConfirmPhysical={() => onSignComplete()}
    />
  );
};
