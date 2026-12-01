// src/lib/continuous-improvement-mock.ts
import {
  SstImprovementAction,
  ArlAuthorityRecommendation,
  InstitutionalImprovementPlan,
  ImprovementProcedure,
  ImprovementGlobalState
} from '@/types/continuous-improvement';

export const initialImprovementActions: SstImprovementAction[] = [
  {
    id: 'acpm-001',
    code: 'ACPM-SST-2025-001',
    type: 'CORRECTIVA',
    origin: 'AUDITORIA_INTERNA',
    originReference: 'Auditoría Anual AUD-2025-01 / Aspecto 6 (Mediciones Ambientales)',
    standardCodeRel: '7.1.1',
    title: 'Actualización y calibración periódica de equipos de sonometría y dosimetría de ruido',
    descriptionNonConformity: 'Durante la auditoría interna se detectó que el informe de higiene industrial de ruido presentaba sonómetro con calibración acústica vencida por 45 días respecto al protocolo del fabricante.',
    immediateContainmentAction: 'Suspensión temporal del uso de mediciones internas hasta recalibración en laboratorio acreditado por ONAC y emisión de certificado vigente.',
    methodology: 'ISHIKAWA_6M',
    immediateCauses: {
      unsafeActs: ['Uso de equipo sin verificación previa en lista de pre-operación higiénica'],
      unsafeConditions: ['Alerta de software de vencimiento de calibración no vinculada a compras']
    },
    basicCauses: {
      personalFactors: ['Falta de inducción al auxiliar técnico en el control de trazabilidad metrológica'],
      workJobFactors: ['Ausencia de alerta temprana en la matriz de mantenimiento y calibración de equipos de higiene']
    },
    ishikawaAnalysis: {
      manoDeObra: ['Técnico de higiene omitió validar la etiqueta de calibración física', 'Rotación reciente del coordinador técnico'],
      metodo: ['Procedimiento de mediciones higiénicas no exigía fotocopia del certificado de calibración en el anexo de campo'],
      maquinaria: ['Sonómetro digital SoundMaster Pro con vencimiento de calibración de fábrica'],
      materiales: ['Falta de sellos adhesivos de advertencia "CALIBRACIÓN VENCIDA" en la maleta técnica'],
      medioAmbiente: ['Zona de almacenamiento de equipos sin tablero de control visual tipo Kanban'],
      medicion: ['Laboratorio metrológico externo con demora de 30 días en entrega de patrones acreditados ONAC']
    },
    actionPlan: [
      {
        id: 'act-001-1',
        activity: 'Envío de sonómetro a laboratorio acreditado ONAC y recepción de certificado patrón',
        responsible: 'Ing. Marcela Rincón (Líder SST)',
        targetDate: '2025-02-15',
        completionDate: '2025-02-12',
        allocatedBudget: 1850000,
        status: 'COMPLETADA',
        evidenceName: 'Certificado_Calibracion_ONAC_2025.pdf'
      },
      {
        id: 'act-001-2',
        activity: 'Inclusión de control de calibración en la Matriz de Equipos y Software de Gestión SST',
        responsible: 'Ing. Carlos Mendoza (Analista Calidad)',
        targetDate: '2025-02-28',
        completionDate: '2025-02-25',
        allocatedBudget: 600000,
        status: 'COMPLETADA',
        evidenceName: 'Matriz_Equipos_Metrologia_v3.xlsx'
      },
      {
        id: 'act-001-3',
        activity: 'Capacitación a supervisores e higienistas en verificación de calibración pre-uso',
        responsible: 'Ing. Marcela Rincón (Líder SST)',
        targetDate: '2025-03-10',
        completionDate: '2025-03-08',
        allocatedBudget: 450000,
        status: 'COMPLETADA',
        evidenceName: 'Acta_Capacitacion_Metrologia_SST.pdf'
      }
    ],
    responsibleLeader: 'Ing. Marcela Rincón Ortiz (Líder SST)',
    openDate: '2025-01-20',
    committedCloseDate: '2025-03-15',
    actualCloseDate: '2025-03-10',
    status: 'EFICAZ_CERRADA',
    efficacyVerdict: 'EFICAZ',
    efficacyEvaluationDate: '2025-05-15',
    efficacyEvaluatorName: 'Lic. Fernando Ortiz Salazar (Gerente General) y COPASST',
    efficacyNotes: 'Auditoría de seguimiento a los 60 días constató que el 100% de las mediciones ambientales ejecutadas cuentan con certificado ONAC vigente y checklist de verificación firmado.',
    recurrenceDetected: false,
    totalBudgetCop: 2900000,
    evidenceIds: ['evi-acpm-01-onac', 'evi-acpm-01-matriz', 'evi-acpm-01-acta']
  },
  {
    id: 'acpm-002',
    code: 'ACPM-SST-2025-002',
    type: 'CORRECTIVA',
    origin: 'INVESTIGACION_ATEL',
    originReference: 'Investigación Oficial ATEL INC-2025-001 (Res. 1401 de 2007)',
    standardCodeRel: '7.1.1',
    title: 'Instalación de bandeja de contención antiderrame y pisos epóxicos antideslizantes en zona de lubricación',
    descriptionNonConformity: 'Accidente de trabajo por caída al mismo nivel ocasionado por fuga de aceite hidráulico en el taller de mantenimiento mecánico.',
    immediateContainmentAction: 'Limpieza inmediata con kit absorbente hidrofóbico, señalización perimetral y sustitución temporal de la válvula defectuosa.',
    methodology: 'CINCO_PORQUES',
    immediateCauses: {
      unsafeActs: ['Tránsito de operario sin calzado con suela antideslizante certificada ASTM'],
      unsafeConditions: ['Presencia de película de aceite en piso liso de concreto']
    },
    basicCauses: {
      personalFactors: ['Exceso de confianza del personal operativo en zonas de lubricación'],
      workJobFactors: ['Inadecuada selección de superficie para talleres mecánicos de alta rotación de fluidos']
    },
    fiveWhysAnalysis: {
      why1: '¿Por qué cayó el trabajador? Porque resbaló con una mancha de aceite hidráulico.',
      why2: '¿Por qué había aceite en el piso? Porque el contenedor de transferencia de 55 galones tuvo un microderrame.',
      why3: '¿Por qué ocurrió el microderrame fuera de contención? Porque no se disponía de bandeja antiderrame certificada con rejilla.',
      why4: '¿Por qué no había bandeja antiderrame? Porque las compras de recipientes secundarios no se habían priorizado en la matriz de adquisiciones.',
      why5: '¿Por qué no se priorizó en compras? Porque el procedimiento de compras seguras 2.6.1 no estandarizaba el requerimiento técnico para trasvase de hidrocarburos.',
      rootCauseConclusion: 'Falla sistemática en la especificación técnica de compras de elementos de contención de hidrocarburos y falta de tratamiento antideslizante en piso del taller.'
    },
    actionPlan: [
      {
        id: 'act-002-1',
        activity: 'Adquisición e instalación de estibas antiderrames de polietileno de alta densidad (4 tambores)',
        responsible: 'Ing. David Castro (Jefe Mantenimiento)',
        targetDate: '2025-02-20',
        completionDate: '2025-02-18',
        allocatedBudget: 3400000,
        status: 'COMPLETADA',
        evidenceName: 'Factura_Estibas_Antiderrame_Certificadas.pdf'
      },
      {
        id: 'act-002-2',
        activity: 'Aplicación de recubrimiento epóxico antideslizante industrial en 120 m² de taller mecánico',
        responsible: 'Arq. Contratista Especializado / SST',
        targetDate: '2025-03-05',
        completionDate: '2025-03-02',
        allocatedBudget: 5800000,
        status: 'COMPLETADA',
        evidenceName: 'Acta_Entrega_Piso_Epoxico_Taller.pdf'
      },
      {
        id: 'act-002-3',
        activity: 'Divulgación de protocolo de trasvase de sustancias y uso obligatorio de kit de derrames',
        responsible: 'Ing. Marcela Rincón (Líder SST)',
        targetDate: '2025-03-12',
        completionDate: '2025-03-11',
        allocatedBudget: 350000,
        status: 'COMPLETADA',
        evidenceName: 'Registro_Asistencia_Trasvase_Seguro.pdf'
      }
    ],
    responsibleLeader: 'Ing. David Castro (Jefe Mantenimiento)',
    openDate: '2025-02-05',
    committedCloseDate: '2025-03-20',
    actualCloseDate: '2025-03-11',
    status: 'EFICAZ_CERRADA',
    efficacyVerdict: 'EFICAZ',
    efficacyEvaluationDate: '2025-05-20',
    efficacyEvaluatorName: 'Comisión Investigadora Tripartita y COPASST',
    efficacyNotes: 'Cero derrames y cero caídas al mismo nivel en el taller durante los 90 días posteriores a la intervención. Inspección periódica con 100% de cumplimiento.',
    recurrenceDetected: false,
    totalBudgetCop: 9550000,
    evidenceIds: ['evi-acpm-02-estibas', 'evi-acpm-02-piso', 'evi-acpm-02-acta']
  },
  {
    id: 'acpm-003',
    code: 'ACPM-SST-2025-003',
    type: 'PREVENTIVA',
    origin: 'INSPECCION_SST',
    originReference: 'Inspección Planeada de Seguridad INS-2025-002 (COPASST)',
    standardCodeRel: '7.1.1',
    title: 'Despeje permanente, demarcación perimetral y señalización fotoluminiscente de estaciones de emergencia',
    descriptionNonConformity: 'En recorrido mensual con el COPASST se observó bloqueo parcial de la ducha lavaojos de emergencia en zona de almacenamiento químico debido a estibas de empaque vacías.',
    immediateContainmentAction: 'Retiro y despeje inmediato de las estibas por parte del personal de bodega y reubicación en zona de reciclaje autorizada.',
    methodology: 'CINCO_PORQUES',
    immediateCauses: {
      unsafeActs: ['Ubicación temporal de materiales en zonas de circulación de emergencia'],
      unsafeConditions: ['Falta de demarcación en piso de radio de seguridad de 1.20 metros alrededor del lavaojos']
    },
    basicCauses: {
      personalFactors: ['Falta de interiorización de la cultura de libre acceso a equipos de primeros auxilios'],
      workJobFactors: ['Demarcación deteriorada por tránsito de montacargas']
    },
    actionPlan: [
      {
        id: 'act-003-1',
        activity: 'Demarcación con franjas amarillo-negro de alta resistencia y señalética fotoluminiscente NFPA',
        responsible: 'Tec. Seguridad Industrial / Bodega',
        targetDate: '2025-03-01',
        completionDate: '2025-02-26',
        allocatedBudget: 750000,
        status: 'COMPLETADA',
        evidenceName: 'Fotografia_Demarcacion_Lavaojos_2025.jpg'
      },
      {
        id: 'act-003-2',
        activity: 'Inspección semanal de libre acceso por parte del Vigía de Bodega',
        responsible: 'Líder COPASST Bodega',
        targetDate: '2025-03-15',
        completionDate: '2025-03-14',
        allocatedBudget: 200000,
        status: 'COMPLETADA',
        evidenceName: 'Checklist_Semanal_Equipos_Emergencia.pdf'
      }
    ],
    responsibleLeader: 'Líder COPASST / Coordinador Bodega',
    openDate: '2025-02-22',
    committedCloseDate: '2025-03-20',
    actualCloseDate: '2025-03-14',
    status: 'EFICAZ_CERRADA',
    efficacyVerdict: 'EFICAZ',
    efficacyEvaluationDate: '2025-04-30',
    efficacyEvaluatorName: 'Presidente COPASST',
    efficacyNotes: '100% de las 8 inspecciones semanales de seguimiento encontraron las estaciones de emergencia totalmente despejadas y operativas.',
    recurrenceDetected: false,
    totalBudgetCop: 950000,
    evidenceIds: ['evi-acpm-03-foto', 'evi-acpm-03-checklist']
  },
  {
    id: 'acpm-004',
    code: 'ACPM-SST-2025-004',
    type: 'MEJORA_CONTINUA',
    origin: 'REVISION_ALTA_DIRECCION',
    originReference: 'Revisión por la Alta Dirección RAD-2025-001 / Compromiso Directivo 3',
    standardCodeRel: '7.1.3',
    title: 'Migración y blindaje del repositorio digital de archivo obligatorio a 20 años en la nube corporativa',
    descriptionNonConformity: 'Oportunidad de mejora identificada en la revisión por la dirección para automatizar la retención documental legal del Art. 2.2.4.6.13 con copias inmutables y control de versiones.',
    immediateContainmentAction: 'Aseguramiento de respaldo offline semanal de toda la documentación del SG-SST en disco duro institucional custodiado en gerencia.',
    methodology: 'METODO_COMBINADO',
    immediateCauses: {
      unsafeActs: [],
      unsafeConditions: ['Dispersión de registros históricos en servidores locales con riesgo de pérdida']
    },
    basicCauses: {
      personalFactors: [],
      workJobFactors: ['Crecimiento acelerado de volumen de historias clínicas ocupacionales y certificados de capacitación']
    },
    actionPlan: [
      {
        id: 'act-004-1',
        activity: 'Contratación de módulo de almacenamiento cifrado en la nube con retención a 20 años y cumplimiento Habeas Data',
        responsible: 'Ing. Sistemas / Líder SST',
        targetDate: '2025-04-15',
        completionDate: '2025-04-10',
        allocatedBudget: 4200000,
        status: 'COMPLETADA',
        evidenceName: 'Contrato_Cloud_SST_Retencion_20Y.pdf'
      },
      {
        id: 'act-004-2',
        activity: 'Digitalización e indexación de archivos físicos de evaluaciones médicas de los últimos 5 años',
        responsible: 'Auxiliar SST / Gestión Documental',
        targetDate: '2025-05-30',
        completionDate: '2025-05-25',
        allocatedBudget: 2800000,
        status: 'COMPLETADA',
        evidenceName: 'Acta_Cierre_Digitalizacion_Archivos_SST.pdf'
      }
    ],
    responsibleLeader: 'Ing. Marcela Rincón Ortiz (Líder SST)',
    openDate: '2025-03-01',
    committedCloseDate: '2025-06-15',
    actualCloseDate: '2025-05-25',
    status: 'EFICAZ_CERRADA',
    efficacyVerdict: 'EFICAZ',
    efficacyEvaluationDate: '2025-06-30',
    efficacyEvaluatorName: 'Gerencia General & Revisoría Fiscal',
    efficacyNotes: 'Sistema opera al 100% con doble factor de autenticación, hash criptográfico de integridad y acceso inmediato a registros de 20 años para entes de control.',
    recurrenceDetected: false,
    totalBudgetCop: 7000000,
    evidenceIds: ['evi-acpm-04-contrato', 'evi-acpm-04-acta']
  },
  {
    id: 'acpm-005',
    code: 'ACPM-SST-2025-005',
    type: 'MEJORA_CONTINUA',
    origin: 'RECOMENDACION_ARL',
    originReference: 'Visita Técnica ARL Sura / Radicado REC-ARL-2025-01 (Biomecánica)',
    standardCodeRel: '7.1.2',
    title: 'Implementación del programa de pausas activas neuromusculares dirigidas e intervenciones ergonómicas en puestos de digitación',
    descriptionNonConformity: 'La ARL Sura recomendó durante visita técnica anual fortalecer la adherencia al programa de pausas activas ante síntomas osteomusculares reportados en extremidades superiores.',
    immediateContainmentAction: 'Activación de recordatorios de pausas activas cada 2 horas en pantallas de computadores mediante software corporativo.',
    methodology: 'METODO_COMBINADO',
    immediateCauses: {
      unsafeActs: ['Continuidad de jornadas de digitación superiores a 3 horas sin pausas'],
      unsafeConditions: ['Apoyapiés y soportes lumbares desajustados en puestos de trabajo de servicio al cliente']
    },
    basicCauses: {
      personalFactors: ['Baja motivación de los colaboradores para liderar las pausas activas'],
      workJobFactors: ['Falta de líderes de gimnasia laboral formados por la ARL']
    },
    actionPlan: [
      {
        id: 'act-005-1',
        activity: 'Formación de 8 "Líderes de Bienestar y Gimnasia Laboral" certificados por fisioterapia de ARL Sura',
        responsible: 'ARL Sura / Líder SST',
        targetDate: '2025-03-25',
        completionDate: '2025-03-20',
        allocatedBudget: 0,
        status: 'COMPLETADA',
        evidenceName: 'Certificados_Lideres_Pausas_ARL_Sura.pdf'
      },
      {
        id: 'act-005-2',
        activity: 'Adquisición de 25 descansapiés ajustables y 15 teclados ergonómicos recomendados por ARL',
        responsible: 'Compras / SST',
        targetDate: '2025-04-10',
        completionDate: '2025-04-05',
        allocatedBudget: 3850000,
        status: 'COMPLETADA',
        evidenceName: 'Factura_Dotacion_Ergonomica_Oficinas.pdf'
      }
    ],
    responsibleLeader: 'Fisioterapeuta Ocupacional / Líder SST',
    openDate: '2025-02-15',
    committedCloseDate: '2025-04-30',
    actualCloseDate: '2025-04-05',
    status: 'EFICAZ_CERRADA',
    efficacyVerdict: 'EFICAZ',
    efficacyEvaluationDate: '2025-06-15',
    efficacyEvaluatorName: 'Especialista en Ergonomía ARL Sura y COPASST',
    efficacyNotes: 'Adherencia a pausas activas subió del 42% al 93.8%. Disminución del 65% en reportes de sintomatología osteomuscular en la encuesta de confort del segundo trimestre.',
    recurrenceDetected: false,
    totalBudgetCop: 3850000,
    evidenceIds: ['evi-acpm-05-arl', 'evi-acpm-05-factura']
  }
];

export const initialArlRecommendations: ArlAuthorityRecommendation[] = [
  {
    id: 'rec-001',
    code: 'REC-ARL-2025-01',
    entity: 'ARL_SURA',
    visitDate: '2025-01-24',
    technicalSpecialist: 'Dra. Claudia Patricia Gómez (Especialista en Ergonomía y Biomecánica ARL Sura)',
    officialDocketNumber: 'RAD-SURA-MED-89104-2025',
    focusArea: 'BIOMECANICO',
    findingDescription: 'Se identificaron posturas sedentarias prolongadas y falta de apoyapiés regulables en 22 estaciones de trabajo administrativo del piso 3.',
    recommendedTechnicalMeasure: 'Dotar apoyapiés con inclinación ajustable bajo norma técnica colombiana NTC 5655, ajustar alturas de monitores a línea visual de 15° y formar multiplicadores de gimnasia laboral.',
    priorityLevel: 'ALTA',
    interventionDeadline: '2025-04-15',
    implementationProgressPercent: 100,
    status: 'CERRADA_SATISFACTORIA',
    closingDate: '2025-04-05',
    closingEvidenceSummary: '25 apoyapiés entregados con acta individual de recibo y 8 líderes de pausas activas formados con certificado emitido por ARL Sura.',
    linkedAcpmCode: 'ACPM-SST-2025-005'
  },
  {
    id: 'rec-002',
    code: 'REC-ARL-2025-02',
    entity: 'ARL_SURA',
    visitDate: '2025-02-14',
    technicalSpecialist: 'Ing. Jorge Enrique Morales (Consultor de Prevención en Alturas ARL Sura)',
    officialDocketNumber: 'RAD-SURA-ALT-90412-2025',
    focusArea: 'TRABAJO_EN_ALTURAS',
    findingDescription: 'La línea de vida horizontal de la cubierta de la bodega carecía de placa visible con fecha de recertificación anual y cálculo de carga ingenieril.',
    recommendedTechnicalMeasure: 'Realizar prueba de carga no destructiva por persona calificada según Resolución 4272 de 2021, instalar placa metálica identificadora de capacidad (5.000 lbf por persona) y actualizar hoja de vida.',
    priorityLevel: 'CRITICA',
    interventionDeadline: '2025-03-30',
    implementationProgressPercent: 100,
    status: 'CERRADA_SATISFACTORIA',
    closingDate: '2025-03-25',
    closingEvidenceSummary: 'Prueba de carga ejecutada satisfactoriamente por firma de ingeniería certificada, placa metálica instalada y radicado de aprobación enviado a la ARL.',
    linkedAcpmCode: 'ACPM-SST-2025-002'
  },
  {
    id: 'rec-003',
    code: 'REC-ARL-2025-03',
    entity: 'MINISTERIO_DEL_TRABAJO',
    visitDate: '2025-03-05',
    technicalSpecialist: 'Dr. Roberto Gómez (Inspector de Trabajo y Seguridad Social MinTrabajo)',
    officialDocketNumber: 'RAD-MINT-DT-BOG-2025-10492',
    focusArea: 'LEGAL_0312',
    findingDescription: 'Verificación del cumplimiento de la autoevaluación anual de estándares mínimos y radicación en el Fondo de Riesgos Laborales según Resolución 0312 de 2019.',
    recommendedTechnicalMeasure: 'Mantener a disposición inmediata el soporte digital de radicación anual y copia del plan de mejoramiento con firmas tripartitas formalizadas.',
    priorityLevel: 'ALTA',
    interventionDeadline: '2025-03-15',
    implementationProgressPercent: 100,
    status: 'CERRADA_SATISFACTORIA',
    closingDate: '2025-03-10',
    closingEvidenceSummary: 'Certificado de radicación virtual RAD-FRL-2025-789421-BOG exhibido y validado conforme en acta de visita inspectiva de MinTrabajo sin no conformidades.',
    linkedAcpmCode: 'ACPM-SST-2025-004'
  }
];

export const initialInstitutionalImprovementPlan: InstitutionalImprovementPlan = {
  id: 'plan-mej-2025',
  fiscalYear: 2025,
  selfEvaluationScore: 96.25,
  ratingLevel: 'ACEPTABLE',
  legalResolutionReference: 'Resolución 0312 de 2019 Arts. 27 y 28 / Dec. 1072 Art. 2.2.4.6.34',
  filingPlatform: 'FONDO_RIESGOS_LABORALES_MINTRABAJO',
  filingNumber: 'RAD-FRL-2025-789421-BOG',
  filingDate: '2025-01-18',
  arlTransmissionDate: '2025-01-20',
  arlDocketNumber: 'RAD-ARL-SURA-2025-019842',
  priorityStrategicObjectives: [
    'Mantener la calificación del SG-SST en nivel ACEPTABLE (>85%) en auditoría externa anual.',
    'Alcanzar CERO accidentes de trabajo mortales o graves en todas las sedes operativas.',
    'Lograr el 100% de cierre eficaz de las acciones preventivas y correctivas (ACPM) en menos de 45 días.',
    'Consolidar la transformación digital del archivo obligatorio de 20 años con firmas electrónicas criptográficas.',
    'Implementar el 100% de las recomendaciones técnicas emitidas por ARL Sura en visitas preventivas.'
  ],
  copasstApprovalDate: '2025-01-15',
  managementCommitmentBudgetCop: 35000000,
  progressPercent: 92.5,
  status: 'CONCLUIDO_CONFORME'
};

export const initialImprovementProcedure: ImprovementProcedure = {
  code: 'PR-SGSST-MEJ-001',
  name: 'Procedimiento Oficial para la Gestión de Acciones Preventivas, Correctivas y de Mejora Continua (ACPM) y No Conformidades',
  version: 'V001',
  effectiveDate: '2025-01-15',
  reviewFrequencyMonths: 12,
  approvalStatus: 'APROBADO_VIGENTE',
  legalArchivalYears: 20,
  employerSignature: {
    signed: true,
    signerName: 'Lic. Fernando Ortiz Salazar',
    signerRole: 'Representante Legal / Gerente General',
    signedAt: '2025-01-15T08:30:00Z'
  },
  sstLeaderSignature: {
    signed: true,
    signerName: 'Ing. Marcela Rincón Ortiz',
    licenseNumber: 'LIC-SST-2023-08941',
    signedAt: '2025-01-15T09:15:00Z'
  },
  copasstSignature: {
    signed: true,
    signerName: 'Lic. Julián Andrés Mora Díaz',
    representativeRole: 'Presidente del COPASST',
    signedAt: '2025-01-15T11:00:00Z'
  },
  sections: [
    {
      sectionNumber: 1,
      title: 'Objetivo General',
      content: 'Establecer directrices metodológicas y operativas para identificar, documentar, analizar la causa raíz, planificar, ejecutar y evaluar la eficacia de las Acciones Preventivas, Correctivas y de Mejora (ACPM) derivadas del SG-SST, asegurando la no reincidencia de desviaciones y la optimización continua del desempeño en seguridad y salud.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 y Art. 2.2.4.6.34',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 2,
      title: 'Alcance y Cobertura Integral',
      content: 'Aplica a todas las sedes de AGAE Solutions S.A.S., procesos operativos y administrativos, centros de trabajo, trabajadores directos, temporales, contratistas, subcontratistas y proveedores en misión a nivel nacional.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.28 y Art. 2.2.4.6.33',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 3,
      title: 'Marco Normativo y Referencias Legales',
      content: 'Decreto Único Reglamentario 1072 de 2015 (Artículos 2.2.4.6.13, 2.2.4.6.33, 2.2.4.6.34), Resolución 0312 de 2019 (Estándares Mínimos 7.1.1, 7.1.2, 7.1.3, 7.1.4 y Artículos 27 y 28 sobre Planes de Mejoramiento), Resolución 1401 de 2007 (Investigación de Accidentes e Incidentes de Trabajo) y Norma ISO 45001:2018 Cláusula 10.2.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 y Resolución 0312 de 2019',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 4,
      title: 'Definiciones Técnicas Operativas',
      content: 'Acción Correctiva: Acción tomada para eliminar la causa de una no conformidad u otra situación no deseable y evitar que vuelva a ocurrir. Acción Preventiva: Acción para eliminar la causa de una no conformidad potencial u otra situación potencial no deseable. Mejora Continua: Proceso recurrente de optimización del SG-SST. No Conformidad: Incumplimiento de un requisito normativo o procedimental.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.2 y Norma ISO 45001',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 5,
      title: 'Fuentes Generadoras de Acciones (Orígenes Obligatorios)',
      content: 'Las acciones se originan obligatoriamente en: 1) Investigaciones de incidentes, accidentes de trabajo y enfermedades laborales (ATEL). 2) Auditorías internas anuales. 3) Revisiones por la alta dirección. 4) Inspecciones planeadas de seguridad del COPASST. 5) Recomendaciones de la ARL o entes de vigilancia. 6) Reportes de condiciones inseguras por trabajadores. 7) Resultados de la autoevaluación de Estándares Mínimos.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 Parágrafos 1 y 2',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 6,
      title: 'Tratamiento de No Conformidades y Acción Inmediata de Contención',
      content: 'Identificada una no conformidad real o potencial, el líder del proceso y el SST deben implementar una acción de contención inmediata en un plazo máximo de 24 horas para mitigar el riesgo inminente, seguida del aislamiento del peligro y la notificación al COPASST.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 Numeral 1',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 7,
      title: 'Metodología Oficial de Análisis de Causa Raíz',
      content: 'Toda ACPM debe analizar su causa raíz utilizando métodos estandarizados: Diagrama de Causa-Efecto (Ishikawa 6M: Mano de Obra, Método, Maquinaria, Materiales, Medio Ambiente, Medición), Técnica de los 5 Porqués (cadena causal consecutiva) o Árbol de Fallos/Causas, diferenciando causas inmediatas (actos y condiciones) de causas básicas (factores personales y del trabajo).',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 Numeral 2 y Res. 1401 de 2007',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 8,
      title: 'Estructuración y Planificación del Plan de Acción',
      content: 'El plan de acción debe formularse dentro de los 10 días hábiles posteriores a la identificación. Cada tarea debe contener: actividad específica, responsable nominal, fecha límite impostergable, recursos presupuestales asignados e indicador verificable de entrega.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.33 Numeral 3',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 9,
      title: 'Gestión y Cierre de Recomendaciones Emitidas por la ARL',
      content: 'Las medidas técnicas prescritas por la ARL Sura y autoridades gubernamentales en visitas de asesoría o fiscalización deben registrarse en la Matriz de Recomendaciones y ejecutarse dentro de los plazos concertados, reportando el cierre formal mediante radicado oficial.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.34',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 10,
      title: 'Plan de Mejoramiento Institucional y Radicación Anual',
      content: 'Anualmente, con base en el puntaje de la Autoevaluación de Estándares Mínimos (Res. 0312 Arts. 27 y 28), se formulará el Plan de Mejoramiento Institucional, radicándolo en diciembre/enero en la plataforma del Fondo de Riesgos Laborales del Ministerio del Trabajo y enviándolo formalmente a la ARL.',
      legalBasis: 'Resolución 0312 de 2019 Artículos 27 y 28',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 11,
      title: 'Verificación Sistemática de la Eficacia de las Acciones',
      content: 'Transcurridos entre 30 y 90 días naturales posteriores al cierre del plan de acción, el Líder SST y el COPASST verificarán la eficacia comprobando objetivamente si: 1) Se eliminó o controló la causa raíz. 2) No hubo reincidencia de la desviación. 3) Mejoró el desempeño del indicador asociado.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.34 Parágrafo 1',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 12,
      title: 'Protocolo Obligatorio ante Ineficacia y Reincidencia',
      content: 'Si durante la evaluación de eficacia se detecta que la no conformidad reincidió o la causa no fue mitigada, la acción se declara NO EFICAZ, se reabre inmediatamente y se convoca a un nuevo equipo de análisis causal para reformular la intervención en un término no mayor a 5 días.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.34 Parágrafo 1',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 13,
      title: 'Roles, Responsabilidades y Rendición de Cuentas',
      content: 'La Gerencia General garantiza los recursos financieros y la aprobación del plan de mejora. El Líder SST custodia la matriz ACPM y lidera el análisis de causa raíz. El COPASST participa en las investigaciones, aprueba los planes de acción y audita la eficacia. Los líderes de proceso ejecutan las tareas asignadas.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.8 y Art. 2.2.4.6.12',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 14,
      title: 'Participación Activa y Veeduría Paritaria del COPASST',
      content: 'El COPASST revisará el estado de las ACPM en cada una de sus reuniones mensuales ordinarias, consignando en el acta el porcentaje de avance, desviaciones de fechas y dictámenes de eficacia evaluados en el periodo.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.15 y Art. 2.2.4.6.33',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 15,
      title: 'Indicadores de Gestión del Ciclo de Mejora Continua',
      content: 'Se medirán mensualmente: 1) Porcentaje de ACPM cerradas a tiempo: (Cerradas en fecha / Total programadas) * 100 (Meta >= 90%). 2) Porcentaje de Eficacia: (Acciones eficaces verificadas / Total acciones cerradas) * 100 (Meta >= 85%). 3) Tasa de reincidencia (Meta = 0%).',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.21 y Art. 2.2.4.6.22',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 16,
      title: 'Comunicación y Socialización a las Partes Interesadas',
      content: 'Las lecciones aprendidas y los cambios procedimentales derivados de las ACPM deben ser divulgados a todos los trabajadores mediante boletines de seguridad, charlas de 5 minutos y actualización de matrices de peligros en un plazo máximo de 15 días tras el cierre.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.14',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 17,
      title: 'Archivo Legal Digital Obligatorio por 20 Años',
      content: 'Todas las matrices ACPM, análisis de Ishikawa, 5 Porqués, evidencias de ejecución, radicados ante MinTrabajo/ARL y actas de verificación de eficacia deben conservarse bajo archivo digital inmutable por un periodo mínimo de veinte (20) años contados a partir de su cierre.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.13 Numeral 4',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    },
    {
      sectionNumber: 18,
      title: 'Control de Cambios, Revisión Periódica y Aprobación Tripartita',
      content: 'Este procedimiento se revisará como mínimo una (1) vez al año o extraordinariamente ante cambios normativos o auditorías. Toda modificación requiere la aprobación y firma conjunta del Representante Legal, el Líder SST y el Presidente del COPASST.',
      legalBasis: 'Decreto 1072 de 2015 Art. 2.2.4.6.34',
      isMandatory: true,
      version: 'V001',
      lastUpdated: '2025-01-15'
    }
  ]
};

export const initialImprovementGlobalState: ImprovementGlobalState = {
  actions: initialImprovementActions,
  arlRecommendations: initialArlRecommendations,
  institutionalPlan: initialInstitutionalImprovementPlan,
  procedure: initialImprovementProcedure
};
