// src/lib/change-management-mock.ts
/**
 * MOCK DATA Y PROCEDIMIENTO OFICIAL PARA EL ESTÁNDAR 2.8.1: GESTIÓN DEL CAMBIO
 * Marco Regulatorio:
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.26 (Gestión del cambio)
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.8 Parágrafo 2 (Participación del COPASST)
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.13 (Retención documental por 20 años)
 * - Resolución 0312 de 2019, Estándar 2.8.1 (Procedimiento para la Gestión del Cambio - 1.0%)
 */

import { ChangeManagementRecord, ChangeProcedure18Sections } from '@/types/change-management';

export const initialChangeProcedure18Sections: ChangeProcedure18Sections = {
  code: 'PR-SGSST-CAM-001',
  title: 'PROCEDIMIENTO REGULATORIO PARA LA GESTIÓN DEL CAMBIO EN SEGURIDAD Y SALUD EN EL TRABAJO',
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
      signedAt: '2026-01-15 14:00',
      token: 'SIG-MGR-CAM-2026-9041'
    },
    sstLeader: {
      name: 'Ing. Marcela Rincón Ortiz',
      role: 'Especialista en Seguridad y Salud en el Trabajo',
      license: 'LIC-SST-2023-08941 Mintrabajo',
      signed: true,
      signedAt: '2026-01-15 11:30',
      token: 'SIG-SST-CAM-2026-3829'
    },
    copasst: {
      presidentName: 'Lic. Carlos Mendoza Pardo',
      secretaryName: 'Ing. Marcela Rincón Ortiz',
      signed: true,
      signedAt: '2026-01-15 16:45',
      token: 'SIG-COP-CAM-2026-5512'
    }
  },
  changeHistory: [
    {
      version: '01',
      date: '2024-01-20',
      description: 'Emisión inicial conforme al Decreto 1072 de 2015 y estándares mínimos de la Resolución 0312 de 2019.',
      author: 'Ing. Marcela Rincón Ortiz'
    },
    {
      version: '02',
      date: '2025-01-18',
      description: 'Integración del concepto previo vinculante del COPASST y alineación con la norma ISO 45001:2018 (Cláusula 8.1.3).',
      author: 'Ing. Marcela Rincón Ortiz'
    },
    {
      version: 'V001',
      date: '2026-01-15',
      description: 'Digitalización del formato MOC en plataforma web, enlace directo con matriz IPEC (GTC-45), módulo central ACPM y archivo por 20 años.',
      author: 'Ing. Marcela Rincón Ortiz'
    }
  ],
  sections: [
    {
      number: 1,
      title: 'OBJETIVO DEL PROCEDIMIENTO',
      content: 'Establecer la metodología sistemática y obligatoria para identificar, evaluar, controlar y comunicar los impactos sobre la Seguridad y Salud en el Trabajo (SST) derivados de cualquier modificación interna (procesos, instalaciones, métodos, maquinaria o estructura organizacional) o externa (cambios normativos, tecnológicos, biológicos o de proveedores), garantizando que las medidas de prevención y control se adopten con anterioridad a su puesta en marcha y con la debida participación del COPASST, en estricto cumplimiento del Artículo 2.2.4.6.26 del Decreto 1072 de 2015.'
    },
    {
      number: 2,
      title: 'ALCANCE Y APLICACIÓN',
      content: 'Aplica a todas las sedes operativas, bodegas de almacenamiento, plantas de producción, oficinas administrativas, contratistas, proveedores de bienes y servicios críticos, y a cualquier proyecto de modernización, remodelación o actualización legal que desarrolle la organización en todo el territorio colombiano.'
    },
    {
      number: 3,
      title: 'DEFINICIONES OPERATIVAS Y LEGALES',
      content: '• Gestión del Cambio (MOC - Management of Change): Proceso formal para planear, evaluar e implementar cambios asegurando que no se generen nuevos peligros no controlados ni se degraden las barreras existentes.\n• Cambio Interno: Modificaciones originadas dentro de la empresa, tales como introducción de nueva maquinaria, redistribución locativa, cambios en procesos productivos, reorganización del personal o creación de nuevos puestos de trabajo.\n• Cambio Externo: Factores externos que impactan la operación, tales como expedición de nuevas normas laborales/SST, pandemias, avances tecnológicos o sustitución de contratistas críticos.\n• Peligro Emergente: Aquel riesgo o condición insegura introducido directamente como consecuencia de la modificación planteada.\n• Riesgo Residual: Nivel de riesgo que permanece tras la aplicación de la jerarquía de controles de ingeniería y administrativos.\n• Transición Segura: Periodo controlado de pruebas previas a la puesta en marcha oficial bajo supervisión de SST.'
    },
    {
      number: 4,
      title: 'MARCO REGULATORIO Y JURÍDICO APLICABLE',
      content: '• Decreto 1072 de 2015, Artículo 2.2.4.6.26: "Gestión del cambio. El empleador o contratante debe implementar y mantener un procedimiento para evaluar el impacto sobre la seguridad y salud en el trabajo que puedan generar los cambios internos o externos... Antes de introducir los cambios, el empleador debe realizar la identificación de peligros y evaluación de riesgos... con el apoyo del COPASST o Vigía de SST".\n• Decreto 1072 de 2015, Artículo 2.2.4.6.8 Parágrafo 2: Participación y consulta a los trabajadores y al COPASST.\n• Decreto 1072 de 2015, Artículo 2.2.4.6.13 Numeral 1: Conservación de registros del SG-SST durante mínimo veinte (20) años contados a partir de su emisión.\n• Resolución 0312 de 2019, Estándar 2.8.1: Procedimiento para la gestión del cambio (Ponderación 1.0%).\n• Guía Técnica Colombiana GTC-45 (Segunda actualización): Identificación de peligros, evaluación y valoración de los riesgos.'
    },
    {
      number: 5,
      title: 'TIPOLOGÍA Y CLASIFICACIÓN DE CAMBIOS',
      content: 'Los cambios se clasifican obligatoriamente en dos categorías:\n1. CAMBIOS INTERNOS:\n  a) Introducción de nuevos procesos de trabajo o líneas operacionales.\n  b) Cambios en métodos operacionales, jornadas, turnos o ritmos de trabajo.\n  c) Reformas locativas, obras civiles, demoliciones o redistribución física de bodegas/oficinas.\n  d) Adquisición, reemplazo, modernización o baja de maquinaria, equipos y herramientas industriales.\n  e) Modificaciones en la estructura organizacional, organigramas o reestructuración de áreas.\n  f) Cambios en el personal que ocupa cargos críticos o de alto riesgo.\n2. CAMBIOS EXTERNOS:\n  a) Expedición o modificación de leyes, decretos o resoluciones de SST expedidas por el Ministerio del Trabajo o MinSalud.\n  b) Avances tecnológicos, software industrial o sistemas telemáticos.\n  c) Emergencias sanitarias, alertas epidemiológicas o eventos de fuerza mayor.\n  d) Cambio de contratistas críticos, empresas de transporte o empresas de servicios temporales.'
    },
    {
      number: 6,
      title: 'FLUJO DE SOLICITUD Y REGISTRO MOC (MANAGEMENT OF CHANGE)',
      content: 'Cualquier líder de proceso o trabajador que identifique la necesidad de un cambio debe diligenciar el formato oficial de Solicitud de Cambio MOC (FOR-SGSST-CAM-001) a través de la plataforma integrada del SG-SST con al menos quince (15) días calendario de antelación a la fecha estimada de ejecución. La solicitud debe incluir: descripción técnica del cambio, justificación operativa, área impactada, personal estimado afectado y fecha prevista de implementación.'
    },
    {
      number: 7,
      title: 'EVALUACIÓN PREVIA DE PELIGROS Y VALORACIÓN DEL RIESGO',
      content: 'El Responsable del SG-SST junto con el líder del área solicitante realiza una evaluación preliminar de riesgos bajo la metodología GTC-45 antes de aprobar cualquier orden de compra o intervención física. Se evalúan los peligros biomecánicos, físicos, químicos, biológicos, psicosociales, mecánicos, eléctricos y locativos. Si el riesgo inherente resulta en Nivel I (No Aceptable), el cambio queda suspendido hasta formular controles de ingeniería obligatorios.'
    },
    {
      number: 8,
      title: 'JERARQUÍA DE CONTROLES OBLIGATORIA',
      content: 'Para todo peligro identificado en la evaluación preliminar, deben plantearse controles respetando la jerarquía establecida en el Artículo 2.2.4.6.24 del Decreto 1072 de 2015:\n1. Eliminación: Suprimir la fuente de peligro cuando sea técnicamente viable.\n2. Sustitución: Reemplazar materiales o maquinarias por alternativas de menor riesgo.\n3. Controles de Ingeniería: Instalación de guardas perimetrales, paradas de emergencia en lazo cerrado, enclavamientos, sistemas de ventilación puntual y barreras físicas.\n4. Controles Administrativos y Capacitación: Elaboración o ajuste de POEs, señalización preventiva y programa de reentrenamiento técnico.\n5. Equipos de Protección Personal (EPP): Dotación de elementos certificados bajo norma ANSI/EN/NTC adecuados al nuevo riesgo.'
    },
    {
      number: 9,
      title: 'CONSULTA OBLIGATORIA Y CONCEPTO TÉCNICO DEL COPASST',
      content: 'En cumplimiento del Parágrafo del Artículo 2.2.4.6.26, toda solicitud de cambio con riesgo evaluado debe presentarse al Comité Paritario de Seguridad y Salud en el Trabajo (COPASST). El COPASST deliberará en reunión ordinaria o extraordinaria, revisará la matriz de peligros pre-cambio y emitirá un concepto formal registrado en acta (Favorable sin observaciones, Favorable con recomendaciones, o Requiere ajustes previos) suscrito por su Presidente y Secretario.'
    },
    {
      number: 10,
      title: 'PLAN DE ACCIÓN Y TRANSICIÓN SEGURA DEL CAMBIO',
      content: 'Una vez avalado el concepto, se formula el Plan de Transición que incluye actividades con responsables y fechas fatales previas a la puesta en marcha: socialización del nuevo procedimiento operativo (POE), inducción a los operarios, exámenes médicos ocupacionales de aptitud (si aplica cambio de perfil), pruebas en vacío de maquinaria, y validación de sistemas de bloqueo/etiquetado (LOTO).'
    },
    {
      number: 11,
      title: 'ARTICULACIÓN CON EL PLAN DE TRABAJO ANUAL Y PRESUPUESTO SST',
      content: 'El Responsable del SG-SST debe contrastar el cambio con el Plan de Trabajo Anual (Estándar 2.1.4) y el Presupuesto Asignado (Estándar 1.1.2). Si la modificación demanda recursos financieros no previstos para controles de ingeniería o capacitaciones, se tramita adición presupuestal ante la Gerencia General.'
    },
    {
      number: 12,
      title: 'ACTUALIZACIÓN OBLIGATORIA DE LA MATRIZ DE PELIGROS (IPEC)',
      content: 'De acuerdo con el mandato legal, la Matriz de Identificación de Peligros, Evaluación y Valoración de Riesgos (IPEC) debe actualizarse formalmente dentro de los quince (15) días siguientes a la puesta en marcha definitiva del cambio, incorporando los nuevos puestos, tareas y controles verificados.'
    },
    {
      number: 13,
      title: 'PROTOCOLO DE COMUNICACIÓN Y DIVULGACIÓN A LOS TRABAJADORES',
      content: 'Ningún trabajador o contratista iniciará labores bajo las nuevas condiciones sin haber recibido y firmado la constancia de divulgación de los nuevos riesgos y medidas preventivas adoptadas. Se empleará la cartelera digital, correos institucionales y el Centro Móvil QR del SG-SST.'
    },
    {
      number: 14,
      title: 'PUESTA EN MARCHA Y VERIFICACIÓN POST-IMPLEMENTACIÓN',
      content: 'A los treinta (30) y sesenta (60) días posteriores al inicio de operaciones, el Responsable del SG-SST y un delegado del COPASST realizarán una inspección de seguridad en campo para evaluar: tasa de incidentes/accidentes generados, desviaciones operativas observadas y adherencia al nuevo estándar. Si se reporta algún evento adverso, se activa de inmediato el módulo de Acciones Correctivas (ACPM).'
    },
    {
      number: 15,
      title: 'GESTIÓN DE DESVÍOS Y ARTICULACIÓN CON EL MÓDULO ACPM',
      content: 'Cuando la verificación post-implementación o las auditorías revelen fallas en los controles de ingeniería, incumplimiento del plan de transición o resistencia operativa que vulnere la seguridad, se aperturará de forma automática una Acción Correctiva o de Mejora (ACPM) vinculada al código MOC en el módulo central de acciones preventivas y correctivas del sistema.'
    },
    {
      number: 16,
      title: 'CIERRE FORMAL DEL CAMBIO Y APROBACIÓN GERENCIAL',
      content: 'El cambio se considerará formalmente cerrado cuando: (1) Se completen el 100% de las acciones del plan de transición, (2) Se verifique la efectividad de los controles en campo sin incidentes, (3) Se actualice la matriz IPEC, y (4) Se cuente con el visto bueno del Representante Legal y Líder SST con licencia vigente.'
    },
    {
      number: 17,
      title: 'CUSTODIA, ARCHIVO Y RETENCIÓN DOCUMENTAL POR 20 AÑOS',
      content: 'Conforme al Artículo 2.2.4.6.13 del Decreto 1072 de 2015, el expediente digital íntegro de cada solicitud MOC (formulario, matriz de peligros, acta del COPASST, plan de transición, firmas y verificación post-cambio) se archivará de manera inmutable en el Repositorio Documental Central con retención legal obligatoria de veinte (20) años contados a partir de su cierre definitivo.'
    },
    {
      number: 18,
      title: 'CONTROL DE VERSIONES, AUDITORÍA ANUAL Y MEJORA CONTINUA',
      content: 'El presente procedimiento se revisará como mínimo una (1) vez al año o cada vez que se presenten modificaciones normativas en la legislación colombiana. Será auditado en la revisión por la alta dirección (Artículo 2.2.4.6.31) y formará parte de las auditorías de cumplimiento legal del SG-SST.'
    }
  ]
};

export const initialChangeManagementRecords: ChangeManagementRecord[] = [
  {
    id: 'moc-2026-001',
    code: 'MOC-2026-001',
    title: 'Sustitución de Puente Grúa Convencional por Sistema Automatizado con Sensores Anticolisión',
    requestDate: '2026-01-20',
    targetImplementationDate: '2026-02-28',
    requesterName: 'Ing. Gustavo Adolfo Peña',
    requesterRole: 'Jefe de Operaciones y Mantenimiento Industrial',
    areaAffected: 'Nave de Almacenamiento y Carga Pesada (Bodega Principal)',
    category: 'INTERNO',
    sourceType: 'MAQUINARIA_EQUIPOS',
    description: 'Reemplazo del puente grúa birraíl mecánico de 10 toneladas por un sistema electromecánico automatizado con control remoto inalámbrico ergonómico, cortinas ópticas perimetrales y sensores lidar anticolisión con los racks.',
    justification: 'El equipo anterior presentaba fatiga estructural, vibraciones excesivas en la cabina del operario y riesgo latente de caída de cargas sobre pasillos peatonales.',
    status: 'CERRADO_EFECTIVO',
    overallInherentRisk: 'I_NO_ACEPTABLE',
    overallResidualRisk: 'III_MEJORABLE',
    hazardAssessments: [
      {
        id: 'hz-moc-01-1',
        hazardCategory: 'Seguridad - Mecánico',
        specificHazard: 'Atrapamiento en partes móviles del carro de traslación y desprendimiento de carga pesada',
        potentialHarm: 'Aplastamiento, fracturas múltiples, traumatismo craneoencefálico severo o muerte',
        exposedWorkersCount: 14,
        inherentRisk: 'I_NO_ACEPTABLE',
        hierarchyControls: {
          engineering: 'Enclavamiento con doble freno electromagnético de disco, sensor de sobrecarga al 105% y cortinas de luz láser perimetrales que detienen el equipo si ingresa un peatón al radio de giro.',
          administrative: 'Elaboración del POE-MEC-GRUA-01, certificación de 4 operadores bajo estándar ASME B30.2 por entidad acreditada y demarcación de zona de exclusión con pintura epóxica fotoluminiscente.',
          epp: 'Casco con barbuquejo dieléctrico tipo II, calzado con puntera de composite y chaleco de alta visibilidad clase 3.'
        },
        residualRisk: 'III_MEJORABLE',
        requiresIpecUpdate: true,
        requiresAnnualPlanUpdate: true
      },
      {
        id: 'hz-moc-01-2',
        hazardCategory: 'Seguridad - Eléctrico',
        specificHazard: 'Contacto eléctrico directo e indirecto en acometida trifásica de 440V y tablero de control PLC',
        potentialHarm: 'Electrocución, quemaduras de tercer grado por arco eléctrico o paro cardiorrespiratorio',
        exposedWorkersCount: 4,
        inherentRisk: 'I_NO_ACEPTABLE',
        hierarchyControls: {
          engineering: 'Tablero eléctrico con grado de protección IP66, relés diferenciales de disparo ultrarrápido y aislamiento clase F.',
          administrative: 'Procedimiento de Bloqueo y Etiquetado LOTO obligatorio para todo mantenimiento preventivo. Calificación de electricistas bajo RETIE.',
          epp: 'Guantes dieléctricos clase 1 con sobreguantes de vaqueta y careta de protección contra arco eléctrico (12 cal/cm²).'
        },
        residualRisk: 'IV_ACEPTABLE',
        requiresIpecUpdate: true,
        requiresAnnualPlanUpdate: false
      }
    ],
    copasstConcept: {
      actaNumber: 'Acta Ordinaria COPASST No. 02-2026',
      meetingDate: '2026-02-18',
      verdict: 'FAVORABLE_CON_RECOMENDACIONES',
      recommendations: 'El COPASST aprueba la instalación del nuevo puente grúa al constatar la alta efectividad de los sensores anticolisión. Se recomienda enfáticamente programar un simulacro de rescate de cargas suspendidas antes de la inauguración oficial.',
      presidentSigned: true,
      presidentName: 'Lic. Carlos Mendoza Pardo',
      secretarySigned: true,
      secretaryName: 'Ing. Marcela Rincón Ortiz',
      signatureDate: '2026-02-18 17:00'
    },
    transitionPlan: [
      {
        id: 'tra-01-1',
        description: 'Capacitación teórico-práctica y certificación de 4 operarios en el manejo del nuevo telemando inalámbrico y lectura de alarmas del PLC.',
        category: 'CAPACITACION',
        responsible: 'Ing. Gustavo Peña / Proveedor Técnico Grúas Col.',
        deadline: '2026-02-22',
        status: 'COMPLETADA',
        completionDate: '2026-02-21',
        evidenceRef: 'CERT-GRUA-4OPS-2026.pdf'
      },
      {
        id: 'tra-01-2',
        description: 'Redacción y divulgación formal del Procedimiento Operativo Estandarizado POE-MEC-GRUA-01 a todo el personal de bodega.',
        category: 'POE_PROCEDIMIENTO',
        responsible: 'Ing. Marcela Rincón Ortiz (Líder SST)',
        deadline: '2026-02-24',
        status: 'COMPLETADA',
        completionDate: '2026-02-23',
        evidenceRef: 'POE-MEC-GRUA-01-FIRMADO.pdf'
      },
      {
        id: 'tra-01-3',
        description: 'Instalación de barreras físicas perimetrales y demarcación de zonas ciegas y de exclusión en piso de bodega con pintura de tráfico.',
        category: 'SENALIZACION',
        responsible: 'Mantenimiento Locativo / Contratista Pinturas',
        deadline: '2026-02-25',
        status: 'COMPLETADA',
        completionDate: '2026-02-25',
        evidenceRef: 'REG-FOTO-DEMARCACION-BOD1.pdf'
      },
      {
        id: 'tra-01-4',
        description: 'Pruebas de carga dinámica al 100% y 125% con dinamómetro certificado y verificación de corte automático de emergencia.',
        category: 'CONTROL_INGENIERIA',
        responsible: 'Carlos Alberto Mendoza Gutiérrez e Inspector Certificador ARL',
        deadline: '2026-02-27',
        status: 'COMPLETADA',
        completionDate: '2026-02-26',
        evidenceRef: 'ACTA-PRUEBAS-CARGA-ING.pdf'
      }
    ],
    postVerification: {
      verificationDate: '2026-03-30',
      inspector: 'Ing. Marcela Rincón Ortiz',
      inspectorRole: 'Líder del SG-SST',
      incidentsReported: 0,
      unplannedDeviations: 'Ninguna. Los operadores reportaron una reducción significativa de fatiga en hombros y cuello al usar el mando ergonómico inalámbrico en lugar de la botonera colgante.',
      effectivenessScore: 98,
      isSuccessful: true,
      ipecUpdated: true,
      ipecUpdatedDate: '2026-03-05',
      annualPlanUpdated: true,
      annualPlanUpdatedDate: '2026-02-28',
      closedBy: 'Lic. Fernando Ortiz Salazar (Gerente General)',
      closingDate: '2026-03-31',
      closingNotes: 'Cambio culminado exitosamente. Se archiva el expediente con vigencia por 20 años en el repositorio central.'
    },
    repositoryDocId: 'DOC-REP-CAM-2026-001',
    retentionYears: 20,
    signatures: {
      managerSigned: true,
      managerName: 'Lic. Fernando Ortiz Salazar',
      managerDate: '2026-03-31 16:30',
      sstLeaderSigned: true,
      sstLeaderName: 'Ing. Marcela Rincón Ortiz',
      sstLicense: 'LIC-SST-2023-08941',
      sstLeaderDate: '2026-03-31 15:45'
    }
  },
  {
    id: 'moc-2026-002',
    code: 'MOC-2026-002',
    title: 'Reforma Locativa y Ampliación de Pasillos Peatonales en Bodega 2',
    requestDate: '2026-02-10',
    targetImplementationDate: '2026-04-15',
    requesterName: 'Arq. Ricardo Restrepo',
    requesterRole: 'Director de Infraestructura y Obras Civiles',
    areaAffected: 'Bodega 2 (Zona de Despachos y Alistamiento)',
    category: 'INTERNO',
    sourceType: 'INSTALACIONES_LOCATIVAS',
    description: 'Demolición de tabiques divisorios de mampostería no estructural para ampliar el pasillo de tránsito peatonal de 1.2m a 2.5m y reubicación de dos salidas de emergencia hacia la fachada norte.',
    justification: 'Cumplimiento de la Resolución 2400 de 1979 respecto al ancho mínimo de pasillos y segregación definitiva de flujo de montacargas vs trabajadores a pie.',
    status: 'EN_IMPLEMENTACION',
    overallInherentRisk: 'II_ACEPTABLE_CONTROL',
    overallResidualRisk: 'III_MEJORABLE',
    hazardAssessments: [
      {
        id: 'hz-moc-02-1',
        hazardCategory: 'Seguridad - Locativo',
        specificHazard: 'Trabajos de demolición civil, proyección de fragmentos de ladrillo y desniveles en piso',
        potentialHarm: 'Laceraciones, contusiones por caída de escombros, tropiezos y caídas al mismo nivel',
        exposedWorkersCount: 18,
        inherentRisk: 'II_ACEPTABLE_CONTROL',
        hierarchyControls: {
          engineering: 'Cerramiento completo de la zona de obra con mamparas de madera prensada y lona sintética de contención de 2.2m de altura.',
          administrative: 'Permiso de trabajo seguro para contratistas civiles, delimitación con cinta de peligro y redefinición provisional de ruta de evacuación debidamente señalizada.',
          epp: 'Casco de seguridad con barbuquejo, gafas de policarbonato con protección lateral y calzado con puntera de seguridad.'
        },
        residualRisk: 'III_MEJORABLE',
        requiresIpecUpdate: true,
        requiresAnnualPlanUpdate: false
      },
      {
        id: 'hz-moc-02-2',
        hazardCategory: 'Higiénico - Químico',
        specificHazard: 'Emisión de material particulado (polvo de cemento y sílice respirable) durante picado de muros',
        potentialHarm: 'Irritación de vías respiratorias superiores, conjuntivitis por polvo y neumoconiosis por exposición prolongada',
        exposedWorkersCount: 6,
        inherentRisk: 'II_ACEPTABLE_CONTROL',
        hierarchyControls: {
          engineering: 'Humectación previa de muros antes del picado y extracción localizada con ventilador axial industrial hacia el exterior.',
          administrative: 'Restricción de horarios de demolición exclusivamente a jornadas nocturnas (6:00 pm a 10:00 pm) para no exponer al personal de despacho.',
          epp: 'Respiradores para partículas N95 certificados NIOSH para cuadrilla de demolición.'
        },
        residualRisk: 'IV_ACEPTABLE',
        requiresIpecUpdate: false,
        requiresAnnualPlanUpdate: false
      }
    ],
    copasstConcept: {
      actaNumber: 'Acta Ordinaria COPASST No. 03-2026',
      meetingDate: '2026-03-18',
      verdict: 'FAVORABLE_CON_RECOMENDACIONES',
      recommendations: 'El COPASST da concepto favorable reconociendo la mejora a largo plazo para evitar atropellamientos con montacargas. Exige que durante los 12 días que dure la obra se mantengan extintores portátiles multipropósito junto a la mampara temporal.',
      presidentSigned: true,
      presidentName: 'Lic. Carlos Mendoza Pardo',
      secretarySigned: true,
      secretaryName: 'Ing. Marcela Rincón Ortiz',
      signatureDate: '2026-03-18 17:30'
    },
    transitionPlan: [
      {
        id: 'tra-02-1',
        description: 'Validación de afiliación a ARL en nivel de riesgo V y entrega de EPP a la cuadrilla de 4 obreros de la constructora contratista.',
        category: 'CONTROL_INGENIERIA',
        responsible: 'Ing. Marcela Rincón Ortiz / Inspector SST',
        deadline: '2026-03-20',
        status: 'COMPLETADA',
        completionDate: '2026-03-20',
        evidenceRef: 'PILA-CONTRATISTA-OBRAS-MARZO.pdf'
      },
      {
        id: 'tra-02-2',
        description: 'Instalación de señalización temporal de ruta de evacuación sustituta y plano de emergencia actualizado en acrílico.',
        category: 'SENALIZACION',
        responsible: 'Coordinador de Emergencias / Brigada SST',
        deadline: '2026-03-22',
        status: 'COMPLETADA',
        completionDate: '2026-03-22',
        evidenceRef: 'PLANO-EVAC-PROVISIONAL-BOD2.pdf'
      },
      {
        id: 'tra-02-3',
        description: 'Supervisión en campo de la demolición nocturna e inspección preoperacional de herramientas neumáticas.',
        category: 'POE_PROCEDIMIENTO',
        responsible: 'Inspector de Seguridad y Salud en el Trabajo',
        deadline: '2026-04-05',
        status: 'EN_PROGRESO'
      },
      {
        id: 'tra-02-4',
        description: 'Pintura final y aplicación de recubrimiento epóxico antideslizante con demarcación de líneas peatonales amarillas de 10 cm.',
        category: 'SENALIZACION',
        responsible: 'Arq. Ricardo Restrepo / Contratista Obras',
        deadline: '2026-04-12',
        status: 'PENDIENTE'
      }
    ],
    retentionYears: 20,
    signatures: {
      managerSigned: true,
      managerName: 'Lic. Fernando Ortiz Salazar',
      managerDate: '2026-03-19 09:30',
      sstLeaderSigned: true,
      sstLeaderName: 'Ing. Marcela Rincón Ortiz',
      sstLicense: 'LIC-SST-2023-08941',
      sstLeaderDate: '2026-03-18 18:00'
    }
  },
  {
    id: 'moc-2026-003',
    code: 'MOC-2026-003',
    title: 'Actualización Normativa Externa por Expedición de Resolución 4272 de 2021 (Trabajo Seguro en Alturas)',
    requestDate: '2026-01-10',
    targetImplementationDate: '2026-02-15',
    requesterName: 'Ing. Marcela Rincón Ortiz',
    requesterRole: 'Líder del SG-SST',
    areaAffected: 'Toda la Empresa - Cuadrillas de Mantenimiento de Cubiertas y Almacenamiento en Alturas',
    category: 'EXTERNO',
    sourceType: 'NUEVA_LEGISLACION',
    description: 'Adecuación integral del Programa de Prevención y Protección contra Caídas (PPPC) conforme a los nuevos requerimientos de la Resolución 4272 de 2021 del Ministerio del Trabajo: actualización del umbral de altura a 2.0 metros, homologación de perfiles de trabajador autorizado y coordinador de alturas.',
    justification: 'Exigencia jurídica vinculante emanada del Ministerio del Trabajo. Obliga a certificar nuevamente a los trabajadores autorizados y revalidar la resistencia de las líneas de vida a 5000 lb (22.2 kN).',
    status: 'CERRADO_EFECTIVO',
    overallInherentRisk: 'I_NO_ACEPTABLE',
    overallResidualRisk: 'IV_ACEPTABLE',
    hazardAssessments: [
      {
        id: 'hz-moc-03-1',
        hazardCategory: 'Seguridad - Trabajo en Alturas',
        specificHazard: 'Caídas a distinto nivel en mantenimiento de cubiertas y racks de más de 4 metros de altura',
        potentialHarm: 'Politraumatismos severos, incapacidad permanente o muerte',
        exposedWorkersCount: 12,
        inherentRisk: 'I_NO_ACEPTABLE',
        hierarchyControls: {
          engineering: 'Certificación estructural anual de líneas de vida fijas horizontales y puntos de anclaje por ingeniero calculista.',
          administrative: 'Actualización del Permiso de Trabajo en Alturas con lista de chequeo de la Res. 4272/21, aptitud médica ocupacional con énfasis en alturas vigente.',
          epp: 'Arnés de cuerpo entero dieléctrico certificado ANSI Z359.11, eslinga con absorbedor de impacto y doble terminal (tipo Y).'
        },
        residualRisk: 'IV_ACEPTABLE',
        requiresIpecUpdate: true,
        requiresAnnualPlanUpdate: true
      }
    ],
    copasstConcept: {
      actaNumber: 'Acta Extraordinaria COPASST No. 01-2026',
      meetingDate: '2026-01-25',
      verdict: 'FAVORABLE_SIN_OBSERVACIONES',
      recommendations: 'El COPASST respalda unánimemente la actualización y solicita que la ARL acompañe la jornada de reentrenamiento de alturas para verificar la idoneidad del centro de entrenamiento.',
      presidentSigned: true,
      presidentName: 'Lic. Carlos Mendoza Pardo',
      secretarySigned: true,
      secretaryName: 'Ing. Marcela Rincón Ortiz',
      signatureDate: '2026-01-25 15:30'
    },
    transitionPlan: [
      {
        id: 'tra-03-1',
        description: 'Capacitación y reentrenamiento de 12 operarios en centro de entrenamiento autorizado por el Ministerio del Trabajo.',
        category: 'CAPACITACION',
        responsible: 'Ing. Marcela Rincón Ortiz / Centro de Entrenamiento Avalado',
        deadline: '2026-02-05',
        status: 'COMPLETADA',
        completionDate: '2026-02-04',
        evidenceRef: 'CERTIFICADOS-ALTURAS-RES4272.pdf'
      },
      {
        id: 'tra-03-2',
        description: 'Revisión y firma del Programa de Protección Contra Caídas (PPPC-SST-001) por el Coordinador de Alturas calificado.',
        category: 'POE_PROCEDIMIENTO',
        responsible: 'Ing. Marcela Rincón Ortiz (Coordinadora de Alturas)',
        deadline: '2026-02-10',
        status: 'COMPLETADA',
        completionDate: '2026-02-09',
        evidenceRef: 'PPPC-SST-001-ACTUALIZADO.pdf'
      },
      {
        id: 'tra-03-3',
        description: 'Inspección técnica anual de 22 equipos de protección contra caídas (arneses, eslingas, mosquetones) con hoja de vida individual.',
        category: 'EPP',
        responsible: 'Inspector SST Calificado',
        deadline: '2026-02-12',
        status: 'COMPLETADA',
        completionDate: '2026-02-11',
        evidenceRef: 'INSPECCION-EPP-ALTURAS-2026.pdf'
      }
    ],
    postVerification: {
      verificationDate: '2026-02-28',
      inspector: 'Ing. Marcela Rincón Ortiz',
      inspectorRole: 'Líder del SG-SST',
      incidentsReported: 0,
      unplannedDeviations: 'Ninguna. Todo el personal autorizado cuenta con su credencial física y digital registrada ante el aplicativo de Mintrabajo.',
      effectivenessScore: 100,
      isSuccessful: true,
      ipecUpdated: true,
      ipecUpdatedDate: '2026-02-15',
      annualPlanUpdated: true,
      annualPlanUpdatedDate: '2026-02-10',
      closedBy: 'Lic. Fernando Ortiz Salazar (Gerente General)',
      closingDate: '2026-03-01',
      closingNotes: 'Cumplimiento normativo 100%. Archivo asegurado en el Repositorio Documental Central por 20 años.'
    },
    repositoryDocId: 'DOC-REP-CAM-2026-003',
    retentionYears: 20,
    signatures: {
      managerSigned: true,
      managerName: 'Lic. Fernando Ortiz Salazar',
      managerDate: '2026-03-01 11:00',
      sstLeaderSigned: true,
      sstLeaderName: 'Ing. Marcela Rincón Ortiz',
      sstLicense: 'LIC-SST-2023-08941',
      sstLeaderDate: '2026-02-28 17:00'
    }
  },
  {
    id: 'moc-2026-004',
    code: 'MOC-2026-004',
    title: 'Sustitución de Contratista de Transporte Pesado e Incorporación de Flota con Telemática ADAS (PESV)',
    requestDate: '2026-03-01',
    targetImplementationDate: '2026-04-30',
    requesterName: 'Lic. Sandra Milena Caicedo',
    requesterRole: 'Coordinadora de Logística y Flota PESV',
    areaAffected: 'Operaciones de Transporte y Distribución Nacional',
    category: 'EXTERNO',
    sourceType: 'PROVEEDORES_CRITICOS',
    description: 'Cambio del proveedor principal de transporte de carga por carretera. Se contrata a la empresa TransCarga Segura S.A.S. con 8 tractomulas dotadas de cámaras de monitoreo de fatiga en cabina (DSM) y frenado autónomo de emergencia (ADAS).',
    justification: 'Reducir la siniestralidad vial en corredores de alta montaña y cumplir con el Paso 13 del Plan Estratégico de Seguridad Vial (Resolución 40595 de 2022).',
    status: 'CONCEPTO_COPASST',
    overallInherentRisk: 'I_NO_ACEPTABLE',
    overallResidualRisk: 'II_ACEPTABLE_CONTROL',
    hazardAssessments: [
      {
        id: 'hz-moc-04-1',
        hazardCategory: 'Seguridad - Riesgo Vial (PESV)',
        specificHazard: 'Accidentes de tránsito en carretera por microsueños, exceso de velocidad o fallas mecánicas de terceros',
        potentialHarm: 'Fatalidades de conductores, pérdidas de carga y demandas de responsabilidad civil extracontractual',
        exposedWorkersCount: 16,
        inherentRisk: 'I_NO_ACEPTABLE',
        hierarchyControls: {
          engineering: 'Plataforma de telemetría GPS con alertas sonoras en tiempo real ante somnolencia, desvío involuntario de carril o velocidad superior a 80 km/h.',
          administrative: 'Política de regulación de horas de conducción y descanso obligatorio (máximo 8 horas por jornada y descanso de 15 min cada 3 horas). Verificación de antecedentes de tránsito en SIMIT.',
          epp: 'Cinturones de seguridad de tres puntos con pretensores pirotécnicos en cabina.'
        },
        residualRisk: 'II_ACEPTABLE_CONTROL',
        requiresIpecUpdate: true,
        requiresAnnualPlanUpdate: true
      }
    ],
    copasstConcept: {
      actaNumber: 'Acta Ordinaria COPASST No. 04-2026 (En Deliberación)',
      meetingDate: '2026-04-10',
      verdict: 'FAVORABLE_CON_RECOMENDACIONES',
      recommendations: 'El COPASST recomienda solicitar a la nueva empresa transportadora el protocolo de inspección preoperacional diaria de frenos y dirección antes de firmar el acta de inicio.',
      presidentSigned: false,
      presidentName: 'Lic. Carlos Mendoza Pardo',
      secretarySigned: false,
      secretaryName: 'Ing. Marcela Rincón Ortiz',
      signatureDate: ''
    },
    transitionPlan: [
      {
        id: 'tra-04-1',
        description: 'Auditoría presencial al centro de control satelital del nuevo transportista y verificación de licencias C3 de 16 conductores en RUNT.',
        category: 'CONTROL_INGENIERIA',
        responsible: 'Lic. Sandra Milena Caicedo (Líder PESV)',
        deadline: '2026-04-15',
        status: 'EN_PROGRESO'
      },
      {
        id: 'tra-04-2',
        description: 'Inducción de 4 horas en Seguridad Vial, políticas de alcohol/drogas y protocolo de atención de siniestros viales a los conductores asignados.',
        category: 'CAPACITACION',
        responsible: 'Ing. Marcela Rincón Ortiz / ARL',
        deadline: '2026-04-20',
        status: 'PENDIENTE'
      }
    ],
    retentionYears: 20,
    signatures: {
      managerSigned: false,
      managerName: 'Lic. Fernando Ortiz Salazar',
      sstLeaderSigned: true,
      sstLeaderName: 'Ing. Marcela Rincón Ortiz',
      sstLicense: 'LIC-SST-2023-08941',
      sstLeaderDate: '2026-03-05 14:20'
    }
  },
  {
    id: 'moc-2026-005',
    code: 'MOC-2026-005',
    title: 'Digitalización del Reporte de Actos y Condiciones Inseguras mediante App Móvil y Códigos QR',
    requestDate: '2026-02-01',
    targetImplementationDate: '2026-03-15',
    requesterName: 'Ing. Marcela Rincón Ortiz',
    requesterRole: 'Líder del SG-SST',
    areaAffected: 'Toda la Organización (Sedes Administrativas, Almacenes y Cuadrillas en Ruta)',
    category: 'INTERNO',
    sourceType: 'NUEVO_PROCESO',
    description: 'Sustitución de los buzones físicos en papel por códigos QR dinámicos impresos en puntos estratégicos y enlace directo a la plataforma móvil para captura fotográfica inmediata de actos y condiciones inseguras.',
    justification: 'Incrementar la oportunidad de intervención preventiva del COPASST de 14 días a menos de 4 horas y eliminar el rezago de tarjetas impresas no diligenciadas.',
    status: 'VERIFICACION_POST',
    overallInherentRisk: 'III_MEJORABLE',
    overallResidualRisk: 'IV_ACEPTABLE',
    hazardAssessments: [
      {
        id: 'hz-moc-05-1',
        hazardCategory: 'Psicosocial / Tecnológico',
        specificHazard: 'Resistencia al cambio tecnológico en trabajadores operativos mayores y temor infundado a represalias por reportes',
        potentialHarm: 'Subregistro de condiciones inseguras por desconfianza en el sistema digital',
        exposedWorkersCount: 45,
        inherentRisk: 'III_MEJORABLE',
        hierarchyControls: {
          administrative: 'Capacitación presencial con talleres prácticos paso a paso, garantía de anonimato opcional en la interfaz de usuario y habilitación de tableta táctil asistida en la entrada de planta.',
          epp: 'No aplica.'
        },
        residualRisk: 'IV_ACEPTABLE',
        requiresIpecUpdate: false,
        requiresAnnualPlanUpdate: true
      }
    ],
    copasstConcept: {
      actaNumber: 'Acta Ordinaria COPASST No. 02-2026',
      meetingDate: '2026-02-18',
      verdict: 'FAVORABLE_SIN_OBSERVACIONES',
      recommendations: 'El COPASST felicita la iniciativa y solicita que los miembros del comité tengan acceso a un panel de control en tiempo real para hacer seguimiento semanal a los reportes recepcionados.',
      presidentSigned: true,
      presidentName: 'Lic. Carlos Mendoza Pardo',
      secretarySigned: true,
      secretaryName: 'Ing. Marcela Rincón Ortiz',
      signatureDate: '2026-02-18 17:30'
    },
    transitionPlan: [
      {
        id: 'tra-05-1',
        description: 'Impresión y fijación de placas acrílicas con Códigos QR de alta durabilidad en 18 estaciones de trabajo, baños y comedores.',
        category: 'SENALIZACION',
        responsible: 'Mantenimiento / Inspector SST',
        deadline: '2026-02-25',
        status: 'COMPLETADA',
        completionDate: '2026-02-24',
        evidenceRef: 'REG-FOTOS-PLACAS-QR-SEDES.pdf'
      },
      {
        id: 'tra-05-2',
        description: 'Campaña de divulgación "Tu Ojo Seguro Cuenta" mediante cápsulas de video breves enviadas por WhatsApp y cartelera digital.',
        category: 'CAPACITACION',
        responsible: 'Comunicaciones Internas / Líder SST',
        deadline: '2026-03-01',
        status: 'COMPLETADA',
        completionDate: '2026-02-28',
        evidenceRef: 'CAMPAÑA-TU-OJO-SEGURO-QR.pdf'
      }
    ],
    postVerification: {
      verificationDate: '2026-04-02',
      inspector: 'Ing. Marcela Rincón Ortiz',
      inspectorRole: 'Líder del SG-SST',
      incidentsReported: 0,
      unplannedDeviations: 'El reporte de condiciones inseguras aumentó un 320% en el primer mes, lográndose subsanar 14 condiciones locativas en menos de 24 horas.',
      effectivenessScore: 95,
      isSuccessful: true,
      ipecUpdated: false,
      annualPlanUpdated: true,
      annualPlanUpdatedDate: '2026-03-01',
      closedBy: '',
      closingDate: '',
      closingNotes: 'En periodo de prueba de 60 días antes de la firma de cierre formal definitivo.'
    },
    retentionYears: 20,
    signatures: {
      managerSigned: true,
      managerName: 'Lic. Fernando Ortiz Salazar',
      managerDate: '2026-02-19 10:15',
      sstLeaderSigned: true,
      sstLeaderName: 'Ing. Marcela Rincón Ortiz',
      sstLicense: 'LIC-SST-2023-08941',
      sstLeaderDate: '2026-02-18 18:00'
    }
  }
];
