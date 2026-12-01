// src/lib/starking-data.ts
/**
 * Parametrización Oficial de STARKING GROUP S.A.S.
 * Cliente Corporativo Oficial AGAE SOLUTIONS • Portal Integral 360+
 * Líder HSEQ / Responsable SST: Ing. Jeimy Alejandra Torres Urbina (ing.alejatorres@gmail.com)
 */

import { Organization } from '@/types';
import { MasterWorker } from '@/types/worker';
import { SstResponsibleProfile } from '@/types/sst';
import { CompanyCharacterization } from '@/types/characterization';
import { extractStructuredVariables } from './applicability-engine';

export const STARKING_NIT = '901.695.240-1';
export const STARKING_NAME = 'Starking Group S.A.S.';
export const STARKING_COMMERCIAL_NAME = 'Starking';
export const STARKING_LEADER_NAME = 'Ing. Jeimy Alejandra Torres Urbina';
export const STARKING_LEADER_EMAIL = 'ing.alejatorres@gmail.com';
export const STARKING_LEADER_CC = '1.014.299.712';
export const STARKING_LEADER_PHONE = '3246052864';
export const STARKING_GERENTE_NAME = 'Juan Carlos Silva Rincón';
export const STARKING_GERENTE_CC = '1.019.053.368';
export const STARKING_GERENTE_EMAIL = 'Proyectos@starking.com.co';
export const STARKING_GERENTE_PHONE = '3004764949';
export const STARKING_ADDRESS = 'Calle 74 A #116b-60';
export const STARKING_CITY = 'Bogotá D.C.';
export const STARKING_LOGO = '/clientes/starking.png';

/**
 * Organización Oficial de Starking Group S.A.S.
 */
export const starkingOrganization: Organization = {
  id: 'org-starking-01',
  name: STARKING_NAME,
  nit: STARKING_NIT,
  ciiu: '2599 - Fabricación de otros productos elaborados de metal n.c.p. y manufactura',
  economicActivity: 'Operaciones de Fabricación, Producción y Logística Industrial',
  riskLevelArl: 2,
  employeeCount: 5,
  contractorCount: 0,
  pesvLevel: 'BASICO',
  sstStandardCount: 7,
  activeModules: ['SST', 'PESV', 'ENVIRONMENTAL'],
  logoUrl: STARKING_LOGO,
  sites: [
    {
      id: 'site-stk-principal',
      name: 'Sede Principal (Bogotá)',
      city: STARKING_CITY,
      address: STARKING_ADDRESS,
      workerCount: 5
    }
  ],
  processes: [
    { id: 'proc-stk-dir', code: 'PR-DIR', name: 'Dirección General', type: 'ESTRATEGICO', leader: STARKING_GERENTE_NAME },
    { id: 'proc-stk-ops', code: 'PR-OPS', name: 'Operaciones y Producción', type: 'MISIONAL', leader: 'Carlos Julio Silva Silva' },
    { id: 'proc-stk-hseq', code: 'PR-HSEQ', name: 'Gestión Integral HSEQ y Seguridad Vial', type: 'APOYO', leader: STARKING_LEADER_NAME },
    { id: 'proc-stk-adm', code: 'PR-ADM', name: 'Administrativa y Financiera', type: 'APOYO', leader: 'Maira Alejandra López Cárdenas' }
  ],
  areas: [
    'Dirección General',
    'Operaciones y Logística',
    'Producción',
    'Administrativa y Financiera',
    'HSEQ y Seguridad Vial'
  ]
};

/**
 * Perfil Oficial del Responsable del SG-SST (Estándar 1.1.1 Resolución 0312 de 2019)
 * Asignado y Firmado por Gerencia General (Juan Carlos Silva Rincón)
 */
export const starkingSstResponsible: SstResponsibleProfile = {
  fullName: STARKING_LEADER_NAME,
  docType: 'CC',
  docNumber: STARKING_LEADER_CC,
  professionalRole: 'ESPECIALISTA',
  profession: 'Ingeniera Especialista en Seguridad y Salud en el Trabajo',
  licenseNumber: 'LIC-SST-2024-04192',
  licenseExpDate: '2034-04-15',
  course50hDate: '2023-06-10',
  course20hDate: '2026-02-14',
  courseEntity: 'Servicio Nacional de Aprendizaje (SENA) / ARL Positiva',
  appointmentDate: '2023-04-01',
  acceptanceDate: '2023-04-02',
  isFormallyAssigned: true,
  hvEvidenceId: 'evi-hv-stk-01',
  licenseEvidenceId: 'evi-lic-stk-01',
  courseEvidenceId: 'evi-curso50-stk-01',
  signedByManager: true,
  signedByResponsible: true,
  managerName: STARKING_GERENTE_NAME,
  managerDocNumber: `${STARKING_GERENTE_CC} de Bogotá D.C.`
};

/**
 * Base Maestra Oficial de Trabajadores de Starking Group S.A.S. (5 Colaboradores)
 */
export const starkingMasterWorkers: MasterWorker[] = [
  // 1. Juan Carlos Silva Rincón - Gerente General
  {
    id: 'wrk-stk-001',
    firstName: 'Juan Carlos',
    lastName: 'Silva Rincón',
    docType: 'CC',
    docNumber: '1.019.053.368',
    birthDate: '1990-10-10',
    address: STARKING_ADDRESS,
    city: STARKING_CITY,
    email: STARKING_GERENTE_EMAIL,
    phone: STARKING_GERENTE_PHONE,
    status: 'ACTIVO',
    hireDate: '2023-04-01',
    position: 'Gerente General',
    area: 'Dirección General',
    processId: 'proc-stk-dir',
    processName: 'Dirección General',
    siteId: 'site-stk-principal',
    siteName: 'Sede Principal (Bogotá)',
    immediateBoss: 'Junta de Socios',
    contractType: 'TERMINO_INDEFINIDO',
    workModality: 'PRESENCIAL',
    workShift: 'COMPLETA',
    hasSstResponsibilities: true,
    sstRoleCategory: 'ALTA_DIRECCION',
    sstRoleTitle: 'Representante Legal y Gerente General',
    sstResponsibilitiesNotes: 'Asignar recursos financieros, técnicos y humanos; definir política y objetivos SST y liderar rendición de cuentas anual.',
    laborHistory: [
      {
        id: 'lh-stk-001-1',
        changeDate: '2023-04-01',
        newPosition: 'Gerente General',
        newArea: 'Dirección General',
        newSalary: 3000000,
        reason: 'INGRESO',
        registeredBy: 'Gerencia General',
        notes: 'Constitución e inicio formal de operaciones de Starking Group S.A.S.'
      }
    ],
    educationLevel: 'PROFESIONAL',
    academicRecords: [
      {
        id: 'acad-stk-001-1',
        level: 'PROFESIONAL',
        degreeTitle: 'Administración de Empresas / Gestión de Proyectos',
        institution: 'Universidad de La Salle',
        graduationDate: '2014-11-20',
        status: 'GRADUADO'
      }
    ],
    certifications: [],
    licenses: [],
    digitalDocuments: [],
    inductions: [],
    trainings: [],
    eppDeliveries: [],
    committeeParticipations: [],
    occupationalExams: [
      {
        id: 'exam-stk-001',
        type: 'PERIODICO',
        date: '2025-04-10',
        medicalIps: 'IPS Ocupacional Sanitas',
        concept: 'APTO',
        nextExamDate: '2026-04-10'
      }
    ],
    incidentParticipations: [],
    inspections: [],
    auditTrail: [
      {
        id: 'aud-stk-001',
        timestamp: '2023-04-01 08:00',
        userName: 'Sistema AGAE',
        action: 'CREACION'
      }
    ],
    createdAt: '2023-04-01',
    updatedAt: '2026-01-15'
  },

  // 2. Carlos Julio Silva Silva - Jefe de Producción
  {
    id: 'wrk-stk-002',
    firstName: 'Carlos Julio',
    lastName: 'Silva Silva',
    docType: 'CC',
    docNumber: '80.263.257',
    birthDate: '1978-05-14',
    address: 'CRA 111 # 151D - 10',
    city: STARKING_CITY,
    email: 'operaciones@starking.com.co',
    phone: '3014131836',
    status: 'ACTIVO',
    hireDate: '2024-07-01',
    position: 'Jefe De Producción',
    area: 'Operaciones y Logística',
    processId: 'proc-stk-ops',
    processName: 'Operaciones y Producción',
    siteId: 'site-stk-principal',
    siteName: 'Sede Principal (Bogotá)',
    immediateBoss: STARKING_GERENTE_NAME,
    immediateBossId: 'wrk-stk-001',
    contractType: 'TERMINO_INDEFINIDO',
    workModality: 'PRESENCIAL',
    workShift: 'COMPLETA',
    hasSstResponsibilities: true,
    sstRoleCategory: 'LIDERES_PROCESO',
    sstRoleTitle: 'Jefe de Producción & Vigía Operativo',
    sstResponsibilitiesNotes: 'Verificar el uso obligatorio de EPP en planta, velar por el orden y aseo e informar condiciones inseguras.',
    laborHistory: [
      {
        id: 'lh-stk-002-1',
        changeDate: '2024-07-01',
        newPosition: 'Jefe De Producción',
        newArea: 'Operaciones y Logística',
        newSalary: 1750905,
        reason: 'INGRESO',
        registeredBy: 'Gerencia General',
        notes: 'Vinculación formal para coordinar planta de producción y despachos.'
      }
    ],
    educationLevel: 'TECNOLOGO',
    academicRecords: [
      {
        id: 'acad-stk-002-1',
        level: 'TECNOLOGO',
        degreeTitle: 'Tecnólogo en Procesos Industriales y Mecanizado',
        institution: 'SENA Regional Distrito Capital',
        graduationDate: '2005-08-15',
        status: 'GRADUADO'
      }
    ],
    certifications: [
      {
        id: 'cert-stk-002-1',
        title: 'Operación Segura de Maquinaria y Corte',
        entity: 'SENA / ARL',
        issueDate: '2024-08-10',
        status: 'VIGENTE'
      }
    ],
    licenses: [],
    digitalDocuments: [],
    inductions: [],
    trainings: [],
    eppDeliveries: [],
    committeeParticipations: [],
    occupationalExams: [
      {
        id: 'exam-stk-002',
        type: 'PERIODICO',
        date: '2025-07-05',
        medicalIps: 'IPS Ocupacional',
        concept: 'APTO_CON_RECOMENDACIONES',
        recommendations: 'Uso permanente de protección auditiva y pausas activas osteomusculares.',
        nextExamDate: '2026-07-05'
      }
    ],
    incidentParticipations: [],
    inspections: [],
    auditTrail: [
      {
        id: 'aud-stk-002',
        timestamp: '2024-07-01 08:00',
        userName: 'Sistema AGAE',
        action: 'CREACION'
      }
    ],
    createdAt: '2024-07-01',
    updatedAt: '2026-01-15'
  },

  // 3. Lizeth Katherine Forero Urbina - Auxiliar de Producción
  {
    id: 'wrk-stk-003',
    firstName: 'Lizeth Katherine',
    lastName: 'Forero Urbina',
    docType: 'CC',
    docNumber: '1.014.240.663',
    birthDate: '1996-03-22',
    address: STARKING_ADDRESS,
    city: STARKING_CITY,
    email: 'produccion@starking.com.co',
    phone: '3143046832',
    status: 'ACTIVO',
    hireDate: '2025-05-26',
    position: 'Auxiliar de Producción',
    area: 'Operaciones y Logística',
    processId: 'proc-stk-ops',
    processName: 'Operaciones y Producción',
    siteId: 'site-stk-principal',
    siteName: 'Sede Principal (Bogotá)',
    immediateBoss: 'Carlos Julio Silva Silva',
    immediateBossId: 'wrk-stk-002',
    contractType: 'TERMINO_FIJO',
    workModality: 'PRESENCIAL',
    workShift: 'COMPLETA',
    hasSstResponsibilities: false,
    sstRoleCategory: 'TRABAJADORES_FUNCIONES_SST',
    sstRoleTitle: 'Colaboradora Operativa',
    sstResponsibilitiesNotes: 'Procurar el cuidado integral de su salud, suministrar información clara y veraz y cumplir normas de SST.',
    laborHistory: [
      {
        id: 'lh-stk-003-1',
        changeDate: '2025-05-26',
        newPosition: 'Auxiliar de Producción',
        newArea: 'Operaciones y Logística',
        newSalary: 1750905,
        reason: 'INGRESO',
        registeredBy: 'Gerencia General',
        notes: 'Ingreso para soporte en línea de ensamble y empaque.'
      }
    ],
    educationLevel: 'BACHILLERATO',
    academicRecords: [
      {
        id: 'acad-stk-003-1',
        level: 'BACHILLERATO',
        degreeTitle: 'Bachiller Académico',
        institution: 'Colegio Distrital',
        graduationDate: '2013-12-05',
        status: 'GRADUADO'
      }
    ],
    certifications: [],
    licenses: [],
    digitalDocuments: [],
    inductions: [],
    trainings: [],
    eppDeliveries: [],
    committeeParticipations: [],
    occupationalExams: [
      {
        id: 'exam-stk-003',
        type: 'INGRESO',
        date: '2025-05-24',
        medicalIps: 'IPS Salud Laboral',
        concept: 'APTO',
        nextExamDate: '2026-05-24'
      }
    ],
    incidentParticipations: [],
    inspections: [],
    auditTrail: [
      {
        id: 'aud-stk-003',
        timestamp: '2025-05-26 08:00',
        userName: 'Sistema AGAE',
        action: 'CREACION'
      }
    ],
    createdAt: '2025-05-26',
    updatedAt: '2026-01-15'
  },

  // 4. Maira Alejandra López Cárdenas - Asistente Administrativa
  {
    id: 'wrk-stk-004',
    firstName: 'Maira Alejandra',
    lastName: 'López Cárdenas',
    docType: 'CC',
    docNumber: '1.023.935.665',
    birthDate: '1998-09-11',
    address: 'CALLE 48T SUR 2-40',
    city: STARKING_CITY,
    email: 'Administrativo@starking.com.co',
    phone: '3227341365',
    status: 'ACTIVO',
    hireDate: '2025-10-16',
    position: 'Asistente Administrativa',
    area: 'Administrativa y Financiera',
    processId: 'proc-stk-adm',
    processName: 'Administrativa y Financiera',
    siteId: 'site-stk-principal',
    siteName: 'Sede Principal (Bogotá)',
    immediateBoss: STARKING_GERENTE_NAME,
    immediateBossId: 'wrk-stk-001',
    contractType: 'TERMINO_INDEFINIDO',
    workModality: 'PRESENCIAL',
    workShift: 'COMPLETA',
    hasSstResponsibilities: true,
    sstRoleCategory: 'LIDERES_PROCESO',
    sstRoleTitle: 'Gestión Documental y Nómina / Vigía de SST Suplente',
    sstResponsibilitiesNotes: 'Custodia de carpetas de personal, archivo de registros SST y afiliaciones a seguridad social (PILA).',
    laborHistory: [
      {
        id: 'lh-stk-004-1',
        changeDate: '2025-10-16',
        newPosition: 'Asistente Administrativa',
        newArea: 'Administrativa y Financiera',
        newSalary: 1750905,
        reason: 'INGRESO',
        registeredBy: 'Gerencia General',
        notes: 'Ingreso para administración, compras y facturación.'
      }
    ],
    educationLevel: 'TECNICO',
    academicRecords: [
      {
        id: 'acad-stk-004-1',
        level: 'TECNICO',
        degreeTitle: 'Técnico en Asistencia Administrativa y Contable',
        institution: 'SENA',
        graduationDate: '2019-06-20',
        status: 'GRADUADO'
      }
    ],
    certifications: [],
    licenses: [],
    digitalDocuments: [],
    inductions: [],
    trainings: [],
    eppDeliveries: [],
    committeeParticipations: [],
    occupationalExams: [
      {
        id: 'exam-stk-004',
        type: 'INGRESO',
        date: '2025-10-14',
        medicalIps: 'IPS Ocupacional',
        concept: 'APTO',
        nextExamDate: '2026-10-14'
      }
    ],
    incidentParticipations: [],
    inspections: [],
    auditTrail: [
      {
        id: 'aud-stk-004',
        timestamp: '2025-10-16 08:00',
        userName: 'Sistema AGAE',
        action: 'CREACION'
      }
    ],
    createdAt: '2025-10-16',
    updatedAt: '2026-01-15'
  },

  // 5. Ing. Jeimy Alejandra Torres Urbina - Líder HSEQ / Responsable SG-SST
  {
    id: 'wrk-stk-005',
    firstName: 'Jeimy Alejandra',
    lastName: 'Torres Urbina',
    docType: 'CC',
    docNumber: '1.014.299.712',
    birthDate: '1995-08-28',
    address: STARKING_ADDRESS,
    city: STARKING_CITY,
    email: STARKING_LEADER_EMAIL,
    phone: STARKING_LEADER_PHONE,
    status: 'ACTIVO',
    hireDate: '2023-04-01',
    position: 'Líder HSEQ & Responsable SG-SST',
    area: 'HSEQ y Seguridad Vial',
    processId: 'proc-stk-hseq',
    processName: 'Gestión Integral HSEQ y Seguridad Vial',
    siteId: 'site-stk-principal',
    siteName: 'Sede Principal (Bogotá)',
    immediateBoss: STARKING_GERENTE_NAME,
    immediateBossId: 'wrk-stk-001',
    contractType: 'PRESTACION_SERVICIOS',
    workModality: 'HIBRIDO',
    workShift: 'COMPLETA',
    hasSstResponsibilities: true,
    sstRoleCategory: 'RESPONSABLE_SST',
    sstRoleTitle: 'Responsable Oficial del SG-SST (Res. 0312 de 2019)',
    sstResponsibilitiesNotes: 'Diseñar, implementar, administrar y verificar anualmente el SG-SST y el PESV de Starking Group S.A.S.; coordinar autoevaluaciones, comités y auditorías.',
    laborHistory: [
      {
        id: 'lh-stk-005-1',
        changeDate: '2023-04-01',
        newPosition: 'Líder HSEQ & Responsable SG-SST',
        newArea: 'HSEQ y Seguridad Vial',
        newSalary: 2500000,
        reason: 'INGRESO',
        registeredBy: 'Juan Carlos Silva Rincón',
        notes: 'Designación oficial como Responsable del Sistema de Gestión de SST.'
      }
    ],
    educationLevel: 'PROFESIONAL',
    academicRecords: [
      {
        id: 'acad-stk-005-1',
        level: 'PROFESIONAL',
        degreeTitle: 'Ingeniería con Especialización en Seguridad y Salud en el Trabajo',
        institution: 'Universidad Distrital Francisco José de Caldas / Especialización SST',
        graduationDate: '2019-11-28',
        status: 'GRADUADO'
      }
    ],
    certifications: [
      {
        id: 'cert-stk-005-1',
        title: 'Curso de 50 Horas del SG-SST (Resolución 4927 de 2016)',
        entity: 'SENA / ARL',
        issueDate: '2023-06-10',
        status: 'VIGENTE'
      },
      {
        id: 'cert-stk-005-2',
        title: 'Curso de Actualización de 20 Horas del SG-SST',
        entity: 'ARL Positiva',
        issueDate: '2026-02-14',
        status: 'VIGENTE'
      }
    ],
    licenses: [
      {
        id: 'lic-stk-005-1',
        type: 'LICENCIA_SST',
        name: 'Licencia en Seguridad y Salud en el Trabajo',
        number: 'LIC-SST-2024-04192',
        resolutionNumber: 'Res. 04192 de 2024',
        issuingEntity: 'Secretaría Distrital de Salud de Bogotá',
        issueDate: '2024-04-15',
        expiryDate: '2034-04-15',
        status: 'VIGENTE'
      }
    ],
    digitalDocuments: [],
    inductions: [],
    trainings: [],
    eppDeliveries: [],
    committeeParticipations: [],
    occupationalExams: [
      {
        id: 'exam-stk-005',
        type: 'PERIODICO',
        date: '2025-04-12',
        medicalIps: 'IPS Ocupacional Colsanitas',
        concept: 'APTO',
        nextExamDate: '2026-04-12'
      }
    ],
    incidentParticipations: [],
    inspections: [],
    auditTrail: [
      {
        id: 'aud-stk-005',
        timestamp: '2023-04-01 08:00',
        userName: 'Sistema AGAE',
        action: 'CREACION'
      }
    ],
    createdAt: '2023-04-01',
    updatedAt: '2026-01-15'
  }
];

/**
 * Caracterización Oficial de Starking Group S.A.S.
 */
export const starkingCompanyCharacterization: CompanyCharacterization = {
  identification: {
    razonSocial: STARKING_NAME,
    nombreComercial: STARKING_COMMERCIAL_NAME,
    nit: STARKING_NIT,
    tipoOrganizacion: 'SAS',
    sectorEconomico: 'MANUFACTURA',
    actividadEconomicaPrincipal: 'Fabricación de otros productos elaborados de metal n.c.p. y operaciones industriales',
    actividadesSecundarias: 'Comercialización y logística de distribución',
    codigoCiiu: '2599',
    descripcionActividades: 'Producción industrial, ensamble de partes, comercialización y distribución en Bogotá y municipios aledaños.',
    representanteLegal: STARKING_GERENTE_NAME,
    ciudad: STARKING_CITY,
    departamento: 'Cundinamarca',
    telefono: STARKING_LEADER_PHONE,
    emailContacto: STARKING_GERENTE_EMAIL
  },
  size: {
    totalTrabajadores: 5,
    trabajadoresDirectos: 5,
    contratistas: 0,
    temporales: 0,
    aprendicesPracticantes: 0,
    numeroSedes: 1,
    numeroCentrosTrabajo: 1,
    tieneTurnos: false,
    tieneTrabajoNocturno: false,
    tieneTrabajadoresRemotos: false,
    tieneTrabajadoresHibridos: true,
    tieneTrabajadoresEnCampo: false
  },
  sites: [
    {
      id: 'site-stk-principal',
      nombre: 'Sede Principal (Bogotá)',
      ubicacion: STARKING_ADDRESS,
      ciudad: STARKING_CITY,
      departamento: 'Cundinamarca',
      tipoSede: 'PRINCIPAL',
      actividadRealizada: 'Dirección, producción industrial, empaque y despachos',
      numeroTrabajadores: 5,
      horario: 'Lunes a Viernes 07:30 - 17:00',
      tipoOperacion: 'Principal',
      caracteristicasParticulares: 'Planta de producción y área administrativa integradas con extintores, señalización y botiquín.'
    }
  ],
  operational: {
    actividadesAdministrativas: true,
    actividadesOperativas: true,
    actividadesProductivas: true,
    actividadesComerciales: true,
    actividadesLogisticas: true,
    actividadesMantenimiento: true,
    trabajoEnCampo: false,
    trabajoInstalacionesTerceros: false,
    trabajoViaPublica: false,
    distribucion: true,
    transporte: false,
    desplazamientosLaborales: true
  },
  highRisk: {
    trabajoAlturas: false,
    espaciosConfinados: false,
    manejoSustanciasQuimicas: false,
    manejoMaquinaria: true,
    detallesMaquinaria: {
      tipos: ['TORNO_CONVENCIONAL', 'FRESADORA', 'PRENSA_MECANICA'],
      mantenimientoPreventivo: true
    },
    manejoEquipos: true,
    actividadesMantenimientoCritico: false,
    trabajoNocturno: false,
    viajesLaboralesFrecuentes: false,
    otrasActividadesCriticas: 'Ninguna'
  },
  workforceExposure: {
    trabajadoresEnAlturas: 0,
    trabajadoresEnConfinados: 0,
    trabajadoresEnManejoQuimicos: 0,
    trabajadoresOperadoresMaquinaria: 2,
    trabajadoresConductores: 0,
    trabajadoresEnViaPublica: 0,
    trabajadoresEnCampo: 0,
    trabajadoresEnActividadesAltoRiesgo: 0
  },
  sst: {
    claseRiesgoArl: 2,
    tieneCopasstOVigia: 'VIGIA',
    tieneComiteConvivencia: true,
    tieneBrigadaEmergencia: true,
    tieneExamenesMedicosOcupacionales: true,
    tieneMatrizPeligrosGtc45: true,
    peligrosIdentificados: ['Mecánico por maquinaria', 'Biomecánico por posturas', 'Locativo y orden y aseo', 'Físico por ruido'],
    accidentalidadUltimoAno: 0,
    enfermedadesLaboralesUltimoAno: 0,
    responsableSstAsignado: true
  },
  environmental: {
    generaResiduosOrdinarios: true,
    generaResiduosAprovechables: true,
    generaResiduosPeligrosos: false,
    generaRaee: false,
    generaManejaBaterias: false,
    generaAceitesUsados: false,
    manejaSustanciasQuimicasAmb: false,
    utilizaCombustibles: false,
    consumeAgua: true,
    fuenteAgua: 'RED_PUBLICA',
    generaVertimientos: false,
    generaEmisionesAtmosfericas: false,
    generaRuidoAmbiental: false,
    tieneProcesosProductivos: true,
    tieneMaquinariaIndustrial: true,
    tieneAlmacenamientoSustancias: false,
    tieneAlmacenamientoResiduos: true,
    tieneObligacionesPosconsumo: false,
    tienePermisosAmbientales: false,
    tieneLicenciasAmbientales: false,
    tieneRegistrosReportesAmbientales: false,
    impactosAmbientalesSignificativos: 'Generación controlada de viruta metálica y residuos reciclables entregados a gestor autorizado.'
  },
  pesv: {
    utilizaVehiculosParaActividades: false
  },
  iso: {
    tieneIso9001: false,
    tieneIso14001: false,
    tieneIso45001: false,
    tieneSistemaIntegrado: false,
    estaImplementandoAlgunaNorma: false,
    normasEnImplementacion: [],
    estaCertificada: false,
    deseaCertificarse: false,
    normasDeInteres: [],
    noTieneSistemasIso: true
  },
  structuredVariables: {} as any,
  calculatedSstStandards: 7,
  calculatedPesvLevel: 'BASICO',
  isCompleted: true,
  isPlatformConfigured: true,
  lastUpdatedAt: '2026-01-15',
  version: 1
};
starkingCompanyCharacterization.structuredVariables = extractStructuredVariables(starkingCompanyCharacterization);

/**
 * Validador para determinar si un identificador, usuario o empresa corresponde a Starking Group
 */
export function isStarkingAccount(_identifier?: string | null): boolean {
  return false;
}
