// src/lib/occupational-health-mock.ts
/**
 * MOCK DATA Y PROCEDIMIENTO REGULATORIO PARA EL CAPÍTULO 3.1: GESTIÓN DE LA SALUD Y MEDICINA LABORAL
 * Marco Regulatorio:
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.24 (Gestión de la Salud en el Trabajo)
 * - Resolución 2346 de 2007 (Evaluaciones médicas ocupacionales y profesiograma)
 * - Resolución 1918 de 2009 (Custodia y reserva legal de historias clínicas ocupacionales)
 * - Resolución 2400 de 1979 (Servicios de higiene y saneamiento básico industrial)
 * - Resolución 2184 de 2019 (Código nacional de colores para manejo integral de residuos)
 * - Resolución 0312 de 2019, Estándares 3.1.1 al 3.1.9 (Ponderación total: 12.0%)
 */

import { OccupationalHealthState } from '@/types/occupational-health';

export const initialOccupationalHealthState: OccupationalHealthState = {
  diagnostic: {
    period: '2026',
    ipsName: 'IPS Salud Laboral & Prevención Integral de Colombia S.A.S. (Licencia SST No. 19482-MSPS)',
    evaluatingDoctor: 'Dra. Carolina Villa Restrepo - Especialista en Medicina del Trabajo (R.M. 45892, Licencia SST 2021-0412)',
    medicalLicense: 'LIC-MED-SST-2021-0412',
    totalEvaluatedWorkers: 64,
    coveragePercentage: 100,
    ageDistribution: [
      { range: '18 - 25 años', count: 12, percentage: 18.8 },
      { range: '26 - 35 años', count: 28, percentage: 43.8 },
      { range: '36 - 45 años', count: 16, percentage: 25.0 },
      { range: '46 - 55 años', count: 6, percentage: 9.4 },
      { range: 'Mayor de 55 años', count: 2, percentage: 3.1 }
    ],
    genderDistribution: [
      { gender: 'M', count: 44, percentage: 68.8 },
      { gender: 'F', count: 20, percentage: 31.2 }
    ],
    seniorityDistribution: [
      { range: 'Menor a 1 año', count: 18, percentage: 28.1 },
      { range: '1 a 3 años', count: 26, percentage: 40.6 },
      { range: '3 a 5 años', count: 14, percentage: 21.9 },
      { range: 'Más de 5 años', count: 6, percentage: 9.4 }
    ],
    educationDistribution: [
      { level: 'Bachillerato', count: 22, percentage: 34.4 },
      { level: 'Técnico / Tecnólogo', count: 26, percentage: 40.6 },
      { level: 'Profesional', count: 12, percentage: 18.8 },
      { level: 'Postgrado / Especialización', count: 4, percentage: 6.2 }
    ],
    morbidityFindings: [
      {
        system: 'Desórdenes Músculo-Esqueléticos (DME)',
        casesCount: 14,
        percentage: 21.9,
        priorityLevel: 'ALTA',
        preventiveRecommendation: 'Ingreso al Sistema de Vigilancia Epidemiológica (SVE) Biomecánico, rediseño ergonómico de puestos de ensamble y capacitación en higiene postural y levantamiento de cargas.'
      },
      {
        system: 'Defectos de Refracción Visual (Optometría)',
        casesCount: 18,
        percentage: 28.1,
        priorityLevel: 'MEDIA',
        preventiveRecommendation: 'Jornada de optometría ocupacional con subsidio empresarial para lentes correctivos y pausas de relajación ocular para usuarios de PVD (Pantallas de Visualización de Datos).'
      },
      {
        system: 'Riesgo Cardiovascular & Dislipidemias',
        casesCount: 11,
        percentage: 17.2,
        priorityLevel: 'MEDIA',
        preventiveRecommendation: 'Programa de fomento de hábitos de vida saludable, pausas activas cardiovasculares bidiarias y talleres de nutrición balanceada.'
      },
      {
        system: 'Hipoacusia Neurosensorial Inducida por Ruido (HNIR)',
        casesCount: 3,
        percentage: 4.7,
        priorityLevel: 'ALTA',
        preventiveRecommendation: 'Vigilancia estrecha en SVE Auditivo, sonometría en nave de prensas y dotación de protectores auditivos de copa con NRR mínimo de 27 dB.'
      }
    ],
    pyramidRiskLevels: {
      sanos: 36,
      conRecomendaciones: 20,
      conRestricciones: 7,
      noAptos: 1
    },
    executiveSummary: 'Se evaluaron 64 colaboradores mediante batería de exámenes médicos ocupacionales y paraclínicos orientados a los riesgos prioritarios (físico, químico, biomecánico y vial). El 87.5% de la población trabajadora se encuentra apta para desempeñar sus labores habituales sin restricciones. Se identificó prevalencia moderada de síntomas osteomusculares en cuadrillas de bodega que requieren control inmediato mediante rotación de tareas y rediseño ergonómico.',
    conclusions: [
      'Continuar fortaleciendo el Sistema de Vigilancia Epidemiológica Biomecánico (SVE-DME) para operarios de bodega y conductores.',
      'Asegurar el cumplimiento estricto de las 7 restricciones médicas laborales emitidas por la IPS y EPS.',
      'Garantizar que todo examen periódico sea remitido con copia del profesiograma aprobado para mantener la coherencia clínica.'
    ]
  },
  exams: [
    {
      id: 'med-ex-001',
      workerId: 'wrk-001',
      workerName: 'Marcela Rincón Ortiz',
      documentNumber: '1.020.784.952',
      position: 'Líder HSEQ & Coordinadora SG-SST',
      area: 'Gestión Integral HSEQ',
      site: 'Sede Principal - Bogotá',
      examType: 'PERIODICO',
      examDate: '2026-02-14',
      nextDueDate: '2027-02-14',
      medicalIpsName: 'IPS Salud Laboral Integral S.A.S.',
      medicalLicenseNumber: 'LIC-MED-SST-2021-0412',
      doctorName: 'Dra. Carolina Villa Restrepo',
      aptitudeConcept: 'APTO_CON_RECOMENDACIONES',
      generalRecommendations: 'Uso obligatorio de lentes formulados durante la conducción de maquinaria, pausas activas osteomusculares de 5 minutos cada 2 horas.',
      hasRestrictions: false,
      paraclinicalTests: [
        { type: 'VISIOMETRIA', result: 'ALTERACION_LEVE_NO_LABORAL', findings: 'Astigmatismo miópico corregido con lentes.' },
        { type: 'AUDIOMETRIA', result: 'NORMAL', findings: 'Umbrales auditivos dentro de límites normales bilaterales.' },
        { type: 'OSTEOMUSCULAR', result: 'NORMAL', findings: 'Fuerza y arcos de movilidad conservados, signos de Tinel y Phalen negativos.' }
      ],
      certificateFileUrl: 'CERT-MED-GOMEZ-2026.pdf',
      status: 'VIGENTE'
    },
    {
      id: 'med-ex-002',
      workerId: 'wrk-002',
      workerName: 'Carlos Mario Mendoza Beltrán',
      documentNumber: '71.284.912',
      position: 'Conductor de Carga Pesada - Tractocamión',
      area: 'Operaciones Logísticas y Transporte',
      site: 'Sede Principal - Bogotá',
      examType: 'PERIODICO',
      examDate: '2026-01-20',
      nextDueDate: '2027-01-20',
      medicalIpsName: 'IPS Salud Laboral Integral S.A.S.',
      medicalLicenseNumber: 'LIC-MED-SST-2021-0412',
      doctorName: 'Dra. Carolina Villa Restrepo',
      aptitudeConcept: 'APTO',
      generalRecommendations: 'Mantener higiene postural frente a pantalla de computador e hidratación adecuada.',
      hasRestrictions: false,
      paraclinicalTests: [
        { type: 'VISIOMETRIA', result: 'NORMAL', findings: 'Agudeza visual 20/20 bilateral con y sin corrección.' },
        { type: 'OSTEOMUSCULAR', result: 'NORMAL', findings: 'Sin dolor ni limitaciones en cuello o extremidades superiores.' }
      ],
      certificateFileUrl: 'CERT-MED-RINCON-2026.pdf',
      status: 'VIGENTE'
    },
    {
      id: 'med-ex-003',
      workerId: 'wrk-003',
      workerName: 'Andrés Felipe Gómez Restrepo',
      documentNumber: '1.018.993.411',
      position: 'Supervisor de Operaciones y Mantenimiento de Bodega',
      area: 'Mantenimiento e Infraestructura',
      site: 'Sede Operativa - Funza',
      examType: 'PERIODICO',
      examDate: '2026-03-05',
      nextDueDate: '2027-03-05',
      medicalIpsName: 'IPS Salud Laboral Integral S.A.S.',
      medicalLicenseNumber: 'LIC-MED-SST-2021-0412',
      doctorName: 'Dra. Carolina Villa Restrepo',
      aptitudeConcept: 'APTO_CON_RESTRICCIONES_TEMPORALES',
      generalRecommendations: 'Restricción para jornadas continuas de conducción superiores a 6 horas durante 45 días por lumbalgia mecánica en tratamiento.',
      hasRestrictions: true,
      restrictionsSummary: 'Máximo 6 horas de conducción diaria, descanso de 20 minutos cada 2 horas, no realizar descargue manual de bultos mayores a 10 kg.',
      paraclinicalTests: [
        { type: 'VISIOMETRIA', result: 'NORMAL', findings: 'Campimetría y visión cromática conservada para conducción nocturna.' },
        { type: 'AUDIOMETRIA', result: 'NORMAL', findings: 'Audición bilateral funcional para señales de tráfico.' },
        { type: 'ELECTROCARDIOGRAMA', result: 'NORMAL', findings: 'Ritmo sinusal normal, sin arritmias ni signos de isquemia.' },
        { type: 'OSTEOMUSCULAR', result: 'ALTERACION_MODERADA_VIGILANCIA', findings: 'Contractura muscular paravertebral L4-L5, dolor moderado a la palpación.' }
      ],
      certificateFileUrl: 'CERT-MED-OSPINA-2026.pdf',
      status: 'VIGENTE'
    },
    {
      id: 'med-ex-004',
      workerId: 'wrk-004',
      workerName: 'Fernando Ortiz Salazar',
      documentNumber: '1.014.285.930',
      position: 'Técnico de Mantenimiento de Cubiertas e Instalaciones',
      area: 'Mantenimiento e Infraestructura',
      site: 'Sede Principal - Bogotá',
      examType: 'PERIODICO',
      examDate: '2026-02-28',
      nextDueDate: '2027-02-28',
      medicalIpsName: 'IPS Salud Laboral Integral S.A.S.',
      medicalLicenseNumber: 'LIC-MED-SST-2021-0412',
      doctorName: 'Dra. Carolina Villa Restrepo',
      aptitudeConcept: 'APTO',
      generalRecommendations: 'Apto para realizar labores de trabajo en alturas según Resolución 4272 de 2021. Mantener hidratación en techos.',
      hasRestrictions: false,
      paraclinicalTests: [
        { type: 'TAMIZAJE_ALTURAS', result: 'NORMAL', findings: 'Equilibrio, glicemia, perfil lipídico y acromatopsia dentro de parámetros normales.' },
        { type: 'ELECTROCARDIOGRAMA', result: 'NORMAL', findings: 'Trazado normal sin anomalías de conducción.' },
        { type: 'OSTEOMUSCULAR', result: 'NORMAL', findings: 'Columna vertebral y articulaciones sin compromiso clínico.' }
      ],
      certificateFileUrl: 'CERT-MED-PINEDA-ALTURAS-2026.pdf',
      status: 'VIGENTE'
    },
    {
      id: 'med-ex-005',
      workerId: 'wrk-005',
      workerName: 'Mariana Restrepo Morales',
      documentNumber: '1.032.489.110',
      position: 'Auxiliar de Despacho y Alistamiento',
      area: 'Bodega 2',
      site: 'Sede Principal - Bogotá',
      examType: 'INGRESO',
      examDate: '2026-01-10',
      nextDueDate: '2027-01-10',
      medicalIpsName: 'IPS Salud Laboral Integral S.A.S.',
      medicalLicenseNumber: 'LIC-MED-SST-2021-0412',
      doctorName: 'Dra. Carolina Villa Restrepo',
      aptitudeConcept: 'APTO',
      generalRecommendations: 'Uso de calzado de seguridad con puntera y guantes antideslizantes para manipulación de paquetes.',
      hasRestrictions: false,
      paraclinicalTests: [
        { type: 'OSTEOMUSCULAR', result: 'NORMAL', findings: 'Aptitud física completa para manipulación manual de cargas hasta 25 kg.' },
        { type: 'VISIOMETRIA', result: 'NORMAL', findings: 'Visión lejana y cercana adecuada.' }
      ],
      certificateFileUrl: 'CERT-MED-CIFUENTES-INGRESO.pdf',
      status: 'VIGENTE'
    }
  ],
  profesiograms: [
    {
      id: 'prof-01',
      positionCode: 'CRG-LOG-01',
      positionTitle: 'Conductor de Carga Pesada (Tractocamión / Rígido)',
      area: 'Transporte y Flota PESV',
      riskLevelArl: 4,
      primaryHazards: [
        'Vial - Accidentes de tránsito en carretera (Colisión, volcamiento)',
        'Físico - Vibraciones de cuerpo entero y ruido de motor',
        'Biomecánico - Postura sedente prolongada por más de 6 horas',
        'Psicosocial - Alta exigencia de concentración y turnos nocturnos'
      ],
      requiredParaclinicals: [
        { type: 'VISIOMETRIA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Campimetría, visión nocturna, encandilamiento y estereopsis' },
        { type: 'AUDIOMETRIA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Vía aérea y ósea para detección de frecuencias críticas de tráfico' },
        { type: 'ELECTROCARDIOGRAMA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Tamizaje de arritmias, cardiopatía isquémica y muerte súbita' },
        { type: 'LABORATORIO_CLINICO', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Glicemia en ayunas y perfil lipídico completo' },
        { type: 'OSTEOMUSCULAR', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Énfasis en columna lumbosacra y fuerza prensil' }
      ],
      medicalContraindications: [
        'Epilepsia o antecedentes de crisis convulsivas no controladas',
        'Diabetes mellitus descompensada con riesgo de hipoglicemia severa',
        'Apnea obstructiva del sueño moderada o severa sin tratamiento con CPAP',
        'Agudeza visual corregida inferior a 20/40 en el mejor ojo'
      ],
      ppeRequired: ['Calzado de seguridad dieléctrico', 'Chaleco de alta visibilidad clase 3', 'Guantes de vaqueta'],
      formalTransmissionDate: '2026-01-12',
      ipsAcknowledgementReceived: true
    },
    {
      id: 'prof-02',
      positionCode: 'CRG-MEC-02',
      positionTitle: 'Operador de Montacargas y Puente Grúa',
      area: 'Almacenamiento y Carga Pesada',
      riskLevelArl: 3,
      primaryHazards: [
        'Mecánico - Atrapamiento, volcamiento de montacargas, caída de cargas',
        'Biomecánico - Posturas forzadas de cuello en elevación de cargas',
        'Físico - Ruido intermitente industrial'
      ],
      requiredParaclinicals: [
        { type: 'VISIOMETRIA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Percepción de profundidad (estereopsis) y campo visual periférico' },
        { type: 'AUDIOMETRIA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Capacidad de oír alarmas de reversa y claxon' },
        { type: 'OSTEOMUSCULAR', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Movilidad cervical, hombros y columna lumbar' }
      ],
      medicalContraindications: [
        'Monocularidad o pérdida severa de visión estereoscópica',
        'Vértigo periférico o trastornos vestibulares',
        'Limitación severa de rotación de cuello mayor al 50%'
      ],
      ppeRequired: ['Casco con barbuquejo tipo II', 'Calzado con puntera de seguridad', 'Gafas de policarbonato'],
      formalTransmissionDate: '2026-01-12',
      ipsAcknowledgementReceived: true
    },
    {
      id: 'prof-03',
      positionCode: 'CRG-MNT-03',
      positionTitle: 'Técnico de Mantenimiento de Cubiertas y Trabajo en Alturas',
      area: 'Mantenimiento e Infraestructura',
      riskLevelArl: 5,
      primaryHazards: [
        'Alturas - Caída a distinto nivel superior a 2.0 metros',
        'Eléctrico - Acometidas de media tensión en cubiertas',
        'Locativo - Tejas traslúcidas frágiles y superficies resbalosas'
      ],
      requiredParaclinicals: [
        { type: 'TAMIZAJE_ALTURAS', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Pruebas de equilibrio de Romberg, glicemia, lípidos y acromatopsia' },
        { type: 'ELECTROCARDIOGRAMA', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Descarte de arritmias con riesgo de síncope' },
        { type: 'OSTEOMUSCULAR', periodicity: 'INGRESO_Y_PERIODICO_ANUAL', specificEmphasis: 'Evaluación funcional de extremidades superiores e inferiores' }
      ],
      medicalContraindications: [
        'Acrofobia diagnosticada o crisis de pánico en alturas',
        'Epilepsia o síncope vasovagal a repetición',
        'IMC superior a 35 con limitación severa para uso de arnés de 310 lb',
        'Hipertensión arterial estadio II no controlada'
      ],
      ppeRequired: ['Arnés de cuerpo entero dieléctrico', 'Eslinga con absorbedor', 'Casco con barbuquejo tipo II'],
      formalTransmissionDate: '2026-01-12',
      ipsAcknowledgementReceived: true
    },
    {
      id: 'prof-04',
      positionCode: 'CRG-ADM-04',
      positionTitle: 'Analista Administrativo / Operaciones de Oficina',
      area: 'Administrativa y Financiera',
      riskLevelArl: 1,
      primaryHazards: [
        'Biomecánico - Postura sedente fija y movimientos repetitivos de digitación',
        'Visual - Fatiga ocular por uso prolongado de PVD',
        'Psicosocial - Demandas cognitivas y de gestión'
      ],
      requiredParaclinicals: [
        { type: 'VISIOMETRIA', periodicity: 'INGRESO_Y_BIANUAL', specificEmphasis: 'Agudeza visual de cerca y lejana' },
        { type: 'OSTEOMUSCULAR', periodicity: 'INGRESO_Y_BIANUAL', specificEmphasis: 'Túnel del carpo, columna cervical y dorsal' }
      ],
      medicalContraindications: [
        'Túnel del carpo severo bilateral con atrofia tenar no tratada'
      ],
      ppeRequired: ['No aplica EPP obligatorio en oficina'],
      formalTransmissionDate: '2026-01-12',
      ipsAcknowledgementReceived: true
    }
  ],
  custody: {
    ipsName: 'IPS Salud Laboral & Prevención Integral de Colombia S.A.S.',
    ipsNit: '900.584.219-4',
    ipsSstLicense: 'Resolución No. 19482 de 2021 - Secretaría de Salud',
    custodianDoctor: 'Dra. Carolina Villa Restrepo - Especialista en Salud Ocupacional (T.P. 18452-C)',
    agreementDate: '2026-01-15',
    validUntil: '2027-01-15',
    protocolReference: 'PROT-CUST-HC-2026-001 (Conforme a Res. 1918 de 2009)',
    verifiedStatus: 'VIGENTE'
  },
  restrictions: [
    {
      id: 'res-001',
      workerId: 'wrk-002',
      workerName: 'Carlos Mario Mendoza Beltrán',
      position: 'Conductor de Carga Pesada - Tractocamión',
      area: 'Operaciones Logísticas y Transporte',
      origin: 'ENFERMEDAD_COMUN',
      issuingEntity: 'EPS',
      entityName: 'EPS Sanitas - Medicina Laboral',
      restrictionType: 'TEMPORAL',
      startDate: '2026-03-05',
      reviewDate: '2026-04-20',
      detailedRestrictions: 'No conducir jornadas continuas mayores a 6 horas diarias; pausas activas de descompresión lumbar de 15 minutos cada 2 horas; no realizar cargue o descargue manual de bultos mayores a 10 kg.',
      adaptationsImplemented: 'Reasignación de rutas de larga distancia a corredores interurbanos de máximo 5 horas; instalación de cojín viscoelástico ergonómico en el asiento de la tractomula; apoyo de auxiliar para descargue.',
      supervisorAcknowledged: true,
      supervisorName: 'Carlos Alberto Mendoza Gutiérrez (Director de Operaciones)',
      workerAcknowledged: true,
      followUpStatus: 'REUBICADO_ADAPTADO'
    },
    {
      id: 'res-002',
      workerId: 'wrk-003',
      workerName: 'Andrés Felipe Gómez Restrepo',
      position: 'Supervisor de Operaciones y Mantenimiento de Bodega',
      area: 'Mantenimiento e Infraestructura',
      origin: 'ENFERMEDAD_LABORAL',
      issuingEntity: 'ARL',
      entityName: 'ARL Seguros Bolívar',
      restrictionType: 'ADAPTACION_PUESTO',
      startDate: '2026-02-01',
      reviewDate: '2026-05-01',
      detailedRestrictions: 'Evitar movimientos repetitivos de flexo-extensión de muñeca derecha mayores a 30 repeticiones por minuto; uso de férula inmovilizadora nocturna por síndrome del túnel carpiano grado I.',
      adaptationsImplemented: 'Rotación cada 2 horas con puesto de etiquetado pasivo; dotación de tijeras neumáticas automáticas que eliminan el esfuerzo manual de corte.',
      supervisorAcknowledged: true,
      supervisorName: 'Marcela Rincón Ortiz (Líder HSEQ)',
      workerAcknowledged: true,
      followUpStatus: 'EN_SEGUIMIENTO'
    }
  ],
  promotions: [
    {
      id: 'prm-01',
      name: 'Programa de Prevención del Riesgo Cardiovascular & Alimentación Consciente',
      category: 'CARDIOVASCULAR',
      targetWorkers: 64,
      executedSessions: 3,
      participantsCount: 58,
      coveragePercentage: 90.6,
      responsible: 'Enfermera Ocupacional & Nutricionista ARL',
      status: 'EN_EJECUCION'
    },
    {
      id: 'prm-02',
      name: 'Estrategia de Pausas Activas Dinámicas & Gimnasia Laboral Diaria',
      category: 'PAUSAS_ACTIVAS',
      targetWorkers: 64,
      executedSessions: 42,
      participantsCount: 61,
      coveragePercentage: 95.3,
      responsible: 'Fisioterapeuta Especialista en Ergonomía',
      status: 'EN_EJECUCION'
    },
    {
      id: 'prm-03',
      name: 'Campaña Espacios Libres de Humo de Tabaco, Alcohol y Sustancias Psicoactivas (Ley 1335 de 2009)',
      category: 'ANTITABACO_ALCOHOL',
      targetWorkers: 64,
      executedSessions: 2,
      participantsCount: 64,
      coveragePercentage: 100,
      responsible: 'Psicóloga Especialista en SST',
      status: 'COMPLETADO'
    },
    {
      id: 'prm-04',
      name: 'Jornada de Salud Visual Integral y Tamizaje Optométrico Gratuito',
      category: 'SALUD_VISUAL',
      targetWorkers: 64,
      executedSessions: 1,
      participantsCount: 52,
      coveragePercentage: 81.3,
      responsible: 'Optómetra Ocupacional IPS Aliada',
      status: 'COMPLETADO'
    }
  ],
  hygiene: [
    {
      id: 'hyg-001',
      inspectionDate: '2026-03-12',
      siteName: 'Sede Principal - Bogotá',
      inspector: 'Ing. Marcela Rincón Ortiz (Líder SST)',
      bathroomsCountMen: 4,
      bathroomsCountWomen: 3,
      complianceRatio: true,
      hygieneCondition: 'CONFORME',
      waterQualityTest: {
        labName: 'Laboratorio Ambiental & Aguas de Colombia S.A.S. (Acreditado IDEAM)',
        sampleDate: '2026-02-18',
        ircaScore: 2.8,
        isPotable: true,
        chlorineResidualPpm: 1.1,
        coliformsPresent: false,
        reportDocRef: 'INF-LAB-AGUA-2026-049.pdf'
      },
      diningAreaCondition: 'CONFORME'
    }
  ],
  waste: {
    period: '2026 - Trimestre 1',
    hazardousWasteKg: 48.5,
    recyclableWasteKg: 312.0,
    organicWasteKg: 185.0,
    nonRecyclableWasteKg: 124.0,
    licensedManagerName: 'EcoAmbiental Soluciones S.A.S. (Licencia Ambiental CAR No. 0491-2022)',
    lastManifestNumber: 'MAN-RESPEL-2026-0812',
    lastDisposalCertificate: 'CERT-DISP-FINAL-RESPEL-Q1-2026.pdf',
    compliancePgir: true
  },
  procedure: {
    code: 'PR-SGSST-MED-001',
    title: 'PROCEDIMIENTO OFICIAL PARA LA GESTIÓN DE LA SALUD, EVALUACIONES MÉDICAS OCUPACIONALES Y VIGILANCIA EPIDEMIOLÓGICA',
    version: 'V001',
    effectiveDate: '2026-01-15',
    reviewDate: '2027-01-15',
    retentionPeriodYears: 20,
    storageLocation: 'Repositorio Central Digital SG-SST / Archivo Inmutable 20 Años (Decreto 1072/15 Art. 2.2.4.6.13)',
    approvals: {
      manager: {
        name: 'Lic. Fernando Ortiz Salazar',
        role: 'Representante Legal / Gerente General',
        signed: true,
        signedAt: '2026-01-15 14:30',
        token: 'SIG-MGR-MED-2026-8812'
      },
      sstLeader: {
        name: 'Ing. Marcela Rincón Ortiz',
        role: 'Líder del SG-SST (Licencia 2023-08941)',
        license: 'LIC-SST-2023-08941 Mintrabajo',
        signed: true,
        signedAt: '2026-01-15 11:00',
        token: 'SIG-SST-MED-2026-4419'
      },
      copasst: {
        presidentName: 'Lic. Carlos Mendoza Pardo',
        secretaryName: 'Ing. Marcela Rincón Ortiz',
        signed: true,
        signedAt: '2026-01-15 16:30',
        token: 'SIG-COP-MED-2026-7231'
      }
    },
    sections: [
      {
        number: 1,
        title: 'OBJETIVO Y PROPÓSITO',
        content: 'Establecer los lineamientos técnicos, operativos y regulatorios para la promoción, prevención, diagnóstico precoz y vigilancia de las condiciones de salud física y mental de todos los trabajadores, garantizando la realización oportuna de las evaluaciones médicas ocupacionales conforme a los factores de riesgo del cargo y la estricta reserva legal de las historias clínicas ocupacionales según el Decreto 1072 de 2015 y la Resolución 2346 de 2007.'
      },
      {
        number: 2,
        title: 'ALCANCE Y COBERTURA',
        content: 'Aplica al 100% de los trabajadores dependientes con contrato laboral, trabajadores en misión, aprendices SENA, practicantes y contratistas independientes en todas las sedes operativas, logísticas y administrativas en el territorio nacional.'
      },
      {
        number: 3,
        title: 'DEFINICIONES TÉCNICAS Y MÉDICAS',
        content: '• Examen Médico Ocupacional: Acto médico mediante el cual se interroga y examina a un trabajador con el fin de evaluar sus condiciones psicofísicas antes del ingreso, de manera periódica o al momento del retiro.\n• Profesiograma: Documento técnico que compendia los perfiles de cargo, los peligros laborales a los que se expone el colaborador y las pruebas clínicas y paraclínicas obligatorias requeridas para definir la aptitud laboral.\n• Concepto de Aptitud Laboral: Certificado expedido por el médico ocupacional donde se declara si el aspirante o colaborador es APTO, APTO CON RECOMENDACIONES, APTO CON RESTRICCIONES o NO APTO, sin revelar diagnósticos clínicos reservados.\n• Historia Clínica Ocupacional: Documento privado, confidencial y sometido a reserva legal que reposa exclusivamente en la IPS de salud ocupacional que realizó la valoración.\n• Paraclínico Ocupacional: Exámenes de apoyo diagnóstico (audiometría, visiometría, espirometría, laboratorio, electrocardiograma) orientados al riesgo específico.'
      },
      {
        number: 4,
        title: 'MARCO REGULATORIO Y LEGAL APLICABLE',
        content: '• Decreto 1072 de 2015, Artículo 2.2.4.6.24: Medidas de prevención y control - Gestión de la salud en el trabajo.\n• Resolución 2346 de 2007 del Ministerio de la Protección Social: Regula la práctica de evaluaciones médicas ocupacionales y el contenido de las historias clínicas ocupacionales.\n• Resolución 1918 de 2009: Modifica los artículos 11 y 17 de la Resolución 2346/07 respecto a la custodia y entrega de las historias clínicas ocupacionales por parte de las IPS autorizadas.\n• Resolución 2400 de 1979: Estatuto de Seguridad Industrial - Título II: De los inmuebles destinados a los lugares de trabajo y servicios de higiene.\n• Resolución 2184 de 2019: Código de colores nacional para la separación de residuos sólidos.\n• Resolución 0312 de 2019: Estándares Mínimos del SG-SST (Numeral 3.1: Estándares 3.1.1 al 3.1.9, ponderación 12.0%).'
      },
      {
        number: 5,
        title: 'TIPOS DE EVALUACIONES MÉDICAS OCUPACIONALES OBLIGATORIAS',
        content: 'La organización programa y sufraga la totalidad del costo de los siguientes exámenes médicos ante IPS autorizada con licencia vigente en SST:\n1. Evaluación Médica Pre-empleo o de Ingreso: Determina la aptitud física y mental del aspirante para el cargo y detecta restricciones previas.\n2. Evaluación Médica Periódica Programada: Se realiza anualmente o bianualmente según profesiograma para monitorizar la exposición a factores de riesgo.\n3. Evaluación Médica por Cambio de Ocupación: Aplica ante traslados a puestos con riesgos higiénicos o de seguridad diferentes.\n4. Evaluación Médica Post-incapacidad o Reintegro: Se practica a trabajadores con incapacidades médicas continuas superiores a quince (15) días o tras licencias de maternidad/paternidad complejas.\n5. Evaluación Médica de Egreso o Retiro: Se ofrece formalmente al trabajador dentro de los cinco (5) días hábiles siguientes a la desvinculación laboral.'
      },
      {
        number: 6,
        title: 'MATRIZ DE PROFESIOGRAMA POR CARGOS',
        content: 'La empresa mantiene actualizada la Matriz de Profesiograma (PR-SGSST-MED-002) que detalla para cada cargo: factores de riesgo según matriz GTC-45, batería de paraclínicos exigidos, periodicidad, criterios de aptitud y contraindicaciones médicas absolutas y relativas. El profesiograma es revisado anualmente por el médico laboral de la empresa o IPS y el Líder del SG-SST.'
      },
      {
        number: 7,
        title: 'PROTOCOLO DE INFORMACIÓN Y REMISIÓN FORMAL A LA IPS MÉDICA',
        content: 'En cumplimiento del Estándar 3.1.3 y del Artículo 2.2.4.6.24, el empleador remite formalmente a la IPS médica contratada: copia firmada del profesiograma vigente, matriz de identificación de peligros (IPEC) y descripción de tareas de los puestos evaluados antes de iniciar las valoraciones, dejando registro formal de recibido.'
      },
      {
        number: 8,
        title: 'BATERÍA DE EXÁMENES PARACLÍNICOS CON ÉNFASIS EN RIESGO',
        content: 'Las pruebas paraclínicas se ejecutan bajo protocolos estandarizados:\n• Visiometría / Optometría Ocupacional: Obligatoria para conductores PESV y operarios de PVD.\n• Audiometría Tonal (vía aérea y ósea): Aplicada a operarios expuestos a ruido continuo superior a 80 dBA.\n• Espirometría Simple: Aplicada a trabajadores expuestos a material particulado o vapores químicos.\n• Valoración Osteomuscular: Énfasis funcional de columna y articulaciones para manipuladores de cargas.\n• Electrocardiograma en Reposo: Obligatorio para conductores de vehículos pesados y trabajadores de alturas.\n• Tamizaje de Trabajo en Alturas: Conforme a la Resolución 4272 de 2021 (equilibrio, glicemia, lípidos y acromatopsia).'
      },
      {
        number: 9,
        title: 'CUSTODIA Y RESERVA LEGAL DE LAS HISTORIAS CLÍNICAS OCUPACIONALES',
        content: 'En estricto cumplimiento de la Resolución 1918 de 2009 y la Resolución 2346 de 2007 (Art. 16), las historias clínicas ocupacionales y paraclínicos completos son documentos privados de carácter reservado cuya custodia reposa EXCLUSIVAMENTE en la IPS médica contratada bajo responsabilidad de su médico especialista en SST. En la empresa únicamente reposan los certificados médicos de aptitud laboral. Queda terminantemente prohibido archivar diagnósticos o historias clínicas en carpetas de gestión humana.'
      },
      {
        number: 10,
        title: 'DIAGNÓSTICO ANUAL DE CONDICIONES DE SALUD (ESTÁNDAR 3.1.1)',
        content: 'La IPS médica contratada emite anualmente un informe epidemiológico consolidado de condiciones de salud que incluye: perfil sociodemográfico (edad, género, antigüedad, escolaridad), morbilidad sentida vs diagnosticada, prevalencia de hallazgos por sistemas anatómicos y pirámide de aptitud laboral. Dicho informe sirve de insumo vinculante para la formulación del Plan de Trabajo Anual en SST (Estándar 2.1.4).'
      },
      {
        number: 11,
        title: 'MANEJO Y CUMPLIMIENTO DE RESTRICCIONES Y RECOMENDACIONES MÉDICO-LABORALES',
        content: 'Toda recomendación o restricción emitida por IPS, EPS o ARL se radica en el aplicativo de Medicina Laboral dentro de las 24 horas hábiles siguientes. El Responsable del SG-SST junto con el jefe inmediato del trabajador suscriben el Acta de Socialización y Compromiso de Reubicación/Adecuación del Puesto, garantizando que no se asignen tareas que vulneren la condición médica del colaborador.'
      },
      {
        number: 12,
        title: 'PROGRAMAS DE PROMOCIÓN DE ESTILOS DE VIDA Y ENTORNOS SALUDABLES',
        content: 'La empresa ejecuta permanentemente cuatro programas preventivos:\n1. Programa de Prevención Cardiovascular y Alimentación Saludable.\n2. Estrategia de Pausas Activas Dinámicas y Gimnasia Laboral Diaria (mínimo dos sesiones de 7 minutos por turno).\n3. Campaña Espacios 100% Libres de Humo de Tabaco, Alcohol y SPA (Ley 1335 de 2009).\n4. Jornadas de Salud Visual Integral y Vacunación para adultos (Tétanos, Influenza, Hepatitis B).'
      },
      {
        number: 13,
        title: 'SISTEMAS DE VIGILANCIA EPIDEMIOLÓGICA (SVE)',
        content: 'Se mantienen activos e implementados cuatro Sistemas de Vigilancia Epidemiológica:\n• SVE Biomecánico / Desórdenes Músculo-Esqueléticos (DME).\n• SVE Conservación Auditiva (Ruido laboral).\n• SVE Riesgo Psicosocial (Batería del Ministerio del Trabajo / Res. 2764 de 2022).\n• SVE Riesgo Cardiovascular y Metabólico.'
      },
      {
        number: 14,
        title: 'SERVICIOS DE HIGIENE INDUSTRIAL Y SANEAMIENTO BÁSICO (ESTÁNDAR 3.1.8)',
        content: 'Conforme a la Resolución 2400 de 1979, la empresa provee: baterías sanitarias higiénicas diferenciadas por sexo en proporción mínima de un (1) inodoro y un (1) lavamanos por cada quince (15) trabajadores; dotación continua de agua potable apta para consumo humano certificada mediante análisis de laboratorio con cálculo del Índice de Riesgo de la Calidad del Agua (IRCA inferior al 5%); y comedores independientes dotados con nevera y hornos microondas.'
      },
      {
        number: 15,
        title: 'MANEJO INTEGRAL DE RESIDUOS SÓLIDOS Y PELIGROSOS (ESTÁNDAR 3.1.9)',
        content: 'Se implementa el Plan de Gestión Integral de Residuos Sólidos (PGIRS) bajo el código nacional de colores de la Resolución 2184 de 2019 (Blanco: aprovechables; Negro: no aprovechables; Verde: orgánicos). Los residuos peligrosos (RESPEL) como aceites usados, baterías, luminarias y solventes son recolectados y tratados exclusivamente por gestores ambientales con licencia expedida por la autoridad ambiental (CAR/SDA), emitiendo manifiestos y certificados de disposición final obligatorios.'
      },
      {
        number: 16,
        title: 'ARTICULACIÓN CON EL MÓDULO DE ACCIONES CORRECTIVAS (ACPM)',
        content: 'Se abrirán Acciones Correctivas o Preventivas (ACPM) de inmediato cuando: se presenten casos confirmados de enfermedad laboral; se identifique incumplimiento de restricciones médicas por parte de los supervisores; el análisis de agua potable supere el límite IRCA permisible; o se detecte cobertura de exámenes periódicos inferior al 90%.'
      },
      {
        number: 17,
        title: 'CUSTODIA, ARCHIVO Y RETENCIÓN DOCUMENTAL POR 20 AÑOS',
        content: 'Conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015, los certificados de aptitud médica ocupacional, el diagnóstico de condiciones de salud anual, el convenio de custodia de historias clínicas, las actas de restricciones y los análisis de calidad del agua potable se conservarán en el Repositorio Central del SG-SST durante mínimo veinte (20) años contados a partir de su emisión.'
      },
      {
        number: 18,
        title: 'CONTROL DE VERSIONES, AUDITORÍA Y MEJORA CONTINUA',
        content: 'El presente procedimiento se revisará anualmente por el Responsable del SG-SST, el médico laboral y el COPASST, integrándose a las auditorías de cumplimiento del SG-SST y la revisión por la alta dirección.'
      }
    ]
  }
};
