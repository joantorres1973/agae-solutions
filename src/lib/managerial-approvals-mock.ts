import {
  ManagerialApprovalRecord,
  ManagerialApproverConfig
} from '@/types/managerial-approvals';

export const INITIAL_MANAGERIAL_APPROVER_CONFIG: ManagerialApproverConfig = {
  approverName: 'Santiago Morales Gutiérrez',
  approverRole: 'Gerente General / Representante Legal',
  approverEmail: 'gerencia@andina.com.co',
  altApproverName: 'Dra. Marcela Rincón',
  altApproverRole: 'Directora HSEQ / Delegada de Gerencia',
  allowDelegation: true,
  notifyByEmail: true
};

export const INITIAL_MANAGERIAL_APPROVALS: ManagerialApprovalRecord[] = [
  {
    id: 'appr-eval-2026-001',
    moduleKey: 'EVALUACION_INICIAL',
    documentCode: 'IF-SGSST-GEN-001',
    title: 'Evaluación Inicial Integral del SG-SST (Dec. 1072 Art. 2.2.4.6.16)',
    version: 1,
    status: 'PENDIENTE',
    submittedBy: 'Ing. Carlos Mendoza',
    submittedRole: 'Especialista Líder del SG-SST',
    submittedAt: '2026-02-18 10:30',
    evaluatorNotes: 'Se culminó la evaluación diagnóstica de los 30 criterios legales del Decreto 1072. Se identificaron 6 brechas técnicas y se estructuró el plan de intervención con 7 acciones formuladas. Se remite para aval gerencial y asignación formal de recursos.',
    targetApproverName: 'Santiago Morales Gutiérrez',
    targetApproverRole: 'Gerente General / Representante Legal',
    summary: {
      period: '2026',
      scorePercentage: 88,
      totalCriteria: 30,
      compliantCount: 24,
      gapsCount: 6,
      actionsCount: 7,
      conclusions: 'La organización presenta una estructura básica sólida en asignación de responsable, presupuesto, COPASST y CCL. Se requiere intervención prioritaria en reentrenamiento de brigadas, estudios ergonómicos en áreas administrativas y consolidación de ausentismo médico.',
      recommendations: '1. Formalizar las 6 acciones de mejora en el Plan de Trabajo Anual de 2026.\n2. Coordinar con la ARL la visita técnica para mediciones ergonómicas.\n3. Ejecutar reentrenamiento de brigadistas antes del cierre del primer trimestre.',
      gapsList: [
        {
          code: 'EVAL-01',
          aspect: 'Identificación y actualización periódica de la normatividad nacional aplicable en riesgos laborales',
          status: 'CUMPLE_PARCIALMENTE',
          gapDescription: 'Brecha identificada en EVAL-01: Identificación y actualización periódica de la normatividad nacional vigente aplicable.',
          responsibleValidator: 'Ing. Carlos Mendoza'
        },
        {
          code: 'EVAL-07',
          aspect: 'Capacitación y entrenamiento práctico a brigadistas de emergencia en primeros auxilios y evacuación',
          status: 'CUMPLE_PARCIALMENTE',
          gapDescription: 'Se requiere actualización práctica de reentrenamiento para 8 miembros de la brigada operativa.',
          responsibleValidator: 'Sgto. Andrés Felipe Salazar'
        },
        {
          code: 'EVAL-16',
          aspect: 'Evaluación y acondicionamiento ergonómico de puestos de trabajo administrativos con pantallas de visualización',
          status: 'NO_CUMPLE',
          gapDescription: 'Falta estudio ergonómico específico de puestos de trabajo administrativos con pantallas de visualización de datos.',
          responsibleValidator: 'Líder SST y Médico Laboral IPS'
        },
        {
          code: 'EVAL-21',
          aspect: 'Registro y caracterización mensual del ausentismo médico laboral y por enfermedad general',
          status: 'CUMPLE_PARCIALMENTE',
          gapDescription: 'Falta consolidar el registro mensual de días perdidos por incapacidades en conjunto con Gestión Humana.',
          responsibleValidator: 'Coordinador de Gestión Humana y Líder SST'
        },
        {
          code: 'EVAL-26',
          aspect: 'Mecanismos de consulta y reporte activo de los trabajadores y contratistas',
          status: 'CUMPLE_PARCIALMENTE',
          gapDescription: 'Se requiere ampliar cobertura de la aplicación de reportes QR a conductores foráneos.',
          responsibleValidator: 'Ing. Carlos Mendoza'
        },
        {
          code: 'EVAL-30',
          aspect: 'Formulación y recursos del Plan Anual de Trabajo debidamente articulado al diagnóstico inicial',
          status: 'CUMPLE_PARCIALMENTE',
          gapDescription: 'Falta incorporar al cronograma las actividades de reentrenamiento de brigadistas y estudios ergonómicos.',
          responsibleValidator: 'Ing. Carlos Mendoza'
        }
      ],
      proposedActionsList: [
        {
          code: 'EVAL-01',
          action: 'Formular plan de intervención técnica y verificación de evidencia.',
          responsible: 'Ing. Carlos Mendoza',
          dueDate: '2026-11-15',
          resourcesNeeded: 'Presupuesto SG-SST y tiempo técnico asignado'
        },
        {
          code: 'EVAL-07',
          action: 'Gestionar ante ARL Sura y cuerpo de bomberos jornada presencial de 16 horas de reentrenamiento.',
          responsible: 'Coordinador de Emergencias y Líder SST',
          dueDate: '2026-03-30',
          resourcesNeeded: 'Refrigerios, material de vendajes y campo de entrenamiento'
        },
        {
          code: 'EVAL-16',
          action: 'Solicitar a la ARL Sura asesoría técnica para la ejecución de la evaluación ergonómica con método RULA/ROSA.',
          responsible: 'Líder SST y Médico Laboral IPS',
          dueDate: '2026-04-10',
          resourcesNeeded: 'Acompañamiento técnico ARL sin costo adicional'
        },
        {
          code: 'EVAL-21',
          action: 'Establecer mecanismo conjunto con Gestión Humana para consolidar el ausentismo médico mensual.',
          responsible: 'Coordinador de Gestión Humana y Líder SST',
          dueDate: '2026-03-20',
          resourcesNeeded: 'Plantilla compartida de ausentismo médico'
        },
        {
          code: 'EVAL-30',
          action: 'Ajustar el Plan de Trabajo Anual 2026 incorporando las acciones correctivas de las brechas.',
          responsible: 'Ing. Carlos Mendoza',
          dueDate: '2026-03-05',
          resourcesNeeded: 'Tiempo de actualización documental y firma con Gerencia'
        }
      ]
    },
    history: [
      {
        id: 'hist-appr-01',
        action: 'SOLICITUD_CREADA',
        userName: 'Ing. Carlos Mendoza',
        userRole: 'Especialista Líder del SG-SST',
        timestamp: '2026-02-18 10:30',
        observations: 'Evaluación Inicial remitida para revisión y aprobación de la Gerencia General.'
      }
    ]
  }
];
