'use client';

import React, { useEffect, useState } from 'react';
import {
  Printer,
  Download,
  X,
  FileSpreadsheet,
  Users,
  CheckCircle2,
  Building2,
  Calendar,
  Clock,
  MapPin,
  Award,
  Upload
} from 'lucide-react';
import { TrainingPlanActivity } from '@/types/training';
import { Worker } from '@/types/worker';
import { Organization } from '@/types';
import { exportTrainingAttendanceExcel } from '@/lib/export-matrices-excel';
import { CompanyDocumentHeader } from '@/components/common/CompanyDocumentHeader';

interface PrintableAttendanceModalProps {
  activity: TrainingPlanActivity;
  organization: Organization;
  workers: Worker[];
  isOpen: boolean;
  onClose: () => void;
  onOpenUploadSupport?: () => void;
}

export const PrintableAttendanceModal: React.FC<PrintableAttendanceModalProps> = ({
  activity,
  organization,
  workers,
  isOpen,
  onClose,
  onOpenUploadSupport
}) => {
  const hasTargetWorkers = Boolean(activity.targetWorkerIds && activity.targetWorkerIds.length > 0);
  const [filterMode, setFilterMode] = useState<'ALL' | 'TARGET'>(
    hasTargetWorkers ? 'TARGET' : 'ALL'
  );

  useEffect(() => {
    if (isOpen) {
      setFilterMode(activity.targetWorkerIds && activity.targetWorkerIds.length > 0 ? 'TARGET' : 'ALL');
    }
  }, [isOpen, activity.id, activity.targetWorkerIds]);

  if (!isOpen) return null;

  // Active workers list
  const activeWorkers = workers.filter(w => w.status === 'ACTIVO');
  const targetWorkers = hasTargetWorkers
    ? activeWorkers.filter(w => activity.targetWorkerIds.includes(w.id))
    : activeWorkers;

  // Filtered workers according to target audience or all active
  const displayedWorkers = filterMode === 'TARGET' && hasTargetWorkers
    ? targetWorkers
    : activeWorkers;

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Export to native Excel (.xlsx) with institutional header, formulas & signatures
  const handleExportCSV = async () => {
    try {
      await exportTrainingAttendanceExcel({
        activity,
        workers: displayedWorkers,
        organization
      });
    } catch (err) {
      console.error('Error exportando planilla de asistencia a Excel:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      {/* Styles strictly isolated for printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-attendance-sheet, #printable-attendance-sheet * {
            visibility: visible !important;
          }
          #printable-attendance-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 8mm !important;
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
            font-size: 10pt !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: letter portrait;
            margin: 10mm;
          }
        }
      `}</style>

      <div className="bg-slate-100 rounded-2xl max-w-5xl w-full max-h-[96vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden my-4">
        {/* Top Control Bar (Hidden on print) */}
        <div className="bg-white px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm md:text-base leading-tight">
                Planilla Oficial de Asistencia y Evaluación para Firmas
              </h3>
              <p className="text-xs text-slate-500">
                Formato pre-diligenciado listo para imprimir y pasar a firma física de los colaboradores
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter Toggle */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                  filterMode === 'ALL'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todos ({activeWorkers.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('TARGET')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                  filterMode === 'TARGET'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Población Objetivo ({targetWorkers.length})
              </button>
            </div>

            {/* Excel (.xlsx) Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold border border-slate-300 transition-colors"
              title="Descargar planilla de asistencia en formato Excel (.xlsx) con encabezado, fórmulas y firmas"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Excel (.xlsx)</span>
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Guardar PDF</span>
            </button>

            {/* Upload Signed Document Button */}
            {onOpenUploadSupport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUploadSupport();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-lg text-xs font-bold border border-blue-200 transition-colors shadow-sm"
                title="Cargar la foto o escaneo de esta planilla una vez esté firmada por los trabajadores"
              >
                <Upload className="w-3.5 h-3.5 text-blue-700" />
                <span>Cargar Soporte Firmado</span>
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Preview Container */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-200/70">
          {/* THE OFFICIAL PRINTABLE SHEET */}
          <div
            id="printable-attendance-sheet"
            className="bg-white rounded-lg shadow-lg border border-slate-300 p-6 md:p-8 max-w-4xl mx-auto text-slate-900 text-xs font-sans leading-normal"
          >
            {/* 1. OFFICIAL INSTITUTIONAL HEADER */}
            <CompanyDocumentHeader
              code="FOR-SST-CAP-001"
              version="V001"
              date={activity.scheduledDate || new Date().toISOString().split('T')[0]}
              status="VIGENTE"
              responsible={activity.facilitator || 'Responsable SG-SST'}
              title="REGISTRO DE ASISTENCIA Y EVALUACIÓN DE CAPACITACIÓN"
              documentType="Estándar 2.4.1 (Res. 0312/2019) • Decreto 1072 de 2015 Art. 2.2.4.6.11"
              className="mb-0"
            />

            {/* 2. ACTIVITY DETAILS MATRIX */}
            <div className="border-x-2 border-b-2 border-slate-900 bg-slate-50/50 p-2.5 space-y-1.5 text-[11px]">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <div className="md:col-span-3">
                  <span className="font-bold text-slate-800 uppercase text-[10px] block">TEMA / ACTIVIDAD:</span>
                  <span className="font-black text-slate-950 text-xs block">{activity.topic}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-800 uppercase text-[10px] block">CÓDIGO PLAN:</span>
                  <span className="font-mono font-bold text-emerald-800 text-xs block">{activity.code}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-800 uppercase text-[10px] block">OBJETIVO DE LA CAPACITACIÓN:</span>
                <p className="text-slate-700 italic text-[11px] leading-snug">
                  {activity.objective || 'Desarrollar competencias teóricas y prácticas para la prevención de riesgos y fomento del autocuidado.'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-200">
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">FECHA:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {activity.actualDate || activity.scheduledDate}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">DURACIÓN:</span>
                  <span className="font-bold text-slate-900">
                    {activity.actualDurationHours || activity.estimatedDurationHours} hora(s)
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">MODALIDAD:</span>
                  <span className="font-bold text-slate-900 uppercase">
                    {activity.modality === 'PRESENCIAL'
                      ? 'Presencial'
                      : activity.modality === 'VIRTUAL_SINCRONICA'
                      ? 'Virtual Sincrónica'
                      : activity.modality === 'AULA_VIRTUAL_AGAE'
                      ? 'Aula Virtual AGAE'
                      : 'Híbrida'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">LUGAR / SEDE:</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {activity.locationOrLink || 'Sede Principal'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-200">
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">FACILITADOR / CAPACITADOR:</span>
                  <span className="font-bold text-slate-900">{activity.facilitator}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">ENTIDAD CAPACITADORA:</span>
                  <span className="font-bold text-slate-900">
                    {activity.facilitatorEntity === 'ARL' ? 'ARL Asignada' : activity.facilitatorEntity === 'AGAE_SOLUTIONS' ? 'AGAE Solutions' : 'Interno de la Empresa'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-800 text-[10px] block">POBLACIÓN OBJETIVO:</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {activity.targetAudienceDetail || 'Todos los colaboradores activos'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. WORKERS PRE-FILLED ATTENDANCE TABLE */}
            <div className="mt-2 border-2 border-slate-900 overflow-hidden">
              <table className="w-full border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-extrabold uppercase border-b-2 border-slate-900 divide-x-2 divide-slate-900 text-center">
                    <th className="p-1.5 w-8">#</th>
                    <th className="p-1.5 w-24">Cédula / Doc.</th>
                    <th className="p-1.5 text-left">Nombres y Apellidos</th>
                    <th className="p-1.5 text-left w-36">Cargo / Puesto</th>
                    <th className="p-1.5 text-left w-24">Área</th>
                    <th className="p-1.5 w-40">Firma del Trabajador</th>
                    <th className="p-1.5 w-16">Nota (%)</th>
                    <th className="p-1.5 w-14">Aprobó</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400">
                  {displayedWorkers.map((worker, index) => (
                    <tr
                      key={worker.id}
                      className="divide-x divide-slate-400 hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-1.5 text-center font-bold font-mono text-slate-700 bg-slate-50">
                        {index + 1}
                      </td>
                      <td className="p-1.5 font-mono font-bold text-slate-900 whitespace-nowrap text-center">
                        {worker.docNumber}
                      </td>
                      <td className="p-1.5 font-bold text-slate-900 uppercase">
                        {worker.lastName} {worker.firstName}
                      </td>
                      <td className="p-1.5 text-slate-800 truncate max-w-[140px]">
                        {worker.position}
                      </td>
                      <td className="p-1.5 text-slate-600 truncate max-w-[100px]">
                        {worker.area}
                      </td>
                      {/* Firma física manuscrita */}
                      <td className="p-1.5 text-center h-10 align-bottom">
                        <div className="border-b border-dashed border-slate-400 w-full mb-0.5" />
                        <span className="text-[8px] text-slate-400 italic block">Firma física</span>
                      </td>
                      {/* Calificación manual */}
                      <td className="p-1.5 text-center">
                        <div className="w-10 h-6 border border-slate-300 rounded mx-auto bg-slate-50/50" />
                      </td>
                      {/* Aprobó S/N */}
                      <td className="p-1.5 text-center font-mono text-[9px] text-slate-500">
                        [S] [N]
                      </td>
                    </tr>
                  ))}

                  {/* 3 Empty blank lines for extra participants / contractors */}
                  {[1, 2, 3].map((num) => (
                    <tr key={`blank-${num}`} className="divide-x divide-slate-400 h-10">
                      <td className="p-1.5 text-center font-mono text-slate-400 bg-slate-50">
                        {displayedWorkers.length + num}
                      </td>
                      <td className="p-1.5"></td>
                      <td className="p-1.5"></td>
                      <td className="p-1.5"></td>
                      <td className="p-1.5"></td>
                      <td className="p-1.5 align-bottom">
                        <div className="border-b border-dashed border-slate-400 w-full mb-0.5" />
                      </td>
                      <td className="p-1.5 text-center">
                        <div className="w-10 h-6 border border-slate-300 rounded mx-auto bg-slate-50/50" />
                      </td>
                      <td className="p-1.5 text-center font-mono text-[9px] text-slate-500">
                        [S] [N]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 4. OFFICIAL SIGNATURES & LEGAL DECLARATION */}
            <div className="mt-3 border-2 border-slate-900 p-3 bg-white">
              <div className="grid grid-cols-2 gap-6 text-[10px]">
                {/* Facilitator Signature */}
                <div className="space-y-1">
                  <span className="font-bold text-slate-900 block uppercase">
                    1. RESPONSABLE / FACILITADOR DE LA CAPACITACIÓN:
                  </span>
                  <div className="h-14 border-b border-dashed border-slate-800 flex items-end justify-center pb-1">
                    <span className="text-[9px] text-slate-400 italic">Firma del Capacitador</span>
                  </div>
                  <div className="pt-1 text-[10px] space-y-0.5">
                    <div><strong>Nombre:</strong> {activity.facilitator}</div>
                    <div><strong>C.C.:</strong> ___________________________</div>
                    <div><strong>Entidad / Especialidad:</strong> {activity.facilitatorEntity === 'ARL' ? 'ARL Asignada' : 'Especialista SST'}</div>
                  </div>
                </div>

                {/* SG-SST Leader Signature */}
                <div className="space-y-1">
                  <span className="font-bold text-slate-900 block uppercase">
                    2. RESPONSABLE DEL SG-SST / VALIDACIÓN:
                  </span>
                  <div className="h-14 border-b border-dashed border-slate-800 flex items-end justify-center pb-1">
                    <span className="text-[9px] text-slate-400 italic">Firma Responsable SG-SST</span>
                  </div>
                  <div className="pt-1 text-[10px] space-y-0.5">
                    <div><strong>Nombre:</strong> {activity.responsible}</div>
                    <div><strong>Licencia SST No.:</strong> ___________________________</div>
                    <div><strong>Fecha de Firma:</strong> ___________________________</div>
                  </div>
                </div>
              </div>

              {/* Legal Disclaimer */}
              <div className="mt-3 pt-2 border-t border-slate-300 text-[8.5px] text-slate-500 text-justify leading-tight">
                <strong>DECLARACIÓN DE ASISTENCIA Y TRATAMIENTO DE DATOS:</strong> Los trabajadores firmantes certifican haber asistido y participado activamente en la sesión de formación, recibido el material correspondiente y comprendido los estándares de seguridad y salud en el trabajo socializados. En virtud de la Ley 1581 de 2012 (Habeas Data), autorizan expresamente a <strong>{organization.name}</strong> a custodiar este registro como evidencia del SG-SST ante el Ministerio del Trabajo y la ARL.
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions (Hidden on print) */}
        <div className="bg-white px-6 py-3 border-t border-slate-200 flex items-center justify-between no-print">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-bold text-slate-900">{displayedWorkers.length}</span> trabajadores incluidos en esta planilla
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
            >
              Cerrar
            </button>
            {onOpenUploadSupport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUploadSupport();
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-xs border border-blue-200 transition-colors shadow-sm"
              >
                <Upload className="w-4 h-4 text-blue-700" />
                <span>Cargar Soporte Firmado</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Planilla para Firmas Físicas</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
