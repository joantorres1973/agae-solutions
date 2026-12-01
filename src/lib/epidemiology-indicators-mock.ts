// src/lib/epidemiology-indicators-mock.ts
/**
 * MOCK DATA Y PROCEDIMIENTO REGULATORIO PARA EL NUMERAL 3.3:
 * MECANISMOS DE VIGILANCIA EPIDEMIOLÓGICA E INDICADORES MÍNIMOS DEL SG-SST
 * Marco Regulatorio Colombiano:
 * - Resolución 0312 de 2019, Artículo 30 (Indicadores mínimos del SG-SST)
 * - Decreto 1072 de 2015, Artículos 2.2.4.6.19 al 2.2.4.6.22 (Estructura, Proceso y Resultado)
 * - Estándares 3.3.1 (Accidentalidad y Enfermedad Laboral) y 3.3.2 (Ausentismo por Causa Médica)
 */

import { EpidemiologyGlobalState } from '@/types/epidemiology-indicators';

export const initialEpidemiologyGlobalState: EpidemiologyGlobalState = {
  technicalSheets: [
    {
      id: 'sheet-01',
      code: 'IND-0312-01',
      type: 'FRECUENCIA_ACCIDENTALIDAD',
      name: 'Frecuencia de Accidentalidad',
      definition: 'Mide la periodicidad mensual con la que ocurren los accidentes de trabajo en relación con el número de colaboradores de la organización.',
      formula: '(Número de accidentes de trabajo que se presentaron en el mes / Número de trabajadores en el mes) * 100',
      numeratorName: 'No. Accidentes de Trabajo en el mes',
      denominatorName: 'Total Trabajadores en el mes',
      constantMultiplier: 100,
      periodicity: 'MENSUAL',
      targetValue: 1.5,
      toleranceMax: 2.0,
      unit: 'PORCENTAJE',
      interpretation: 'Por cada 100 trabajadores que laboraron en el mes, se presentaron X accidentes de trabajo.',
      sourceData: 'Reportes oficiales FURAT y estadísticas consolidadas de nómina',
      responsibleRole: 'Líder de SG-SST'
    },
    {
      id: 'sheet-02',
      code: 'IND-0312-02',
      type: 'SEVERIDAD_ACCIDENTALIDAD',
      name: 'Severidad de Accidentalidad',
      definition: 'Mide los días de incapacidad médica y días cargados perdidos en el mes a causa de accidentes de trabajo por cada 100 colaboradores.',
      formula: '(Número de días de incapacidad por AT en el mes + Número de días cargados en el mes / Número de trabajadores en el mes) * 100',
      numeratorName: 'Días Incapacidad AT + Días Cargados en el mes',
      denominatorName: 'Total Trabajadores en el mes',
      constantMultiplier: 100,
      periodicity: 'MENSUAL',
      targetValue: 5.0,
      toleranceMax: 10.0,
      unit: 'PORCENTAJE',
      interpretation: 'Por cada 100 trabajadores en el mes, se perdieron X días por incapacidad derivada de accidentes de trabajo.',
      sourceData: 'Incapacidades médicas expedidas por ARL Positiva y certificados de prórroga',
      responsibleRole: 'Líder de SG-SST'
    },
    {
      id: 'sheet-03',
      code: 'IND-0312-03',
      type: 'PROPORCION_AT_MORTALES',
      name: 'Proporción de Accidentes de Trabajo Mortales',
      definition: 'Evalúa la letalidad de los eventos traumáticos sucedidos en la empresa respecto al volumen total de accidentes de trabajo del año.',
      formula: '(Número de accidentes de trabajo mortales que se presentaron en el año / Total de accidentes de trabajo que se presentaron en el año) * 100',
      numeratorName: 'No. Accidentes de Trabajo Mortales en el año',
      denominatorName: 'Total Accidentes de Trabajo en el año',
      constantMultiplier: 100,
      periodicity: 'ANUAL',
      targetValue: 0.0,
      toleranceMax: 0.0,
      unit: 'PORCENTAJE',
      interpretation: 'En el año, el X% de los accidentes de trabajo tuvieron desenlace fatal.',
      sourceData: 'Expedientes de investigación oficial Res. 1401 y dictámenes de medicina legal',
      responsibleRole: 'Gerente General y Líder de SG-SST'
    },
    {
      id: 'sheet-04',
      code: 'IND-0312-04',
      type: 'PREVALENCIA_ENFERMEDAD_LABORAL',
      name: 'Prevalencia de la Enfermedad Laboral',
      definition: 'Determina el volumen total acumulado de patologías laborales activas (nuevas y antiguas) en la población trabajadora.',
      formula: '(Número de casos nuevos y antiguos de enfermedad laboral en el periodo / Promedio de trabajadores en el periodo) * 100.000',
      numeratorName: 'Casos Nuevos + Antiguos de Enfermedad Laboral',
      denominatorName: 'Promedio de Trabajadores en el periodo',
      constantMultiplier: 100000,
      periodicity: 'ANUAL',
      targetValue: 800.0,
      toleranceMax: 1000.0,
      unit: 'TASA',
      interpretation: 'Por cada 100.000 trabajadores de la empresa, existen X casos reconocidos de enfermedad laboral.',
      sourceData: 'Dictámenes en firme de Juntas de Calificación de Invalidez y FUREL',
      responsibleRole: 'Médico Especialista en SST / Líder SG-SST'
    },
    {
      id: 'sheet-05',
      code: 'IND-0312-05',
      type: 'INCIDENCIA_ENFERMEDAD_LABORAL',
      name: 'Incidencia de la Enfermedad Laboral',
      definition: 'Mide la velocidad de aparición de nuevas patologías de origen ocupacional diagnosticadas formalmente en el periodo analizado.',
      formula: '(Número de casos nuevos de enfermedad laboral en el periodo / Promedio de trabajadores en el periodo) * 100.000',
      numeratorName: 'Casos Nuevos de Enfermedad Laboral en el periodo',
      denominatorName: 'Promedio de Trabajadores en el periodo',
      constantMultiplier: 100000,
      periodicity: 'ANUAL',
      targetValue: 400.0,
      toleranceMax: 800.0,
      unit: 'TASA',
      interpretation: 'Por cada 100.000 trabajadores, se diagnosticaron X nuevos casos de patología ocupacional en el periodo.',
      sourceData: 'Calificaciones de origen en primera oportunidad EPS/ARL y Juntas Regionales',
      responsibleRole: 'Médico Especialista en SST / Líder SG-SST'
    },
    {
      id: 'sheet-06',
      code: 'IND-0312-06',
      type: 'AUSENTISMO_CAUSA_MEDICA',
      name: 'Ausentismo por Causa Médica',
      definition: 'Mide el impacto porcentual de las jornadas de trabajo no laboradas a causa de incapacidades médicas generales o laborales sobre el total programado.',
      formula: '(Número de días de ausencia por incapacidad laboral o común en el mes / Número de días de trabajo programados en el mes) * 100',
      numeratorName: 'Días de Ausencia por Incapacidad Médica en el mes',
      denominatorName: 'Total Días de Trabajo Programados en el mes',
      constantMultiplier: 100,
      periodicity: 'MENSUAL',
      targetValue: 2.8,
      toleranceMax: 3.5,
      unit: 'PORCENTAJE',
      interpretation: 'En el mes se perdió el X% de las jornadas de trabajo programadas debido a incapacidades médicas.',
      sourceData: 'Planillas de ausentismo médico de Gestión Humana y validaciones EPS/ARL',
      responsibleRole: 'Gestión Humana y Líder SG-SST'
    }
  ],

  indicatorValues: {
    FRECUENCIA_ACCIDENTALIDAD: [
      {
        month: '2025-10',
        numeratorValue: 1,
        denominatorValue: 125,
        calculatedValue: 0.8,
        targetValue: 1.5,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Se registró 1 accidente leve en área de empaque. Indicador dentro de límites de control.'
      },
      {
        month: '2025-11',
        numeratorValue: 0,
        denominatorValue: 126,
        calculatedValue: 0.0,
        targetValue: 1.5,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Cero accidentes en el mes gracias a jornada de sensibilización en riesgo mecánico.'
      },
      {
        month: '2025-12',
        numeratorValue: 2,
        denominatorValue: 127,
        calculatedValue: 1.57,
        targetValue: 1.5,
        status: 'ALERTA',
        qualitativeAnalysis: 'Ligero incremento por aumento de turnos de despacho de fin de año.',
        improvementAction: 'Refuerzo de pausas activas y verificación preoperacional en turnos nocturnos.'
      },
      {
        month: '2026-01',
        numeratorValue: 1,
        denominatorValue: 128,
        calculatedValue: 0.78,
        targetValue: 1.5,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Comportamiento estable. Evento leve en laboratorio de calibración.'
      },
      {
        month: '2026-02',
        numeratorValue: 1,
        denominatorValue: 128,
        calculatedValue: 0.78,
        targetValue: 1.5,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Evento AT en torno CNC investigado oportunamente bajo Res. 1401.'
      },
      {
        month: '2026-03',
        numeratorValue: 0,
        denominatorValue: 128,
        calculatedValue: 0.0,
        targetValue: 1.5,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Mes en curso sin eventos traumáticos registrados hasta la fecha.'
      }
    ],

    SEVERIDAD_ACCIDENTALIDAD: [
      {
        month: '2025-10',
        numeratorValue: 3,
        denominatorValue: 125,
        calculatedValue: 2.4,
        targetValue: 5.0,
        status: 'CUMPLE',
        qualitativeAnalysis: '3 días de incapacidad por contusión superficial en dedo.'
      },
      {
        month: '2025-11',
        numeratorValue: 0,
        denominatorValue: 126,
        calculatedValue: 0.0,
        targetValue: 5.0,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Cero días perdidos por accidente de trabajo.'
      },
      {
        month: '2025-12',
        numeratorValue: 5,
        denominatorValue: 127,
        calculatedValue: 3.94,
        targetValue: 5.0,
        status: 'CUMPLE',
        qualitativeAnalysis: '5 días acumulados entre dos eventos leves en logística.'
      },
      {
        month: '2026-01',
        numeratorValue: 2,
        denominatorValue: 128,
        calculatedValue: 1.56,
        targetValue: 5.0,
        status: 'CUMPLE',
        qualitativeAnalysis: '2 días por herida superficial en mantenimiento.'
      },
      {
        month: '2026-02',
        numeratorValue: 4,
        denominatorValue: 128,
        calculatedValue: 3.12,
        targetValue: 5.0,
        status: 'CUMPLE',
        qualitativeAnalysis: '4 días de incapacidad inicial por atrapamiento en torno CNC.'
      },
      {
        month: '2026-03',
        numeratorValue: 0,
        denominatorValue: 128,
        calculatedValue: 0.0,
        targetValue: 5.0,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Cero días de incapacidad por AT en el periodo.'
      }
    ],

    PROPORCION_AT_MORTALES: [
      {
        month: '2025-12',
        numeratorValue: 0,
        denominatorValue: 8,
        calculatedValue: 0.0,
        targetValue: 0.0,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Cierre anual 2025 con cero accidentes de trabajo mortales (Meta: 0.0%).'
      },
      {
        month: '2026-03',
        numeratorValue: 0,
        denominatorValue: 2,
        calculatedValue: 0.0,
        targetValue: 0.0,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Acumulado 2026 con 0 mortalidades en 2 eventos sucedidos.'
      }
    ],

    PREVALENCIA_ENFERMEDAD_LABORAL: [
      {
        month: '2025-12',
        numeratorValue: 1,
        denominatorValue: 126,
        calculatedValue: 793.65,
        targetValue: 800.0,
        status: 'CUMPLE',
        qualitativeAnalysis: '1 caso calificado activo de Túnel del Carpo bilateral en operaria de ensamble.'
      },
      {
        month: '2026-03',
        numeratorValue: 1,
        denominatorValue: 128,
        calculatedValue: 781.25,
        targetValue: 800.0,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Caso en seguimiento con programa de ergonomía y pausas activas especializadas.'
      }
    ],

    INCIDENCIA_ENFERMEDAD_LABORAL: [
      {
        month: '2025-12',
        numeratorValue: 1,
        denominatorValue: 126,
        calculatedValue: 793.65,
        targetValue: 400.0,
        status: 'ALERTA',
        qualitativeAnalysis: 'Aparición de 1 nuevo caso calificado en el año 2025.',
        improvementAction: 'Rediseño de puestos de trabajo de ensamble con apoyo de ARL Positiva.',
        linkedAcpmId: 'ACPM-SST-2025-014'
      },
      {
        month: '2026-03',
        numeratorValue: 0,
        denominatorValue: 128,
        calculatedValue: 0.0,
        targetValue: 400.0,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Cero nuevos diagnósticos laborales en lo corrido de 2026.'
      }
    ],

    AUSENTISMO_CAUSA_MEDICA: [
      {
        month: '2025-10',
        numeratorValue: 62,
        denominatorValue: 3125,
        calculatedValue: 1.98,
        targetValue: 2.8,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Ausentismo bajo controlado, predominio de patologías respiratorias leves.'
      },
      {
        month: '2025-11',
        numeratorValue: 74,
        denominatorValue: 3150,
        calculatedValue: 2.35,
        targetValue: 2.8,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Estable. Incremento estacional leve de virosis estacionales.'
      },
      {
        month: '2025-12',
        numeratorValue: 85,
        denominatorValue: 3175,
        calculatedValue: 2.68,
        targetValue: 2.8,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Dentro de la meta programada de tolerancia de la empresa.'
      },
      {
        month: '2026-01',
        numeratorValue: 92,
        denominatorValue: 3200,
        calculatedValue: 2.88,
        targetValue: 2.8,
        status: 'ALERTA',
        qualitativeAnalysis: 'Pico de incapacidades por infecciones respiratorias agudas (IRA) pos-vacacionales.',
        improvementAction: 'Campaña de lavado de manos, ventilación e inmunización contra influenza.'
      },
      {
        month: '2026-02',
        numeratorValue: 78,
        denominatorValue: 3200,
        calculatedValue: 2.44,
        targetValue: 2.8,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Descenso favorable del ausentismo. Se retoma comportamiento óptimo.'
      },
      {
        month: '2026-03',
        numeratorValue: 42,
        denominatorValue: 2133,
        calculatedValue: 1.97,
        targetValue: 2.8,
        status: 'CUMPLE',
        qualitativeAnalysis: 'Mes en curso con proyección de cierre favorable por debajo de la meta.'
      }
    ]
  },

  absenteeismRecords: [
    {
      id: 'aus-001',
      code: 'AUS-2026-001',
      workerId: 'wrk-001',
      workerName: 'Marcela Rincón Ortiz',
      documentNumber: '1.020.784.952',
      position: 'Líder HSEQ & Coordinadora SG-SST',
      area: 'Gestión Integral HSEQ',
      contingencyType: 'ENFERMEDAD_COMUN',
      cie10Code: 'J00',
      cie10Diagnosis: 'Rinofaringitis aguda (Resfriado común)',
      startDate: '2026-01-12',
      endDate: '2026-01-14',
      daysOfAbsence: 3,
      issuingEntity: 'EPS Sanitas',
      entityFilingRef: 'INC-SAN-2026-99120',
      directCostEstimateCop: 285000,
      payrollChargeStatus: 'PAGADA_EMPRESA',
      isWorkplaceReintegrationDone: true,
      notes: 'Incapacidad de 3 días con retorno normal a puesto con mascarilla.'
    },
    {
      id: 'aus-002',
      code: 'AUS-2026-002',
      workerId: 'wrk-002',
      workerName: 'Carlos Mario Mendoza Beltrán',
      documentNumber: '71.284.912',
      position: 'Conductor de Carga Pesada - Tractocamión',
      area: 'Operaciones Logísticas y Transporte',
      contingencyType: 'ENFERMEDAD_COMUN',
      cie10Code: 'M545',
      cie10Diagnosis: 'Lumbago no especificado',
      startDate: '2026-01-19',
      endDate: '2026-01-23',
      daysOfAbsence: 5,
      issuingEntity: 'EPS Compensar',
      entityFilingRef: 'INC-CMP-2026-44821',
      directCostEstimateCop: 475000,
      payrollChargeStatus: 'PAGADA_EMPRESA',
      isWorkplaceReintegrationDone: true,
      notes: 'Manejo en fisioterapia ambulatoria. Remisión al SVE Biomecánico.'
    },
    {
      id: 'aus-003',
      code: 'AUS-2026-003',
      workerId: 'wrk-003',
      workerName: 'Andrés Felipe Gómez Restrepo',
      documentNumber: '1.018.993.411',
      position: 'Supervisor de Operaciones y Mantenimiento de Bodega',
      area: 'Mantenimiento e Infraestructura',
      contingencyType: 'ENFERMEDAD_LABORAL',
      cie10Code: 'G560',
      cie10Diagnosis: 'Síndrome del túnel carpiano bilateral',
      startDate: '2026-01-26',
      endDate: '2026-01-30',
      daysOfAbsence: 5,
      issuingEntity: 'ARL Positiva Compañía de Seguros S.A.',
      entityFilingRef: 'INC-ARL-2026-00114',
      directCostEstimateCop: 490000,
      payrollChargeStatus: 'RECONOCIDA_ARL',
      isWorkplaceReintegrationDone: true,
      notes: 'Incapacidad reconocida por ARL al 100% desde el día 1.'
    },
    {
      id: 'aus-004',
      code: 'AUS-2026-004',
      workerId: 'wrk-005',
      workerName: 'Mariana Restrepo Morales',
      documentNumber: '1.036.920.145',
      position: 'Analista de Gestión Ambiental y Huella de Carbono',
      area: 'Gestión Ambiental y Sostenibilidad',
      contingencyType: 'ENFERMEDAD_COMUN',
      cie10Code: 'A09',
      cie10Diagnosis: 'Gastroenteritis y colitis de origen no especificado',
      startDate: '2026-02-04',
      endDate: '2026-02-05',
      daysOfAbsence: 2,
      issuingEntity: 'EPS Famisanar',
      entityFilingRef: 'INC-FAM-2026-11842',
      directCostEstimateCop: 190000,
      payrollChargeStatus: 'PAGADA_EMPRESA',
      isWorkplaceReintegrationDone: true,
      notes: 'Cuadro agudo resuelto favorablemente con hidratación.'
    },
    {
      id: 'aus-005',
      code: 'AUS-2026-005',
      workerId: 'wrk-002',
      workerName: 'Carlos Mario Mendoza Beltrán',
      documentNumber: '71.284.912',
      position: 'Conductor de Carga Pesada - Tractocamión',
      area: 'Operaciones Logísticas y Transporte',
      contingencyType: 'ACCIDENTE_TRABAJO',
      cie10Code: 'S610',
      cie10Diagnosis: 'Herida de dedo de la mano sin lesión de uña',
      startDate: '2026-02-10',
      endDate: '2026-02-13',
      daysOfAbsence: 4,
      issuingEntity: 'ARL Positiva Compañía de Seguros S.A.',
      entityFilingRef: 'INC-POS-2026-88712',
      directCostEstimateCop: 395000,
      payrollChargeStatus: 'RECONOCIDA_ARL',
      isWorkplaceReintegrationDone: true,
      notes: 'Incapacidad cubierta 100% por ARL Positiva por accidente laboral FURAT-001.'
    },
    {
      id: 'aus-006',
      code: 'AUS-2026-006',
      workerId: 'wrk-006',
      workerName: 'Carlos Alberto Mendoza Gutiérrez',
      documentNumber: '79.654.321',
      position: 'Director de Operaciones Logísticas y Transporte',
      area: 'Operaciones Logísticas y Transporte',
      contingencyType: 'ENFERMEDAD_COMUN',
      cie10Code: 'K297',
      cie10Diagnosis: 'Gastritis no especificada',
      startDate: '2026-02-18',
      endDate: '2026-02-19',
      daysOfAbsence: 2,
      issuingEntity: 'EPS Sura',
      entityFilingRef: 'INC-SUR-2026-33910',
      directCostEstimateCop: 240000,
      payrollChargeStatus: 'PAGADA_EMPRESA',
      isWorkplaceReintegrationDone: true,
      notes: 'Tratamiento ambulatorio con recomendación nutricional.'
    },
    {
      id: 'aus-007',
      code: 'AUS-2026-007',
      workerId: 'wrk-005',
      workerName: 'Mariana Restrepo Morales',
      documentNumber: '1.036.920.145',
      position: 'Analista de Gestión Ambiental y Huella de Carbono',
      area: 'Gestión Ambiental y Sostenibilidad',
      contingencyType: 'MATERNIDAD_PATERNIDAD',
      cie10Code: 'Z392',
      cie10Diagnosis: 'Seguimiento postparto de rutina',
      startDate: '2026-01-05',
      endDate: '2026-05-11',
      daysOfAbsence: 126,
      issuingEntity: 'EPS Sanitas',
      entityFilingRef: 'LIC-SAN-2026-0014',
      directCostEstimateCop: 11970000,
      payrollChargeStatus: 'RECONOCIDA_EPS',
      isWorkplaceReintegrationDone: false,
      notes: 'Licencia de Maternidad oficial de 18 semanas de Ley (Ley 2114 de 2021). Reconocida 100% por EPS Sanitas.'
    },
    {
      id: 'aus-008',
      code: 'AUS-2026-008',
      workerId: 'wrk-004',
      workerName: 'Fernando Ortiz Salazar',
      documentNumber: '79.845.120',
      position: 'Gerente General & Representante Legal',
      area: 'Direccionamiento Estratégico',
      contingencyType: 'ENFERMEDAD_COMUN',
      cie10Code: 'M751',
      cie10Diagnosis: 'Síndrome de manguito rotador',
      startDate: '2026-03-02',
      endDate: '2026-03-06',
      daysOfAbsence: 5,
      issuingEntity: 'EPS Compensar',
      entityFilingRef: 'INC-CMP-2026-77821',
      directCostEstimateCop: 520000,
      payrollChargeStatus: 'PAGADA_EMPRESA',
      isWorkplaceReintegrationDone: true,
      notes: 'Reintegro con restricción temporal para no levantar cargas > 5 kg con brazo izquierdo.'
    }
  ],

  monthlyConsolidated: [
    {
      month: '2026-01',
      totalWorkers: 128,
      scheduledWorkDays: 3200,
      scheduledManHours: 25600,
      totalDaysLost: 92,
      commonDiseaseDays: 82,
      workAccidentDays: 0,
      occupationalDiseaseDays: 10,
      maternityDays: 0,
      lostHoursTotal: 736,
      absenteeismRatePct: 2.88,
      ifaFrequencyIndex: 28.12,
      isaSeverityIndex: 86.25,
      totalEconomicCostCop: 8740000
    },
    {
      month: '2026-02',
      totalWorkers: 128,
      scheduledWorkDays: 3200,
      scheduledManHours: 25600,
      totalDaysLost: 78,
      commonDiseaseDays: 70,
      workAccidentDays: 4,
      occupationalDiseaseDays: 4,
      maternityDays: 0,
      lostHoursTotal: 624,
      absenteeismRatePct: 2.44,
      ifaFrequencyIndex: 23.44,
      isaSeverityIndex: 73.12,
      totalEconomicCostCop: 7410000
    },
    {
      month: '2026-03',
      totalWorkers: 128,
      scheduledWorkDays: 2133,
      scheduledManHours: 17064,
      totalDaysLost: 42,
      commonDiseaseDays: 37,
      workAccidentDays: 0,
      occupationalDiseaseDays: 5,
      maternityDays: 0,
      lostHoursTotal: 336,
      absenteeismRatePct: 1.97,
      ifaFrequencyIndex: 18.75,
      isaSeverityIndex: 59.07,
      totalEconomicCostCop: 3990000
    }
  ],

  procedure: {
    code: 'PR-SGSST-IND-001',
    title: 'Procedimiento Oficial para la Medición, Análisis y Divulgación de Indicadores Mínimos y Vigilancia del Ausentismo Laboral',
    version: '003',
    effectiveDate: '2026-01-15',
    reviewDate: '2027-01-15',
    retentionPeriodYears: 20,
    storageLocation: 'Bóveda Central de Gestión Documental SG-SST AGAE / Repositorio 20 Años',
    approvals: {
      manager: {
        name: 'Fernando Ortiz Salazar',
        role: 'Gerente General',
        signed: true,
        signedAt: '2026-01-15 15:30',
        token: 'SIG-MGR-IND-2026-0914'
      },
      sstLeader: {
        name: 'Marcela Rincón Ortiz',
        role: 'Líder de SG-SST',
        license: 'Lic. SST Res. 45892-2023 SDS Vigente',
        signed: true,
        signedAt: '2026-01-15 14:00',
        token: 'SIG-SST-IND-2026-3381'
      },
      copasst: {
        presidentName: 'Carlos Mendoza',
        secretaryName: 'Sandra Rojas',
        signed: true,
        signedAt: '2026-01-15 16:00',
        token: 'SIG-COP-IND-2026-7712'
      }
    },
    sections: [
      {
        number: 1,
        title: 'Propósito y Justificación Regulatoria',
        content: 'Establecer los lineamientos metodológicos, operativos y de control para la medición sistemática, cálculo de fórmulas reglamentarias, consolidación mensual, análisis de desviaciones y reporte oficial de los Indicadores Mínimos del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST) y del ausentismo laboral por causa médica en AGAE SOLUTIONS S.A.S., dando estricto cumplimiento a los Artículos 2.2.4.6.19 al 2.2.4.6.22 del Decreto 1072 de 2015 y al Artículo 30 de la Resolución 0312 de 2019.'
      },
      {
        number: 2,
        title: 'Alcance Integral',
        content: 'Aplica a todas las actividades, procesos estratégicos, misionales, de apoyo y evaluación, centros de trabajo y sedes de la compañía (Sede Principal Calle 80, Planta Mecanizado, Bodegas de Almacenamiento), cobijando al 100% de los trabajadores dependientes, temporales, contratistas y personal en misión que desempeñe labores bajo la dirección de la empresa.'
      },
      {
        number: 3,
        title: 'Marco Legal y Regulatorio Aplicable',
        content: 'El presente procedimiento se sustenta de manera vinculante en: (a) Decreto 1072 de 2015, Libro 2, Parte 2, Título 4, Capítulo 6, Artículos 2.2.4.6.19 (Indicadores del SG-SST), 2.2.4.6.20 (Indicadores que evalúan la estructura), 2.2.4.6.21 (Indicadores que evalúan el proceso), 2.2.4.6.22 (Indicadores que evalúan el resultado); (b) Resolución 0312 de 2019, Artículo 30 (Indicadores mínimos de Seguridad y Salud en el Trabajo) y Estándares 3.3.1 y 3.3.2; (c) Ley 1562 de 2012; (d) Resolución 1401 de 2007; (e) Circular Unificada de la Dirección de Riesgos Laborales del Ministerio del Trabajo.'
      },
      {
        number: 4,
        title: 'Definiciones y Terminología Técnica',
        content: 'Para la correcta interpretación se adoptan las definiciones normativas: Accidente de Trabajo (AT), Enfermedad Laboral (EL), Indicador de Estructura, Indicador de Proceso, Indicador de Resultado, Frecuencia de Accidentalidad, Severidad de Accidentalidad, Proporción de Accidentes Mortales, Prevalencia de la Enfermedad Laboral, Incidencia de la Enfermedad Laboral, Ausentismo por Causa Médica, Horas Hombre Trabajadas (HHT), Días Cargados, Código CIE-10 (Clasificación Estadística Internacional de Enfermedades y Problemas Relacionados con la Salud).'
      },
      {
        number: 5,
        title: 'Roles y Responsabilidades',
        content: 'Gerencia General: Suministrar recursos para la medición continua, revisar anualmente el comportamiento de los indicadores y aprobar planes de mejora correctivos. Líder de SG-SST: Calcular mensualmente los indicadores mínimos, custodiar las fichas técnicas, analizar tendencias causales y presentar informes trimestrales al COPASST. Gestión Humana / Nómina: Registrar oportunamente el 100% de las incapacidades médicas, validar radicados con EPS/ARL y reportar los días hábiles perdidos. COPASST: Analizar mensualmente los indicadores de accidentalidad y ausentismo, proponer medidas de intervención y participar en auditorías internas.'
      },
      {
        number: 6,
        title: 'Fichas Técnicas Oficiales de los Seis (6) Indicadores Mínimos',
        content: 'La empresa mantiene documentadas, vigentes y firmadas las fichas técnicas normalizadas de los 6 indicadores mínimos del Artículo 30 de la Resolución 0312 de 2019: (1) Frecuencia de accidentalidad; (2) Severidad de accidentalidad; (3) Proporción de accidentes mortales; (4) Prevalencia de la enfermedad laboral; (5) Incidencia de la enfermedad laboral; y (6) Ausentismo por causa médica. Cada ficha contiene: nombre del indicador, definición, fórmula de cálculo, fuente de información, periodicidad, unidad de medida, responsable, meta institucional y límites de tolerancia.'
      },
      {
        number: 7,
        title: 'Metodología de Cálculo y Estandarización de Fórmulas',
        content: 'Los indicadores se calcularán de manera obligatoria conforme a las fórmulas reglamentarias: (a) Frecuencia AT = (No. AT en el mes / Total trabajadores en el mes) * 100; (b) Severidad AT = (Días incapacidad AT mes + Días cargados mes / Total trabajadores en el mes) * 100; (c) Mortalidad AT = (No. AT mortales año / Total AT año) * 100; (d) Prevalencia EL = (Casos nuevos y antiguos EL en periodo / Promedio trabajadores en periodo) * 100.000; (e) Incidencia EL = (Casos nuevos EL en periodo / Promedio trabajadores en periodo) * 100.000; (f) Ausentismo Médico = (Días de ausencia por incapacidad médica en el mes / Días de trabajo programados en el mes) * 100.'
      },
      {
        number: 8,
        title: 'Procedimiento de Captura, Radicación y Registro del Ausentismo Médico',
        content: 'Todo colaborador que presente incapacidad médica deberá radicar el certificado original emitido por la EPS, ARL o IPS adscrita dentro de los dos (2) días hábiles siguientes al inicio del evento ante el área de Gestión Humana y SG-SST. El equipo registrará en el aplicativo central el número de certificado, entidad emisora, médico tratante, fechas de inicio y terminación, días concedidos, diagnóstico codificado en CIE-10 y concepto de aptitud para el reintegro.'
      },
      {
        number: 9,
        title: 'Clasificación por Contingencia y Codificación CIE-10',
        content: 'El ausentismo médico se clasificará rigurosamente según el origen de la contingencia en cuatro categorías: (1) Enfermedad Común / General; (2) Accidente de Trabajo; (3) Enfermedad Laboral Calificada; (4) Licencia de Maternidad y Paternidad. Cada evento deberá asociarse al código específico de la CIE-10 expedida por la OMS para alimentar las matrices epidemiológicas y orientar los programas de vigilancia preventiva.'
      },
      {
        number: 10,
        title: 'Periodicidad de Medición y Calendario de Reporte',
        content: 'La consolidación de los indicadores de Frecuencia de AT, Severidad de AT y Ausentismo Médico se ejecutará con periodicidad MENSUAL dentro de los primeros cinco (5) días hábiles del mes vencido. Los indicadores de Proporción de AT Mortales, Prevalencia de Enfermedad Laboral e Incidencia de Enfermedad Laboral se medirán y reportarán anualmente con corte a 31 de diciembre, o de manera extraordinaria ante la confirmación en firme de un evento mortal o diagnóstico laboral nuevo.'
      },
      {
        number: 11,
        title: 'Criterios de Semáforo y Rangos de Tolerancia',
        content: 'Para cada indicador se establece una matriz de semaforización: (a) Verde / Cumple: Resultado dentro del valor meta fijado en la ficha técnica; (b) Amarillo / Alerta: Desviación moderada de hasta el 20% por encima de la meta, requiriendo revisión de causas y refuerzo de medidas preventivas; (c) Rojo / Crítico: Superación del límite de tolerancia, lo que activa automáticamente la apertura obligatoria de una Acción Correctiva en el módulo central de ACPM.'
      },
      {
        number: 12,
        title: 'Análisis de Tendencias y Desviaciones',
        content: 'El Líder de SG-SST presentará mensualmente un informe de análisis cualitativo y cuantitativo que compare el comportamiento histórico acumulado frente a las metas del periodo y frente a los indicadores promedio del sector económico publicados por el Ministerio del Trabajo y la ARL Positiva. Se evaluará la relación entre picos de ausentismo, factores estacionales, puestos de trabajo con mayor morbilidad y cargas laborales.'
      },
      {
        number: 13,
        title: 'Vinculación con Acciones Correctivas, Preventivas y de Mejora (ACPM)',
        content: 'Cualquier indicador que resulte calificado en estado Crítico o que evidencie una tendencia negativa persistente durante dos (2) meses consecutivos originará una Acción Correctiva o de Mejora oficial bajo el estándar de No Conformidades (Decreto 1072/15 Art. 2.2.4.6.33 y 2.2.4.6.34). La ACPM vinculará análisis causal (5 Porqués o Ishikawa), jerarquía de controles, asignación de responsable, presupuesto y fecha perentoria de cierre.'
      },
      {
        number: 14,
        title: 'Mecanismos de Divulgación y Comunicación Oficial',
        content: 'Los resultados consolidados de los indicadores del SG-SST y del ausentismo laboral serán comunicados formalmente a través de: (a) Acta de reunión mensual del COPASST; (b) Informe semestral de rendición de cuentas a la Gerencia General; (c) Boletín informativo trimestral de seguridad y salud publicado en carteleras físicas y canales digitales de la empresa; (d) Auditoría anual del SG-SST.'
      },
      {
        number: 15,
        title: 'Integración con el Sistema de Vigilancia Epidemiológica (SVE)',
        content: 'La información derivada de los diagnósticos CIE-10 del ausentismo y de los exámenes médicos periódicos retroalimentará de manera directa los Sistemas de Vigilancia Epidemiológica de la empresa: SVE Biomecánico / Osteomuscular (trastornos de columna y extremidades superiores), SVE Psicosocial (estrés laboral y fatiga) y SVE de Conservación Auditiva (exposición a ruido en planta mecanizada).'
      },
      {
        number: 16,
        title: 'Gestión de Costos del Ausentismo y Reintegro Laboral',
        content: 'La empresa cuantificará los costos económicos directos (pago de primeros 2 días de incapacidad común por el empleador, recargos y reemplazos temporales) e indirectos (pérdida de productividad, tiempos de reentrenamiento, reprogramación de despachos) derivados del ausentismo. Asimismo, se implementará el protocolo formal de reintegro y readaptación laboral con emisión de concepto de aptitud médica post-incapacidad superior a 30 días.'
      },
      {
        number: 17,
        title: 'Control de Cambios y Trazabilidad de Versiones',
        content: 'Cualquier modificación en las fórmulas de cálculo, metas institucionales, periodicidad o responsables del procedimiento deberá registrarse en la tabla de control de cambios del documento, requiriendo revisión técnica del Líder de SG-SST y aprobación formal de la Gerencia General y el COPASST antes de su entrada en vigencia.'
      },
      {
        number: 18,
        title: 'Archivo Digital, Confidencialidad y Retención Legal a 20 Años',
        content: 'De conformidad con el Artículo 2.2.4.6.13 del Decreto 1072 de 2015, los registros mensuales de indicadores, planillas consolidadas de ausentismo médico, fichas técnicas y actas del COPASST deberán ser archivados de manera digital y física en el Repositorio Central del SG-SST por un periodo mínimo de veinte (20) años contados a partir del cese de la relación laboral del trabajador o de la emisión del reporte. Se garantiza la reserva médica y protección de datos sensibles conforme a la Ley Estatutaria 1581 de 2012 y Resolución 1918 de 2009.'
      }
    ]
  },
  sociodemographicPdfFileName: 'Perfil_Sociodemografico_y_Diagnostico_Salud_2026.pdf',
  pvePrograms: [
    {
      id: 'pve-001',
      code: 'PVE-001',
      name: 'Programa de Vigilancia Epidemiológica Biomecánico (DME)',
      riskCategory: 'BIOMECANICO',
      priorityHazardSummary: 'Posturas prolongadas, movimientos repetitivos y manipulación manual de cargas en planta y oficinas.',
      objective: 'Prevenir la aparición y progresión de Desórdenes Músculo-Esqueléticos (DME) de columna y miembros superiores en los trabajadores expuestos a riesgo biomecánico.',
      targetPopulationRoles: ['Operario de Bodega', 'Conductor de Vehículo Pesado', 'Personal Administrativo y Diseño'],
      targetWorkersCount: 45,
      coveredWorkersCount: 42,
      responsible: 'Ing. Marcela Rincón (Líder SG-SST)',
      status: 'ACTIVO',
      createdAt: '2026-01-15',
      updatedAt: '2026-03-10',
      linkedHazardIds: ['gtc-002', 'gtc-003'],
      linkedExamEmphasis: ['OSTEOMUSCULAR'],
      linkedHygieneIds: [],
      linkedAcpmIds: ['ACPM-SST-2025-014'],
      activities: [
        {
          id: 'pve-act-001',
          programId: 'pve-001',
          title: 'Inspección ergonómica de puestos de trabajo operativos y administrativos',
          measureType: 'INSPECCION_PUESTO_TRABAJO',
          interventionDescription: 'Verificación de alturas de plano de trabajo, sillas ergonómicas y ayudas mecánicas en bodega.',
          scheduledDate: '2026-02-10',
          executedDate: '2026-02-12',
          responsible: 'Ing. Marcela Rincón (Líder SG-SST)',
          coveredWorkersCount: 42,
          status: 'EJECUTADA',
          evidenceFileName: 'Informe_Inspeccion_Ergonomica_Feb2026.pdf',
          observations: 'Se ajustaron 12 estaciones de trabajo y se entregaron reposapiés.',
          linkedHazardId: 'gtc-002'
        },
        {
          id: 'pve-act-002',
          programId: 'pve-001',
          title: 'Capacitación en higiene postural y manejo seguro de cargas',
          measureType: 'ADMINISTRATIVA_CAPACITACION',
          interventionDescription: 'Taller práctico de levantamiento seguro de cargas y pausas activas dirigidas.',
          scheduledDate: '2026-03-20',
          executedDate: '2026-03-20',
          responsible: 'Fisioterapeuta Especialista ARL',
          coveredWorkersCount: 38,
          status: 'EJECUTADA',
          evidenceFileName: 'Acta_Capacitacion_Higiene_Postural_2026.pdf',
          observations: 'Participación activa del personal de bodega y despacho.',
          linkedHazardId: 'gtc-003'
        },
        {
          id: 'pve-act-003',
          programId: 'pve-001',
          title: 'Seguimiento a recomendaciones médicas osteomusculares',
          measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
          interventionDescription: 'Verificación de cumplimiento de restricciones de carga e implementación de rotación de tareas.',
          scheduledDate: '2026-04-15',
          responsible: 'Ing. Marcela Rincón (Líder SG-SST)',
          coveredWorkersCount: 14,
          status: 'EN_EJECUCION',
          observations: 'Articulado con evaluaciones médicas periódicas del módulo 3.1.'
        }
      ],
      evolutionHistory: [
        {
          id: 'pve-evo-001',
          period: '2026-T1',
          evaluationDate: '2026-03-25',
          coveragePct: 93,
          compliancePct: 67,
          effectivenessResult: 'EFICAZ_CONTROLADO',
          evolutionSummary: 'Reducción del 18% en sintomatología lumbar reportada tras adecuación de estaciones y uso de ayudas mecánicas.',
          nextCycleRecommendations: 'Completar seguimiento a los 3 trabajadores pendientes de valoración periódica osteomuscular.',
          evaluatedBy: 'Ing. Marcela Rincón (Líder SG-SST)'
        }
      ]
    },
    {
      id: 'pve-002',
      code: 'PVE-002',
      name: 'Programa de Vigilancia Epidemiológica de Conservación Auditiva',
      riskCategory: 'FISICO_RUIDO',
      priorityHazardSummary: 'Exposición a ruido continuo e intermitente en taller de mantenimiento y operación de maquinaria.',
      objective: 'Prevenir la hipoacusia neurosensorial inducida por ruido ocupacional mediante controles de ingeniería, protección auditiva y vigilancia audiométrica.',
      targetPopulationRoles: ['Mecánico de Mantenimiento', 'Operario de Planta y Maquinaria'],
      targetWorkersCount: 18,
      coveredWorkersCount: 18,
      responsible: 'Ing. Marcela Rincón (Líder SG-SST)',
      status: 'ACTIVO',
      createdAt: '2026-01-20',
      updatedAt: '2026-03-05',
      linkedHazardIds: ['gtc-004'],
      linkedExamEmphasis: ['AUDIOMETRIA'],
      linkedHygieneIds: ['hig-001'],
      linkedAcpmIds: [],
      activities: [
        {
          id: 'pve-act-004',
          programId: 'pve-002',
          title: 'Evaluación ambiental de ruido (Sonometría y Dosimetría) y control en la fuente',
          measureType: 'CONTROL_INGENIERIA_AMBIENTAL',
          interventionDescription: 'Medición higiénica en taller mecánico e instalación de aislamiento acústico en compresores.',
          scheduledDate: '2026-02-05',
          executedDate: '2026-02-08',
          responsible: 'Higienista Ocupacional Licenciado',
          coveredWorkersCount: 18,
          status: 'EJECUTADA',
          evidenceFileName: 'Informe_Dosimetria_Ruido_HIG2026.pdf',
          linkedHazardId: 'gtc-004',
          linkedHygieneId: 'hig-001'
        },
        {
          id: 'pve-act-005',
          programId: 'pve-002',
          title: 'Seguimiento a audiometrías periódicas y reposición de protección auditiva',
          measureType: 'SEGUIMIENTO_EXAMENES_MEDICOS',
          interventionDescription: 'Verificación de reposo auditivo y entrega de protectores tipo copa NRR 27 dB.',
          scheduledDate: '2026-03-15',
          executedDate: '2026-03-14',
          responsible: 'Ing. Marcela Rincón (Líder SG-SST)',
          coveredWorkersCount: 18,
          status: 'EJECUTADA',
          evidenceFileName: 'Control_Audiometrias_y_EPP_Auditivo.pdf'
        }
      ],
      evolutionHistory: [
        {
          id: 'pve-evo-002',
          period: '2026-T1',
          evaluationDate: '2026-03-20',
          coveragePct: 100,
          compliancePct: 100,
          effectivenessResult: 'EFICAZ_CONTROLADO',
          evolutionSummary: '100% de los trabajadores expuestos evaluados con audiometría ocupacional sin cambios permanentes del umbral auditivo.',
          nextCycleRecommendations: 'Mantener mantenimiento preventivo trimestral de compresores y uso estricto de doble protección en pruebas de motor.',
          evaluatedBy: 'Ing. Marcela Rincón (Líder SG-SST)'
        }
      ]
    },
    {
      id: 'pve-003',
      code: 'PVE-003',
      name: 'Programa de Vigilancia Epidemiológica de Riesgo Psicosocial',
      riskCategory: 'PSICOSOCIAL',
      priorityHazardSummary: 'Gestión organizacional, demandas cuantitativas y atención a clientes/usuarios (Res. 2764 de 2022).',
      objective: 'Identificar, evaluar e intervenir los factores de riesgo psicosocial intralaboral y extralaboral promoviendo entornos de trabajo saludables y prevención del estrés.',
      targetPopulationRoles: ['Todos los cargos de la organización'],
      targetWorkersCount: 64,
      coveredWorkersCount: 60,
      responsible: 'Psicólogo Especialista en SST / Gestión Humana',
      status: 'ACTIVO',
      createdAt: '2026-02-01',
      updatedAt: '2026-03-12',
      linkedHazardIds: ['gtc-001'],
      linkedExamEmphasis: [],
      linkedHygieneIds: [],
      linkedAcpmIds: [],
      activities: [
        {
          id: 'pve-act-006',
          programId: 'pve-003',
          title: 'Taller de manejo del estrés, liderazgo positivo y desconexión laboral',
          measureType: 'INTERVENCION_PSICOSOCIAL',
          interventionDescription: 'Sesión grupal de fortalecimiento de habilidades de afrontamiento y comunicación asertiva en articulación con el CCL.',
          scheduledDate: '2026-03-10',
          executedDate: '2026-03-10',
          responsible: 'Psicólogo Especialista en SST',
          coveredWorkersCount: 60,
          status: 'EJECUTADA',
          evidenceFileName: 'Acta_Taller_Riesgo_Psicosocial_2026.pdf'
        }
      ],
      evolutionHistory: []
    }
  ]
};
