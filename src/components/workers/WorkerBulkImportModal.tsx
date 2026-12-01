'use client';

import React, { useState, useRef, useMemo } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { MasterWorker, WorkerDocType } from '@/types/worker';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  Users,
  Building,
  Briefcase,
  FolderTree,
  ShieldCheck,
  ChevronRight,
  FileCheck,
  Award,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Search,
  Eye,
  Check,
  RotateCcw,
  FileText
} from 'lucide-react';
import {
  ParsedWorkerRow,
  parseWorkersFromExcel,
  downloadWorkerTemplateExcel
} from '@/lib/worker-excel-import';

interface WorkerBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenWorkerDossier?: (workerId: string, initialTab?: 'DOCS' | 'ACADEMIC' | 'SST') => void;
  onEditWorker?: (worker: MasterWorker) => void;
}

export const WorkerBulkImportModal: React.FC<WorkerBulkImportModalProps> = ({
  isOpen,
  onClose,
  onOpenWorkerDossier,
  onEditWorker
}) => {
  const { isDemo } = useAuth();
  const {
    organization,
    workers,
    bulkAddWorkers,
    showNotification
  } = useApp();

  // Estados de flujo: 'UPLOAD' -> 'PREVIEW' -> 'SUCCESS'
  const [step, setStep] = useState<'UPLOAD' | 'PREVIEW' | 'SUCCESS'>('UPLOAD');

  // Configuración de importación
  const [selectedSiteId, setSelectedSiteId] = useState<string>(() => organization.sites[0]?.id || 'site-1');
  const [selectedArea, setSelectedArea] = useState<string>(() => (organization.areas && organization.areas[0]) || 'Operaciones y Logística');
  const [autoDetectSst, setAutoDetectSst] = useState<boolean>(true);

  // Estados de archivo y parseo
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [parsedRows, setParsedRows] = useState<ParsedWorkerRow[]>([]);
  const [filterQuery, setFilterQuery] = useState<string>('');

  // Estados de resultado tras importar
  const [createdWorkers, setCreatedWorkers] = useState<MasterWorker[]>([]);
  const [skippedCount, setSkippedCount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedSite = useMemo(() => {
    return organization.sites.find(s => s.id === selectedSiteId) || organization.sites[0];
  }, [organization.sites, selectedSiteId]);

  const handleReset = () => {
    setStep('UPLOAD');
    setFileName('');
    setFileSize('');
    setParsedRows([]);
    setCreatedWorkers([]);
    setSkippedCount(0);
    setFilterQuery('');
  };

  const handleCloseModal = () => {
    handleReset();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    try {
      await downloadWorkerTemplateExcel(organization.name);
      showNotification('Plantilla oficial de trabajadores descargada con éxito', 'success');
    } catch (err) {
      console.error(err);
      showNotification('Error al generar la plantilla de Excel', 'warning');
    }
  };

  const handleProcessFile = async (file: File) => {
    if (!file) return;
    const name = (file.name || '').toLowerCase();
    if (!name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.csv')) {
      showNotification('Por favor selecciona un archivo de Excel (.xlsx, .xls) o CSV', 'warning');
      return;
    }

    setFileName(file.name);
    setFileSize(
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`
    );
    setIsParsing(true);

    try {
      const rows = await parseWorkersFromExcel(file, {
        defaultSiteId: selectedSite?.id,
        defaultSiteName: selectedSite?.name || 'Sede Principal',
        defaultArea: selectedArea,
        defaultProcessName: organization.processes[0]?.name || 'Operaciones',
        existingWorkers: workers,
        autoDetectSstResponsibilities: autoDetectSst
      });

      if (rows.length === 0) {
        showNotification('No se detectaron registros válidos en el archivo. Verifica las columnas o descarga la plantilla sugerida.', 'warning');
        setIsParsing(false);
        return;
      }

      setParsedRows(rows);
      setStep('PREVIEW');
      showNotification(`Archivo procesado: ${rows.length} trabajador(es) detectados`, 'success');
    } catch (err: any) {
      console.error('Error parseando Excel:', err);
      showNotification(`Error al leer el archivo Excel: ${err?.message || 'Formato no reconocido'}`, 'warning');
    } finally {
      setIsParsing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  // Métricas de la vista previa
  const totalDetected = parsedRows.length;
  const readyToImportCount = parsedRows.filter(r => r.selected && !r.isDuplicate && r.isValid).length;
  const duplicateCount = parsedRows.filter(r => r.isDuplicate).length;

  const toggleSelectAll = () => {
    const areAllSelected = parsedRows.filter(r => !r.isDuplicate && r.isValid).every(r => r.selected);
    setParsedRows(prev =>
      prev.map(r => {
        if (r.isDuplicate || !r.isValid) return r;
        return { ...r, selected: !areAllSelected };
      })
    );
  };

  const toggleRowSelected = (id: string) => {
    setParsedRows(prev =>
      prev.map(r => (r.id === id ? { ...r, selected: !r.selected } : r))
    );
  };

  const filteredPreviewRows = useMemo(() => {
    if (!filterQuery.trim()) return parsedRows;
    const q = filterQuery.toLowerCase();
    return parsedRows.filter(
      r =>
        (r.fullName || '').toLowerCase().includes(q) ||
        (r.docNumber || '').toLowerCase().includes(q) ||
        (r.position || '').toLowerCase().includes(q) ||
        (r.area || '').toLowerCase().includes(q)
    );
  }, [parsedRows, filterQuery]);

  if (!isOpen || isDemo) return null;

  const handleConfirmImport = () => {
    const selectedRows = parsedRows.filter(r => r.selected && !r.isDuplicate && r.isValid);
    if (selectedRows.length === 0) {
      showNotification('Selecciona al menos un trabajador válido para importar', 'warning');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = selectedRows.map(r => ({
        firstName: r.firstName,
        lastName: r.lastName,
        docType: r.docType,
        docNumber: r.docNumber,
        position: r.position,
        hireDate: r.hireDate,
        birthDate: r.birthDate,
        address: r.address,
        city: selectedSite?.city || 'Bogotá D.C.',
        phone: r.phone,
        email: r.email,
        educationLevel: r.educationLevel,
        area: r.area || selectedArea,
        siteId: selectedSite?.id,
        siteName: selectedSite?.name || 'Sede Principal',
        processId: r.processId,
        processName: r.processName || organization.processes[0]?.name || 'Operaciones',
        immediateBoss: r.immediateBoss || undefined,
        immediateBossId: r.immediateBossId || undefined,
        contractType: r.contractType,
        workModality: r.workModality,
        workShift: r.workShift,
        hasSstResponsibilities: r.hasSstResponsibilities,
        sstRoleCategory: r.sstRoleCategory,
        sstRoleTitle: r.sstRoleTitle,
        sstResponsibilitiesNotes: r.sstResponsibilitiesNotes,
        status: r.status,
        academicRecords: [],
        certifications: [],
        licenses: [],
        digitalDocuments: [],
        inductions: [],
        trainings: [],
        eppDeliveries: [],
        committeeParticipations: [],
        occupationalExams: [],
        incidentParticipations: [],
        inspections: [],
        initialLaborNotes: r.salaryFormatted
          ? `Salario pactado al ingreso: ${r.salaryFormatted}`
          : undefined
      }));

      const result = bulkAddWorkers(payload, 'Carga Masiva Excel');

      setCreatedWorkers(result.createdWorkers);
      setSkippedCount(result.skippedCount);
      setStep('SUCCESS');
    } catch (err: any) {
      console.error(err);
      showNotification(`Error en la importación: ${err?.message || 'Error desconocido'}`, 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Cabecera del Modal */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-emerald-300 shrink-0">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                  Importación Inteligente
                </span>
                <span className="text-xs text-emerald-200/80 hidden sm:inline">
                  Decreto 1072 / Res. 0312
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                Carga Masiva de Trabajadores desde Excel
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/20 transition-all cursor-pointer"
              title="Descargar plantilla oficial Excel"
            >
              <Download className="w-3.5 h-3.5 text-emerald-300" />
              <span>Descargar Plantilla</span>
            </button>

            <button
              onClick={handleCloseModal}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Indicador de Pasos */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-500 shrink-0 overflow-x-auto">
          <div className="flex items-center gap-6">
            <div className={`flex items-center gap-2 ${step === 'UPLOAD' ? 'text-emerald-700' : 'text-slate-700'}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${step === 'UPLOAD' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                1
              </span>
              <span>Subir Archivo Excel</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center gap-2 ${step === 'PREVIEW' ? 'text-emerald-700' : ''}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${step === 'PREVIEW' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                2
              </span>
              <span>Validar Nómina</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center gap-2 ${step === 'SUCCESS' ? 'text-emerald-700' : ''}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] ${step === 'SUCCESS' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                3
              </span>
              <span>Expedientes Creados & Certificados</span>
            </div>
          </div>

          {step === 'PREVIEW' && (
            <button
              onClick={handleReset}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Cambiar archivo
            </button>
          )}
        </div>

        {/* Cuerpo del Modal con Scroll */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* PASO 1: SUBIR ARCHIVO */}
          {step === 'UPLOAD' && (
            <div className="space-y-5 max-w-3xl mx-auto">
              {/* Opciones Predeterminadas de Asignación */}
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Parámetros Predeterminados para Registros Sin Sede o Área Específica
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Sede Predeterminada
                    </label>
                    <select
                      value={selectedSiteId}
                      onChange={e => setSelectedSiteId(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {organization.sites.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.city})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Área Predeterminada (si el Excel no la tiene)
                    </label>
                    <select
                      value={selectedArea}
                      onChange={e => setSelectedArea(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {(organization.areas || ['Operaciones y Logística']).map((a, i) => (
                        <option key={i} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Auto-detección SST */}
                <label className="flex items-center gap-2.5 pt-1 text-xs text-slate-700 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoDetectSst}
                    onChange={e => setAutoDetectSst(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span>
                    Auto-asignar responsabilidades SG-SST para cargos directivos, HSEQ, supervisores o líderes de proceso (Dec. 1072 / Res. 0312).
                  </span>
                </label>
              </div>

              {/* Zona Drag & Drop */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-8 sm:p-12 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer group ${
                  isDragging
                    ? 'border-emerald-500 bg-emerald-50/70 scale-[0.99]'
                    : 'border-slate-300 bg-slate-50/50 hover:bg-emerald-50/30 hover:border-emerald-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, text/csv"
                  onChange={e => {
                    if (e.target.files && e.target.files[0]) {
                      handleProcessFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                <div className="w-16 h-16 rounded-2xl bg-emerald-100 group-hover:bg-emerald-200 text-emerald-800 flex items-center justify-center mb-4 transition-colors shadow-xs">
                  <Upload className="w-8 h-8" />
                </div>

                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">
                  Arrastra tu archivo Excel aquí o haz clic para seleccionarlo
                </h3>
                <p className="text-xs text-slate-500 max-w-md mb-4 leading-relaxed">
                  Soporta formatos <strong>.xlsx</strong>, <strong>.xls</strong> o <strong>.csv</strong>. AGAE procesa inteligentemente las columnas de Nombres, Identificación, Cargo, Fecha de Ingreso, Salario, Teléfono y Correo.
                </p>

                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-700/20 transition-all">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Explorar Archivo en este Equipo</span>
                </div>

                {isParsing && (
                  <div className="mt-4 flex items-center gap-2 text-xs text-emerald-700 font-bold animate-pulse">
                    <Sparkles className="w-4 h-4 animate-spin" />
                    <span>Leyendo y validando estructura del archivo...</span>
                  </div>
                )}
              </div>

              {/* Banner de descarga de plantilla para quienes no tengan formato */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <FileText className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">
                      ¿Necesitas el formato oficial en blanco o un modelo de ejemplo?
                    </strong>
                    <span className="text-slate-600 text-[11px]">
                      Descarga nuestra plantilla oficial en Excel con encabezados exactos y ejemplos listos para reemplazar.
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shrink-0 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar Plantilla Oficial (.xlsx)</span>
                </button>
              </div>
            </div>
          )}

          {/* PASO 2: VISTA PREVIA Y VALIDACIÓN */}
          {step === 'PREVIEW' && (
            <div className="space-y-4">
              {/* Tarjetas Métricas */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Detectados en Archivo</span>
                    <span className="text-xl font-black text-slate-900">{totalDetected}</span>
                  </div>
                  <Users className="w-6 h-6 text-slate-400" />
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-emerald-800 uppercase block">Listos para Crear</span>
                    <span className="text-xl font-black text-emerald-700">{readyToImportCount}</span>
                  </div>
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-amber-800 uppercase block">Ya Registrados</span>
                    <span className="text-xl font-black text-amber-700">{duplicateCount}</span>
                  </div>
                  <AlertTriangle className="w-6 h-6 text-amber-600" />
                </div>
              </div>

              {/* Barra de Filtro y Selección */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors"
                  >
                    Seleccionar / Deseleccionar Todos
                  </button>
                  <span className="text-xs text-slate-500 font-medium">
                    {readyToImportCount} de {totalDetected} seleccionados
                  </span>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={filterQuery}
                    onChange={e => setFilterQuery(e.target.value)}
                    placeholder="Filtrar por nombre, cédula o cargo..."
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-400"
                  />
                </div>
              </div>

              {/* Tabla de Registros */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto max-h-[380px]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold sticky top-0 z-10 border-b border-slate-200 text-[11px]">
                      <tr>
                        <th className="p-2.5 w-10 text-center">Sel.</th>
                        <th className="p-2.5">Trabajador(a)</th>
                        <th className="p-2.5">Identificación</th>
                        <th className="p-2.5">Cargo</th>
                        <th className="p-2.5">Área / Dpto</th>
                        <th className="p-2.5">¿A quién reporta? / Jefe Inmediato</th>
                        <th className="p-2.5">Ingreso</th>
                        <th className="p-2.5">Contacto</th>
                        <th className="p-2.5 text-center">Rol SST</th>
                        <th className="p-2.5 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPreviewRows.map(row => (
                        <tr
                          key={row.id}
                          className={`hover:bg-slate-50 transition-colors ${
                            row.isDuplicate ? 'bg-amber-50/40 text-slate-600' : row.selected ? 'bg-emerald-50/20' : ''
                          }`}
                        >
                          <td className="p-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={row.selected}
                              disabled={row.isDuplicate || !row.isValid}
                              onChange={() => toggleRowSelected(row.id)}
                              className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer disabled:cursor-not-allowed"
                            />
                          </td>
                          <td className="p-2.5 font-bold text-slate-900">
                            <div>{row.fullName}</div>
                            {row.salaryFormatted && (
                              <span className="text-[10px] text-slate-400 font-normal">
                                Salario: {row.salaryFormatted}
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 font-mono text-slate-700">
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-bold mr-1">
                              {row.docType}
                            </span>
                            {row.docNumber}
                          </td>
                          <td className="p-2.5 text-slate-800 font-medium">
                            {row.position}
                          </td>
                          <td className="p-2.5 text-slate-700">
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                              {row.area}
                            </span>
                          </td>
                          <td className="p-2.5">
                            <select
                              value={row.immediateBoss || ''}
                              onChange={e => {
                                const val = e.target.value;
                                const matchExisting = workers.find(w => `${w.firstName} ${w.lastName} (${w.position})` === val);
                                setParsedRows(prev =>
                                  prev.map(item =>
                                    item.id === row.id
                                      ? {
                                          ...item,
                                          immediateBoss: val || undefined,
                                          immediateBossId:
                                            val === 'Nivel Directivo Superior / Cabeza del Organigrama'
                                              ? 'ROOT'
                                              : matchExisting?.id
                                        }
                                      : item
                                  )
                                );
                              }}
                              className="w-full min-w-[180px] max-w-[230px] px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-medium focus:outline-none focus:border-emerald-500"
                            >
                              <option value="">-- Seleccionar a quién reporta --</option>
                              <option value="Nivel Directivo Superior / Cabeza del Organigrama">
                                ⭐ Nivel Directivo / Cabeza Organigrama
                              </option>
                              {row.immediateBoss &&
                                row.immediateBoss !== 'Nivel Directivo Superior / Cabeza del Organigrama' &&
                                !workers.some(w => `${w.firstName} ${w.lastName} (${w.position})` === row.immediateBoss) &&
                                !parsedRows.some(p => `${p.fullName} (${p.position})` === row.immediateBoss) && (
                                  <option value={row.immediateBoss}>{row.immediateBoss}</option>
                                )}
                              {parsedRows.filter(p => p.id !== row.id).length > 0 && (
                                <optgroup label="En este archivo Excel">
                                  {parsedRows
                                    .filter(p => p.id !== row.id)
                                    .map(p => (
                                      <option key={p.id} value={`${p.fullName} (${p.position})`}>
                                        {p.fullName} — {p.position}
                                      </option>
                                    ))}
                                </optgroup>
                              )}
                              {workers.length > 0 && (
                                <optgroup label="Registrados en la empresa">
                                  {workers.map(w => (
                                    <option key={w.id} value={`${w.firstName} ${w.lastName} (${w.position})`}>
                                      {w.firstName} {w.lastName} — {w.position}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                          </td>
                          <td className="p-2.5 text-slate-600 font-mono text-[11px]">
                            {row.hireDate}
                          </td>
                          <td className="p-2.5 text-slate-600 text-[11px]">
                            <div>{row.phone}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{row.email}</div>
                          </td>
                          <td className="p-2.5 text-center">
                            {row.hasSstResponsibilities ? (
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-200"
                                title={row.sstRoleTitle || 'Rol SST Asignado'}
                              >
                                SÍ SST
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11px]">—</span>
                            )}
                          </td>
                          <td className="p-2.5 text-right">
                            {row.isDuplicate ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                Ya existe
                              </span>
                            ) : row.isValid ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                Listo
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                Incompleto
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PASO 3: ÉXITO Y FINALIZACIÓN DE PERFIL CON CERTIFICADOS */}
          {step === 'SUCCESS' && (
            <div className="space-y-6 max-w-4xl mx-auto py-2">
              {/* Banner de Éxito */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-white border border-emerald-300 text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      ¡{createdWorkers.length} Trabajador(es) Creado(s) Exitosamente en la Base Maestra!
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                      Se han generado los expedientes digitales base en el sistema. Cumpliendo con el principio <strong>UN TRABAJADOR = UN PERFIL ÚNICO</strong>, ahora puedes completar cada perfil cargando los certificados necesarios (Alturas, Curso 50h, Examen Médico Ocupacional, Hoja de Vida).
                    </p>
                    {skippedCount > 0 && (
                      <span className="text-[11px] text-amber-700 font-semibold block mt-1">
                        Nota: Se omitieron {skippedCount} registro(s) cuyo documento ya existía previamente.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Lista Interactiva de Trabajadores para Completar Perfil */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-700" />
                    <span>Completa la Información y Certificados de cada Trabajador</span>
                  </h4>
                  <span className="text-xs text-slate-500 font-medium">
                    Haz clic en &ldquo;Cargar Certificados&rdquo; en el trabajador que desees completar
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {createdWorkers.map(w => (
                    <div
                      key={w.id}
                      className="p-4 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between gap-3 group"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-xs">
                            {w.firstName.charAt(0)}{w.lastName.charAt(0)}
                          </div>
                          <div>
                            <h5 className="font-bold text-slate-900 text-xs leading-snug">
                              {w.firstName} {w.lastName}
                            </h5>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <span>CC {w.docNumber}</span>
                              <span>•</span>
                              <span className="font-medium text-slate-700">{w.position}</span>
                            </div>
                            <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              {w.area}
                            </span>
                          </div>
                        </div>

                        {w.hasSstResponsibilities && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-orange-100 text-orange-800 border border-orange-200 shrink-0">
                            Rol SST
                          </span>
                        )}
                      </div>

                      {/* Estado del Perfil */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-700 font-medium">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Perfil Básico (Pendiente Certificados)</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {onEditWorker && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onEditWorker(w);
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Editar datos laborales o académicos"
                            >
                              Editar
                            </button>
                          )}

                          {onOpenWorkerDossier && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenWorkerDossier(w.id, 'DOCS');
                              }}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                            >
                              <FileCheck className="w-3.5 h-3.5" />
                              <span>Cargar Certificados</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pie de Acciones del Modal */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          {step === 'UPLOAD' && (
            <>
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-white transition-colors"
              >
                Cancelar
              </button>

              <div className="text-xs text-slate-500 font-medium">
                Paso 1 de 3 • Selecciona tu archivo Excel para continuar
              </div>
            </>
          )}

          {step === 'PREVIEW' && (
            <>
              <button
                type="button"
                onClick={() => setStep('UPLOAD')}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-white transition-colors"
              >
                Volver
              </button>

              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-600 hidden sm:inline">
                  Se importarán <strong>{readyToImportCount}</strong> trabajadores
                </span>
                <button
                  type="button"
                  disabled={readyToImportCount === 0 || isSubmitting}
                  onClick={handleConfirmImport}
                  className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-700/20 cursor-pointer disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Creando expedientes...'
                      : `Confirmar e Importar (${readyToImportCount}) Trabajadores`}
                  </span>
                </button>
              </div>
            </>
          )}

          {step === 'SUCCESS' && (
            <div className="w-full flex items-center justify-between">
              <span className="text-xs text-slate-600">
                Puedes completar los certificados ahora o acceder en cualquier momento desde la Base Maestra.
              </span>
              <button
                type="button"
                onClick={handleCloseModal}
                className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
              >
                <span>Finalizar y Ver Base Maestra</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
