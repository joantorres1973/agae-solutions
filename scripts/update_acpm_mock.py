# scripts/update_acpm_mock.py
import json

actions_code = '''export const initialAcpmActions: AcpmAction[] = [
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
        type: 'IMAGE',
        category: 'EFICACIA',
        url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=600',
        uploadedAt: '2024-11-18 15:45',
        uploadedBy: 'Ing. Marcela Rincón',
        fileSize: '1.8 MB',
        tags: ['Piso', 'Cocina', 'Eficacia', 'Locativo']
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
        type: 'DOCUMENT',
        category: 'EFICACIA',
        url: '#',
        uploadedAt: '2026-04-01 10:00',
        uploadedBy: 'J. Torres',
        fileSize: '450 KB',
        tags: ['ISO', 'Auditoría', 'Eficacia']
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
];'''

with open('src/lib/mock-data.ts', 'r', encoding='utf-8') as f:
    full = f.read()

start_marker = 'export const initialAcpmActions: AcpmAction[] = ['
end_marker = 'export const initialTasks: Task[] = ['

start_pos = full.find(start_marker)
end_pos = full.find(end_marker)

if start_pos == -1 or end_pos == -1:
    print('Error: markers not found')
    exit(1)

new_full = full[:start_pos] + actions_code + '\n\n' + full[end_pos:]

with open('src/lib/mock-data.ts', 'w', encoding='utf-8') as f:
    f.write(new_full)

print('Updated initialAcpmActions in src/lib/mock-data.ts successfully')
