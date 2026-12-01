'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  Send,
  Calendar,
  Briefcase,
  Home,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  UserCheck
} from 'lucide-react';
import {
  SociodemographicSurveyResponse,
  pushSociodemographicResponseToServer,
  calculateWorkerAge,
  getAgeRangeLabel,
  calculateSeniorityYears,
  getSeniorityRangeLabel,
  normalizeTenantNit
} from '@/lib/sociodemographic-storage';
import {
  WorkerDocType,
  WorkerContractType,
  WorkerWorkShift,
  WorkerEducationLevel,
  WorkerSociodemographicData
} from '@/types/worker';

export default function EncuestaSociodemograficaPage() {
  const [companyName, setCompanyName] = useState('SISTEMA DE GESTIÓN SG-SST');
  const [companyNit, setCompanyNit] = useState('');
  const [tenantId, setTenantId] = useState('default');

  // 1. Identificación y Cargo
  const [docType, setDocType] = useState<WorkerDocType>('CC');
  const [docNumber, setDocNumber] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('1992-05-15');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [position, setPosition] = useState('');
  const [area, setArea] = useState('Operaciones');
  const [siteName, setSiteName] = useState('Sede Principal');
  const [hireDate, setHireDate] = useState('2024-01-15');
  const [contractType, setContractType] = useState<WorkerContractType>('TERMINO_INDEFINIDO');
  const [workShift, setWorkShift] = useState<WorkerWorkShift>('COMPLETA');
  const [educationLevel, setEducationLevel] = useState<WorkerEducationLevel>('TECNOLOGO');

  // 2. Variables Sociodemográficas y Familiares
  const [gender, setGender] = useState<NonNullable<WorkerSociodemographicData['gender']>>('MASCULINO');
  const [maritalStatus, setMaritalStatus] = useState<NonNullable<WorkerSociodemographicData['maritalStatus']>>('SOLTERO');
  const [stratum, setStratum] = useState<NonNullable<WorkerSociodemographicData['socioeconomicStratum']>>(3);
  const [housingType, setHousingType] = useState<NonNullable<WorkerSociodemographicData['housingType']>>('ARRENDADA');
  const [dependentsCount, setDependentsCount] = useState<number>(1);
  const [isHeadOfHousehold, setIsHeadOfHousehold] = useState<boolean>(false);
  const [incomeRange, setIncomeRange] = useState<NonNullable<WorkerSociodemographicData['incomeRange']>>('1_A_2_SMLMV');

  // 3. Seguridad Social y Transporte
  const [epsName, setEpsName] = useState('EPS Sanitas');
  const [arlName, setArlName] = useState('ARL Sura / Positiva');
  const [afpName, setAfpName] = useState('Porvenir');
  const [commuteTransport, setCommuteTransport] = useState<NonNullable<WorkerSociodemographicData['commuteTransport']>>('TRANSPORTE_PUBLICO');
  const [commuteTime, setCommuteTime] = useState<NonNullable<WorkerSociodemographicData['commuteTime']>>('30_A_60_MIN');

  // 4. Hábitos y Condiciones de Salud Percibidas
  const [physicalActivity, setPhysicalActivity] = useState<NonNullable<WorkerSociodemographicData['physicalActivity']>>('OCASIONAL_1_2_SEM');
  const [smokingHabit, setSmokingHabit] = useState<NonNullable<WorkerSociodemographicData['smokingHabit']>>('NO_FUMA');
  const [alcoholConsumption, setAlcoholConsumption] = useState<NonNullable<WorkerSociodemographicData['alcoholConsumption']>>('OCASIONAL_SOCIAL');
  const [freeTimeUse, setFreeTimeUse] = useState<NonNullable<WorkerSociodemographicData['freeTimeUse']>>('DESCANSO_FAMILIA');
  const [perceivedPrimaryRisk, setPerceivedPrimaryRisk] = useState<NonNullable<WorkerSociodemographicData['perceivedPrimaryRisk']>>('BIOMECANICO');
  const [healthPerceptionNotes, setHealthPerceptionNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const emp = params.get('empresa');
    const nit = params.get('nit');
    if (emp) setCompanyName(emp);
    if (nit) {
      setCompanyNit(nit);
      setTenantId(normalizeTenantNit(nit));
    }
  }, []);

  const calculatedAge = calculateWorkerAge(birthDate);
  const calculatedAgeRange = getAgeRangeLabel(calculatedAge);
  const calculatedSeniority = calculateSeniorityYears(hireDate);
  const calculatedSeniorityRange = getSeniorityRangeLabel(calculatedSeniority);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docNumber.trim() || !firstName.trim() || !lastName.trim() || !position.trim()) {
      alert('Por favor complete su número de documento, nombres, apellidos y cargo actual.');
      return;
    }

    setIsSubmitting(true);
    const today = new Date().toISOString().slice(0, 10);

    const response: SociodemographicSurveyResponse = {
      id: `SOC-${Date.now()}`,
      tenantId,
      submittedAt: today,
      docType,
      docNumber: docNumber.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      position: position.trim(),
      area: area.trim() || 'General',
      siteName: siteName.trim() || 'Sede Principal',
      hireDate,
      contractType,
      workShift,
      educationLevel,
      profile: {
        gender,
        maritalStatus,
        socioeconomicStratum: stratum,
        housingType,
        dependentsCount: Number(dependentsCount) || 0,
        isHeadOfHousehold,
        incomeRange,
        epsName: epsName.trim(),
        arlName: arlName.trim(),
        afpName: afpName.trim(),
        commuteTransport,
        commuteTime,
        physicalActivity,
        smokingHabit,
        alcoholConsumption,
        freeTimeUse,
        perceivedPrimaryRisk,
        healthPerceptionNotes: healthPerceptionNotes.trim() || undefined,
        surveyCompletedAt: today
      }
    };

    try {
      await pushSociodemographicResponseToServer(response);
    } catch (err) {
      console.warn('Error al sincronizar encuesta sociodemográfica:', err);
    }

    setIsSubmitting(false);
    setIsSuccess(true);
  };

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 sm:px-6 font-sans text-slate-800">
      <div className="max-w-3xl mx-auto space-y-4">
        {/* Encabezado estilo Google Forms con franja superior */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="h-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600" />
          <div className="p-6 sm:p-8 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase">
                Decreto 1072 de 2015 Art. 2.2.4.6.12 • Res. 0312 Estándar 3.1.1
              </span>
              {companyNit && (
                <span className="text-xs font-mono font-bold text-slate-500">NIT: {companyNit}</span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Encuesta de Perfil Sociodemográfico y Condiciones de Salud
            </h1>
            <p className="text-xs sm:text-sm font-bold text-teal-800 uppercase">{companyName}</p>
            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              Estimado(a) colaborador(a): La información suministrada en este formulario actualiza automáticamente su perfil sociodemográfico en el Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST) para el diseño de programas de promoción, prevención y vigilancia epidemiológica. Sus datos están protegidos bajo reserva legal (Ley 1581 de 2012).
            </p>
          </div>
        </div>

        {isSuccess ? (
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-200 p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-black text-slate-900">
              ¡Tu Perfil Sociodemográfico ha sido registrado!
            </h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Gracias, <strong>{firstName} {lastName}</strong> ({docType} {docNumber}). Tus respuestas ya alimentaron tu expediente laboral y las estadísticas consolidadas del Diagnóstico de Salud de la empresa.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 font-semibold text-slate-700">
              <span>Edad calculada: <strong>{calculatedAge ?? '—'} años ({calculatedAgeRange})</strong></span>
              <span>•</span>
              <span>Antigüedad: <strong>{calculatedSeniorityRange}</strong></span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setDocNumber('');
                  setFirstName('');
                  setLastName('');
                  setHealthPerceptionNotes('');
                  setIsSuccess(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs cursor-pointer"
              >
                Registrar otro colaborador
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* SECCIÓN 1: IDENTIFICACIÓN Y EDAD */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <UserCheck className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm font-black text-slate-900">
                  1. Identificación Personal y Rango de Edad
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Documento *</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as WorkerDocType)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="CC">Cédula de Ciudadanía (CC)</option>
                    <option value="CE">Cédula de Extranjería (CE)</option>
                    <option value="PPT">Permiso Protección Temporal (PPT)</option>
                    <option value="PEP">PEP</option>
                    <option value="PASAPORTE">Pasaporte</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Número de Documento (Sin puntos ni espacios) *
                  </label>
                  <input
                    type="text"
                    required
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    placeholder="Ej. 1020784952"
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nombres *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Tus nombres"
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apellidos *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Tus apellidos"
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de Nacimiento *</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase block">
                    Edad y Rango Calculado
                  </span>
                  <span className="font-black text-slate-900 text-xs">
                    {calculatedAge !== null ? `${calculatedAge} años • ${calculatedAgeRange}` : 'Seleccione fecha'}
                  </span>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sexo / Género *</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="MASCULINO">Masculino</option>
                    <option value="FEMENINO">Femenino</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Teléfono / Celular</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ej. 300 123 4567"
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>
            </div>

            {/* SECCIÓN 2: INFORMACIÓN LABORAL Y ANTIGÜEDAD */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Briefcase className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm font-black text-slate-900">
                  2. Información del Cargo, Antigüedad y Escolaridad
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cargo Actual *</label>
                  <input
                    type="text"
                    required
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="Ej. Auxiliar Operativo, Analista..."
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área o Proceso *</label>
                  <input
                    type="text"
                    required
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Ej. Operaciones, Administración..."
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sede o Centro de Trabajo</label>
                  <input
                    type="text"
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Fecha de Ingreso a la Empresa *
                  </label>
                  <input
                    type="date"
                    required
                    value={hireDate}
                    onChange={(e) => setHireDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
                  <span className="text-[10px] font-bold text-teal-700 uppercase block">
                    Antigüedad Calculada
                  </span>
                  <span className="font-black text-slate-900 text-xs">
                    {calculatedSeniority !== null
                      ? `${calculatedSeniority} años (${calculatedSeniorityRange})`
                      : 'Seleccione fecha'}
                  </span>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nivel de Escolaridad *</label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value as WorkerEducationLevel)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="PRIMARIA">Primaria</option>
                    <option value="BACHILLERATO">Bachillerato</option>
                    <option value="TECNICO">Técnico</option>
                    <option value="TECNOLOGO">Tecnólogo</option>
                    <option value="PROFESIONAL">Profesional Universitario</option>
                    <option value="ESPECIALIZACION">Especialización</option>
                    <option value="MAESTRIA">Maestría</option>
                    <option value="DOCTORADO">Doctorado</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Contrato</label>
                  <select
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value as WorkerContractType)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="TERMINO_INDEFINIDO">Término Indefinido</option>
                    <option value="TERMINO_FIJO">Término Fijo</option>
                    <option value="OBRA_LABOR">Obra o Labor</option>
                    <option value="PRESTACION_SERVICIOS">Prestación de Servicios</option>
                    <option value="APRENDIZAJE">Contrato de Aprendizaje</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jornada / Turno de Trabajo</label>
                  <select
                    value={workShift}
                    onChange={(e) => setWorkShift(e.target.value as WorkerWorkShift)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="COMPLETA">Diurna / Tiempo Completo</option>
                    <option value="TURNOS_ROTATIVOS">Turnos Rotativos</option>
                    <option value="NOCTURNO">Turno Nocturno</option>
                    <option value="MEDIO_TIEMPO">Medio Tiempo</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECCIÓN 3: ENTORNO SOCIOECONÓMICO Y FAMILIAR */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Home className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm font-black text-slate-900">
                  3. Composición Familiar, Vivienda y Seguridad Social
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado Civil *</label>
                  <select
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="SOLTERO">Soltero(a)</option>
                    <option value="CASADO">Casado(a)</option>
                    <option value="UNION_LIBRE">Unión Libre</option>
                    <option value="SEPARADO_DIVORCIADO">Separado(a) / Divorciado(a)</option>
                    <option value="VIUDO">Viudo(a)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estrato Socioeconómico *</label>
                  <select
                    value={stratum}
                    onChange={(e) => setStratum(Number(e.target.value) as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value={1}>Estrato 1</option>
                    <option value={2}>Estrato 2</option>
                    <option value={3}>Estrato 3</option>
                    <option value={4}>Estrato 4</option>
                    <option value={5}>Estrato 5</option>
                    <option value={6}>Estrato 6</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Vivienda *</label>
                  <select
                    value={housingType}
                    onChange={(e) => setHousingType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="PROPIA">Propia</option>
                    <option value="ARRENDADA">En arriendo</option>
                    <option value="FAMILIAR">Familiar</option>
                    <option value="OTRA">Otra</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-center">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Número de Personas a Cargo *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    value={dependentsCount}
                    onChange={(e) => setDependentsCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Rango de Ingresos</label>
                  <select
                    value={incomeRange}
                    onChange={(e) => setIncomeRange(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="1_A_2_SMLMV">Entre 1 y 2 SMLMV</option>
                    <option value="2_A_4_SMLMV">Entre 2 y 4 SMLMV</option>
                    <option value="MAS_DE_4_SMLMV">Más de 4 SMLMV</option>
                  </select>
                </div>
                <div className="pt-4">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isHeadOfHousehold}
                      onChange={(e) => setIsHeadOfHousehold(e.target.checked)}
                      className="rounded text-emerald-600 w-4 h-4"
                    />
                    <span>¿Es usted cabeza de hogar / familia?</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">EPS Actual</label>
                  <input
                    type="text"
                    value={epsName}
                    onChange={(e) => setEpsName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ARL Actual</label>
                  <input
                    type="text"
                    value={arlName}
                    onChange={(e) => setArlName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fondo de Pensión (AFP)</label>
                  <input
                    type="text"
                    value={afpName}
                    onChange={(e) => setAfpName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Medio de Transporte Habitual al Trabajo
                  </label>
                  <select
                    value={commuteTransport}
                    onChange={(e) => setCommuteTransport(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="TRANSPORTE_PUBLICO">Transporte público</option>
                    <option value="MOTOCICLETA">Motocicleta</option>
                    <option value="VEHICULO_PARTICULAR">Vehículo particular</option>
                    <option value="BICICLETA_PATINETA">Bicicleta / Patineta eléctrica</option>
                    <option value="CAMINANDO">Caminando</option>
                    <option value="RUTA_EMPRESARIAL">Ruta empresarial</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tiempo Promedio de Desplazamiento (Un trayecto)
                  </label>
                  <select
                    value={commuteTime}
                    onChange={(e) => setCommuteTime(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="MENOS_30_MIN">Menos de 30 minutos</option>
                    <option value="30_A_60_MIN">De 30 a 60 minutos</option>
                    <option value="1_A_2_HORAS">De 1 a 2 horas</option>
                    <option value="MAS_2_HORAS">Más de 2 horas</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECCIÓN 4: HÁBITOS, ESTILOS DE VIDA Y RIESGOS PERCIBIDOS */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <HeartPulse className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm font-black text-slate-900">
                  4. Estilos de Vida Saludable y Percepción de Riesgos en el Trabajo
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Práctica de Actividad Física / Deporte *
                  </label>
                  <select
                    value={physicalActivity}
                    onChange={(e) => setPhysicalActivity(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="SEDENTARIO">Sedentario (Ninguna)</option>
                    <option value="OCASIONAL_1_2_SEM">Ocasional (1 a 2 veces por semana)</option>
                    <option value="REGULAR_3_MAS_SEM">Regular (3 o más veces por semana)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hábito de Tabaquismo *</label>
                  <select
                    value={smokingHabit}
                    onChange={(e) => setSmokingHabit(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="NO_FUMA">No fuma</option>
                    <option value="EXFUMADOR">Exfumador</option>
                    <option value="FUMADOR_ACTIVO">Fumador activo</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Consumo de Bebidas Alcohólicas *
                  </label>
                  <select
                    value={alcoholConsumption}
                    onChange={(e) => setAlcoholConsumption(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="NO_CONSUME">No consume</option>
                    <option value="OCASIONAL_SOCIAL">Ocasional / Social</option>
                    <option value="FRECUENTE">Frecuente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Principal Uso del Tiempo Libre
                  </label>
                  <select
                    value={freeTimeUse}
                    onChange={(e) => setFreeTimeUse(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="DESCANSO_FAMILIA">Descanso y compartir en familia</option>
                    <option value="DEPORTE_RECREACION">Deporte y recreación</option>
                    <option value="ESTUDIO_CAPACITACION">Estudio y formación</option>
                    <option value="OTRO_TRABAJO_HOGAR">Labores domésticas / otra actividad</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Principal Factor de Riesgo Percibido en su Puesto *
                  </label>
                  <select
                    value={perceivedPrimaryRisk}
                    onChange={(e) => setPerceivedPrimaryRisk(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-300 p-2.5 bg-white"
                  >
                    <option value="BIOMECANICO">Biomecánico (Posturas, movimientos repetitivos, cargas)</option>
                    <option value="PSICOSOCIAL">Psicosocial (Carga mental, estrés, atención al público)</option>
                    <option value="FISICO">Físico (Ruido, iluminación, vibración, temperatura)</option>
                    <option value="CONDICIONES_SEGURIDAD">Condiciones de Seguridad (Locativo, mecánico, eléctrico, alturas)</option>
                    <option value="QUIMICO_BIOLOGICO">Químico o Biológico</option>
                    <option value="VIAL">Seguridad Vial / Desplazamientos</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ¿Presenta alguna molestia osteomuscular, visual, auditiva o recomendación preventiva que desee informar al área de SST? (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={healthPerceptionNotes}
                  onChange={(e) => setHealthPerceptionNotes(e.target.value)}
                  placeholder="Escriba aquí si desea reportar fatiga visual, molestia lumbar/cervical o sugerencias de bienestar..."
                  className="w-full rounded-xl border border-slate-300 p-2.5"
                />
              </div>
            </div>

            <div className="flex items-center justify-between bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
              <span className="text-[11px] text-slate-500">
                Al enviar, sus respuestas actualizarán su perfil sociodemográfico en la empresa.
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs flex items-center gap-2 shadow-md cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Enviando respuestas...' : 'Enviar Encuesta Sociodemográfica'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

