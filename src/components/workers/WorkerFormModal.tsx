'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MasterWorker,
  WorkerDocType,
  WorkerStatus,
  WorkerContractType,
  WorkerWorkModality,
  WorkerWorkShift,
  WorkerEducationLevel,
  WorkScheduleType,
  WorkDayCode,
  WorkerScheduleHistoryEntry
} from '@/types/worker';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  X,
  User,
  Briefcase,
  GraduationCap,
  MapPin,
  Phone,
  Mail,
  Building,
  AlertCircle,
  Camera,
  Trash2,
  ShieldCheck,
  Shield,
  CheckCircle2,
  Info,
  Sparkles,
  Check,
  ChevronRight,
  FolderTree,
  Plus,
  Upload,
  Link as LinkIcon
} from 'lucide-react';

interface WorkerFormModalProps {
  isOpen: boolean;
  worker?: MasterWorker | null; // If provided, edit mode
  onClose: () => void;
}

export const WorkerFormModal: React.FC<WorkerFormModalProps> = ({ isOpen, worker, onClose }) => {
  const { isDemo } = useAuth();
  const {
    organization,
    addWorker,
    updateWorker,
    addOrganizationProcess,
    addOrganizationArea,
    workers,
    showNotification
  } = useApp();

  const [activeTab, setActiveTab] = useState<'ID' | 'LABOR' | 'ACADEMIC'>('ID');

  // Identificación
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [docType, setDocType] = useState<WorkerDocType>('CC');
  const [docNumber, setDocNumber] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [status, setStatus] = useState<WorkerStatus>('ACTIVO');
  const [hireDate, setHireDate] = useState(new Date().toISOString().substring(0, 10));

  // Contacto
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bogotá D.C.');

  // Laboral
  const [position, setPosition] = useState('');
  const [area, setArea] = useState('');
  const [siteId, setSiteId] = useState(organization.sites[0]?.id || '');
  const [processId, setProcessId] = useState(organization.processes[0]?.id || '');
  const [immediateBoss, setImmediateBoss] = useState('');
  const [immediateBossId, setImmediateBossId] = useState('');
  const [bossSelectMode, setBossSelectMode] = useState<'WORKER' | 'ROOT' | 'CUSTOM'>('WORKER');
  const [contractType, setContractType] = useState<WorkerContractType>('TERMINO_INDEFINIDO');
  const [workModality, setWorkModality] = useState<WorkerWorkModality>('PRESENCIAL');
  const [workShift, setWorkShift] = useState<WorkerWorkShift>('COMPLETA');
  const [workScheduleType, setWorkScheduleType] = useState<WorkScheduleType | ''>('LUNES_VIERNES');
  const [habitualWorkDays, setHabitualWorkDays] = useState<WorkDayCode[]>(['LUN', 'MAR', 'MIE', 'JUE', 'VIE']);
  const [hoursPerDay, setHoursPerDay] = useState<number>(8);
  const [workScheduleEffectiveDate, setWorkScheduleEffectiveDate] = useState<string>(new Date().toISOString().substring(0, 10));
  const [workScheduleNotes, setWorkScheduleNotes] = useState<string>('');
  const [initialLaborNotes, setInitialLaborNotes] = useState('');

  // Responsabilidades en el SG-SST (Dec. 1072 Art. 2.2.4.6.8 Num. 3 y Res. 0312 Est. 2.3.1)
  const [hasSstResponsibilities, setHasSstResponsibilities] = useState(false);
  const [sstRoleCategory, setSstRoleCategory] = useState<
    | 'ALTA_DIRECCION'
    | 'RESPONSABLE_SST'
    | 'LIDERES_PROCESO'
    | 'SUPERVISORES_MANDOS_MEDIOS'
    | 'COMITES_BRIGADAS'
    | 'TRABAJADORES_FUNCIONES_SST'
  >('TRABAJADORES_FUNCIONES_SST');
  const [sstRoleTitle, setSstRoleTitle] = useState('');
  const [sstResponsibilitiesNotes, setSstResponsibilitiesNotes] = useState('');

  // Académico inicial
  const [educationLevel, setEducationLevel] = useState<WorkerEducationLevel>('PROFESIONAL');
  const [initialDegreeTitle, setInitialDegreeTitle] = useState('');
  const [initialInstitution, setInitialInstitution] = useState('');

  // Proceso rápido inline
  const [isNewProcModalOpen, setIsNewProcModalOpen] = useState(false);
  const [newProcCode, setNewProcCode] = useState('');
  const [newProcName, setNewProcName] = useState('');
  const [newProcType, setNewProcType] = useState<'ESTRATEGICO' | 'MISIONAL' | 'APOYO' | 'EVALUACION'>('MISIONAL');
  const [newProcLeader, setNewProcLeader] = useState('');

  const handleCreateInlineProcess = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newProcCode.trim().toUpperCase();
    const cleanName = newProcName.trim();
    if (!cleanCode || !cleanName) {
      showNotification('Ingresa código y nombre del proceso', 'warning');
      return;
    }
    const created = addOrganizationProcess({
      code: cleanCode,
      name: cleanName,
      type: newProcType,
      leader: newProcLeader.trim() || 'Líder de Proceso'
    });
    if (created && created.id) {
      setProcessId(created.id);
    }
    setIsNewProcModalOpen(false);
  };

  // Áreas corporativas configuradas
  const availableAreas = useMemo(() => {
    const defaultList = [
      'Dirección General',
      'Operaciones y Logística',
      'Administrativa y Financiera',
      'Comercial y Ventas',
      'Gestión Humana y Talento',
      'Mantenimiento e Infraestructura',
      'HSEQ y Seguridad Vial'
    ];
    const fromOrg = (organization.areas && organization.areas.length > 0)
      ? organization.areas
      : defaultList;
    const fromWorkers = workers.map(w => w.area).filter(Boolean);
    return Array.from(new Set([...fromOrg, ...fromWorkers]));
  }, [organization.areas, workers]);

  // Modal para crear nueva área inline
  const [isNewAreaModalOpen, setIsNewAreaModalOpen] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');

  const handleCreateInlineArea = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAreaName.trim();
    if (!clean) {
      showNotification('Ingresa el nombre del área o departamento', 'warning');
      return;
    }
    addOrganizationArea(clean);
    setArea(clean);
    setIsNewAreaModalOpen(false);
    setNewAreaName('');
  };

  // Carga de Fotografía del Trabajador
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUrlInputVisible, setIsUrlInputVisible] = useState(false);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showNotification('Por favor selecciona un archivo de imagen válido (JPG, PNG, WebP)', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Redimensionar para avatar óptimo
        const canvas = document.createElement('canvas');
        const maxDim = 360;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setPhotoUrl(compressed);
          showNotification('✓ Fotografía del trabajador cargada con éxito', 'success');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (isOpen) {
      setActiveTab('ID');
    }
  }, [isOpen]);

  useEffect(() => {
    if (worker) {
      setFirstName(worker.firstName);
      setLastName(worker.lastName);
      setDocType(worker.docType);
      setDocNumber(worker.docNumber);
      setBirthDate(worker.birthDate || '');
      setPhotoUrl(worker.photoUrl || '');
      setStatus(worker.status);
      setHireDate(worker.hireDate);
      setEmail(worker.email);
      setPhone(worker.phone);
      setAddress(worker.address || '');
      setCity(worker.city);
      setPosition(worker.position);
      setArea(worker.area);
      setSiteId(worker.siteId || organization.sites[0]?.id || '');
      setProcessId(worker.processId || organization.processes[0]?.id || '');
      setImmediateBoss(worker.immediateBoss || '');

      // Resolver jefe inmediato contra lista de trabajadores
      const matchedBoss = workers.find(w =>
        w.id !== worker.id && (
          (worker.immediateBossId && w.id === worker.immediateBossId) ||
          (worker.immediateBoss && `${w.firstName} ${w.lastName}`.toLowerCase() === worker.immediateBoss.trim().toLowerCase()) ||
          (worker.immediateBoss && (worker.immediateBoss || '').toLowerCase().includes(`${w.firstName} ${w.lastName}`.toLowerCase()))
        )
      );
      if (matchedBoss) {
        setImmediateBossId(matchedBoss.id);
        setImmediateBoss(`${matchedBoss.firstName} ${matchedBoss.lastName} (${matchedBoss.position})`);
        setBossSelectMode('WORKER');
      } else if (
        worker.immediateBossId === 'ROOT' ||
        (worker.immediateBoss && /cabeza|nivel directivo|junta directiva|no reporta|ninguno/i.test(worker.immediateBoss))
      ) {
        setImmediateBossId('ROOT');
        setImmediateBoss('Nivel Directivo Superior / Cabeza del Organigrama');
        setBossSelectMode('ROOT');
      } else if (worker.immediateBoss && worker.immediateBoss.trim()) {
        setImmediateBossId('');
        setBossSelectMode('CUSTOM');
      } else {
        setImmediateBossId('');
        setBossSelectMode('WORKER');
      }

      setContractType(worker.contractType);
      setWorkModality(worker.workModality);
      setWorkShift(worker.workShift);
      setWorkScheduleType(worker.workScheduleType || '');
      setHabitualWorkDays(worker.habitualWorkDays || []);
      setHoursPerDay(worker.hoursPerDay ?? 8);
      setWorkScheduleEffectiveDate(worker.workScheduleEffectiveDate || worker.hireDate || new Date().toISOString().substring(0, 10));
      setWorkScheduleNotes(worker.workScheduleNotes || '');
      setEducationLevel(worker.educationLevel);
      setInitialDegreeTitle(worker.academicRecords[0]?.degreeTitle || '');
      setInitialInstitution(worker.academicRecords[0]?.institution || '');
      setHasSstResponsibilities(worker.hasSstResponsibilities || false);
      setSstRoleCategory(worker.sstRoleCategory || 'TRABAJADORES_FUNCIONES_SST');
      setSstRoleTitle(worker.sstRoleTitle || '');
      setSstResponsibilitiesNotes(worker.sstResponsibilitiesNotes || '');
    } else {
      // Reset
      setFirstName('');
      setLastName('');
      setDocType('CC');
      setDocNumber('');
      setBirthDate('');
      setPhotoUrl('');
      setStatus('ACTIVO');
      setHireDate(new Date().toISOString().substring(0, 10));
      setEmail('');
      setPhone('');
      setAddress('');
      setCity('Bogotá D.C.');
      setPosition('');
      setArea(availableAreas[0] || 'Operaciones y Logística');
      setSiteId(organization.sites[0]?.id || '');
      setProcessId(organization.processes[0]?.id || '');
      setImmediateBoss('');
      setImmediateBossId('');
      setBossSelectMode('WORKER');
      setContractType('TERMINO_INDEFINIDO');
      setWorkModality('PRESENCIAL');
      setWorkShift('COMPLETA');
      setWorkScheduleType('LUNES_VIERNES');
      setHabitualWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE']);
      setHoursPerDay(8);
      setWorkScheduleEffectiveDate(new Date().toISOString().substring(0, 10));
      setWorkScheduleNotes('');
      setInitialLaborNotes('');
      setEducationLevel('PROFESIONAL');
      setInitialDegreeTitle('');
      setInitialInstitution('');
      setHasSstResponsibilities(false);
      setSstRoleCategory('TRABAJADORES_FUNCIONES_SST');
      setSstRoleTitle('');
      setSstResponsibilitiesNotes('');
    }
  }, [worker, organization, isOpen]);

  if (!isOpen || isDemo) return null;

  const handleCategoryChange = (cat: typeof sstRoleCategory) => {
    setSstRoleCategory(cat);
    if (cat === 'ALTA_DIRECCION') {
      if (!sstRoleTitle.trim() || sstRoleTitle.includes('Supervisor') || sstRoleTitle.includes('Responsable')) {
        setSstRoleTitle('Alta Dirección / Representante Legal');
      }
      if (!sstResponsibilitiesNotes.trim()) {
        setSstResponsibilitiesNotes(
          'Asignar los recursos requeridos para el SG-SST; definir y firmar la política; evaluar la gestión anual y rendir cuentas sobre la efectividad del sistema (Dec. 1072/15 Art. 2.2.4.6.8 Num. 1).'
        );
      }
    } else if (cat === 'RESPONSABLE_SST') {
      if (!sstRoleTitle.trim() || sstRoleTitle.includes('Alta')) {
        setSstRoleTitle('Responsable del SG-SST & Líder HSEQ');
      }
      if (!sstResponsibilitiesNotes.trim()) {
        setSstResponsibilitiesNotes(
          'Diseñar, ejecutar y evaluar las actividades del Plan Anual de Trabajo; coordinar capacitaciones, inspecciones y comités; consolidar indicadores y presentar rendición de cuentas anual.'
        );
      }
    } else if (cat === 'SUPERVISORES_MANDOS_MEDIOS') {
      if (!sstRoleTitle.trim() || sstRoleTitle.includes('Alta')) {
        setSstRoleTitle('Supervisor Operativo y de SST');
      }
      if (!sstResponsibilitiesNotes.trim()) {
        setSstResponsibilitiesNotes(
          'Supervisar el cumplimiento de prácticas y procedimientos de trabajo seguro; emitir permisos de trabajo de alto riesgo; vigilar el uso de EPP y reportar incidentes oportunamente.'
        );
      }
    } else if (cat === 'COMITES_BRIGADAS') {
      if (!sstRoleTitle.trim() || sstRoleTitle.includes('Alta')) {
        setSstRoleTitle('Miembro COPASST / Brigadista');
      }
      if (!sstResponsibilitiesNotes.trim()) {
        setSstResponsibilitiesNotes(
          'Participar en reuniones mensuales obligatorias, inspecciones de seguridad e investigación de accidentes; actuar como brigadista y primer respondiente ante emergencias.'
        );
      }
    } else if (cat === 'LIDERES_PROCESO') {
      if (!sstRoleTitle.trim() || sstRoleTitle.includes('Alta')) {
        setSstRoleTitle('Líder de Proceso / Jefatura de Área');
      }
      if (!sstResponsibilitiesNotes.trim()) {
        setSstResponsibilitiesNotes(
          'Garantizar la aplicación de controles operacionales en su área; coordinar la identificación de peligros y rendir cuentas sobre el desempeño en SST de su equipo de trabajo.'
        );
      }
    } else {
      if (!sstRoleTitle.trim()) {
        setSstRoleTitle('Trabajador con Responsabilidades Específicas SST');
      }
      if (!sstResponsibilitiesNotes.trim()) {
        setSstResponsibilitiesNotes(
          'Cumplir con las normas y procedimientos de seguridad propios de su cargo; participar en capacitaciones y simulacros; reportar condiciones o actos subestándar.'
        );
      }
    }
  };

  const applyQuickRole = (title: string, cat: typeof sstRoleCategory, notes: string) => {
    setHasSstResponsibilities(true);
    setSstRoleCategory(cat);
    setSstRoleTitle(title);
    setSstResponsibilitiesNotes(notes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!firstName.trim() || !lastName.trim() || !docNumber.trim() || !position.trim()) {
      showNotification('Por favor diligencie todos los campos requeridos (Nombres, Apellidos, Cédula y Cargo)', 'warning');
      return;
    }

    const selectedSite = organization.sites.find(s => s.id === siteId);
    const selectedProc = organization.processes.find(p => p.id === processId);

    if (worker) {
      // Edit existing
      updateWorker(
        worker.id,
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          docType,
          docNumber: docNumber.trim(),
          birthDate: birthDate || undefined,
          photoUrl: photoUrl.trim() || undefined,
          status,
          hireDate,
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim() || undefined,
          city: city.trim(),
          position: position.trim(),
          area: area.trim(),
          siteId,
          siteName: selectedSite?.name || worker.siteName,
          processId,
          processName: selectedProc?.name || worker.processName,
          immediateBoss: immediateBoss.trim() || undefined,
          immediateBossId: immediateBossId || undefined,
          contractType,
          workModality,
          workShift,
          workScheduleType: workScheduleType || undefined,
          habitualWorkDays: habitualWorkDays.length > 0 ? habitualWorkDays : undefined,
          hoursPerDay: hoursPerDay > 0 ? hoursPerDay : undefined,
          workScheduleEffectiveDate: workScheduleEffectiveDate || undefined,
          workScheduleNotes: workScheduleNotes.trim() || undefined,
          workScheduleHistory: (() => {
            const existing = worker.workScheduleHistory || [];
            if (!workScheduleType) return existing;
            const changed =
              workScheduleType !== worker.workScheduleType ||
              hoursPerDay !== (worker.hoursPerDay ?? 8) ||
              JSON.stringify([...habitualWorkDays].sort()) !== JSON.stringify([...(worker.habitualWorkDays || [])].sort());
            if (!changed) return existing;
            const entry: WorkerScheduleHistoryEntry = {
              id: `sch-${Date.now()}`,
              effectiveDate: workScheduleEffectiveDate || new Date().toISOString().substring(0, 10),
              scheduleType: workScheduleType,
              workDays: habitualWorkDays,
              hoursPerDay: hoursPerDay || 8,
              customNote: workScheduleNotes.trim() || undefined,
              changedBy: 'Administrador SST',
              changedAt: new Date().toISOString().substring(0, 10)
            };
            return [entry, ...existing];
          })(),
          educationLevel,
          hasSstResponsibilities,
          sstRoleCategory: hasSstResponsibilities ? sstRoleCategory : undefined,
          sstRoleTitle: hasSstResponsibilities ? (sstRoleTitle.trim() || undefined) : undefined,
          sstResponsibilitiesNotes: hasSstResponsibilities ? (sstResponsibilitiesNotes.trim() || undefined) : undefined
        },
        'Actualización manual de datos de identificación / laborales y responsabilidades SG-SST'
      );
    } else {
      // Create new
      addWorker({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        docType,
        docNumber: docNumber.trim(),
        birthDate: birthDate || undefined,
        photoUrl: photoUrl.trim() || undefined,
        status,
        hireDate,
        email: email.trim() || `empleado.${docNumber.replace(/\D/g, '')}@empresa.com`,
        phone: phone.trim() || '+57 300 000 0000',
        address: address.trim() || undefined,
        city: city.trim() || 'Bogotá D.C.',
        position: position.trim(),
        area: area.trim(),
        siteId,
        siteName: selectedSite?.name || organization.sites[0]?.name || 'Sede Principal',
        processId,
        processName: selectedProc?.name || organization.processes[0]?.name || 'Operaciones',
        immediateBoss: immediateBoss.trim() || undefined,
        immediateBossId: immediateBossId || undefined,
        contractType,
        workModality,
        workShift,
        workScheduleType: workScheduleType || undefined,
        habitualWorkDays: habitualWorkDays.length > 0 ? habitualWorkDays : undefined,
        hoursPerDay: hoursPerDay > 0 ? hoursPerDay : undefined,
        workScheduleEffectiveDate: workScheduleEffectiveDate || hireDate,
        workScheduleNotes: workScheduleNotes.trim() || undefined,
        workScheduleHistory: workScheduleType
          ? [
              {
                id: `sch-${Date.now()}`,
                effectiveDate: workScheduleEffectiveDate || hireDate,
                scheduleType: workScheduleType,
                workDays: habitualWorkDays,
                hoursPerDay: hoursPerDay || 8,
                customNote: workScheduleNotes.trim() || undefined,
                changedBy: 'Administrador SST',
                changedAt: new Date().toISOString().substring(0, 10)
              }
            ]
          : [],
        educationLevel,
        hasSstResponsibilities,
        sstRoleCategory: hasSstResponsibilities ? sstRoleCategory : undefined,
        sstRoleTitle: hasSstResponsibilities ? (sstRoleTitle.trim() || undefined) : undefined,
        sstResponsibilitiesNotes: hasSstResponsibilities ? (sstResponsibilitiesNotes.trim() || undefined) : undefined,
        academicRecords: initialDegreeTitle.trim()
          ? [
              {
                id: `acad-${Date.now()}`,
                level: educationLevel,
                degreeTitle: initialDegreeTitle.trim(),
                institution: initialInstitution.trim() || 'Institución Universitaria / Técnica',
                graduationDate: '2020-01-01',
                status: 'GRADUADO'
              }
            ]
          : [],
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
        initialLaborNotes: initialLaborNotes.trim() || undefined
      });
    }

    onClose();
  };

  // Sub-render: Sección completa y reutilizable de Responsabilidades en SG-SST
  const renderSstResponsibilitiesSection = () => (
    <div className={`p-4 rounded-xl border transition-all ${
      hasSstResponsibilities
        ? 'border-orange-300 bg-orange-50/80 shadow-sm'
        : 'border-slate-200 bg-slate-50'
    }`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-start gap-2.5">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            hasSstResponsibilities ? 'bg-orange-600 text-white shadow-sm' : 'bg-slate-200 text-slate-500'
          }`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-xs sm:text-sm">
                ¿Este cargo tiene responsabilidades asignadas en el SG-SST?
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-orange-100 text-orange-800 border border-orange-200">
                Dec. 1072/15 • Res. 0312
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
              Determina si este trabajador debe rendir cuentas anualmente (Estándar 2.3.1), figurar en la asignación de responsabilidades y participar con rol específico en el Plan Anual de Trabajo (PAT).
            </p>
          </div>
        </div>

        {/* Botones Sí / No Mutuamente Excluyentes */}
        <div className="flex items-center gap-1.5 self-start shrink-0 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => {
              setHasSstResponsibilities(false);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
              !hasSstResponsibilities
                ? 'bg-slate-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>NO (Personal General)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHasSstResponsibilities(true);
              if (!sstRoleTitle.trim()) {
                handleCategoryChange(sstRoleCategory);
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              hasSstResponsibilities
                ? 'bg-orange-600 text-white shadow-xs'
                : 'text-orange-700 hover:bg-orange-50'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>SÍ TIENE ROL SST</span>
          </button>
        </div>
      </div>

      {hasSstResponsibilities ? (
        <div className="space-y-3.5 pt-3.5 animate-in fade-in duration-200">
          {/* Banner de Impacto Inmediato */}
          <div className="p-3 rounded-xl bg-orange-100/90 border border-orange-200 text-orange-950 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong className="font-bold">Impacto automático en la plataforma:</strong> Este trabajador aparecerá en el listado de <strong>Rendición de Cuentas (Estándar 2.3.1)</strong>, en la asignación de responsables del <strong>Plan Anual de Trabajo (PAT)</strong> y comités. <span className="underline font-semibold">Para Capacitaciones e Inducciones se mantiene el llamado de todos los trabajadores</span>.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs">
                Nivel / Categoría Organizacional SST *
              </label>
              <select
                value={sstRoleCategory}
                onChange={e => handleCategoryChange(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-orange-500 text-xs font-medium"
              >
                <option value="ALTA_DIRECCION">Alta Dirección / Representante Legal</option>
                <option value="RESPONSABLE_SST">Responsable o Diseñador del SG-SST</option>
                <option value="LIDERES_PROCESO">Líderes de Proceso / Jefaturas</option>
                <option value="SUPERVISORES_MANDOS_MEDIOS">Supervisores Operativos / Mandos Medios</option>
                <option value="COMITES_BRIGADAS">Comités (COPASST, Convivencia) o Brigada</option>
                <option value="TRABAJADORES_FUNCIONES_SST">Trabajadores con Funciones Específicas SST</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs">
                Denominación Específica del Rol SST *
              </label>
              <input
                type="text"
                placeholder="Ej. Supervisor de Operaciones y Bodega, Responsable del SG-SST..."
                value={sstRoleTitle}
                onChange={e => setSstRoleTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-orange-500 text-xs"
              />
            </div>
          </div>

          {/* Plantillas rápidas para asignar en 1 clic */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-slate-600 font-bold uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-orange-500" />
                <span>Asignación Rápida con 1 Clic (Plantillas Oficiales):</span>
              </span>
              <span className="text-[10px] text-slate-500">Selecciona para auto-completar</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  applyQuickRole(
                    'Responsable del SG-SST & Líder HSEQ',
                    'RESPONSABLE_SST',
                    'Diseñar, ejecutar y evaluar las actividades del Plan Anual de Trabajo; coordinar inspecciones, capacitaciones y comités; consolidar indicadores y presentar la rendición de cuentas anual (Dec. 1072/15 Art. 2.2.4.6.8).'
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-orange-100 text-orange-900 border border-orange-200 transition-colors shadow-2xs"
              >
                + Responsable SG-SST
              </button>
              <button
                type="button"
                onClick={() =>
                  applyQuickRole(
                    'Supervisor de Operaciones y Trabajo Seguro en Alturas',
                    'SUPERVISORES_MANDOS_MEDIOS',
                    'Supervisar el cumplimiento de estándares y procedimientos de trabajo seguro, emitir permisos para trabajo en alturas y velar por el uso y mantenimiento de EPP.'
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-orange-100 text-orange-900 border border-orange-200 transition-colors shadow-2xs"
              >
                + Supervisor Operativo / Bodega
              </button>
              <button
                type="button"
                onClick={() =>
                  applyQuickRole(
                    'Líder de Brigada de Emergencias & Primer Respondiente',
                    'COMITES_BRIGADAS',
                    'Liderar el plan de preparación y respuesta ante emergencias; coordinar simulacros; inspeccionar extintores y botiquines; actuar como primer respondiente ante incidentes.'
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-orange-100 text-orange-900 border border-orange-200 transition-colors shadow-2xs"
              >
                + Líder Brigada Emergencias
              </button>
              <button
                type="button"
                onClick={() =>
                  applyQuickRole(
                    'Presidente / Secretario COPASST',
                    'COMITES_BRIGADAS',
                    'Participar en reuniones mensuales obligatorias del COPASST; realizar inspecciones de seguridad periódicas, investigar accidentes de trabajo y promover medidas preventivas.'
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-orange-100 text-orange-900 border border-orange-200 transition-colors shadow-2xs"
              >
                + Miembro COPASST
              </button>
              <button
                type="button"
                onClick={() =>
                  applyQuickRole(
                    'Líder de Proceso / Jefatura de Área',
                    'LIDERES_PROCESO',
                    'Garantizar la aplicación de los controles operacionales y estándares de SST en su proceso; gestionar recursos para intervenir riesgos y rendir cuentas sobre su equipo.'
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-orange-100 text-orange-900 border border-orange-200 transition-colors shadow-2xs"
              >
                + Líder de Proceso / Jefatura
              </button>
              <button
                type="button"
                onClick={() =>
                  applyQuickRole(
                    'Alta Dirección / Representante Legal',
                    'ALTA_DIRECCION',
                    'Asignar los recursos financieros, humanos y técnicos requeridos para el SG-SST; definir, firmar y divulgar la política de SST; evaluar anualmente la gestión del SG-SST y rendir cuentas sobre la eficacia del sistema.'
                  )
                }
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-orange-100 text-orange-900 border border-orange-200 transition-colors shadow-2xs"
              >
                + Alta Dirección / Gerencia
              </button>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1 text-xs">
              Responsabilidades Asignadas Específicas (Texto formal para Rendición de Cuentas y Actas)
            </label>
            <textarea
              rows={2}
              placeholder="Describa las responsabilidades específicas asignadas a este cargo..."
              value={sstResponsibilitiesNotes}
              onChange={e => setSstResponsibilitiesNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-orange-500 text-xs resize-none"
            />
          </div>
        </div>
      ) : (
        <div className="pt-2.5 mt-2.5 text-[11px] text-slate-600 flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>
            <strong>Personal General:</strong> No se le exigirá Rendición Anual de Cuentas ni asignación obligatoria en el PAT. La plataforma mantiene su convocatoria universal a todas las Capacitaciones, Inducciones y Exámenes Médicos.
          </span>
        </div>
      )}
    </div>
  );

  // Candidatos elegibles como jefe inmediato (excluyendo el trabajador actual)
  const bossCandidates = workers.filter(w => !worker || w.id !== worker.id);

  const renderImmediateBossSelector = () => {
    const selectValue =
      bossSelectMode === 'ROOT'
        ? '__ROOT__'
        : bossSelectMode === 'CUSTOM'
        ? '__CUSTOM__'
        : immediateBossId || '';

    return (
      <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-slate-800 font-bold text-xs flex items-center gap-1.5">
            <FolderTree className="w-3.5 h-3.5 text-emerald-700" />
            <span>¿A quién reporta? / Jefe Inmediato (Estructura del Organigrama)</span>
          </label>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Alimenta el Organigrama Dinámico
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div className={bossSelectMode === 'CUSTOM' ? '' : 'md:col-span-2'}>
            <select
              value={selectValue}
              onChange={e => {
                const val = e.target.value;
                if (val === '__ROOT__') {
                  setBossSelectMode('ROOT');
                  setImmediateBossId('ROOT');
                  setImmediateBoss('Nivel Directivo Superior / Cabeza del Organigrama');
                } else if (val === '__CUSTOM__') {
                  setBossSelectMode('CUSTOM');
                  setImmediateBossId('');
                  if (immediateBoss === 'Nivel Directivo Superior / Cabeza del Organigrama') {
                    setImmediateBoss('');
                  }
                } else if (val === '') {
                  setBossSelectMode('WORKER');
                  setImmediateBossId('');
                  setImmediateBoss('');
                } else {
                  const chosen = bossCandidates.find(w => w.id === val);
                  setBossSelectMode('WORKER');
                  setImmediateBossId(val);
                  if (chosen) {
                    setImmediateBoss(`${chosen.firstName} ${chosen.lastName} (${chosen.position})`);
                  }
                }
              }}
              className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-300 text-slate-900 focus:outline-none focus:border-emerald-600 font-medium text-xs"
            >
              <option value="">-- Seleccionar a quién reporta o jefe inmediato --</option>
              <option value="__ROOT__">
                ⭐ Nivel Directivo Superior / Cabeza del Organigrama (No reporta a otro cargo)
              </option>
              {bossCandidates.length > 0 && (
                <optgroup label="Trabajadores y Líderes Registrados en la Organización">
                  {bossCandidates.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.firstName} {b.lastName} — {b.position} ({b.area})
                    </option>
                  ))}
                </optgroup>
              )}
              <option value="__CUSTOM__">✍️ Escribir otro nombre o cargo de jefe manualmente...</option>
            </select>
          </div>

          {bossSelectMode === 'CUSTOM' && (
            <div>
              <input
                type="text"
                placeholder="Ej. Ing. Carlos Mendoza (Gerente General)..."
                value={immediateBoss}
                onChange={e => setImmediateBoss(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-emerald-300 text-slate-900 focus:outline-none focus:border-emerald-600 text-xs"
              />
            </div>
          )}
        </div>

        <p className="text-[11px] text-slate-600 leading-snug">
          Selecciona el jefe inmediato o líder al que reporta este cargo para construir automáticamente el{' '}
          <strong className="text-emerald-800">Organigrama Dinámico</strong> de la empresa.
        </p>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      style={{ zIndex: 9999 }}
    >
      <div className="bg-slate-50 border border-slate-300 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-xs shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 truncate">
                {worker ? `Editar Trabajador: ${worker.firstName} ${worker.lastName}` : 'Registrar Nuevo Trabajador en la Base Maestra'}
              </h3>
              <p className="text-xs text-slate-600 truncate">
                Principio AGAE: <span className="text-emerald-700 font-semibold">UN TRABAJADOR = UN PERFIL ÚNICO</span> • Conexión transversal con Res. 0312
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 p-1.5 rounded-lg transition-colors hover:bg-slate-100 shrink-0"
            title="Cerrar formulario"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher (shrink-0 para que nunca se compriman ni aparezca barra de desplazamiento sobre las pestañas) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-2.5 border-b border-slate-200 bg-slate-100/90 text-xs font-semibold select-none shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('ID')}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'ID'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/80'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">1. Identificación, Cargo & Rol SST</span>
            {hasSstResponsibilities && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${
                  activeTab === 'ID'
                    ? 'bg-white text-emerald-800'
                    : 'bg-orange-100 text-orange-800 border border-orange-300'
                }`}
              >
                Rol SST
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LABOR')}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'LABOR'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/80'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">2. Vinculación Laboral & Turno</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ACADEMIC')}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'ACADEMIC'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/80'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">3. Perfil Académico</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {activeTab === 'ID' && (
            <div className="space-y-4">
              {/* Sección 1: Datos Personales */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <User className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Datos Personales y de Identificación</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Nombres *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Carlos Mario"
                      value={firstName}
                      onChange={e => setFirstName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Apellidos *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Mendoza Beltrán"
                      value={lastName}
                      onChange={e => setLastName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Tipo de Documento *</label>
                    <select
                      value={docType}
                      onChange={e => setDocType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="CC">Cédula de Ciudadanía (CC)</option>
                      <option value="CE">Cédula de Extranjería (CE)</option>
                      <option value="PASAPORTE">Pasaporte</option>
                      <option value="PEP">Permiso Especial (PEP)</option>
                      <option value="PPT">Permiso Protección Temporal (PPT)</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-slate-700 font-medium mb-1">Número de Documento (Único) *</label>
                    <input
                      type="text"
                      required
                      disabled={!!worker}
                      placeholder="Ej. 1.020.784.952"
                      value={docNumber}
                      onChange={e => setDocNumber(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 disabled:opacity-60 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Fecha de Nacimiento</label>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={e => setBirthDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Estado en la Plataforma *</label>
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 font-semibold"
                    >
                      <option value="ACTIVO">Activo</option>
                      <option value="INACTIVO">Inactivo / Retirado</option>
                      <option value="SUSPENDIDO">Suspendido</option>
                      <option value="EN_VACACIONES">En Vacaciones</option>
                      <option value="INCAPACITADO">Incapacitado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Fecha de Ingreso *</label>
                    <input
                      type="date"
                      required
                      value={hireDate}
                      onChange={e => setHireDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Sección 2: Cargo y Ubicación Organizacional (accesible inmediatamente en el cargue) */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Cargo y Ubicación Organizacional</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Cargo Actual *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Supervisor de Operaciones y Bodega, Conductor..."
                      value={position}
                      onChange={e => setPosition(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 font-medium"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-700 font-medium">Área o Departamento *</label>
                      <button
                        type="button"
                        onClick={() => {
                          setNewAreaName('');
                          setIsNewAreaModalOpen(true);
                        }}
                        className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                        title="Agregar nueva área a la configuración de la empresa"
                      >
                        <Plus className="w-3 h-3" />
                        + Nueva Área
                      </button>
                    </div>
                    <select
                      value={area}
                      onChange={e => {
                        if (e.target.value === '__NEW__') {
                          setNewAreaName('');
                          setIsNewAreaModalOpen(true);
                        } else {
                          setArea(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 font-medium"
                    >
                      {area && !availableAreas.includes(area) && (
                        <option value={area}>{area}</option>
                      )}
                      {availableAreas.length === 0 ? (
                        <option value="">Sin áreas configuradas (clic en + Nueva Área)</option>
                      ) : (
                        availableAreas.map(a => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))
                      )}
                      <option value="__NEW__" className="text-emerald-700 font-bold bg-emerald-50">
                        + Definir otra área o departamento...
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Sede / Centro de Trabajo *</label>
                    <select
                      value={siteId}
                      onChange={e => setSiteId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    >
                      {organization.sites.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.city})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-slate-700 font-medium">Proceso Vinculado *</label>
                      <button
                        type="button"
                        onClick={() => {
                          const nextNum = (organization.processes || []).length + 1;
                          setNewProcCode(`PR-${String(nextNum).padStart(2, '0')}`);
                          setNewProcName('');
                          setNewProcType('MISIONAL');
                          setNewProcLeader('');
                          setIsNewProcModalOpen(true);
                        }}
                        className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer"
                        title="Crear un nuevo proceso sin salir del formulario"
                      >
                        <Plus className="w-3 h-3" />
                        + Definir Proceso
                      </button>
                    </div>
                    <select
                      value={processId}
                      onChange={e => setProcessId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    >
                      {(!organization.processes || organization.processes.length === 0) ? (
                        <option value="">Sin procesos configurados (clic en + Definir Proceso)</option>
                      ) : (
                        organization.processes.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.code ? `${p.code} - ${p.name}` : p.name} ({p.type === 'ESTRATEGICO' ? 'Estratégico' : p.type === 'MISIONAL' ? 'Misional' : p.type === 'APOYO' ? 'Apoyo' : 'Evaluación'})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                {/* ¿A quién reporta? / Jefe Inmediato (directamente al cargar o editar el trabajador) */}
                {renderImmediateBossSelector()}
              </div>

              {/* Sección 3: Responsabilidades Asignadas en SG-SST (directamente en el cargue del trabajador) */}
              <div className="pt-3 border-t border-slate-200">
                {renderSstResponsibilitiesSection()}
              </div>

              {/* Sección 4: Datos de Contacto y Fotografía */}
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Phone className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Datos de Contacto y Ubicación Residencial</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Correo Electrónico *</label>
                    <input
                      type="email"
                      required
                      placeholder="correo@empresa.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Teléfono / Celular *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+57 310 000 0000"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Dirección de Residencia</label>
                    <input
                      type="text"
                      placeholder="Calle 123 # 45-67"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-medium mb-1">Ciudad / Municipio</label>
                    <input
                      type="text"
                      placeholder="Bogotá D.C., Medellín..."
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-slate-700 font-semibold text-xs">
                      Fotografía del Trabajador (Avatar Oficial)
                    </label>
                    <span className="text-[10px] text-slate-500 font-medium">JPG, PNG o WebP</span>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    {/* Avatar preview / Click to upload */}
                    <div className="relative shrink-0 self-center sm:self-auto">
                      {photoUrl ? (
                        <div className="relative group">
                          <img
                            src={photoUrl}
                            alt="Foto del trabajador"
                            className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500 shadow-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setPhotoUrl('')}
                            className="absolute -top-1.5 -right-1.5 p-1 rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 transition-colors cursor-pointer"
                            title="Eliminar foto"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="w-16 h-16 rounded-xl bg-white border-2 border-dashed border-slate-300 hover:border-emerald-500 flex flex-col items-center justify-center text-slate-400 hover:text-emerald-600 cursor-pointer transition-colors shadow-2xs group"
                          title="Hacer clic para subir fotografía"
                        >
                          <Camera className="w-6 h-6 group-hover:scale-110 transition-transform text-slate-400 group-hover:text-emerald-600" />
                          <span className="text-[9px] font-bold mt-1 text-slate-400 group-hover:text-emerald-600">Subir</span>
                        </div>
                      )}
                    </div>

                    {/* Acciones de carga de imagen */}
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {photoUrl ? 'Cambiar Fotografía' : 'Cargar Foto desde este Equipo'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsUrlInputVisible(!isUrlInputVisible)}
                          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline flex items-center gap-1 cursor-pointer"
                        >
                          <LinkIcon className="w-3 h-3" />
                          {isUrlInputVisible ? 'Ocultar URL' : 'O pegar enlace web'}
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-500 leading-tight">
                        Haz clic en el recuadro o en el botón verde para seleccionar una foto de tu computador o celular.
                      </p>

                      {isUrlInputVisible && (
                        <div className="animate-in fade-in duration-150 pt-1">
                          <input
                            type="url"
                            placeholder="https://ejemplo.com/foto-trabajador.jpg"
                            value={photoUrl.startsWith('data:') ? '' : photoUrl}
                            onChange={e => setPhotoUrl(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'LABOR' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-100/70 border border-slate-200 flex items-center justify-between text-xs text-slate-700">
                <div>
                  <span className="font-bold text-slate-900">{position || 'Cargo no definido'}</span>
                  <span className="text-slate-500"> • {area || 'Área no asignada'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('ID')}
                  className="text-emerald-700 font-bold hover:underline text-[11px]"
                >
                  Modificar Cargo en Paso 1 →
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Tipo de Vinculación *</label>
                  <select
                    value={contractType}
                    onChange={e => setContractType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="TERMINO_INDEFINIDO">Término Indefinido</option>
                    <option value="TERMINO_FIJO">Término Fijo</option>
                    <option value="OBRA_LABOR">Obra o Labor</option>
                    <option value="PRESTACION_SERVICIOS">Prestación de Servicios</option>
                    <option value="APRENDIZAJE">Aprendizaje SENA</option>
                    <option value="TEMPORAL">Empresa Temporal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Modalidad de Trabajo *</label>
                  <select
                    value={workModality}
                    onChange={e => setWorkModality(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="HIBRIDO">Híbrido</option>
                    <option value="TELETRABAJO">Teletrabajo</option>
                    <option value="EN_CASA">Trabajo en Casa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Jornada Laboral *</label>
                  <select
                    value={workShift}
                    onChange={e => setWorkShift(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="COMPLETA">Completa Ordinaria</option>
                    <option value="MEDIO_TIEMPO">Medio Tiempo</option>
                    <option value="TURNOS_ROTATIVOS">Turnos Rotativos</option>
                    <option value="NOCTURNO">Turno Nocturno</option>
                  </select>
                </div>
              </div>

              {/* Jornada Laboral Detallada (Fuente oficial para Indicador de Ausentismo Médico) */}
              <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-900">
                    Jornada Laboral y Días Habituales (Cálculo de Ausentismo)
                  </span>
                  <span className="text-[10px] text-teal-700 font-semibold">Fuente única: Base Maestra</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Tipo de jornada</label>
                    <select
                      value={workScheduleType}
                      onChange={e => {
                        const val = e.target.value as WorkScheduleType | '';
                        setWorkScheduleType(val);
                        if (val === 'LUNES_VIERNES') setHabitualWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE']);
                        else if (val === 'LUNES_SABADO') setHabitualWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB']);
                        else if (val === 'TURNOS_ROTATIVOS') setHabitualWorkDays(['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM']);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs"
                    >
                      <option value="">Sin asignar (Pendiente)</option>
                      <option value="LUNES_VIERNES">Lunes a viernes</option>
                      <option value="LUNES_SABADO">Lunes a sábado</option>
                      <option value="TURNOS_ROTATIVOS">Lunes a domingo por turnos</option>
                      <option value="OTRA">Otra jornada personalizada</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Horas por día</label>
                    <input
                      type="number"
                      min={1}
                      max={24}
                      step={0.5}
                      value={hoursPerDay}
                      onChange={e => setHoursPerDay(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Fecha de aplicación</label>
                    <input
                      type="date"
                      value={workScheduleEffectiveDate}
                      onChange={e => setWorkScheduleEffectiveDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1.5">Días habituales de trabajo</label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'] as WorkDayCode[]).map(day => {
                      const active = habitualWorkDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() =>
                            setHabitualWorkDays(prev =>
                              active ? prev.filter(d => d !== day) : [...prev, day]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {worker?.workScheduleHistory && worker.workScheduleHistory.length > 0 && (
                  <div className="pt-2 border-t border-teal-200/70">
                    <span className="text-[10px] font-bold uppercase text-teal-900 block mb-1">
                      Historial de cambios de jornada ({worker.workScheduleHistory.length})
                    </span>
                    <div className="max-h-24 overflow-y-auto space-y-1">
                      {worker.workScheduleHistory.map(h => (
                        <div key={h.id} className="text-[11px] text-slate-700 bg-white px-2.5 py-1 rounded border border-teal-100 flex justify-between">
                          <span>
                            <strong>{h.scheduleType.replace(/_/g, ' ')}</strong> ({h.workDays.join(', ')}) • {h.hoursPerDay}h/día
                          </span>
                          <span className="font-mono text-[10px] text-slate-500">Desde: {h.effectiveDate}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {renderImmediateBossSelector()}

              {/* Responsabilidades Asignadas en SG-SST (Replicado y enlazado bidireccionalmente) */}
              <div className="pt-3 border-t border-slate-200">
                {renderSstResponsibilitiesSection()}
              </div>

              {!worker && (
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Observaciones Iniciales de Contratación</label>
                  <textarea
                    rows={2}
                    placeholder="Detalles del cargo de ingreso..."
                    value={initialLaborNotes}
                    onChange={e => setInitialLaborNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'ACADEMIC' && (
            <div className="space-y-4">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Máximo Nivel Educativo Alcanzado *</label>
                <select
                  value={educationLevel}
                  onChange={e => setEducationLevel(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                >
                  <option value="PRIMARIA">Básica Primaria</option>
                  <option value="BACHILLERATO">Bachillerato</option>
                  <option value="TECNICO">Técnico Laboral / Profesional</option>
                  <option value="TECNOLOGO">Tecnólogo</option>
                  <option value="PROFESIONAL">Profesional Universitario</option>
                  <option value="ESPECIALIZACION">Especialización</option>
                  <option value="MAESTRIA">Maestría</option>
                  <option value="DOCTORADO">Doctorado</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Título Obtenido / Carrera</label>
                  <input
                    type="text"
                    placeholder="Ej. Ingeniería Industrial, Bachiller..."
                    value={initialDegreeTitle}
                    onChange={e => setInitialDegreeTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Institución Educativa</label>
                  <input
                    type="text"
                    placeholder="Ej. SENA, Universidad Nacional..."
                    value={initialInstitution}
                    onChange={e => setInitialInstitution(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-white/80 border border-slate-200 text-slate-600 space-y-1">
                <p className="font-semibold text-slate-700">ℹ️ Licencias y Certificaciones Especializadas:</p>
                <p>
                  Podrás adjuntar y configurar en detalle las certificaciones de Alturas, Espacios Confinados,
                  Licencias de SST con número de resolución y fechas de vencimiento directamente desde el{' '}
                  <strong className="text-emerald-700">Expediente Digital 360°</strong> una vez creado el perfil.
                </p>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <div className="flex gap-2">
              {activeTab !== 'ID' && (
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'ACADEMIC' ? 'LABOR' : 'ID')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                >
                  Anterior
                </button>
              )}
              {activeTab !== 'ACADEMIC' && (
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'ID' ? 'LABOR' : 'ACADEMIC')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-emerald-700 text-xs font-semibold"
                >
                  Siguiente paso
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-slate-900/5 active:scale-95 transition-all"
              >
                {worker ? 'Guardar Cambios' : 'Crear Expediente Digital'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Modal Rápido: Definir Proceso Organizacional */}
      {isNewProcModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 rounded-xl text-emerald-700">
                  <FolderTree className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Definir Nuevo Proceso</h3>
                  <p className="text-[11px] text-slate-500">Se agregará al catálogo de la organización</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNewProcModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInlineProcess} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-1">
                  <label className="font-bold text-slate-700 block mb-1">Código *</label>
                  <input
                    type="text"
                    required
                    value={newProcCode}
                    onChange={e => setNewProcCode(e.target.value.toUpperCase())}
                    placeholder="PR-OPS"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono font-bold uppercase focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="font-bold text-slate-700 block mb-1">Macroproceso *</label>
                  <select
                    value={newProcType}
                    onChange={e => setNewProcType(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold focus:outline-none focus:border-emerald-500"
                  >
                    <option value="ESTRATEGICO">Estratégico</option>
                    <option value="MISIONAL">Misional (Operaciones)</option>
                    <option value="APOYO">De Apoyo (Soporte)</option>
                    <option value="EVALUACION">Evaluación & Mejora</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Proceso *</label>
                <input
                  type="text"
                  required
                  value={newProcName}
                  onChange={e => setNewProcName(e.target.value)}
                  placeholder="Ej: Operaciones y Despachos"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-medium focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Líder o Cargo Responsable</label>
                <input
                  type="text"
                  value={newProcLeader}
                  onChange={e => setNewProcLeader(e.target.value)}
                  placeholder="Ej: Jefe de Operaciones"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-medium focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewProcModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  Guardar y Vincular
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Rápido: Definir Nueva Área o Departamento */}
      {isNewAreaModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 rounded-xl text-emerald-700">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Nueva Área / Departamento</h3>
                  <p className="text-[11px] text-slate-500">Se agregará a la configuración de la empresa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNewAreaModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInlineArea} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nombre del Área o Departamento *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newAreaName}
                  onChange={e => setNewAreaName(e.target.value)}
                  placeholder="Ej. Operaciones, Ventas, HSEQ, Estratégicos..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-medium focus:outline-none focus:border-emerald-500 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewAreaModalOpen(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  Guardar y Seleccionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
