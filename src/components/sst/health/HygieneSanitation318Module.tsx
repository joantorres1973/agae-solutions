'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import { hasEnvironmentalCore } from '@/lib/plan-rules';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import { LinkToAnnualPlanWidget, createInitialPatLinkConfig } from '@/components/sst/annual-plan/LinkToAnnualPlanWidget';
import {
  Droplets,
  Bath,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Calendar,
  UserCheck,
  Camera,
  FileText,
  Printer,
  ArrowLeft,
  ExternalLink,
  Sparkles,
  Leaf,
  ClipboardCheck,
  ShieldAlert,
  Building2,
  Eye,
  X,
  Upload,
  Check,
  Clock,
  Wrench,
  ArrowRight,
  Lock,
  Recycle,
  BarChart3,
  Award,
  Layers
} from 'lucide-react';

export type HygieneSectionKey = 'WATER' | 'SANITARY' | 'WASTE';

export type ChecklistItemStatus = 'CUMPLE' | 'HALLAZGO' | 'NO_APLICA';

export interface HygieneChecklistItem {
  id: string;
  criterion: string;
  detail: string;
  status: ChecklistItemStatus;
  findingNote?: string;
}

export interface HygienePhotoEvidence {
  id: string;
  fileName: string;
  dataUrl?: string;
  caption: string;
  uploadedAt: string;
}

export interface HygieneCorrectiveAction {
  id: string;
  description: string;
  findingReference: string;
  responsible: string;
  dueDate: string;
  status: 'ABIERTA' | 'EN_PROCESO' | 'CERRADA';
  followUpNotes?: string;
  closedAt?: string;
  linkedAcpmCode?: string;
}

export interface HygieneVerificationRecord {
  id: string;
  code: string;
  section: HygieneSectionKey;
  title: string;
  siteName: string;
  areaName: string;
  verificationDate: string;
  nextScheduledDate: string;
  responsible: string;
  overallStatus: 'CONFORME' | 'CON_HALLAZGOS' | 'ACCION_EN_CURSO';
  checklist: HygieneChecklistItem[];
  generalFindings: string;
  evidences: HygienePhotoEvidence[];
  correctiveActions: HygieneCorrectiveAction[];
  linkedPatActivityId?: string;
}

const DEFAULT_CHECKLIST_TEMPLATES: Record<HygieneSectionKey, Omit<HygieneChecklistItem, 'status' | 'findingNote'>[]> = {
  WATER: [
    {
      id: 'w-1',
      criterion: 'Disponibilidad permanente de agua potable',
      detail: 'Existe suministro continuo y suficiente de agua potable para el consumo de todos los trabajadores en la jornada.'
    },
    {
      id: 'w-2',
      criterion: 'Puntos de hidratación y dispensadores higiénicos',
      detail: 'Los dispensadores, botellones o bebederos están ubicados en zonas accesibles, protegidos de contaminación y en buen estado.'
    },
    {
      id: 'w-3',
      criterion: 'Vasos desechables o recipientes individuales limpios',
      detail: 'Se dispone de vasos higiénicos o medios seguros de consumo evitando el uso de recipientes compartidos.'
    },
    {
      id: 'w-4',
      criterion: 'Limpieza y desinfección de dispensadores y tanques',
      detail: 'Se verifica limpieza periódica de dispensadores de agua y mantenimiento/lavado de tanques de almacenamiento.'
    },
    {
      id: 'w-5',
      criterion: 'Condiciones organolépticas y soporte de potabilidad',
      detail: 'El agua suministrada es inodora, incolora e insípida y cuenta con respaldo de potabilidad (acueducto/proveedor certificado).'
    }
  ],
  SANITARY: [
    {
      id: 's-1',
      criterion: 'Disponibilidad y suficiencia de baterías sanitarias',
      detail: 'Servicios sanitarios habilitados, operativos y suficientes según el número de trabajadores (Res. 2400/1979).'
    },
    {
      id: 's-2',
      criterion: 'Separación, privacidad y señalización',
      detail: 'Baños diferenciados o con privacidad adecuada, puertas con cierre funcional y señalización visible.'
    },
    {
      id: 's-3',
      criterion: 'Limpieza, desinfección y ausencia de olores',
      detail: 'Pisos, paredes, sanitarios y lavamanos limpios, desinfectados y con registro o rutina de aseo verificable.'
    },
    {
      id: 's-4',
      criterion: 'Dotación higiénica completa en servicios sanitarios',
      detail: 'Disponibilidad permanente de papel higiénico, jabón líquido para manos, toallas de papel/secador y papelera con tapa.'
    },
    {
      id: 's-5',
      criterion: 'Estado de lavamanos, duchas, vestieres y casilleros',
      detail: 'Griferías sin fugas, desagües funcionales, buena ventilación/iluminación y casilleros o vestieres en orden cuando aplique.'
    }
  ],
  WASTE: [
    {
      id: 'r-1',
      criterion: 'Recipientes rotulados y en buen estado en áreas de trabajo',
      detail: 'Puntos y recipientes identificados según código de colores para separación básica en puestos de trabajo y áreas comunes.'
    },
    {
      id: 'r-2',
      criterion: 'Uso de bolsas resistentes, tapas y capacidad controlada',
      detail: 'Recipientes dotados con bolsa correspondiente, tapa funcional y sin desbordamiento (llenado menor al 80%).'
    },
    {
      id: 'r-3',
      criterion: 'Condiciones higiénicas del almacenamiento temporal',
      detail: 'Área o cuarto de acopio temporal limpio, señalizado, ventilado, despejado y protegido de lluvia o acceso no autorizado.'
    },
    {
      id: 'r-4',
      criterion: 'Frecuencia de recolección interna y control de vectores',
      detail: 'Evacuación oportuna de residuos desde los puestos de trabajo evitando malos olores, derrames o proliferación de plagas.'
    },
    {
      id: 'r-5',
      criterion: 'Condiciones de higiene y protección en la disposición interna',
      detail: 'El personal encargado del manejo interno cuenta con elementos básicos de higiene y protección (guantes, calzado cerrado, lavado de manos).'
    }
  ]
};

const SECTION_META: Record<
  HygieneSectionKey,
  {
    code: string;
    standardCode: '3.1.8' | '3.1.9';
    title: string;
    shortTitle: string;
    subtitle: string;
    legalRef: string;
    colorBg: string;
    colorBorder: string;
    colorText: string;
    colorBadge: string;
    buttonBg: string;
  }
> = {
  WATER: {
    code: 'SEC-01',
    standardCode: '3.1.8',
    title: '1. Agua Potable',
    shortTitle: 'Agua Potable',
    subtitle: 'Verificar disponibilidad permanente, puntos de hidratación y condiciones higiénicas de suministro.',
    legalRef: 'Estándar 3.1.8 • Res. 0312/2019 • Res. 2400/1979 Art. 17',
    colorBg: 'bg-sky-50/70',
    colorBorder: 'border-sky-200',
    colorText: 'text-sky-800',
    colorBadge: 'bg-sky-100 text-sky-900 border-sky-200',
    buttonBg: 'bg-sky-600 hover:bg-sky-700'
  },
  SANITARY: {
    code: 'SEC-02',
    standardCode: '3.1.8',
    title: '2. Servicios Sanitarios',
    shortTitle: 'Servicios Sanitarios',
    subtitle: 'Verificar disponibilidad, suficiencia, dotación, limpieza y condiciones higiénicas de baños y vestieres.',
    legalRef: 'Estándar 3.1.8 • Res. 0312/2019 • Res. 2400/1979 Art. 18-28',
    colorBg: 'bg-teal-50/70',
    colorBorder: 'border-teal-200',
    colorText: 'text-teal-800',
    colorBadge: 'bg-teal-100 text-teal-900 border-teal-200',
    buttonBg: 'bg-teal-600 hover:bg-teal-700'
  },
  WASTE: {
    code: 'SEC-03',
    standardCode: '3.1.9',
    title: '3. Manejo de Residuos (Higiene Laboral)',
    shortTitle: 'Manejo de Residuos',
    subtitle: 'Verificar recipientes, almacenamiento temporal, limpieza y condiciones de disposición relacionadas con la higiene laboral.',
    legalRef: 'Estándar 3.1.9 • Res. 0312/2019 • Res. 2400/1979 Art. 38-45',
    colorBg: 'bg-emerald-50/70',
    colorBorder: 'border-emerald-200',
    colorText: 'text-emerald-800',
    colorBadge: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700'
  }
};

function createSampleHygieneRecords(siteName: string, responsibleName: string): HygieneVerificationRecord[] {
  return [
    {
      id: 'hyg-ver-water-01',
      code: 'HIG-AGUA-2026-001',
      section: 'WATER',
      title: 'Verificación Mensual de Suministro de Agua Potable y Puntos de Hidratación',
      siteName,
      areaName: 'Planta de Producción y Oficinas Administrativas',
      verificationDate: '2026-03-10',
      nextScheduledDate: '2026-04-10',
      responsible: responsibleName,
      overallStatus: 'CONFORME',
      checklist: DEFAULT_CHECKLIST_TEMPLATES.WATER.map((item) => ({
        ...item,
        status: 'CUMPLE'
      })),
      generalFindings: 'Suministro continuo en los 3 dispensadores habilitados. Certificado de lavado de tanque y potabilidad vigente.',
      evidences: [
        {
          id: 'ev-w-01',
          fileName: 'Punto_Hidratacion_Planta_Marzo2026.jpg',
          caption: 'Dispensador de agua potable en área de producción con dotación de vasos y señalización.',
          uploadedAt: '2026-03-10'
        }
      ],
      correctiveActions: []
    },
    {
      id: 'hyg-ver-san-01',
      code: 'HIG-SAN-2026-001',
      section: 'SANITARY',
      title: 'Verificación de Baterías Sanitarias, Lavamanos y Vestieres Operativos',
      siteName,
      areaName: 'Baterías Sanitarias Planta y Área Administrativa',
      verificationDate: '2026-03-12',
      nextScheduledDate: '2026-04-12',
      responsible: responsibleName,
      overallStatus: 'ACCION_EN_CURSO',
      checklist: DEFAULT_CHECKLIST_TEMPLATES.SANITARY.map((item, idx) =>
        idx === 3
          ? {
              ...item,
              status: 'HALLAZGO',
              findingNote: 'El dispensador de toallas de papel del baño operativo de hombres requiere reposición de soporte.'
            }
          : {
              ...item,
              status: 'CUMPLE'
            }
      ),
      generalFindings: 'Condiciones generales de aseo y desinfección conformes. Se detectó soporte de toallas desechables suelto en baño de planta.',
      evidences: [
        {
          id: 'ev-s-01',
          fileName: 'Verificacion_Baterias_Sanitarias_Planta.jpg',
          caption: 'Registro de inspección higiénica y bitácora de desinfección en baños.',
          uploadedAt: '2026-03-12'
        }
      ],
      correctiveActions: [
        {
          id: 'ca-san-01',
          description: 'Instalar nuevo dispensador acrílico de toallas desechables y verificar dotación diaria.',
          findingReference: 'Dotación higiénica completa en servicios sanitarios',
          responsible: responsibleName,
          dueDate: '2026-03-25',
          status: 'EN_PROCESO',
          followUpNotes: 'Dispensador adquirido por mantenimiento locativo, programada instalación.'
        }
      ]
    },
    {
      id: 'hyg-ver-waste-01',
      code: 'HIG-RES-2026-001',
      section: 'WASTE',
      title: 'Verificación de Recipientes en Puestos de Trabajo y Almacenamiento Temporal',
      siteName,
      areaName: 'Puntos Ecológicos de Planta, Cafetería y Cuarto Temporal',
      verificationDate: '2026-03-14',
      nextScheduledDate: '2026-04-14',
      responsible: responsibleName,
      overallStatus: 'CONFORME',
      checklist: DEFAULT_CHECKLIST_TEMPLATES.WASTE.map((item) => ({
        ...item,
        status: 'CUMPLE'
      })),
      generalFindings: 'Recipientes rotulados según código de colores con bolsa y tapa funcional. Cuarto de almacenamiento temporal limpio, ordenado y sin vectores.',
      evidences: [
        {
          id: 'ev-r-01',
          fileName: 'Punto_Ecologico_Y_Acopio_Temporal.jpg',
          caption: 'Verificación de recipientes con tapa y orden en acopio temporal.',
          uploadedAt: '2026-03-14'
        }
      ],
      correctiveActions: []
    }
  ];
}

interface HygieneSanitation318ModuleProps {
  initialSection?: HygieneSectionKey;
  onBackToSst?: () => void;
  onNavigateToAnnualPlan?: () => void;
}

export const HygieneSanitation318Module: React.FC<HygieneSanitation318ModuleProps> = ({
  initialSection = 'WATER',
  onBackToSst,
  onNavigateToAnnualPlan
}) => {
  const {
    organization,
    isCleanClientEnvironment,
    addFinding,
    updateStandardStatus,
    linkModuleActivityToAnnualPlan,
    syncModuleExecutionToAnnualPlan,
    showNotification,
    setActiveTab
  } = useApp();

  const { openUpsell } = useAuth();
  const { defaultSstLeader } = useMasterWorkerDefaults();
  const envCoreActive = hasEnvironmentalCore(organization?.activeModules || []);

  const storageKey = `agae_sst_hygiene_318_319_v1_${organization?.nit || 'default'}`;

  const [activeSection, setActiveSection] = useState<HygieneSectionKey>(initialSection);
  const [records, setRecords] = useState<HygieneVerificationRecord[]>([]);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isEnvUpsellModalOpen, setIsEnvUpsellModalOpen] = useState(false);

  // Cargar registros desde localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sanitized = parsed.map((r: any) => ({
            ...r,
            checklist: Array.isArray(r.checklist) ? r.checklist : [],
            evidences: Array.isArray(r.evidences) ? r.evidences : [],
            correctiveActions: Array.isArray(r.correctiveActions) ? r.correctiveActions : []
          }));
          setRecords(sanitized);
          return;
        }
      }
    } catch {
      // ignore
    }
    if (!isCleanClientEnvironment) {
      const defaultSite = organization?.sites?.[0]?.name || 'Sede Principal';
      const defaultResp = defaultSstLeader || 'Responsable del SG-SST';
      const initial = createSampleHygieneRecords(defaultSite, defaultResp);
      setRecords(initial);
    } else {
      setRecords([]);
    }
  }, [storageKey, isCleanClientEnvironment, organization?.sites, defaultSstLeader]);

  const saveRecords = (nextRecords: HygieneVerificationRecord[]) => {
    setRecords(nextRecords);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextRecords));
    } catch {
      // ignore
    }
  };

  // --- Estado para formulario de Nueva Verificación ---
  const [formSection, setFormSection] = useState<HygieneSectionKey>(activeSection);
  const [formTitle, setFormTitle] = useState('');
  const [formSite, setFormSite] = useState(organization.sites?.[0]?.name || 'Sede Principal');
  const [formArea, setFormArea] = useState('Planta de Producción y Áreas Comunes');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formNextDate, setFormNextDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [formResponsible, setFormResponsible] = useState(defaultSstLeader || '');
  const [formChecklist, setFormChecklist] = useState<HygieneChecklistItem[]>([]);
  const [newCustomCriterion, setNewCustomCriterion] = useState('');
  const [formFindings, setFormFindings] = useState('');
  const [formEvidences, setFormEvidences] = useState<HygienePhotoEvidence[]>([]);
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [formActionDesc, setFormActionDesc] = useState('');
  const [formActionDueDate, setFormActionDueDate] = useState('');
  const [formSendToAcpm, setFormSendToAcpm] = useState(true);
  const [patLinkConfig, setPatLinkConfig] = useState(() =>
    createInitialPatLinkConfig({
      enabled: true,
      periodicity: 'MENSUAL',
      targetGoal: '100% de verificaciones higiénicas ejecutadas con soporte'
    })
  );

  // --- Estado para agregar Acción Correctiva o Evidencia a un registro existente ---
  const [newActionText, setNewActionText] = useState('');
  const [newActionResp, setNewActionResp] = useState(defaultSstLeader || '');
  const [newActionDue, setNewActionDue] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().slice(0, 10);
  });
  const [newActionSendAcpm, setNewActionSendAcpm] = useState(true);

  const openNewVerificationModal = (sec: HygieneSectionKey) => {
    setFormSection(sec);
    const meta = SECTION_META[sec];
    setFormTitle(
      sec === 'WATER'
        ? 'Verificación de Disponibilidad y Condiciones de Suministro de Agua Potable'
        : sec === 'SANITARY'
        ? 'Verificación de Disponibilidad, Limpieza y Condiciones de Servicios Sanitarios'
        : 'Verificación de Recipientes, Almacenamiento Temporal y Limpieza de Residuos'
    );
    setFormSite(organization.sites?.[0]?.name || 'Sede Principal');
    setFormArea(
      sec === 'WATER'
        ? 'Puntos de Hidratación / Dispensadores y Tanques'
        : sec === 'SANITARY'
        ? 'Baterías Sanitarias, Lavamanos y Vestieres'
        : 'Puestos de Trabajo, Puntos Ecológicos y Acopio Temporal'
    );
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormResponsible(defaultSstLeader || 'Responsable SG-SST');
    setFormChecklist(
      DEFAULT_CHECKLIST_TEMPLATES[sec].map((item) => ({
        ...item,
        status: 'CUMPLE',
        findingNote: ''
      }))
    );
    setFormFindings('');
    setFormEvidences([]);
    setEvidenceCaption('');
    setFormActionDesc('');
    const due = new Date();
    due.setDate(due.getDate() + 15);
    setFormActionDueDate(due.toISOString().slice(0, 10));
    setFormSendToAcpm(true);
    setPatLinkConfig(
      createInitialPatLinkConfig({
        enabled: true,
        periodicity: 'MENSUAL',
        targetGoal: `100% de verificaciones de ${meta.shortTitle} (${meta.standardCode}) ejecutadas`
      })
    );
    setIsNewModalOpen(true);
  };

  // Filtrar registros por sección activa
  const sectionRecords = useMemo(
    () => records.filter((r) => r.section === activeSection),
    [records, activeSection]
  );

  const selectedRecord = useMemo(
    () => sectionRecords.find((r) => r.id === selectedRecordId) || sectionRecords[0] || null,
    [sectionRecords, selectedRecordId]
  );

  // KPIs globales de las 3 secciones
  const kpis = useMemo(() => {
    const waterCount = (records || []).filter((r) => r.section === 'WATER').length;
    const sanitaryCount = (records || []).filter((r) => r.section === 'SANITARY').length;
    const wasteCount = (records || []).filter((r) => r.section === 'WASTE').length;
    const openActions = (records || []).reduce(
      (acc, r) => acc + (r.correctiveActions || []).filter((a) => a.status !== 'CERRADA').length,
      0
    );
    const totalEvidences = (records || []).reduce((acc, r) => acc + (r.evidences || []).length, 0);
    return { waterCount, sanitaryCount, wasteCount, openActions, totalEvidences };
  }, [records]);

  const handleUploadEvidenceInForm = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const newEvId = `ev-${Date.now()}`;
    const caption = evidenceCaption.trim() || `Evidencia fotográfica / documental: ${file.name}`;
    if (file.type.startsWith('image/') && file.size <= 3 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        setFormEvidences((prev) => [
          ...prev,
          {
            id: newEvId,
            fileName: file.name,
            dataUrl: String(reader.result || ''),
            caption,
            uploadedAt: new Date().toISOString().slice(0, 10)
          }
        ]);
      };
      reader.readAsDataURL(file);
    } else {
      setFormEvidences((prev) => [
        ...prev,
        {
          id: newEvId,
          fileName: file.name,
          caption,
          uploadedAt: new Date().toISOString().slice(0, 10)
        }
      ]);
    }
    setEvidenceCaption('');
    e.target.value = '';
  };

  const handleAddCustomCriterionToForm = () => {
    if (!newCustomCriterion.trim()) return;
    setFormChecklist((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        criterion: newCustomCriterion.trim(),
        detail: 'Criterio específico adicionado por el profesional SST.',
        status: 'CUMPLE',
        findingNote: ''
      }
    ]);
    setNewCustomCriterion('');
  };

  const handleSaveNewVerification = (e: React.FormEvent) => {
    e.preventDefault();
    const prefix =
      formSection === 'WATER' ? 'HIG-AGUA' : formSection === 'SANITARY' ? 'HIG-SAN' : 'HIG-RES';
    const countForSec = records.filter((r) => r.section === formSection).length + 1;
    const code = `${prefix}-2026-${String(countForSec).padStart(3, '0')}`;

    const failedItems = formChecklist.filter((i) => i.status === 'HALLAZGO');
    const hasFindings = failedItems.length > 0 || Boolean(formFindings.trim());

    const newActions: HygieneCorrectiveAction[] = [];
    if (hasFindings && formActionDesc.trim()) {
      let acpmRef: string | undefined;
      if (formSendToAcpm) {
        const findingTitle = `Hallazgo Higiene y Saneamiento (${SECTION_META[formSection].standardCode} - ${SECTION_META[formSection].shortTitle}): ${
          failedItems[0]?.criterion || formTitle
        }`;
        const createdId = addFinding(
          {
            title: findingTitle,
            originModule: 'SST',
            originType: 'INSPECTION',
            originDetail: `Higiene y Saneamiento ${SECTION_META[formSection].standardCode} (${code})`,
            siteName: formSite,
            processName: formArea,
            description:
              formFindings.trim() ||
              failedItems.map((f) => `${f.criterion}: ${f.findingNote || 'No cumple'}`).join(' | '),
            legalCriterion: SECTION_META[formSection].legalRef,
            severity: 'MAYOR',
            status: 'EN_ACPM',
            treatmentType: 'CREAR_ACPM',
            reportedBy: formResponsible || 'Responsable SG-SST'
          },
          true
        );
        acpmRef = createdId ? `ACPM-${createdId.slice(-4).toUpperCase()}` : 'ACPM-VINCULADA';
      }

      newActions.push({
        id: `ca-${Date.now()}`,
        description: formActionDesc.trim(),
        findingReference:
          failedItems.map((f) => f.criterion).join(', ') || 'Hallazgo general en verificación',
        responsible: formResponsible || 'Responsable SG-SST',
        dueDate: formActionDueDate || formNextDate,
        status: 'ABIERTA',
        linkedAcpmCode: acpmRef
      });
    }

    let linkedPatId: string | undefined;
    if (patLinkConfig.enabled && linkModuleActivityToAnnualPlan) {
      const stdCode = SECTION_META[formSection].standardCode;
      const res = linkModuleActivityToAnnualPlan({
        config: {
          ...patLinkConfig,
          startDate: formDate || patLinkConfig.startDate,
          responsibleName: patLinkConfig.responsibleName || formResponsible || 'Responsable SG-SST'
        },
        title: formTitle,
        description: `Verificación de ${SECTION_META[formSection].shortTitle} en ${formArea} (${formSite}).`,
        objective: SECTION_META[formSection].subtitle,
        category: 'MEDICINA_SALUD_PREVENCION',
        legalBasis: SECTION_META[formSection].legalRef,
        expectedEvidences: 'Lista de verificación diligenciada y registro fotográfico.',
        originRecordId: code,
        originRecordCode: code,
        linkedModule: {
          code: 'HEALTH',
          label: `Higiene y Saneamiento (${stdCode})`
        }
      });
      if (res?.id) {
        linkedPatId = res.id;
        if (formEvidences.length > 0 && !hasFindings && syncModuleExecutionToAnnualPlan) {
          syncModuleExecutionToAnnualPlan({
            originId: code,
            originCode: code,
            category: 'MEDICINA_SALUD_PREVENCION',
            moduleCode: 'HEALTH',
            executionDate: formDate,
            responsibleName: formResponsible || 'Responsable SG-SST',
            evidenceFileName: formEvidences[0]?.fileName || `Lista de verificación ${code}`,
            description: `Verificación ${code} ejecutada conforme en ${formArea}.`
          });
        }
      }
    }

    const newRecord: HygieneVerificationRecord = {
      id: `hyg-ver-${Date.now()}`,
      code,
      section: formSection,
      title: formTitle.trim() || `Verificación de ${SECTION_META[formSection].shortTitle}`,
      siteName: formSite,
      areaName: formArea,
      verificationDate: formDate,
      nextScheduledDate: formNextDate,
      responsible: formResponsible || 'Responsable SG-SST',
      overallStatus:
        newActions.length > 0
          ? 'ACCION_EN_CURSO'
          : hasFindings
          ? 'CON_HALLAZGOS'
          : 'CONFORME',
      checklist: formChecklist,
      generalFindings:
        formFindings.trim() ||
        (hasFindings
          ? `Se identificaron ${failedItems.length} criterio(s) con hallazgo para seguimiento.`
          : 'Condiciones higiénicas y de saneamiento verificadas conformes.'),
      evidences: formEvidences,
      correctiveActions: newActions,
      linkedPatActivityId: linkedPatId
    };

    const next = [newRecord, ...records];
    saveRecords(next);
    setActiveSection(formSection);
    setSelectedRecordId(newRecord.id);
    setIsNewModalOpen(false);

    // Actualizar estado del estándar correspondiente (3.1.8 o 3.1.9)
    const targetStandard = SECTION_META[formSection].standardCode;
    updateStandardStatus(targetStandard, 'CUMPLE');

    showNotification(
      `Verificación ${code} guardada en ${SECTION_META[formSection].shortTitle} (Estándar ${targetStandard}).`,
      'success'
    );
  };

  // Actualizar estado de un ítem del checklist en el registro seleccionado
  const handleToggleChecklistStatus = (itemId: string, nextStatus: ChecklistItemStatus) => {
    if (!selectedRecord) return;
    const safeChecklist = selectedRecord.checklist || [];
    const safeActions = selectedRecord.correctiveActions || [];
    const updatedChecklist = safeChecklist.map((item) =>
      item.id === itemId ? { ...item, status: nextStatus } : item
    );
    const hasFailed = updatedChecklist.some((i) => i.status === 'HALLAZGO');
    const hasOpenActions = safeActions.some((a) => a.status !== 'CERRADA');

    const updatedRecord: HygieneVerificationRecord = {
      ...selectedRecord,
      checklist: updatedChecklist,
      overallStatus: hasOpenActions
        ? 'ACCION_EN_CURSO'
        : hasFailed
        ? 'CON_HALLAZGOS'
        : 'CONFORME'
    };

    saveRecords(records.map((r) => (r.id === selectedRecord.id ? updatedRecord : r)));
  };

  // Agregar evidencia fotográfica/documental a un registro existente
  const handleAddEvidenceToSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedRecord) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const newEvId = `ev-${Date.now()}`;
    const finalize = (dataUrl?: string) => {
      const newEv: HygienePhotoEvidence = {
        id: newEvId,
        fileName: file.name,
        dataUrl,
        caption: `Evidencia adjunta (${file.name})`,
        uploadedAt: new Date().toISOString().slice(0, 10)
      };
      const updated: HygieneVerificationRecord = {
        ...selectedRecord,
        evidences: [...(selectedRecord.evidences || []), newEv]
      };
      saveRecords(records.map((r) => (r.id === selectedRecord.id ? updated : r)));

      if (selectedRecord.linkedPatActivityId && syncModuleExecutionToAnnualPlan) {
        syncModuleExecutionToAnnualPlan({
          originId: selectedRecord.code,
          originCode: selectedRecord.code,
          category: 'MEDICINA_SALUD_PREVENCION',
          moduleCode: 'HEALTH',
          executionDate: new Date().toISOString().slice(0, 10),
          responsibleName: selectedRecord.responsible,
          evidenceFileName: file.name,
          evidenceUrl: dataUrl,
          description: `Evidencia fotográfica/documental anexada en ${selectedRecord.code}.`
        });
      }
      showNotification(`Evidencia "${file.name}" adjuntada al registro ${selectedRecord.code}.`, 'success');
    };

    if (file.type.startsWith('image/') && file.size <= 3 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => finalize(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      finalize(undefined);
    }
    e.target.value = '';
  };

  // Agregar acción correctiva al registro seleccionado
  const handleAddCorrectiveActionToSelected = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord || !newActionText.trim()) return;

    const failedItems = (selectedRecord.checklist || []).filter((i) => i.status === 'HALLAZGO');
    let acpmCode: string | undefined;

    if (newActionSendAcpm) {
      const meta = SECTION_META[selectedRecord.section];
      const findingId = addFinding(
        {
          title: `Hallazgo ${meta.shortTitle} (${meta.standardCode}): ${newActionText.trim().slice(0, 70)}`,
          originModule: 'SST',
          originType: 'INSPECTION',
          originDetail: `${selectedRecord.code} - ${selectedRecord.areaName}`,
          siteName: selectedRecord.siteName,
          processName: selectedRecord.areaName,
          description: newActionText.trim(),
          legalCriterion: meta.legalRef,
          severity: 'MAYOR',
          status: 'EN_ACPM',
          treatmentType: 'CREAR_ACPM',
          reportedBy: newActionResp || selectedRecord.responsible
        },
        true
      );
      acpmCode = findingId ? `ACPM-${findingId.slice(-4).toUpperCase()}` : 'ACPM-ACTIVA';
    }

    const action: HygieneCorrectiveAction = {
      id: `ca-${Date.now()}`,
      description: newActionText.trim(),
      findingReference:
        failedItems.map((f) => f.criterion).join(', ') || 'Seguimiento de condición higiénica',
      responsible: newActionResp || selectedRecord.responsible,
      dueDate: newActionDue,
      status: 'ABIERTA',
      linkedAcpmCode: acpmCode
    };

    const updated: HygieneVerificationRecord = {
      ...selectedRecord,
      overallStatus: 'ACCION_EN_CURSO',
      correctiveActions: [...(selectedRecord.correctiveActions || []), action]
    };

    saveRecords(records.map((r) => (r.id === selectedRecord.id ? updated : r)));
    setNewActionText('');
    showNotification(
      newActionSendAcpm
        ? 'Acción correctiva registrada y sincronizada con el módulo central ACPM.'
        : 'Acción correctiva agregada al seguimiento de higiene y saneamiento.',
      'success'
    );
  };

  // Cambiar estado de una acción correctiva
  const handleUpdateActionStatus = (
    actionId: string,
    nextStatus: HygieneCorrectiveAction['status']
  ) => {
    if (!selectedRecord) return;
    const safeActions = selectedRecord.correctiveActions || [];
    const safeChecklist = selectedRecord.checklist || [];
    const updatedActions = safeActions.map((a) =>
      a.id === actionId
        ? {
            ...a,
            status: nextStatus,
            closedAt: nextStatus === 'CERRADA' ? new Date().toISOString().slice(0, 10) : undefined
          }
        : a
    );
    const anyOpen = updatedActions.some((a) => a.status !== 'CERRADA');
    const anyFailed = safeChecklist.some((i) => i.status === 'HALLAZGO');

    const updatedRecord: HygieneVerificationRecord = {
      ...selectedRecord,
      correctiveActions: updatedActions,
      overallStatus: anyOpen ? 'ACCION_EN_CURSO' : anyFailed ? 'CON_HALLAZGOS' : 'CONFORME'
    };

    saveRecords(records.map((r) => (r.id === selectedRecord.id ? updatedRecord : r)));
    if (nextStatus === 'CERRADA') {
      showNotification('Acción correctiva marcada como CERRADA.', 'success');
    }
  };

  // Imprimir reporte PDF oficial de Higiene y Saneamiento Laboral (3.1.8 y 3.1.9)
  const handlePrintPdfReport = () => {
    const win = window.open('', '_blank', 'width=1050,height=800');
    if (!win) {
      showNotification('Habilite las ventanas emergentes para exportar el PDF.', 'warning');
      return;
    }

    const rowsHtml = records
      .map((rec) => {
        const meta = SECTION_META[rec.section];
        const cumpleCount = rec.checklist.filter((c) => c.status === 'CUMPLE').length;
        const hallazgoCount = rec.checklist.filter((c) => c.status === 'HALLAZGO').length;
        const checklistRows = rec.checklist
          .map(
            (item) => `
            <tr>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;font-weight:600;">${item.criterion}</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;color:#475569;">${item.detail}</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;color:${
                item.status === 'CUMPLE'
                  ? '#047857'
                  : item.status === 'HALLAZGO'
                  ? '#be123c'
                  : '#64748b'
              };">${item.status}</td>
              <td style="padding:5px 8px;border:1px solid #cbd5e1;">${item.findingNote || 'Conforme'}</td>
            </tr>`
          )
          .join('');

        const actionsRows =
          rec.correctiveActions.length > 0
            ? rec.correctiveActions
                .map(
                  (a) => `
              <tr>
                <td style="padding:5px 8px;border:1px solid #cbd5e1;">${a.description}</td>
                <td style="padding:5px 8px;border:1px solid #cbd5e1;">${a.responsible}</td>
                <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:center;">${a.dueDate}</td>
                <td style="padding:5px 8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">${a.status}${
                    a.linkedAcpmCode ? ` (${a.linkedAcpmCode})` : ''
                  }</td>
              </tr>`
                )
                .join('')
            : `<tr><td colspan="4" style="padding:6px 8px;border:1px solid #cbd5e1;color:#64748b;text-align:center;">Sin acciones correctivas pendientes</td></tr>`;

        return `
          <div style="margin-bottom:22px;page-break-inside:avoid;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
            <div style="background:#0f172a;color:#fff;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;">
              <div>
                <strong>${rec.code} • ${meta.title} (Estándar ${meta.standardCode})</strong>
                <div style="font-size:11px;color:#cbd5e1;">${rec.title}</div>
              </div>
              <div style="font-size:11px;text-align:right;">
                Fecha: <strong>${rec.verificationDate}</strong> | Próx.: ${rec.nextScheduledDate}<br/>
                Responsable: ${rec.responsible}
              </div>
            </div>
            <div style="padding:10px 12px;background:#f8fafc;font-size:11px;border-bottom:1px solid #cbd5e1;">
              <strong>Sede:</strong> ${rec.siteName} • <strong>Área:</strong> ${rec.areaName} •
              <strong>Criterios conformes:</strong> ${cumpleCount}/${rec.checklist.length} •
              <strong>Hallazgos:</strong> ${hallazgoCount} •
              <strong>Evidencias adjuntas:</strong> ${rec.evidences.length}
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
              <thead>
                <tr style="background:#f1f5f9;">
                  <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;width:28%;">Criterio Verificado</th>
                  <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;width:36%;"> Condición Evaluada</th>
                  <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:center;width:12%;">Estado</th>
                  <th style="padding:6px 8px;border:1px solid #cbd5e1;text-align:left;width:24%;">Observación / Hallazgo</th>
                </tr>
              </thead>
              <tbody>${checklistRows}</tbody>
            </table>
            <div style="padding:8px 12px;font-size:11px;background:#fff;">
              <strong>Hallazgos y observaciones generales:</strong> ${rec.generalFindings}
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
              <thead>
                <tr style="background:#fef3c7;">
                  <th style="padding:5px 8px;border:1px solid #cbd5e1;text-align:left;">Seguimiento de Acciones Correctivas</th>
                  <th style="padding:5px 8px;border:1px solid #cbd5e1;text-align:left;width:22%;">Responsable</th>
                  <th style="padding:5px 8px;border:1px solid #cbd5e1;text-align:center;width:14%;">Fecha Límite</th>
                  <th style="padding:5px 8px;border:1px solid #cbd5e1;text-align:center;width:18%;">Estado / ACPM</th>
                </tr>
              </thead>
              <tbody>${actionsRows}</tbody>
            </table>
          </div>
        `;
      })
      .join('');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Informe Higiene y Saneamiento Laboral (3.1.8 y 3.1.9) - ${organization.name}</title>
        <style>
          @page { size: letter portrait; margin: 12mm; }
          body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; }
        </style>
      </head>
      <body>
        <div style="border:2px solid #0f172a;border-radius:8px;padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:10px;font-weight:800;color:#0d9488;text-transform:uppercase;">SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)</div>
            <div style="font-size:16px;font-weight:900;">HERRAMIENTA DE HIGIENE Y SANEAMIENTO LABORAL (ESTÁNDARES 3.1.8 Y 3.1.9)</div>
            <div style="font-size:11px;color:#475569;">Agua Potable • Servicios Sanitarios • Manejo Básico de Residuos en el Trabajo</div>
          </div>
          <div style="text-align:right;font-size:11px;">
            <strong>${organization.name}</strong><br/>
            NIT: ${organization.nit}<br/>
            Código: FT-SGSST-HIG-318 • Versión 01
          </div>
        </div>
        ${rowsHtml}
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `);
    win.document.close();
  };

  const currentSectionMeta = SECTION_META[activeSection];

  return (
    <div className="space-y-5">
      {/* ===================================================================== */}
      {/* ENCABEZADO DE LA HERRAMIENTA 3.1.8 y 3.1.9                            */}
      {/* ===================================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {onBackToSst && (
                <button
                  type="button"
                  onClick={onBackToSst}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver a SG-SST</span>
                </button>
              )}
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-black uppercase">
                Estándares 3.1.8 y 3.1.9 • Res. 0312/2019
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                Resolución 2400 de 1979 (Higiene y Saneamiento Industrial)
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
              <Droplets className="w-5 h-5 text-teal-600 shrink-0" />
              <span>Higiene y Saneamiento Básico Laboral (3.1.8 / 3.1.9)</span>
            </h1>
            <p className="text-xs text-slate-600 max-w-3xl">
              Herramienta operativa del SG-SST para verificar condiciones de <strong>agua potable</strong>,{' '}
              <strong>servicios sanitarios</strong> y <strong>manejo básico de residuos en los lugares de trabajo</strong>,
              con listas de chequeo, evidencias fotográficas y seguimiento de acciones correctivas conectadas con Inspecciones, ACPM y Plan Anual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('inspecciones')}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Inspecciones</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('acpm')}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>ACPM ({kpis.openActions})</span>
            </button>
            {onNavigateToAnnualPlan && (
              <button
                type="button"
                onClick={onNavigateToAnnualPlan}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Plan Anual</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintPdfReport}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              <span>Exportar PDF</span>
            </button>
            <button
              type="button"
              onClick={() => openNewVerificationModal(activeSection)}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Verificación ({currentSectionMeta.shortTitle})</span>
            </button>
          </div>
        </div>

        {/* =================================================================== */}
        {/* SELECTOR VISUAL DE LAS 3 SECCIONES PRINCIPALES                      */}
        {/* =================================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* 1. AGUA POTABLE */}
          <button
            type="button"
            onClick={() => {
              setActiveSection('WATER');
              setSelectedRecordId(null);
            }}
            className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              activeSection === 'WATER'
                ? 'border-sky-600 bg-sky-50/70 shadow-sm'
                : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    activeSection === 'WATER' ? 'bg-sky-600 text-white' : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 block">
                    Estándar 3.1.8 • Sección 1
                  </span>
                  <h3 className="text-sm font-black text-slate-900">Agua Potable</h3>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-white border border-sky-200 text-sky-800">
                {kpis.waterCount} reg.
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Verificar disponibilidad permanente, dispensadores, vasos higiénicos y condiciones de suministro.
            </p>
          </button>

          {/* 2. SERVICIOS SANITARIOS */}
          <button
            type="button"
            onClick={() => {
              setActiveSection('SANITARY');
              setSelectedRecordId(null);
            }}
            className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              activeSection === 'SANITARY'
                ? 'border-teal-600 bg-teal-50/70 shadow-sm'
                : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    activeSection === 'SANITARY' ? 'bg-teal-600 text-white' : 'bg-teal-100 text-teal-700'
                  }`}
                >
                  <Bath className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-teal-700 block">
                    Estándar 3.1.8 • Sección 2
                  </span>
                  <h3 className="text-sm font-black text-slate-900">Servicios Sanitarios</h3>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-white border border-teal-200 text-teal-800">
                {kpis.sanitaryCount} reg.
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Verificar disponibilidad, suficiencia, limpieza, desinfección y dotación higiénica en baños y vestieres.
            </p>
          </button>

          {/* 3. MANEJO DE RESIDUOS */}
          <button
            type="button"
            onClick={() => {
              setActiveSection('WASTE');
              setSelectedRecordId(null);
            }}
            className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              activeSection === 'WASTE'
                ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    activeSection === 'WASTE'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 block">
                    Estándar 3.1.9 • Sección 3
                  </span>
                  <h3 className="text-sm font-black text-slate-900">Manejo de Residuos</h3>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-white border border-emerald-200 text-emerald-800">
                {kpis.wasteCount} reg.
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Verificar recipientes, almacenamiento temporal, limpieza y condiciones de disposición en higiene laboral.
            </p>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* BANNER COMERCIAL / ACCESO AL MÓDULO AMBIENTAL (SIN DUPLICACIÓN)       */}
      {/* ===================================================================== */}
      <div
        className={`rounded-2xl border p-4 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          activeSection === 'WASTE'
            ? 'bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 text-white border-emerald-700 shadow-md'
            : 'bg-emerald-50/70 border-emerald-200 text-slate-800'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              activeSection === 'WASTE'
                ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                : 'bg-emerald-600 text-white'
            }`}
          >
            <Leaf className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  activeSection === 'WASTE'
                    ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/30'
                    : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                }`}
              >
                Alcance SG-SST vs. Gestión Ambiental Especializada
              </span>
              {envCoreActive && (
                <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-200 text-[10px] font-bold">
                  ✓ Módulo Ambiental Activo en su Plan
                </span>
              )}
            </div>
            <h3
              className={`text-xs sm:text-sm font-black ${
                activeSection === 'WASTE' ? 'text-white' : 'text-slate-900'
              }`}
            >
              ¿Necesita PGIRS, gestión de RESPEL, RAEE, aprovechamiento, indicadores o programas ambientales?
            </h3>
            <p
              className={`text-[11px] leading-relaxed max-w-3xl ${
                activeSection === 'WASTE' ? 'text-emerald-100' : 'text-slate-600'
              }`}
            >
              En los estándares <strong>3.1.8 y 3.1.9</strong> se verifican únicamente las condiciones básicas de{' '}
              <strong>higiene y saneamiento en los lugares de trabajo</strong>. El pesaje por corrientes, certificados de
              gestores autorizados CAR/SDA, manifiestos <strong>RESPEL</strong>, <strong>RAEE</strong>, metas de aprovechamiento,
              indicadores ambientales y huella de carbono hacen parte exclusiva del <strong>Módulo de Gestión Ambiental AGAE</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsEnvUpsellModalOpen(true)}
            className={`px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeSection === 'WASTE'
                ? 'bg-white/10 hover:bg-white/20 text-white border border-white/25'
                : 'bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ver Funcionalidades Exclusivas Ambiental</span>
          </button>

          {envCoreActive ? (
            <button
              type="button"
              onClick={() => setActiveTab('ambiental')}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span>Ir al Módulo Ambiental</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEnvUpsellModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Activar Módulo Ambiental</span>
            </button>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* CUERPO PRINCIPAL: HISTORIAL DE VERIFICACIONES + DETALLE INTERACTIVO   */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* COLUMNA IZQUIERDA (4 cols): Listado de verificaciones de la sección */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  {currentSectionMeta.legalRef}
                </span>
                <h2 className="text-sm font-black text-slate-900">{currentSectionMeta.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => openNewVerificationModal(activeSection)}
                className={`px-3 py-1.5 rounded-xl text-white font-bold text-xs flex items-center gap-1 cursor-pointer ${currentSectionMeta.buttonBg}`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Verificar</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500">{currentSectionMeta.subtitle}</p>

            {sectionRecords.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-2">
                <ClipboardCheck className="w-7 h-7 text-slate-400 mx-auto" />
                <div className="text-xs font-bold text-slate-700">
                  Sin verificaciones registradas en {currentSectionMeta.shortTitle}
                </div>
                <p className="text-[11px] text-slate-500">
                  Cree la primera lista de verificación con responsable, hallazgos y registro fotográfico.
                </p>
                <button
                  type="button"
                  onClick={() => openNewVerificationModal(activeSection)}
                  className={`mt-1 px-3.5 py-1.5 rounded-xl text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer ${currentSectionMeta.buttonBg}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear Lista de Verificación</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
                {sectionRecords.map((rec) => {
                  const isSelected = selectedRecord?.id === rec.id;
                  const cumpleCount = rec.checklist.filter((c) => c.status === 'CUMPLE').length;
                  const hallazgoCount = rec.checklist.filter((c) => c.status === 'HALLAZGO').length;
                  const openActionsCount = rec.correctiveActions.filter(
                    (a) => a.status !== 'CERRADA'
                  ).length;

                  return (
                    <div
                      key={rec.id}
                      onClick={() => setSelectedRecordId(rec.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50/40 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {rec.code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.overallStatus === 'CONFORME'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rec.overallStatus === 'ACCION_EN_CURSO'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rec.overallStatus === 'CONFORME'
                            ? '✓ Conforme'
                            : rec.overallStatus === 'ACCION_EN_CURSO'
                            ? `En seguimiento (${openActionsCount})`
                            : `${hallazgoCount} Hallazgo(s)`}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-900 line-clamp-2">{rec.title}</div>

                      <div className="text-[11px] text-slate-600 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {rec.siteName} • {rec.areaName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{rec.responsible}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                          <span>Fecha: {rec.verificationDate}</span>
                          <span>
                            {cumpleCount}/{rec.checklist.length} cumple • {rec.evidences.length} foto(s)
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* COLUMNA DERECHA (8 cols): Lista de verificación, Evidencias y Seguimiento */}
        <div className="lg:col-span-8 space-y-4">
          {selectedRecord ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5 shadow-xs">
              {/* Encabezado del registro seleccionado */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-black">
                      {selectedRecord.code}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${currentSectionMeta.colorBadge}`}>
                      {currentSectionMeta.title} (Estándar {currentSectionMeta.standardCode})
                    </span>
                    {selectedRecord.linkedPatActivityId && (
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                        ✓ Vinculada al Plan Anual
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-slate-900">{selectedRecord.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      <strong>Sede / Área:</strong> {selectedRecord.siteName} — {selectedRecord.areaName}
                    </span>
                    <span>
                      <strong>Responsable:</strong> {selectedRecord.responsible}
                    </span>
                    <span>
                      <strong>Fecha:</strong> {selectedRecord.verificationDate}
                    </span>
                    <span>
                      <strong>Próxima verificación:</strong> {selectedRecord.nextScheduledDate}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePrintPdfReport}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimir Acta</span>
                </button>
              </div>

              {/* 1. LISTA DE VERIFICACIÓN INTERACTIVA */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4 text-teal-600" />
                    <span>1. Lista de Verificación ({(selectedRecord.checklist || []).length} criterios)</span>
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Haga clic en el estado para actualizar la evaluación de cada condición
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-600">
                        <th className="py-2.5 px-3">Criterio de Higiene y Saneamiento</th>
                        <th className="py-2.5 px-3 text-center w-48">Evaluación</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {(selectedRecord.checklist || []).map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900">{item.criterion}</div>
                            <div className="text-[11px] text-slate-500">{item.detail}</div>
                            {item.findingNote && (
                              <div className="mt-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1 inline-block">
                                Hallazgo: {item.findingNote}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                              <button
                                type="button"
                                onClick={() => handleToggleChecklistStatus(item.id, 'CUMPLE')}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                                  item.status === 'CUMPLE'
                                    ? 'bg-emerald-600 text-white shadow-2xs'
                                    : 'text-slate-600 hover:bg-white'
                                }`}
                              >
                                Cumple
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleChecklistStatus(item.id, 'HALLAZGO')}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                                  item.status === 'HALLAZGO'
                                    ? 'bg-rose-600 text-white shadow-2xs'
                                    : 'text-slate-600 hover:bg-white'
                                }`}
                              >
                                Hallazgo
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleChecklistStatus(item.id, 'NO_APLICA')}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                                  item.status === 'NO_APLICA'
                                    ? 'bg-slate-700 text-white shadow-2xs'
                                    : 'text-slate-600 hover:bg-white'
                                }`}
                              >
                                N/A
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2. HALLAZGOS Y OBSERVACIONES REGISTRADAS */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-black uppercase text-slate-500 block">
                  2. Hallazgos y Observaciones de la Verificación
                </span>
                <p className="text-xs text-slate-800">{selectedRecord.generalFindings}</p>
              </div>

              {/* 3. EVIDENCIAS FOTOGRÁFICAS Y DOCUMENTALES */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-teal-600" />
                    <span>3. Evidencias Fotográficas y Soportes ({(selectedRecord.evidences || []).length})</span>
                  </h4>
                  <label className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>+ Adjuntar Foto / Evidencia</span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={handleAddEvidenceToSelected}
                    />
                  </label>
                </div>

                {(selectedRecord.evidences || []).length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                    No se han cargado fotografías o soportes en esta verificación.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(selectedRecord.evidences || []).map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start gap-3"
                      >
                        {ev.dataUrl ? (
                          <img
                            src={ev.dataUrl}
                            alt={ev.fileName}
                            className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                            <Camera className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                          <div className="font-bold text-slate-900 truncate">{ev.fileName}</div>
                          <div className="text-[11px] text-slate-600 line-clamp-2">{ev.caption}</div>
                          <div className="text-[10px] text-slate-400">Cargado: {ev.uploadedAt}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. SEGUIMIENTO DE ACCIONES CORRECTIVAS (CONECTADO CON ACPM) */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-amber-600" />
                    <span>
                      4. Seguimiento de Acciones Correctivas ({(selectedRecord.correctiveActions || []).length})
                    </span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setActiveTab('acpm')}
                    className="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ver matriz central ACPM</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {(selectedRecord.correctiveActions || []).length > 0 && (
                  <div className="space-y-2">
                    {(selectedRecord.correctiveActions || []).map((act) => (
                      <div
                        key={act.id}
                        className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{act.description}</span>
                            {act.linkedAcpmCode && (
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                Sincronizada: {act.linkedAcpmCode}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            <strong>Origen:</strong> {act.findingReference} •{' '}
                            <strong>Responsable:</strong> {act.responsible} •{' '}
                            <strong>Fecha límite:</strong> {act.dueDate}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={act.status}
                            onChange={(e) =>
                              handleUpdateActionStatus(
                                act.id,
                                e.target.value as HygieneCorrectiveAction['status']
                              )
                            }
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                              act.status === 'CERRADA'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : act.status === 'EN_PROCESO'
                                ? 'bg-blue-50 text-blue-800 border-blue-300'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                          >
                            <option value="ABIERTA">Abierta</option>
                            <option value="EN_PROCESO">En proceso</option>
                            <option value="CERRADA">Cerrada / Cumplida</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Formulario rápido para registrar nueva acción correctiva desde el detalle */}
                <form
                  onSubmit={handleAddCorrectiveActionToSelected}
                  className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2.5 text-xs"
                >
                  <div className="font-bold text-amber-950 flex items-center justify-between">
                    <span>Registrar Acción Correctiva / Mejora de Higiene y Saneamiento</span>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newActionSendAcpm}
                        onChange={(e) => setNewActionSendAcpm(e.target.checked)}
                        className="rounded text-teal-600"
                      />
                      <span>Sincronizar automáticamente con ACPM</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newActionText}
                      onChange={(e) => setNewActionText(e.target.value)}
                      placeholder="Describa la acción correctiva (ej. reposición de dispensador, lavado de tanque, dotación de canecas)..."
                      className="sm:col-span-5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5"
                    />
                    <div className="sm:col-span-3">
                      <MasterWorkerDropdown
                        value={newActionResp}
                        onChange={setNewActionResp}
                        valueFormat="NAME_ONLY"
                      />
                    </div>
                    <input
                      type="date"
                      value={newActionDue}
                      onChange={(e) => setNewActionDue(e.target.value)}
                      className="sm:col-span-2 rounded-lg border border-amber-300 bg-white px-2 py-1.5"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                    >
                      + Agregar
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODAL: NUEVA LISTA DE VERIFICACIÓN (AGUA, SANITARIOS O RESIDUOS)      */}
      {/* ===================================================================== */}
      {isNewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-300 block">
                  {SECTION_META[formSection].legalRef}
                </span>
                <h2 className="text-sm sm:text-base font-black">
                  Nueva Verificación — {SECTION_META[formSection].title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsNewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewVerification} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Selector de Sección */}
              <div className="grid grid-cols-3 gap-2">
                {(['WATER', 'SANITARY', 'WASTE'] as HygieneSectionKey[]).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setFormSection(sec);
                      setFormChecklist(
                        DEFAULT_CHECKLIST_TEMPLATES[sec].map((i) => ({
                          ...i,
                          status: 'CUMPLE',
                          findingNote: ''
                        }))
                      );
                    }}
                    className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer transition-all ${
                      formSection === sec
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {SECTION_META[sec].title}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Título de la verificación *</label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sede *</label>
                  <input
                    type="text"
                    required
                    value={formSite}
                    onChange={(e) => setFormSite(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área / Lugar verificado *</label>
                  <input
                    type="text"
                    required
                    value={formArea}
                    onChange={(e) => setFormArea(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fecha de verificación *</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Próxima verificación programada</label>
                  <input
                    type="date"
                    value={formNextDate}
                    onChange={(e) => setFormNextDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Responsable de la verificación *</label>
                  <MasterWorkerDropdown
                    value={formResponsible}
                    onChange={setFormResponsible}
                    valueFormat="NAME_ONLY"
                  />
                </div>
              </div>

              {/* Lista de verificación */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-black text-slate-800 uppercase text-[11px]">
                    Lista de Verificación — {SECTION_META[formSection].shortTitle}
                  </label>
                </div>
                <div className="rounded-xl border border-slate-200 divide-y divide-slate-200">
                  {formChecklist.map((item, idx) => (
                    <div key={item.id} className="p-3 space-y-2 bg-white">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">
                            {idx + 1}. {item.criterion}
                          </div>
                          <div className="text-[11px] text-slate-500">{item.detail}</div>
                        </div>
                        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
                          {(['CUMPLE', 'HALLAZGO', 'NO_APLICA'] as ChecklistItemStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setFormChecklist((prev) =>
                                  prev.map((it) => (it.id === item.id ? { ...it, status: st } : it))
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                                item.status === st
                                  ? st === 'CUMPLE'
                                    ? 'bg-emerald-600 text-white'
                                    : st === 'HALLAZGO'
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-slate-700 text-white'
                                  : 'text-slate-600 hover:bg-white'
                              }`}
                            >
                              {st === 'CUMPLE' ? 'Cumple' : st === 'HALLAZGO' ? 'Hallazgo' : 'N/A'}
                            </button>
                          ))}
                        </div>
                      </div>
                      {item.status === 'HALLAZGO' && (
                        <input
                          type="text"
                          value={item.findingNote || ''}
                          onChange={(e) =>
                            setFormChecklist((prev) =>
                              prev.map((it) =>
                                it.id === item.id ? { ...it, findingNote: e.target.value } : it
                              )
                            )
                          }
                          placeholder="Describa el hallazgo específico detectado en este ítem..."
                          className="w-full rounded-lg border border-rose-300 bg-rose-50/40 p-2 text-xs"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Agregar criterio adicional */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCustomCriterion}
                    onChange={(e) => setNewCustomCriterion(e.target.value)}
                    placeholder="Agregar criterio adicional a la lista de verificación (opcional)..."
                    className="flex-1 rounded-xl border border-slate-300 p-2"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomCriterionToForm}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                  >
                    + Agregar Criterio
                  </button>
                </div>
              </div>

              {/* Hallazgos generales y Evidencias fotográficas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hallazgos / Observaciones generales
                  </label>
                  <textarea
                    rows={3}
                    value={formFindings}
                    onChange={(e) => setFormFindings(e.target.value)}
                    placeholder="Registre observaciones o hallazgos sobre condiciones higiénicas..."
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-slate-700">
                    Evidencias Fotográficas / Documentales ({formEvidences.length})
                  </label>
                  <input
                    type="text"
                    value={evidenceCaption}
                    onChange={(e) => setEvidenceCaption(e.target.value)}
                    placeholder="Descripción corta de la foto (ej. Dispensador planta)..."
                    className="w-full rounded-xl border border-slate-300 p-2"
                  />
                  <label className="px-3 py-2 rounded-xl border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold flex items-center justify-between cursor-pointer">
                    <span>Subir fotografía o soporte PDF...</span>
                    <Camera className="w-4 h-4 text-teal-700" />
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={handleUploadEvidenceInForm}
                    />
                  </label>
                  {formEvidences.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {formEvidences.map((ev) => (
                        <span
                          key={ev.id}
                          className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-semibold"
                        >
                          ✓ {ev.fileName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Acción Correctiva inicial si hay hallazgos */}
              <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-950">
                    Seguimiento de Acción Correctiva (si se identificaron hallazgos)
                  </span>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSendToAcpm}
                      onChange={(e) => setFormSendToAcpm(e.target.checked)}
                      className="rounded text-teal-600"
                    />
                    <span>Derivar automáticamente a ACPM</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={formActionDesc}
                    onChange={(e) => setFormActionDesc(e.target.value)}
                    placeholder="Acción correctiva a ejecutar..."
                    className="sm:col-span-2 rounded-lg border border-amber-300 bg-white p-2"
                  />
                  <input
                    type="date"
                    value={formActionDueDate}
                    onChange={(e) => setFormActionDueDate(e.target.value)}
                    className="rounded-lg border border-amber-300 bg-white p-2"
                  />
                </div>
              </div>

              {/* Integración con Plan Anual de Trabajo */}
              <LinkToAnnualPlanWidget
                defaultCategory="MEDICINA_SALUD_PREVENCION"
                activityTitle={formTitle}
                defaultStartDate={formDate}
                defaultResponsible={formResponsible}
                value={patLinkConfig}
                onChange={setPatLinkConfig}
              />

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Guardar Verificación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL COMERCIAL: FUNCIONALIDADES EXCLUSIVAS DEL MÓDULO AMBIENTAL      */}
      {/* ===================================================================== */}
      {isEnvUpsellModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-emerald-200 overflow-hidden">
            <div className="p-6 bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-[10px] font-black uppercase">
                  Módulo Especializado AGAE • Gestión Ambiental e ISO 14001
                </span>
                <h2 className="text-lg font-black flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-emerald-300" />
                  <span>Sistema de Gestión Ambiental y PGIRS Integral</span>
                </h2>
                <p className="text-xs text-emerald-100">
                  Conozca las herramientas exclusivas del Módulo Ambiental para cuando su empresa requiera trazabilidad avanzada más allá de la higiene básica laboral del SG-SST.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEnvUpsellModalOpen(false)}
                className="p-1 rounded-lg text-emerald-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-1">
                  <div className="font-black text-emerald-950 flex items-center gap-1.5">
                    <Recycle className="w-4 h-4 text-emerald-600" />
                    <span>1. PGIRS y Trazabilidad por Corrientes</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Control de pesajes (kg/ton), metas de aprovechamiento, reciclables, ordinarios y orgánicos bajo Resolución 2184.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-1">
                  <div className="font-black text-emerald-950 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-emerald-600" />
                    <span>2. Gestión Integral de RESPEL y RAEE</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Control de residuos peligrosos y aparatos eléctricos/electrónicos, licencias ambientales de gestores CAR/SDA y certificados de disposición final.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-1">
                  <div className="font-black text-emerald-950 flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    <span>3. Indicadores y Programas Ambientales</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Indicadores de generación per cápita, tasa de aprovechamiento, ahorro de agua/energía y Matriz de Aspectos e Impactos Ambientales.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 space-y-1">
                  <div className="font-black text-emerald-950 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-600" />
                    <span>4. Calculadora de Huella de Carbono</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Cálculo de emisiones GEI Alcances 1, 2 y 3 con factores UPME/FECOC e informe ejecutivo en PDF.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                <strong>Arquitectura sin duplicidades:</strong> El módulo 3.1.8 / 3.1.9 del SG-SST conserva las listas de chequeo de agua potable, baños y orden/aseo de recipientes laborales, mientras que el Módulo Ambiental centraliza el PGIRS y los reportes ante autoridades ambientales.
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEnvUpsellModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Cerrar
                </button>
                {envCoreActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEnvUpsellModalOpen(false);
                      setActiveTab('ambiental');
                    }}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Abrir Módulo Ambiental Ahora</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEnvUpsellModalOpen(false);
                        setActiveTab('ambiental');
                      }}
                      className="px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold cursor-pointer"
                    >
                      Explorar Vista Ambiental
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEnvUpsellModalOpen(false);
                        openUpsell(
                          'Activa el Módulo de Gestión Ambiental (PGIRS, RESPEL, RAEE, Aprovechamiento, Indicadores y Programas Ambientales) en tu plan AGAE.'
                        );
                      }}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Solicitar Activación Comercial</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

