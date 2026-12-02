'use client';
import { authHeaders } from '@/lib/auth-token';
import { publicLinkTenantKey } from '@/lib/qr-reports-storage';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '@/lib/store';
import {
  MasterWorker,
  WorkerDocType,
  WorkerEducationLevel,
  WorkerSociodemographicData
} from '@/types/worker';
import {
  SociodemographicSurveyResponse,
  getStoredSociodemographicResponses,
  saveLocalSociodemographicResponses,
  pushSociodemographicResponseToServer,
  syncSociodemographicWithServer,
  calculateWorkerAge,
  getAgeRangeLabel,
  calculateSeniorityYears,
  getSeniorityRangeLabel,
  computeSociodemographicMetrics,
  printSociodemographicProfilePdf,
  normalizeDocId,
  normalizeTenantNit,
  DistributionBucket
} from '@/lib/sociodemographic-storage';
import {
  Users,
  Link2,
  Copy,
  ExternalLink,
  RefreshCw,
  Printer,
  PlusCircle,
  CheckCircle2,
  Clock,
  BarChart3,
  HeartPulse,
  Home,
  GraduationCap,
  Calendar,
  Share2,
  X,
  Eye,
  Edit3,
  RotateCcw
} from 'lucide-react';

interface WorkersSociodemographicViewProps {
  onOpenDossier?: (workerId: string) => void;
}

export const WorkersSociodemographicView: React.FC<WorkersSociodemographicViewProps> = ({
  onOpenDossier
}) => {
  const {
    organization,
    workers,
    updateWorker,
    addWorker,
    purgeWorkers,
    updateHealthDiagnostic,
    updateSociodemographicPdf,
    showNotification
  } = useApp();

  const tenantKey = useMemo(() => normalizeTenantNit(organization.nit), [organization.nit]);
  const [responses, setResponses] = useState<SociodemographicSurveyResponse[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const handleResetToZero = async () => {
    if (typeof window !== 'undefined' && !window.confirm(`¿Deseas reiniciar en ceros los perfiles sociodemográficos de "${organization.name}"? Los colaboradores y encuestas vinculadas a este entorno se dejarán completamente limpios.`)) {
      return;
    }
    purgeWorkers();
    const tKey = normalizeTenantNit(organization.nit);
    const allStored = getStoredSociodemographicResponses();
    const remaining = allStored.filter(r => normalizeTenantNit(r.tenantId) !== tKey);
    saveLocalSociodemographicResponses(remaining);
    setResponses([]);

    try {
      await fetch(`/api/sociodemografico.php?accion=limpiar&tenant=${encodeURIComponent(tKey)}`, {
        method: 'POST',
        headers: authHeaders()
      });
    } catch { }

    showNotification('Base de datos y perfil sociodemográfico restablecidos en ceros exitosamente', 'success');
  };

  // Modal para diligenciar o editar manualmente el perfil sociodemográfico de un trabajador
  const [isSurveyModalOpen, setIsSurveyModalOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [docType, setDocType] = useState<WorkerDocType>('CC');
  const [docNumber, setDocNumber] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('1990-06-15');
  const [position, setPosition] = useState('');
  const [area, setArea] = useState('Operaciones');
  const [hireDate, setHireDate] = useState('2024-01-15');
  const [educationLevel, setEducationLevel] = useState<WorkerEducationLevel>('TECNOLOGO');
  const [gender, setGender] = useState<NonNullable<WorkerSociodemographicData['gender']>>('MASCULINO');
  const [maritalStatus, setMaritalStatus] = useState<NonNullable<WorkerSociodemographicData['maritalStatus']>>('SOLTERO');
  const [stratum, setStratum] = useState<NonNullable<WorkerSociodemographicData['socioeconomicStratum']>>(3);
  const [housingType, setHousingType] = useState<NonNullable<WorkerSociodemographicData['housingType']>>('ARRENDADA');
  const [dependentsCount, setDependentsCount] = useState<number>(1);
  const [isHeadOfHousehold, setIsHeadOfHousehold] = useState<boolean>(false);
  const [incomeRange, setIncomeRange] = useState<NonNullable<WorkerSociodemographicData['incomeRange']>>('1_A_2_SMLMV');
  const [epsName, setEpsName] = useState('EPS Sanitas');
  const [arlName, setArlName] = useState('ARL Sura / Positiva');
  const [afpName, setAfpName] = useState('Porvenir');
  const [commuteTransport, setCommuteTransport] = useState<NonNullable<WorkerSociodemographicData['commuteTransport']>>('TRANSPORTE_PUBLICO');
  const [commuteTime, setCommuteTime] = useState<NonNullable<WorkerSociodemographicData['commuteTime']>>('30_A_60_MIN');
  const [physicalActivity, setPhysicalActivity] = useState<NonNullable<WorkerSociodemographicData['physicalActivity']>>('OCASIONAL_1_2_SEM');
  const [smokingHabit, setSmokingHabit] = useState<NonNullable<WorkerSociodemographicData['smokingHabit']>>('NO_FUMA');
  const [alcoholConsumption, setAlcoholConsumption] = useState<NonNullable<WorkerSociodemographicData['alcoholConsumption']>>('OCASIONAL_SOCIAL');
  const [perceivedPrimaryRisk, setPerceivedPrimaryRisk] = useState<NonNullable<WorkerSociodemographicData['perceivedPrimaryRisk']>>('BIOMECANICO');
  const [healthPerceptionNotes, setHealthPerceptionNotes] = useState('');

  // Alimenta automáticamente el perfil del trabajador en Base Maestra cuando llega una respuesta
  const applyResponsesToWorkers = useCallback(
    (incomingResponses: SociodemographicSurveyResponse[]) => {
      if (!incomingResponses || incomingResponses.length === 0) return;

      incomingResponses.forEach((resp) => {
        const docClean = normalizeDocId(resp.docNumber);
        if (!docClean) return;

        const existingWorker = workers.find((w) => normalizeDocId(w.docNumber) === docClean);
        if (existingWorker) {
          const alreadySame =
            existingWorker.sociodemographicProfile?.surveyCompletedAt === resp.profile.surveyCompletedAt &&
            existingWorker.birthDate === resp.birthDate &&
            existingWorker.sociodemographicProfile?.gender === resp.profile.gender &&
            existingWorker.sociodemographicProfile?.maritalStatus === resp.profile.maritalStatus;

          if (!alreadySame) {
            updateWorker(
              existingWorker.id,
              {
                birthDate: resp.birthDate || existingWorker.birthDate,
                hireDate: resp.hireDate || existingWorker.hireDate,
                educationLevel: resp.educationLevel || existingWorker.educationLevel,
                position: resp.position || existingWorker.position,
                area: resp.area || existingWorker.area,
                phone: resp.phone || existingWorker.phone,
                email: resp.email || existingWorker.email,
                sociodemographicProfile: {
                  ...(existingWorker.sociodemographicProfile || {}),
                  ...resp.profile
                }
              },
              'Actualización automática desde Encuesta de Perfil Sociodemográfico (3.1.1)'
            );
          }
        } else if (resp.firstName && resp.lastName) {
          // Si el trabajador respondió el enlace y aún no estaba en el directorio, se incorpora a la Base Maestra
          addWorker({
            firstName: resp.firstName,
            lastName: resp.lastName,
            docType: resp.docType || 'CC',
            docNumber: resp.docNumber,
            birthDate: resp.birthDate,
            city: 'Colombia',
            email: resp.email || '',
            phone: resp.phone || '',
            status: 'ACTIVO',
            hireDate: resp.hireDate || new Date().toISOString().slice(0, 10),
            position: resp.position || 'Colaborador',
            area: resp.area || 'Operaciones',
            processName: resp.area || 'Proceso Operativo',
            siteName: resp.siteName || organization.sites?.[0]?.name || 'Sede Principal',
            contractType: resp.contractType || 'TERMINO_INDEFINIDO',
            workModality: 'PRESENCIAL',
            workShift: resp.workShift || 'COMPLETA',
            educationLevel: resp.educationLevel || 'BACHILLERATO',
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
            sociodemographicProfile: resp.profile
          });
        }
      });
    },
    [workers, updateWorker, addWorker, organization.sites]
  );

  // Cargar respuestas locales y sincronizar con el servidor
  const handleSync = useCallback(
    async (silent = false) => {
      if (!silent) setIsSyncing(true);
      const localList = getStoredSociodemographicResponses(organization.nit);
      setResponses(localList);
      applyResponsesToWorkers(localList);

      const res = await syncSociodemographicWithServer(organization.nit);
      setResponses(res.responses);
      if (res.responses.length > 0) {
        applyResponsesToWorkers(res.responses);
      }
      if (!silent) {
        setIsSyncing(false);
        showNotification(
          res.updated
            ? `✓ Se sincronizaron nuevas respuestas del Perfil Sociodemográfico (${res.responses.length} en total)`
            : `Perfil Sociodemográfico sincronizado (${res.responses.length} respuestas registradas)`
        );
      }
    },
    [organization.nit, applyResponsesToWorkers, showNotification]
  );

  useEffect(() => {
    handleSync(true);
    const onUpdated = () => {
      const latest = getStoredSociodemographicResponses(organization.nit);
      setResponses(latest);
      applyResponsesToWorkers(latest);
    };
    window.addEventListener('agae-sociodemo-updated', onUpdated);
    window.addEventListener('agae-sociodemo-submitted', onUpdated);
    return () => {
      window.removeEventListener('agae-sociodemo-updated', onUpdated);
      window.removeEventListener('agae-sociodemo-submitted', onUpdated);
    };
  }, [organization.nit, handleSync, applyResponsesToWorkers]);

  // Calcular métricas consolidadas en tiempo real
  const metrics = useMemo(
    () => computeSociodemographicMetrics(workers, responses),
    [workers, responses]
  );

  // Enlace público estilo Google Forms
  const publicSurveyUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agaesolutions.com';
    return `${origin}/encuesta-sociodemografica?nit=${encodeURIComponent(publicLinkTenantKey(organization.nit))}&empresa=${encodeURIComponent(organization.name || '')}`;
  }, [organization.nit, organization.name]);

  const handleCopyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(publicSurveyUrl);
      showNotification('Enlace de la encuesta sociodemográfica copiado al portapapeles');
    }
  };

  const handleShareWhatsApp = () => {
    const text = `Hola equipo de ${organization.name}: Por favor diligencien la Encuesta de Perfil Sociodemográfico del SG-SST en el siguiente enlace: ${publicSurveyUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Pre-cargar datos cuando se selecciona un trabajador para diligenciar/editar su perfil sociodemográfico
  const openModalForWorker = (w?: MasterWorker) => {
    const respMap = new Map<string, SociodemographicSurveyResponse>();
    responses.forEach((r) => respMap.set(normalizeDocId(r.docNumber), r));

    if (w) {
      const existingResp = respMap.get(normalizeDocId(w.docNumber));
      const p = existingResp?.profile || w.sociodemographicProfile;
      setSelectedWorkerId(w.id);
      setDocType(w.docType);
      setDocNumber(w.docNumber);
      setFirstName(w.firstName);
      setLastName(w.lastName);
      setBirthDate(existingResp?.birthDate || w.birthDate || '1990-06-15');
      setPosition(w.position);
      setArea(w.area);
      setHireDate(existingResp?.hireDate || w.hireDate || '2024-01-15');
      setEducationLevel(existingResp?.educationLevel || w.educationLevel || 'TECNOLOGO');
      setGender(p?.gender || 'MASCULINO');
      setMaritalStatus(p?.maritalStatus || 'SOLTERO');
      setStratum(p?.socioeconomicStratum || 3);
      setHousingType(p?.housingType || 'ARRENDADA');
      setDependentsCount(p?.dependentsCount ?? 1);
      setIsHeadOfHousehold(Boolean(p?.isHeadOfHousehold));
      setIncomeRange(p?.incomeRange || '1_A_2_SMLMV');
      setEpsName(p?.epsName || 'EPS Sanitas');
      setArlName(p?.arlName || 'ARL Sura / Positiva');
      setAfpName(p?.afpName || 'Porvenir');
      setCommuteTransport(p?.commuteTransport || 'TRANSPORTE_PUBLICO');
      setCommuteTime(p?.commuteTime || '30_A_60_MIN');
      setPhysicalActivity(p?.physicalActivity || 'OCASIONAL_1_2_SEM');
      setSmokingHabit(p?.smokingHabit || 'NO_FUMA');
      setAlcoholConsumption(p?.alcoholConsumption || 'OCASIONAL_SOCIAL');
      setPerceivedPrimaryRisk(p?.perceivedPrimaryRisk || 'BIOMECANICO');
      setHealthPerceptionNotes(p?.healthPerceptionNotes || '');
    } else {
      setSelectedWorkerId('');
      setDocNumber('');
      setFirstName('');
      setLastName('');
      setBirthDate('1992-05-15');
      setPosition('');
      setArea(organization.areas?.[0] || 'Operaciones');
      setHireDate(new Date().toISOString().slice(0, 10));
      setHealthPerceptionNotes('');
    }
    setIsSurveyModalOpen(true);
  };

  const handleSaveManualResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNumber.trim() || !firstName.trim() || !lastName.trim()) {
      showNotification('Complete el documento, nombres y apellidos del trabajador.', 'warning');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const newResp: SociodemographicSurveyResponse = {
      id: `SOC-${Date.now()}`,
      tenantId: tenantKey,
      submittedAt: today,
      docType,
      docNumber: docNumber.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      position: position.trim() || 'Colaborador',
      area: area.trim() || 'General',
      siteName: organization.sites?.[0]?.name || 'Sede Principal',
      hireDate,
      contractType: 'TERMINO_INDEFINIDO',
      workShift: 'COMPLETA',
      educationLevel,
      profile: {
        gender,
        maritalStatus,
        socioeconomicStratum: stratum,
        housingType,
        dependentsCount: Number(dependentsCount) || 0,
        isHeadOfHousehold,
        incomeRange,
        epsName,
        arlName,
        afpName,
        commuteTransport,
        commuteTime,
        physicalActivity,
        smokingHabit,
        alcoholConsumption,
        perceivedPrimaryRisk,
        healthPerceptionNotes: healthPerceptionNotes.trim() || undefined,
        surveyCompletedAt: today
      }
    };

    await pushSociodemographicResponseToServer(newResp);
    const updatedList = getStoredSociodemographicResponses(organization.nit);
    setResponses(updatedList);
    applyResponsesToWorkers([newResp]);

    // Sincronizar con el Diagnóstico de Salud (Estándar 3.1.1)
    updateSociodemographicPdf(`Perfil_Sociodemografico_${organization.name.replace(/\s+/g, '_')}_${today}.pdf`);
    setIsSurveyModalOpen(false);
    showNotification(`Perfil sociodemográfico de ${firstName} ${lastName} guardado y sincronizado con su expediente`);
  };

  const renderDistributionCard = (
    title: string,
    subtitle: string,
    buckets: DistributionBucket[],
    barColor = 'bg-emerald-600'
  ) => (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
      <div>
        <h4 className="text-xs font-black text-slate-900 uppercase">{title}</h4>
        <p className="text-[11px] text-slate-500">{subtitle}</p>
      </div>
      <div className="space-y-2">
        {buckets.map((b) => (
          <div key={b.label} className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-700 font-medium">{b.label}</span>
              <span className="font-bold text-slate-900 font-mono">
                {b.count} ({b.percentage}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                style={{ width: `${Math.max(b.count > 0 ? 6 : 0, b.percentage)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const responseByDoc = useMemo(() => {
    const map = new Map<string, SociodemographicSurveyResponse>();
    responses.forEach((r) => {
      const k = normalizeDocId(r.docNumber);
      if (k) map.set(k, r);
    });
    return map;
  }, [responses]);

  const activeWorkers = useMemo(
    () => workers.filter((w) => w.status !== 'INACTIVO'),
    [workers]
  );

  return (
    <div className="space-y-5">
      {/* BANNER DEL ENLACE TIPO GOOGLE FORMS PARA COMPARTIR CON LOS TRABAJADORES */}
      <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                Formulario Interactivo • Estándar 3.1.1 (Dec. 1072 Art. 2.2.4.6.12)
              </span>
              <span className="text-xs font-semibold text-teal-700">
                Conectado con Base Maestra de Trabajadores, Gestión de la Salud y PVE
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-emerald-700" />
              <span>Enlace de Encuesta de Perfil Sociodemográfico para Trabajadores</span>
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Comparte este enlace con los trabajadores (por WhatsApp, correo o cartelera). Al responder, el sistema actualiza automáticamente el perfil de cada trabajador, guarda sus respuestas y calcula los rangos de edad, antigüedad, escolaridad, estado civil, estrato y hábitos de vida saludable.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openModalForWorker()}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Diligenciar Encuesta Aquí</span>
            </button>

            <button
              type="button"
              onClick={() =>
                printSociodemographicProfilePdf({
                  org: { name: organization.name, nit: organization.nit, logoUrl: organization.logoUrl },
                  metrics,
                  workers,
                  responses
                })
              }
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Descargar Perfil Sociodemográfico (PDF)</span>
            </button>
          </div>
        </div>

        {/* Barra con la URL del enlace tipo Google Forms y botones de acción */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0 flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2">
            <Link2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <input
              type="text"
              readOnly
              value={publicSurveyUrl}
              className="w-full text-xs font-mono text-slate-700 bg-transparent outline-hidden truncate"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyLink}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar Enlace</span>
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Enviar por WhatsApp</span>
            </button>

            <a
              href={publicSurveyUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
              <span>Abrir Formulario</span>
            </a>

            <button
              type="button"
              onClick={() => handleSync(false)}
              disabled={isSyncing}
              className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-teal-700 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar Respuestas'}</span>
            </button>

            {activeWorkers.length > 0 && (
              <button
                type="button"
                onClick={handleResetToZero}
                title="Limpiar base de datos y reiniciar en ceros para este entorno"
                className="px-3 py-2 rounded-lg bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-300 font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
                <span>Reiniciar en Ceros</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPIs DEL PERFIL SOCIODEMOGRÁFICO */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">
            Trabajadores Activos
          </span>
          <div className="text-2xl font-black text-slate-900 mt-0.5">{metrics.totalWorkers}</div>
          <span className="text-[11px] text-emerald-700 font-semibold">Base Maestra conectada</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">
            Encuestas Diligenciadas
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-0.5">
            {metrics.surveyedWorkers}{' '}
            <span className="text-sm font-bold text-slate-500">({metrics.responseCoveragePct}%)</span>
          </div>
          <span className="text-[11px] text-slate-500">Cobertura sociodemográfica</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">
            Edad Promedio
          </span>
          <div className="text-2xl font-black text-teal-700 mt-0.5">
            {metrics.averageAge > 0 ? `${metrics.averageAge} años` : 'Por calcular'}
          </div>
          <span className="text-[11px] text-slate-500">Calculada por fecha de nacimiento</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase block">
            Cabeza de Familia
          </span>
          <div className="text-2xl font-black text-cyan-700 mt-0.5">
            {metrics.headOfHouseholdCount}{' '}
            <span className="text-sm font-bold text-slate-500">({metrics.headOfHouseholdPct}%)</span>
          </div>
          <span className="text-[11px] text-slate-500">Responsabilidad familiar directa</span>
        </div>
      </div>

      {/* TABLERO AUTOMÁTICO DE DISTRIBUCIONES DEL PERFIL SOCIODEMOGRÁFICO */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {renderDistributionCard(
          '1. Rango de Edades',
          'Cálculo automático desde fecha de nacimiento',
          metrics.ageDistribution,
          'bg-emerald-600'
        )}
        {renderDistributionCard(
          '2. Sexo / Género',
          'Distribución por género de la población',
          metrics.genderDistribution,
          'bg-teal-600'
        )}
        {renderDistributionCard(
          '3. Nivel de Escolaridad',
          'Grado educativo registrado en el perfil',
          metrics.educationDistribution,
          'bg-cyan-600'
        )}
        {renderDistributionCard(
          '4. Antigüedad en la Empresa',
          'Cálculo automático desde fecha de ingreso',
          metrics.seniorityDistribution,
          'bg-blue-600'
        )}
        {renderDistributionCard(
          '5. Estado Civil',
          'Composición civil reportada en encuesta',
          metrics.maritalStatusDistribution,
          'bg-indigo-600'
        )}
        {renderDistributionCard(
          '6. Estrato Socioeconómico',
          'Estratificación de vivienda del trabajador',
          metrics.stratumDistribution,
          'bg-violet-600'
        )}
        {renderDistributionCard(
          '7. Actividad Física y Hábitos',
          'Estilos de vida para programas PyP',
          metrics.physicalActivityDistribution,
          'bg-amber-600'
        )}
        {renderDistributionCard(
          '8. Riesgo Prioritario Percibido',
          'Autorreporte de exposición en el puesto',
          metrics.perceivedRiskDistribution,
          'bg-rose-600'
        )}
      </div>

      {/* TABLA DE RESPUESTAS Y CONEXIÓN DIRECTA CON EL PERFIL DE CADA TRABAJADOR */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-black text-slate-900 uppercase">
              Registro Individual del Perfil Sociodemográfico por Trabajador
            </h3>
            <p className="text-[11px] text-slate-500">
              Cada respuesta recibida desde el enlace alimenta automáticamente el perfil del trabajador en la Base Maestra.
            </p>
          </div>
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
            {metrics.surveyedWorkers} de {metrics.totalWorkers} perfiles completados
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-4">Trabajador</th>
                <th className="py-3 px-4">Cargo / Área</th>
                <th className="py-3 px-4">Edad y Rango</th>
                <th className="py-3 px-4">Antigüedad</th>
                <th className="py-3 px-4">Género / Estado Civil</th>
                <th className="py-3 px-4">Escolaridad / Estrato</th>
                <th className="py-3 px-4">Hábitos y Riesgo Percibido</th>
                <th className="py-3 px-4">Estado Encuesta</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {activeWorkers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-2.5 text-slate-300 stroke-[1.5]" />
                    <div className="font-bold text-slate-700 text-sm">Base de datos de trabajadores en ceros (0 registros)</div>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                      Aún no hay colaboradores registrados en este entorno. Puedes importar tu nómina de trabajadores o compartir el enlace público de la encuesta para incorporar perfiles automáticamente.
                    </p>
                  </td>
                </tr>
              ) : (
                activeWorkers.map((w) => {
                const resp = responseByDoc.get(normalizeDocId(w.docNumber));
                const bDate = resp?.birthDate || w.birthDate;
                const hDate = resp?.hireDate || w.hireDate;
                const age = calculateWorkerAge(bDate);
                const ageRange = getAgeRangeLabel(age);
                const senYears = calculateSeniorityYears(hDate);
                const senRange = getSeniorityRangeLabel(senYears);
                const p = resp?.profile || w.sociodemographicProfile;
                const isCompleted = Boolean(resp || p?.surveyCompletedAt);

                return (
                  <tr key={w.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {w.firstName} {w.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {w.docType} {w.docNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{w.position}</div>
                      <div className="text-[11px] text-slate-500">{w.area}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">
                        {age !== null ? `${age} años` : 'Sin fecha nac.'}
                      </div>
                      <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                        {ageRange}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800">
                        {senYears !== null ? `${senYears} años` : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500">{senRange}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{p?.gender || '—'}</div>
                      <div className="text-[11px] text-slate-500">
                        {p?.maritalStatus ? p.maritalStatus.replace(/_/g, ' ') : '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">
                        {resp?.educationLevel || w.educationLevel}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {p?.socioeconomicStratum
                          ? `Estrato ${p.socioeconomicStratum} • ${p.housingType || ''}`
                          : 'Estrato sin registrar'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {p ? (
                        <div className="space-y-0.5 text-[11px]">
                          <div>
                            <span className="font-semibold text-slate-700">Act. Física:</span>{' '}
                            {p.physicalActivity?.replace(/_/g, ' ') || '—'}
                          </div>
                          <div>
                            <span className="font-semibold text-teal-800">Riesgo:</span>{' '}
                            {p.perceivedPrimaryRisk || '—'}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Pendiente respuesta</span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          Completado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" />
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openModalForWorker(w)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{isCompleted ? 'Editar' : 'Diligenciar'}</span>
                        </button>
                        {onOpenDossier && (
                          <button
                            type="button"
                            onClick={() => onOpenDossier(w.id)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                          >
                            Expediente 360°
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PARA DILIGENCIAR O EDITAR EL PERFIL SOCIODEMOGRÁFICO DE UN TRABAJADOR */}
      {isSurveyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-emerald-800 text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-black uppercase">
                  Diligenciar / Actualizar Perfil Sociodemográfico del Trabajador
                </h2>
                <p className="text-[11px] text-emerald-100">
                  Actualiza automáticamente la ficha del trabajador y las estadísticas del Diagnóstico de Salud (Estándar 3.1.1).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSurveyModalOpen(false)}
                className="p-1 rounded-lg text-emerald-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveManualResponse} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block font-bold text-slate-700 mb-1">
                  Seleccionar Trabajador del Directorio (Autocompletar)
                </label>
                <select
                  value={selectedWorkerId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedWorkerId(id);
                    const found = activeWorkers.find((w) => w.id === id);
                    if (found) openModalForWorker(found);
                  }}
                  className="w-full rounded-xl border border-slate-300 p-2 bg-white font-semibold"
                >
                  <option value="">-- Seleccionar trabajador existente o registrar datos abajo --</option>
                  {activeWorkers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.firstName} {w.lastName} — {w.docType} {w.docNumber} ({w.position})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Documento *</label>
                  <input
                    type="text"
                    required
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nombres *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apellidos *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de Nacimiento *</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                  <span className="text-[10px] font-bold text-emerald-700">
                    Edad: {calculateWorkerAge(birthDate) ?? '—'} años ({getAgeRangeLabel(calculateWorkerAge(birthDate))})
                  </span>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de Ingreso *</label>
                  <input
                    type="date"
                    required
                    value={hireDate}
                    onChange={(e) => setHireDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sexo / Género *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="MASCULINO">Masculino</option>
                    <option value="FEMENINO">Femenino</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado Civil *</label>
                  <select
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="SOLTERO">Soltero(a)</option>
                    <option value="CASADO">Casado(a)</option>
                    <option value="UNION_LIBRE">Unión Libre</option>
                    <option value="SEPARADO_DIVORCIADO">Separado(a) / Divorciado(a)</option>
                    <option value="VIUDO">Viudo(a)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Escolaridad *</label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value as WorkerEducationLevel)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="PRIMARIA">Primaria</option>
                    <option value="BACHILLERATO">Bachillerato</option>
                    <option value="TECNICO">Técnico</option>
                    <option value="TECNOLOGO">Tecnólogo</option>
                    <option value="PROFESIONAL">Profesional</option>
                    <option value="ESPECIALIZACION">Especialización</option>
                    <option value="MAESTRIA">Maestría</option>
                    <option value="DOCTORADO">Doctorado</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estrato Socioeconómico *</label>
                  <select
                    value={stratum}
                    onChange={(e) => setStratum(Number(e.target.value) as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value={1}>Estrato 1</option>
                    <option value={2}>Estrato 2</option>
                    <option value={3}>Estrato 3</option>
                    <option value={4}>Estrato 4</option>
                    <option value={5}>Estrato 5</option>
                    <option value={6}>Estrato 6</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Vivienda</label>
                  <select
                    value={housingType}
                    onChange={(e) => setHousingType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="PROPIA">Propia</option>
                    <option value="ARRENDADA">Arrendada</option>
                    <option value="FAMILIAR">Familiar</option>
                    <option value="OTRA">Otra</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Personas a Cargo</label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={dependentsCount}
                    onChange={(e) => setDependentsCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div className="pt-4">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHeadOfHousehold}
                      onChange={(e) => setIsHeadOfHousehold(e.target.checked)}
                      className="rounded text-emerald-600"
                    />
                    <span>Cabeza de familia</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Actividad Física</label>
                  <select
                    value={physicalActivity}
                    onChange={(e) => setPhysicalActivity(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="SEDENTARIO">Sedentario</option>
                    <option value="OCASIONAL_1_2_SEM">Ocasional (1-2/sem)</option>
                    <option value="REGULAR_3_MAS_SEM">Regular (3+/sem)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tabaquismo</label>
                  <select
                    value={smokingHabit}
                    onChange={(e) => setSmokingHabit(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="NO_FUMA">No fuma</option>
                    <option value="EXFUMADOR">Exfumador</option>
                    <option value="FUMADOR_ACTIVO">Fumador activo</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Alcohol</label>
                  <select
                    value={alcoholConsumption}
                    onChange={(e) => setAlcoholConsumption(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="NO_CONSUME">No consume</option>
                    <option value="OCASIONAL_SOCIAL">Ocasional / Social</option>
                    <option value="FRECUENTE">Frecuente</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Riesgo Percibido</label>
                  <select
                    value={perceivedPrimaryRisk}
                    onChange={(e) => setPerceivedPrimaryRisk(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2 bg-white"
                  >
                    <option value="BIOMECANICO">Biomecánico</option>
                    <option value="PSICOSOCIAL">Psicosocial</option>
                    <option value="FISICO">Físico</option>
                    <option value="CONDICIONES_SEGURIDAD">Seguridad</option>
                    <option value="QUIMICO_BIOLOGICO">Químico / Biológico</option>
                    <option value="VIAL">Vial</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsSurveyModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Guardar Perfil Sociodemográfico
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

