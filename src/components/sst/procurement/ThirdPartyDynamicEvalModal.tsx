'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ContractorCompany,
  ThirdPartyType,
  ThirdPartyDynamicCriterion,
  ThirdPartyAttachedDocument,
  ThirdPartyEvaluationResult,
  CriterionComplianceValue
} from '@/types/procurement';
import { buildDynamicCriteriaForThirdParty } from '@/lib/procurement-mock';
import {
  ShieldCheck,
  X,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Plus,
  Trash2,
  FileText,
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface ThirdPartyDynamicEvalModalProps {
  contractor: ContractorCompany | null;
  defaultEvaluatorName: string;
  onClose: () => void;
  onSaveEvaluation: (contractorId: string, updates: Partial<ContractorCompany>) => void;
}

export const ThirdPartyDynamicEvalModal: React.FC<ThirdPartyDynamicEvalModalProps> = ({
  contractor,
  defaultEvaluatorName,
  onClose,
  onSaveEvaluation
}) => {
  const [thirdPartyType, setThirdPartyType] = useState<ThirdPartyType>('CONTRATISTA');
  const [entersFacilities, setEntersFacilities] = useState<boolean>(true);
  const [hasWorkersOnSite, setHasWorkersOnSite] = useState<boolean>(true);
  const [performsHighRiskTasks, setPerformsHighRiskTasks] = useState<boolean>(false);
  const [criteria, setCriteria] = useState<ThirdPartyDynamicCriterion[]>([]);
  const [documents, setDocuments] = useState<ThirdPartyAttachedDocument[]>([]);
  const [evaluatedBy, setEvaluatedBy] = useState<string>(defaultEvaluatorName);
  const [evaluatedAt, setEvaluatedAt] = useState<string>(new Date().toISOString().substring(0, 10));
  const [nextReevaluationDate, setNextReevaluationDate] = useState<string>(
    new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
  );
  const [evaluationResult, setEvaluationResult] = useState<ThirdPartyEvaluationResult>('APROBADO');
  const [evaluationJustification, setEvaluationJustification] = useState<string>('');
  const [observations, setObservations] = useState<string>('');

  // Form para adjuntar nuevo documento/evidencia
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState('CERTIFICADO_SGSST');
  const [newDocExp, setNewDocExp] = useState('');
  const [newDocFile, setNewDocFile] = useState('');

  // Form para agregar criterio personalizado opcional
  const [customRequirement, setCustomRequirement] = useState('');

  useEffect(() => {
    if (!contractor) return;
    const tType = contractor.thirdPartyType || 'CONTRATISTA';
    const enters = contractor.entersFacilities !== undefined ? contractor.entersFacilities : tType !== 'PROVEEDOR_BIENES';
    const workers = contractor.hasWorkersOnSite !== undefined ? contractor.hasWorkersOnSite : tType !== 'PROVEEDOR_BIENES';
    const highRisk = Boolean(contractor.performsHighRiskTasks);

    setThirdPartyType(tType);
    setEntersFacilities(enters);
    setHasWorkersOnSite(workers);
    setPerformsHighRiskTasks(highRisk);

    if (contractor.dynamicCriteria && contractor.dynamicCriteria.length > 0) {
      setCriteria(contractor.dynamicCriteria);
    } else {
      setCriteria(
        buildDynamicCriteriaForThirdParty({
          thirdPartyType: tType,
          entersFacilities: enters,
          hasWorkersOnSite: workers,
          performsHighRiskTasks: highRisk,
          serviceCategory: contractor.serviceCategory,
          activityDescription: contractor.activityDescription
        })
      );
    }

    setDocuments(contractor.documents || []);
    setEvaluatedBy(contractor.evaluatedBy || defaultEvaluatorName);
    setEvaluatedAt(contractor.evaluatedAt || new Date().toISOString().substring(0, 10));
    setNextReevaluationDate(
      contractor.nextReevaluationDate ||
        new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
    );
    setEvaluationResult(contractor.evaluationResult || 'APROBADO');
    setEvaluationJustification(contractor.evaluationJustification || '');
    setObservations(contractor.observations || '');
  }, [contractor, defaultEvaluatorName]);

  // Adaptar criterios automáticamente cuando cambian las condiciones de perfil
  const handleProfileConditionChange = (
    nextType: ThirdPartyType,
    nextEnters: boolean,
    nextWorkers: boolean,
    nextHighRisk: boolean
  ) => {
    setThirdPartyType(nextType);
    setEntersFacilities(nextEnters);
    setHasWorkersOnSite(nextWorkers);
    setPerformsHighRiskTasks(nextHighRisk);

    const rebuilt = buildDynamicCriteriaForThirdParty({
      thirdPartyType: nextType,
      entersFacilities: nextEnters,
      hasWorkersOnSite: nextWorkers,
      performsHighRiskTasks: nextHighRisk,
      serviceCategory: contractor?.serviceCategory,
      activityDescription: contractor?.activityDescription
    });

    // Conservar calificaciones previas si el criterio ya existía
    const merged = rebuilt.map(item => {
      const existing = criteria.find(c => c.id === item.id);
      return existing ? { ...item, compliance: existing.compliance, evidenceText: existing.evidenceText, observations: existing.observations } : item;
    });
    setCriteria(merged);
  };

  // Cálculo automático de puntaje y sugerencia de resultado
  const scoreSummary = useMemo(() => {
    const applicable = criteria.filter(c => c.compliance !== 'NO_APLICA');
    if (applicable.length === 0) return { score: 100, suggested: 'APROBADO' as ThirdPartyEvaluationResult, nonCompliant: 0 };
    const compliant = applicable.filter(c => c.compliance === 'CUMPLE').length;
    const nonCompliant = applicable.filter(c => c.compliance === 'NO_CUMPLE').length;
    const score = Math.round((compliant / applicable.length) * 100);
    let suggested: ThirdPartyEvaluationResult = 'APROBADO';
    if (score < 60) suggested = 'NO_APROBADO';
    else if (nonCompliant > 0 || score < 85) suggested = 'APROBADO_CON_RESTRICCIONES';
    return { score, suggested, nonCompliant };
  }, [criteria]);

  if (!contractor) return null;

  const handleCriterionChange = (
    id: string,
    field: 'compliance' | 'evidenceText' | 'observations',
    value: string
  ) => {
    setCriteria(prev =>
      prev.map(c =>
        c.id === id
          ? {
              ...c,
              [field]: field === 'compliance' ? (value as CriterionComplianceValue) : value
            }
          : c
      )
    );
  };

  const handleAddCustomCriterion = () => {
    if (!customRequirement.trim()) return;
    setCriteria(prev => [
      ...prev,
      {
        id: `crit-custom-${Date.now()}`,
        category: 'CONDICIONES_SEGURIDAD',
        requirement: customRequirement.trim(),
        legalBasis: 'Criterio específico de la actividad (Dec. 1072/2015 Art. 2.2.4.6.28)',
        compliance: 'CUMPLE',
        evidenceText: '',
        observations: ''
      }
    ]);
    setCustomRequirement('');
  };

  const handleAddDocument = () => {
    if (!newDocName.trim()) return;
    const doc: ThirdPartyAttachedDocument = {
      id: `doc-${Date.now()}`,
      name: newDocName.trim(),
      type: newDocType,
      issueDate: new Date().toISOString().substring(0, 10),
      expirationDate: newDocExp || undefined,
      fileReference: newDocFile.trim() || `${newDocName.trim().replace(/\s+/g, '_')}.pdf`,
      verified: true
    };
    setDocuments(prev => [...prev, doc]);
    setNewDocName('');
    setNewDocExp('');
    setNewDocFile('');
  };

  const handleRemoveDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mappedStatus =
      evaluationResult === 'NO_APROBADO'
        ? 'BLOQUEADO_POR_INCUMPLIMIENTO'
        : evaluationResult === 'APROBADO_CON_RESTRICCIONES'
        ? 'EN_EVALUACION'
        : 'ACTIVO';

    const newHistoryEntry = {
      id: `hist-${Date.now()}`,
      date: evaluatedAt,
      eventType:
        evaluationResult === 'APROBADO'
          ? ('APROBACION' as const)
          : evaluationResult === 'APROBADO_CON_RESTRICCIONES'
          ? ('RESTRICCION' as const)
          : ('INCUMPLIMIENTO' as const),
      result: evaluationResult,
      score: scoreSummary.score,
      evaluator: evaluatedBy,
      summary:
        evaluationJustification.trim() ||
        observations.trim() ||
        `Evaluación SST dinámica completada con resultado ${evaluationResult} (${scoreSummary.score}%).`
    };

    onSaveEvaluation(contractor.id, {
      thirdPartyType,
      entersFacilities,
      hasWorkersOnSite,
      performsHighRiskTasks,
      dynamicCriteria: criteria,
      documents,
      evaluatedBy,
      evaluatedAt,
      nextReevaluationDate,
      evaluationResult,
      evaluationJustification: evaluationJustification.trim(),
      observations: observations.trim() || contractor.observations,
      lastSstAuditScore: scoreSummary.score,
      lastAuditDate: evaluatedAt,
      status: mappedStatus,
      approvalHistory: [newHistoryEntry, ...(contractor.approvalHistory || [])]
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Dec. 1072/2015 Arts. 2.2.4.6.27 y 2.2.4.6.28
              </span>
              <span className="text-xs text-slate-300">NIT: {contractor.nit}</span>
            </div>
            <h3 className="text-lg font-black mt-0.5">
              Evaluación SST Dinámica — {contractor.companyName}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {/* PASO 1: CONDICIONES DE EJECUCIÓN QUE ADAPTAN LOS REQUISITOS SST */}
          <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="text-xs font-black text-teal-950 uppercase flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  1. Perfil Operativo del Tercero (Adaptación Automática de Requisitos SST)
                </h4>
                <p className="text-xs text-teal-800">
                  La plataforma adapta los criterios exigibles según el tipo de tercero, ingreso a instalaciones, trabajadores asignados y tareas de alto riesgo.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleProfileConditionChange(
                    thirdPartyType,
                    entersFacilities,
                    hasWorkersOnSite,
                    performsHighRiskTasks
                  )
                }
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-teal-800 border border-teal-300 hover:bg-teal-100 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Actualizar Criterios Sugeridos
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo de Tercero</label>
                <select
                  value={thirdPartyType}
                  onChange={e => {
                    const nextType = e.target.value as ThirdPartyType;
                    const defaultEnters = nextType !== 'PROVEEDOR_BIENES';
                    handleProfileConditionChange(nextType, defaultEnters, defaultEnters, performsHighRiskTasks);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="PROVEEDOR_BIENES">Proveedor de bienes</option>
                  <option value="PROVEEDOR_SERVICIOS">Proveedor de servicios</option>
                  <option value="CONTRATISTA">Contratista</option>
                </select>
              </div>

              <label className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                <span className="text-xs font-bold text-slate-800">¿Ingresa a las instalaciones?</span>
                <input
                  type="checkbox"
                  checked={entersFacilities}
                  onChange={e =>
                    handleProfileConditionChange(
                      thirdPartyType,
                      e.target.checked,
                      hasWorkersOnSite,
                      performsHighRiskTasks
                    )
                  }
                  className="w-4 h-4 accent-teal-600"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                <span className="text-xs font-bold text-slate-800">¿Actividades con trabajadores?</span>
                <input
                  type="checkbox"
                  checked={hasWorkersOnSite}
                  onChange={e =>
                    handleProfileConditionChange(
                      thirdPartyType,
                      entersFacilities,
                      e.target.checked,
                      performsHighRiskTasks
                    )
                  }
                  className="w-4 h-4 accent-teal-600"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 cursor-pointer">
                <span className="text-xs font-bold text-slate-800">¿Actividades de alto riesgo?</span>
                <input
                  type="checkbox"
                  checked={performsHighRiskTasks}
                  onChange={e =>
                    handleProfileConditionChange(
                      thirdPartyType,
                      entersFacilities,
                      hasWorkersOnSite,
                      e.target.checked
                    )
                  }
                  className="w-4 h-4 accent-teal-600"
                />
              </label>
            </div>
          </div>

          {/* PASO 2: MATRIZ DE CRITERIOS SST ADAPTADOS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase">
                  2. Evaluación de Criterios Pertinentes de SST ({criteria.length} requisitos aplicables al perfil)
                </h4>
                <p className="text-xs text-slate-500">
                  Califique cada requisito con <strong>Cumple</strong>, <strong>No cumple</strong> o <strong>No aplica</strong> y registre la evidencia verificada.
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-slate-600">Cumplimiento Calculado: </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-teal-100 text-teal-900">
                  {scoreSummary.score}%
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase">
                    <th className="py-2.5 px-3 w-[42%]">Criterio / Requisito SST Exigible</th>
                    <th className="py-2.5 px-3 w-[22%]">Calificación</th>
                    <th className="py-2.5 px-3">Evidencia / Soporte y Observaciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {criteria.map(crit => (
                    <tr key={crit.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-slate-900">{crit.requirement}</div>
                        <div className="text-[10px] text-teal-700 font-semibold mt-0.5">{crit.legalBasis}</div>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { val: 'CUMPLE', label: 'Cumple', activeCls: 'bg-emerald-600 text-white' },
                              { val: 'NO_CUMPLE', label: 'No cumple', activeCls: 'bg-rose-600 text-white' },
                              { val: 'NO_APLICA', label: 'No aplica', activeCls: 'bg-slate-600 text-white' }
                            ] as const
                          ).map(opt => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => handleCriterionChange(crit.id, 'compliance', opt.val)}
                              className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                                crit.compliance === opt.val
                                  ? `${opt.activeCls} border-transparent`
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top space-y-1.5">
                        <input
                          type="text"
                          value={crit.evidenceText || ''}
                          onChange={e => handleCriterionChange(crit.id, 'evidenceText', e.target.value)}
                          placeholder="Evidencia o documento verificado (ej: Planilla PILA, FDS, Certificado ARL)..."
                          className="w-full rounded border border-slate-300 px-2.5 py-1 text-xs"
                        />
                        <input
                          type="text"
                          value={crit.observations || ''}
                          onChange={e => handleCriterionChange(crit.id, 'observations', e.target.value)}
                          placeholder="Observación específica (opcional)..."
                          className="w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Agregar criterio adicional específico */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customRequirement}
                onChange={e => setCustomRequirement(e.target.value)}
                placeholder="Agregar requisito SST específico adicional para esta actividad (opcional)..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddCustomCriterion}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300"
              >
                + Añadir Criterio
              </button>
            </div>
          </div>

          {/* PASO 3: ADJUNTAR DOCUMENTOS Y EVIDENCIAS (CON FECHA DE VENCIMIENTO) */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
            <h4 className="text-xs font-black text-slate-900 uppercase flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-teal-600" />
              3. Documentos y Evidencias Adjuntas del Tercero (Control de Vencimientos)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              <input
                type="text"
                value={newDocName}
                onChange={e => setNewDocName(e.target.value)}
                placeholder="Nombre del documento (ej: Cert. ARL SG-SST)"
                className="md:col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <select
                value={newDocType}
                onChange={e => setNewDocType(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="CERTIFICADO_SGSST">Certificado SG-SST / ARL</option>
                <option value="PILA_SEGURIDAD_SOCIAL">Planilla PILA / ARL</option>
                <option value="FICHA_TECNICA_CERTIFICADO">Ficha Técnica / Cert. Calidad</option>
                <option value="FDS_QUIMICOS">FDS Sustancias Químicas</option>
                <option value="COMPETENCIAS_ALTO_RIESGO">Cert. Alturas / Confinados / CONTE</option>
                <option value="POLIZA_RCE">Póliza RCE / Garantía</option>
              </select>
              <input
                type="date"
                value={newDocExp}
                onChange={e => setNewDocExp(e.target.value)}
                title="Fecha de vencimiento (para alertas de Seguimiento)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddDocument}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Adjuntar Evidencia
              </button>
            </div>

            {documents.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                {documents.map(d => (
                  <div
                    key={d.id}
                    className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{d.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {d.type} • Vence: <strong>{d.expirationDate || 'No aplica'}</strong> • Ref: {d.fileReference}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveDocument(d.id)}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PASO 4: RESULTADO FINAL DE LA EVALUACIÓN SST, JUSTIFICACIÓN Y RESPONSABLE */}
          <div className="bg-white rounded-xl border-2 border-slate-200 p-4 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="text-xs font-black text-slate-900 uppercase flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                4. Decisión de Evaluación SST, Justificación y Responsable
              </h4>
              <span className="text-xs text-slate-500">
                Resultado sugerido según criterios: <strong>{scoreSummary.suggested.replace(/_/g, ' ')}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setEvaluationResult('APROBADO')}
                className={`p-3 rounded-xl border-2 text-left transition flex items-center gap-3 ${
                  evaluationResult === 'APROBADO'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs font-black uppercase">Aprobado</div>
                  <div className="text-[11px] opacity-80">Cumple requisitos SST aplicables</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setEvaluationResult('APROBADO_CON_RESTRICCIONES')}
                className={`p-3 rounded-xl border-2 text-left transition flex items-center gap-3 ${
                  evaluationResult === 'APROBADO_CON_RESTRICCIONES'
                    ? 'border-amber-600 bg-amber-50 text-amber-950'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <div className="text-xs font-black uppercase">Aprobado con restricciones</div>
                  <div className="text-[11px] opacity-80">Sujeto a controles o compromisos</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setEvaluationResult('NO_APROBADO')}
                className={`p-3 rounded-xl border-2 text-left transition flex items-center gap-3 ${
                  evaluationResult === 'NO_APROBADO'
                    ? 'border-rose-600 bg-rose-50 text-rose-950'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <div>
                  <div className="text-xs font-black uppercase">No aprobado</div>
                  <div className="text-[11px] opacity-80">Incumplimiento crítico de SST</div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Responsable de la Evaluación SST *
                </label>
                <input
                  type="text"
                  required
                  value={evaluatedBy}
                  onChange={e => setEvaluatedBy(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Fecha de Evaluación *</label>
                <input
                  type="date"
                  required
                  value={evaluatedAt}
                  onChange={e => setEvaluatedAt(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Próxima Reevaluación</label>
                <input
                  type="date"
                  value={nextReevaluationDate}
                  onChange={e => setNextReevaluationDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Justificación Técnica de la Decisión *
                </label>
                <textarea
                  required
                  rows={2}
                  value={evaluationJustification}
                  onChange={e => setEvaluationJustification(e.target.value)}
                  placeholder="Justifique por qué el tercero es aprobado, aprobado con restricciones o no aprobado..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Observaciones y Condiciones Operativas
                </label>
                <textarea
                  rows={2}
                  value={observations}
                  onChange={e => setObservations(e.target.value)}
                  placeholder="Observaciones adicionales o restricciones específicas para la ejecución..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-bold bg-teal-600 text-white hover:bg-teal-700 shadow-sm"
            >
              Guardar Evaluación SST Dinámica
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

