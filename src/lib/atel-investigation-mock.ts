// src/lib/atel-investigation-mock.ts
/**
 * MOCK DATA Y PROCEDIMIENTO REGULATORIO PARA EL NUMERAL 3.2: REGISTRO, REPORTE E INVESTIGACIÓN DE ATEL
 * Marco Regulatorio Colombiano:
 * - Decreto 1072 de 2015, Artículo 2.2.4.6.32 (Investigación de incidentes, accidentes y enfermedades)
 * - Resolución 156 de 2005 (Reporte obligatorio FURAT / FUREL a ARL y EPS en 2 días hábiles)
 * - Resolución 1401 de 2007 (Investigación oficial por equipo tripartito y plazo 15 días calendario)
 * - Resolución 0312 de 2019, Estándares 3.2.1 al 3.2.3 (Ponderación total: 5.0%)
 */

import { AtelGlobalState } from '@/types/atel-investigation';

export const initialAtelGlobalState: AtelGlobalState = {
  records: [
    {
      id: 'atel-001',
      code: 'ATEL-2026-001',
      eventType: 'ACCIDENTE_TRABAJO',
      severity: 'LEVE',
      workerId: 'wrk-002',
      workerName: 'Carlos Mario Mendoza Beltrán',
      documentNumber: '71.284.912',
      position: 'Conductor de Carga Pesada - Tractocamión',
      area: 'Operaciones Logísticas y Transporte',
      eventDate: '2026-02-10 10:15',
      furatNumber: 'FURAT-ARL-2026-00891',
      reportStatus: 'RADICADO_A_TIEMPO',
      investigationStatus: 'INVESTIGADO_CERRADO',
      daysOfDisability: 4,
      furatDetails: {
        filingNumber: 'FURAT-ARL-2026-00891',
        eventDateTime: '2026-02-10 10:15',
        reportDateTime: '2026-02-11 08:30',
        isReportWithin2BusinessDays: true,
        arlName: 'ARL Positiva Compañía de Seguros S.A.',
        epsName: 'EPS Sanitas',
        afpName: 'Porvenir',
        accidentSite: 'DENTRO_EMPRESA',
        siteZone: 'URBANA',
        areaName: 'Taller de Mecanizado - Torno CNC No. 2',
        activityBeingPerformed: 'Ajuste de mordaza de fijación de pieza metálica en plato giratorio',
        wasRegularTask: true,
        accidentType: 'PROPIO_TRABAJO',
        bodyPartAffected: 'Falange distal del segundo dedo (índice) mano derecha',
        injuryType: 'Herida contuso-lacerante superficial sin fractura',
        accidentAgent: 'Mordaza metálica de plato de sujeción neumático',
        accidentMechanism: 'Atrapamiento leve por accionamiento inadvertido de pedal',
        eventNarrative: 'El colaborador se encontraba realizando el centrado de un eje de acero en el plato de sujeción del torno CNC. Al verificar manualmente la alineación con la mano derecha, rozó involuntariamente el pedal auxiliar de accionamiento neumático, cerrando parcialmente la mordaza sobre la punta de su dedo índice. Se activó de inmediato la parada de emergencia y fue trasladado a la enfermería para curación y posterior valoración en la IPS de urgencias.',
        witnesses: [
          { name: 'Carlos Alberto Mendoza Gutiérrez', position: 'Supervisor de Planta', contactPhone: '311-4589210' },
          { name: 'David Alejandro Castro', position: 'Operador Torno CNC', contactPhone: '314-8794120' }
        ]
      },
      investigation: {
        investigationCode: 'INV-1401-2026-001',
        investigationDate: '2026-02-18',
        isWithin15CalendarDays: true,
        team: {
          immediateSupervisor: {
            name: 'Carlos Alberto Mendoza Gutiérrez',
            role: 'Director de Operaciones Logísticas y Transporte',
            documentNumber: '79.654.321',
            signatureSigned: true,
            signedAt: '2026-02-18 14:00',
            signatureToken: 'SIG-SUP-INV-001-9981'
          },
          sstLeader: {
            name: 'Ing. Marcela Rincón Ortiz',
            role: 'Responsable SG-SST',
            documentNumber: '1.020.784.952',
            licenseNumber: 'LIC-SST-2023-08941',
            signatureSigned: true,
            signedAt: '2026-02-18 14:15',
            signatureToken: 'SIG-SST-INV-001-4412'
          },
          copasstRepresentative: {
            name: 'Andrés Felipe Gómez Restrepo',
            role: 'Secretario del COPASST',
            documentNumber: '1.018.993.411',
            signatureSigned: true,
            signedAt: '2026-02-18 14:30',
            signatureToken: 'SIG-COP-INV-001-3310'
          }
        },
        methodology: 'ISHIKAWA_ESPINA_PESCADO',
        chronologicalEventSequence: [
          '10:00 - Operario inicia centrado manual de pieza cilíndrica en plato de torno CNC No. 2.',
          '10:12 - Guarda de enclavamiento se encontraba abierta para facilitar ajuste manual milimétrico.',
          '10:14 - Pedal de accionamiento carecía de tapa protectora basculante contra pisadas involuntarias.',
          '10:15 - Operario apoya pie derecho y activa el pedal mientras sujetaba la pieza; mordaza aprisiona falange.',
          '10:16 - Activación de pulsador tipo hongo de parada de emergencia y liberación de presión.',
          '10:20 - Primeros auxilios aplicados y traslado a Centro de Atención Médica de Urgencias EPS.'
        ],
        immediateCauses: {
          unsafeActs: [
            'Manipular la zona de atrapamiento del plato sin bloquear previamente la energía neumática auxiliar.',
            'Mantener el pie apoyado en la proximidad inmediata del pedal de mando durante la alineación manual.'
          ],
          unsafeConditions: [
            'Pedal de accionamiento neumático con protector basculante deteriorado y retirado temporalmente.',
            'Ausencia de cortina fotoeléctrica de seguridad que inhabilite el accionamiento si detecta las manos en la zona de mordaza.'
          ]
        },
        basicCauses: {
          personalFactors: [
            'Exceso de confianza en la maniobra rutinaria de centrado.',
            'Fatiga visual leve al final del primer ciclo matutino.'
          ],
          jobFactors: [
            'Falta de inspección preoperacional rigurosa del estado de la protección física del pedal.',
            'Procedimiento estándar de operación no especificaba obligatoriedad de uso de calibres sin contacto manual.'
          ]
        },
        ishikawaAnalysis: {
          manpower: ['Exceso de confianza en operación rutinaria', 'Posición inadecuada de extremidad inferior'],
          machinery: ['Pedal de accionamiento sin guarda protectora superior basculante', 'Ausencia de barrera óptica en zona de mordazas'],
          methods: ['Instructivo POE-CNC-004 no enfatizaba desenergización para centrado fino'],
          materials: ['Superficie del eje lubricada exigía mayor firmeza en sujeción manual'],
          environment: ['Nivel de iluminación en cabina conforme a RETILAP'],
          measurement: ['No se identificó desviación en la inspección de seguridad mensual previa']
        },
        rootCauseSummary: 'Interacción de falla de ingeniería (pedal sin resguardo físico contra accionamiento involuntario) con acto subestándar de mantener contacto manual con pieza en zona de mordaza.',
        actionPlan: [
          {
            id: 'act-inv-1',
            hierarchyLevel: 'INGENIERIA',
            measureDescription: 'Instalación de nueva caja envolvente con pedal de seguridad con tapa abatible y enclavamiento de rearme en los 3 tornos CNC.',
            responsibleName: 'Ing. Mantenimiento / Líder SST',
            targetDate: '2026-03-01',
            status: 'IMPLEMENTADO'
          },
          {
            id: 'act-inv-2',
            hierarchyLevel: 'ADMINISTRATIVO',
            measureDescription: 'Actualización y socialización del POE de maquinado CNC con prohibición estricta de alineación manual y uso de útil de centrado.',
            responsibleName: 'Ing. Marcela Rincón (SST)',
            targetDate: '2026-03-05',
            status: 'IMPLEMENTADO'
          }
        ],
        workerLearnedLesson: {
          description: 'Aprendí la importancia crítica de desconectar y despresurizar la línea neumática auxiliar antes de cualquier ajuste manual milimétrico en el plato del torno CNC. Jamás se debe realizar centrado con los pies cerca del pedal sin la cubierta protectora basculante en su lugar.',
          workerCommitment: 'Me comprometo a verificar la lista preoperacional de guardas y sensores antes de encender la máquina, usar siempre los útiles de centrado sin contacto manual y suspender la actividad si observo cualquier dispositivo de seguridad desmontado o averiado.',
          completionDate: '2026-02-19',
          evidenceFileName: 'leccion_aprendida_firmada_juan_restrepo.pdf',
          evidenceFileSize: '1.2 MB',
          evidenceUrl: '#'
        },
        transmittedToArl: true,
        arlTransmissionDate: '2026-02-20',
        arlFilingReference: 'RAD-ARL-INV-2026-44129',
        closureStatus: 'CERRADA_EFECTIVA'
      },
      linkedAcpmId: 'acpm-001',
      repositoryDocId: 'doc-inv-atel-001-20y'
    },
    {
      id: 'atel-002',
      code: 'ATEL-2026-002',
      eventType: 'ACCIDENTE_TRABAJO',
      severity: 'GRAVE',
      workerId: 'W-0028',
      workerName: 'Carlos Enrique Murillo Daza',
      documentNumber: '79.841.632',
      position: 'Técnico de Mantenimiento Locativo e Infraestructura',
      area: 'Mantenimiento General / Almacén',
      eventDate: '2026-01-22 15:40',
      furatNumber: 'FURAT-ARL-2026-00412',
      reportStatus: 'RADICADO_A_TIEMPO',
      investigationStatus: 'INVESTIGADO_CERRADO',
      daysOfDisability: 45,
      furatDetails: {
        filingNumber: 'FURAT-ARL-2026-00412',
        eventDateTime: '2026-01-22 15:40',
        reportDateTime: '2026-01-23 09:10',
        isReportWithin2BusinessDays: true,
        arlName: 'ARL Positiva Compañía de Seguros S.A.',
        epsName: 'Compensar EPS',
        afpName: 'Colfondos',
        accidentSite: 'DENTRO_EMPRESA',
        siteZone: 'URBANA',
        areaName: 'Bodega Principal - Zona de Racks de Almacenamiento',
        activityBeingPerformed: 'Sustitución de luminaria LED tipo campana a 2.6 metros de altura',
        wasRegularTask: true,
        accidentType: 'PROPIO_TRABAJO',
        bodyPartAffected: 'Pierna izquierda (Tibia y peroné distal)',
        injuryType: 'Fractura cerrada de tibia y peroné no desplazada (Accidente Grave según Res. 1401 Art. 3)',
        accidentAgent: 'Escalera portátil de tijera de aluminio',
        accidentMechanism: 'Caída de diferente nivel por pérdida de estabilidad de soporte',
        eventNarrative: 'El colaborador se encontraba reemplazando una luminaria industrial a una altura de trabajo de 2.60 metros, utilizando una escalera de tijera de aluminio de 8 pasos. Al estirarse lateralmente para alcanzar el conector rápido de la bandeja portacables sin descender ni mover la escalera, el centro de gravedad se desplazó fuera del polígono de sustentación, volcando la escalera. El trabajador cayó sobre el piso de concreto, impactando directamente con su extremidad inferior izquierda.',
        witnesses: [
          { name: 'Javier Gómez Ortiz', position: 'Auxiliar de Almacén', contactPhone: '315-7788990' },
          { name: 'Diana Marcela López', position: 'Líder de Bodega', contactPhone: '320-9988112' }
        ]
      },
      investigation: {
        investigationCode: 'INV-1401-2026-002',
        investigationDate: '2026-02-02',
        isWithin15CalendarDays: true,
        team: {
          immediateSupervisor: {
            name: 'Ing. Jorge Eduardo Bernal',
            role: 'Jefe de Operaciones y Mantenimiento',
            documentNumber: '19.458.741',
            signatureSigned: true,
            signedAt: '2026-02-02 16:00',
            signatureToken: 'SIG-SUP-INV-002-1144'
          },
          sstLeader: {
            name: 'Ing. Marcela Rincón Ortiz',
            role: 'Especialista en SST (Licencia No. 2023-08941)',
            documentNumber: '1.020.784.952',
            licenseNumber: 'LIC-SST-2023-08941',
            signatureSigned: true,
            signedAt: '2026-02-02 16:15',
            signatureToken: 'SIG-SST-INV-002-8821'
          },
          copasstRepresentative: {
            name: 'Diana Marcela López',
            role: 'Vocal Principal COPASST',
            documentNumber: '52.987.412',
            signatureSigned: true,
            signedAt: '2026-02-02 16:30',
            signatureToken: 'SIG-COP-INV-002-7711'
          }
        },
        methodology: 'ARBOL_DE_CAUSAS',
        chronologicalEventSequence: [
          '15:10 - Solicitud de cambio de luminaria fundida en pasillo 3 de bodega.',
          '15:20 - Trabajador traslada escalera de tijera; no solicita permiso de alturas al considerarlo actividad rápida menor a 30 minutos.',
          '15:30 - Asciende al penúltimo peldaño de la escalera sin línea de vida ni arnés de sujeción.',
          '15:38 - Intenta conectar cableado estirándose fuera del eje vertical de la escalera.',
          '15:40 - Desestabilización de pata trasera de escalera; caída libre desde 2.6 m e impacto sobre concreto.',
          '15:42 - Inmovilización de extremidad por brigada de emergencias y remisión en ambulancia a clínica autorizada.'
        ],
        immediateCauses: {
          unsafeActs: [
            'Trabajar en altura sobrepasando el límite lateral de equilibrio de la escalera (sobreestiramiento).',
            'No diligenciar el Permiso de Trabajo Seguro en Alturas ni Lista de Chequeo según Res. 4272 de 2021.',
            'No utilizar sistema anticaídas ni escalera tipo plataforma (podium) con barandilla perimetral.'
          ],
          unsafeConditions: [
            'Uso de escalera de tijera convencional para trabajos eléctricos que demandan ambas manos libres.',
            'Piso con leve irregularidad en junta de dilatación del piso de la bodega.'
          ]
        },
        basicCauses: {
          personalFactors: [
            'Subestimación del peligro de caída a nivel superior a 2.0 metros (Res. 4272/21).',
            'Prisa por culminar la labor antes del cambio de turno.'
          ],
          jobFactors: [
            'Carencia de plataforma móvil de elevación (andamio multidireccional o plataforma tijera) para alturas en bodega.',
            'Supervisión deficiente en el control de permisos de alturas en horarios vespertinos.'
          ]
        },
        rootCauseSummary: 'Ejecución de trabajo en alturas sin permiso ni sistema de protección contra caídas, empleando medio de acceso inseguro con sobreesfuerzo lateral que desestabilizó el apoyo.',
        actionPlan: [
          {
            id: 'act-inv-2-1',
            hierarchyLevel: 'SUSTITUCION',
            measureDescription: 'Sustitución de escaleras de tijera de aluminio por 2 plataformas móviles tipo Podium dieléctricas con barandilla perimetral de 360 grados y freno de ruedas.',
            responsibleName: 'Gerencia General / Compras',
            targetDate: '2026-02-25',
            status: 'IMPLEMENTADO'
          },
          {
            id: 'act-inv-2-2',
            hierarchyLevel: 'ADMINISTRATIVO',
            measureDescription: 'Implementación de bloqueo digital de permisos de alturas: ninguna labor sobre 2.0 m puede iniciar sin validación QR del Líder SST.',
            responsibleName: 'Ing. Marcela Rincón (SST)',
            targetDate: '2026-02-15',
            status: 'IMPLEMENTADO'
          },
          {
            id: 'act-inv-2-3',
            hierarchyLevel: 'ADMINISTRATIVO',
            measureDescription: 'Remisión oficial de la investigación de accidente grave a la ARL Positiva y Ministerio del Trabajo conforme al Art. 14 de la Resolución 1401/07.',
            responsibleName: 'Ing. Marcela Rincón (SST)',
            targetDate: '2026-02-05',
            status: 'VERIFICADO'
          }
        ],
        workerLearnedLesson: {
          description: 'Comprendí que la premura por entregar una tarea no justifica jamás omitir el permiso de trabajo en alturas (Res. 4272 de 2021). Ningún cambio de luminaria por encima de 2 metros debe intentarse sobre escaleras de tijera sin puntos de anclaje ni barandillas 360°.',
          workerCommitment: 'Me comprometo a tramitar y esperar la aprobación del permiso de trabajo en alturas, inspeccionar la plataforma móvil tipo podium antes de subir y aplicar siempre la técnica de los tres puntos de apoyo, deteniendo el trabajo ante cualquier duda de estabilidad.',
          completionDate: '2026-02-12',
          evidenceFileName: 'socializacion_leccion_aprendida_carlos_murillo.pdf',
          evidenceFileSize: '980 KB',
          evidenceUrl: '#'
        },
        transmittedToArl: true,
        arlTransmissionDate: '2026-02-04',
        arlFilingReference: 'RAD-ARL-GRAVE-2026-10492',
        closureStatus: 'CERRADA_EFECTIVA'
      },
      linkedAcpmId: 'acpm-002',
      repositoryDocId: 'doc-inv-atel-002-20y'
    },
    {
      id: 'atel-003',
      code: 'ATEL-2026-003',
      eventType: 'INCIDENTE_CASI_ACCIDENTE',
      severity: 'LEVE',
      workerId: 'W-0045',
      workerName: 'Néstor Raúl Beltrán',
      documentNumber: '1.018.963.254',
      position: 'Operador de Montacargas y Logística',
      area: 'Patio de Maniobras y Cargue',
      eventDate: '2026-03-03 11:20',
      furatNumber: 'INC-INT-2026-003',
      reportStatus: 'RADICADO_A_TIEMPO',
      investigationStatus: 'INVESTIGADO_CERRADO',
      daysOfDisability: 0,
      furatDetails: {
        filingNumber: 'INC-INT-2026-003',
        eventDateTime: '2026-03-03 11:20',
        reportDateTime: '2026-03-03 11:45',
        isReportWithin2BusinessDays: true,
        arlName: 'ARL Positiva Compañía de Seguros S.A.',
        epsName: 'Famisanar EPS',
        afpName: 'Protección',
        accidentSite: 'DENTRO_EMPRESA',
        siteZone: 'URBANA',
        areaName: 'Patio de Cargue - Bahía 2',
        activityBeingPerformed: 'Maniobra de izaje y traslado de estiba con 320 kg de perfiles metálicos',
        wasRegularTask: true,
        accidentType: 'PROPIO_TRABAJO',
        bodyPartAffected: 'Ninguna (Incidente sin lesión personal / Cuasi-accidente con daño potencial severo)',
        injuryType: 'Sin lesión en personas / Daño material leve en estiba de madera',
        accidentAgent: 'Gancho y eslinga textil de puente grúa auxiliar',
        accidentMechanism: 'Desprendimiento de carga por falla en pestillo de seguridad del gancho',
        eventNarrative: 'Durante el movimiento de una estiba cargada con 320 kg suspendida a 1.2 metros del piso, la eslinga se deslizó fuera de la garganta del gancho debido a que el pestillo o trinquete de seguridad se encontraba trabado en posición abierta. La estiba cayó repentinamente al suelo a escasos 1.5 metros de la ruta peatonal de la bahía. No hubo trabajadores lesionados, pero el potencial de daño por aplastamiento era crítico.',
        witnesses: [
          { name: 'Héctor Fabio Quintero', position: 'Aparejador de Carga', contactPhone: '313-4455667' },
          { name: 'Marcos Aurelio Pérez', position: 'Conductor Contratista', contactPhone: '316-8899001' }
        ]
      },
      investigation: {
        investigationCode: 'INV-1401-2026-003',
        investigationDate: '2026-03-08',
        isWithin15CalendarDays: true,
        team: {
          immediateSupervisor: {
            name: 'Ing. Carlos Alberto Mendoza Gutiérrez',
            role: 'Supervisor de Patio y Despachos',
            documentNumber: '79.654.120',
            signatureSigned: true,
            signedAt: '2026-03-08 10:00',
            signatureToken: 'SIG-SUP-INV-003-7721'
          },
          sstLeader: {
            name: 'Ing. Marcela Rincón Ortiz',
            role: 'Responsable SG-SST',
            documentNumber: '1.020.784.952',
            licenseNumber: 'LIC-SST-2023-08941',
            signatureSigned: true,
            signedAt: '2026-03-08 10:20',
            signatureToken: 'SIG-SST-INV-003-9932'
          },
          copasstRepresentative: {
            name: 'Andrés Felipe Gómez Restrepo',
            role: 'Secretario del COPASST',
            documentNumber: '1.018.993.411',
            signatureSigned: true,
            signedAt: '2026-03-08 10:40',
            signatureToken: 'SIG-COP-INV-003-1190'
          }
        },
        methodology: '5_PORQUES',
        chronologicalEventSequence: [
          '11:15 - Aparejador engancha eslinga de dos ramales a la estiba con perfiles metálicos.',
          '11:18 - Pestillo de seguridad del gancho no cerró por acumulación de grasa y polvo en el resorte.',
          '11:19 - Aparejador da señal de izaje sin verificar el enclavamiento visual del trinquete.',
          '11:20 - Durante el traslado se produce un leve balanceo; la gaza de la eslinga se zafa del gancho.',
          '11:21 - Caída de la carga sobre el piso de concreto; acordonamiento preventivo inmediato.'
        ],
        whysAnalysis: [
          { question: '¿Por qué cayó la estiba de perfiles?', answer: 'Porque la eslinga se deslizó fuera del gancho del puente grúa.' },
          { question: '¿Por qué se deslizó la eslinga?', answer: 'Porque el pestillo de seguridad del gancho estaba abierto y no retuvo la gaza.' },
          { question: '¿Por qué estaba abierto el pestillo?', answer: 'Porque el resorte interno de retorno estaba roto y atascado con óxido y grasa seca.' },
          { question: '¿Por qué no se detectó el resorte roto?', answer: 'Porque la inspección preoperacional de aparejos de izaje se omitió esa mañana.' },
          { question: 'Causa Raíz:', answer: 'Carencia de protocolo estricto de bloqueo físico de ganchos con seguro defectuoso y falta de verificación de lista de chequeo de izaje.' }
        ],
        immediateCauses: {
          unsafeActs: [
            'Izar la carga sin verificación obligatoria de cierre del seguro del gancho.',
            'Omitir la lista preoperacional de inspección de elementos de izaje antes de la primera maniobra.'
          ],
          unsafeConditions: [
            'Gancho con mecanismo de pestillo de seguridad inoperante por desgaste mecánico y rotura de resorte.'
          ]
        },
        basicCauses: {
          personalFactors: ['Confianza ciega en el funcionamiento mecánico del equipo de izaje.'],
          jobFactors: ['Falta de programa de reposición periódica de accesorios de izaje (eslingas, grilletes, ganchos).']
        },
        rootCauseSummary: 'Falla mecánica del seguro del gancho combinada con omisión de la inspección preoperacional obligatoria de izaje de cargas críticas.',
        actionPlan: [
          {
            id: 'act-inv-3-1',
            hierarchyLevel: 'ELIMINACION',
            measureDescription: 'Retiro y destrucción inmediata del gancho defectuoso. Instalación de gancho de seguridad autoblocante (self-locking) que no permite izaje si no está cerrado.',
            responsibleName: 'Mantenimiento / Líder SST',
            targetDate: '2026-03-10',
            status: 'IMPLEMENTADO'
          },
          {
            id: 'act-inv-3-2',
            hierarchyLevel: 'ADMINISTRATIVO',
            measureDescription: 'Certificación anual y prueba de carga de la totalidad de aparejos y puentes grúa por organismo de inspección acreditado ONAC.',
            responsibleName: 'Ing. Marcela Rincón (SST)',
            targetDate: '2026-03-25',
            status: 'EN_EJECUCION'
          }
        ],
        transmittedToArl: false,
        closureStatus: 'CERRADA_EFECTIVA'
      },
      linkedAcpmId: 'acpm-003',
      repositoryDocId: 'doc-inv-atel-003-20y'
    },
    {
      id: 'atel-004',
      code: 'ATEL-2026-004',
      eventType: 'ENFERMEDAD_LABORAL',
      severity: 'LEVE',
      workerId: 'wrk-003',
      workerName: 'Andrés Felipe Gómez Restrepo',
      documentNumber: '1.018.993.411',
      position: 'Supervisor de Operaciones y Mantenimiento de Bodega',
      area: 'Mantenimiento e Infraestructura',
      eventDate: '2026-02-28 09:00',
      furatNumber: 'FUREL-ARL-2026-00041',
      reportStatus: 'RADICADO_A_TIEMPO',
      investigationStatus: 'EN_CURSO',
      daysOfDisability: 12,
      furatDetails: {
        filingNumber: 'FUREL-ARL-2026-00041',
        eventDateTime: '2026-02-28 09:00',
        reportDateTime: '2026-03-02 11:30',
        isReportWithin2BusinessDays: true,
        arlName: 'ARL Positiva Compañía de Seguros S.A.',
        epsName: 'Sura EPS',
        afpName: 'Porvenir',
        accidentSite: 'DENTRO_EMPRESA',
        siteZone: 'URBANA',
        areaName: 'Línea de Ensamble - Estación de Soldadura de Precisión',
        activityBeingPerformed: 'Diagnóstico calificado de Síndrome de Túnel Carpiano Bilateral (CIE-10 G56.0)',
        wasRegularTask: true,
        accidentType: 'PROPIO_TRABAJO',
        bodyPartAffected: 'Muñecas y manos bilaterales con predominio derecho',
        injuryType: 'Mononeuropatía del nervio mediano por atrapamiento en túnel carpiano',
        accidentAgent: 'Movimientos repetitivos de muñeca y flexo-extensión continua con pinza digital sostenida',
        accidentMechanism: 'Exposición biomecánica crónica ocupacional superior a 6 años',
        eventNarrative: 'La colaboradora fue diagnosticada formalmente por el médico laboral de Sura EPS con concepto de origen laboral en primera oportunidad para Síndrome de Túnel Carpiano Bilateral (G56.0). Se radica el FUREL ante la ARL Positiva dentro de los 2 días hábiles reglamentarios para dar inicio a la recopilación de antecedentes ocupacionales, profesiogramas, matrices de peligros y estudio de puesto de trabajo.',
        witnesses: [
          { name: 'Gloria Esperanza Morales', position: 'Compañera de Ensamble', contactPhone: '318-5544332' }
        ]
      },
      investigation: {
        investigationCode: 'INV-1401-2026-004',
        investigationDate: '2026-03-12',
        isWithin15CalendarDays: true,
        team: {
          immediateSupervisor: {
            name: 'Carlos Alberto Mendoza Gutiérrez',
            role: 'Director de Operaciones Logísticas y Transporte',
            documentNumber: '79.654.321',
            signatureSigned: true,
            signedAt: '2026-03-12 11:00',
            signatureToken: 'SIG-SUP-INV-004-5512'
          },
          sstLeader: {
            name: 'Ing. Marcela Rincón Ortiz',
            role: 'Especialista en SST',
            documentNumber: '1.020.784.952',
            licenseNumber: 'LIC-SST-2023-08941',
            signatureSigned: true,
            signedAt: '2026-03-12 11:15',
            signatureToken: 'SIG-SST-INV-004-9988'
          },
          copasstRepresentative: {
            name: 'Andrés Felipe Gómez Restrepo',
            role: 'Secretario del COPASST',
            documentNumber: '1.018.993.411',
            signatureSigned: true,
            signedAt: '2026-03-12 11:30',
            signatureToken: 'SIG-COP-INV-004-3321'
          }
        },
        methodology: 'ISHIKAWA_ESPINA_PESCADO',
        chronologicalEventSequence: [
          '2018-2026 - Trabajadora labora en línea de ensamble realizando armado manual de conectores (4,200 ciclos/jornada).',
          '2025-10 - Notificación de parestesias nocturnas en dedos 1, 2 y 3 de mano derecha.',
          '2025-12 - Examen de electromiografía reporta compromiso de velocidad de conducción motora y sensitiva del nervio mediano.',
          '2026-02-28 - Calificación de origen laboral en primera oportunidad por EPS.',
          '2026-03-02 - Radicación FUREL ante ARL dentro de 2 días hábiles.',
          '2026-03-12 - Investigación de enfermedad laboral por equipo tripartito de la empresa.'
        ],
        immediateCauses: {
          unsafeActs: [
            'Adopción de desviaciones cubitales y radiales forzadas sin apoyo de reposamuñecas acolchado.',
            'Omisión parcial de pausas activas programadas por carga de producción acumulada.'
          ],
          unsafeConditions: [
            'Herramientas manuales de torque con mango recto no adaptado a la morfología de la mano femenina.',
            'Altura de la mesa de ensamble no regulable para alternar postura sedente-bípeda.'
          ]
        },
        basicCauses: {
          personalFactors: ['Predisposición anatómica individual en canal carpiano estrecho.'],
          jobFactors: [
            'Ritmo de trabajo elevado impuesto por banda transportadora sin rotación sistemática entre puestos.',
            'Diseño dimensional del puesto no optimizado según percentiles antropométricos colombianos.'
          ]
        },
        ishikawaAnalysis: {
          manpower: ['Falta de rotación horaria entre tareas ligeras y de ensamble', 'Técnica de sujeción con pinza fina constante'],
          machinery: ['Herramientas manuales vibratorias sin amortiguación elastomérica'],
          methods: ['Falta de rotación sistemática en matriz de habilidades'],
          materials: ['Micro-componentes exigen prensión isométrica sostenida'],
          environment: ['Temperatura de planta en confort, pero sin descansos ergonómicos pautados'],
          measurement: ['No se contaba con medición cuantitativa mediante método RULA / OCRA en este puesto']
        },
        rootCauseSummary: 'Exposición ocupacional crónica a ciclos repetitivos de flexo-extensión de muñeca sin rotación de puestos ni adecuación ergonómica de herramientas de torque.',
        actionPlan: [
          {
            id: 'act-inv-4-1',
            hierarchyLevel: 'INGENIERIA',
            measureDescription: 'Rediseño ergonómico de la estación de ensamble con mesa electrohidráulica regulable y balancines de suspensión para destornilladores neumáticos.',
            responsibleName: 'Ingeniería de Planta / Ergonomía',
            targetDate: '2026-04-10',
            status: 'EN_EJECUCION'
          },
          {
            id: 'act-inv-4-2',
            hierarchyLevel: 'ADMINISTRATIVO',
            measureDescription: 'Implementación del Sistema de Vigilancia Epidemiológica (SVE) Biomecánico con rotación obligatoria cada 2 horas entre ensamble y empaque.',
            responsibleName: 'Ing. Marcela Rincón (SST)',
            targetDate: '2026-03-30',
            status: 'EN_EJECUCION'
          }
        ],
        transmittedToArl: true,
        arlTransmissionDate: '2026-03-14',
        arlFilingReference: 'RAD-FUREL-INV-2026-9021',
        closureStatus: 'EN_IMPLEMENTACION'
      },
      linkedAcpmId: 'acpm-004',
      repositoryDocId: 'doc-inv-atel-004-20y'
    }
  ],
  monthlyStats: [
    {
      month: '2026-01',
      workedHoursMan: 10880,
      accidentsCount: 1,
      incidentsCount: 0,
      occupationalDiseasesCount: 0,
      disabilityDaysLost: 45,
      disabilityDaysCharged: 0,
      frequencyIndexIf: 22.06, // (1 / 10880) * 240,000
      severityIndexIs: 992.65, // (45 / 10880) * 240,000
      iliIndex: 21.9,
      mortalityRate: 0
    },
    {
      month: '2026-02',
      workedHoursMan: 10880,
      accidentsCount: 1,
      incidentsCount: 0,
      occupationalDiseasesCount: 1,
      disabilityDaysLost: 4,
      disabilityDaysCharged: 0,
      frequencyIndexIf: 22.06,
      severityIndexIs: 88.24,
      iliIndex: 1.95,
      mortalityRate: 0
    },
    {
      month: '2026-03',
      workedHoursMan: 10880,
      accidentsCount: 0,
      incidentsCount: 1,
      occupationalDiseasesCount: 0,
      disabilityDaysLost: 0,
      disabilityDaysCharged: 0,
      frequencyIndexIf: 0,
      severityIndexIs: 0,
      iliIndex: 0,
      mortalityRate: 0
    }
  ],
  procedure: {
    code: 'PR-SGSST-INV-001',
    title: 'Procedimiento Oficial para la Notificación, Reporte e Investigación de Incidentes, Accidentes de Trabajo y Enfermedades Laborales (ATEL)',
    version: '003',
    effectiveDate: '2026-01-15',
    reviewDate: '2027-01-15',
    retentionPeriodYears: 20,
    storageLocation: 'Repositorio Digital Central SG-SST / Módulo Investigaciones ATEL (Bóveda Digital 20 Años)',
    approvals: {
      manager: {
        name: 'Lic. Fernando Ortiz Salazar',
        role: 'Gerente General y Representante Legal',
        signed: true,
        signedAt: '2026-01-15 15:30',
        token: 'SIG-MGR-INV-001-SHA256'
      },
      sstLeader: {
        name: 'Ing. Marcela Rincón Ortiz',
        role: 'Líder del SG-SST (Especialista con Licencia No. LIC-SST-2023-08941)',
        license: 'LIC-SST-2023-08941',
        signed: true,
        signedAt: '2026-01-15 15:00',
        token: 'SIG-SST-INV-001-SHA256'
      },
      copasst: {
        presidentName: 'Carlos Mendoza (Presidente COPASST)',
        secretaryName: 'Marcela Rincón Ortiz (Secretaria COPASST)',
        signed: true,
        signedAt: '2026-01-15 16:00',
        token: 'SIG-COP-INV-001-SHA256'
      }
    },
    sections: [
      {
        number: 1,
        title: '1. Objeto y Justificación Legal',
        content: `Establecer la metodología técnica, los canales de notificación inmediata, el flujo de reporte reglamentario a ARL y EPS en formato FURAT/FUREL dentro de los dos (2) días hábiles siguientes, y el protocolo sistemático para la investigación de todos los incidentes, accidentes de trabajo y enfermedades laborales diagnosticadas en AGAE SOLUTIONS S.A.S.

Marco Legal Específico Obligatorio:
- Decreto 1072 de 2015, Artículo 2.2.4.6.32 (Investigación de incidentes, accidentes de trabajo y enfermedades laborales) y Art. 2.2.4.6.13 Numeral 1 (Obligación de conservación y retención documental de investigaciones a veinte (20) años).
- Resolución 156 de 2005 del Ministerio de la Protección Social (Formatos Únicos de Reporte FURAT y FUREL).
- Resolución 1401 de 2007 (Obligaciones del empleador, conformación del equipo investigador tripartito, remisión a la ARL y MinTrabajo dentro de 15 días en accidentes graves y mortales).
- Ley 1562 de 2012, Artículos 3 y 4 (Definiciones legales de Accidente de Trabajo y Enfermedad Laboral).
- Resolución 0312 de 2019, Estándares 3.2.1, 3.2.2 y 3.2.3 (Ponderación total del 5.0% del SG-SST).`
      },
      {
        number: 2,
        title: '2. Alcance Institucional',
        content: `Este procedimiento aplica de manera estricta y vinculante a la totalidad de los centros de trabajo, plantas industriales, bodegas, oficinas administrativas, operaciones en misión, traslados en transporte corporativo (PESV) y trabajo remoto de AGAE SOLUTIONS S.A.S.

Cubre a todos los trabajadores directos vinculados por contrato laboral, aprendices SENA, trabajadores en misión de empresas de servicios temporales (EST), contratistas, subcontratistas y proveedores de servicios independientes, sin distinción de modalidad contractual o nivel de riesgo ARL.`
      },
      {
        number: 3,
        title: '3. Marco Normativo y Definiciones Operativas',
        content: `Para efectos de la aplicación uniforme de este procedimiento, se adoptan las siguientes definiciones legales:

a) Incidente de Trabajo (Res. 1401 de 2007, Art. 3): Suceso acaecido en el curso del trabajo o en relación con este, que tuvo el potencial de ser un accidente, en el que hubo personas involucradas sin que sufrieran lesiones o se presentaran solo daños a la propiedad y/o pérdida en los procesos.
b) Accidente de Trabajo (Ley 1562 de 2012, Art. 3): Todo suceso repentino que sobrevenga por causa o con ocasión del trabajo, y que produzca en el trabajador una lesión orgánica, una perturbación funcional o psiquiátrica, una invalidez o la muerte.
c) Accidente de Trabajo Grave (Res. 1401 de 2007, Art. 3): Aquel que trae como consecuencia una de las siguientes lesiones:
   - Amputación de cualquier segmento corporal.
   - Fractura de huesos largos (fémur, tibia, peroné, húmero, radio y cúbito).
   - Trauma craneoencefálico.
   - Quemaduras de segundo y tercer grado.
   - Lesiones severas de mano (aplastamiento, quemaduras o cortes profundos con compromiso tendinoso/nervioso).
   - Lesiones severas de columna vertebral con compromiso de médula espinal.
   - Lesiones oculares que comprometan la agudeza o el campo visual.
   - Lesiones que comprometan la capacidad auditiva.
d) Enfermedad Laboral (Ley 1562 de 2012, Art. 4): La contraída como resultado de la exposición a factores de riesgo inherentes a la actividad laboral o del medio en el que el trabajador se ha visto obligado a trabajar.
e) FURAT / FUREL: Formato Único de Reporte de Accidente de Trabajo y de Enfermedades Laborales establecido por la Resolución 156 de 2005.`
      },
      {
        number: 4,
        title: '4. Cadena de Notificación Interna Inmediata (Línea de Mando)',
        content: `1. Ocurrido un evento o identificado un casi-accidente, el trabajador afectado o cualquier testigo presencial debe suspender la tarea de inmediato si persisten riesgos incontrolados, solicitar primeros auxilios a la brigada y notificar de manera verbal e inmediata al Jefe Inmediato y al Líder de SG-SST (Línea de emergencia interna 24/7 o botón SOS en la app móvil AGAE).
2. Tiempo límite de reporte interno: Máximo treinta (30) minutos posteriores a la estabilización de la persona o al aseguramiento del área.
3. El brigadista de primeros auxilios y el jefe de área coordinan el traslado a la IPS de urgencias adscrita a la EPS/ARL, entregando la boleta inicial de atención médica.`
      },
      {
        number: 5,
        title: '5. Radicación Oficial de FURAT / FUREL ante ARL y EPS (2 Días Hábiles)',
        content: `1. El Responsable del SG-SST (o quien delegue la Gerencia General) diligenciará y radicará en el portal transaccional de la ARL y EPS respectiva el FURAT o FUREL dentro de los dos (2) días hábiles siguientes al evento (Resolución 156 de 2005 y Decreto 1072 de 2015 Art. 2.2.4.6.32).
2. No se requiere que el evento esté calificado para su radicación; el reporte en FURAT no constituye aceptación automática de responsabilidad patronal sino cumplimiento del mandato legal informativo.
3. Si el accidente ocurre en día viernes o antes de festivo, el término legal concluye el segundo día hábil siguiente a las 23:59 horas.
4. El radicado digital emitido por la ARL (número consecutivo oficial) se archivará en el expediente digital del evento y se entregará copia física y digital al trabajador dentro de las 48 horas siguientes.`
      },
      {
        number: 6,
        title: '6. Conformación Obligatoria del Equipo Investigador Tripartito',
        content: `En estricto cumplimiento del Artículo 7 de la Resolución 1401 de 2007, todo incidente y accidente de trabajo deberá ser investigado por un equipo integrado como mínimo por:

1. El Jefe Inmediato o supervisor del trabajador accidentado o del área donde ocurrió el evento.
2. Un Representante del Comité Paritario de Seguridad y Salud en el Trabajo (COPASST) o el Vigía de SST.
3. El Responsable del Sistema de Gestión de la Seguridad y Salud en el Trabajo (SG-SST) de la empresa, quien deberá acreditar título y Licencia de Salud Ocupacional / SST vigente expedida por la Secretaría de Salud departamental o distrital.

En caso de accidentes graves o mortales, o cuando la complejidad del evento lo amerite, se convocará adicionalmente a un profesional especialista en el peligro involucrado (ej. Ingeniero mecánico, electricista o toxicólogo).`
      },
      {
        number: 7,
        title: '7. Plazo Perentorio de Investigación (15 Días Calendario)',
        content: `La investigación de todo incidente o accidente de trabajo deberá iniciarse dentro de las 24 horas siguientes al suceso y concluirse dentro de los quince (15) días calendario siguientes a la ocurrencia del evento (Resolución 1401 de 2007 Art. 4 Numeral 2).

Para eventos calificados como GRAVES o MORTALES, el expediente completo finalizado, con análisis de causas, firmas del equipo tripartito y soportes técnicos, deberá ser remitido a la ARL y a la Dirección Territorial del Ministerio del Trabajo dentro de este mismo plazo improrrogable de 15 días calendario.`
      },
      {
        number: 8,
        title: '8. Inspección en Sitio y Recolección de Evidencias Físicas',
        content: `El equipo investigador ejecutará el aseguramiento inmediato del lugar de los hechos:
1. Inspección visual y preservación del sitio sin alterar la posición de mandos, interruptores, herramientas, equipos o materiales involucrados.
2. Registro fotográfico panorámico, de detalle y angular, y levantamiento de planos o diagramas con acotación métrica de distancias.
3. Entrevistas individuales no confrontativas a testigos presenciales, personal de mantenimiento, operarios del turno y a la víctima (tan pronto su estado clínico lo permita).
4. Verificación de registros documentales: hoja de vida de la máquina, último mantenimiento preventivo, lista preoperacional del día, matriz de peligros GTC-45, profesiograma, certificados de aptitud médica y registros de inducción y capacitación del trabajador.`
      },
      {
        number: 9,
        title: '9. Reconstrucción Cronológica del Suceso',
        content: `Elaboración de la línea de tiempo minuto a minuto previa, durante y posterior al evento:
- Estado del sistema y actividades desarrolladas en los 60 minutos previos.
- Desviación inicial (evento desencadenante).
- Punto de no retorno (momento exacto del contacto o liberación de energía).
- Activación de sistemas de emergencia y primeros auxilios.
- Traslado hospitalario y recepción en la IPS.`
      },
      {
        number: 10,
        title: '10. Metodologías Oficiales de Análisis Causal de Raíz',
        content: `El equipo investigador aplicará una o la combinación de las metodologías avaladas por la Resolución 1401 de 2007:

a) Diagrama de Causa y Efecto (Ishikawa / Espina de Pescado): Análisis a través de las 6 M:
   - Mano de Obra: Competencias, fatiga, actos, entrenamiento, aptitud física.
   - Maquinaria y Equipos: Resguardos, paradas de emergencia, desgaste, fallas mecánicas/eléctricas.
   - Métodos: Procedimientos estandarizados (POE), permisos de trabajo, supervisión.
   - Materiales: Estado de materias primas, fichas de datos de seguridad (FDS), herramientas.
   - Medio Ambiente: Iluminación, ruido, orden y aseo, pisos resbalosos, clima.
   - Medición: Calibración de instrumentos, inspecciones preoperacionales.

b) Árbol de Causas: Construcción retrospectiva deductiva partiendo del hecho final lesivo y preguntando sistemáticamente: ¿Qué fue necesario para que esto ocurriera? y ¿Hubo algún otro factor concurrente?

c) Técnica de los 5 Porqués: Profundización iterativa interrogando las causas inmediatas hasta arribar a las causas básicas del sistema de gestión.`
      },
      {
        number: 11,
        title: '11. Determinación de Causas Inmediatas y Causas Básicas',
        content: `Toda investigación debe categorizar con precisión técnica:

1. Causas Inmediatas:
   - Actos Inseguros / Subestándares: Desviaciones del comportamiento humano (ej. Anular resguardos, operar a velocidad excesiva, no usar EPP reglamentario, omitir procedimientos de bloqueo y etiquetado LOTO).
   - Condiciones Inseguras / Subestándares: Deficiencias físicas o ambientales en el entorno de trabajo (ej. Falta de guardas, herramientas defectuosas, iluminación insuficiente, pisos con desniveles o derrames).

2. Causas Básicas (Origen de raíz):
   - Factores Personales: Capacidad física/mental inadecuada, falta de conocimiento, falta de habilidad, tensión física o psicológica, motivación incorrecta.
   - Factores de Trabajo: Liderazgo y supervisión insuficiente, ingeniería inadecuada, deficiencia en compras y contrataciones, mantenimiento deficiente, normas y procedimientos inexistentes o confusos, uso y desgaste normal o anormal.`
      },
      {
        number: 12,
        title: '12. Formulación del Plan de Acción y Medidas Jerarquizadas',
        content: `Para cada causa básica e inmediata identificada, el equipo investigador formulará medidas de control de aplicación obligatoria conforme a la jerarquía de controles del Decreto 1072 Art. 2.2.4.6.24:

1. Eliminación: Suprimir el peligro o la fuente energética.
2. Sustitución: Reemplazar por materiales, voltajes o procesos de menor riesgo.
3. Controles de Ingeniería: Guardas interbloqueadas, cortinas de luz, extracción localizada, rediseño de planos de trabajo.
4. Controles Administrativos: Procedimientos de trabajo seguro, señalización, rotación, permisos especiales, entrenamiento.
5. Elementos de Protección Personal (EPP): Dotación específica certificada (ANSI/CE/NIOSH).

Cada medida debe contar con descripción clara, responsable nominal, presupuesto asignado y fecha límite improrrogable.`
      },
      {
        number: 13,
        title: '13. Vinculación Obligatoria a la Matriz Central de ACPM',
        content: `En concordancia con el Decreto 1072 de 2015 Art. 2.2.4.6.33 y Art. 2.2.4.6.34:
1. Toda investigación de accidente o incidente de trabajo genera automáticamente una Acción Correctiva o Preventiva (ACPM) en el módulo central de acciones de la plataforma AGAE.
2. El código único de ACPM (ej. ACPM-INV-2026-001) quedará vinculado de forma bidireccional al expediente del evento.
3. El estado de la investigación permanecerá "En Implementación" hasta que todas las acciones del plan hayan sido verificadas en sitio en cuanto a su eficacia preventiva.`
      },
      {
        number: 14,
        title: '14. Remisión Oficial a la ARL y Ministerio del Trabajo',
        content: `1. En accidentes graves y mortales, el informe final de investigación junto con sus anexos fotográficos, testimonios y matriz de causas será remitido por vía oficial (plataforma digital ARL y radicado ante la Dirección Territorial del Ministerio del Trabajo) dentro de los quince (15) días calendario siguientes al siniestro (Res. 1401/07 Art. 14).
2. La empresa archivará la constancia de radicación y acuse técnico emitido por la ARL.
3. En caso de recomendaciones u objeciones emitidas por la ARL, la empresa dispondrá de diez (10) días hábiles para subsanar los requerimientos y remitir el ajuste formal.`
      },
      {
        number: 15,
        title: '15. Lecciones Aprendidas y Divulgación al Personal',
        content: `1. Dentro de los diez (10) días hábiles posteriores al cierre de la investigación, el Líder de SST elaborará la ficha de "Lección Aprendida" (formato gráfico de 1 página con descripción del suceso, causas y qué debemos hacer para que no vuelva a ocurrir, omitiendo datos de identidad del accidentado).
2. La lección aprendida será socializada en:
   - Charlas de 5 minutos antes del inicio de turno con las áreas operativas afines.
   - Publicación en carteleras físicas y cartelera digital de la app móvil.
   - Revisión en la sesión mensual ordinaria del COPASST.`
      },
      {
        number: 16,
        title: '16. Registro Estadístico Mensual y Fórmulas de Indicadores (Res. 0312 Art. 30)',
        content: `La empresa consolidará mensualmente el registro estadístico de accidentalidad y enfermedad laboral, calculando los indicadores mínimos obligatorios:

1. Índice de Frecuencia de Accidentes de Trabajo (IF):
   IF = (Número de AT en el mes / Horas Hombre Trabajadas HHT) * 240,000

2. Índice de Severidad de Accidentes de Trabajo (IS):
   IS = (Número de días de incapacidad perdidos y cargados en el mes / HHT) * 240,000

3. Índice de Lesiones Incapacitantes (ILI):
   ILI = (IF * IS) / 1,000

4. Tasa de Mortalidad por Accidentes de Trabajo:
   Tasa = (Número de AT mortales en el año / Promedio de trabajadores en el año) * 100,000

5. Proporción de Prevalencia e Incidencia de Enfermedad Laboral.`
      },
      {
        number: 17,
        title: '17. Verificación de Eficacia y Cierre Técnico del Caso',
        content: `1. Treinta (30) a sesenta (60) días calendario después de la implementación de las medidas de control, el equipo investigador realizará una inspección de comprobación en el puesto de trabajo.
2. Si las medidas implementadas eliminaron o controlaron el peligro sin generar nuevos riesgos colaterales, se suscribirá el acta de Cierre Técnico de Eficacia.
3. Si se identifican fallas en los controles o persistencia de actos subestándares, se reabrirá la ACPM para ajustes técnicos inmediatos.`
      },
      {
        number: 18,
        title: '18. Archivo, Custodia y Retención a Veinte (20) Años',
        content: `Conforme al Artículo 2.2.4.6.13 Numeral 1 del Decreto 1072 de 2015:
1. Todos los expedientes de investigación de incidentes, accidentes de trabajo y enfermedades laborales, junto con sus reportes FURAT/FUREL, análisis causales, pruebas fotográficas, conceptos médicos de reintegro y actas de verificación, deberán ser conservados y custodiados por el empleador por un período mínimo de VEINTE (20) AÑOS, contados a partir de la fecha de ocurrencia del evento.
2. Los expedientes se archivan en el Repositorio Digital SG-SST (Bóveda Segura en la Nube con hash de inmutabilidad y respaldos cifrados), garantizando su integridad para inspecciones de las autoridades judiciales, del Ministerio del Trabajo y de los organismos de control.`
      }
    ]
  }
};
