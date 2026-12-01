// src/lib/prevention-controls-mock.ts
import {
  HierarchyControlApplication,
  BehaviorObservation,
  SafeWorkProcedure,
  SstHighRiskWorkPermit,
  PeriodicSafetyInspection,
  EquipmentAssetCard,
  MaintenanceWorkOrder,
  EppMatrixDefinition,
  EppDeliveryRecord,
  PreventionControlsProcedure
} from '@/types/prevention-controls';

/**
 * 1. Jerarquía de Medidas de Prevención y Control (Estándar 4.2.1 - Dec. 1072 Art. 2.2.4.6.24)
 */
export const initialHierarchyControls: HierarchyControlApplication[] = [
  {
    id: 'ctl-001',
    code: 'CTL-ING-001',
    hazardRefCode: 'PEL-MAN-002',
    processName: 'Mantenimiento Mecánico',
    activityName: 'Operación de compresores y herramientas neumáticas',
    hierarchyLevel: 'CONTROLES_INGENIERIA',
    controlTitle: 'Cabina Insonorizada y Silenciadores de Escape Neumático',
    technicalDescription: 'Instalación de cabina fonoabsorbente de doble pared con paneles de lana mineral de 50 mm para el compresor de tornillo principal de 25 HP, y acople de silenciadores de escape sinterizados en pistolas de impacto de 1 pulgada, logrando una atenuación en fuente de 14 dBA.',
    implementationDate: '2026-01-28',
    responsiblePerson: 'Ing. Mateo Gómez (Jefe de Taller)',
    verificationFrequency: 'MENSUAL',
    effectivenessStatus: 'ALTAMENTE_EFECTIVO',
    associatedCostCop: 18500000,
    lastInspectionDate: '2026-02-28'
  },
  {
    id: 'ctl-002',
    code: 'CTL-SUS-002',
    hazardRefCode: 'PEL-QUI-004',
    processName: 'Limpieza y Desengrase Industrial',
    activityName: 'Lavado de partes mecánicas y transmisiones',
    hierarchyLevel: 'SUSTITUCION',
    controlTitle: 'Sustitución de Solvente Clorado por Desengrasante Acuoso Biodegradable',
    technicalDescription: 'Reemplazo total del solvente hidrocarburo clorado por detergente bio-enzimático en base agua de pH neutro (Biodeg-Clean 3000), eliminando la emisión de compuestos orgánicos volátiles (COV) cancerígenos y el riesgo de inflamabilidad en el taller.',
    implementationDate: '2026-02-05',
    responsiblePerson: 'Ing. Químico Fernando Rincón',
    verificationFrequency: 'TRIMESTRAL',
    effectivenessStatus: 'ALTAMENTE_EFECTIVO',
    associatedCostCop: 4200000,
    lastInspectionDate: '2026-03-05'
  },
  {
    id: 'ctl-003',
    code: 'CTL-ING-003',
    hazardRefCode: 'PEL-ALT-005',
    processName: 'Operaciones de Bodega y Mantenimiento Locativo',
    activityName: 'Inspección de techos y cambio de reflectores',
    hierarchyLevel: 'CONTROLES_INGENIERIA',
    controlTitle: 'Pasarela Técnica con Barandas y Malla Anticaída en Cubierta',
    technicalDescription: 'Instalación de pasarela galvanizada con barandas perimetrales a 1.20 m, rodapié de 15 cm y malla electro-soldada inferior bajo tejas traslúcidas en 120 metros lineales de cubierta de bodega, permitiendo tránsito seguro sin requerir anclaje continuo.',
    implementationDate: '2026-02-12',
    responsiblePerson: 'Coordinador de Infraestructura',
    verificationFrequency: 'TRIMESTRAL',
    effectivenessStatus: 'ALTAMENTE_EFECTIVO',
    associatedCostCop: 34000000,
    lastInspectionDate: '2026-03-01'
  },
  {
    id: 'ctl-004',
    code: 'CTL-ADM-004',
    hazardRefCode: 'PEL-TRA-001',
    processName: 'Transporte de Carga Pesada',
    activityName: 'Conducción intermunicipal en rutas nacionales',
    hierarchyLevel: 'CONTROLES_ADMINISTRATIVOS',
    controlTitle: 'Protocolo de Telemetría GPS con Pausas Activas y Límite de 8 Horas',
    technicalDescription: 'Implementación de algoritmo de control de fatiga en plataforma GPS que alerta automáticamente a la central cuando el vehículo supera 4 horas continuas de encendido, bloqueando el despacho si el conductor no registra 45 minutos de reposo verificado.',
    implementationDate: '2026-01-15',
    responsiblePerson: 'Jefe de Operaciones y Flota',
    verificationFrequency: 'SEMANAL',
    effectivenessStatus: 'ALTAMENTE_EFECTIVO',
    associatedCostCop: 12800000,
    lastInspectionDate: '2026-03-10'
  },
  {
    id: 'ctl-005',
    code: 'CTL-ING-005',
    hazardRefCode: 'PEL-LOG-003',
    processName: 'Bodega y Almacenamiento',
    activityName: 'Cargue y descargue manual de estanterías',
    hierarchyLevel: 'CONTROLES_INGENIERIA',
    controlTitle: 'Mesa Elevadora Tipo Tijera y Transpaletas Eléctricas Asistidas',
    technicalDescription: 'Adquisición de dos mesas pantográficas móviles regulables en altura hasta 1.10 m para recepción de pallets pesados y tres transpaletas eléctricas asistidas de 1.5 toneladas, reduciendo el esfuerzo físico de levantamiento manual en un 80%.',
    implementationDate: '2026-02-20',
    responsiblePerson: 'Supervisor de Logística',
    verificationFrequency: 'MENSUAL',
    effectivenessStatus: 'ALTAMENTE_EFECTIVO',
    associatedCostCop: 26500000,
    lastInspectionDate: '2026-03-12'
  },
  {
    id: 'ctl-006',
    code: 'CTL-EPP-006',
    hazardRefCode: 'PEL-ELE-007',
    processName: 'Mantenimiento Eléctrico',
    activityName: 'Mantenimiento de tableros de distribución de 440V',
    hierarchyLevel: 'EPP',
    controlTitle: 'Traje de Protección contra Arco Eléctrico NFPA 70E (12 cal/cm²)',
    technicalDescription: 'Suministro de dotación especializada que incluye careta facial con mentonera anti-arco eléctrico ATPV 12 cal/cm², pasamontañas ignífugo de aramida, traje en tela Indura Ultra Soft y guantes dieléctricos Clase 0 con sobreguantes de cuero hidrófugo.',
    implementationDate: '2026-01-22',
    responsiblePerson: 'Líder SG-SST',
    verificationFrequency: 'SEMESTRAL',
    effectivenessStatus: 'ALTAMENTE_EFECTIVO',
    associatedCostCop: 8900000,
    lastInspectionDate: '2026-02-25'
  }
];

/**
 * 2. Observaciones de Comportamiento Seguro en Puesto de Trabajo (Estándar 4.2.2)
 */
export const initialBehaviorObservations: BehaviorObservation[] = [
  {
    id: 'obs-001',
    consecutive: 'OBS-2026-001',
    observationDate: '2026-02-10',
    observerName: 'Ing. Carlos Mendoza (Líder SST)',
    observerRole: 'Líder SG-SST',
    observedWorkerName: 'Carlos Mario Mendoza Beltrán',
    observedWorkerDocId: 'CC 79.912.445',
    observedWorkerRole: 'Mecánico de Mantenimiento Pesado',
    areaLocation: 'Taller Central - Fosa 2',
    activityObserved: 'Ajuste de amortiguador y cruceta en tractocamión',
    durationMinutes: 25,
    items: [
      {
        behaviorCategory: 'EPP',
        description: 'Uso de gafas de seguridad ANSI Z87.1 y guantes de nitrilo con soporte de corte nivel 3',
        result: 'SEGURO',
        comments: 'EPP en excelente estado y correctamente abrochado.'
      },
      {
        behaviorCategory: 'HERRAMIENTAS_EQUIPOS',
        description: 'Uso de soporte gato hidráulico con traba mecánica de seguridad y calzas en llantas',
        result: 'SEGURO',
        comments: 'Aplicó protocolo seguro de izaje vehicular.'
      },
      {
        behaviorCategory: 'POSTURA_ERGONOMICA',
        description: 'Postura de columna y flexión de rodillas al manipular barra de torque',
        result: 'EN_RIESGO',
        comments: 'Realizó torsión súbita de tronco con carga suspendida. Se retroalimenta alineación de columna.'
      },
      {
        behaviorCategory: 'LINEA_DE_FUEGO',
        description: 'Ubicación corporal fuera de la trayectoria de caída de piezas pesadas',
        result: 'SEGURO',
        comments: 'Mantuvo extremidades fuera del punto de pellizco.'
      }
    ],
    safeBehaviorsCount: 3,
    atRiskBehaviorsCount: 1,
    safetyIndexPercent: 75.0,
    immediateFeedbackProvided: true,
    workerCommitment: 'Me comprometo a solicitar apoyo a un compañero para girar piezas pesadas y evitar la rotación forzada del tronco.',
    supervisorSignatureHash: 'SIG-OBS-MENDOZA-8812',
    workerSignatureHash: 'SIG-OBS-RAMIREZ-7991'
  },
  {
    id: 'obs-002',
    consecutive: 'OBS-2026-002',
    observationDate: '2026-02-18',
    observerName: 'Javier Ramírez (Presidente COPASST)',
    observerRole: 'Presidente COPASST',
    observedWorkerName: 'Mariana Restrepo Morales',
    observedWorkerDocId: 'CC 1.036.920.145',
    observedWorkerRole: 'Operadora de Montacargas',
    areaLocation: 'Bodega Principal - Pasillos Centrales',
    activityObserved: 'Transporte de pallets de repuestos y estiba en rack nivel 3',
    durationMinutes: 30,
    items: [
      {
        behaviorCategory: 'EPP',
        description: 'Uso de cinturón de seguridad en cabina, botas de seguridad y chaleco reflectivo',
        result: 'SEGURO',
        comments: 'Cumple al 100% con la dotación establecida.'
      },
      {
        behaviorCategory: 'PROCEDIMIENTO_TRABAJO',
        description: 'Accionamiento de bocina en intersecciones ciegas y velocidad inferior a 10 km/h',
        result: 'SEGURO',
        comments: 'Excelente disciplina de conducción preventiva.'
      },
      {
        behaviorCategory: 'HERRAMIENTAS_EQUIPOS',
        description: 'Posición de uñas a 15 cm del piso durante el desplazamiento con carga',
        result: 'SEGURO',
        comments: 'Cumple estándar operacional de transporte de pallets.'
      },
      {
        behaviorCategory: 'LINEA_DE_FUEGO',
        description: 'Verificación de ausencia de peatones a 3 metros del radio de giro',
        result: 'SEGURO',
        comments: 'Detuvo el equipo cuando un auxiliar cruzó el pasillo.'
      }
    ],
    safeBehaviorsCount: 4,
    atRiskBehaviorsCount: 0,
    safetyIndexPercent: 100.0,
    immediateFeedbackProvided: true,
    workerCommitment: 'Continuar manteniendo la distancia preventiva con peatones y realizar el checklist preoperacional cada mañana.',
    supervisorSignatureHash: 'SIG-OBS-RAMIREZ-COP-102',
    workerSignatureHash: 'SIG-OBS-TORRES-5289'
  },
  {
    id: 'obs-003',
    consecutive: 'OBS-2026-003',
    observationDate: '2026-03-02',
    observerName: 'Supervisor de Patio Germán Mora',
    observerRole: 'Supervisor de Operaciones',
    observedWorkerName: 'Carlos Mario Mendoza Beltrán',
    observedWorkerDocId: 'CC 71.284.912',
    observedWorkerRole: 'Conductor de Tractocamión',
    areaLocation: 'Bahía de Carga 4 - Desenganche de Semirremolque',
    activityObserved: 'Aseguramiento de patines mecánicos y desconexión de mangueras de aire',
    durationMinutes: 20,
    items: [
      {
        behaviorCategory: 'EPP',
        description: 'Uso de guantes de carnaza y casco con barbuquejo en patio abierto',
        result: 'EN_RIESGO',
        comments: 'Tenía los guantes en el bolsillo al manipular la manivela de patines. Se ordenó colocárselos de inmediato.'
      },
      {
        behaviorCategory: 'PROCEDIMIENTO_TRABAJO',
        description: 'Colocación de cuñas en llantas traseras antes de desacoplar la quinta rueda',
        result: 'SEGURO',
        comments: 'Cuñas de poliuretano de alta resistencia instaladas correctamente.'
      },
      {
        behaviorCategory: 'HERRAMIENTAS_EQUIPOS',
        description: 'Despresurización controlada de mangueras rojas y azules de frenos de aire',
        result: 'SEGURO',
        comments: 'Cerró llaves de paso antes de desacoplar las cabezas de acople rápido.'
      }
    ],
    safeBehaviorsCount: 2,
    atRiskBehaviorsCount: 1,
    safetyIndexPercent: 66.7,
    immediateFeedbackProvided: true,
    workerCommitment: 'Utilizar siempre los guantes de carnaza para prevenir pellizcos y callosidades al operar la manivela de patines.',
    supervisorSignatureHash: 'SIG-OBS-MORA-SUP-44',
    workerSignatureHash: 'SIG-OBS-SALAMANCA-8033'
  }
];

/**
 * 3. Procedimientos de Trabajo Seguro y Permisos de Alto Riesgo (Estándar 4.2.3)
 */
export const initialSafeWorkProcedures: SafeWorkProcedure[] = [
  {
    id: 'pts-001',
    code: 'PTS-ALT-001',
    title: 'Procedimiento de Trabajo Seguro en Alturas (Cubiertas, Racks y Plataformas)',
    taskType: 'ALTURAS',
    version: 'V001',
    approvedDate: '2026-01-18',
    criticalSteps: [
      { stepNumber: 1, action: 'Inspección preoperacional de arnés, eslingas, conectores y líneas de vida con registro.', safetyControl: 'Descartar equipos con costuras rotas, corrosión o impactos previos.' },
      { stepNumber: 2, action: 'Verificación de condiciones meteorológicas en patio y cubiertas.', safetyControl: 'Suspender labor de inmediato si hay lluvia, llovizna o vientos > 30 km/h.' },
      { stepNumber: 3, action: 'Emisión y firma del Permiso de Trabajo en Alturas (PTA) en el sitio de la labor.', safetyControl: 'Requiere firma presencial del Coordinador de Alturas certificado.' },
      { stepNumber: 4, action: 'Delimitación y señalización del área inferior en un radio de 5 metros.', safetyControl: 'Cinta de peligro y conos para evitar paso de peatones bajo carga suspendida.' },
      { stepNumber: 5, action: 'Anclaje continuo del 100% mediante eslinga en Y con absorbedor de impacto.', safetyControl: 'Punto de anclaje certificado mínimo 5000 lbf (22.2 kN) por trabajador.' }
    ],
    mandatoryEpp: [
      'Arnés de cuerpo entero dieléctrico de 4 argollas ANSI Z359.11',
      'Eslinga en Y con absorbedor de choque ANSI Z359.13',
      'Casco dieléctrico Tipo II con barbuquejo de 3 puntos de sujeción',
      'Guantes con protección contra abrasión y calzado de seguridad con suela antideslizante'
    ],
    atmosphericTestingRequired: false,
    lockoutTagoutRequired: false,
    rescuePlanSummary: 'Disponibilidad inmediata de kit de rescate en alturas (Rollgliss R550), pértiga telescópica y rescatista certificado en tierra con tiempo de respuesta < 6 minutos.',
    status: 'VIGENTE'
  },
  {
    id: 'pts-002',
    code: 'PTS-ESP-002',
    title: 'Procedimiento para Ingreso Seguro a Espacios Confinados (Tanques y Cisternas)',
    taskType: 'ESPACIOS_CONFINADOS',
    version: 'V001',
    approvedDate: '2026-01-20',
    criticalSteps: [
      { stepNumber: 1, action: 'Aislamiento de tuberías y bloqueo de energías LOTO de válvulas de entrada/salida.', safetyControl: 'Colocación de bridas ciegas (comales) y candados de seguridad.' },
      { stepNumber: 2, action: 'Purga, desgasificación y ventilación mecánica forzada previa por 30 minutos.', safetyControl: 'Extractor neumático intrínsecamente seguro clase I div 1.' },
      { stepNumber: 3, action: 'Monitoreo atmosférico continuo multigas (O2, LEL, CO, H2S) en tres niveles (alto, medio y bajo).', safetyControl: 'O2 entre 19.5% y 23.5%, LEL < 10%, CO < 25 ppm, H2S < 10 ppm.' },
      { stepNumber: 4, action: 'Designación obligatoria de Vigía de Seguridad permanente en la entrada del manhole.', safetyControl: 'Prohibido que el vigía ingrese o abandone el punto de acceso.' },
      { stepNumber: 5, action: 'Ingreso con arnés de rescate conectado a trípode y sistema retráctil anticaída.', safetyControl: 'Trípode de aluminio con winche de rescate certificado.' }
    ],
    mandatoryEpp: [
      'Arnés de rescate con argollas en hombros clase R',
      'Detector multigas portátil personal de lectura directa',
      'Equipo de respiración autónoma (SCBA) o línea de aire asistida si hay riesgo residual',
      'Linterna frontal antiexplosión Intrinsically Safe'
    ],
    atmosphericTestingRequired: true,
    lockoutTagoutRequired: true,
    rescuePlanSummary: 'Rescate sin entrada mediante accionamiento de winche mecánico acoplado a trípode en menos de 3 minutos.',
    status: 'VIGENTE'
  },
  {
    id: 'pts-003',
    code: 'PTS-CAL-003',
    title: 'Procedimiento para Trabajos en Caliente, Soldadura y Oxicorte (NFPA 51B)',
    taskType: 'CALIENTE_SOLDADURA',
    version: 'V001',
    approvedDate: '2026-01-25',
    criticalSteps: [
      { stepNumber: 1, action: 'Inspección de 11 metros a la redonda para retiro o protección de materiales combustibles.', safetyControl: 'Mantas ignífugas de fibra de vidrio certificadas cubriendo drenajes y estibas.' },
      { stepNumber: 2, action: 'Verificación de extintor de polvo químico seco ABC de 20 lbs presurizado en el sitio.', safetyControl: 'Ubicado a menos de 3 metros del puesto de soldadura.' },
      { stepNumber: 3, action: 'Medición de gases inflamables si la labor se realiza cerca de tanques de combustible.', safetyControl: 'LEL 0% obligatorio.' },
      { stepNumber: 4, action: 'Vigilancia de fuego (Fire Watch) durante la labor y 30 minutos posteriores.', safetyControl: 'Vigía capacitado con extintor en mano inspeccionando posibles chispas ocultas.' }
    ],
    mandatoryEpp: [
      'Careta para soldador con visor fotosensible DIN 9-13',
      'Chaqueta y polainas de cuero descarne',
      'Guantes largos de soldador en carnaza con forro de algodón',
      'Respirador para humos metálicos 3M 8214 (N95 con capa de carbón)'
    ],
    atmosphericTestingRequired: true,
    lockoutTagoutRequired: false,
    rescuePlanSummary: 'Brigada contra incendios en alerta por radiotransmisor canal 2 con acceso a red de mangueras de 1.5 pulgadas.',
    status: 'VIGENTE'
  },
  {
    id: 'pts-004',
    code: 'PTS-LOT-004',
    title: 'Procedimiento de Bloqueo, Etiquetado y Desenergización Segura LOTO (OSHA 1910.147)',
    taskType: 'ENERGIA_PELIGROSA_LOTO',
    version: 'V001',
    approvedDate: '2026-02-01',
    criticalSteps: [
      { stepNumber: 1, action: 'Notificación formal a operadores de la máquina antes de iniciar el bloqueo.', safetyControl: 'Aviso verbal y registro en bitácora de turno.' },
      { stepNumber: 2, action: 'Parada programada del equipo mediante controles normales de operación.', safetyControl: 'Pulsador de parada normal.' },
      { stepNumber: 3, action: 'Aislamiento de fuentes de energía principales (eléctrica, neumática, hidráulica, mecánica).', safetyControl: 'Interruptor termomagnético en posición OFF y cierre de válvula neumática.' },
      { stepNumber: 4, action: 'Colocación de candado personal de seguridad y tarjeta roja de bloqueo "PELIGRO NO OPERAR".', safetyControl: 'Una llave por candado en poder exclusivo del técnico ejecutante.' },
      { stepNumber: 5, action: 'Disipación de energía residual almacenada (condensadores, resortes, aire atrapado).', safetyControl: 'Purga de líneas neumáticas y descarga a tierra.' },
      { stepNumber: 6, action: 'Prueba de energía cero (Verify Zero Energy State).', safetyControl: 'Intento de arranque infructuoso y medición con voltímetro calibrado.' }
    ],
    mandatoryEpp: [
      'Guantes dieléctricos Clase 0 con sobreguantes de cuero',
      'Gafas de seguridad con marco dieléctrico',
      'Multímetro digital categoría CAT IV 600V calibrado'
    ],
    atmosphericTestingRequired: false,
    lockoutTagoutRequired: true,
    rescuePlanSummary: 'Corte general de emergencia en subestación principal por personal electricista autorizado.',
    status: 'VIGENTE'
  }
];

export const initialWorkPermits: SstHighRiskWorkPermit[] = [
  {
    id: 'pta-001',
    permitNumber: 'PTA-2026-0038',
    taskType: 'ALTURAS',
    procedureCodeRef: 'PTS-ALT-001',
    locationDetails: 'Cubierta Nave Central Bodega 1 - Cumbrera Techo',
    startDate: '2026-02-24',
    startTime: '08:00',
    endDate: '2026-02-24',
    endTime: '12:30',
    descriptionOfWork: 'Cambio de 6 tejas traslúcidas de policarbonato y limpieza de canaletas de lluvia a 7.5 metros de altura.',
    issuerName: 'Ing. Carlos Mendoza (Coordinador de Alturas Lic. 4512)',
    issuerLicenseOrCert: 'Certificado Coordinador de Alturas No. SENA-ALT-2025-9981',
    workersAuthorized: [
      { workerName: 'Andrés Felipe Gómez Restrepo', docId: 'CC 1.018.993.411', medicalFitStatus: true, trainingCertNumber: 'TRAB-AUT-ALT-2025-412', signed: true },
      { workerName: 'Carlos Mario Mendoza Beltrán', docId: 'CC 71.284.912', medicalFitStatus: true, trainingCertNumber: 'TRAB-AUT-ALT-2025-413', signed: true }
    ],
    rescuerName: 'Rescatista Andrés Felipe Gómez Restrepo (SENA-RESC-2025)',
    preJobChecklist: [
      { checkItem: 'Inspección de arnés de cuerpo entero y eslingas en Y sin daños ni deformaciones', verified: true },
      { checkItem: 'Línea de vida horizontal de cumbrera inspeccionada y tensionada a 5000 lbf', verified: true },
      { checkItem: 'Condiciones meteorológicas favorables (Sin lluvia ni vientos fuertes)', verified: true },
      { checkItem: 'Área inferior acordonada con cinta de peligro y señalización de riesgo de caída', verified: true },
      { checkItem: 'Kit de rescate en alturas disponible y verificado al pie de la estructura', verified: true }
    ],
    status: 'CERRADO_CONFORME',
    closingRemarks: 'Trabajo concluido con éxito a las 12:15. Tejas instaladas y selladas. Todo el personal descendió de forma segura.',
    closedAt: '2026-02-24 12:20'
  },
  {
    id: 'pta-002',
    permitNumber: 'PTA-2026-0041',
    taskType: 'CALIENTE_SOLDADURA',
    procedureCodeRef: 'PTS-CAL-003',
    locationDetails: 'Taller Central - Bahía de Chasis y Carrocerías',
    startDate: '2026-03-04',
    startTime: '14:00',
    endDate: '2026-03-04',
    endTime: '17:00',
    descriptionOfWork: 'Refuerzo estructural de viga de tiro y quinta rueda de tractomula T-42 mediante soldadura eléctrica MIG/MAG.',
    issuerName: 'Ing. Mateo Gómez (Supervisor de Taller)',
    issuerLicenseOrCert: 'Licencia SST 9014-VALLE',
    workersAuthorized: [
      { workerName: 'Germán Darío Benítez', docId: 'CC 94.512.670', medicalFitStatus: true, trainingCertNumber: 'CERT-SOLD-SENA-2024-88', signed: true }
    ],
    rescuerName: 'Brigadista Andrés Felipe Gómez Restrepo',
    preJobChecklist: [
      { checkItem: 'Retiro o cobertura con mantas ignífugas de combustibles en radio de 11 metros', verified: true },
      { checkItem: 'Extintor ABC de 20 lbs verificado y listo para uso inmediato', verified: true },
      { checkItem: 'Mamparas móviles de protección visual contra radiación UV instaladas', verified: true },
      { checkItem: 'Tanques de diésel de la tractomula despresurizados y taponados a más de 3 metros', verified: true },
      { checkItem: 'Vigía de fuego (Fire Watch) designado durante la operación y 30 minutos post-labor', verified: true }
    ],
    atmosphericMeasurements: {
      oxygenPercent: 20.8,
      lelPercent: 0.0,
      carbonMonoxidePpm: 2.0,
      hydrogenSulfidePpm: 0.0,
      testingTime: '13:50',
      testerName: 'Ing. Mateo Gómez'
    },
    status: 'CERRADO_CONFORME',
    closingRemarks: 'Soldadura concluida a las 16:30. Vigía de fuego supervisó hasta las 17:05 sin detectar rescoldos.',
    closedAt: '2026-03-04 17:10'
  },
  {
    id: 'pta-003',
    permitNumber: 'PTA-2026-0045',
    taskType: 'ENERGIA_PELIGROSA_LOTO',
    procedureCodeRef: 'PTS-LOT-004',
    locationDetails: 'Subestación Eléctrica y Centro de Control de Motores (CCM)',
    startDate: '2026-03-12',
    startTime: '07:30',
    endDate: '2026-03-12',
    endTime: '11:00',
    descriptionOfWork: 'Mantenimiento preventivo, reapriete de bornes y limpieza de barrajes en tablero principal 440V del compresor.',
    issuerName: 'Ing. Carlos Mendoza (Líder SST)',
    issuerLicenseOrCert: 'Licencia SST 4512-VALLE',
    workersAuthorized: [
      { workerName: 'Hernán Darío Quintero (Electricista)', docId: 'CC 71.884.210', medicalFitStatus: true, trainingCertNumber: 'CONALREC-TE-8841-BOG', signed: true }
    ],
    rescuerName: 'Brigadista Andrés Felipe Gómez Restrepo',
    preJobChecklist: [
      { checkItem: 'Notificación previa a usuarios de la planta y corte de interruptor principal', verified: true },
      { checkItem: 'Instalación de candado de bloqueo rojo y tarjeta personal de identificación', verified: true },
      { checkItem: 'Verificación de ausencia de tensión (energía cero) con voltímetro CAT IV calibrado', verified: true },
      { checkItem: 'Puesta a tierra provisional en las tres fases para derivar cargas estáticas', verified: true },
      { checkItem: 'Uso de traje contra arco eléctrico y careta NFPA 70E para apertura inicial de puerta', verified: true }
    ],
    status: 'APROBADO_ACTIVO'
  }
];

/**
 * 4. Inspecciones Periódicas de Seguridad con el COPASST (Estándar 4.2.4)
 */
export const initialSafetyInspections: PeriodicSafetyInspection[] = [
  {
    id: 'insp-001',
    consecutive: 'INSP-2026-001',
    inspectionDate: '2026-02-15',
    category: 'EQUIPOS_EMERGENCIA_EXTINTORES_BOTIQUINES',
    areaLocation: 'Toda la Empresa (Sede Principal, Bodegas y Taller)',
    scheduledFrequency: 'MENSUAL',
    inspectors: {
      sstLeaderName: 'Ing. Carlos Mendoza',
      copasstRepresentativeName: 'Javier Ramírez (Presidente COPASST)',
      areaSupervisorName: 'Germán Mora'
    },
    copasstActaRef: 'Acta COPASST Ordinaria No. 02-2026',
    checklistItems: [
      { id: 'c-1', question: 'Extintores ubicados a altura máxima de 1.50 m sobre el nivel del suelo (NFPA 10)', status: 'CONFORME' },
      { id: 'c-2', question: 'Presurización correcta en manómetro (Aguja en zona verde)', status: 'CONFORME' },
      { id: 'c-3', question: 'Sello de seguridad y pasador metálico intactos sin alteración', status: 'CONFORME' },
      { id: 'c-4', question: 'Extintor No. 14 de muelle exterior presenta manguera agrietada y tarjeta vencida', status: 'NO_CONFORME', severity: 'MAYOR', findingDescription: 'Manguera de descarga reseca con riesgo de fuga de polvo.', correctiveAction: 'Recarga y sustitución inmediata de manguera con proveedor certificado.' },
      { id: 'c-5', question: 'Botiquines de primeros auxilios con dotación completa según Resolución 0705 de 2007', status: 'CONFORME' },
      { id: 'c-6', question: 'Camillas rígidas espinales con correas tipo araña y collarín cervical ajustable', status: 'CONFORME' }
    ],
    compliancePercentage: 83.3,
    criticalFindingsCount: 0,
    totalFindingsCount: 1,
    linkedAcpmIds: ['ACPM-2026-016'],
    status: 'CON_HALLAZGOS_EN_ACPM'
  },
  {
    id: 'insp-002',
    consecutive: 'INSP-2026-002',
    inspectionDate: '2026-02-22',
    category: 'MAQUINARIA_PESADA_MONTACARGAS',
    areaLocation: 'Bodega Principal y Patio de Maniobras',
    scheduledFrequency: 'MENSUAL',
    inspectors: {
      sstLeaderName: 'Ing. Carlos Mendoza',
      copasstRepresentativeName: 'Diana Torres (Miembro COPASST)',
      areaSupervisorName: 'Jefe de Bodega'
    },
    copasstActaRef: 'Acta COPASST Ordinaria No. 02-2026',
    checklistItems: [
      { id: 'm-1', question: 'Alarma de reversa sonora audible a más de 15 metros de distancia', status: 'CONFORME' },
      { id: 'm-2', question: 'Luz estroboscópica ámbar giratoria o destellante en funcionamiento', status: 'CONFORME' },
      { id: 'm-3', question: 'Cinturón de seguridad de cabina operativo con retráctil funcional', status: 'CONFORME' },
      { id: 'm-4', question: 'Espejos retrovisores panorámicos limpios y sin rajaduras', status: 'CONFORME' },
      { id: 'm-5', question: 'Uñas de montacargas sin fisuras ni desgaste > 10% en talón (ASME B56.1)', status: 'CONFORME' },
      { id: 'm-6', question: 'Ausencia de fugas hidráulicas en cilindros de elevación y mástil', status: 'CONFORME' }
    ],
    compliancePercentage: 100.0,
    criticalFindingsCount: 0,
    totalFindingsCount: 0,
    linkedAcpmIds: [],
    status: 'EJECUTADA_CONFORME'
  },
  {
    id: 'insp-003',
    consecutive: 'INSP-2026-003',
    inspectionDate: '2026-03-05',
    category: 'LOCATIVA_ORDEN_Y_ASEO_5S',
    areaLocation: 'Taller Central de Mantenimiento y Patio de Repuestos',
    scheduledFrequency: 'MENSUAL',
    inspectors: {
      sstLeaderName: 'Ing. Carlos Mendoza',
      copasstRepresentativeName: 'Javier Ramírez (Presidente COPASST)',
      areaSupervisorName: 'Ing. Mateo Gómez'
    },
    copasstActaRef: 'Acta COPASST Ordinaria No. 03-2026',
    checklistItems: [
      { id: 'l-1', question: 'Pasillos y vías peatonales demarcados en amarillo tráfico y 100% despejados', status: 'CONFORME' },
      { id: 'l-2', question: 'Derrame de aceite hidráulico en fosa 1 sin material absorbente', status: 'NO_CONFORME', severity: 'CRITICA', findingDescription: 'Charco de aceite resbaladizo cerca de la escalera de la fosa.', correctiveAction: 'Aplicación de aserrín/absorbente biodegradable y desengrasante inmediato.' },
      { id: 'l-3', question: 'Herramientas manuales ordenadas en tableros silueteados o cajas portaherramientas', status: 'CONFORME' },
      { id: 'l-4', question: 'Canecas de basura con código de colores Res. 2184/19 y bolsas adecuadas', status: 'CONFORME' },
      { id: 'l-5', question: 'Baterías sanitarias limpias y con dotación completa de jabón y toallas', status: 'CONFORME' }
    ],
    compliancePercentage: 80.0,
    criticalFindingsCount: 1,
    totalFindingsCount: 1,
    linkedAcpmIds: ['ACPM-2026-024'],
    status: 'CON_HALLAZGOS_EN_ACPM'
  }
];

/**
 * 5. Mantenimiento Preventivo y Correctivo (Estándar 4.2.5)
 */
export const initialEquipmentCards: EquipmentAssetCard[] = [
  {
    id: 'ast-001',
    assetCode: 'MAQ-MONT-01',
    assetName: 'Montacargas Eléctrico Contrabalanzeado 2.5 Ton',
    category: 'MAQUINARIA_PESADA',
    brand: 'Toyota Material Handling',
    model: '8FBCU25 (48V)',
    serialNumber: 'TYT-8FBCU-99214',
    locationArea: 'Bodega Principal',
    purchaseDate: '2023-05-15',
    warrantyExpiry: '2025-05-15',
    technicalSpecs: 'Capacidad 2500 kg a centro de carga de 600 mm, mástil triplex levante 4.80 m, batería de tracción 48V 750Ah.',
    maintenanceIntervalDays: 90,
    lastMaintenanceDate: '2026-01-10',
    nextScheduledDate: '2026-04-10',
    operationalStatus: 'OPERATIVO_SEGURO'
  },
  {
    id: 'ast-002',
    assetCode: 'MAQ-MONT-02',
    assetName: 'Montacargas de Combustión Gas GLP 3.0 Ton',
    category: 'MAQUINARIA_PESADA',
    brand: 'Caterpillar',
    model: 'GP30N',
    serialNumber: 'CAT-GP30-77140',
    locationArea: 'Patio de Carga y Maniobras',
    purchaseDate: '2022-11-20',
    warrantyExpiry: '2024-11-20',
    technicalSpecs: 'Motor Nissan K25 GLP, capacidad 3000 kg, mástil duplex 3.70 m con desplazador lateral.',
    maintenanceIntervalDays: 60,
    lastMaintenanceDate: '2026-02-05',
    nextScheduledDate: '2026-04-05',
    operationalStatus: 'OPERATIVO_SEGURO'
  },
  {
    id: 'ast-003',
    assetCode: 'MAQ-COMP-01',
    assetName: 'Compresor de Aire de Tornillo Rotativo 25 HP',
    category: 'MAQUINARIA_PESADA',
    brand: 'Atlas Copco',
    model: 'GA 18 VSD+',
    serialNumber: 'AC-GA18-552109',
    locationArea: 'Cuarto Técnico de Taller',
    purchaseDate: '2024-03-10',
    warrantyExpiry: '2026-03-10',
    technicalSpecs: 'Velocidad variable VSD, presión máxima 13 bar, caudal 110 CFM, motor IE4 súper premium.',
    maintenanceIntervalDays: 180,
    lastMaintenanceDate: '2025-10-15',
    nextScheduledDate: '2026-04-15',
    operationalStatus: 'OPERATIVO_SEGURO'
  },
  {
    id: 'ast-004',
    assetCode: 'VEH-TRAC-01',
    assetName: 'Tractocamión Kenworth T800 6x4 (Placa T-01)',
    category: 'VEHICULO_CARGA',
    brand: 'Kenworth de la Montaña',
    model: 'T800 Modular',
    serialNumber: 'KW-T800-449120',
    locationArea: 'Flota Nacional',
    purchaseDate: '2023-08-12',
    warrantyExpiry: '2026-08-12',
    technicalSpecs: 'Motor Cummins X15 500 HP, transmisión Eaton Fuller 18 velocidades, freno de motor Jacobs, telemetría ADAS.',
    maintenanceIntervalDays: 45,
    lastMaintenanceDate: '2026-02-14',
    nextScheduledDate: '2026-03-30',
    operationalStatus: 'OPERATIVO_SEGURO'
  },
  {
    id: 'ast-005',
    assetCode: 'HER-PIST-01',
    assetName: 'Pistola de Impacto Neumática 1 Pulgada para Llantas',
    category: 'HERRAMIENTA_PODER',
    brand: 'Ingersoll Rand',
    model: '285B-6 Heavy Duty',
    serialNumber: 'IR-285B-88120',
    locationArea: 'Banco de Llanteo - Taller',
    purchaseDate: '2024-06-01',
    warrantyExpiry: '2025-06-01',
    technicalSpecs: 'Torque máximo 2000 Nm, yunque extendido 6 pulgadas, conexión 1/2 NPT.',
    maintenanceIntervalDays: 30,
    lastMaintenanceDate: '2026-02-28',
    nextScheduledDate: '2026-03-28',
    operationalStatus: 'OPERATIVO_SEGURO'
  }
];

export const initialMaintenanceOrders: MaintenanceWorkOrder[] = [
  {
    id: 'ot-001',
    orderNumber: 'OT-2026-0034',
    assetCode: 'MAQ-MONT-01',
    assetName: 'Montacargas Eléctrico 2.5 Ton',
    type: 'PREVENTIVO',
    creationDate: '2026-01-08',
    executionDate: '2026-01-10',
    technicianName: 'Técnico Especialista Ricardo Mora',
    contractorCompany: 'Equipos Hidráulicos y Logísticos S.A.S.',
    descriptionOfWork: 'Mantenimiento preventivo de 500 horas: Verificación de niveles de electrolito de batería, engrase de rodamientos de mástil, calibración de zapatas de freno y prueba de micro-interruptor de asiento.',
    partsReplaced: ['Filtro de retorno hidráulico', 'Juego de zapatas de freno traseras'],
    safetyTestsCompleted: true,
    costCop: 1450000,
    status: 'EJECUTADA_CONFORME',
    signedBySupervisor: true
  },
  {
    id: 'ot-002',
    orderNumber: 'OT-2026-0052',
    assetCode: 'MAQ-MONT-02',
    assetName: 'Montacargas a Gas GLP 3.0 Ton',
    type: 'PREVENTIVO',
    creationDate: '2026-02-03',
    executionDate: '2026-02-05',
    technicianName: 'Mecánico Industrial Fernando Osorio',
    contractorCompany: 'ServiMontacargas del Valle',
    descriptionOfWork: 'Afinación de motor Nissan K25, cambio de bujías, diafragma del vaporizador de gas GLP, purga del radiador y prueba de emisión de gases de escape CO.',
    partsReplaced: ['Kit de reparación vaporizador Impco', 'Bujías de platino', 'Filtro de aire'],
    safetyTestsCompleted: true,
    costCop: 980000,
    status: 'EJECUTADA_CONFORME',
    signedBySupervisor: true
  },
  {
    id: 'ot-003',
    orderNumber: 'OT-2026-0068',
    assetCode: 'VEH-TRAC-01',
    assetName: 'Tractocamión Kenworth T800',
    type: 'PREVENTIVO',
    creationDate: '2026-02-12',
    executionDate: '2026-02-14',
    technicianName: 'Mecánico Diésel Senior Hernán Arango',
    descriptionOfWork: 'Mantenimiento B de 20.000 km: Cambio de aceite sintético 15W-40 (12 galones), filtros de combustible Fleetguard, engrase de cardán y calibración de frenos ABS bendix.',
    partsReplaced: ['Filtros de aceite LF14000NN', 'Filtro separador de agua FS19764', 'Aceite Mobil Delvac'],
    safetyTestsCompleted: true,
    costCop: 3850000,
    status: 'EJECUTADA_CONFORME',
    signedBySupervisor: true
  },
  {
    id: 'ot-004',
    orderNumber: 'OT-2026-0079',
    assetCode: 'HER-PIST-01',
    assetName: 'Pistola Neumática 1 Pulgada',
    type: 'CORRECTIVO',
    creationDate: '2026-02-26',
    executionDate: '2026-02-28',
    technicianName: 'Técnico de Herramientas Carlos Varela',
    descriptionOfWork: 'Cambio de paletas rotativas desgastadas y oring de válvula de gatillo que presentaba fuga de aire y pérdida de torque.',
    partsReplaced: ['Kit de paletas fenólicas IR', 'Juego de sellos O-ring'],
    safetyTestsCompleted: true,
    costCop: 340000,
    status: 'EJECUTADA_CONFORME',
    signedBySupervisor: true
  }
];

/**
 * 6. Gestión Integral, Matriz y Entrega de EPP (Estándar 4.2.6)
 */
export const initialEppCatalog: EppMatrixDefinition[] = [
  {
    id: 'epp-001',
    eppCode: 'EPP-CAS-01',
    eppName: 'Casco de Seguridad Dieléctrico Tipo I Clase E con Barbuquejo',
    bodyZone: 'CABEZA',
    standardNormativeCert: 'ANSI Z89.1-2014 Tipo I Clase E / NTC 1523',
    technicalFeatures: 'Polietileno de alta densidad (HDPE), suspensión de 4 puntos tipo trinquete, dieléctrico hasta 20.000 voltios, barbuquejo de 3 puntos con mentonera.',
    targetJobRoles: ['Conductor de Tractocamión', 'Auxiliar de Bodega', 'Mecánico de Taller', 'Operador de Montacargas'],
    protectionAgainstHazards: 'Impacto vertical de objetos, golpes contra estructuras fijas y contacto accidental con conductores energizados.',
    estimatedUsefulLifeDays: 730, // 2 años
    maintenanceInstructions: 'Limpieza con agua tibia y jabón neutro. No usar solventes. Inspeccionar semanalmente ausencia de fisuras.'
  },
  {
    id: 'epp-002',
    eppCode: 'EPP-GAF-02',
    eppName: 'Gafas de Seguridad con Marco Flexible y Lente Claro Anti-empañante',
    bodyZone: 'OJOS_Y_ROSTRO',
    standardNormativeCert: 'ANSI Z87.1-2020 High Impact / NTC 1825',
    technicalFeatures: 'Policarbonato óptico grado 1, protección 99.9% UV, recubrimiento antirrayadura y antiempañante (DX), patillas ajustables.',
    targetJobRoles: ['Todos los trabajadores operativos y conductores'],
    protectionAgainstHazards: 'Proyección de partículas, esquirlas metálicas, polvo en suspensión y radiación ultravioleta.',
    estimatedUsefulLifeDays: 180, // 6 meses
    maintenanceInstructions: 'Lavar con agua y secar con paño de microfibra suave. Guardar en estuche de tela cuando no esté en uso.'
  },
  {
    id: 'epp-003',
    eppCode: 'EPP-AUD-03',
    eppName: 'Protector Auditivo Tipo Copa para Acoplar a Casco (NRR 27 dB)',
    bodyZone: 'AUDICION',
    standardNormativeCert: 'ANSI S3.19-1974 / NTC 2272',
    technicalFeatures: 'Copas de ABS de alta rigidez con almohadillas rellenas de gel/espuma de baja presión, brazos pivotantes ajustables a ranura de casco.',
    targetJobRoles: ['Mecánicos de Taller', 'Operadores de Montacargas', 'Personal en Patio de Maniobras'],
    protectionAgainstHazards: 'Niveles de ruido continuo y de impacto superiores a 85 dBA.',
    estimatedUsefulLifeDays: 365,
    maintenanceInstructions: 'Limpiar almohadillas con paño húmedo. Reemplazar kit de almohadillas cada 6 meses por desgaste.'
  },
  {
    id: 'epp-004',
    eppCode: 'EPP-RES-04',
    eppName: 'Respirador Reutilizable Media Cara con Filtros Mixtos',
    bodyZone: 'RESPIRATORIA',
    standardNormativeCert: 'NIOSH 42 CFR 84 / NTC 1584',
    technicalFeatures: 'Silcona hipoalergénica con sello facial ergonómico, arnés de cabeza con soporte de cuatro puntos, cartuchos para vapores orgánicos y prefiltros P95.',
    targetJobRoles: ['Mecánicos en Lavado', 'Personal en Cuarto de Baterías'],
    protectionAgainstHazards: 'Inhalación de vapores orgánicos, aerosoles de solventes y neblinas químicas.',
    estimatedUsefulLifeDays: 730,
    maintenanceInstructions: 'Lavar pieza facial sin cartuchos con agua tibia y jabón. Guardar en bolsa hermética para evitar saturación de carbón activado.'
  },
  {
    id: 'epp-005',
    eppCode: 'EPP-GUA-05',
    eppName: 'Guantes de Nitrilo con Soporte Textil y Agarre Antideslizante',
    bodyZone: 'MANOS_Y_BRAZOS',
    standardNormativeCert: 'EN 388:2016 (4131X) / NTC 2190',
    technicalFeatures: 'Recubrimiento de micro-espuma de nitrilo en palma y dedos sobre forro de nylon spandex calibre 15, transpirable y resistente a hidrocarburos.',
    targetJobRoles: ['Auxiliares de Bodega', 'Conductores de Carga', 'Mecánicos en Ensamble'],
    protectionAgainstHazards: 'Abrasión mecánica, pellizcos leves, contacto con aceites y resbalamiento de cajas.',
    estimatedUsefulLifeDays: 60,
    maintenanceInstructions: 'Lavar a mano y secar a la sombra. Descartar si presenta desgarros en las costuras.'
  },
  {
    id: 'epp-006',
    eppCode: 'EPP-BOT-06',
    eppName: 'Bota de Seguridad con Puntera Composite y Suela Antideslizante',
    bodyZone: 'PIES_Y_PIERNAS',
    standardNormativeCert: 'ASTM F2413-18 M/I/C EH / NTC ISO 20345',
    technicalFeatures: 'Cuero flor hidrofugado 2.0 mm, puntera de seguridad composite no metálica (200 Joules), suela de poliuretano bidensidad antideslizante SRC, dieléctrica 18 kV.',
    targetJobRoles: ['Todos los trabajadores operativos, mecánicos y conductores'],
    protectionAgainstHazards: 'Impacto y compresión de carga sobre dedos, caída de objetos, resbalones en hidrocarburos y choque eléctrico.',
    estimatedUsefulLifeDays: 365,
    maintenanceInstructions: 'Limpieza periódica con betún neutro. No exponer al calor directo para secado.'
  }
];

export const initialEppDeliveries: EppDeliveryRecord[] = [
  {
    id: 'dot-001',
    consecutive: 'DOT-2026-0041',
    deliveryDate: '2026-01-20',
    workerName: 'Carlos Mario Mendoza Beltrán',
    workerDocId: 'CC 79.912.445',
    workerJobRole: 'Mecánico de Taller Pesado',
    deliveryReason: 'DOTACION_INICIAL',
    itemsDelivered: [
      { eppCode: 'EPP-CAS-01', eppName: 'Casco de Seguridad Dieléctrico Tipo I', quantity: 1, brand: 'Steelpro', certCode: 'ANSI Z89.1' },
      { eppCode: 'EPP-GAF-02', eppName: 'Gafas de Seguridad Lente Claro Anti-empañante', quantity: 2, brand: '3M SecureFit', certCode: 'ANSI Z87.1' },
      { eppCode: 'EPP-AUD-03', eppName: 'Protector Auditivo Copa NRR 27 dB', quantity: 1, brand: '3M Peltor X4P3E', certCode: 'ANSI S3.19' },
      { eppCode: 'EPP-BOT-06', eppName: 'Bota de Seguridad Puntera Composite Talla 41', quantity: 1, brand: 'Robusta Titanio', certCode: 'ASTM F2413' }
    ],
    trainingOnUseReceived: true,
    workerDigitalSignatureHash: 'SIG-EPP-RAMIREZ-79912445-2026',
    deliveryIssuerName: 'Marcela Rincón (Líder SST)'
  },
  {
    id: 'dot-002',
    consecutive: 'DOT-2026-0042',
    deliveryDate: '2026-01-20',
    workerName: 'Mariana Restrepo Morales',
    workerDocId: 'CC 1.036.920.145',
    workerJobRole: 'Operadora de Montacargas',
    deliveryReason: 'DOTACION_INICIAL',
    itemsDelivered: [
      { eppCode: 'EPP-CAS-01', eppName: 'Casco de Seguridad Dieléctrico Tipo I', quantity: 1, brand: 'Steelpro', certCode: 'ANSI Z89.1' },
      { eppCode: 'EPP-GAF-02', eppName: 'Gafas de Seguridad Lente Claro Anti-empañante', quantity: 1, brand: '3M SecureFit', certCode: 'ANSI Z87.1' },
      { eppCode: 'EPP-GUA-05', eppName: 'Guantes Nitrilo Forro Nylon Talla 8', quantity: 3, brand: 'Ansell HyFlex', certCode: 'EN 388' },
      { eppCode: 'EPP-BOT-06', eppName: 'Bota de Seguridad Puntera Composite Talla 37', quantity: 1, brand: 'Robusta Titanio', certCode: 'ASTM F2413' }
    ],
    trainingOnUseReceived: true,
    workerDigitalSignatureHash: 'SIG-EPP-TORRES-52890114-2026',
    deliveryIssuerName: 'Marcela Rincón (Líder SST)'
  },
  {
    id: 'dot-003',
    consecutive: 'DOT-2026-0078',
    deliveryDate: '2026-02-25',
    workerName: 'Carlos Mario Mendoza Beltrán',
    workerDocId: 'CC 71.284.912',
    workerJobRole: 'Conductor de Tractocamión',
    deliveryReason: 'REPOSICION_DESGASTE',
    itemsDelivered: [
      { eppCode: 'EPP-GAF-02', eppName: 'Gafas de Seguridad Lente Claro (Reposición por rayaduras)', quantity: 1, brand: '3M SecureFit', certCode: 'ANSI Z87.1' },
      { eppCode: 'EPP-GUA-05', eppName: 'Guantes de Nitrilo Antideslizante Talla 9', quantity: 2, brand: 'Ansell HyFlex', certCode: 'EN 388' }
    ],
    trainingOnUseReceived: true,
    workerDigitalSignatureHash: 'SIG-EPP-SALAMANCA-80334890-2026',
    deliveryIssuerName: 'Coordinador de Despachos'
  }
];

/**
 * 7. Procedimiento Institucional de 18 Secciones (PR-SGSST-CTL-001)
 */
export const initialPreventionControlsProcedure: PreventionControlsProcedure = {
  code: 'PR-SGSST-CTL-001',
  title: 'Procedimiento Oficial para la Aplicación de Medidas de Prevención y Control Jerarquizadas, Permisos de Alto Riesgo, Inspecciones Periódicas, Mantenimiento y Gestión Integral de EPP',
  version: 'V001',
  approvalDate: '2026-01-22',
  sections: [
    {
      id: 1,
      title: '1. Objeto',
      content: 'Establecer los estándares, metodologías operativas y controles requeridos para implementar de manera rigurosa las medidas de prevención y control jerarquizadas, asegurar la estandarización de tareas críticas mediante permisos de trabajo seguro (alturas, confinados, caliente, LOTO), ejecutar inspecciones periódicas de seguridad con el COPASST, garantizar el programa de mantenimiento preventivo y correctivo, y gestionar la matriz, suministro, reposición y uso efectivo de los Elementos de Protección Personal (EPP).',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 y Resolución 0312 de 2019 Estándares 4.2.1 al 4.2.6',
      isCustomized: false
    },
    {
      id: 2,
      title: '2. Alcance',
      content: 'Cubre todas las sedes operativas, talleres de mantenimiento, bodegas de almacenamiento, muelles de carga, vehículos de transporte de carga y cubiertas de la organización, aplicando a trabajadores directos, personal temporal, contratistas, transportadores vinculados y brigadistas.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 y Art. 2.2.4.6.28',
      isCustomized: false
    },
    {
      id: 3,
      title: '3. Marco Legal y Normativo',
      content: 'Este procedimiento se fundamenta en el Decreto 1072 de 2015 (Artículos 2.2.4.6.10, 2.2.4.6.24 y 2.2.4.6.13); Resolución 0312 de 2019 Estándares 4.2.1 a 4.2.6 (15.0% total del SG-SST); Resolución 2400 de 1979 (Estatuto de Seguridad Industrial); Resolución 4272 de 2021 (Trabajo en Alturas); Resolución 0491 de 2020 (Espacios Confinados); Norma NFPA 51B (Prevención de Incendios en Trabajos en Caliente); Norma OSHA 29 CFR 1910.147 (Control de Energías Peligrosas LOTO); y Normas Técnicas Colombianas NTC e internacionales ANSI para certificación de EPP.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24, Res. 4272 de 2021, Res. 0491 de 2020',
      isCustomized: false
    },
    {
      id: 4,
      title: '4. Definiciones Técnicas',
      content: 'Jerarquía de Controles: Orden de prioridad estricto para mitigar peligros (Eliminación, Sustitución, Ingeniería, Administrativos y EPP). Permiso de Trabajo de Alto Riesgo (PTA): Autorización escrita y previa para tareas críticas con alto potencial de severidad. Bloqueo y Etiquetado (LOTO): Procedimiento para inmovilizar fuentes de energía mecánica, eléctrica o neumática. Inspección de Seguridad: Examen sistemático de puestos, herramientas y equipos con participación paritaria. EPP: Dispositivo diseñado para interponerse entre el trabajador y el agente de riesgo.',
      legalBasis: 'GTC 45 ICONTEC, Decreto 1072 Art. 2.2.4.6.24',
      isCustomized: false
    },
    {
      id: 5,
      title: '5. Roles y Responsabilidades',
      content: 'Gerencia General: Asignar presupuesto para compras de controles de ingeniería, mantenimiento y EPP. Líder del SG-SST: Diseñar la matriz de EPP, auditar permisos de trabajo, coordinar el plan de mantenimiento e inspecciones. Jefes de Área y Supervisores: Emitir permisos de trabajo en sitio, fiscalizar el uso de EPP y ordenar detención de tareas inseguras. Trabajadores y Contratistas: Cumplir los procedimientos de trabajo seguro, portar y cuidar los EPP y reportar desvíos. COPASST: Participar activamente en las inspecciones mensuales y verificar el cierre de hallazgos.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 y Art. 2.2.4.6.10',
      isCustomized: false
    },
    {
      id: 6,
      title: '6. Aplicación de la Jerarquía de Controles (Estándar 4.2.1)',
      content: 'Todo peligro clasificado como Nivel I o II en la matriz GTC 45 debe intervenirse siguiendo la jerarquía obligatoria: 1. Eliminación; 2. Sustitución; 3. Controles de ingeniería; 4. Controles administrativos; 5. EPP. Es causal de no conformidad legal intervenir un riesgo crítico pretendiendo resolverlo exclusivamente con EPP sin sustentar la imposibilidad técnica previa de las etapas superiores.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24',
      isCustomized: false
    },
    {
      id: 7,
      title: '7. Observaciones de Comportamiento Seguro en Puesto de Trabajo (Estándar 4.2.2)',
      content: 'Los supervisores y miembros del COPASST realizan observaciones directas en campo de al menos 20 minutos de duración, registrando comportamientos seguros y en riesgo bajo un enfoque constructivo y positivo. Toda observación culmina con retroalimentación inmediata y firma de compromiso mutuo de mejoramiento.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.10 y Res. 0312 Estándar 4.2.2',
      isCustomized: false
    },
    {
      id: 8,
      title: '8. Procedimientos de Trabajo Seguro en Tareas Críticas (Estándar 4.2.3)',
      content: 'La empresa mantiene procedimientos de trabajo seguro (PTS) estandarizados para tareas de alto riesgo: Alturas (PTS-ALT-001), Espacios Confinados (PTS-ESP-002), Caliente (PTS-CAL-003) y LOTO (PTS-LOT-004), actualizados anualmente o ante incidentes operacionales.',
      legalBasis: 'Resolución 4272 de 2021, Res. 0491 de 2020 y Decreto 1072',
      isCustomized: false
    },
    {
      id: 9,
      title: '9. Sistema de Permisos de Trabajo de Alto Riesgo (PTA)',
      content: 'Ninguna persona puede iniciar labores en alturas (>2.0m), espacios confinados, soldadura o circuitos energizados sin contar con el Permiso de Trabajo de Alto Riesgo emitido in situ por personal competente autorizado, con listas preoperacionales verificadas y pruebas atmosféricas registradas.',
      legalBasis: 'Resolución 4272 de 2021 Art. 17 y Decreto 1072 Art. 2.2.4.6.24',
      isCustomized: false
    },
    {
      id: 10,
      title: '10. Programa de Inspecciones Periódicas con el COPASST (Estándar 4.2.4)',
      content: 'En cumplimiento del Numeral 5 del Artículo 2.2.4.6.24 del Decreto 1072, se ejecuta un cronograma anual de inspecciones mensuales paritarias con el COPASST cubriendo equipos de emergencia, orden y aseo 5S, herramientas de poder, montacargas y puestos de trabajo, registrándose en actas oficiales.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 Numeral 5',
      isCustomized: false
    },
    {
      id: 11,
      title: '11. Conexión de Hallazgos de Inspección con el Motor ACPM',
      content: 'Toda condición subestándar identificada en una inspección que califique con severidad Crítica o Mayor genera automáticamente la apertura de una Acción Correctiva o Preventiva (ACPM) con fecha perentoria de cierre y responsable asignado.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 y Art. 2.2.4.6.34',
      isCustomized: false
    },
    {
      id: 12,
      title: '12. Programa de Mantenimiento Preventivo y Correctivo (Estándar 4.2.5)',
      content: 'Toda maquinaria pesada, montacargas, compresor, herramienta de potencia y vehículo cuenta con hoja de vida técnica, ficha de fabricante, manual de operación y órdenes de trabajo (OT) programadas según horómetro o kilometraje ejecutadas por personal idóneo.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.24 Numeral 6',
      isCustomized: false
    },
    {
      id: 13,
      title: '13. Pruebas de Seguridad en Mantenimiento',
      content: 'Antes de retornar cualquier equipo o máquina intervenida a la operación, el técnico y supervisor realizan pruebas en vacío y bajo carga de los dispositivos de parada de emergencia, frenos, sensores de presencia y guardas protectoras, firmando la orden de trabajo de conformidad.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.24 Numeral 6',
      isCustomized: false
    },
    {
      id: 14,
      title: '14. Matriz Institucional y Homologación de EPP (Estándar 4.2.6)',
      content: 'La empresa cuenta con una Matriz de EPP por puesto de trabajo que define la certificación técnica obligatoria (ANSI, EN, NTC), características ergonómicas y vida útil estimada. Está prohibida la adquisición de EPP que no cuenten con certificado de conformidad de laboratorio acreditado.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.24 Numeral 5 y Res. 0312 Estándar 4.2.6',
      isCustomized: false
    },
    {
      id: 15,
      title: '15. Protocolo de Entrega Individual, Reposición y Firma',
      content: 'El suministro de EPP se realiza de manera gratuita a cada trabajador, registrándose en planilla digital o física con firma electrónica o autógrafa del receptor, fecha, cantidad y lote entregado. La reposición por desgaste normal o daño accidental es inmediata.',
      legalBasis: 'Código Sustantivo del Trabajo Art. 230 y Dec. 1072 Art. 2.2.4.6.24',
      isCustomized: false
    },
    {
      id: 16,
      title: '16. Capacitación en Uso, Inspección y Cuidado de EPP',
      content: 'Todo trabajador recibe inducción y entrenamiento evaluado sobre el uso correcto, ajuste ergonómico, limitaciones técnicas, limpieza y criterios para dar de baja los EPP suministrados.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.11 y Res. 0312 Estándar 1.2.1',
      isCustomized: false
    },
    {
      id: 17,
      title: '17. Auditoría y Rendición de Cuentas de Controles Operacionales',
      content: 'Se evalúa trimestralmente el porcentaje de cumplimiento del programa de inspecciones, la tasa de adherencia a EPP y el cumplimiento del cronograma de mantenimiento preventivo, reportándose a la Alta Dirección.',
      legalBasis: 'Decreto 1072 Art. 2.2.4.6.30 y Art. 2.2.4.6.31',
      isCustomized: false
    },
    {
      id: 18,
      title: '18. Conservación y Custodia Documental a 20 Años',
      content: 'En estricto cumplimiento del Artículo 2.2.4.6.13 del Decreto 1072 de 2015, los permisos de trabajo de alto riesgo, los registros de inspecciones con actas del COPASST, las hojas de vida de maquinaria con órdenes de mantenimiento y las planillas individuales de entrega de EPP firmadas deben conservarse por un periodo mínimo de veinte (20) años tras el cese laboral del trabajador, reposando en el Repositorio Documental Central con copia de respaldo cifrada.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numerales 1 y 2',
      isCustomized: false
    }
  ],
  digitalSignatures: {
    employer: {
      name: 'Dr. Roberto José Gómez Morales',
      role: 'Representante Legal / Gerente General',
      signed: true,
      date: '2026-01-22',
      signatureHash: 'SHA256-REP-GOMEZ-991204-CTL-2026'
    },
    sstLeader: {
      name: 'Ing. Carlos Mendoza Vélez',
      role: 'Líder del SG-SST',
      license: 'Licencia SST No. 4512-VALLE (Vigencia 2028)',
      signed: true,
      date: '2026-01-22',
      signatureHash: 'SHA256-SST-MENDOZA-4512-CTL-2026'
    },
    copasstPresident: {
      name: 'Andrés Felipe Gómez Restrepo',
      role: 'Presidente del COPASST',
      signed: true,
      date: '2026-01-22',
      signatureHash: 'SHA256-COP-RAMIREZ-771402-CTL-2026'
    }
  },
  archivedTo20YearsRepository: true,
  repositoryRecordId: 'REC-CTL-2026-001'
};
