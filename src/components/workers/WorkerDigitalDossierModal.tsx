'use client';

import React, { useState, useMemo } from 'react';
import { MasterWorker, WorkerDigitalDocument } from '@/types/worker';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  X,
  User,
  Briefcase,
  GraduationCap,
  FileText,
  HardHat,
  ShieldCheck,
  History,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Plus,
  ArrowRight,
  TrendingUp,
  Award,
  HeartPulse,
  Eye,
  FileCheck,
  Calendar,
  Building,
  Phone,
  Mail,
  MapPin,
  Flame,
  Shield,
  Edit,
  AlertOctagon,
  Users
} from 'lucide-react';
import { LaborChangeModal, EppDeliveryModal, DocumentUploadModal } from './WorkerActionModals';
import { CompanyDocumentHeader } from '@/components/common/CompanyDocumentHeader';
import { exportEppDeliveryReceiptPdf } from '@/lib/export-epp-pdf';
import {
  calculateWorkerAge,
  getAgeRangeLabel,
  calculateSeniorityYears,
  getSeniorityRangeLabel,
  getStoredSociodemographicResponses
} from '@/lib/sociodemographic-storage';

interface WorkerDigitalDossierModalProps {
  workerId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onEditWorker: (worker: MasterWorker) => void;
  initialTab?: 'SUMMARY' | 'PERSONAL' | 'LABOR' | 'ACADEMIC' | 'DOCS' | 'SST' | 'AUDIT';
}

export const WorkerDigitalDossierModal: React.FC<WorkerDigitalDossierModalProps> = ({
  workerId,
  isOpen,
  onClose,
  onEditWorker,
  initialTab = 'SUMMARY'
}) => {
  const { isDemo } = useAuth();
  const { workers, organization, preventionControlsGlobalState, assignWorkerAsSstResponsible, showNotification } = useApp();
  const [activeTab, setActiveTab] = useState<
    'SUMMARY' | 'PERSONAL' | 'LABOR' | 'ACADEMIC' | 'DOCS' | 'SST' | 'AUDIT'
  >(initialTab);

  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Submodals
  const [isLaborModalOpen, setIsLaborModalOpen] = useState(false);
  const [isEppModalOpen, setIsEppModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docModalType, setDocModalType] = useState<WorkerDigitalDocument['type'] | undefined>(undefined);

  React.useEffect(() => {
    if (isOpen) {
      try {
        const raw = sessionStorage.getItem('agae_doc_deeplink');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.ts && Date.now() - parsed.ts < 10000) {
            if (parsed.code === 'FT-SGSST-EPP-008' || parsed.subView === 'EPP_DELIVERY_FORMAT') {
              setActiveTab('SST');
              setIsEppModalOpen(true);
            } else if (parsed.subView === 'SST_DOSSIER') {
              setActiveTab('SST');
            }
          }
        }
      } catch {
        // ignore
      }
    }
  }, [isOpen]);

  const handleOpenDocModal = (type?: WorkerDigitalDocument['type']) => {
    setDocModalType(type);
    setIsDocModalOpen(true);
  };

  const worker = useMemo(() => {
    if (!workerId) return null;
    return workers.find(w => w.id === workerId) || null;
  }, [workerId, workers]);

  // Alertas automáticas de vencimiento de documentos y certificaciones
  const alerts = useMemo(() => {
    if (!worker) return [];
    const list: { title: string; type: 'DANGER' | 'WARNING'; message: string; daysLeft?: number }[] = [];
    const now = new Date().getTime();

    // Revisar documentos
    worker.digitalDocuments.forEach(doc => {
      if (doc.expiryDate) {
        const exp = new Date(doc.expiryDate).getTime();
        const days = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
        if (days < 0) {
          list.push({
            title: `Documento Vencido: ${doc.title}`,
            type: 'DANGER',
            message: `Venció hace ${Math.abs(days)} días (${doc.expiryDate})`,
            daysLeft: days
          });
        } else if (days <= 30) {
          list.push({
            title: `Documento Próximo a Vencer: ${doc.title}`,
            type: 'WARNING',
            message: `Vence en ${days} días (${doc.expiryDate})`,
            daysLeft: days
          });
        }
      }
    });

    // Revisar certificaciones (ej. Alturas)
    worker.certifications.forEach(cert => {
      if (cert.expiryDate) {
        const exp = new Date(cert.expiryDate).getTime();
        const days = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
        if (days < 0) {
          list.push({
            title: `Certificación Vencida: ${cert.title}`,
            type: 'DANGER',
            message: `Venció el ${cert.expiryDate}. Requiere recertificación.`,
            daysLeft: days
          });
        } else if (days <= 30) {
          list.push({
            title: `Certificación por Vencer: ${cert.title}`,
            type: 'WARNING',
            message: `Vence en ${days} días (${cert.expiryDate})`,
            daysLeft: days
          });
        }
      }
    });

    // Revisar exámenes ocupacionales
    worker.occupationalExams.forEach(exam => {
      if (exam.nextExamDate) {
        const exp = new Date(exam.nextExamDate).getTime();
        const days = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
        if (days < 0) {
          list.push({
            title: `Examen Médico Ocupacional Periódico Vencido`,
            type: 'DANGER',
            message: `Debió realizarse el ${exam.nextExamDate}`,
            daysLeft: days
          });
        } else if (days <= 30) {
          list.push({
            title: `Examen Médico Ocupacional por Realizar`,
            type: 'WARNING',
            message: `Programado para ${exam.nextExamDate} (en ${days} días)`,
            daysLeft: days
          });
        }
      }
    });

    return list;
  }, [worker]);

  // Completitud del expediente digital (%)
  const completeness = useMemo(() => {
    if (!worker) return 0;
    let score = 0;
    if (worker.firstName && worker.lastName && worker.docNumber) score += 20;
    if (worker.email && worker.phone) score += 15;
    if (worker.position && worker.area) score += 15;
    if (worker.digitalDocuments.length > 0) score += 15;
    if (worker.inductions.length > 0) score += 15;
    if (worker.eppDeliveries.length > 0) score += 10;
    if (worker.occupationalExams.length > 0) score += 10;
    return Math.min(100, score);
  }, [worker]);

  if (!isOpen || !worker) return null;

  const handlePrint = () => {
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
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 print:p-0 print:m-0 print:bg-white print:static print:overflow-visible">
        <div
          id="printable-isolated-document"
          className="bg-slate-50 border border-slate-300 w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[92vh] max-h-[900px] print:h-auto print:max-h-none print:shadow-none print:border-none print:bg-white print:overflow-visible"
        >
          {/* Encabezado Oficial Impreso con Membrete Institucional de la Empresa */}
          <CompanyDocumentHeader
            title={`EXPEDIENTE DIGITAL DEL TRABAJADOR — ${worker.firstName} ${worker.lastName}`}
            documentType="HOJA DE VIDA Y EXPEDIENTE LABORAL DE SST"
            subtitle="SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)"
            code={`EXP-${worker.docNumber}`}
            version="V001"
            status={worker.status}
            location={`${worker.area} • ${worker.siteName}`}
            variant="print-only"
          />

          {/* Header del Expediente Digital */}
          <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-white via-white to-emerald-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                {worker.photoUrl ? (
                  <img
                    src={worker.photoUrl}
                    alt={worker.firstName}
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-200 shadow-lg shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-lg font-bold text-emerald-700 shadow-lg shrink-0">
                    {worker.firstName[0]}
                    {worker.lastName[0]}
                  </div>
                )}
                <span
                  className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 ${
                    worker.status === 'ACTIVO' ? 'bg-emerald-500' : 'bg-slate-500'
                  }`}
                  title={`Estado: ${worker.status}`}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                    {worker.firstName} {worker.lastName}
                  </h2>
                  <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-300 font-mono">
                    {worker.docType} {worker.docNumber}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      worker.status === 'ACTIVO'
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-300'
                    }`}
                  >
                    {worker.status}
                  </span>
                </div>

                <div className="text-xs text-slate-700 mt-1 flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold text-emerald-700">{worker.position}</span>
                  <span className="text-slate-400">•</span>
                  <span>{worker.area}</span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600">{worker.siteName}</span>

                  {worker.hasSstResponsibilities ? (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-100 text-orange-900 border border-orange-300 shadow-sm"
                      title={worker.sstRoleTitle || 'Cargo con responsabilidades asignadas en SG-SST'}
                    >
                      <Shield className="w-3 h-3 text-orange-600" />
                      <span>{worker.sstRoleTitle || 'Responsable en SG-SST'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] text-slate-500 bg-slate-100 border border-slate-200">
                      Personal General (Sin rol SST específico)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions & Health Gauge */}
            <div className="flex items-center gap-2.5 self-end sm:self-center">
              <div className="hidden md:flex flex-col items-end mr-2 text-right">
                <span className="text-[10px] text-slate-600 uppercase tracking-wider font-semibold">
                  Expediente Digital
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        completeness === 100
                          ? 'bg-emerald-400'
                          : completeness >= 70
                          ? 'bg-teal-400'
                          : 'bg-amber-400'
                      }`}
                      style={{ width: `${completeness}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-emerald-700">{completeness}%</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePrint}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 transition-colors text-xs font-medium flex items-center gap-1.5 border border-slate-300"
                title="Imprimir Ficha Completa del Trabajador"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Imprimir</span>
              </button>

              {!isDemo && (
                <button
                  type="button"
                  onClick={() => onEditWorker(worker)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                  title="Editar datos del trabajador y responsabilidades SG-SST"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
              )}

              <button
                onClick={onClose}
                className="text-slate-600 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Subtabs */}
          <div className="flex border-b border-slate-200 bg-white/80 px-4 text-xs font-semibold overflow-x-auto select-none no-scrollbar print:hidden">
            <button
              onClick={() => setActiveTab('SUMMARY')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'SUMMARY'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Resumen 360°</span>
              {alerts.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-700 border border-amber-200">
                  {alerts.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('PERSONAL')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'PERSONAL'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Datos Personales</span>
            </button>

            <button
              onClick={() => setActiveTab('LABOR')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'LABOR'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>Laboral & Historial</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                {worker.laborHistory.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('ACADEMIC')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'ACADEMIC'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Académico & Licencias</span>
            </button>

            <button
              onClick={() => setActiveTab('DOCS')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'DOCS'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Hoja de Vida Digital</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                {worker.digitalDocuments.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('SST')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'SST'
                  ? 'border-orange-500 text-orange-700 bg-orange-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <HardHat className="w-4 h-4" />
              <span>Expediente SG-SST</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-orange-50 text-orange-700 border border-orange-200">
                Auto
              </span>
            </button>

            <button
              onClick={() => setActiveTab('AUDIT')}
              className={`py-3 px-3.5 border-b-2 flex items-center gap-2 shrink-0 transition-colors ${
                activeTab === 'AUDIT'
                  ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                  : 'border-transparent text-slate-600 hover:text-slate-800'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Trazabilidad</span>
            </button>
          </div>

          {/* Dossier Content Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs print:overflow-visible print:p-0 print:h-auto">
            {/* ============================================================ */}
            {/* PESTAÑA: RESUMEN 360° */}
            {/* ============================================================ */}
            {activeTab === 'SUMMARY' && (
              <div className="space-y-5">
                {/* Alertas Automáticas */}
                {alerts.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                    <div className="flex items-center gap-2 text-amber-700 font-bold text-xs">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Alertas Automáticas del Trabajador ({alerts.length})</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {alerts.map((al, idx) => (
                        <div
                          key={idx}
                          className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 ${
                            al.type === 'DANGER'
                              ? 'bg-rose-50 border-rose-200 text-rose-700'
                              : 'bg-amber-50 border-amber-200 text-amber-700'
                          }`}
                        >
                          <span className="mt-0.5">🔔</span>
                          <div>
                            <div className="font-semibold">{al.title}</div>
                            <div className="text-[10px] opacity-80">{al.message}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Métricas Resumen */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-white/80 border border-slate-200">
                    <span className="text-[10px] text-slate-600 uppercase font-semibold">Tiempo en Empresa</span>
                    <div className="text-base font-bold text-slate-900 mt-1">
                      {Math.max(
                        0,
                        Math.floor(
                          (new Date().getTime() - new Date(worker.hireDate).getTime()) /
                            (1000 * 60 * 60 * 24 * 30)
                        )
                      )}{' '}
                      meses
                    </div>
                    <span className="text-[10px] text-slate-600">Desde {worker.hireDate}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/80 border border-slate-200">
                    <span className="text-[10px] text-slate-600 uppercase font-semibold">Dotaciones EPP</span>
                    <div className="text-base font-bold text-orange-700 mt-1">
                      {worker.eppDeliveries.length} entregas
                    </div>
                    <span className="text-[10px] text-slate-600">
                      Última: {worker.eppDeliveries[0]?.date || 'Sin registro'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/80 border border-slate-200">
                    <span className="text-[10px] text-slate-600 uppercase font-semibold">Capacitaciones SST</span>
                    <div className="text-base font-bold text-emerald-700 mt-1">
                      {worker.trainings.filter(t => t.approved).length} aprobadas
                    </div>
                    <span className="text-[10px] text-slate-600">
                      {worker.trainings.reduce((acc, t) => acc + t.hours, 0)} horas totales
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-white/80 border border-slate-200">
                    <span className="text-[10px] text-slate-600 uppercase font-semibold">Examen Médico</span>
                    <div className="text-base font-bold text-blue-700 mt-1">
                      {worker.occupationalExams[0]?.concept.replace(/_/g, ' ') || 'Sin examen'}
                    </div>
                    <span className="text-[10px] text-slate-600">
                      {worker.occupationalExams[0]?.date || 'Pendiente'}
                    </span>
                  </div>
                </div>

                {/* Accesos directos para alimentar el perfil */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Alimentación Automática del Expediente</h4>
                      <p className="text-[11px] text-slate-600">
                        Cada acción que registres nutre directamente el perfil integral sin duplicar información.
                      </p>
                    </div>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Un Dato → Múltiples Usos
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button
                      onClick={() => setIsLaborModalOpen(true)}
                      className="p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-300 text-left transition-all group flex items-start gap-2.5"
                    >
                      <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 group-hover:bg-emerald-100">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 group-hover:text-emerald-700">
                          + Registrar Movimiento
                        </div>
                        <div className="text-[10px] text-slate-600">Ascenso o cambio con historial</div>
                      </div>
                    </button>

                    <button
                      onClick={() => handleOpenDocModal()}
                      className="p-3 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-300 text-left transition-all group flex items-start gap-2.5"
                    >
                      <div className="p-2 rounded-lg bg-blue-100 text-blue-700 group-hover:bg-blue-100">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 group-hover:text-blue-700">
                          + Adjuntar Documento
                        </div>
                        <div className="text-[10px] text-slate-600">HV, diploma, soporte o licencia</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Sincronización con Estándar 1.1.1 si aplica */}
                {worker.licenses.some(l => l.type === 'LICENCIA_SST') && (
                  <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-100 text-purple-700">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-purple-800">
                          Candidato a Responsable SG-SST (Estándar 1.1.1)
                        </h4>
                        <p className="text-[11px] text-purple-700">
                          Este trabajador cuenta con Licencia SST registrada (
                          {worker.licenses.find(l => l.type === 'LICENCIA_SST')?.number}). Puedes sincronizar su perfil directamente con la Resolución 0312.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => assignWorkerAsSstResponsible(worker.id)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shrink-0 transition-colors shadow-sm"
                    >
                      Sincronizar con Estándar 1.1.1
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ============================================================ */}
            {/* PESTAÑA: DATOS PERSONALES & CONTACTO */}
            {/* ============================================================ */}
            {activeTab === 'PERSONAL' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-2">
                    Identificación del Trabajador
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div>
                      <span className="text-slate-600">Nombres Completos:</span>
                      <p className="font-semibold text-slate-900">{worker.firstName} {worker.lastName}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Documento de Identidad:</span>
                      <p className="font-semibold text-slate-900 font-mono">{worker.docType} {worker.docNumber}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Fecha de Nacimiento:</span>
                      <p className="font-semibold text-slate-900">{worker.birthDate || 'No registrada'}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Estado en la Plataforma:</span>
                      <p className="font-semibold text-emerald-700">{worker.status}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Fecha de Ingreso:</span>
                      <p className="font-semibold text-slate-900">{worker.hireDate}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Fecha de Retiro:</span>
                      <p className="font-semibold text-slate-900">{worker.terminationDate || 'Vigente (Sin retiro)'}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-2">
                    Datos de Contacto y Ubicación
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div>
                      <span className="text-slate-600">Correo Electrónico:</span>
                      <p className="font-semibold text-slate-900">{worker.email}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Teléfono / Celular:</span>
                      <p className="font-semibold text-slate-900">{worker.phone}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Dirección:</span>
                      <p className="font-semibold text-slate-900">{worker.address || 'No registrada'}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Ciudad / Municipio:</span>
                      <p className="font-semibold text-slate-900">{worker.city}</p>
                    </div>
                  </div>
                </div>

                {/* Ficha del Perfil Sociodemográfico (Estándar 3.1.1) */}
                {(() => {
                  const cleanDoc = (worker.docNumber || '').replace(/[^0-9a-zA-Z]/g, '').toLowerCase();
                  const storedResp = getStoredSociodemographicResponses(organization.nit).find(
                    r => (r.docNumber || '').replace(/[^0-9a-zA-Z]/g, '').toLowerCase() === cleanDoc
                  );
                  const socio = storedResp?.profile || worker.sociodemographicProfile;
                  const age = calculateWorkerAge(storedResp?.birthDate || worker.birthDate);
                  const seniority = calculateSeniorityYears(storedResp?.hireDate || worker.hireDate);

                  return (
                    <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-3">
                      <div className="flex items-center justify-between border-b border-emerald-200/70 pb-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            <HeartPulse className="w-4 h-4 text-emerald-700" />
                            <span>Perfil Sociodemográfico del Trabajador (Estándar 3.1.1)</span>
                          </h4>
                          <p className="text-[10px] text-slate-500">
                            Alimentado automáticamente desde el enlace de encuesta sociodemográfica.
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            socio
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {socio ? `Diligenciado (${socio.surveyCompletedAt || 'Registrado'})` : 'Pendiente por responder'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <span className="text-slate-500 text-[11px] block">Edad y Rango Calculado:</span>
                          <p className="font-bold text-slate-900">
                            {age !== null ? `${age} años (${getAgeRangeLabel(age)})` : 'Sin fecha nac.'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Antigüedad en la Empresa:</span>
                          <p className="font-bold text-slate-900">
                            {seniority !== null ? `${seniority} años (${getSeniorityRangeLabel(seniority)})` : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Género:</span>
                          <p className="font-semibold text-slate-900">{socio?.gender || 'No registrado'}</p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Estado Civil:</span>
                          <p className="font-semibold text-slate-900">
                            {socio?.maritalStatus?.replace(/_/g, ' ') || 'No registrado'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Escolaridad:</span>
                          <p className="font-semibold text-slate-900">
                            {storedResp?.educationLevel || worker.educationLevel || 'No registrado'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Estrato Socioeconómico:</span>
                          <p className="font-semibold text-slate-900">
                            {socio?.socioeconomicStratum ? `Estrato ${socio.socioeconomicStratum}` : 'No registrado'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Vivienda / Cabeza de Familia:</span>
                          <p className="font-semibold text-slate-900">
                            {socio
                              ? `${(socio.housingType || 'No reg.').replace(/_/g, ' ')} • ${socio.isHeadOfHousehold ? 'Sí cabeza fam.' : 'No cabeza fam.'}`
                              : 'No registrado'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Personas a Cargo:</span>
                          <p className="font-semibold text-slate-900">
                            {socio ? `${socio.dependentsCount ?? 0} persona(s) a cargo` : 'No registrado'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Actividad Física / Hábitos:</span>
                          <p className="font-semibold text-slate-900">
                            {socio
                              ? `Act. Física: ${(socio.physicalActivity || 'No reg.').replace(/_/g, ' ')} • Fuma: ${socio.smokingHabit || 'No reg.'}`
                              : 'No registrado'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[11px] block">Transporte al Trabajo:</span>
                          <p className="font-semibold text-slate-900">
                            {socio?.commuteTransport?.replace(/_/g, ' ') || 'No registrado'}
                          </p>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-slate-500 text-[11px] block">Riesgo Principal Percibido en su Labor:</span>
                          <p className="font-semibold text-emerald-800">
                            {socio?.perceivedPrimaryRisk?.replace(/_/g, ' ') || 'No registrado'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* ============================================================ */}
            {/* PESTAÑA: INFORMACIÓN LABORAL E HISTORIAL */}
            {/* ============================================================ */}
            {activeTab === 'LABOR' && (
              <div className="space-y-4">
                {/* Cargo Actual */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="font-bold text-slate-900 text-xs">Condición Laboral Actual</h4>
                    <button
                      onClick={() => setIsLaborModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1.5 transition-colors"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Registrar Movimiento / Ascenso</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div>
                      <span className="text-slate-600">Cargo Actual:</span>
                      <p className="font-bold text-emerald-700">{worker.position}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Área:</span>
                      <p className="font-semibold text-slate-900">{worker.area}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Proceso:</span>
                      <p className="font-semibold text-slate-900">{worker.processName}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Centro de Trabajo / Sede:</span>
                      <p className="font-semibold text-slate-900">{worker.siteName}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Jefe Inmediato:</span>
                      <p className="font-semibold text-slate-900">{worker.immediateBoss || 'No asignado'}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Tipo de Vinculación:</span>
                      <p className="font-semibold text-slate-900">{worker.contractType.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Modalidad de Trabajo:</span>
                      <p className="font-semibold text-slate-900">{worker.workModality}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Jornada Laboral:</span>
                      <p className="font-semibold text-slate-900">{worker.workShift.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                </div>

                {/* Responsabilidades Asignadas en SG-SST */}
                <div className={`p-4 rounded-xl border transition-all ${
                  worker.hasSstResponsibilities
                    ? 'bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-white border-orange-300 shadow-sm'
                    : 'bg-white/80 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        worker.hasSstResponsibilities ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        <Shield className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">
                          Responsabilidades en Seguridad y Salud en el Trabajo (SG-SST)
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          Dec. 1072/2015 Art. 2.2.4.6.8 Num. 3 y Res. 0312/2019 Estándar 2.3.1 (Rendición Anual de Cuentas)
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditWorker(worker)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 text-orange-700 border border-orange-300 font-bold text-[11px] flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Edit className="w-3 h-3" />
                      <span>Modificar Responsabilidades</span>
                    </button>
                  </div>

                  <div className="pt-3">
                    {worker.hasSstResponsibilities ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-slate-500 text-[11px] block">Rol / Denominación SST:</span>
                            <span className="font-bold text-orange-900 text-sm">
                              {worker.sstRoleTitle || 'Cargo con Responsabilidades SG-SST'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 text-[11px] block">Nivel Organizacional:</span>
                            <span className="inline-block px-2 py-0.5 rounded bg-orange-100 text-orange-800 font-semibold text-[11px] border border-orange-200">
                              {worker.sstRoleCategory?.replace(/_/g, ' ') || 'RESPONSABLE SST'}
                            </span>
                          </div>
                        </div>

                        {worker.sstResponsibilitiesNotes && (
                          <div className="p-2.5 rounded-lg bg-orange-50/70 border border-orange-200 text-xs text-slate-800">
                            <span className="font-semibold text-orange-950 block text-[11px] mb-0.5">Alcance formal asignado:</span>
                            <p className="text-slate-700 text-[11px] leading-relaxed">{worker.sstResponsibilitiesNotes}</p>
                          </div>
                        )}

                        <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2 flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Habilitado y sincronizado automáticamente en el listado de <strong>Rendición Anual de Cuentas (2.3.1)</strong> y asignaciones del <strong>Plan Anual de Trabajo</strong>.</span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3 text-xs text-slate-600 py-1">
                        <div>
                          <p className="font-medium text-slate-800">Este cargo no tiene responsabilidades específicas asignadas en el SG-SST.</p>
                          <p className="text-[11px] text-slate-500">Aplica únicamente a convocatorias generales (inducciones, capacitaciones y dotación). No rinde cuentas de gestión directiva.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onEditWorker(worker)}
                          className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shrink-0 shadow-sm transition-all"
                        >
                          + Asignar Responsabilidades SST
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Línea de Tiempo del Historial Laboral */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">
                        Línea de Tiempo del Historial Laboral
                      </h4>
                      <p className="text-[11px] text-slate-600">
                        Conserva todos los cargos, promociones y traslados sin sobrescribir información histórica.
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-600 font-mono">
                      {worker.laborHistory.length} registros
                    </span>
                  </div>

                  <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                    {worker.laborHistory.map((item, idx) => (
                      <div key={item.id || idx} className="relative group">
                        <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-slate-50 border-2 border-emerald-500 group-hover:scale-125 transition-transform" />
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-300 transition-colors">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 text-xs">{item.newPosition}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                              {item.reason}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-1 flex flex-wrap gap-2">
                            <span>📅 {item.changeDate}</span>
                            <span>•</span>
                            <span>Área: {item.newArea}</span>
                            {item.newSalary && (
                              <>
                                <span>•</span>
                                <span className="text-emerald-700">
                                  ${item.newSalary.toLocaleString()} COP
                                </span>
                              </>
                            )}
                          </div>
                          {item.previousPosition && (
                            <div className="text-[10px] text-slate-600 mt-1">
                              Cargo previo: {item.previousPosition}
                            </div>
                          )}
                          {item.notes && (
                            <p className="text-[11px] text-slate-700 mt-1.5 italic bg-white/80 p-1.5 rounded">
                              "{item.notes}"
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* PESTAÑA: PERFIL ACADÉMICO & LICENCIAS */}
            {/* ============================================================ */}
            {activeTab === 'ACADEMIC' && (
              <div className="space-y-4">
                {/* Títulos & Nivel Educativo */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 flex-wrap gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Formación Académica Formal</h4>
                      <span className="text-[10px] text-emerald-700 font-semibold uppercase">
                        Nivel Declarado: {worker.educationLevel}
                      </span>
                    </div>
                    <button
                      onClick={() => handleOpenDocModal('DIPLOMA')}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Cargar Diploma / Acta de Grado</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {worker.academicRecords.length === 0 ? (
                      <p className="text-slate-600 text-xs italic">No hay títulos académicos registrados.</p>
                    ) : (
                      worker.academicRecords.map(acad => (
                        <div key={acad.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <div className="font-semibold text-slate-900">{acad.degreeTitle}</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">{acad.institution}</div>
                          <div className="text-[10px] text-slate-600 mt-1">
                            Graduado: {acad.graduationDate} • Estado: {acad.status}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Diplomas y Actas de Grado Digitalizadas y Adjuntas */}
                  {(() => {
                    const diplomas = worker.digitalDocuments.filter(d => d.type === 'DIPLOMA');
                    return (
                      <div className="mt-3 pt-3 border-t border-slate-200">
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <GraduationCap className="w-4 h-4 text-blue-600" />
                            <span>Soportes Digitales de Diplomas & Actas ({diplomas.length})</span>
                          </h5>
                          {diplomas.length > 0 && (
                            <span className="text-[10px] text-emerald-700 font-semibold">
                              ✓ Soportes Verificados en Expediente
                            </span>
                          )}
                        </div>

                        {diplomas.length === 0 ? (
                          <div className="p-3 rounded-xl bg-blue-50/50 border border-dashed border-blue-200 text-center flex flex-col items-center justify-center gap-1.5">
                            <p className="text-slate-600 text-[11px]">
                              Aún no has adjuntado el archivo digital del diploma para este trabajador.
                            </p>
                            <button
                              onClick={() => handleOpenDocModal('DIPLOMA')}
                              className="text-xs text-blue-600 hover:text-blue-800 font-bold inline-flex items-center gap-1 underline underline-offset-2"
                            >
                              <Plus className="w-3.5 h-3.5" /> Subir archivo del diploma ahora (PDF / Imagen)
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {diplomas.map(dip => (
                              <div
                                key={dip.id}
                                className="p-2.5 rounded-xl bg-white border border-blue-200 shadow-sm flex items-center justify-between gap-2.5 hover:border-blue-400 transition-colors"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                                    <FileCheck className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-bold text-slate-900 text-xs truncate">{dip.title}</p>
                                    <p className="text-[10px] text-slate-500 truncate">
                                      {dip.fileName} {dip.fileSize ? `• ${dip.fileSize}` : ''}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {dip.url ? (
                                    <>
                                      <a
                                        href={dip.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold flex items-center gap-1 border border-blue-200 transition-colors"
                                        title="Ver diploma"
                                      >
                                        <Eye className="w-3 h-3" />
                                        <span>Ver</span>
                                      </a>
                                      <a
                                        href={dip.url}
                                        download={dip.fileName || `${dip.title}.pdf`}
                                        className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium flex items-center gap-1 transition-colors"
                                        title="Descargar diploma"
                                      >
                                        <Download className="w-3 h-3" />
                                      </a>
                                    </>
                                  ) : (
                                    <button
                                      onClick={() => showNotification(`Descargando ${dip.fileName}`)}
                                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium flex items-center gap-1 transition-colors"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>Descargar</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Licencias Profesionales (SST, Tarjeta, COPNIA) */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 flex-wrap gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">Licencias y Tarjetas Profesionales</h4>
                      <span className="text-[10px] text-slate-600 font-normal">
                        Vigencia legal verificada
                      </span>
                    </div>
                    <button
                      onClick={() => handleOpenDocModal('LICENCIA_SST')}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] flex items-center gap-1 transition-colors border border-slate-300"
                    >
                      <Plus className="w-3 h-3" />
                      <span>+ Adjuntar Licencia / Tarjeta</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {worker.licenses.length === 0 ? (
                      <p className="text-slate-600 text-xs italic">No registra licencias profesionales obligatorias.</p>
                    ) : (
                      worker.licenses.map(lic => (
                        <div key={lic.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{lic.name}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                              {lic.status}
                            </span>
                          </div>
                          <p className="text-slate-700 font-mono text-[11px]">No. {lic.number}</p>
                          {lic.resolutionNumber && (
                            <p className="text-[11px] text-slate-600">{lic.resolutionNumber}</p>
                          )}
                          <div className="text-[10px] text-slate-600 flex justify-between pt-1">
                            <span>Expide: {lic.issuingEntity}</span>
                            {lic.expiryDate && <span>Vence: {lic.expiryDate}</span>}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Certificaciones Técnicas (Alturas, 50H, etc.) */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 flex-wrap gap-2">
                    <h4 className="font-bold text-slate-900 text-xs">
                      Certificaciones y Cursos de Ley (SST / PESV / Ambiental)
                    </h4>
                    <button
                      onClick={() => handleOpenDocModal('CERTIFICADO_ALTURAS')}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] flex items-center gap-1 transition-colors border border-slate-300"
                    >
                      <Plus className="w-3 h-3" />
                      <span>+ Adjuntar Certificación</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {worker.certifications.length === 0 ? (
                      <p className="text-slate-600 text-xs italic">Sin certificaciones técnicas registradas.</p>
                    ) : (
                      worker.certifications.map(cert => (
                        <div
                          key={cert.id}
                          className={`p-3 rounded-lg border space-y-1 ${
                            cert.status === 'VENCIDO'
                              ? 'bg-rose-50 border-rose-200'
                              : cert.status === 'POR_VENCER'
                              ? 'bg-amber-50 border-amber-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">{cert.title}</span>
                            <span
                              className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                                cert.status === 'VENCIDO'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : cert.status === 'POR_VENCER'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {cert.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">Entidad: {cert.entity}</div>
                          <div className="text-[10px] text-slate-600 flex justify-between pt-1">
                            <span>Expedido: {cert.issueDate}</span>
                            {cert.expiryDate && (
                              <span className="font-semibold text-amber-700">Vence: {cert.expiryDate}</span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* PESTAÑA: HOJA DE VIDA DIGITAL & DOCUMENTOS */}
            {/* ============================================================ */}
            {activeTab === 'DOCS' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs">Repositorio Digital de Documentos</h4>
                    <p className="text-[11px] text-slate-600">
                      Expediente documental con control de vigencia y alertas automáticas.
                    </p>
                  </div>
                  <button
                    onClick={() => handleOpenDocModal()}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adjuntar Documento</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-200 rounded-xl bg-white/80 border border-slate-200 overflow-hidden">
                  {worker.digitalDocuments.length === 0 ? (
                    <div className="p-8 text-center text-slate-600 text-xs">
                      No hay documentos cargados en el expediente de este trabajador.
                    </div>
                  ) : (
                    worker.digitalDocuments.map(doc => (
                      <div
                        key={doc.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-blue-100 text-blue-700 shrink-0 mt-0.5">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 text-xs">{doc.title}</span>
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                                  doc.status === 'VENCIDO'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : doc.status === 'POR_VENCER'
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                              >
                                {doc.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono">{doc.fileName}</span>
                              {doc.fileSize && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 text-slate-700 font-mono">
                                  {doc.fileSize}
                                </span>
                              )}
                              <span>• Tipo: {doc.type.replace(/_/g, ' ')}</span>
                            </div>
                            {doc.expiryDate && (
                              <div className="text-[10px] text-amber-700 mt-0.5 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>Vence el: {doc.expiryDate}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 self-end sm:self-center">
                          {doc.url ? (
                            <>
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs flex items-center gap-1 transition-colors font-medium"
                                title="Abrir / Previsualizar archivo"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver</span>
                              </a>
                              <a
                                href={doc.url}
                                download={doc.fileName || `${doc.title}.pdf`}
                                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs flex items-center gap-1 transition-colors font-medium"
                                title="Descargar archivo en tu equipo"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Descargar</span>
                              </a>
                            </>
                          ) : (
                            <button
                              onClick={() =>
                                showNotification(`Descargando documento digital: ${doc.fileName}`)
                              }
                              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs flex items-center gap-1 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Descargar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* PESTAÑA: EXPEDIENTE SG-SST (ALIMENTACIÓN AUTOMÁTICA) */}
            {/* ============================================================ */}
            {activeTab === 'SST' && (
              <div className="space-y-4">
                {/* Asignación de Responsabilidades SST */}
                <div className={`p-4 rounded-xl border transition-all ${
                  worker.hasSstResponsibilities
                    ? 'bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-white border-orange-300 shadow-sm'
                    : 'bg-white/80 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        worker.hasSstResponsibilities ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        <Shield className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs">
                          Asignación Formal de Responsabilidades en SG-SST (Dec. 1072/15 Art. 2.2.4.6.8 Num. 3)
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          {worker.hasSstResponsibilities
                            ? `Cargo con rol activo: ${worker.sstRoleTitle || 'Responsable SST'} • Reporta en Rendición de Cuentas (2.3.1)`
                            : 'Personal Operativo / Administrativo General • Sin rendición de cuentas directiva'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEditWorker(worker)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-orange-50 text-orange-700 border border-orange-300 font-bold text-[11px] flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Edit className="w-3 h-3" />
                      <span>{worker.hasSstResponsibilities ? 'Editar Rol SST' : '+ Asignar Rol SST'}</span>
                    </button>
                  </div>

                  {worker.hasSstResponsibilities && worker.sstResponsibilitiesNotes && (
                    <div className="pt-2.5 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900 text-[11px] block">Responsabilidades formalmente asignadas:</span>
                      <p className="text-[11px] text-slate-600 mt-0.5">{worker.sstResponsibilitiesNotes}</p>
                    </div>
                  )}
                </div>

                {/* Inducciones & Reinducciones */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>Inducción y Reinducción en SG-SST</span>
                    </h4>
                    <span className="text-[10px] text-slate-600">
                      {worker.inductions.length} registros
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {worker.inductions.length === 0 ? (
                      <p className="text-slate-600 text-xs italic">Sin registros de inducción.</p>
                    ) : (
                      worker.inductions.map(ind => (
                        <div key={ind.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                          <div className="flex justify-between font-semibold text-slate-900">
                            <span>{ind.type}</span>
                            <span className="text-emerald-700 font-bold">
                              {ind.evaluationScore ? `${ind.evaluationScore} pts` : 'Aprobada'}
                            </span>
                          </div>
                          <div className="text-slate-600 text-[10px] mt-0.5">
                            Fecha: {ind.date} • Formador: {ind.trainerName}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Formación y Capacitación (Alimentado automáticamente desde Programa Anual y Aula Virtual AGAE) */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-indigo-700" />
                      <span>Formación y Capacitación (Programa Anual & Aula Virtual AGAE)</span>
                    </h4>
                    <span className="text-[10px] text-slate-600 font-mono">
                      {worker.trainings.filter(t => t.approved).length} aprobadas • {worker.trainings.reduce((acc, t) => acc + t.hours, 0)} hrs
                    </span>
                  </div>

                  <div className="space-y-2">
                    {worker.trainings.length === 0 ? (
                      <p className="text-slate-600 text-xs italic py-2 text-center">
                        No registra capacitaciones completadas aún. Las asistencias registradas en el Programa Anual o el Aula Virtual se sincronizan aquí de forma automática.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden bg-slate-50/60 text-xs">
                        {worker.trainings.map((trn, idx) => (
                          <div key={trn.id || idx} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 transition-colors">
                            <div className="space-y-0.5">
                              <span className="font-bold text-slate-900 block">{trn.trainingTitle}</span>
                              <div className="flex items-center gap-2 text-[11px] text-slate-600">
                                <span>Fecha: {trn.date}</span>
                                <span>•</span>
                                <span>Duración: {trn.hours} hrs</span>
                                <span>•</span>
                                <span>Facilitador: {trn.trainerName}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {trn.score !== undefined && (
                                <span className="font-mono text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                                  Nota: {trn.score}%
                                </span>
                              )}
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                trn.approved ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {trn.approved ? 'APROBADO' : 'NO APROBADO'}
                              </span>
                              {trn.certificateFileName && (
                                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                  {trn.certificateFileName}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Dotaciones de EPP (Asociadas automáticamente desde 4.2.6 Entregas Individuales) */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
                      <HardHat className="w-4 h-4 text-orange-700" />
                      <span>Historial de Entrega de EPP (Dotaciones)</span>
                    </h4>
                    <span className="text-[10px] font-semibold text-slate-500">
                      Sincronizado desde Matriz y Entregas de EPP (4.2.6)
                    </span>
                  </div>

                  {(() => {
                    const normDoc = (worker.docNumber || '').replace(/\D/g, '');
                    const normName = `${worker.firstName} ${worker.lastName}`.trim().toLowerCase();
                    const moduleDeliveries = (preventionControlsGlobalState?.eppDeliveries || []).filter(d => {
                      const dDoc = (d.workerDocId || '').replace(/\D/g, '');
                      const dName = (d.workerName || '').trim().toLowerCase();
                      return (normDoc && dDoc === normDoc) || (normName && dName === normName);
                    });

                    if (moduleDeliveries.length === 0 && worker.eppDeliveries.length === 0) {
                      return <p className="text-slate-600 text-xs italic">No hay entregas registradas.</p>;
                    }

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {moduleDeliveries.map(del => (
                          <div key={del.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-teal-800">{del.consecutive}</span>
                              <span className="text-slate-500 font-mono text-[10px]">{del.deliveryDate}</span>
                            </div>
                            <div className="space-y-0.5">
                              {del.itemsDelivered.map((it, idx) => (
                                <div key={idx} className="font-semibold text-slate-900 flex justify-between gap-2">
                                  <span>{it.eppName}</span>
                                  <span className="text-orange-700 font-mono shrink-0">
                                    x{it.quantity}{it.size ? ` • Talla ${it.size}` : ''}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                              <div className="flex items-center gap-1.5">
                                {del.workerSignatureDataUrl ? (
                                  <img
                                    src={del.workerSignatureDataUrl}
                                    alt="Firma"
                                    className="h-6 w-14 object-contain bg-white border border-slate-200 rounded px-0.5"
                                  />
                                ) : null}
                                <span className="text-emerald-700 font-semibold text-[10px]">
                                  Firma: ✓
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => exportEppDeliveryReceiptPdf(del, organization)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-teal-300 text-teal-800 hover:bg-teal-50 font-bold text-[10px] cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                            </div>
                          </div>
                        ))}
                        {moduleDeliveries.length === 0 &&
                          worker.eppDeliveries.map(epp => (
                            <div key={epp.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                              <div className="font-semibold text-slate-900 flex justify-between">
                                <span>{epp.elementName}</span>
                                <span className="text-orange-700 font-mono">
                                  x{epp.quantity}{epp.size ? ` • Talla ${epp.size}` : ''}
                                </span>
                              </div>
                              <div className="text-slate-600 text-[10px] mt-0.5 flex justify-between">
                                <span>Fecha: {epp.date} ({epp.deliveryReason})</span>
                                <span className="text-emerald-700">Firma: {epp.signedReceipt ? '✓' : 'Pendiente'}</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Comités y Designaciones (COPASST, Vigía, Convivencia, Brigada) */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-2.5">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-2 flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-700" />
                    <span>Participación en Comités de Ley y Brigadas</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {worker.committeeParticipations.length === 0 ? (
                      <p className="text-slate-600 text-xs italic">El trabajador no integra comités actualmente.</p>
                    ) : (
                      worker.committeeParticipations.map(com => (
                        <div key={com.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px]">
                          <div className="flex justify-between font-semibold text-slate-900">
                            <span>{com.committeeType.replace(/_/g, ' ')}</span>
                            <span className="text-blue-700 uppercase font-bold">{com.role}</span>
                          </div>
                          <div className="text-slate-600 text-[10px] mt-0.5">
                            Periodo: {com.periodStart} al {com.periodEnd} • Representa: {com.representedParty}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Exámenes Médicos Ocupacionales (Privacidad & Aptitud) */}
                <div className="p-4 rounded-xl bg-white/80 border border-slate-200 space-y-2.5">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-2 flex items-center gap-2">
                    <HeartPulse className="w-4 h-4 text-rose-700" />
                    <span>Evaluaciones Médicas Ocupacionales (Control de Confidencialidad)</span>
                  </h4>

                  <div className="space-y-2">
                    {worker.occupationalExams.length === 0 ? (
                      <p className="text-slate-600 text-xs italic">Sin evaluaciones médicas ocupacionales cargadas.</p>
                    ) : (
                      worker.occupationalExams.map(med => (
                        <div key={med.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900">Examen {med.type}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                                med.concept === 'APTO'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {med.concept.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Fecha: {med.date} • IPS: {med.medicalIps}
                          </div>
                          {med.recommendations && (
                            <p className="text-[11px] text-slate-700 bg-white/80 p-2 rounded border border-slate-200">
                              🔒 <strong>Recomendaciones Médicas:</strong> {med.recommendations}
                            </p>
                          )}
                          {med.nextExamDate && (
                            <div className="text-[10px] text-slate-600 text-right">
                              Próximo examen sugerido: {med.nextExamDate}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* PESTAÑA: TRAZABILIDAD & AUDITORÍA */}
            {/* ============================================================ */}
            {activeTab === 'AUDIT' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs">Bitácora Inmutable de Auditoría</h4>
                    <p className="text-[11px] text-slate-600">
                      Trazabilidad legal de cada modificación realizada en el expediente digital.
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                    {worker.auditTrail.length} eventos
                  </span>
                </div>

                <div className="divide-y divide-slate-200 rounded-xl bg-white/80 border border-slate-200 overflow-hidden">
                  {worker.auditTrail.map(audit => (
                    <div key={audit.id} className="p-3 text-[11px] space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{audit.action}</span>
                        <span className="text-[10px] text-slate-600 font-mono">{audit.timestamp}</span>
                      </div>
                      <div className="text-slate-600">
                        Usuario: <span className="text-slate-800">{audit.userName}</span>
                      </div>
                      {audit.reason && (
                        <div className="text-slate-700 italic">Motivo: {audit.reason}</div>
                      )}
                      {audit.previousValue && (
                        <div className="text-[10px] text-slate-600">
                          Cambio: de "{audit.previousValue}" ➔ "{audit.newValue}"
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sub-modales de acción directa */}
      <LaborChangeModal
        worker={worker}
        isOpen={isLaborModalOpen}
        onClose={() => setIsLaborModalOpen(false)}
      />
      <EppDeliveryModal
        worker={worker}
        isOpen={isEppModalOpen}
        onClose={() => setIsEppModalOpen(false)}
      />
      <DocumentUploadModal
        worker={worker}
        isOpen={isDocModalOpen}
        initialDocType={docModalType}
        onClose={() => {
          setIsDocModalOpen(false);
          setDocModalType(undefined);
        }}
      />
    </>
  );
};
