import {
  Organization,
  SharedAsset,
  Finding,
  AcpmAction,
  Evidence,
  Task,
  Audit,
  GhgEmissionRecord,
  PesvVehicle,
  PesvDriver,
  PgirsRecord,
  SstHazardItem
} from '@/types';

export const demoOrganization: Organization = {
  id: 'org-demo-01',
  name: 'Empresa Demo S.A.S.',
  nit: '901.000.000-0',
  ciiu: '7020 - Consultoría de gestión',
  economicActivity: 'Servicios profesionales y consultoría empresarial',
  riskLevelArl: 1,
  employeeCount: 15,
  contractorCount: 5,
  pesvLevel: 'BASICO',
  sstStandardCount: 21,
  activeModules: ['SST', 'ENVIRONMENTAL', 'PESV'],
  sites: [
    {
      id: 'site-demo-principal',
      name: 'Sede Principal Demo',
      city: 'Bogotá D.C.',
      address: 'Calle 100 # 15-20',
      workerCount: 15
    }
  ],
  processes: [
    { id: 'proc-ops', code: 'PR-OPS', name: 'Operaciones', type: 'MISIONAL', leader: 'Líder Operativo' },
    { id: 'proc-adm', code: 'PR-ADM', name: 'Administración', type: 'APOYO', leader: 'Líder Administrativo' }
  ],
  areas: ['Dirección General', 'Operaciones', 'Administración']
};

export const blankOrganization: Organization = {
  id: 'org-client-blank',
  name: 'Mi Empresa',
  nit: '',
  ciiu: '',
  economicActivity: '',
  riskLevelArl: 1,
  employeeCount: 0,
  contractorCount: 0,
  pesvLevel: 'BASICO',
  sstStandardCount: 7,
  activeModules: ['SST'],
  sites: [
    {
      id: 'site-principal',
      name: 'Sede Principal',
      city: 'Colombia',
      address: '',
      workerCount: 0
    }
  ],
  processes: [],
  areas: []
};

export const initialOrganization: Organization = blankOrganization;

export const initialSharedAssets: SharedAsset[] = [
  {
    id: 'asset-ext-01',
    code: 'EXT-BOG-04',
    name: 'Extintor Multipropósito ABC 20 lbs',
    category: 'EXTINGUISHER',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processId: 'proc-ops',
    processName: 'Operaciones Logísticas',
    locationDetails: 'Bahía de Cargue 02 - Pasillo Principal',
    status: 'OPERATIVO',
    lastInspectionDate: '2026-03-15',
    nextInspectionDate: '2026-04-15',
    meta: { capacidad: '20 Lbs', agente: 'Polvo Químico Seco', recargaAno: 2026 }
  },
  {
    id: 'asset-veh-01',
    code: 'VEH-NPR-01',
    name: 'Camión NPR Furgón 5 Ton - WLM-452',
    category: 'VEHICLE',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processId: 'proc-ops',
    processName: 'Operaciones Logísticas',
    locationDetails: 'Flota Primaria Bogotá - Medellín',
    status: 'OPERATIVO',
    lastInspectionDate: '2026-03-29',
    nextInspectionDate: '2026-04-05',
    meta: { placa: 'WLM-452', combustible: 'Diesel B10', kilometraje: 148520 }
  },
  {
    id: 'asset-kit-01',
    code: 'BOT-MED-02',
    name: 'Botiquín Tipo B Industrial de Pared',
    category: 'FIRST_AID',
    siteId: 'site-medellin',
    siteName: 'Guayabal (Medellín)',
    processId: 'proc-maint',
    processName: 'Mantenimiento de Flota',
    locationDetails: 'Taller Mecánico - Muro Norte',
    status: 'REVISION_PENDIENTE',
    lastInspectionDate: '2026-02-28',
    nextInspectionDate: '2026-03-30',
    meta: { tipo: 'Tipo B Regulado Res 0705', dotacionCompleta: false, maintenanceFrequency: 'MENSUAL', maintenanceIntervalDays: 30, schedulingCriterion: 'CRITERIO_TECNICO_SST' }
  },
  {
    id: 'asset-maq-01',
    code: 'MAQ-MONT-01',
    name: 'Montacargas Eléctrico Contrabalanceado 2.5 Ton',
    category: 'MACHINERY',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processId: 'proc-ops',
    processName: 'Operaciones Logísticas',
    locationDetails: 'Bodega Principal - Zona de Estanterías',
    status: 'OPERATIVO',
    lastInspectionDate: '2026-01-10',
    nextInspectionDate: '2026-04-10',
    meta: {
      brand: 'Toyota Material Handling',
      model: '8FBCU25 (48V)',
      serialNumber: 'TYT-8FBCU-99214',
      technicalSpecs: 'Capacidad 2500 kg, mástil triplex 4.80 m, batería 48V 750Ah.',
      maintenanceFrequency: 'TRIMESTRAL',
      maintenanceIntervalDays: 90,
      schedulingCriterion: 'MANUAL_FABRICANTE',
      technicalReference: 'Manual Toyota 8FBCU Sec. 6 - Cada 250 horas o 90 días',
      lastMaintenanceDate: '2026-01-10',
      nextMaintenanceDate: '2026-04-10'
    }
  },
  {
    id: 'asset-maq-02',
    code: 'MAQ-COMP-01',
    name: 'Compresor de Aire de Tornillo Rotativo 25 HP',
    category: 'MACHINERY',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processId: 'proc-maint',
    processName: 'Mantenimiento e Infraestructura',
    locationDetails: 'Cuarto Técnico de Compresores - Planta',
    status: 'OPERATIVO',
    lastInspectionDate: '2025-10-15',
    nextInspectionDate: '2026-04-15',
    meta: {
      brand: 'Atlas Copco',
      model: 'GA 18 VSD+',
      serialNumber: 'AC-GA18-552109',
      technicalSpecs: 'Presión máxima 13 bar, caudal 110 CFM, motor IE4.',
      maintenanceFrequency: 'SEMESTRAL',
      maintenanceIntervalDays: 180,
      schedulingCriterion: 'MANUAL_FABRICANTE',
      technicalReference: 'Manual Atlas Copco GA18 - Cambio filtros/aceite cada 180 días',
      lastMaintenanceDate: '2025-10-15',
      nextMaintenanceDate: '2026-04-15'
    }
  },
  {
    id: 'asset-eqp-01',
    code: 'HER-PIST-01',
    name: 'Pistola de Impacto Neumática 1 Pulgada Heavy Duty',
    category: 'EQUIPMENT',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processId: 'proc-maint',
    processName: 'Mantenimiento de Flota',
    locationDetails: 'Banco de Llanteo - Taller Central',
    status: 'OPERATIVO',
    lastInspectionDate: '2026-02-28',
    nextInspectionDate: '2026-03-30',
    meta: {
      brand: 'Ingersoll Rand',
      model: '285B-6 Heavy Duty',
      serialNumber: 'IR-285B-88120',
      technicalSpecs: 'Torque máximo 2000 Nm, conexión 1/2 NPT, lubricación neumática.',
      maintenanceFrequency: 'MENSUAL',
      maintenanceIntervalDays: 30,
      schedulingCriterion: 'CONDICIONES_USO',
      technicalReference: 'Uso intensivo diario en taller - Lubricación y ajuste mensual',
      lastMaintenanceDate: '2026-02-28',
      nextMaintenanceDate: '2026-03-30'
    }
  },
  {
    id: 'asset-loc-01',
    code: 'INST-ELEC-01',
    name: 'Tablero General de Distribución Eléctrica y Red de Puesta a Tierra',
    category: 'EQUIPMENT',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processId: 'proc-maint',
    processName: 'Mantenimiento e Infraestructura',
    locationDetails: 'Subestación e Instalaciones Locativas Bodega Principal',
    status: 'OPERATIVO',
    lastInspectionDate: '2025-11-20',
    nextInspectionDate: '2026-05-20',
    meta: {
      brand: 'Schneider Electric',
      model: 'PrismaSeT 400A',
      serialNumber: 'SCH-PRIS-2024',
      technicalSpecs: 'Instalación eléctrica industrial 220/440V, barraje equipotencial y sistema de emergencia.',
      maintenanceFrequency: 'SEMESTRAL',
      maintenanceIntervalDays: 180,
      schedulingCriterion: 'CRITERIO_TECNICO_SST',
      technicalReference: 'RETIE / Res. 2400 de 1979 - Termografía y torqueo semestral',
      lastMaintenanceDate: '2025-11-20',
      nextMaintenanceDate: '2026-05-20',
      isLocativeInstallation: true
    }
  }
];

export const initialEvidences: Evidence[] = [
  {
    id: 'evi-001',
    title: 'Registro Fotográfico Extintor con Manómetro y Señalización Corregida',
    fileType: 'IMAGE',
    fileName: 'evidencia_extintor_bahia2.jpg',
    fileSize: '2.4 MB',
    uploadedAt: '2026-03-22 14:30',
    uploadedBy: 'Marcela Rincón (Líder HSEQ)',
    url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80',
    tags: ['EXTINTOR', 'SST', 'INSPECCION', 'ACPM-001'],
    linkedEntityCount: 3,
    status: 'VALIDADO',
    validatedAt: '2026-03-23 10:00',
    validatedBy: 'Ing. Carlos Mendoza (Líder SST)',
    linkedEntities: [
      {
        entityType: 'STANDARD',
        entityId: 'std-4-2-1',
        entityLabel: 'Estándar 4.2.1 - Medidas de Prevención y Control',
        linkedAt: '2026-03-22 14:30'
      },
      {
        entityType: 'ACPM',
        entityId: 'acpm-001',
        entityLabel: 'ACPM-2026-001 - Recarga y Ubicación Extintor Bahía 2',
        linkedAt: '2026-03-22 14:30'
      },
      {
        entityType: 'ASSET',
        entityId: 'ast-001',
        entityLabel: 'EXT-001 - Extintor Multipropósito Bahía 2',
        linkedAt: '2026-03-22 14:30'
      }
    ]
  },
  {
    id: 'evi-002',
    title: 'Certificado de Disposición Final Residuos Peligrosos (RESPEL)',
    fileType: 'CERTIFICATE',
    fileName: 'cert_respel_marzo_2026_ecopro.pdf',
    fileSize: '1.1 MB',
    uploadedAt: '2026-03-25 09:15',
    uploadedBy: 'Andrés Velasco (Jefe Mantenimiento)',
    url: '#',
    tags: ['AMBIENTAL', 'RESPEL', 'PGIRS', 'GESTOR_AUTORIZADO'],
    linkedEntityCount: 2,
    status: 'VALIDADO',
    validatedAt: '2026-03-26 14:00',
    validatedBy: 'Marcela Rincón (Líder HSEQ)',
    linkedEntities: [
      {
        entityType: 'STANDARD',
        entityId: 'std-ambiental',
        entityLabel: 'Gestión Ambiental - Plan PGIRS y Gestores',
        linkedAt: '2026-03-25 09:15'
      },
      {
        entityType: 'AUDIT',
        entityId: 'aud-001',
        entityLabel: 'Auditoría Anual SGA ISO 14001',
        linkedAt: '2026-03-25 09:15'
      }
    ]
  },
  {
    id: 'evi-003',
    title: 'Planilla de Inspección Preoperacional Diaria Flota Fontibón',
    fileType: 'DOCUMENT',
    fileName: 'preoperacional_semana12_pesv.pdf',
    fileSize: '3.8 MB',
    uploadedAt: '2026-03-28 07:00',
    uploadedBy: 'Operador de Patio Juan Galindo',
    url: '#',
    tags: ['PESV', 'PASO_14', 'PREOPERACIONAL', 'VEHICULOS'],
    linkedEntityCount: 2,
    status: 'RECIBIDO',
    linkedEntities: [
      {
        entityType: 'STANDARD',
        entityId: 'std-pesv-14',
        entityLabel: 'PESV Paso 14 - Inspecciones Preoperacionales',
        linkedAt: '2026-03-28 07:00'
      },
      {
        entityType: 'ASSET',
        entityId: 'ast-003',
        entityLabel: 'VEH-001 - Camión FTR Placa WKM-452',
        linkedAt: '2026-03-28 07:00'
      }
    ]
  },
  {
    id: 'evi-004',
    title: 'Acta de Conformación y Votación Vigía de Seguridad y Salud en el Trabajo',
    fileType: 'DOCUMENT',
    fileName: 'acta_eleccion_vigia_sst_2026.pdf',
    fileSize: '1.4 MB',
    uploadedAt: '2026-03-29 11:30',
    uploadedBy: 'Ing. Carlos Mendoza (Líder SST)',
    url: '#',
    tags: ['SST', 'VIGIA', 'ESTANDAR_1_1_6', 'ELECCIONES'],
    linkedEntityCount: 1,
    status: 'RECIBIDO',
    linkedEntities: [
      {
        entityType: 'STANDARD',
        entityId: 'std-1-1-6',
        entityLabel: 'Estándar 1.1.6 - Conformación COPASST o Vigía SST',
        linkedAt: '2026-03-29 11:30'
      }
    ]
  }
];

export const initialFindings: Finding[] = [
  {
    id: 'find-001',
    code: 'H-SST-001',
    title: 'Extintor descargado y con bloqueo de acceso en zona de cargue',
    originModule: 'SST',
    originType: 'INSPECTION',
    originDetail: 'Inspección de Seguridad Mensual Áreas Operativas',
    sharedAssetId: 'asset-ext-01',
    sharedAssetName: 'Extintor ABC 20 lbs (EXT-BOG-04)',
    siteName: 'Fontibón (Principal)',
    processName: 'Operaciones Logísticas',
    description: 'Durante la ronda de inspección se evidenció que el extintor de 20 lbs se encuentra con aguja de manómetro en zona de recarga y obstruido por tres estibas de madera.',
    legalCriterion: 'Resolución 2400 de 1979 Art. 220 & Dec 1072/15 Art. 2.2.4.6.25',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Carlos Mendoza (Sup. Operaciones)',
    createdAt: '2026-03-18 10:15',
    linkedAcpmId: 'acpm-001'
  },
  {
    id: 'find-002',
    code: 'H-PESV-002',
    title: 'Conductor asignado a ruta intermunicipal con examen médico de aptitud vial vencido',
    originModule: 'PESV',
    originType: 'AUDIT',
    originDetail: 'Auditoría Interna Integrada PESV - Paso 8 Idoneidad',
    siteName: 'Guayabal (Medellín)',
    processName: 'Operaciones Logísticas',
    description: 'En el muestreo de expedientes de conductores, el colaborador Javier Gómez presenta examen de aptitud física, mental y de coordinación motriz vencido desde el 10 de marzo de 2026.',
    legalCriterion: 'Resolución 40595 de 2022 - Paso 8 Evaluación de Conductores',
    severity: 'CRITICA',
    status: 'EN_ACPM',
    reportedBy: 'Marcela Rincón (Auditora Líder)',
    createdAt: '2026-03-24 16:40',
    linkedAcpmId: 'acpm-002'
  },
  {
    id: 'find-003',
    code: 'H-AMB-003',
    title: 'Falta de dique de contención secundario en acopio de aceites lubricantes usados',
    originModule: 'ENVIRONMENTAL',
    originType: 'INSPECTION',
    originDetail: 'Inspección de Gestión Ambiental y Almacenamiento RESPEL',
    siteName: 'Fontibón (Principal)',
    processName: 'Mantenimiento de Flota',
    description: 'Los tambores de 55 galones con aceite residual de cambios de motor no cuentan con bandeja o dique de retención con capacidad del 110% del recipiente mayor.',
    legalCriterion: 'Decreto 1076 de 2015 Título 6 - Manejo de RESPEL',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Ing. Ambiental Julián Torres',
    createdAt: '2026-03-27 11:20',
    linkedAcpmId: 'acpm-003'
  },
  {
    id: 'find-004',
    code: 'H-SST-004',
    title: 'Deterioro en la iluminación artificial del pasillo central de bodega Fontibón',
    originModule: 'SST',
    originType: 'ROUTINE',
    originDetail: 'Acta No. 03 Ordinaria COPASST / Vigía SST',
    siteName: 'Fontibón (Principal)',
    processName: 'Almacenamiento y Logística',
    description: 'Deterioro en la iluminación artificial del pasillo central de almacenamiento en bodega Fontibón, lo que incrementa el riesgo de colisión de montacargas y caídas a nivel.',
    legalCriterion: 'Resolución 2400 de 1979 Art. 79 & Decreto 1072 Art. 2.2.4.6.15',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'COPASST / Vigía de SST',
    createdAt: '2026-03-20 09:30',
    linkedAcpmId: 'acpm-004'
  },
  {
    id: 'find-005',
    code: 'H-SST-005',
    title: 'Extintor No. 14 con manguera agrietada y tarjeta vencida en muelle exterior',
    originModule: 'SST',
    originType: 'INSPECTION',
    originDetail: 'Inspección Periódica Paritaria COPASST (INSP-2026-001)',
    sharedAssetId: 'asset-ext-14',
    sharedAssetName: 'Extintor No. 14 de 20 lbs Muelle',
    siteName: 'Fontibón (Principal)',
    processName: 'Despachos y Distribución',
    description: 'Extintor No. 14 de muelle exterior presenta manguera de descarga reseca con riesgo de fuga de polvo químico y tarjeta de mantenimiento no actualizada.',
    legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 & NFPA 10',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Javier Ramírez (Presidente COPASST)',
    createdAt: '2026-02-15 11:00',
    linkedAcpmId: 'acpm-016'
  },
  {
    id: 'find-006',
    code: 'H-SST-006',
    title: 'Faltan evidencias de cumplimiento de Res. 4272/2021 (alturas) en personal técnico',
    originModule: 'SST',
    originType: 'LEGAL_REQUIREMENT',
    originDetail: 'Evaluación Inicial SG-SST (2.1.3 Art. 2.2.4.6.16) - EVAL-02',
    siteName: 'Fontibón (Principal)',
    processName: 'Evaluación y Diagnóstico SG-SST',
    description: 'Faltan evidencias formales de cumplimiento específico para Resolución 4272/2021 (alturas) en personal técnico: certificados de aptitud médica y permisos.',
    legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.16 Numeral 1 & Res. 4272/2021',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Ing. Carlos Mendoza (Líder SST)',
    createdAt: '2026-02-18 14:10',
    linkedAcpmId: 'acpm-006'
  },
  {
    id: 'find-007',
    code: 'H-SST-007',
    title: 'Falta certificación de reentrenamiento anual en primeros auxilios para 4 brigadistas',
    originModule: 'SST',
    originType: 'LEGAL_REQUIREMENT',
    originDetail: 'Evaluación Inicial SG-SST (2.1.3 Art. 2.2.4.6.16) - EVAL-08',
    siteName: 'Fontibón (Principal)',
    processName: 'Prevención y Respuesta ante Emergencias',
    description: 'Falta certificación de reentrenamiento anual en primeros auxilios avanzados con bomberos o Cruz Roja para 4 brigadistas operativos.',
    legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.16 Numeral 3 & Art. 2.2.4.6.25',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Coordinador de Brigada / Líder SST',
    createdAt: '2026-02-18 14:20',
    linkedAcpmId: 'acpm-007'
  },
  {
    id: 'find-008',
    code: 'H-SST-008',
    title: 'Falta consolidar informe anual de efectividad de controles frente a incidentes',
    originModule: 'SST',
    originType: 'LEGAL_REQUIREMENT',
    originDetail: 'Evaluación Inicial SG-SST (2.1.3 Art. 2.2.4.6.16) - EVAL-11',
    siteName: 'Fontibón (Principal)',
    processName: 'Evaluación y Diagnóstico SG-SST',
    description: 'Falta consolidar el informe anual de efectividad de controles frente a la tasa de incidentes y hallazgos de inspección periódica.',
    legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.16 Numeral 4',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Ing. Carlos Mendoza (Líder SST)',
    createdAt: '2026-02-18 14:30',
    linkedAcpmId: 'acpm-008'
  },
  {
    id: 'find-009',
    code: 'H-SST-009',
    title: 'Falta estudio ergonómico de puestos administrativos con pantallas de datos',
    originModule: 'SST',
    originType: 'LEGAL_REQUIREMENT',
    originDetail: 'Evaluación Inicial SG-SST (2.1.3 Art. 2.2.4.6.16) - EVAL-16',
    siteName: 'Fontibón (Principal)',
    processName: 'Medicina Preventiva y del Trabajo',
    description: 'Falta estudio ergonómico específico de puestos de trabajo administrativos con pantallas de visualización de datos y método RULA/ROSA.',
    legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.16 Numeral 6',
    severity: 'MAYOR',
    status: 'EN_ACPM',
    reportedBy: 'Líder SST y Médico Laboral IPS',
    createdAt: '2026-02-18 14:40',
    linkedAcpmId: 'acpm-009'
  },
  {
    id: 'find-010',
    code: 'H-SST-010',
    title: 'Cableado provisional expuesto sobre pasillo peatonal de acceso a montacargas',
    originModule: 'SST',
    originType: 'REPORTE_QR',
    originDetail: 'Reporte QR de Condición Insegura #QR-2026-042',
    siteName: 'Fontibón (Principal)',
    processName: 'Almacenamiento y Logística',
    description: 'Trabajador reporta mediante código QR que contratista de adecuación eléctrica dejó extensión temporal atravesando el piso sin canaleta ni señalización, generando alto riesgo de tropiezos y contacto eléctrico.',
    legalCriterion: 'Resolución 2400 de 1979 Art. 121 & RETIE Art. 10',
    severity: 'MAYOR',
    status: 'ABIERTO',
    treatmentType: 'PENDIENTE_TRIAJE',
    reportedBy: 'Trabajador Operativo (Reporte Anónimo QR)',
    createdAt: '2026-04-02 08:35'
  },
  {
    id: 'find-011',
    code: 'H-SST-011',
    title: 'Señal de evacuación y ruta de salida despegada en pasillo de oficinas piso 2',
    originModule: 'SST',
    originType: 'INSPECTION',
    originDetail: 'Ronda de Inspección Locativa Quincenal',
    siteName: 'Fontibón (Principal)',
    processName: 'Administración y Gestión',
    description: 'Durante la ronda de inspección se encontró la señal fotoluminiscente de ruta de salida desprendida de la pared.',
    legalCriterion: 'NTC 1461 Higiene y Seguridad. Colores y Señales de Seguridad',
    severity: 'MENOR',
    status: 'CORREGIDO_INMEDIATO',
    treatmentType: 'CORRECCION_INMEDIATA',
    immediateCorrection: {
      actionDescription: 'Se fijó nuevamente la señal fotoluminiscente con adhesivo industrial de alto impacto y soporte mecánico.',
      responsibleName: 'Auxiliar de Mantenimiento Locativo',
      completionDate: '2026-04-01 11:20',
      evidenceNotes: 'Verificada adherencia y visibilidad en inspección inmediata.'
    },
    reportedBy: 'Vigía de SST',
    createdAt: '2026-04-01 10:45',
    treatmentNotes: 'Corrección inmediata ejecutada en el acto. No amerita apertura de ACPM formal.',
    treatmentDate: '2026-04-01 11:20',
    treatedBy: 'Líder SG-SST'
  },
  {
    id: 'find-012',
    code: 'H-SST-012',
    title: 'Retardo de 2 minutos sobre tiempo meta en evacuación de bodega norte',
    originModule: 'SST',
    originType: 'SIMULACRO',
    originDetail: 'Simulacro de Emergencia por Sismo - Primer Semestre 2026',
    siteName: 'Fontibón (Principal)',
    processName: 'Prevención y Respuesta ante Emergencias',
    description: 'En la evaluación del simulacro, el personal del área de almacenamiento tardó 5m 45s en llegar al punto de encuentro, superando la meta de 3m 45s debido a confusión con la puerta de salida de emergencia 3 que estaba semi-trancada.',
    legalCriterion: 'Decreto 1072 de 2015 Art. 2.2.4.6.25 Parágrafo 2',
    severity: 'MAYOR',
    status: 'ABIERTO',
    treatmentType: 'PENDIENTE_TRIAJE',
    reportedBy: 'Coordinador de Evacuación / Brigada',
    createdAt: '2026-03-29 15:30'
  }
];

export const initialAcpmActions: AcpmAction[] = [
  // 1. Mockup Row 1 (Cerrada / Detalle en panel lateral)
  {
    id: 'acpm-023',
    code: 'ACPM-2026-023',
    findingId: 'find-023',
    findingCode: 'REP-2026-010',
    originEntityCode: 'REP-2026-010',
    originType: 'REPORTE_TRABAJADOR',
    title: 'ACPM por reporte REP-2026-010: Cocina',
    originModule: 'SST',
    associatedRequirement: 'Estándar 2.5.1 / Dec. 1072 Art. 2.2.4.6.14 Mecanismos de Comunicación y Reporte',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      '¿Por qué 1? Desnivel y desprendimiento de baldosa en zona húmeda de cocina.',
      '¿Por qué 2? Filtración de agua residual bajo el piso cerámico por sello perimetral vencido.',
      '¿Por qué 3? Falta de mantenimiento preventivo locativo en instalaciones de casino.',
      '¿Por qué 4? No se realizaban inspecciones de áreas comunes con periodicidad mensual.',
      '¿Por qué 5 (Causa Raíz)? Carencia de procedimiento unificado de mantenimiento locativo con reporte temprano de fallas.'
    ],
    whysAnalysis: {
      why1: 'El trabajador tropezó por baldosa suelta en la cocina del casino central.',
      why2: 'Humedad acumulada degradó el mortero de fijación de la baldosa.',
      why3: 'Mantenimiento no había intervenido la zona por falta de aviso preventivo.',
      why4: 'El programa de inspecciones locativas no incluía la cocina del personal.',
      why5: 'Falla en el control operacional preventivo de instalaciones y áreas comunes.',
      rootCauseConclusion: 'Falla en el control operacional preventivo de instalaciones y ausencia de inspecciones periódicas en áreas de servicio.',
      isAiAssisted: false,
      analyzedBy: 'Ing. Marcela Rincón (Especialista SST)',
      analyzedAt: '2024-10-18 10:30'
    },
    causeValidated: true,
    causeValidatedBy: 'Ing. Carlos Mendoza (Líder SST)',
    causeValidatedAt: '2024-10-19 14:00',
    immediateAction: 'Señalización provisional de peligro de tropiezo y aseguramiento temporal de la baldosa.',
    correctiveAction: 'Subsanar y controlar de forma definitiva: Iba caminando y sentí que me tropecé al mirar el suelo de la cocina por baldosa suelta. Reemplazo de piso con baldosa antideslizante de alto tráfico y sellado epóxico.',
    responsibleName: 'Ing. Marcela Rincón',
    responsibleEmail: 'marcela.rincon@andina.com.co',
    openDate: '2024-10-15',
    dueDate: '2024-11-30',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [
      {
        id: 'evi-rep-010',
        title: 'Registro fotográfico antes y después - Reparación piso cocina',
        fileType: 'IMAGE',
        fileName: 'reparacion_cocina.jpg',
        fileSize: '1.8 MB',
        uploadedAt: '2024-11-18 15:45',
        uploadedBy: 'Ing. Marcela Rincón',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=600',
        tags: ['Piso', 'Cocina', 'Eficacia', 'Locativo'],
        evidenceCategory: 'EFICACIA',
        linkedEntityCount: 1
      }
    ],
    efficacyCriterion: 'Cero incidentes por tropiezos o caídas en cocina durante 60 días posteriores a la entrega.',
    verificationResult: 'EFICAZ',
    verificationNotes: 'Se verificó la implementación y eficacia de la acción en campo. Baldosas con mortero nuevo, sellado epóxico y sin desniveles.',
    verifiedAt: '2024-11-20 16:00',
    verifiedBy: 'Dra. Marcela Rincón (Especialista SST)',
    history: [
      { id: 'h23-1', timestamp: '2024-10-15 08:30', userName: 'Trabajador QR', action: 'Acción generada desde reporte REP-2026-010', newState: 'ABIERTA' },
      { id: 'h23-2', timestamp: '2024-10-18 10:30', userName: 'Marcela Rincón', action: 'Análisis de causa raíz completado', previousState: 'ABIERTA', newState: 'EN_EJECUCION' },
      { id: 'h23-3', timestamp: '2024-11-18 15:45', userName: 'Marcela Rincón', action: 'Evidencia de reparación subida a la plataforma', previousState: 'EN_EJECUCION', newState: 'PENDIENTE_VERIFICACION' },
      { id: 'h23-4', timestamp: '2024-11-20 16:00', userName: 'Marcela Rincón', action: 'Acción cerrada como eficaz tras verificación en campo', previousState: 'PENDIENTE_VERIFICACION', newState: 'CERRADA' }
    ]
  },

  // 2. Mockup Row 2 (En ejecución / Vencida por fecha 2024-11-30)
  {
    id: 'acpm-022',
    code: 'ACPM-2026-022',
    findingId: 'find-022',
    findingCode: 'REP-2026-010',
    originEntityCode: 'REP-2026-010',
    originType: 'REPORTE_TRABAJADOR',
    title: 'ACPM por reporte REP-2026-010: Cocina',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 Inspecciones de Seguridad',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Falta de antideslizante en zona de lavado de vajilla y acumulación de grasa.'],
    immediateAction: 'Limpieza y desengrase profundo con químico no resbalante.',
    correctiveAction: 'Instalación de tapetes de caucho perforado ergonómicos y protocolo diario de desengrase.',
    responsibleName: 'Ing. Marcela Rincón',
    responsibleEmail: 'marcela.rincon@andina.com.co',
    openDate: '2024-10-15',
    dueDate: '2024-11-30',
    priority: 'MEDIA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h22-1', timestamp: '2024-10-15 08:35', userName: 'Marcela Rincón', action: 'Acción creada para control de resbalones en cocina', newState: 'ABIERTA' },
      { id: 'h22-2', timestamp: '2024-10-20 09:00', userName: 'Marcela Rincón', action: 'Adquisición de tapetes en trámite de compra', previousState: 'ABIERTA', newState: 'EN_EJECUCION' }
    ]
  },

  // 3. Mockup Row 3 (Abierta / Plan de acción)
  {
    id: 'acpm-ins-038',
    code: 'ACPM-INS-0038',
    findingId: 'find-ins-038',
    findingCode: 'AUD-2026-001',
    originEntityCode: 'AUD-2026-001',
    originType: 'AUDITORIA',
    title: 'Hallazgo en rutas de evacuación: Señales de "SALIDA"',
    originModule: 'SST',
    associatedRequirement: 'NTC 1461 Colores y Señales de Seguridad & Dec 1072 Art. 2.2.4.6.25',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Deterioro de fotoluminiscencia y desprendimiento por humedad en muro de bodega.'],
    immediateAction: 'Fijación provisional con cinta de marcación de alta visibilidad.',
    correctiveAction: 'Reemplazo total de señales de ruta de salida por paneles acrílicos fotoluminiscentes certificados de 150 mcd/m² con fijación mecánica.',
    responsibleName: 'J. Torres',
    responsibleEmail: 'jtorres@andina.com.co',
    openDate: '2026-03-01',
    dueDate: '2026-10-28',
    priority: 'ALTA',
    status: 'ABIERTA',
    stage: 'PLAN_ACCION',
    evidences: [],
    history: [
      { id: 'h38-1', timestamp: '2026-03-01 11:20', userName: 'J. Torres', action: 'Hallazgo registrado en Auditoría Interna', newState: 'ABIERTA' }
    ]
  },

  // 4. Mockup Row 4 (En ejecución / Ambiental)
  {
    id: 'acpm-amb-012',
    code: 'ACPM-AMB-0012',
    findingId: 'find-amb-012',
    findingCode: 'AUD-2026-002',
    originEntityCode: 'AUD-2026-002',
    originType: 'AUDITORIA',
    title: 'No se evidencia disposición adecuada de residuos',
    originModule: 'ENVIRONMENTAL',
    associatedRequirement: 'Decreto 1076 de 2015 - Gestión Integral de Residuos Peligrosos (RESPEL)',
    causeAnalysisMethod: 'ISHIKAWA',
    rootCauses: ['Falta de rotulado según código de colores y saturación del centro de acopio temporal.'],
    immediateAction: 'Reclasificación y ordenamiento manual con personal de saneamiento.',
    correctiveAction: 'Implementar código de colores nacional (Resolución 2184/2019), capacitar a auxiliares y programar retiro mensual con gestor autorizado.',
    responsibleName: 'L. Pérez',
    responsibleEmail: 'lperez@andina.com.co',
    openDate: '2026-02-15',
    dueDate: '2026-09-15',
    priority: 'ALTA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h12-1', timestamp: '2026-02-15 14:00', userName: 'L. Pérez', action: 'Acción derivada de Auditoría Ambiental', newState: 'ABIERTA' },
      { id: 'h12-2', timestamp: '2026-03-01 09:30', userName: 'L. Pérez', action: 'Contenedores nuevos recibidos y en demarcación', previousState: 'ABIERTA', newState: 'EN_EJECUCION' }
    ]
  },

  // 5. Mockup Row 5 (Vencida / Vial / PESV)
  {
    id: 'acpm-vial-007',
    code: 'ACPM-VIAL-0007',
    findingId: 'find-vial-007',
    findingCode: 'AUD-2026-003',
    originEntityCode: 'AUD-2026-003',
    originType: 'AUDITORIA',
    title: 'Falta de inspección preoperacional de vehículos',
    originModule: 'PESV',
    associatedRequirement: 'Resolución 40595 de 2022 - Paso 13 Mantenimiento y Control de Vehículos',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Conductores omiten registro digital en app móvil por fallas de señal en patios de despacho.'],
    immediateAction: 'Entrega de listas de chequeo preoperacional en papel como plan de contingencia.',
    correctiveAction: 'Instalación de punto de acceso Wi-Fi industrial en patio de despacho y bloqueo automático en sistema de turnos ante omisión de preoperacional.',
    responsibleName: 'D. Sánchez',
    responsibleEmail: 'dsanchez@andina.com.co',
    openDate: '2024-07-01',
    dueDate: '2024-08-20',
    priority: 'ALTA',
    status: 'VENCIDA',
    stage: 'ANALISIS',
    evidences: [],
    history: [
      { id: 'h07-1', timestamp: '2024-07-01 10:15', userName: 'D. Sánchez', action: 'Acción generada desde Auditoría PESV', newState: 'ABIERTA' }
    ]
  },

  // 6. Mockup Row 6 (Abierta / Plan de acción / SST)
  {
    id: 'acpm-031',
    code: 'ACPM-2026-031',
    findingId: 'find-031',
    findingCode: 'AUD-2026-004',
    originEntityCode: 'AUD-2026-004',
    originType: 'AUDITORIA',
    title: 'Actualización de matriz legal SST',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 Obligaciones de los Empleadores',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Publicación de nuevas normas de trabajo remoto y ergonomía no incorporadas en la versión anual.'],
    immediateAction: 'Revisión inicial de jurisprudencia y decretos del último trimestre.',
    correctiveAction: 'Contratación de suscripción de actualización legal automatizada con evaluación de cumplimiento al 100%.',
    responsibleName: 'C. Méndez',
    responsibleEmail: 'cmendez@andina.com.co',
    openDate: '2026-03-10',
    dueDate: '2026-11-10',
    priority: 'MEDIA',
    status: 'ABIERTA',
    stage: 'PLAN_ACCION',
    evidences: [],
    history: [
      { id: 'h31-1', timestamp: '2026-03-10 16:30', userName: 'C. Méndez', action: 'Acción abierta para ajuste de matriz legal', newState: 'ABIERTA' }
    ]
  },

  // 7. Mockup Row 7 (En ejecución / SST)
  {
    id: 'acpm-032',
    code: 'ACPM-2026-032',
    findingId: 'find-032',
    findingCode: 'REP-2026-014',
    originEntityCode: 'REP-2026-014',
    originType: 'REPORTE_TRABAJADOR',
    title: 'Capacitación en manejo de sustancias químicas',
    originModule: 'SST',
    associatedRequirement: 'Sistema Globalmente Armonizado (SGA) - Dec. 1496 de 2018',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Personal de aseo y mantenimiento manipulaba desengrasantes sin conocer pictogramas SGA.'],
    immediateAction: 'Publicación de fichas de datos de seguridad (FDS) en murales de almacenamiento.',
    correctiveAction: 'Taller presencial teórico-práctico de 4 horas sobre etiquetado SGA y compatibilidad química para 35 trabajadores.',
    responsibleName: 'A. Ruiz',
    responsibleEmail: 'aruiz@andina.com.co',
    openDate: '2026-02-20',
    dueDate: '2026-10-15',
    priority: 'ALTA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h32-1', timestamp: '2026-02-20 11:00', userName: 'A. Ruiz', action: 'Acción abierta tras reporte preventivo', newState: 'ABIERTA' },
      { id: 'h32-2', timestamp: '2026-03-05 14:20', userName: 'A. Ruiz', action: 'Cronograma de talleres agendado con la ARL', previousState: 'ABIERTA', newState: 'EN_EJECUCION' }
    ]
  },

  // 8. Mockup Row 8 (Abierta / Plan de acción / Ambiental)
  {
    id: 'acpm-amb-021',
    code: 'ACPM-AMB-0021',
    findingId: 'find-amb-021',
    findingCode: 'AUD-2026-005',
    originEntityCode: 'AUD-2026-005',
    originType: 'AUDITORIA',
    title: 'Control de emisiones en PTAR',
    originModule: 'ENVIRONMENTAL',
    associatedRequirement: 'Resolución 631 de 2015 Parámetros y Valores Límites Vertimientos',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Sensor de oxígeno disuelto en reactor biológico descalibrado por sedimentación.'],
    immediateAction: 'Limpieza mecánica y calibración provisional con solución patrón.',
    correctiveAction: 'Mantenimiento mayor y cambio de electrodos con proveedor certificado e instalación de sistema de autolimpieza ultrasónica.',
    responsibleName: 'L. Pérez',
    responsibleEmail: 'lperez@andina.com.co',
    openDate: '2026-03-12',
    dueDate: '2026-12-05',
    priority: 'MEDIA',
    status: 'ABIERTA',
    stage: 'PLAN_ACCION',
    evidences: [],
    history: [
      { id: 'h21-1', timestamp: '2026-03-12 15:45', userName: 'L. Pérez', action: 'Acción formulada desde Auditoría PTAR', newState: 'ABIERTA' }
    ]
  },

  // 9. Mockup Row 9 (En verificación / SST)
  {
    id: 'acpm-040',
    code: 'ACPM-2026-040',
    findingId: 'find-040',
    findingCode: 'AUD-2026-006',
    originEntityCode: 'AUD-2026-006',
    originType: 'AUDITORIA',
    title: 'Seguimiento a recomendación ISO 45001',
    originModule: 'SST',
    associatedRequirement: 'ISO 45001:2018 Cláusula 10.2 Incidentes, No Conformidades y Acciones Correctivas',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Cierre de acciones de mejora sin evaluación cuantitativa de eficacia a 90 días.'],
    immediateAction: 'Revisión retroactiva de cierres del año anterior.',
    correctiveAction: 'Incorporar indicador obligatorio de eficacia en el software SG-SST con bloqueo automático si no hay evidencia comprobada.',
    responsibleName: 'J. Torres',
    responsibleEmail: 'jtorres@andina.com.co',
    openDate: '2026-01-10',
    dueDate: '2026-09-30',
    priority: 'ALTA',
    status: 'PENDIENTE_VERIFICACION',
    stage: 'VERIFICACION',
    evidences: [
      {
        id: 'evi-iso-40',
        title: 'Certificado de auditoría de seguimiento ISO 45001',
        fileType: 'DOCUMENT',
        fileName: 'certificado_iso_45001.pdf',
        fileSize: '450 KB',
        uploadedAt: '2026-04-01 10:00',
        uploadedBy: 'J. Torres',
        url: '#',
        tags: ['ISO', 'Auditoría', 'Eficacia'],
        evidenceCategory: 'EFICACIA',
        linkedEntityCount: 1
      }
    ],
    history: [
      { id: 'h40-1', timestamp: '2026-01-10 09:00', userName: 'J. Torres', action: 'Acción creada para cumplimiento de Cláusula 10.2', newState: 'ABIERTA' },
      { id: 'h40-2', timestamp: '2026-02-15 11:30', userName: 'J. Torres', action: 'Fórmula de eficacia implementada en sistema', previousState: 'ABIERTA', newState: 'EN_EJECUCION' },
      { id: 'h40-3', timestamp: '2026-04-01 10:00', userName: 'J. Torres', action: 'Evidencia cargada, pendiente visto bueno de dirección', previousState: 'EN_EJECUCION', newState: 'PENDIENTE_VERIFICACION' }
    ]
  },

  // 10. Mockup Row 10 (Abierta / Plan de acción / Vial)
  {
    id: 'acpm-041',
    code: 'ACPM-2026-041',
    findingId: 'find-041',
    findingCode: 'INS-2026-002',
    originEntityCode: 'INS-2026-002',
    originType: 'INSPECCION',
    title: 'Mejora en señalización de área de carga',
    originModule: 'PESV',
    associatedRequirement: 'Resolución 40595 de 2022 - Paso 12 Infraestructura Segura',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Desgaste de pintura reflectiva en muelles de maniobra de tractocamiones.'],
    immediateAction: 'Ubicación de conos de seguridad y paleteros durante maniobras de reversa.',
    correctiveAction: 'Demarcación con pintura termoplástica de alto tráfico y colocación de reductores de velocidad en aproximación a muelles.',
    responsibleName: 'D. Sánchez',
    responsibleEmail: 'dsanchez@andina.com.co',
    openDate: '2026-03-15',
    dueDate: '2026-11-22',
    priority: 'MEDIA',
    status: 'ABIERTA',
    stage: 'PLAN_ACCION',
    evidences: [],
    history: [
      { id: 'h41-1', timestamp: '2026-03-15 17:00', userName: 'D. Sánchez', action: 'Acción generada tras inspección de muelles', newState: 'ABIERTA' }
    ]
  },

  // 11. Existente Preservada: ACPM-2026-001 (Cerrada #2)
  {
    id: 'acpm-001',
    code: 'ACPM-2026-001',
    findingId: 'find-001',
    findingCode: 'H-SST-001',
    originEntityCode: 'H-SST-001',
    originType: 'INSPECCION',
    title: 'Reemplazo inmediato, despeje y demarcación de área para extintor EXT-BOG-04',
    originModule: 'SST',
    associatedRequirement: 'Dec 1072/15 - Prevención, preparación y respuesta ante emergencias',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      '¿Por qué 1? El extintor estaba despresurizado y bloqueado frontalmente por estibas en bahía 02.',
      '¿Por qué 2? Microfuga en vástago de válvula y sobrecupo temporal de mercancía en zona peatonal.',
      '¿Por qué 3? No se realizó chequeo preoperacional visual de manómetro al inicio de turno.',
      '¿Por qué 4? Ausencia de demarcación perimetral en suelo (franja amarilla 1m) y falta de estandarización visual.',
      '¿Por qué 5 (Causa Raíz)? Carencia de programa sistemático de inspecciones pre-turno y falta de inducción en orden y aseo a personal temporal.'
    ],
    whysAnalysis: {
      why1: 'El extintor presentaba baja presión y el acceso perimetral estaba obstruido con estibas de almacenamiento temporal en bahía 02.',
      why2: 'Microfuga no detectada en válvula de descarga y los operarios temporales ubicaron estibas en zona de paso por saturación de espacio.',
      why3: 'La lista de chequeo pre-turno no se ejecutó en la fecha por rotación de auxiliares de bodega y falta de asignación formal.',
      why4: 'No existía demarcación en piso de 1 metro libre exigida por Dec. 1072 ni alarma visual restrictiva de despeje en la bahía.',
      why5: 'Carencia de programa sistemático de inspecciones pre-turno y omisión de inducción estandarizada de orden, aseo y rutas de emergencia a personal nuevo.',
      rootCauseConclusion: 'Falla en el control operacional preventivo de emergencias y ausencia de demarcación física restrictiva en puestos operativos.',
      isAiAssisted: false,
      analyzedBy: 'Andrés Velasco (Líder Mantenimiento / SST)',
      analyzedAt: '2026-03-19 14:00'
    },
    immediateAction: 'Sustitución inmediata del extintor por equipo de reserva operativo y retiro de estibas.',
    correctiveAction: 'Demarcar franja amarilla de 1 metro libre en piso con pintura epóxica e implementar charla de 5 minutos sobre despeje de rutas de evacuación.',
    responsibleName: 'Andrés Velasco',
    responsibleEmail: 'mantenimiento@andina.com.co',
    openDate: '2026-03-18',
    dueDate: '2026-03-25',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [initialEvidences[0]],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Se inspeccionó físicamente la Bahía 02 el 26/03/2026. Extintor con manómetro al 100%, demarcación en piso terminada y área completamente despejada. Se cierra acción.',
    verifiedAt: '2026-03-26 15:00',
    verifiedBy: 'Dra. Marcela Rincón (HSEQ)',
    history: [
      { id: 'h1', timestamp: '2026-03-18 10:20', userName: 'Carlos Mendoza', action: 'Acción ACPM generada automáticamente desde Inspección SST', newState: 'ABIERTA' },
      { id: 'h2', timestamp: '2026-03-19 14:00', userName: 'Andrés Velasco', action: 'Análisis de causa raíz diligenciado por metodología 5 Porqués', previousState: 'ABIERTA', newState: 'EN_EJECUCION' },
      { id: 'h3', timestamp: '2026-03-22 14:35', userName: 'Andrés Velasco', action: 'Carga de evidencia fotográfica (evi-001) y solicitud de cierre', previousState: 'EN_EJECUCION', newState: 'PENDIENTE_VERIFICACION' },
      { id: 'h4', timestamp: '2026-03-26 15:00', userName: 'Marcela Rincón', action: 'Verificación en campo: EFICAZ. Se aprueba cierre formal de la acción.', previousState: 'PENDIENTE_VERIFICACION', newState: 'CERRADA' }
    ]
  },

  // 12. Existente Preservada: ACPM-2026-002 (En ejecución #4)
  {
    id: 'acpm-002',
    code: 'ACPM-2026-002',
    findingId: 'find-002',
    findingCode: 'H-PESV-002',
    originEntityCode: 'H-PESV-002',
    originType: 'AUDITORIA',
    title: 'Actualización y agendamiento urgente de exámenes ocupacionales viales',
    originModule: 'PESV',
    associatedRequirement: 'Res 40595 de 2022 - Paso 8 Idoneidad del Conductor',
    causeAnalysisMethod: 'ISHIKAWA',
    rootCauses: [
      'Mano de obra: No hubo seguimiento al calendario de vencimientos por cambio de analista de talento humano.',
      'Método: Registro en hoja de cálculo manual desconectada del sistema de asignación de turnos.'
    ],
    immediateAction: 'Reasignar al conductor Javier Gómez a labores de patio sin conducción en vía pública.',
    correctiveAction: 'Programar cita IPS para examen psicosensométrico y conectar la alerta de vencimiento al Centro ¿Qué tengo pendiente?.',
    responsibleName: 'Clara Domínguez (Talento Humano)',
    responsibleEmail: 'th@andina.com.co',
    openDate: '2026-03-24',
    dueDate: '2026-04-03',
    priority: 'ALTA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h5', timestamp: '2026-03-24 16:45', userName: 'Marcela Rincón', action: 'Acción generada desde Auditoría Interna PESV', newState: 'ABIERTA' },
      { id: 'h6', timestamp: '2026-03-25 08:30', userName: 'Clara Domínguez', action: 'Cita en IPS programada para el 02 de abril', previousState: 'ABIERTA', newState: 'EN_EJECUCION' }
    ]
  },

  // 13. Existente Preservada: ACPM-2026-003 (En análisis)
  {
    id: 'acpm-003',
    code: 'ACPM-2026-003',
    findingId: 'find-003',
    findingCode: 'H-AMB-003',
    originEntityCode: 'H-AMB-003',
    originType: 'INSPECCION',
    title: 'Instalación de estiba de contención para tambores de aceite usado en taller',
    originModule: 'ENVIRONMENTAL',
    associatedRequirement: 'Decreto 1076 de 2015 - Normativa Ambiental Integral',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'La estiba plástica previa se fisuró y fue desechada sin reposición inmediata por demoras en orden de compra.'
    ],
    immediateAction: 'Colocar paños oleofílicos y bandeja provisional.',
    correctiveAction: 'Adquisición de estiba antiderrame de polietileno de 4 tambores certificada.',
    responsibleName: 'Andrés Velasco',
    responsibleEmail: 'mantenimiento@andina.com.co',
    openDate: '2026-03-27',
    dueDate: '2026-04-08',
    priority: 'MEDIA',
    status: 'EN_ANALISIS',
    stage: 'ANALISIS',
    evidences: [],
    history: [
      { id: 'h7', timestamp: '2026-03-27 11:30', userName: 'Julián Torres', action: 'Acción generada desde Inspección Ambiental', newState: 'ABIERTA' }
    ]
  },

  // 14. Existente Preservada: ACPM-2026-004 (En ejecución #5)
  {
    id: 'acpm-004',
    code: 'ACPM-2026-004',
    findingId: 'find-004',
    findingCode: 'H-SST-004',
    originEntityCode: 'H-SST-004',
    originType: 'INSPECCION',
    title: 'Adecuación de luminarias industriales en pasillo central de almacenamiento',
    originModule: 'SST',
    associatedRequirement: 'Res 2400/79 Art. 79 & Decreto 1072 Art. 2.2.4.6.15 (COPASST)',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'Vibración continua por tránsito de montacargas afectó balastos antiguos.',
      'Causa Raíz: Ausencia de programa de mantenimiento preventivo de iluminación en bodegas.'
    ],
    immediateAction: 'Instalación de reflectores LED provisionales de alto rendimiento.',
    correctiveAction: 'Reemplazo a luminarias industriales UFO LED 150W con sujeción antivibratoria y medición luxométrica.',
    responsibleName: 'Ing. Mateo Gómez (Mantenimiento)',
    responsibleEmail: 'mantenimiento@andina.com.co',
    openDate: '2026-03-20',
    dueDate: '2026-04-15',
    priority: 'ALTA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h8', timestamp: '2026-03-20 09:35', userName: 'COPASST', action: 'Acción ACPM generada automáticamente desde Sesión Ordinaria COPASST', newState: 'ABIERTA' },
      { id: 'h9', timestamp: '2026-03-22 11:00', userName: 'Mateo Gómez', action: 'Reflectores provisionales instalados, cotización de luminarias aprobada', previousState: 'ABIERTA', newState: 'EN_EJECUCION' }
    ]
  },

  // 15. Existente Preservada: ACPM-2026-016 (En ejecución #6)
  {
    id: 'acpm-016',
    code: 'ACPM-2026-016',
    findingId: 'find-005',
    findingCode: 'H-SST-005',
    originEntityCode: 'INSP-2026-001',
    originType: 'INSPECCION',
    title: 'Recarga y cambio de manguera de extintor No. 14 en muelle exterior',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 (Inspecciones de Seguridad 4.2.4)',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'Exposición directa a intemperie y radiación solar sin gabinete de protección.',
      'Causa Raíz: Gabinete exterior deteriorado no reemplazado oportunamente.'
    ],
    immediateAction: 'Sustitución inmediata por extintor de reserva de 20 lbs operativo.',
    correctiveAction: 'Instalación de gabinete protector metálico intemperie con visor acrílico y mantenimiento certificado con proveedor.',
    responsibleName: 'Javier Ramírez (Presidente COPASST)',
    responsibleEmail: 'copasst@andina.com.co',
    openDate: '2026-02-15',
    dueDate: '2026-03-30',
    priority: 'ALTA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h10', timestamp: '2026-02-15 11:15', userName: 'Javier Ramírez', action: 'Acción ACPM generada automáticamente desde Inspección de Seguridad Paritaria 4.2.4 (INSP-2026-001)', newState: 'ABIERTA' }
    ]
  },

  // 16. Existente Preservada: ACPM-2026-006 (En ejecución #7)
  {
    id: 'acpm-006',
    code: 'ACPM-2026-006',
    findingId: 'find-006',
    findingCode: 'H-SST-006',
    originEntityCode: 'EVAL-02',
    originType: 'AUDITORIA',
    title: 'Soporte de aptitud médica y permisos para trabajo en alturas (Res. 4272/2021)',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072/15 Art. 2.2.4.6.16 (Evaluación Inicial 2.1.3 - EVAL-02)',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'Falta de archivo centralizado de certificados de aptitud psicofísica para trabajo en alturas emitidos por IPS autorizada.'
    ],
    immediateAction: 'Verificar certificados físicos existentes y restringir trabajo en alturas a personal sin soporte.',
    correctiveAction: 'Digitalizar certificados en módulo Base Maestra y actualizar matriz legal con soportes verificables.',
    responsibleName: 'Ing. Carlos Mendoza (Líder SST)',
    responsibleEmail: 'sst@andina.com.co',
    openDate: '2026-02-18',
    dueDate: '2026-04-10',
    priority: 'ALTA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h11', timestamp: '2026-02-18 14:15', userName: 'Carlos Mendoza', action: 'Acción ACPM vinculada automáticamente desde Evaluación Inicial 2.1.3 (EVAL-02)', newState: 'ABIERTA' }
    ]
  },

  // 17. Existente Preservada: ACPM-2026-007 (Vencida #2 - 2024-03-25)
  {
    id: 'acpm-007',
    code: 'ACPM-2026-007',
    findingId: 'find-007',
    findingCode: 'H-SST-007',
    originEntityCode: 'EVAL-08',
    originType: 'AUDITORIA',
    title: 'Jornada de reentrenamiento anual de primeros auxilios para brigadistas',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072/15 Art. 2.2.4.6.16 (Evaluación Inicial 2.1.3 - EVAL-08)',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'Demoras en la asignación de fecha de entrenamiento práctico por parte del cuerpo de bomberos municipal.'
    ],
    immediateAction: 'Coordinación formal con la ARL para taller intermedio de soporte vital básico.',
    correctiveAction: 'Ejecución y certificación del reentrenamiento de 8 horas con bomberos para los 4 brigadistas.',
    responsibleName: 'Coordinador de Brigada / Líder SST',
    responsibleEmail: 'brigada@andina.com.co',
    openDate: '2024-02-18',
    dueDate: '2024-03-25',
    priority: 'ALTA',
    status: 'VENCIDA',
    stage: 'PLAN_ACCION',
    evidences: [],
    history: [
      { id: 'h12', timestamp: '2024-02-18 14:25', userName: 'Carlos Mendoza', action: 'Acción ACPM vinculada automáticamente desde Evaluación Inicial 2.1.3 (EVAL-08)', newState: 'ABIERTA' }
    ]
  },

  // 18. Existente Preservada: ACPM-2026-008 (En ejecución #8)
  {
    id: 'acpm-008',
    code: 'ACPM-2026-008',
    findingId: 'find-008',
    findingCode: 'H-SST-008',
    originEntityCode: 'EVAL-11',
    originType: 'AUDITORIA',
    title: 'Consolidación de informe anual de efectividad de controles operacionales',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072/15 Art. 2.2.4.6.16 (Evaluación Inicial 2.1.3 - EVAL-11)',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'Falta de consolidación periódica entre indicadores de accidentalidad e inspecciones planeadas.'
    ],
    immediateAction: 'Reunir estadísticas trimestrales de accidentabilidad y actas de inspección del COPASST.',
    correctiveAction: 'Elaborar documento técnico de evaluación de eficacia de controles y presentarlo en revisión por la alta dirección.',
    responsibleName: 'Ing. Carlos Mendoza (Líder SST)',
    responsibleEmail: 'sst@andina.com.co',
    openDate: '2026-02-18',
    dueDate: '2026-03-15',
    priority: 'MEDIA',
    status: 'EN_EJECUCION',
    stage: 'EJECUCION',
    evidences: [],
    history: [
      { id: 'h13', timestamp: '2026-02-18 14:35', userName: 'Carlos Mendoza', action: 'Acción ACPM vinculada automáticamente desde Evaluación Inicial 2.1.3 (EVAL-11)', newState: 'ABIERTA' }
    ]
  },

  // 19. Existente Preservada: ACPM-2026-009 (Vencida #3 - 2024-04-10)
  {
    id: 'acpm-009',
    code: 'ACPM-2026-009',
    findingId: 'find-009',
    findingCode: 'H-SST-009',
    originEntityCode: 'EVAL-16',
    originType: 'AUDITORIA',
    title: 'Evaluación ergonómica biomecánica de puestos administrativos con pantallas',
    originModule: 'SST',
    associatedRequirement: 'Decreto 1072/15 Art. 2.2.4.6.16 (Evaluación Inicial 2.1.3 - EVAL-16)',
    causeAnalysisMethod: '5_WHY',
    rootCauses: [
      'No se había priorizado el riesgo biomecánico en personal de oficina por baja accidentalidad aparente.'
    ],
    immediateAction: 'Aplicar encuesta de síntomas osteomusculares y ajustar alturas de monitores con soportes ergonómicos.',
    correctiveAction: 'Visita técnica de ergonomía con ARL Sura (método ROSA/RULA) e implementación de pausas activas dirigidas.',
    responsibleName: 'Líder SST y Médico Laboral IPS',
    responsibleEmail: 'medicina@andina.com.co',
    openDate: '2024-02-18',
    dueDate: '2024-04-10',
    priority: 'MEDIA',
    status: 'VENCIDA',
    stage: 'ANALISIS',
    evidences: [],
    history: [
      { id: 'h14', timestamp: '2024-02-18 14:45', userName: 'Carlos Mendoza', action: 'Acción ACPM vinculada automáticamente desde Evaluación Inicial 2.1.3 (EVAL-16)', newState: 'ABIERTA' }
    ]
  },

  // 20. Cerrada #3: ACPM-2026-010
  {
    id: 'acpm-010',
    code: 'ACPM-2026-010',
    findingId: 'find-010-ins',
    findingCode: 'INS-2026-003',
    originEntityCode: 'INS-2026-003',
    originType: 'INSPECCION',
    title: 'Instalación de guarda protectora en esmeril de banco taller metalmecánico',
    originModule: 'SST',
    associatedRequirement: 'Res. 2400 de 1979 Título IX De las Máquinas y Equipos',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Desgaste de pantalla acrílica original no reemplazada tras mantenimiento correctivo.'],
    immediateAction: 'Suspensión temporal del uso del esmeril hasta colocación de resguardo.',
    correctiveAction: 'Instalación de guarda perimetral de policarbonato de alta resistencia e interbloqueo eléctrico.',
    responsibleName: 'Ing. Carlos Mendoza (Líder SST)',
    responsibleEmail: 'sst@andina.com.co',
    openDate: '2024-09-10',
    dueDate: '2024-10-30',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [initialEvidences[0]],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Se inspeccionó el esmeril con micro-switch de seguridad operativo y protección visual completa.',
    verifiedAt: '2024-10-30 11:00',
    verifiedBy: 'Ing. Carlos Mendoza (Líder SST)',
    history: []
  },

  // 21. Cerrada #4: ACPM-2026-011
  {
    id: 'acpm-011',
    code: 'ACPM-2026-011',
    findingId: 'find-011-amb',
    findingCode: 'AUD-2026-007',
    originEntityCode: 'AUD-2026-007',
    originType: 'AUDITORIA',
    title: 'Hermetización de caseta de almacenamiento temporal de solventes',
    originModule: 'ENVIRONMENTAL',
    associatedRequirement: 'Decreto 1076 de 2015 Libro 2 Título 5 Prevención y Control de la Contaminación',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Junta de puerta deteriorada permitía escape de vapores volátiles hacia zona perimetral.'],
    immediateAction: 'Reubicación temporal de recipientes en bodega climatizada.',
    correctiveAction: 'Cambio de empaques ignífugos, instalación de extractor axial antichispa y rejillas de ventilación antideflagrantes.',
    responsibleName: 'L. Pérez',
    responsibleEmail: 'lperez@andina.com.co',
    openDate: '2024-08-01',
    dueDate: '2024-09-15',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Monitoreo de COVs en perímetro en 0.0 ppm. Extractor funcionando 24/7.',
    verifiedAt: '2024-09-12 14:30',
    verifiedBy: 'L. Pérez (Gestión Ambiental)',
    history: []
  },

  // 22. Cerrada #5: ACPM-2026-012
  {
    id: 'acpm-012',
    code: 'ACPM-2026-012',
    findingId: 'find-012-pesv',
    findingCode: 'REP-2026-008',
    originEntityCode: 'REP-2026-008',
    originType: 'REPORTE_TRABAJADOR',
    title: 'Calibración de tacógrafos y limitadores de velocidad en flota tractomulas',
    originModule: 'PESV',
    associatedRequirement: 'Res. 40595 de 2022 - Paso 18 Velocidades Seguras',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Descalibración por cambio de llantas a diferente perfil de rodadura.'],
    immediateAction: 'Alerta telemática a conductores sobre velocidad máxima permitida (80 km/h).',
    correctiveAction: 'Calibración en dinamómetro certificado y precintado electrónico en centralina ECM.',
    responsibleName: 'D. Sánchez',
    responsibleEmail: 'dsanchez@andina.com.co',
    openDate: '2024-10-01',
    dueDate: '2024-11-10',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Cero excesos de velocidad reportados en la plataforma GPS en los últimos 45 días.',
    verifiedAt: '2024-11-05 16:00',
    verifiedBy: 'D. Sánchez (Coordinador PESV)',
    history: []
  },

  // 23. Cerrada #6: ACPM-2026-013
  {
    id: 'acpm-013',
    code: 'ACPM-2026-013',
    findingId: 'find-013-aud',
    findingCode: 'AUD-2026-008',
    originEntityCode: 'AUD-2026-008',
    originType: 'AUDITORIA',
    title: 'Protocolo de bloqueo y etiquetado (LOTO) en tableros de fuerza 440V',
    originModule: 'SST',
    associatedRequirement: 'Resolución 5018 de 2019 Seguridad en Procesos Eléctricos',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Kits LOTO incompletos y candados no codificados de manera unipersonal.'],
    immediateAction: 'Prohibición de intervenciones eléctricas sin acompañamiento de supervisor.',
    correctiveAction: 'Dotación de 8 estaciones LOTO maestras, candados dieléctricos codificados y capacitación de 12 técnicos.',
    responsibleName: 'Marcela Rincón',
    responsibleEmail: 'marcela.rincon@andina.com.co',
    openDate: '2024-07-15',
    dueDate: '2024-08-30',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Auditoría en frío y caliente superada al 100%. Cumplimiento riguroso de 5 Reglas de Oro.',
    verifiedAt: '2024-08-15 11:30',
    verifiedBy: 'Dra. Marcela Rincón (HSEQ)',
    history: []
  },

  // 24. Cerrada #7: ACPM-2026-014
  {
    id: 'acpm-014',
    code: 'ACPM-2026-014',
    findingId: 'find-014-ins',
    findingCode: 'INS-2026-004',
    originEntityCode: 'INS-2026-004',
    originType: 'INSPECCION',
    title: 'Anclaje antivuelco en estanterías pesadas pasillo 4',
    originModule: 'SST',
    associatedRequirement: 'NTC 5649 Estanterías Metálicas. Tolerancias, Deformaciones y Holguras',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Pernos de anclaje expansivo cortados por roce accidental con uñas de montacargas.'],
    immediateAction: 'Descarga del 50% del peso en los niveles superiores del rack.',
    correctiveAction: 'Colocación de protectores de puntal en acero de 6mm y re-anclaje con perno químico epóxico Hilti.',
    responsibleName: 'Andrés Velasco',
    responsibleEmail: 'mantenimiento@andina.com.co',
    openDate: '2024-08-20',
    dueDate: '2024-09-30',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Prueba de tracción y verticalidad conforme norma NTC 5649.',
    verifiedAt: '2024-09-20 17:00',
    verifiedBy: 'Andrés Velasco (Mantenimiento)',
    history: []
  },

  // 25. Cerrada #8: ACPM-2026-015
  {
    id: 'acpm-015',
    code: 'ACPM-2026-015',
    findingId: 'find-015-iso',
    findingCode: 'AUD-2026-009',
    originEntityCode: 'AUD-2026-009',
    originType: 'AUDITORIA',
    title: 'Estandarización de fichas de control de cambios en procesos críticos',
    originModule: 'ISO_9001',
    associatedRequirement: 'ISO 9001:2015 Cláusula 6.3 Planificación de los Cambios',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Modificaciones de software y layout realizadas sin comité MOC previo.'],
    immediateAction: 'Socialización del procedimiento de Gestión del Cambio a gerentes de área.',
    correctiveAction: 'Digitalización del flujo MOC con aprobaciones secuenciales y evaluación de impacto SST/Ambiental.',
    responsibleName: 'J. Torres',
    responsibleEmail: 'jtorres@andina.com.co',
    openDate: '2024-09-05',
    dueDate: '2024-10-25',
    priority: 'MEDIA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Seis cambios evaluados a través de la plataforma sin desvíos normativos.',
    verifiedAt: '2024-10-18 15:00',
    verifiedBy: 'J. Torres (Calidad & HSEQ)',
    history: []
  },

  // 26. Cerrada #9: ACPM-2026-018
  {
    id: 'acpm-018',
    code: 'ACPM-2026-018',
    findingId: 'find-018-rep',
    findingCode: 'REP-2026-009',
    originEntityCode: 'REP-2026-009',
    originType: 'REPORTE_TRABAJADOR',
    title: 'Adecuación de ventilación y extracción en área de pintura electrostática',
    originModule: 'SST',
    associatedRequirement: 'Res. 2400/79 Art. 73 Ventilación en Lugares de Trabajo',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Filtros de mangas colmatados reduciendo el caudal de aspiración en cabina.'],
    immediateAction: 'Uso obligatorio de mascarilla 3M con filtro para vapores orgánicos y partículas.',
    correctiveAction: 'Sustitución de juego de mangas filtrantes e instalación de manómetro diferencial de presión.',
    responsibleName: 'Clara Domínguez',
    responsibleEmail: 'th@andina.com.co',
    openDate: '2024-10-10',
    dueDate: '2024-11-20',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Medición de velocidad de captura en cabina a 0.5 m/s según estándar ACGIH.',
    verifiedAt: '2024-11-12 16:30',
    verifiedBy: 'Dra. Marcela Rincón (HSEQ)',
    history: []
  },

  // 27. Cerrada #10: ACPM-2026-019
  {
    id: 'acpm-019',
    code: 'ACPM-2026-019',
    findingId: 'find-019-amb',
    findingCode: 'AUD-2026-010',
    originEntityCode: 'AUD-2026-010',
    originType: 'AUDITORIA',
    title: 'Actualización de permisos de vertimientos industriales ante autoridad ambiental',
    originModule: 'ENVIRONMENTAL',
    associatedRequirement: 'Decreto 1076 de 2015 Art. 2.2.3.3.5.1 Permiso de Vertimientos',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Cambio en la capacidad operativa de lavado no reportado en la memoria técnica.'],
    immediateAction: 'Ajuste del caudalímetro ultrasónico en canaleta Parshall.',
    correctiveAction: 'Radicación formal del expediente técnico actualizado ante la CAR con caracterización fisicoquímica acreditada IDEAM.',
    responsibleName: 'L. Pérez',
    responsibleEmail: 'lperez@andina.com.co',
    openDate: '2024-10-15',
    dueDate: '2024-11-30',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Resolución de renovación otorgada y archivada en matriz legal ambiental.',
    verifiedAt: '2024-11-25 10:00',
    verifiedBy: 'L. Pérez (Gestión Ambiental)',
    history: []
  },

  // 28. Cerrada #11: ACPM-2026-020
  {
    id: 'acpm-020',
    code: 'ACPM-2026-020',
    findingId: 'find-020-pesv',
    findingCode: 'INS-2026-005',
    originEntityCode: 'INS-2026-005',
    originType: 'INSPECCION',
    title: 'Reemplazo de cinturones de seguridad de tres puntos en camionetas de supervisión',
    originModule: 'PESV',
    associatedRequirement: 'Resolución 40595 de 2022 - Paso 14 Elementos de Seguridad Pasiva',
    causeAnalysisMethod: '5_WHY',
    rootCauses: ['Mecanismo de inercia trabado por polvo en dos vehículos que operan en vía destapada.'],
    immediateAction: 'Retiro temporal de los vehículos de rutas intermunicipales.',
    correctiveAction: 'Sustitución de retractores originales homologados y sellado de carcasas protectoras.',
    responsibleName: 'D. Sánchez',
    responsibleEmail: 'dsanchez@andina.com.co',
    openDate: '2024-11-01',
    dueDate: '2024-11-28',
    priority: 'ALTA',
    status: 'CERRADA',
    stage: 'CIERRE',
    evidences: [],
    verificationResult: 'EFICAZ',
    verificationNotes: 'Inspección física de los cinturones con bloqueo instantáneo a la desaceleración.',
    verifiedAt: '2024-11-28 14:00',
    verifiedBy: 'D. Sánchez (Coordinador PESV)',
    history: []
  }
];

export const initialTasks: Task[] = [
  {
    id: 'task-001',
    title: 'Verificación de Eficacia ACPM-2026-002 (Examen médico vial conductor)',
    module: 'PESV',
    type: 'ACPM',
    dueDate: '2026-04-04',
    responsible: 'Marcela Rincón',
    priority: 'CRITICA',
    status: 'PENDIENTE',
    siteName: 'Guayabal (Medellín)',
    linkedId: 'acpm-002'
  },
  {
    id: 'task-002',
    title: 'Inspección Periódica Mensual de Botiquines y Duchas de Emergencia',
    module: 'SST',
    type: 'INSPECCION',
    dueDate: '2026-04-05',
    responsible: 'Andrés Felipe Gómez Restrepo (Líder Brigadista)',
    priority: 'ALTA',
    status: 'PENDIENTE',
    siteName: 'Fontibón (Principal)'
  },
  {
    id: 'task-003',
    title: 'Consolidación de Pesajes PGIRS y Solicitud de Manifiestos de Carga',
    module: 'ENVIRONMENTAL',
    type: 'RESIDUOS',
    dueDate: '2026-04-06',
    responsible: 'Ing. Julián Torres',
    priority: 'MEDIA',
    status: 'PENDIENTE',
    siteName: 'Todas las Sedes'
  },
  {
    id: 'task-004',
    title: 'Revisión Técnica Mecánica Vehículo NPR WLM-452 (Vencimiento próximo)',
    module: 'PESV',
    type: 'MANTENIMIENTO',
    dueDate: '2026-04-12',
    responsible: 'Andrés Velasco',
    priority: 'ALTA',
    status: 'PENDIENTE',
    siteName: 'Fontibón (Principal)',
    linkedId: 'asset-veh-01'
  },
  {
    id: 'task-005',
    title: 'Auditoría Interna Cruzada Capítulos 8 y 9 ISO 9001 / 14001 / 45001',
    module: 'ISO_9001',
    type: 'AUDITORIA',
    dueDate: '2026-04-20',
    responsible: 'Auditor Externo Certificado',
    priority: 'ALTA',
    status: 'EN_PROGRESO',
    siteName: 'Fontibón (Principal)'
  },
  {
    id: 'task-pat-001',
    title: 'Plan Anual SST: Actualización y Revisión Anual de la Matriz Legal (PAT-004)',
    module: 'SST',
    type: 'PLAN_ANUAL',
    dueDate: '2026-04-10',
    responsible: 'Asesor Jurídico SST / Especialista',
    priority: 'ALTA',
    status: 'PENDIENTE',
    siteName: 'Todas las Sedes',
    linkedId: 'pat-act-004',
    linkedSubTab: 'ANNUAL_PLAN',
    linkedModuleCode: 'LEGAL_MATRIX'
  },
  {
    id: 'task-pat-002',
    title: 'Plan Anual SST: Inspección Periódica Planeada de Extintores y Gabinetes (PAT-007)',
    module: 'SST',
    type: 'PLAN_ANUAL',
    dueDate: '2026-04-18',
    responsible: 'Inspector SST / COPASST',
    priority: 'ALTA',
    status: 'PENDIENTE',
    siteName: 'Sede Principal y Bodegas',
    linkedId: 'pat-act-007',
    linkedSubTab: 'ANNUAL_PLAN',
    linkedModuleCode: 'INSPECTIONS'
  },
  {
    id: 'task-pat-003',
    title: 'Plan Anual SST: Taller de Prevención del Riesgo Biomecánico y Ergonomía (PAT-005)',
    module: 'SST',
    type: 'PLAN_ANUAL',
    dueDate: '2026-04-25',
    responsible: 'Fisioterapeuta / Especialista SST',
    priority: 'MEDIA',
    status: 'PENDIENTE',
    siteName: 'Operaciones Bodega',
    linkedId: 'pat-act-005',
    linkedSubTab: 'ANNUAL_PLAN',
    linkedModuleCode: 'TRAINING'
  }
];

export const initialAudits: Audit[] = [
  {
    id: 'audit-001',
    code: 'AUD-INT-2026-01',
    title: 'Auditoría Anual Integrada HSEQ (Res. 0312, Res. 40595 & Tri-Norma ISO)',
    module: 'INTEGRADO',
    scope: 'Sede Fontibón y Hub Medellín - Procesos Operativos, Mantenimiento y HSEQ',
    leadAuditor: 'Dra. Marcela Rincón (IRCA Lead Auditor)',
    auditDate: '2026-03-24',
    status: 'EN_EJECUCION',
    findingsGeneratedCount: 3,
    checklist: [
      {
        id: 'chk-1',
        requirementCode: 'Res. 0312 E1.1.1',
        requirementTitle: 'Responsable del Sistema de Gestión SST con licencia y curso 50h',
        standard: 'Resolución 0312 de 2019',
        status: 'CONFORME',
        auditorNotes: 'Se valida licencia profesional SST vigente No. 89452 de la líder del sistema y certificación del curso virtual de 50 horas actualizado a curso de 20 horas.',
        evidenceNotes: 'Archivo adjunto en repositorio de evidencias de talento humano.'
      },
      {
        id: 'chk-2',
        requirementCode: 'PESV Paso 8',
        requirementTitle: 'Evaluación y control de idoneidad de conductores (Exámenes y SIMIT)',
        standard: 'Resolución 40595 de 2022',
        status: 'NO_CONFORME',
        auditorNotes: 'Se evidenció conductor activo en ruta intermunicipal con certificado médico ocupacional vial vencido. Se emite hallazgo H-PESV-002.',
        evidenceNotes: 'Expediente digital auditado con fecha 10 de marzo de 2026.',
        findingGeneratedId: 'find-002'
      },
      {
        id: 'chk-3',
        requirementCode: 'ISO 14001:2015 8.1',
        requirementTitle: 'Control operacional ambiental para almacenamiento de residuos peligrosos',
        standard: 'ISO 14001:2015',
        status: 'NO_CONFORME',
        auditorNotes: 'Ausencia de dique de contención secundario en acopio de aceites lubricantes usados. Se genera hallazgo H-AMB-003.',
        evidenceNotes: 'Registro fotográfico tomado en patio norte de mantenimiento.',
        findingGeneratedId: 'find-003'
      },
      {
        id: 'chk-4',
        requirementCode: 'ISO 9001:2015 9.1.2',
        requirementTitle: 'Satisfacción del cliente y trazabilidad de entregas a tiempo (OTIF)',
        standard: 'ISO 9001:2015',
        status: 'OPORTUNIDAD_MEJORA',
        auditorNotes: 'El indicador OTIF se mide mensualmente (96.4%), pero no se analiza la correlación entre novedades mecánicas y retrasos en ruta.',
        evidenceNotes: 'Dashboard de despachos Q1 2026.'
      },
      {
        id: 'chk-5',
        requirementCode: 'Dec. 1072/15 2.2.4.6.25',
        requirementTitle: 'Planes de prevención, preparación y respuesta ante emergencias',
        standard: 'Decreto 1072 de 2015',
        status: 'CONFORME',
        auditorNotes: 'Brigadas conformadas y capacitadas. Simulacro anual ejecutado satisfactoriamente con acta y plan de mejora.',
        evidenceNotes: 'Acta de simulacro de evacuación 2025.'
      }
    ]
  }
];

export const initialGhgRecords: GhgEmissionRecord[] = [
  {
    id: 'ghg-001',
    scope: 1,
    period: '2026-Q1',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processName: 'Operaciones Logísticas',
    sourceCategory: 'Combustibles Fósiles Flota Propia (Diesel B10)',
    consumptionValue: 4250,
    consumptionUnit: 'Galones',
    emissionFactor: 10.21,
    factorSource: 'UPME Colombia / FECOC 2024 - Factor Oficial Diesel B10',
    factorYear: 2024,
    factorUnit: 'kg CO2eq / Galón',
    totalKgCO2eq: 43392.5,
    evidenceFileName: 'facturas_combustible_primax_q1.pdf'
  },
  {
    id: 'ghg-002',
    scope: 1,
    period: '2026-Q1',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processName: 'Mantenimiento de Flota',
    sourceCategory: 'Recarga y Fugas de Gas Refrigerante (R-134a)',
    consumptionValue: 12,
    consumptionUnit: 'Kilogramos',
    emissionFactor: 1430,
    factorSource: 'IPCC Sixth Assessment Report (AR6) - GWP 100 años',
    factorYear: 2023,
    factorUnit: 'kg CO2eq / kg R-134a',
    totalKgCO2eq: 17160,
    evidenceFileName: 'orden_servicio_climatizacion.pdf'
  },
  {
    id: 'ghg-003',
    scope: 2,
    period: '2026-Q1',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processName: 'Operaciones y Almacén',
    sourceCategory: 'Energía Eléctrica Red Interconectada Nacional (SIN)',
    consumptionValue: 28400,
    consumptionUnit: 'kWh',
    emissionFactor: 0.164,
    factorSource: 'XM Compañía de Expertos en Mercados - Factor de Emisión Red SIN 2024',
    factorYear: 2024,
    factorUnit: 'kg CO2eq / kWh',
    totalKgCO2eq: 4657.6,
    evidenceFileName: 'facturacion_enel_colombia_ene_mar.pdf'
  },
  {
    id: 'ghg-004',
    scope: 2,
    period: '2026-Q1',
    siteId: 'site-medellin',
    siteName: 'Guayabal (Medellín)',
    processName: 'Hub Regional',
    sourceCategory: 'Energía Eléctrica Red Interconectada Nacional (SIN)',
    consumptionValue: 11200,
    consumptionUnit: 'kWh',
    emissionFactor: 0.164,
    factorSource: 'XM Compañía de Expertos en Mercados - Factor SIN 2024',
    factorYear: 2024,
    factorUnit: 'kg CO2eq / kWh',
    totalKgCO2eq: 1836.8,
    evidenceFileName: 'factura_epm_q1.pdf'
  },
  {
    id: 'ghg-005',
    scope: 3,
    period: '2026-Q1',
    siteId: 'site-bogota',
    siteName: 'Fontibón (Principal)',
    processName: 'Gestión Ambiental',
    sourceCategory: 'Disposición de Residuos Ordinarios en Relleno Sanitario',
    consumptionValue: 3450,
    consumptionUnit: 'Kilogramos',
    emissionFactor: 0.58,
    factorSource: 'DEFRA / EPA Waste Model para Residuos Municipales Mixtos',
    factorYear: 2024,
    factorUnit: 'kg CO2eq / kg residuo',
    totalKgCO2eq: 2001.0,
    evidenceFileName: 'certificado_disposicion_relleno_dona_juana.pdf'
  }
];

export const initialPesvVehicles: PesvVehicle[] = [
  {
    id: 'v-01',
    plate: 'WLM-452',
    type: 'CAMION',
    brand: 'Chevrolet NPR Furgón',
    modelYear: 2021,
    soatExpiry: '2026-08-14',
    rtmExpiry: '2026-04-12',
    lastPreoperationalDate: '2026-03-30',
    assignedDriver: 'Javier Gómez (En revisión)',
    status: 'ALERTA_DOCUMENTAL'
  },
  {
    id: 'v-02',
    plate: 'SKR-890',
    type: 'CAMION',
    brand: 'Hino Dutro City',
    modelYear: 2023,
    soatExpiry: '2026-11-20',
    rtmExpiry: '2026-11-25',
    lastPreoperationalDate: '2026-03-30',
    assignedDriver: 'Mauricio Quintero',
    status: 'OPERATIVO'
  },
  {
    id: 'v-03',
    plate: 'EJK-12F',
    type: 'MOTOCICLETA',
    brand: 'Yamaha YBR 125',
    modelYear: 2022,
    soatExpiry: '2026-09-05',
    rtmExpiry: '2026-09-10',
    lastPreoperationalDate: '2026-03-30',
    assignedDriver: 'Diana Patricia Salazar',
    status: 'OPERATIVO'
  }
];

export const initialPesvDrivers: PesvDriver[] = [
  {
    id: 'd-01',
    fullName: 'Javier Gómez Restrepo',
    idNumber: '71.284.912',
    licenseNumber: 'CC71284912',
    licenseCategory: 'C2',
    licenseExpiry: '2028-05-18',
    simitPazYSalvo: true,
    medicalExamExpiry: '2026-03-10', // VENCIDO -> genera hallazgo y tarea
    defensiveDrivingTrainingDate: '2025-10-14',
    status: 'EN_OBSERVACION'
  },
  {
    id: 'd-02',
    fullName: 'Mauricio Quintero Beltrán',
    idNumber: '80.193.450',
    licenseNumber: 'CC80193450',
    licenseCategory: 'C2',
    licenseExpiry: '2027-12-01',
    simitPazYSalvo: true,
    medicalExamExpiry: '2026-09-15',
    defensiveDrivingTrainingDate: '2025-11-02',
    status: 'APTO'
  },
  {
    id: 'd-03',
    fullName: 'Diana Patricia Salazar',
    idNumber: '52.981.304',
    licenseNumber: 'CC52981304',
    licenseCategory: 'A2',
    licenseExpiry: '2029-01-20',
    simitPazYSalvo: true,
    medicalExamExpiry: '2026-11-10',
    defensiveDrivingTrainingDate: '2026-01-18',
    status: 'APTO'
  }
];

export const initialPgirsRecords: PgirsRecord[] = [
  {
    id: 'pg-01',
    date: '2026-03-25',
    wasteClassification: 'PELIGROSO_RESPEL',
    wasteName: 'Aceites Usados y Filtros Saturados de Motor',
    weightKg: 480,
    generatorArea: 'Taller de Mantenimiento Fontibón',
    authorizedGestor: 'EcoProcesos Ambientales S.A.S. E.S.P.',
    gestorNit: '830.123.456-1',
    certificateNumber: 'CERT-RESPEL-2026-089',
    disposalType: 'INCINERACION_TERMICA'
  },
  {
    id: 'pg-02',
    date: '2026-03-24',
    wasteClassification: 'APROVECHABLE',
    wasteName: 'Cartón Corrugado de Embalajes y Plástico Stretch Film',
    weightKg: 850,
    generatorArea: 'Bodega de Despachos y Devoluciones',
    authorizedGestor: 'Asociación de Recicladores de Fontibón (ARF)',
    gestorNit: '900.567.890-8',
    certificateNumber: 'CERT-REC-2026-142',
    disposalType: 'RECICLAJE'
  },
  {
    id: 'pg-03',
    date: '2026-03-26',
    wasteClassification: 'ORGANICO',
    wasteName: 'Restos de Alimentos Comedor de Empleados',
    weightKg: 210,
    generatorArea: 'Cafetería Central',
    authorizedGestor: 'BioCompost del Valle S.A.S.',
    gestorNit: '901.345.678-2',
    certificateNumber: 'BIO-2026-021',
    disposalType: 'COMPOSTAJE'
  }
];

export const initialSstHazards: SstHazardItem[] = [
  {
    id: 'haz-01',
    process: 'Operaciones Logísticas',
    activity: 'Cargue y descargue manual de cajas y mercancías pesadas',
    isRoutine: true,
    hazardClass: 'BIOMECANICO',
    hazardDescription: 'Manipulación manual de cargas superiores a 25 kg, posturas forzadas y movimientos repetitivos',
    possibleEffects: 'Desórdenes músculo-esqueléticos, lumbalgias agudas, hernias discales',
    deficiencyLevel: 6,
    exposureLevel: 3,
    severityLevel: 25,
    riskLevelInterpretation: 'II',
    acceptability: 'ACEPTABLE_CON_CONTROL',
    controls: {
      engineering: 'Adquisición de estibadoras eléctricas y mesas de tijera graduables',
      administrative: 'Pausas activas programadas de 8 minutos dos veces al día y rotación de puestos',
      epp: 'Faja lumbar (como recordatorio postural) y botas ergonómicas con plantilla anti-impacto'
    }
  },
  {
    id: 'haz-02',
    process: 'Operaciones Logísticas y Almacén',
    activity: 'Tránsito de montacargas y peatones en pasillos compartidos',
    isRoutine: true,
    hazardClass: 'CONDICIONES_SEGURIDAD',
    hazardDescription: 'Riesgo mecánico y locativo por atropellamiento, colisión o caída de carga estibada',
    possibleEffects: 'Traumatismos graves, fracturas, aplastamiento, fatalidad',
    deficiencyLevel: 6,
    exposureLevel: 4,
    severityLevel: 60,
    riskLevelInterpretation: 'I',
    acceptability: 'NO_ACEPTABLE',
    controls: {
      elimination: 'Segregación física total de pasillos peatonales mediante barreras antichoque de polímero',
      engineering: 'Sensores de proximidad con luz azul (blue spotlight) y radares de velocidad en montacargas a máx 10 km/h',
      administrative: 'Licencia obligatoria de operador, señalización vertical y demarcación vial interna',
      epp: 'Chaleco reflectivo clase 3 y casco de seguridad en zona de racks'
    }
  }
];
