'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Camera,
  Upload,
  Send,
  Building2,
  MapPin,
  Lock,
  Smartphone,
  Eye,
  X,
  FileCheck,
  Check,
  RefreshCw,
  Info,
  Clock,
  ThumbsUp,
  UserCheck,
  Plus,
  RotateCcw,
  Copy
} from 'lucide-react';
import { SstQrReport, QrReportType, QrReportPriority, QrReportStatus } from '@/types/communication';
import { savePublicQrReport, getPublicQrReports, pushPublicQrReportToServer } from '@/lib/qr-reports-storage';
import { compressImageFile } from '@/lib/image-compressor';

function QrReportFormContent() {
  const searchParams = useSearchParams();

  // Read query params from QR scan URL
  const nitParam = (searchParams?.get('nit') || '').trim();
  const initialCompany = searchParams?.get('empresa') || 'Mi Empresa';
  const sedesParam = (searchParams?.get('sedes') || '')
    .split('|')
    .map(s => s.trim())
    .filter(Boolean);
  const sedeParam = (searchParams?.get('sede') || '').trim();
  const initialSede = sedeParam || sedesParam[0] || 'Sede Principal';

  const [companyName, setCompanyName] = useState<string>(initialCompany);
  const [siteName, setSiteName] = useState<string>(initialSede);
  const [companySedes, setCompanySedes] = useState<string[]>(() => {
    const base = [...sedesParam];
    if (sedeParam && !base.includes(sedeParam)) base.unshift(sedeParam);
    return base;
  });
  const [locationDetail, setLocationDetail] = useState<string>('');
  const [reportType, setReportType] = useState<QrReportType>('CONDICION_INSEGURA');
  const [priority, setPriority] = useState<QrReportPriority>('ALTA');
  const [description, setDescription] = useState<string>('');
  const [immediateActionTaken, setImmediateActionTaken] = useState<string>('');

  // Anonymous toggle and reporter data
  const [isAnonymous, setIsAnonymous] = useState<boolean>(true);
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterPhone, setReporterPhone] = useState<string>('');
  const [reporterRole, setReporterRole] = useState<string>('');

  // Photographic evidence state
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [photoFileName, setPhotoFileName] = useState<string>('');

  // Submission & Sync state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedReport, setSubmittedReport] = useState<SstQrReport | null>(null);
  const [syncStatus, setSyncStatus] = useState<'IDLE' | 'SYNCING' | 'SYNCED' | 'OFFLINE'>('IDLE');

  // Lista dinámica de sedes reales de la empresa (sin sedes de ejemplo hardcodeadas)
  const availableSedes = React.useMemo(() => {
    const merged: string[] = [];
    const pushUnique = (name: string) => {
      const clean = name.trim();
      if (clean && !merged.includes(clean)) merged.push(clean);
    };
    companySedes.forEach(pushUnique);
    if (sedeParam) pushUnique(sedeParam);
    if (merged.length === 0) {
      pushUnique('Sede Principal');
    }
    pushUnique('Otra Sede / En Misión Operativa');
    return merged;
  }, [companySedes, sedeParam]);

  useEffect(() => {
    if (searchParams?.get('empresa')) {
      setCompanyName(searchParams.get('empresa')!);
    }
    if (searchParams?.get('sede')) {
      setSiteName(searchParams.get('sede')!);
    }

    const fromParam = (searchParams?.get('sedes') || '')
      .split('|')
      .map(s => s.trim())
      .filter(Boolean);
    if (fromParam.length > 0) {
      setCompanySedes(fromParam);
      if (!searchParams?.get('sede')) {
        setSiteName(fromParam[0]);
      }
    }

    // Cargar sedes reales desde el servidor por NIT de la empresa
    const nitClean = (searchParams?.get('nit') || '').trim();
    if (!nitClean) return;

    let cancelled = false;
    fetch(`/api/reportes.php?accion=sedes&tenant=${encodeURIComponent(nitClean)}`, {
      cache: 'no-store'
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (cancelled || !data?.ok) return;
        if (data.companyName && !searchParams?.get('empresa')) {
          setCompanyName(data.companyName);
        }
        if (Array.isArray(data.sedes) && data.sedes.length > 0) {
          setCompanySedes(data.sedes);
          if (!searchParams?.get('sede')) {
            setSiteName(data.sedes[0]);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoFileName(file.name);
    try {
      const compressedDataUrl = await compressImageFile(file, 1200, 1200, 0.72);
      setPhotoDataUrl(compressedDataUrl);
    } catch (err) {
      console.warn('Error comprimiendo foto de reporte:', err);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotoDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!description.trim()) {
      alert('Por favor describa la situación o riesgo observado.');
      return;
    }

    if (!locationDetail.trim()) {
      alert('Por favor especifique la ubicación exacta o área.');
      return;
    }

    setIsSubmitting(true);

    const now = new Date();
    const nowStr = now.toISOString().substring(0, 16).replace('T', ' ');
    const year = now.getFullYear();

    // Get current count to generate sequential consecutive
    const existing = getPublicQrReports();
    const nextNum = existing.length + 10;
    const consecutive = `REP-${year}-${String(nextNum).padStart(3, '0')}`;

    const newReport: SstQrReport = {
      id: `rep-qr-${Date.now()}`,
      consecutive,
      companyId: 'comp-client-001',
      companyName: companyName || 'Mi Empresa',
      siteId: 'site-principal',
      siteName: siteName || 'Sede Principal',
      reportDate: nowStr,
      reportType,
      location: locationDetail.trim(),
      description: description.trim(),
      estimatedRisk: priority === 'CRITICA_INMEDIATA' ? 'GRAVE_INMINENTE' : priority === 'ALTA' ? 'ALTO' : priority === 'MEDIA' ? 'MEDIO' : 'BAJO',
      immediateActionTaken: immediateActionTaken.trim() || undefined,
      evidencePhotoUrl: photoDataUrl || undefined,
      isAnonymous,
      reporterName: isAnonymous ? undefined : (reporterName.trim() || undefined),
      reporterPhone: isAnonymous ? undefined : (reporterPhone.trim() || undefined),
      reporterRole: isAnonymous ? undefined : (reporterRole.trim() || undefined),
      priority,
      status: 'RECIBIDO',
      isGraveOrImminentRisk: priority === 'CRITICA_INMEDIATA',
      requiresImmediateCorrection: priority === 'CRITICA_INMEDIATA' || priority === 'ALTA',
      requiresInspection: true,
      requiresHazardMatrixReview: priority === 'CRITICA_INMEDIATA',
      requiresFormalInvestigation:
        reportType === 'INCIDENTE_TRABAJO' ||
        reportType === 'ACCIDENTE_TRABAJO' ||
        priority === 'CRITICA_INMEDIATA',
      requiresAcpm: false,
      internalNotes: [
        {
          id: `note-init-${Date.now()}`,
          author: 'Recepción Móvil QR (Pública)',
          date: nowStr,
          comment: `Reporte recibido vía Código QR desde dispositivo móvil para la sede "${siteName}". Prioridad estimada: ${priority}.`
        }
      ],
      updatedAt: new Date().toISOString()
    };

    savePublicQrReport(newReport);
    setSubmittedReport(newReport);
    setIsSubmitting(false);
    setSyncStatus('SYNCING');

    pushPublicQrReportToServer(newReport)
      .then(ok => {
        setSyncStatus(ok ? 'SYNCED' : 'OFFLINE');
      })
      .catch(() => {
        setSyncStatus('OFFLINE');
      });
  };

  const handleRetrySync = async () => {
    if (!submittedReport) return;
    setSyncStatus('SYNCING');
    try {
      const ok = await pushPublicQrReportToServer(submittedReport);
      setSyncStatus(ok ? 'SYNCED' : 'OFFLINE');
      if (ok) {
        alert('✓ ¡Reporte sincronizado exitosamente con la plataforma central!');
      } else {
        alert('⚠️ No se pudo conectar con el servidor. Verifica tu conexión.');
      }
    } catch {
      setSyncStatus('OFFLINE');
    }
  };

  const generateManualSyncCode = () => {
    if (!submittedReport) return '';
    try {
      const payload = {
        id: submittedReport.id,
        c: submittedReport.consecutive,
        cp: submittedReport.companyName,
        s: submittedReport.siteName,
        d: submittedReport.reportDate,
        t: submittedReport.reportType,
        l: submittedReport.location,
        ds: submittedReport.description,
        p: submittedReport.priority,
        a: submittedReport.isAnonymous,
        rn: submittedReport.reporterName
      };
      return 'AGAE-REP:' + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    } catch {
      return '';
    }
  };

  const handleReset = () => {
    setDescription('');
    setLocationDetail('');
    setImmediateActionTaken('');
    setPhotoDataUrl('');
    setPhotoFileName('');
    setSubmittedReport(null);
    setSyncStatus('IDLE');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between selection:bg-teal-500 selection:text-white pb-12">
      {/* Top Branding Banner */}
      <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-30 px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center font-black text-slate-950 text-sm shadow-md shadow-teal-500/20">
              A
            </div>
            <div>
              <span className="font-extrabold text-sm tracking-tight text-white block">
                AGAE <span className="text-teal-400">SOLUTIONS</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium tracking-wide">
                Canal Oficial de Reportes SST • Dec. 1072
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[10px] text-teal-400 font-bold">
            <Lock className="w-3 h-3 text-teal-400" />
            <span>Canal Confidencial</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-xl mx-auto w-full px-4 pt-4 flex-1">
        {submittedReport ? (
          /* Confirmation Success Screen */
          <div className="bg-slate-800/90 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <div className="space-y-2">
              <span className="px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                Reporte Radicado Exitosamente
              </span>
              <h2 className="text-2xl font-black text-white">¡Gracias por Cuidar a tu Equipo!</h2>
              <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
                Tu reporte ha sido recibido de forma inmediata por el equipo de Seguridad y Salud en el Trabajo (HSEQ). Juntos prevenimos incidentes y protegemos vidas.
              </p>
            </div>

            {/* Cloud Real-Time Sync Indicator */}
            {syncStatus === 'SYNCING' && (
              <div className="bg-slate-900 border border-teal-500/40 rounded-xl p-3.5 text-left flex items-center gap-3 shadow-md text-teal-300">
                <div className="w-4 h-4 border-2 border-teal-400 border-t-transparent rounded-full animate-spin shrink-0" />
                <span className="text-xs font-bold">Sincronizando con la plataforma central (DonWeb Cloud)...</span>
              </div>
            )}

            {syncStatus === 'SYNCED' && (
              <div className="bg-emerald-950/60 border border-emerald-500/50 rounded-xl p-3.5 text-left flex items-center gap-2.5 shadow-md">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-300">¡Sincronizado en tiempo real con la Plataforma Central!</div>
                  <div className="text-[10px] text-slate-300">El reporte ya ingresó y se cargó en la bandeja de gestión de la empresa.</div>
                </div>
              </div>
            )}

            {syncStatus === 'OFFLINE' && (
              <div className="bg-amber-950/60 border border-amber-500/50 rounded-xl p-3.5 text-left space-y-2 shadow-md">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Guardado localmente en tu celular</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Si tu teléfono tiene datos móviles o wifi, pulsa el botón para sincronizar con la plataforma:
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRetrySync}
                    className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reintentar sincronización ahora</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const code = generateManualSyncCode();
                      if (code) {
                        navigator.clipboard?.writeText(code).then(() => {
                          alert('✓ Código de sincronización copiado al portapapeles.');
                        }).catch(() => {
                          prompt('Copia este código de sincronización:', code);
                        });
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 border border-slate-700"
                  >
                    <Copy className="w-3.5 h-3.5 text-teal-400" />
                    <span>Copiar Código</span>
                  </button>
                </div>
              </div>
            )}

            {/* Radicado Receipt Box */}
            <div className="bg-slate-900/90 rounded-xl p-4 border border-slate-700 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Número de Radicado:</span>
                <span className="font-mono font-black text-teal-400 text-sm">{submittedReport.consecutive}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Empresa:</span>
                <span className="font-bold text-white text-right">{submittedReport.companyName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Sede:</span>
                <span className="font-medium text-slate-200 text-right">{submittedReport.siteName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Ubicación:</span>
                <span className="font-medium text-slate-200 text-right">{submittedReport.location}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Tipo de Evento:</span>
                <span className="font-bold text-amber-400 text-right">{submittedReport.reportType.replace(/_/g, ' ')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Fecha y Hora:</span>
                <span className="font-medium text-slate-300 text-right">{submittedReport.reportDate}</span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                <span className="text-slate-400">Modalidad:</span>
                <span className="font-bold text-teal-400">
                  {submittedReport.isAnonymous ? 'Anónimo (100% Protegido)' : `Identificado (${submittedReport.reporterName})`}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-teal-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Enviar Otro Reporte de Seguridad</span>
              </button>

              <button
                type="button"
                onClick={() => window.close()}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
              >
                Cerrar Ventana
              </button>
            </div>
          </div>
        ) : (
          /* Form Screen */
          <div className="space-y-4">
            {/* Header Card */}
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-5 border border-slate-700/80 shadow-xl space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-300 text-[10px] font-bold uppercase tracking-wider">
                  {companyName}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                ¡Tu Reporte Oportuno Salva Vidas!
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Reporta en menos de 1 minuto cualquier condición peligrosa, comportamiento o sugerencia. No necesitas iniciar sesión.
              </p>
            </div>

            {/* Main Interactive Form */}
            <form onSubmit={handleSubmit} className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 space-y-4 shadow-xl text-xs backdrop-blur-sm">
              {/* Step 1: Report Type Selector */}
              <div className="space-y-2">
                <label className="font-bold text-slate-200 block text-xs flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>1. ¿Qué tipo de situación observaste? *</span>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'CONDICION_INSEGURA', label: 'Condición Insegura', desc: 'Infraestructura, piso, cables, máquinas dañadas', color: 'border-amber-500/60 bg-amber-500/10 text-amber-300' },
                    { id: 'ACTO_INSEGURO', label: 'Acto Inseguro', desc: 'Práctica riesgosa, omisión de EPP o procedimiento', color: 'border-rose-500/60 bg-rose-500/10 text-rose-300' },
                    { id: 'INCIDENTE_TRABAJO', label: 'Casi-Accidente / Incidente', desc: 'Evento que casi causa una lesión o daño (Res. 1401)', color: 'border-orange-500/60 bg-orange-500/10 text-orange-300' },
                    { id: 'ACCIDENTE_TRABAJO', label: 'Accidente de Trabajo', desc: 'Lesión o golpe ocurrido durante la labor (FURAT)', color: 'border-rose-600/60 bg-rose-600/10 text-rose-300' },
                    { id: 'PROPUESTA_MEJORA', label: 'Oportunidad de Mejora', desc: 'Propuesta para trabajar más seguro o cómodo', color: 'border-teal-500/60 bg-teal-500/10 text-teal-300' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setReportType(t.id as QrReportType)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        reportType === t.id
                          ? `${t.color} ring-2 ring-teal-400/40 font-bold shadow-md`
                          : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span className="font-extrabold text-[11px] block">{t.label}</span>
                      <span className="text-[10px] opacity-75 mt-1 block leading-tight">{t.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Sede & Exact Location */}
              <div className="space-y-3 pt-2 border-t border-slate-700/60">
                <label className="font-bold text-slate-200 block text-xs flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-400" />
                  <span>2. ¿Dónde ocurrió o se encuentra el peligro? *</span>
                </label>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">Sede / Centro de Trabajo</label>
                  <select
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs focus:outline-none focus:border-teal-500 font-medium"
                  >
                    {availableSedes.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">Ubicación Detallada o Área *</label>
                  <input
                    type="text"
                    required
                    value={locationDetail}
                    onChange={(e) => setLocationDetail(e.target.value)}
                    placeholder="Ej: Bahía 02, pasillo de almacenamiento, frente a estiba de químicos..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-slate-100 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-500"
                  />
                </div>
              </div>

              {/* Step 3: Description & Severity */}
              <div className="space-y-3 pt-2 border-t border-slate-700/60">
                <label className="font-bold text-slate-200 block text-xs flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-teal-400" />
                  <span>3. Descripción de la Situación *</span>
                </label>

                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe claramente qué viste: ¿hay riesgo de caída, golpe, corte, incendio o fuga? ¿hay equipos o personas en peligro?..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-slate-100 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-500 leading-relaxed"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">Nivel de Riesgo Estimado</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as QrReportPriority)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-slate-100 text-xs font-semibold focus:outline-none focus:border-teal-500"
                    >
                      <option value="CRITICA_INMEDIATA">🔴 Crítica Inmediata (Peligro grave)</option>
                      <option value="ALTA">🟠 Alta (Atención en menos de 24h)</option>
                      <option value="MEDIA">🟡 Media (Riesgo moderado)</option>
                      <option value="BAJA">🟢 Baja (Leve / Preventivo)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">Acción Inmediata (Opcional)</label>
                    <input
                      type="text"
                      value={immediateActionTaken}
                      onChange={(e) => setImmediateActionTaken(e.target.value)}
                      placeholder="Ej: Se aisló con cinta, se apagó equipo..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2 text-slate-100 text-xs focus:outline-none focus:border-teal-500 placeholder-slate-500"
                    />
                  </div>
                </div>
              </div>

              {/* Step 4: Photo / Evidence Upload */}
              <div className="space-y-2 pt-2 border-t border-slate-700/60">
                <label className="font-bold text-slate-200 block text-xs flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-teal-400" />
                    <span>4. Fotografía de Soporte (Cámara o Galería)</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">Opcional pero recomendado</span>
                </label>

                {photoDataUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-teal-500/50 bg-slate-950 p-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={photoDataUrl}
                        alt="Evidencia fotográfica"
                        className="w-14 h-14 object-cover rounded-lg border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-slate-200 text-xs truncate block">{photoFileName || 'Foto cargada'}</span>
                        <span className="text-[10px] text-teal-400 flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Imagen lista para adjuntar
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setPhotoDataUrl('');
                        setPhotoFileName('');
                      }}
                      className="p-1.5 rounded-lg bg-rose-950 text-rose-400 hover:bg-rose-900 border border-rose-800 transition-colors"
                      title="Eliminar foto"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="qr-photo-input"
                    className="border-2 border-dashed border-slate-700 hover:border-teal-500/60 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer bg-slate-900/50 hover:bg-slate-900 transition-all text-center"
                  >
                    <div className="w-9 h-9 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center">
                      <Camera className="w-5 h-5" />
                    </div>
                    <span className="font-bold text-slate-200 text-xs">
                      Tomar Foto con la Cámara o Seleccionar de Galería
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Formato JPG, PNG o WEBP (máx. 8MB)
                    </span>
                    <input
                      id="qr-photo-input"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                )}
              </div>

              {/* Step 5: Anonymous vs Identified */}
              <div className="space-y-2 pt-2 border-t border-slate-700/60">
                <div className="flex items-center justify-between bg-slate-900/80 p-3 rounded-xl border border-slate-700">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-200 text-xs block flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-teal-400" />
                      <span>Reporte 100% Anónimo y Confidencial</span>
                    </span>
                    <p className="text-[10px] text-slate-400">
                      Tus datos personales no serán revelados ni registrados si activas esta opción.
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    id="anonymous-toggle"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="w-5 h-5 accent-teal-500 rounded cursor-pointer"
                  />
                </div>

                {!isAnonymous && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-700 animate-in fade-in duration-150">
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-1">Nombre Completo *</label>
                      <input
                        type="text"
                        required={!isAnonymous}
                        value={reporterName}
                        onChange={(e) => setReporterName(e.target.value)}
                        placeholder="Tu nombre y apellido"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-100 text-xs focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-1">Teléfono / WhatsApp</label>
                      <input
                        type="tel"
                        value={reporterPhone}
                        onChange={(e) => setReporterPhone(e.target.value)}
                        placeholder="Para informarte de la solución"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-100 text-xs focus:outline-none focus:border-teal-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-semibold text-slate-400 block mb-1">Cargo o Empresa</label>
                      <input
                        type="text"
                        value={reporterRole}
                        onChange={(e) => setReporterRole(e.target.value)}
                        placeholder="Ej: Operario / Contratista"
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-100 text-xs focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                      <span>Transmitiendo Reporte...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-slate-950" />
                      <span>Radicar Reporte de Seguridad Ahora</span>
                    </>
                  )}
                </button>
              </div>

              <div className="text-[10px] text-slate-400 text-center flex items-center justify-center gap-1.5 pt-1">
                <ShieldAlert className="w-3 h-3 text-teal-400" />
                <span>Cumplimiento obligatorio del Decreto 1072 de 2015 Art. 2.2.4.6.14</span>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-xl mx-auto w-full px-4 text-center mt-6 text-[10px] text-slate-500 space-y-1">
        <div>Plataforma AGAE SOLUTIONS — Sistema Integrado HSEQ & Gestión de Riesgos</div>
        <div>Canal de comunicación seguro, anónimo y encriptado. Protegemos tu bienestar en el trabajo.</div>
      </footer>
    </div>
  );
}

export default function PublicQrReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex items-center justify-center text-teal-400 text-xs font-bold gap-2">
          <RefreshCw className="w-4 h-4 animate-spin" />
          <span>Cargando formulario de reporte seguro...</span>
        </div>
      }
    >
      <QrReportFormContent />
    </Suspense>
  );
}
