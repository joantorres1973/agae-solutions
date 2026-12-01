// src/lib/inspections-library-mock.ts
// Biblioteca oficial de plantillas e inspecciones de seguridad de AGAE SOLUTIONS
// Independiente del módulo de Activos

import {
  InspectionTemplate,
  InspectionRecord,
  InspectionTemplateCategory
} from '@/types/inspections';

export const INITIAL_INSPECTION_TEMPLATES: InspectionTemplate[] = [
  // 1. Inspección general de seguridad (28 criterios)
  {
    id: 'tpl-general-01',
    code: 'PLANT-INS-001',
    name: 'Inspección general de seguridad',
    category: 'SEGURIDAD_GENERAL',
    system: 'SST',
    description: 'Orden y aseo, señalización, iluminación, pasillos, salidas de emergencia y condiciones generales de planta.',
    iconName: 'Building2',
    version: 'v1.4',
    criteriaCount: 28,
    defaultPeriodicity: 'MENSUAL',
    defaultResponsible: 'Líder SST / COPASST',
    createdAt: '2026-01-10',
    updatedAt: '2026-03-01',
    sections: [
      {
        name: '1. Orden y aseo (5S)',
        criteria: [
          {
            id: 'c-gen-101',
            section: '1. Orden y aseo (5S)',
            code: '1.1',
            question: 'Los pasillos y zonas de tránsito se encuentran libres de obstáculos, cajas o materiales.',
            helpText: 'Verificar ancho mínimo libre de 1.20 metros sin tropiezos.',
            criticality: 'ALTO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-gen-102',
            section: '1. Orden y aseo (5S)',
            code: '1.2',
            question: 'Los pisos se encuentran secos, limpios, sin charcos de agua, aceite o residuos resbaladizos.',
            criticality: 'ALTO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-gen-103',
            section: '1. Orden y aseo (5S)',
            code: '1.3',
            question: 'Demarcación perimetral de áreas operativas, almacenamiento y tránsito peatonal en buen estado.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-104',
            section: '1. Orden y aseo (5S)',
            code: '1.4',
            question: 'Herramientas y materiales de trabajo organizados en sus respectivos soportes o cajas asignadas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-105',
            section: '1. Orden y aseo (5S)',
            code: '1.5',
            question: 'Puntos ecológicos y canecas de residuos debidamente rotuladas, con bolsa plástica y sin rebosar.',
            criticality: 'BAJO',
            required: true
          },
          {
            id: 'c-gen-106',
            section: '1. Orden y aseo (5S)',
            code: '1.6',
            question: 'Mesas de trabajo y escritorios libres de acumulación innecesaria de papeles o desechos.',
            criticality: 'BAJO',
            required: false
          }
        ]
      },
      {
        name: '2. Señalización y avisos de seguridad',
        criteria: [
          {
            id: 'c-gen-201',
            section: '2. Señalización y avisos de seguridad',
            code: '2.1',
            question: 'Señales de advertencia de peligros (químico, eléctrico, atrapamiento) visibles y legibles.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-202',
            section: '2. Señalización y avisos de seguridad',
            code: '2.2',
            question: 'Avisos obligatorios de uso de EPP instalados en los accesos de las áreas de riesgo.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-203',
            section: '2. Señalización y avisos de seguridad',
            code: '2.3',
            question: 'Demarcación y rotulación de tableros eléctricos, extintores y camillas despejada.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-204',
            section: '2. Señalización y avisos de seguridad',
            code: '2.4',
            question: 'Avisos de prohibición (no fumar, no ingresar sin autorización) en áreas correspondientes.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-205',
            section: '2. Señalización y avisos de seguridad',
            code: '2.5',
            question: 'Directorio de emergencias con líneas de ARL, bomberos y centros asistenciales actualizado.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '3. Iluminación y ventilación',
        criteria: [
          {
            id: 'c-gen-301',
            section: '3. Iluminación y ventilación',
            code: '3.1',
            question: 'Todas las luminarias del área funcionan correctamente sin parpadeos ni tubos fundidos.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-302',
            section: '3. Iluminación y ventilación',
            code: '3.2',
            question: 'Nivel lumínico suficiente sobre los planos de trabajo sin provocar sombras molestas o reflejos.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-303',
            section: '3. Iluminación y ventilación',
            code: '3.3',
            question: 'Lámparas de emergencia autónomas conectadas, con led de carga activo y probadas.',
            criticality: 'ALTO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-gen-304',
            section: '3. Iluminación y ventilación',
            code: '3.4',
            question: 'Ventilación natural o mecánica adecuada sin acumulación de calor excesivo ni olores irritantes.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-305',
            section: '3. Iluminación y ventilación',
            code: '3.5',
            question: 'Ventiladores o extractores cuentan con rejilla protectora para evitar contacto accidental.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '4. Rutas y salidas de emergencia',
        criteria: [
          {
            id: 'c-gen-401',
            section: '4. Rutas y salidas de emergencia',
            code: '4.1',
            question: 'Puertas de salida de emergencia destrabadas y sin candados durante la jornada de trabajo.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-gen-402',
            section: '4. Rutas y salidas de emergencia',
            code: '4.2',
            question: 'Barras antipánico operan con suave presión y abren en el sentido de la evacuación.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-gen-403',
            section: '4. Rutas y salidas de emergencia',
            code: '4.3',
            question: 'Flechas y señalización de evacuación fotoluminiscente continua hasta la salida exterior.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-404',
            section: '4. Rutas y salidas de emergencia',
            code: '4.4',
            question: 'Escaleras de evacuación cuentan con pasamanos firme y cintas antideslizantes en cada peldaño.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-405',
            section: '4. Rutas y salidas de emergencia',
            code: '4.5',
            question: 'Punto de encuentro exterior libre de vehículos parqueados u objetos que limiten la congregación.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '5. Estructura locativa y techos',
        criteria: [
          {
            id: 'c-gen-501',
            section: '5. Estructura locativa y techos',
            code: '5.1',
            question: 'Paredes y columnas sin grietas estructurales, desprendimientos de mampostería o humedad severa.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-502',
            section: '5. Estructura locativa y techos',
            code: '5.2',
            question: 'Tejas y cubiertas sin goteras visibles, fisuras ni láminas sueltas propensas a caída.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-gen-503',
            section: '5. Estructura locativa y techos',
            code: '5.3',
            question: 'Cielo raso completo sin paneles faltantes ni cables descolgados.',
            criticality: 'MEDIO',
            required: false
          },
          {
            id: 'c-gen-504',
            section: '5. Estructura locativa y techos',
            code: '5.4',
            question: 'Ventanas y vidrios con película de seguridad contra esquirlas o en material templado.',
            criticality: 'MEDIO',
            required: false
          },
          {
            id: 'c-gen-505',
            section: '5. Estructura locativa y techos',
            code: '5.5',
            question: 'Drenajes y rejillas de piso firmes, sin roturas y con tapa enrasada al nivel del suelo.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-506',
            section: '5. Estructura locativa y techos',
            code: '5.6',
            question: 'Comportamiento del personal acorde a protocolos de seguridad y uso de EPP verificado.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-gen-507',
            section: '5. Estructura locativa y techos',
            code: '5.7',
            question: 'Botiquín y camilla de emergencias del área accesibles y con dotación completa.',
            criticality: 'ALTO',
            required: true
          }
        ]
      }
    ]
  },

  // 2. Extintores y equipos de emergencia (22 criterios)
  {
    id: 'tpl-extintores-02',
    code: 'PLANT-INS-002',
    name: 'Extintores y equipos de emergencia',
    category: 'EQUIPOS_EMERGENCIA',
    system: 'SST',
    description: 'Estado, manómetro, señalización, accesibilidad, precintos y vigencia de recarga de extintores y gabinetes.',
    iconName: 'Flame',
    version: 'v2.1',
    criteriaCount: 22,
    defaultPeriodicity: 'MENSUAL',
    defaultResponsible: 'Brigada de Emergencias / SST',
    createdAt: '2026-01-15',
    updatedAt: '2026-02-28',
    sections: [
      {
        name: '1. Ubicación y accesibilidad',
        criteria: [
          {
            id: 'c-ext-101',
            section: '1. Ubicación y accesibilidad',
            code: '1.1',
            question: 'El extintor se encuentra en su puesto asignado según el plano de emergencia.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-ext-102',
            section: '1. Ubicación y accesibilidad',
            code: '1.2',
            question: 'Área frente al extintor completamente despejada en un radio mínimo de 1 metro.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-ext-103',
            section: '1. Ubicación y accesibilidad',
            code: '1.3',
            question: 'Altura de montaje adecuada (entre 1.10 m y 1.50 m del suelo a la manija).',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-ext-104',
            section: '1. Ubicación y accesibilidad',
            code: '1.4',
            question: 'Soporte de pared o pedestal firme y capaz de soportar el peso del cilindro.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '2. Estado físico y mecánico del extintor',
        criteria: [
          {
            id: 'c-ext-201',
            section: '2. Estado físico y mecánico del extintor',
            code: '2.1',
            question: 'Cilindro sin corrosión, abolladuras, fisuras ni pérdida severa de pintura.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-ext-202',
            section: '2. Estado físico y mecánico del extintor',
            code: '2.2',
            question: 'Manómetro con aguja indicadora dentro de la zona verde de presión operativa.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-ext-203',
            section: '2. Estado físico y mecánico del extintor',
            code: '2.3',
            question: 'Pasador metálico de seguridad colocado e inmovilizado con precinto plástico numerado intacto.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-ext-204',
            section: '2. Estado físico y mecánico del extintor',
            code: '2.4',
            question: 'Manguera flexible sin grietas, resequedad, dobleces forzados ni acoples sulfatados.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-ext-205',
            section: '2. Estado físico y mecánico del extintor',
            code: '2.5',
            question: 'Boquilla de descarga o corneta limpia, destapada y sin presencia de insectos o suciedad.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-ext-206',
            section: '2. Estado físico y mecánico del extintor',
            code: '2.6',
            question: 'Gatillo y manija de transporte alineados, sin óxido ni trabas al movimiento manual.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Señalización y vigencia de mantenimiento',
        criteria: [
          {
            id: 'c-ext-301',
            section: '3. Señalización y vigencia de mantenimiento',
            code: '3.1',
            question: 'Señalización fotoluminiscente visible con indicación del tipo de fuego (A, B, C, K).',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-ext-302',
            section: '3. Señalización y vigencia de mantenimiento',
            code: '3.2',
            question: 'Etiqueta de instrucciones de uso en español clara y comprensible.',
            criticality: 'BAJO',
            required: true
          },
          {
            id: 'c-ext-303',
            section: '3. Señalización y vigencia de mantenimiento',
            code: '3.3',
            question: 'Tarjeta de control mensual de inspección diligenciada y firmada.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-ext-304',
            section: '3. Señalización y vigencia de mantenimiento',
            code: '3.4',
            question: 'Anillo de cuello y etiqueta de recarga anual vigente expedida por empresa certificada.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-ext-305',
            section: '3. Señalización y vigencia de mantenimiento',
            code: '3.5',
            question: 'Prueba hidrostática quinquenal dentro de vigencia según grabado en el collarín del cilindro.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '4. Gabinetes contra incendio y complementarios',
        criteria: [
          {
            id: 'c-ext-401',
            section: '4. Gabinetes contra incendio y complementarios',
            code: '4.1',
            question: 'Gabinete con vidrio intacto, llave en caja de rotura rápida y bisagras lubricadas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-ext-402',
            section: '4. Gabinetes contra incendio y complementarios',
            code: '4.2',
            question: 'Manguera plegada en acordeón o canastilla, acoples limpios y válvula siamesa sin fugas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-ext-403',
            section: '4. Gabinetes contra incendio y complementarios',
            code: '4.3',
            question: 'Hacha de pico y llave de acople presentes en el interior del gabinete.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-ext-404',
            section: '4. Gabinetes contra incendio y complementarios',
            code: '4.4',
            question: 'Alarma manual de incendio probada y operativa en el área.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-ext-405',
            section: '4. Gabinetes contra incendio y complementarios',
            code: '4.5',
            question: 'Camilla rígida espinal con arnés de sujeción (araña) y collarín cervical disponibles.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-ext-406',
            section: '4. Gabinetes contra incendio y complementarios',
            code: '4.6',
            question: 'Agente extintor corresponde al tipo de riesgo del área (Solkaflam, CO2, PQS o Agua).',
            criticality: 'CRITICO',
            required: true
          }
        ]
      }
    ]
  },

  // 3. Elementos de protección personal (EPP) (20 criterios)
  {
    id: 'tpl-epp-03',
    code: 'PLANT-INS-003',
    name: 'Elementos de protección personal (EPP)',
    category: 'EPP',
    system: 'SST',
    description: 'Estado, uso, adecuación, limpieza y vida útil de cascos, gafas, respiradores, protectores auditivos y calzado.',
    iconName: 'HardHat',
    version: 'v1.3',
    criteriaCount: 20,
    defaultPeriodicity: 'SEMANAL',
    defaultResponsible: 'Supervisor de Área / SST',
    createdAt: '2026-01-20',
    updatedAt: '2026-03-05',
    sections: [
      {
        name: '1. Protección para la cabeza y facial',
        criteria: [
          {
            id: 'c-epp-101',
            section: '1. Protección para la cabeza y facial',
            code: '1.1',
            question: 'Casco de seguridad tipo I o II según ANSI Z89.1 sin perforaciones, pintura no autorizada ni fisuras.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-102',
            section: '1. Protección para la cabeza y facial',
            code: '1.2',
            question: 'Tafilete y arnés interno con separación mínima de 2.5 cm respecto a la carcasa del casco.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-103',
            section: '1. Protección para la cabeza y facial',
            code: '1.3',
            question: 'Barbuquejo de 3 o 4 puntos de anclaje con mentonera para trabajos en altura o riesgo de caída.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-epp-104',
            section: '1. Protección para la cabeza y facial',
            code: '1.4',
            question: 'Careta de esmerilar o soldar con visor transparente sin rayaduras que distorsionen la visión.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '2. Protección visual y auditiva',
        criteria: [
          {
            id: 'c-epp-201',
            section: '2. Protección visual y auditiva',
            code: '2.1',
            question: 'Gafas de seguridad con protección lateral y certificación ANSI Z87.1 limpias y sin fracturas.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-epp-202',
            section: '2. Protección visual y auditiva',
            code: '2.2',
            question: 'Monogafas herméticas disponibles y en uso durante trasvase o manejo de sustancias químicas.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-epp-203',
            section: '2. Protección visual y auditiva',
            code: '2.3',
            question: 'Protectores auditivos de inserción o copa limpios, con almohadillas en buen estado y sin deformación.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-204',
            section: '2. Protección visual y auditiva',
            code: '2.4',
            question: 'Trabajadores en áreas con Nivel de Ruido >85 dB utilizan doble protección auditiva si aplica.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Protección respiratoria',
        criteria: [
          {
            id: 'c-epp-301',
            section: '3. Protección respiratoria',
            code: '3.1',
            question: 'Respirador de media cara o N95 adecuado para el contaminante (polvos, humos metálicos o vapores).',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-epp-302',
            section: '3. Protección respiratoria',
            code: '3.2',
            question: 'Cartuchos químicos y filtros para partículas vigentes sin saturación ni caducidad excedida.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-epp-303',
            section: '3. Protección respiratoria',
            code: '3.3',
            question: 'Válvulas de inhalación y exhalación flexibles, limpias y sellando herméticamente.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-304',
            section: '3. Protección respiratoria',
            code: '3.4',
            question: 'Almacenamiento de respiradores en bolsa hermética limpia fuera del área de exposición.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '4. Protección manual y corporal',
        criteria: [
          {
            id: 'c-epp-401',
            section: '4. Protección manual y corporal',
            code: '4.1',
            question: 'Guantes de seguridad específicos para el riesgo (nitrilo, vaqueta, anticorte nivel 5, dieléctricos).',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-epp-402',
            section: '4. Protección manual y corporal',
            code: '4.2',
            question: 'Guantes sin rasgaduras, porosidades, desgaste excesivo en palma ni impregnación de químicos.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-403',
            section: '4. Protección manual y corporal',
            code: '4.3',
            question: 'Overoles o ropa de trabajo ajustada al cuerpo sin mangas sueltas que generen riesgo de atrapamiento.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-404',
            section: '4. Protección manual y corporal',
            code: '4.4',
            question: 'Dotación de ropa con cintas reflectivas en operarios de áreas de tránsito vehicular o nocturnas.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '5. Calzado y alturas',
        criteria: [
          {
            id: 'c-epp-501',
            section: '5. Calzado y alturas',
            code: '5.1',
            question: 'Botas de seguridad con puntera protectora (acero o composite) y suela con labrado antideslizante.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-epp-502',
            section: '5. Calzado y alturas',
            code: '5.2',
            question: 'Calzado dieléctrico sin clavos metálicos en áreas con exposición a tensión eléctrica.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-epp-503',
            section: '5. Calzado y alturas',
            code: '5.3',
            question: 'Arnés de cuerpo entero para alturas con costuras íntegras, argollas sin óxido y fecha vigente.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-epp-504',
            section: '5. Calzado y alturas',
            code: '5.4',
            question: 'Registro de entrega firmado por el trabajador y matriz de EPP actualizada para el cargo.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      }
    ]
  },

  // 4. Instalaciones eléctricas (25 criterios)
  {
    id: 'tpl-electricas-04',
    code: 'PLANT-INS-004',
    name: 'Instalaciones eléctricas (RETIE)',
    category: 'ELECTRICAS',
    system: 'SST',
    description: 'Tableros, cables, tomacorrientes, protecciones termomagnéticas y puesta a tierra según RETIE.',
    iconName: 'Zap',
    version: 'v1.2',
    criteriaCount: 25,
    defaultPeriodicity: 'TRIMESTRAL',
    defaultResponsible: 'Técnico Electricista / SST',
    createdAt: '2026-01-25',
    updatedAt: '2026-03-02',
    sections: [
      {
        name: '1. Tableros de distribución eléctrica',
        criteria: [
          {
            id: 'c-elec-101',
            section: '1. Tableros de distribución eléctrica',
            code: '1.1',
            question: 'Tablero cerrado con chapa o cerradura con acceso restringido a personal calificado.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-elec-102',
            section: '1. Tableros de distribución eléctrica',
            code: '1.2',
            question: 'Aviso de peligro "Riesgo Eléctrico - Alta Tensión" fijado en la puerta exterior.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-elec-103',
            section: '1. Tableros de distribución eléctrica',
            code: '1.3',
            question: 'Tapa interna (mandil) instalada sin dejar barras vivas ni terminales al descubierto.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-elec-104',
            section: '1. Tableros de distribución eléctrica',
            code: '1.4',
            question: 'Directorio de circuitos rotulado indicando con precisión la carga que controla cada interruptor.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-elec-105',
            section: '1. Tableros de distribución eléctrica',
            code: '1.5',
            question: 'Interruptores termomagnéticos (breakers) libres de carbonización o sobrecalentamiento.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-106',
            section: '1. Tableros de distribución eléctrica',
            code: '1.6',
            question: 'Área libre mínima de 1 metro frente al tablero sin almacenamiento de mercancías.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '2. Puesta a tierra y protección diferencial',
        criteria: [
          {
            id: 'c-elec-201',
            section: '2. Puesta a tierra y protección diferencial',
            code: '2.1',
            question: 'Barraje de tierra conectado firmemente a electrodo de puesta a tierra con medición vigente.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-202',
            section: '2. Puesta a tierra y protección diferencial',
            code: '2.2',
            question: 'Estructuras metálicas de maquinaria conectadas a la malla equipotencial.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-elec-203',
            section: '2. Puesta a tierra y protección diferencial',
            code: '2.3',
            question: 'Interruptores diferenciales (GFCI) en tomas cercanas a fuentes de agua o intemperie.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-204',
            section: '2. Puesta a tierra y protección diferencial',
            code: '2.4',
            question: 'Prueba de botón "Test" en dispositivos GFCI dispara y corta la energía instantáneamente.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Cableado, canalizaciones y tomacorrientes',
        criteria: [
          {
            id: 'c-elec-301',
            section: '3. Cableado, canalizaciones y tomacorrientes',
            code: '3.1',
            question: 'Conductores alojados en tubería EMT, coraza metálica o canaleta cerrada sin cables sueltos.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-elec-302',
            section: '3. Cableado, canalizaciones y tomacorrientes',
            code: '3.2',
            question: 'Ausencia total de empalmes con cinta aislante fuera de cajas de paso.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-elec-303',
            section: '3. Cableado, canalizaciones y tomacorrientes',
            code: '3.3',
            question: 'Cajas de paso con sus respectivas tapas metálicas o plásticas atornilladas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-elec-304',
            section: '3. Cableado, canalizaciones y tomacorrientes',
            code: '3.4',
            question: 'Tomacorrientes con placa frontal firme, sin quemaduras ni holgura en las clavijas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-elec-305',
            section: '3. Cableado, canalizaciones y tomacorrientes',
            code: '3.5',
            question: 'Tomacorrientes regulados (naranja) y no regulados (blancos) identificados correctamente.',
            criticality: 'BAJO',
            required: false
          },
          {
            id: 'c-elec-306',
            section: '3. Cableado, canalizaciones y tomacorrientes',
            code: '3.6',
            question: 'No se observan extensiones improvisadas o sobrecarga de multicontactos en cascada.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '4. Subestación, transformadores y motogeneradores',
        criteria: [
          {
            id: 'c-elec-401',
            section: '4. Subestación, transformadores y motogeneradores',
            code: '4.1',
            question: 'Subestación eléctrica en recinto cerrado con ventilación y tapete dieléctrico certificado.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-402',
            section: '4. Subestación, transformadores y motogeneradores',
            code: '4.2',
            question: 'Transformador sin fugas de aceite dieléctrico en bornes ni ruidos de arco.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-403',
            section: '4. Subestación, transformadores y motogeneradores',
            code: '4.3',
            question: 'Planta de emergencia (motogenerador) con combustible, batería cargada y prueba semanal.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-elec-404',
            section: '4. Subestación, transformadores y motogeneradores',
            code: '4.4',
            question: 'Extintor de CO2 o agente limpio ubicado al ingreso exterior de la subestación.',
            criticality: 'CRITICO',
            required: true
          }
        ]
      },
      {
        name: '5. Procedimientos de Bloqueo y Etiquetado (LOTO)',
        criteria: [
          {
            id: 'c-elec-501',
            section: '5. Procedimientos de Bloqueo y Etiquetado (LOTO)',
            code: '5.1',
            question: 'Kit de candados, tarjetas de peligro y aldabas LOTO disponible para intervención.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-502',
            section: '5. Procedimientos de Bloqueo y Etiquetado (LOTO)',
            code: '5.2',
            question: 'Procedimiento de corte, bloqueo, verificación de ausencia de tensión aplicado en mantenimientos.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-503',
            section: '5. Procedimientos de Bloqueo y Etiquetado (LOTO)',
            code: '5.3',
            question: 'Elementos de protección dieléctricos (careta para arco eléctrico, guantes de clase adecuada).',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-elec-504',
            section: '5. Procedimientos de Bloqueo y Etiquetado (LOTO)',
            code: '5.4',
            question: 'Personal electricista cuenta con tarjeta profesional CONTE o matricula vigente.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-elec-505',
            section: '5. Procedimientos de Bloqueo y Etiquetado (LOTO)',
            code: '5.5',
            question: 'Termografía infrarroja periódica de tableros ejecutada y con informe al día.',
            criticality: 'MEDIO',
            required: false
          }
        ]
      }
    ]
  },

  // 5. Máquinas, herramientas y equipos (27 criterios)
  {
    id: 'tpl-maquinas-05',
    code: 'PLANT-INS-005',
    name: 'Máquinas, herramientas y equipos',
    category: 'MAQUINAS_HERRAMIENTAS',
    system: 'SST',
    description: 'Guardas de seguridad, microswitches, paradas de emergencia, estado mecánico y mantenimiento preventivo.',
    iconName: 'Wrench',
    version: 'v1.5',
    criteriaCount: 27,
    defaultPeriodicity: 'BIMESTRAL',
    defaultResponsible: 'Líder de Mantenimiento / SST',
    createdAt: '2026-01-28',
    updatedAt: '2026-03-08',
    sections: [
      {
        name: '1. Guardas y resguardos de protección mecánica',
        criteria: [
          {
            id: 'c-maq-101',
            section: '1. Guardas y resguardos de protección mecánica',
            code: '1.1',
            question: 'Transmisiones por poleas, correas, cadenas y engranajes protegidas con guardas metálicas.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-maq-102',
            section: '1. Guardas y resguardos de protección mecánica',
            code: '1.2',
            question: 'Guardas fijadas firmemente sin vibraciones excesivas ni tornillos faltantes.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-103',
            section: '1. Guardas y resguardos de protección mecánica',
            code: '1.3',
            question: 'Guardas móviles con enclavamiento (microswitch de seguridad) que detiene la máquina al abrirse.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-104',
            section: '1. Guardas y resguardos de protección mecánica',
            code: '1.4',
            question: 'Puntos de operación con barreras fotoeléctricas, cortinas de luz o mandos a dos manos operativos.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-105',
            section: '1. Guardas y resguardos de protección mecánica',
            code: '1.5',
            question: 'Espacio de trabajo alrededor de la máquina despejado, iluminado y sin desniveles.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '2. Paradas de emergencia y dispositivos de control',
        criteria: [
          {
            id: 'c-maq-201',
            section: '2. Paradas de emergencia y dispositivos de control',
            code: '2.1',
            question: 'Botón de parada de emergencia tipo hongo rojo con fondo amarillo visible y sin obstrucción.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-202',
            section: '2. Paradas de emergencia y dispositivos de control',
            code: '2.2',
            question: 'La parada de emergencia desconecta inmediatamente la fuerza motriz y requiere rearme manual.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-203',
            section: '2. Paradas de emergencia y dispositivos de control',
            code: '2.3',
            question: 'Cables tensores de parada de emergencia en transportadores de banda operativos en toda su longitud.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-204',
            section: '2. Paradas de emergencia y dispositivos de control',
            code: '2.4',
            question: 'Botoneras de mando de marcha y paro identificadas en español con código de color.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-maq-205',
            section: '2. Paradas de emergencia y dispositivos de control',
            code: '2.5',
            question: 'Dispositivos de seguridad no presentan puentes provisionales ni bypass no autorizados.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          }
        ]
      },
      {
        name: '3. Herramientas manuales de impacto y corte',
        criteria: [
          {
            id: 'c-maq-301',
            section: '3. Herramientas manuales de impacto y corte',
            code: '3.1',
            question: 'Martillos, macetas y cinceles sin cabezas deformadas ("cabeza de hongo") ni rebabas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-302',
            section: '3. Herramientas manuales de impacto y corte',
            code: '3.2',
            question: 'Mangos de madera sin astillas, fisuras ni holgura respecto a la cabeza metálica.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-303',
            section: '3. Herramientas manuales de impacto y corte',
            code: '3.3',
            question: 'Llaves de apriete (fijas, boca fija y estrella) sin bocas abiertas ni deformadas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-maq-304',
            section: '3. Herramientas manuales de impacto y corte',
            code: '3.4',
            question: 'Bisturís o cuchillas de corte con mecanismo retráctil automático.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-305',
            section: '3. Herramientas manuales de impacto y corte',
            code: '3.5',
            question: 'Alicates, pinzas y destornilladores con empuñaduras aisladas sin cortes.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '4. Herramientas eléctricas portátiles y esmeriles',
        criteria: [
          {
            id: 'c-maq-401',
            section: '4. Herramientas eléctricas portátiles y esmeriles',
            code: '4.1',
            question: 'Esmeril angular (pulidora) cuenta con guarda de protección y mango lateral instalados.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-maq-402',
            section: '4. Herramientas eléctricas portátiles y esmeriles',
            code: '4.2',
            question: 'Discos abrasivos acordes a las RPM de la máquina, sin fisuras ni vencimiento excedido.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-403',
            section: '4. Herramientas eléctricas portátiles y esmeriles',
            code: '4.3',
            question: 'Esmeril de banco con pantallas de policarbonato y soporte de apoyo a menos de 3 mm del disco.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-404',
            section: '4. Herramientas eléctricas portátiles y esmeriles',
            code: '4.4',
            question: 'Taladros y sierras circulares con gatillo de seguridad y sin botón de bloqueo en marcha continua.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-405',
            section: '4. Herramientas eléctricas portátiles y esmeriles',
            code: '4.5',
            question: 'Cables de alimentación con doble aislamiento sin parches de cinta ni clavijas rotas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-406',
            section: '4. Herramientas eléctricas portátiles y esmeriles',
            code: '4.6',
            question: 'Inspección periódica identificada con código de color del mes vigente.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
        criteria: [
          {
            id: 'c-maq-501',
            section: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
            code: '5.1',
            question: 'Mangueras de aire comprimido con seguros antilatigazo (guayas de seguridad) en empalmes.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-maq-502',
            section: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
            code: '5.2',
            question: 'Pistolas de soplado con boquilla de seguridad que limita la presión a <30 PSI.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-503',
            section: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
            code: '5.3',
            question: 'Sistemas hidráulicos libres de fugas en cilindros, mangueras y válvulas de alivio.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-504',
            section: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
            code: '5.4',
            question: 'Hoja de vida técnica y registro de mantenimiento preventivo al día.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-maq-505',
            section: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
            code: '5.5',
            question: 'Operadores cuentan con inducción específica y autorización escrita para operar la máquina.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-maq-506',
            section: '5. Mantenimiento y sistemas neumáticos / hidráulicos',
            code: '5.6',
            question: 'Manual de operación y procedimiento de trabajo seguro (PTS) disponible en el puesto.',
            criticality: 'BAJO',
            required: false
          }
        ]
      }
    ]
  },

  // 6. Puestos de trabajo y ergonomía (18 criterios)
  {
    id: 'tpl-ergonomia-06',
    code: 'PLANT-INS-006',
    name: 'Puestos de trabajo y ergonomía',
    category: 'ERGONOMIA',
    system: 'SST',
    description: 'Condiciones ergonómicas en oficinas, estaciones de computo y áreas operativas con manipulación de cargas.',
    iconName: 'Monitor',
    version: 'v1.1',
    criteriaCount: 18,
    defaultPeriodicity: 'TRIMESTRAL',
    defaultResponsible: 'Fisioterapeuta / SST',
    createdAt: '2026-02-01',
    updatedAt: '2026-03-04',
    sections: [
      {
        name: '1. Silla y plano de asiento',
        criteria: [
          {
            id: 'c-erg-101',
            section: '1. Silla y plano de asiento',
            code: '1.1',
            question: 'Silla ergonómica graduable en altura mediante pistón neumático funcional.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-102',
            section: '1. Silla y plano de asiento',
            code: '1.2',
            question: 'Espaldar con soporte lumbar regulable que brinda apoyo completo a la columna.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-103',
            section: '1. Silla y plano de asiento',
            code: '1.3',
            question: 'Borde anterior del asiento redondeado para no generar presión en el hueco poplíteo.',
            criticality: 'BAJO',
            required: true
          },
          {
            id: 'c-erg-104',
            section: '1. Silla y plano de asiento',
            code: '1.4',
            question: 'Base de 5 ruedas firmes y rodamiento suave adecuado al tipo de piso.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-105',
            section: '1. Silla y plano de asiento',
            code: '1.5',
            question: 'Apoyabrazos graduables que no impiden acercar la silla al plano de trabajo.',
            criticality: 'BAJO',
            required: false
          }
        ]
      },
      {
        name: '2. Plano de trabajo y pantalla de visualización',
        criteria: [
          {
            id: 'c-erg-201',
            section: '2. Plano de trabajo y pantalla de visualización',
            code: '2.1',
            question: 'Borde superior de la pantalla alineado al nivel horizontal de los ojos del usuario.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-202',
            section: '2. Plano de trabajo y pantalla de visualización',
            code: '2.2',
            question: 'Distancia visual a la pantalla entre 50 y 70 centímetros.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-203',
            section: '2. Plano de trabajo y pantalla de visualización',
            code: '2.3',
            question: 'Espacio bajo el escritorio despejado sin cajas que limiten el movimiento de piernas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-204',
            section: '2. Plano de trabajo y pantalla de visualización',
            code: '2.4',
            question: 'Reposapiés regulable disponible en trabajadores que no apoyan firmemente los pies al suelo.',
            criticality: 'MEDIO',
            required: false
          },
          {
            id: 'c-erg-205',
            section: '2. Plano de trabajo y pantalla de visualización',
            code: '2.5',
            question: 'Teclado y mouse ubicados a la misma altura, permitiendo antebrazos apoyados en ángulo de 90°.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '3. Manipulación manual de cargas y pausas activas',
        criteria: [
          {
            id: 'c-erg-301',
            section: '3. Manipulación manual de cargas y pausas activas',
            code: '3.1',
            question: 'Cargas superiores a 25 kg en hombres y 12.5 kg en mujeres cuentan con ayuda mecánica o entre dos.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-erg-302',
            section: '3. Manipulación manual de cargas y pausas activas',
            code: '3.2',
            question: 'Carretillas, zorras y transpaletas en buen estado con ruedas lubricadas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-erg-303',
            section: '3. Manipulación manual de cargas y pausas activas',
            code: '3.3',
            question: 'Trabajadores aplican técnica segura de levantamiento flexionando rodillas con espalda recta.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-erg-304',
            section: '3. Manipulación manual de cargas y pausas activas',
            code: '3.4',
            question: 'Programa de pausas activas institucionalizado y ejecutado dos veces por jornada.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '4. Confort ambiental en el puesto',
        criteria: [
          {
            id: 'c-erg-401',
            section: '4. Confort ambiental en el puesto',
            code: '4.1',
            question: 'Luz ambiental suficiente sin reflejos directos sobre la pantalla de computador.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-erg-402',
            section: '4. Confort ambiental en el puesto',
            code: '4.2',
            question: 'Temperatura agradable (entre 20°C y 24°C en oficinas) sin corrientes bruscas de aire.',
            criticality: 'BAJO',
            required: false
          },
          {
            id: 'c-erg-403',
            section: '4. Confort ambiental en el puesto',
            code: '4.3',
            question: 'Nivel sonoro permite mantener una conversación normal sin levantar la voz.',
            criticality: 'MEDIO',
            required: false
          },
          {
            id: 'c-erg-404',
            section: '4. Confort ambiental en el puesto',
            code: '4.4',
            question: 'Soporte para documentos o atril disponible en puestos con digitación intensa.',
            criticality: 'BAJO',
            required: false
          }
        ]
      }
    ]
  },

  // 7. Almacenamiento seguro y bodegas (22 criterios)
  {
    id: 'tpl-almacenamiento-07',
    code: 'PLANT-INS-007',
    name: 'Almacenamiento seguro y bodegas',
    category: 'ALMACENAMIENTO',
    system: 'SST',
    description: 'Estanterías industriales, capacidad de carga, apilamiento, pasillos y circulación de montacargas.',
    iconName: 'Boxes',
    version: 'v1.2',
    criteriaCount: 22,
    defaultPeriodicity: 'MENSUAL',
    defaultResponsible: 'Jefe de Bodega / SST',
    createdAt: '2026-02-05',
    updatedAt: '2026-03-01',
    sections: [
      {
        name: '1. Integridad estructural de estanterías',
        criteria: [
          {
            id: 'c-alm-101',
            section: '1. Integridad estructural de estanterías',
            code: '1.1',
            question: 'Parales y largueros de estanterías sin deformaciones, golpes o torceduras visibles.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-alm-102',
            section: '1. Integridad estructural de estanterías',
            code: '1.2',
            question: 'Pies de las estanterías anclados con pernos al suelo y con protectores de columna instalados.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-alm-103',
            section: '1. Integridad estructural de estanterías',
            code: '1.3',
            question: 'Placas visibles con indicación de carga máxima admisible por nivel y por módulo.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-104',
            section: '1. Integridad estructural de estanterías',
            code: '1.4',
            question: 'Pasadores de seguridad colocados en la unión entre largueros y parales.',
            criticality: 'CRITICO',
            required: true
          }
        ]
      },
      {
        name: '2. Apilamiento y estibado de materiales',
        criteria: [
          {
            id: 'c-alm-201',
            section: '2. Apilamiento y estibado de materiales',
            code: '2.1',
            question: 'Estibas de madera o plástico en buen estado, sin tablas rotas ni clavos salientes.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-202',
            section: '2. Apilamiento y estibado de materiales',
            code: '2.2',
            question: 'Carga paletizada asegurada con vinipel (stretch film) o zuncho sin riesgo de desmorone.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-203',
            section: '2. Apilamiento y estibado de materiales',
            code: '2.3',
            question: 'Altura de apilamiento respeta relación de estabilidad (máximo 3 veces la base).',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-204',
            section: '2. Apilamiento y estibado de materiales',
            code: '2.4',
            question: 'Distancia mínima de 50 cm entre la parte superior de la carga y el rociador o lámpara de techo.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Pasillos de tránsito y señalización',
        criteria: [
          {
            id: 'c-alm-301',
            section: '3. Pasillos de tránsito y señalización',
            code: '3.1',
            question: 'Pasillos de montacargas con ancho suficiente (ancho del equipo + 1 metro).',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-302',
            section: '3. Pasillos de tránsito y señalización',
            code: '3.2',
            question: 'Líneas de demarcación amarillas claras que separan peatones de montacargas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-303',
            section: '3. Pasillos de tránsito y señalización',
            code: '3.3',
            question: 'Espejos convexos instalados en esquinas y cruces ciegos de la bodega.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-304',
            section: '3. Pasillos de tránsito y señalización',
            code: '3.4',
            question: 'Límites de velocidad señalizados en áreas interiores (máximo 10 km/h).',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '4. Seguridad en muelles y escaleras',
        criteria: [
          {
            id: 'c-alm-401',
            section: '4. Seguridad en muelles y escaleras',
            code: '4.1',
            question: 'Muelles de carga con barandas de protección o cadenas cuando no hay camión atracado.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-alm-402',
            section: '4. Seguridad en muelles y escaleras',
            code: '4.2',
            question: 'Calzas o cuñas para ruedas de camiones disponibles y en uso durante el descargue.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-alm-403',
            section: '4. Seguridad en muelles y escaleras',
            code: '4.3',
            question: 'Escaleras tipo tijera o gato para picking con zapatas antideslizantes y peldaños firmes.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-404',
            section: '4. Seguridad en muelles y escaleras',
            code: '4.4',
            question: 'Extintor y kit de derrames ubicados estratégicamente en la zona de almacenamiento.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '5. Ventilación y almacenamiento especial',
        criteria: [
          {
            id: 'c-alm-501',
            section: '5. Ventilación y almacenamiento especial',
            code: '5.1',
            question: 'Bodega con adecuada ventilación que evita acumulación de gases de escape de montacargas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-alm-502',
            section: '5. Ventilación y almacenamiento especial',
            code: '5.2',
            question: 'Área de carga de baterías de montacargas cuenta con extractor de hidrógeno y lavaojos cercano.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-alm-503',
            section: '5. Ventilación y almacenamiento especial',
            code: '5.3',
            question: 'Materiales inflamables o cilindros de gas almacenados en jaula exterior ventilada y encadenados.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-alm-504',
            section: '5. Ventilación y almacenamiento especial',
            code: '5.4',
            question: 'Personal de bodega cuenta con faja sólo si está médicamente indicado y no como sustituto de técnica.',
            criticality: 'BAJO',
            required: false
          },
          {
            id: 'c-alm-505',
            section: '5. Ventilación y almacenamiento especial',
            code: '5.5',
            question: 'Cámaras de seguridad o vigilancia operativas en pasillos principales.',
            criticality: 'BAJO',
            required: false
          },
          {
            id: 'c-alm-506',
            section: '5. Ventilación y almacenamiento especial',
            code: '5.6',
            question: 'Control de plagas con cebaderos identificados y sin riesgo de contaminación.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      }
    ]
  },

  // 8. Sustancias químicas y SGA (24 criterios)
  {
    id: 'tpl-quimicas-08',
    code: 'PLANT-INS-008',
    name: 'Sustancias químicas y SGA',
    category: 'SUSTANCIAS_QUIMICAS',
    system: 'SST',
    description: 'Etiquetado SGA, Fichas de Datos de Seguridad (FDS), diques de contención, kits de derrames y lavaojos.',
    iconName: 'FlaskConical',
    version: 'v1.4',
    criteriaCount: 24,
    defaultPeriodicity: 'MENSUAL',
    defaultResponsible: 'Coordinador Químico / SST',
    createdAt: '2026-02-10',
    updatedAt: '2026-03-03',
    sections: [
      {
        name: '1. Etiquetado SGA y comunicación de peligros',
        criteria: [
          {
            id: 'c-qui-101',
            section: '1. Etiquetado SGA y comunicación de peligros',
            code: '1.1',
            question: 'Todos los recipientes primarios y secundarios cuentan con etiqueta según Sistema Globalmente Armonizado (SGA).',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-qui-102',
            section: '1. Etiquetado SGA y comunicación de peligros',
            code: '1.2',
            question: 'Las etiquetas incluyen pictogramas GHS, palabra de advertencia (Peligro/Atención), frases H y P.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-103',
            section: '1. Etiquetado SGA y comunicación de peligros',
            code: '1.3',
            question: 'No existen frascos ni envases reutilizados de bebidas o alimentos para trasvasar químicos.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-qui-104',
            section: '1. Etiquetado SGA y comunicación de peligros',
            code: '1.4',
            question: 'Fichas de Datos de Seguridad (FDS de 16 secciones) disponibles en español cerca al área de uso.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-qui-105',
            section: '1. Etiquetado SGA y comunicación de peligros',
            code: '1.5',
            question: 'Matriz de compatibilidad química publicada y aplicada físicamente en la estantería.',
            criticality: 'CRITICO',
            required: true
          }
        ]
      },
      {
        name: '2. Almacenamiento y contención de derrames',
        criteria: [
          {
            id: 'c-qui-201',
            section: '2. Almacenamiento y contención de derrames',
            code: '2.1',
            question: 'Químicos líquidos almacenados sobre estibas de contención o diques con capacidad de retención (110%).',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-202',
            section: '2. Almacenamiento y contención de derrames',
            code: '2.2',
            question: 'Sustancias inflamables almacenadas en gabinete metálico RF resistente al fuego con polo a tierra.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-203',
            section: '2. Almacenamiento y contención de derrames',
            code: '2.3',
            question: 'Ácidos separados físicamente de bases, y oxidantes separados de solventes inflamables.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-204',
            section: '2. Almacenamiento y contención de derrames',
            code: '2.4',
            question: 'Bodega de químicos cuenta con ventilación forzada o natural cruzada permanente.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-qui-205',
            section: '2. Almacenamiento y contención de derrames',
            code: '2.5',
            question: 'Piso impermeable sin grietas ni absorción en el cuarto de almacenamiento.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Kit antiderrames y emergencias químicas',
        criteria: [
          {
            id: 'c-qui-301',
            section: '3. Kit antiderrames y emergencias químicas',
            code: '3.1',
            question: 'Kit para control de derrames completo con paños absorbentes, cordones, arena o vermiculita.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-302',
            section: '3. Kit antiderrames y emergencias químicas',
            code: '3.2',
            question: 'Pala plástica o antichispa y bolsas rojas gruesas para disposición de residuos contaminados.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-qui-303',
            section: '3. Kit antiderrames y emergencias químicas',
            code: '3.3',
            question: 'Instructivo paso a paso para atención de derrames publicado sobre el kit.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-qui-304',
            section: '3. Kit antiderrames y emergencias químicas',
            code: '3.4',
            question: 'Personal capacitado en el protocolo de respuesta ante fugas o derrames.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '4. Duchas de emergencia y estaciones lavaojos',
        criteria: [
          {
            id: 'c-qui-401',
            section: '4. Duchas de emergencia y estaciones lavaojos',
            code: '4.1',
            question: 'Ducha y lavaojos ubicados a menos de 10 segundos de recorrido libre desde el punto de riesgo.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-402',
            section: '4. Duchas de emergencia y estaciones lavaojos',
            code: '4.2',
            question: 'Paso hacia la ducha 100% despejado sin cajas ni objetos temporales.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-qui-403',
            section: '4. Duchas de emergencia y estaciones lavaojos',
            code: '4.3',
            question: 'Accionamiento rápido mediante palanca o pedal que se mantiene abierto automáticamente.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-404',
            section: '4. Duchas de emergencia y estaciones lavaojos',
            code: '4.4',
            question: 'Flujo de agua continuo, limpio y con presión moderada (sin golpear los ojos).',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-qui-405',
            section: '4. Duchas de emergencia y estaciones lavaojos',
            code: '4.5',
            question: 'Planilla de purga y prueba semanal firmada por el inspector del área.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '5. Elementos de protección personal para químicos',
        criteria: [
          {
            id: 'c-qui-501',
            section: '5. Elementos de protección personal para químicos',
            code: '5.1',
            question: 'Uso obligatorio de monogafas contra salpicaduras químicas y guantes de nitrilo o butilo.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-502',
            section: '5. Elementos de protección personal para químicos',
            code: '5.2',
            question: 'Delantal de PVC o traje Tychem disponible en operaciones de trasvase de ácidos/bases.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-qui-503',
            section: '5. Elementos de protección personal para químicos',
            code: '5.3',
            question: 'Respirador con cartuchos específicos para vapores orgánicos / gases ácidos vigentes.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-qui-504',
            section: '5. Elementos de protección personal para químicos',
            code: '5.4',
            question: 'Zonas de lavado de manos con agua y jabón neutro fuera del área química.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-qui-505',
            section: '5. Elementos de protección personal para químicos',
            code: '5.5',
            question: 'Inventario de sustancias químicas actualizado con número CAS y volumen almacenado.',
            criticality: 'ALTO',
            required: true
          }
        ]
      }
    ]
  },

  // 9. Botiquines de primeros auxilios (16 criterios)
  {
    id: 'tpl-botiquines-09',
    code: 'PLANT-INS-009',
    name: 'Botiquines de primeros auxilios (Res. 0705/2007)',
    category: 'BOTIQUINES',
    system: 'SST',
    description: 'Dotación reglamentaria de botiquines Tipo A, B o C, fechas de vencimiento, asepsia y accesibilidad.',
    iconName: 'Cross',
    version: 'v1.2',
    criteriaCount: 16,
    defaultPeriodicity: 'MENSUAL',
    defaultResponsible: 'Brigada de Primeros Auxilios / SST',
    createdAt: '2026-02-12',
    updatedAt: '2026-03-01',
    sections: [
      {
        name: '1. Ubicación y accesibilidad',
        criteria: [
          {
            id: 'c-bot-101',
            section: '1. Ubicación y accesibilidad',
            code: '1.1',
            question: 'Botiquín ubicado en lugar visible, señalizado y de fácil acceso para cualquier trabajador.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-bot-102',
            section: '1. Ubicación y accesibilidad',
            code: '1.2',
            question: 'El botiquín NO tiene candado ni llave en horas laborales para permitir atención inmediata.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-bot-103',
            section: '1. Ubicación y accesibilidad',
            code: '1.3',
            question: 'Gabinete o maletín limpio, hermético contra polvo y protegido de la humedad y calor.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-bot-104',
            section: '1. Ubicación y accesibilidad',
            code: '1.4',
            question: 'Lista de inventario oficial pegada en la puerta interior con cantidades mínimas exigidas.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '2. Materiales de curación y asepsia',
        criteria: [
          {
            id: 'c-bot-201',
            section: '2. Materiales de curación y asepsia',
            code: '2.1',
            question: 'Gasas limpias en paquetes individuales estériles dentro de fecha de vigencia.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-bot-202',
            section: '2. Materiales de curación y asepsia',
            code: '2.2',
            question: 'Esparadrapo de tela o micropore con adhesivo en buen estado.',
            criticality: 'BAJO',
            required: true
          },
          {
            id: 'c-bot-203',
            section: '2. Materiales de curación y asepsia',
            code: '2.3',
            question: 'Vendas elásticas de diferentes tamaños (2", 3" y 5") limpias y empacadas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-bot-204',
            section: '2. Materiales de curación y asepsia',
            code: '2.4',
            question: 'Solución salina estéril o suero fisiológico en envases sellados sin fecha de caducidad vencida.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-bot-205',
            section: '2. Materiales de curación y asepsia',
            code: '2.5',
            question: 'Jabón antiséptico o solución desinfectante para lavado de heridas.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Instrumental y bioseguridad',
        criteria: [
          {
            id: 'c-bot-301',
            section: '3. Instrumental y bioseguridad',
            code: '3.1',
            question: 'Guantes de látex o nitrilo descartables en cantidad suficiente según el tipo de botiquín.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-bot-302',
            section: '3. Instrumental y bioseguridad',
            code: '3.2',
            question: 'Tijeras de trauma (corta todo) con punta roma operativas y limpias.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-bot-303',
            section: '3. Instrumental y bioseguridad',
            code: '3.3',
            question: 'Termómetro digital con batería funcional para control de signos vitales.',
            criticality: 'MEDIO',
            required: false
          },
          {
            id: 'c-bot-304',
            section: '3. Instrumental y bioseguridad',
            code: '3.4',
            question: 'Mascarilla o dispositivo de barrera para reanimación cardiopulmonar (RCP).',
            criticality: 'CRITICO',
            required: true
          }
        ]
      },
      {
        name: '4. Restricción de medicamentos y control',
        criteria: [
          {
            id: 'c-bot-401',
            section: '4. Restricción de medicamentos y control',
            code: '4.1',
            question: 'NO se encuentran medicamentos (analgésicos, antibióticos, pastillas) de acuerdo a la ley colombiana.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-bot-402',
            section: '4. Restricción de medicamentos y control',
            code: '4.2',
            question: 'Planilla de registro de uso de insumos diligenciada tras cada atención prestada.',
            criticality: 'BAJO',
            required: false
          },
          {
            id: 'c-bot-403',
            section: '4. Restricción de medicamentos y control',
            code: '4.3',
            question: 'Frecuencia de reposición mensual cumplida para mantener stock mínimo reglamentario.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      }
    ]
  },

  // 10. Rutas de evacuación y salidas de emergencia (18 criterios)
  {
    id: 'tpl-rutas-10',
    code: 'PLANT-INS-010',
    name: 'Rutas de evacuación y salidas de emergencia',
    category: 'RUTAS_EVACUACION',
    system: 'SST',
    description: 'Pasillos despejados, barras antipánico, iluminación de emergencia y señalización fotoluminiscente.',
    iconName: 'DoorOpen',
    version: 'v1.2',
    criteriaCount: 18,
    defaultPeriodicity: 'MENSUAL',
    defaultResponsible: 'Brigada de Evacuación / SST',
    createdAt: '2026-02-15',
    updatedAt: '2026-03-02',
    sections: [
      {
        name: '1. Despeje y dimensiones de rutas',
        criteria: [
          {
            id: 'c-rut-101',
            section: '1. Despeje y dimensiones de rutas',
            code: '1.1',
            question: 'Pasillos de evacuación con ancho libre continuo según carga de ocupación (mínimo 1.20 m).',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-rut-102',
            section: '1. Despeje y dimensiones de rutas',
            code: '1.2',
            question: 'Cero obstáculos en toda la trayectoria hacia la salida (sin cajas, estibas ni cables cruzados).',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-rut-103',
            section: '1. Despeje y dimensiones de rutas',
            code: '1.3',
            question: 'Pisos en las rutas de escape antideslizantes, sin baldosas quebradas ni desniveles sorpresivos.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-rut-104',
            section: '1. Despeje y dimensiones de rutas',
            code: '1.4',
            question: 'Planos de evacuación "Usted está aquí" instalados en puntos estratégicos y comprensibles.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '2. Puertas y cerramientos de escape',
        criteria: [
          {
            id: 'c-rut-201',
            section: '2. Puertas y cerramientos de escape',
            code: '2.1',
            question: 'Puertas de salida abren hacia afuera en el sentido del flujo de evacuación.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-rut-202',
            section: '2. Puertas y cerramientos de escape',
            code: '2.2',
            question: 'Mecanismos antipánico operan con un solo empuje sin requerir llaves ni claves electrónicas.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-rut-203',
            section: '2. Puertas y cerramientos de escape',
            code: '2.3',
            question: 'Cierrapuertas hidráulicos regulados suavemente sin azotar ni quedar entreabiertos.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-rut-204',
            section: '2. Puertas y cerramientos de escape',
            code: '2.4',
            question: 'Puertas cortafuego con empaques intumescentes y certificación de resistencia térmica.',
            criticality: 'ALTO',
            required: false
          }
        ]
      },
      {
        name: '3. Señalización fotoluminiscente y luces de emergencia',
        criteria: [
          {
            id: 'c-rut-301',
            section: '3. Señalización fotoluminiscente y luces de emergencia',
            code: '3.1',
            question: 'Señales de "SALIDA" visibles desde cualquier punto del pasillo con fondo verde y letras blancas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-rut-302',
            section: '3. Señalización fotoluminiscente y luces de emergencia',
            code: '3.2',
            question: 'Propiedad fotoluminiscente activa que brilla en la oscuridad durante corte de energía.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-rut-303',
            section: '3. Señalización fotoluminiscente y luces de emergencia',
            code: '3.3',
            question: 'Lámparas de emergencia autónomas con autonomía mínima de 90 minutos probadas.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-rut-304',
            section: '3. Señalización fotoluminiscente y luces de emergencia',
            code: '3.4',
            question: 'Señales de advertencia en puertas que NO son salida indicando "SIN SALIDA / NO EXIT".',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '4. Escaleras de evacuación y punto de encuentro',
        criteria: [
          {
            id: 'c-rut-401',
            section: '4. Escaleras de evacuación y punto de encuentro',
            code: '4.1',
            question: 'Escaleras libres de almacenamiento de cajas o implementos de aseo bajo los descansos.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-rut-402',
            section: '4. Escaleras de evacuación y punto de encuentro',
            code: '4.2',
            question: 'Pasamanos continuo a ambos lados con altura reglamentaria de 90 cm.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-rut-403',
            section: '4. Escaleras de evacuación y punto de encuentro',
            code: '4.3',
            question: 'Cintas antideslizantes visibles y adheridas en la arista de cada escalón.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-rut-404',
            section: '4. Escaleras de evacuación y punto de encuentro',
            code: '4.4',
            question: 'Punto de encuentro exterior delimitado y seguro lejos de fachadas de vidrio y cables de alta tensión.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-rut-405',
            section: '4. Escaleras de evacuación y punto de encuentro',
            code: '4.5',
            question: 'Cadena de custodia y paletas de señalización del brigadista listas en el punto de encuentro.',
            criticality: 'BAJO',
            required: false
          },
          {
            id: 'c-rut-406',
            section: '4. Escaleras de evacuación y punto de encuentro',
            code: '4.6',
            question: 'Simulacro de evacuación ejecutado en los últimos 12 meses con evaluación registrada.',
            criticality: 'ALTO',
            required: true
          }
        ]
      }
    ]
  },

  // 11. Vehículos y transporte (PESV) (26 criterios)
  {
    id: 'tpl-vehiculos-11',
    code: 'PLANT-INS-011',
    name: 'Inspección preoperacional de vehículos (PESV)',
    category: 'VEHICULOS',
    system: 'PESV',
    description: 'Frenos, llantas, luces, kit de carretera, cinturones, fluidos y documentación legal para automotores.',
    iconName: 'Car',
    version: 'V001',
    criteriaCount: 26,
    defaultPeriodicity: 'DIARIA',
    defaultResponsible: 'Conductor / Líder PESV',
    createdAt: '2026-02-18',
    updatedAt: '2026-03-06',
    sections: [
      {
        name: '1. Documentación legal obligatoria',
        criteria: [
          {
            id: 'c-veh-101',
            section: '1. Documentación legal obligatoria',
            code: '1.1',
            question: 'Licencia de conducción vigente y acorde a la categoría del vehículo que conduce.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-102',
            section: '1. Documentación legal obligatoria',
            code: '1.2',
            question: 'Seguro Obligatorio de Accidentes de Tránsito (SOAT) vigente consultado en RUNT.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-103',
            section: '1. Documentación legal obligatoria',
            code: '1.3',
            question: 'Revisión Técnico-Mecánica y de Emisiones Contaminantes (RTM) vigente.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-104',
            section: '1. Documentación legal obligatoria',
            code: '1.4',
            question: 'Tarjeta de propiedad (Licencia de tránsito) y pólizas extracontractuales si aplica.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '2. Llantas y sistema de rodaje',
        criteria: [
          {
            id: 'c-veh-201',
            section: '2. Llantas y sistema de rodaje',
            code: '2.1',
            question: 'Profundidad de labrado en llantas superior a 2.0 mm (o testigo TWI no alcanzado).',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-veh-202',
            section: '2. Llantas y sistema de rodaje',
            code: '2.2',
            question: 'Llantas sin protuberancias ("huevos"), cortes laterales ni deformaciones en la banda.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-203',
            section: '2. Llantas y sistema de rodaje',
            code: '2.3',
            question: 'Presión de inflado calibrada según especificación del fabricante (en frío).',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-204',
            section: '2. Llantas y sistema de rodaje',
            code: '2.4',
            question: 'Llanta de repuesto con labrado y presión adecuada disponible en el baúl.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-205',
            section: '2. Llantas y sistema de rodaje',
            code: '2.5',
            question: 'Pernos de las ruedas completos y ajustados sin óxido por desajuste.',
            criticality: 'CRITICO',
            required: true
          }
        ]
      },
      {
        name: '3. Frenos, dirección y suspensión',
        criteria: [
          {
            id: 'c-veh-301',
            section: '3. Frenos, dirección y suspensión',
            code: '3.1',
            question: 'Pedal de freno firme, con recorrido normal sin esponjosidad ni hundimiento hasta el fondo.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-302',
            section: '3. Frenos, dirección y suspensión',
            code: '3.2',
            question: 'Freno de estacionamiento (freno de mano) retiene firmemente el vehículo.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-303',
            section: '3. Frenos, dirección y suspensión',
            code: '3.3',
            question: 'Dirección sin juego excesivo, sin vibraciones anormales y con asistencia suave.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-304',
            section: '3. Frenos, dirección y suspensión',
            code: '3.4',
            question: 'Nivel de líquido de frenos en el reservorio entre las marcas MIN y MAX.',
            criticality: 'CRITICO',
            required: true
          }
        ]
      },
      {
        name: '4. Sistema eléctrico y luces',
        criteria: [
          {
            id: 'c-veh-401',
            section: '4. Sistema eléctrico y luces',
            code: '4.1',
            question: 'Luces principales delanteras (bajas y altas) funcionando y alineadas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-402',
            section: '4. Sistema eléctrico y luces',
            code: '4.2',
            question: 'Direccionales delanteras, traseras y luces de parqueo (estacionarias) operativas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-403',
            section: '4. Sistema eléctrico y luces',
            code: '4.3',
            question: 'Luces de freno (stop y tercer stop) encienden al presionar el pedal.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-404',
            section: '4. Sistema eléctrico y luces',
            code: '4.4',
            question: 'Luz de reversa blanca y alarma sonora de retroceso funcionando.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-405',
            section: '4. Sistema eléctrico y luces',
            code: '4.5',
            question: 'Pito / bocina suena con tono fuerte y claro.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-veh-406',
            section: '4. Sistema eléctrico y luces',
            code: '4.6',
            question: 'Plumillas limpiabrisas limpias, sin cauchos rotos y con líquido en el depósito.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '5. Seguridad pasiva y equipo de prevención y seguridad',
        criteria: [
          {
            id: 'c-veh-501',
            section: '5. Seguridad pasiva y equipo de prevención y seguridad',
            code: '5.1',
            question: 'Cinturones de seguridad de 3 puntos en todos los asientos con anclajes firmes y traba rápida.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-502',
            section: '5. Seguridad pasiva y equipo de prevención y seguridad',
            code: '5.2',
            question: 'Espejos retrovisores (interior y laterales) completos, limpios y graduados.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-503',
            section: '5. Seguridad pasiva y equipo de prevención y seguridad',
            code: '5.3',
            question: 'Extintor vehicular con carga vigente, manómetro en verde y capacidad reglamentaria.',
            criticality: 'CRITICO',
            required: true
          },
          {
            id: 'c-veh-504',
            section: '5. Seguridad pasiva y equipo de prevención y seguridad',
            code: '5.4',
            question: 'Kit de carretera completo (gato, cruceta, 2 tacos/bloques, 2 conos o triángulos, linterna, botiquín).',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-505',
            section: '5. Seguridad pasiva y equipo de prevención y seguridad',
            code: '5.5',
            question: 'Niveles de aceite de motor, refrigerante y líquido hidráulico sin fugas visibles bajo el motor.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-veh-506',
            section: '5. Seguridad pasiva y equipo de prevención y seguridad',
            code: '5.6',
            question: 'Conductor reporta estado de descanso óptimo sin fatiga, alcohol ni medicamentos que induzcan sueño.',
            criticality: 'CRITICO',
            required: true
          }
        ]
      }
    ]
  },

  // 12. Condiciones ambientales e higiénicas (16 criterios)
  {
    id: 'tpl-ambientales-12',
    code: 'PLANT-INS-012',
    name: 'Condiciones ambientales e higiénicas',
    category: 'CONDICIONES_AMBIENTALES',
    system: 'AMBIENTAL',
    description: 'Gestión integral de residuos, emisiones, ruido, agua potable, orden sanitario y áreas comunes.',
    iconName: 'Trees',
    version: 'v1.1',
    criteriaCount: 16,
    defaultPeriodicity: 'TRIMESTRAL',
    defaultResponsible: 'Líder Ambiental / SST',
    createdAt: '2026-02-20',
    updatedAt: '2026-03-05',
    sections: [
      {
        name: '1. Clasificación y gestión de residuos (Código de colores)',
        criteria: [
          {
            id: 'c-amb-101',
            section: '1. Clasificación y gestión de residuos (Código de colores)',
            code: '1.1',
            question: 'Puntos ecológicos con código de colores nacional (Blanco: aprovechables, Verde: orgánicos, Negro: no aprovechables).',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-amb-102',
            section: '1. Clasificación y gestión de residuos (Código de colores)',
            code: '1.2',
            question: 'Residuos peligrosos (RESPEL) depositados en canecas rojas rotuladas sin mezclas prohibidas.',
            criticality: 'CRITICO',
            required: true,
            requirePhotoOnFailure: true
          },
          {
            id: 'c-amb-103',
            section: '1. Clasificación y gestión de residuos (Código de colores)',
            code: '1.3',
            question: 'Cuarto de acopio central de residuos ventilado, con dique perimetral y señalización exterior.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-104',
            section: '1. Clasificación y gestión de residuos (Código de colores)',
            code: '1.4',
            question: 'Manifiestos de recolección de RESPEL emitidos por gestor ambiental autorizado vigentes.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '2. Agua potable y servicios sanitarios',
        criteria: [
          {
            id: 'c-amb-201',
            section: '2. Agua potable y servicios sanitarios',
            code: '2.1',
            question: 'Dispensadores de agua potable limpios, con filtros vigentes y análisis microbiológico al día.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-202',
            section: '2. Agua potable y servicios sanitarios',
            code: '2.2',
            question: 'Baños y baterías sanitarias con dotación continua de agua, jabón líquido, papel y toallas de manos.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-203',
            section: '2. Agua potable y servicios sanitarios',
            code: '2.3',
            question: 'Sanitarios y lavamanos sin fugas de agua, reboses ni tapas sueltas.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-amb-204',
            section: '2. Agua potable y servicios sanitarios',
            code: '2.4',
            question: 'Limpieza y desinfección de tanques de reserva de agua potable realizada en los últimos 6 meses.',
            criticality: 'ALTO',
            required: true
          }
        ]
      },
      {
        name: '3. Calidad de aire, emisiones y olores',
        criteria: [
          {
            id: 'c-amb-301',
            section: '3. Calidad de aire, emisiones y olores',
            code: '3.1',
            question: 'Campanas de extracción en cocinas y áreas de soldadura limpias y con ductos al exterior.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-302',
            section: '3. Calidad de aire, emisiones y olores',
            code: '3.2',
            question: 'Ausencia de emisiones visibles de humo negro o material particulado en chimeneas operativas.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-303',
            section: '3. Calidad de aire, emisiones y olores',
            code: '3.3',
            question: 'Filtros de aire acondicionado y sistemas HVAC cambiados según cronograma preventivo.',
            criticality: 'MEDIO',
            required: false
          },
          {
            id: 'c-amb-304',
            section: '3. Calidad de aire, emisiones y olores',
            code: '3.4',
            question: 'No se perciben olores fétidos en zonas perimetrales ni canales de aguas lluvias.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      },
      {
        name: '4. Ruido ambiental y control de plagas',
        criteria: [
          {
            id: 'c-amb-401',
            section: '4. Ruido ambiental y control de plagas',
            code: '4.1',
            question: 'Compresores y equipos ruidosos cuentan con cabina de insonorización o aislamiento acústico.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-402',
            section: '4. Ruido ambiental y control de plagas',
            code: '4.2',
            question: 'Certificado de fumigación y control integral de plagas vigente expedido por empresa con concepto sanitario.',
            criticality: 'ALTO',
            required: true
          },
          {
            id: 'c-amb-403',
            section: '4. Ruido ambiental y control de plagas',
            code: '4.3',
            question: 'Casetas y trampas de roedores rotuladas, mapeadas en plano y en buen estado.',
            criticality: 'MEDIO',
            required: true
          },
          {
            id: 'c-amb-404',
            section: '4. Ruido ambiental y control de plagas',
            code: '4.4',
            question: 'Comedores y casinos con mallas milimétricas en ventanas para impedir ingreso de insectos.',
            criticality: 'MEDIO',
            required: true
          }
        ]
      }
    ]
  }
];

// Initial mock records matching dashboard stats:
// - Programadas: 24 este mes
// - Realizadas: 18 (75% cumplimiento)
// - En ejecución: 3
// - Con hallazgos: 7
// - Acciones generadas: 9 (en módulo ACPM)
// - Estado de inspecciones: 48 totales (Realizadas 18, Programadas 24, En ejecución 3, Vencidas 3)
const MOCK_INSPECTOR_SIG_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="280" height="90" viewBox="0 0 280 90"><path d="M 20 60 Q 60 10, 100 45 T 180 35 T 250 50" fill="none" stroke="%230f172a" stroke-width="2.5" stroke-linecap="round"/><path d="M 40 40 Q 80 80, 140 25 T 220 70" fill="none" stroke="%230d9488" stroke-width="1.8" stroke-linecap="round"/><text x="25" y="80" font-family="monospace" font-size="8" fill="%2364748b">CERT-SST-DIGITAL-2026-VAL</text></svg>`;

export const INITIAL_INSPECTION_RECORDS: InspectionRecord[] = [
  // Inspecciones Históricas Vinculadas a Activos Críticos con Firma Digital
  {
    id: 'ins-asset-ext-01-hist2',
    code: 'INSP-EXT-BOG-04-2026-10',
    templateId: 'tpl-extintores-02',
    templateName: 'Inspección Técnica • Extintor Multipropósito ABC 20 lbs (EXT-BOG-04)',
    category: 'EQUIPOS_EMERGENCIA',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-10-17',
    executionDate: '2026-10-17',
    areaLocation: 'Bahía de Cargue 02 - Pasillo Principal',
    assetId: 'asset-ext-01',
    assetCode: 'EXT-BOG-04',
    optionalAssetTag: 'EXT-BOG-04',
    inspectorSst: 'Ing. Carlos Mendoza',
    inspectorRole: 'Líder SST / Inspector',
    executedByName: 'Ing. Carlos Mendoza',
    executedByRole: 'Líder SST / Inspector',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-10-17 14:15',
      executedByName: 'Ing. Carlos Mendoza',
      executedByRole: 'Líder SST / Inspector'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Extintor presurizado en rango verde operativo. Pasador metálico y precinto plástico intactos. Área de acceso despejada.',
    createdAt: '2026-10-17',
    updatedAt: '2026-10-17',
    items: [
      {
        criterionId: 'c-ext-1',
        section: 'Evaluación Técnica NFPA 10',
        code: '1',
        question: 'Ubicación señalizada, visible y a la altura reglamentaria (máx 1.50m).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-2',
        section: 'Evaluación Técnica NFPA 10',
        code: '2',
        question: 'Manómetro en zona verde de presión operativa adecuada.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-3',
        section: 'Evaluación Técnica NFPA 10',
        code: '3',
        question: 'Pasador metálico, precinto de seguridad y sello intactos sin alteración.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-4',
        section: 'Evaluación Técnica NFPA 10',
        code: '4',
        question: 'Manguera, corneta y boquilla sin grietas, deformaciones ni obstrucciones.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-ext-01-hist1',
    code: 'INSP-EXT-BOG-04-2026-09',
    templateId: 'tpl-extintores-02',
    templateName: 'Inspección Técnica • Extintor Multipropósito ABC 20 lbs (EXT-BOG-04)',
    category: 'EQUIPOS_EMERGENCIA',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-09-17',
    executionDate: '2026-09-17',
    areaLocation: 'Bahía de Cargue 02 - Pasillo Principal',
    assetId: 'asset-ext-01',
    assetCode: 'EXT-BOG-04',
    optionalAssetTag: 'EXT-BOG-04',
    inspectorSst: 'Ing. Carlos Mendoza',
    inspectorRole: 'Líder SST / Inspector',
    executedByName: 'Ing. Carlos Mendoza',
    executedByRole: 'Líder SST / Inspector',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-09-17 09:30',
      executedByName: 'Ing. Carlos Mendoza',
      executedByRole: 'Líder SST / Inspector'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Inspección mensual reglamentaria. Cilindro en óptimas condiciones físicas.',
    createdAt: '2026-09-17',
    updatedAt: '2026-09-17',
    items: [
      {
        criterionId: 'c-ext-1',
        section: 'Evaluación Técnica NFPA 10',
        code: '1',
        question: 'Ubicación señalizada, visible y a la altura reglamentaria (máx 1.50m).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-2',
        section: 'Evaluación Técnica NFPA 10',
        code: '2',
        question: 'Manómetro en zona verde de presión operativa adecuada.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-3',
        section: 'Evaluación Técnica NFPA 10',
        code: '3',
        question: 'Pasador metálico, precinto de seguridad y sello intactos sin alteración.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-4',
        section: 'Evaluación Técnica NFPA 10',
        code: '4',
        question: 'Manguera, corneta y boquilla sin grietas, deformaciones ni obstrucciones.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-ext-01-hist0',
    code: 'INSP-EXT-BOG-04-2026-08',
    templateId: 'tpl-extintores-02',
    templateName: 'Inspección Técnica • Extintor Multipropósito ABC 20 lbs (EXT-BOG-04)',
    category: 'EQUIPOS_EMERGENCIA',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-08-18',
    executionDate: '2026-08-18',
    areaLocation: 'Bahía de Cargue 02 - Pasillo Principal',
    assetId: 'asset-ext-01',
    assetCode: 'EXT-BOG-04',
    optionalAssetTag: 'EXT-BOG-04',
    inspectorSst: 'Ing. Carlos Mendoza',
    inspectorRole: 'Líder SST / Inspector',
    executedByName: 'Ing. Carlos Mendoza',
    executedByRole: 'Líder SST / Inspector',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-08-18 10:15',
      executedByName: 'Ing. Carlos Mendoza',
      executedByRole: 'Líder SST / Inspector'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Inspección periódica mensual de rutina. Presión adecuada y libre acceso garantizado.',
    createdAt: '2026-08-18',
    updatedAt: '2026-08-18',
    items: [
      {
        criterionId: 'c-ext-1',
        section: 'Evaluación Técnica NFPA 10',
        code: '1',
        question: 'Ubicación señalizada, visible y a la altura reglamentaria (máx 1.50m).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-2',
        section: 'Evaluación Técnica NFPA 10',
        code: '2',
        question: 'Manómetro en zona verde de presión operativa adecuada.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-3',
        section: 'Evaluación Técnica NFPA 10',
        code: '3',
        question: 'Pasador metálico, precinto de seguridad y sello intactos sin alteración.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-ext-4',
        section: 'Evaluación Técnica NFPA 10',
        code: '4',
        question: 'Manguera, corneta y boquilla sin grietas, deformaciones ni obstrucciones.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-veh-01-hist1',
    code: 'INSP-VEH-NPR-01-2026-10',
    templateId: 'tpl-vehiculos-04',
    templateName: 'Inspección Preoperacional y Técnica • Camión NPR Furgón 5 Ton (VEH-NPR-01)',
    category: 'VEHICULOS',
    system: 'PESV',
    status: 'REALIZADA',
    scheduledDate: '2026-10-17',
    executionDate: '2026-10-17',
    areaLocation: 'Flota Primaria Bogotá - Medellín',
    assetId: 'asset-veh-01',
    assetCode: 'VEH-NPR-01',
    optionalAssetTag: 'VEH-NPR-01',
    inspectorSst: 'Téc. Andrés Velasco',
    inspectorRole: 'Inspector Flota PESV',
    executedByName: 'Téc. Andrés Velasco',
    executedByRole: 'Inspector Flota PESV',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-10-17 08:20',
      executedByName: 'Téc. Andrés Velasco',
      executedByRole: 'Inspector Flota PESV'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Frenos de aire, llantas con profundidad superior a 3.0mm, kit de carretera y luces operativas 100%.',
    createdAt: '2026-10-17',
    updatedAt: '2026-10-17',
    items: [
      {
        criterionId: 'c-veh-1',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '1',
        question: 'Sistema de frenos de servicio y estacionamiento en óptimo estado de respuesta.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-2',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '2',
        question: 'Labrado de neumáticos y llantas sin cortes ni deformaciones (profundidad reglamentaria).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-3',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '3',
        question: 'Luces delanteras, traseras, direccionales y de freno 100% operativas.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-4',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '4',
        question: 'Kit de emergencia de carretera completo según Código Nacional de Tránsito.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-veh-01-hist2',
    code: 'INSP-VEH-NPR-01-2026-09',
    templateId: 'tpl-vehiculos-04',
    templateName: 'Inspección Preoperacional y Técnica • Camión NPR Furgón 5 Ton (VEH-NPR-01)',
    category: 'VEHICULOS',
    system: 'PESV',
    status: 'REALIZADA',
    scheduledDate: '2026-09-20',
    executionDate: '2026-09-20',
    areaLocation: 'Flota Primaria Bogotá - Medellín',
    assetId: 'asset-veh-01',
    assetCode: 'VEH-NPR-01',
    optionalAssetTag: 'VEH-NPR-01',
    inspectorSst: 'Téc. Andrés Velasco',
    inspectorRole: 'Inspector Flota PESV',
    executedByName: 'Téc. Andrés Velasco',
    executedByRole: 'Inspector Flota PESV',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-09-20 07:45',
      executedByName: 'Téc. Andrés Velasco',
      executedByRole: 'Inspector Flota PESV'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Revisión técnica de PESV favorable. Niveles de fluidos y cinturones de seguridad verificados.',
    createdAt: '2026-09-20',
    updatedAt: '2026-09-20',
    items: [
      {
        criterionId: 'c-veh-1',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '1',
        question: 'Sistema de frenos de servicio y estacionamiento en óptimo estado de respuesta.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-2',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '2',
        question: 'Labrado de neumáticos y llantas sin cortes ni deformaciones (profundidad reglamentaria).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-3',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '3',
        question: 'Luces delanteras, traseras, direccionales y de freno 100% operativas.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-4',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '4',
        question: 'Kit de emergencia de carretera completo según Código Nacional de Tránsito.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-veh-01-hist3',
    code: 'INSP-VEH-NPR-01-2026-08',
    templateId: 'tpl-vehiculos-04',
    templateName: 'Inspección Preoperacional y Técnica • Camión NPR Furgón 5 Ton (VEH-NPR-01)',
    category: 'VEHICULOS',
    system: 'PESV',
    status: 'REALIZADA',
    scheduledDate: '2026-08-22',
    executionDate: '2026-08-22',
    areaLocation: 'Flota Primaria Bogotá - Medellín',
    assetId: 'asset-veh-01',
    assetCode: 'VEH-NPR-01',
    optionalAssetTag: 'VEH-NPR-01',
    inspectorSst: 'Téc. Andrés Velasco',
    inspectorRole: 'Inspector Flota PESV',
    executedByName: 'Téc. Andrés Velasco',
    executedByRole: 'Inspector Flota PESV',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-08-22 08:00',
      executedByName: 'Téc. Andrés Velasco',
      executedByRole: 'Inspector Flota PESV'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Inspección mensual conforme. Documentación SOAT y RTM vigentes en cabina.',
    createdAt: '2026-08-22',
    updatedAt: '2026-08-22',
    items: [
      {
        criterionId: 'c-veh-1',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '1',
        question: 'Sistema de frenos de servicio y estacionamiento en óptimo estado de respuesta.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-2',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '2',
        question: 'Labrado de neumáticos y llantas sin cortes ni deformaciones (profundidad reglamentaria).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-3',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '3',
        question: 'Luces delanteras, traseras, direccionales y de freno 100% operativas.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-veh-4',
        section: 'Inspección Mecánica y Seguridad Vial',
        code: '4',
        question: 'Kit de emergencia de carretera completo según Código Nacional de Tránsito.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-bot-01-hist1',
    code: 'INSP-BOT-MED-02-2026-10',
    templateId: 'tpl-botiquines-09',
    templateName: 'Inspección Técnica • Botiquín Tipo B Industrial (BOT-MED-02)',
    category: 'BOTIQUINES',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-10-20',
    executionDate: '2026-10-20',
    areaLocation: 'Taller Mecánico - Muro Norte',
    assetId: 'asset-kit-01',
    assetCode: 'BOT-MED-02',
    optionalAssetTag: 'BOT-MED-02',
    inspectorSst: 'Dra. Marcela Rincón',
    inspectorRole: 'Brigadista Primeros Auxilios',
    executedByName: 'Dra. Marcela Rincón',
    executedByRole: 'Brigadista Primeros Auxilios',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-10-20 11:00',
      executedByName: 'Dra. Marcela Rincón',
      executedByRole: 'Brigadista Primeros Auxilios'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Dotación reglamentaria de apósitos, gasas, vendas elásticas, solución salina y tijeras de trauma completa según Res. 0705/2007.',
    createdAt: '2026-10-20',
    updatedAt: '2026-10-20',
    items: [
      {
        criterionId: 'c-bot-1',
        section: 'Dotación Res. 0705 de 2007',
        code: '1',
        question: 'Gabinete limpio, sellado, accesible y debidamente señalizado con cruz verde/blanca.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-2',
        section: 'Dotación Res. 0705 de 2007',
        code: '2',
        question: 'Elementos antisépticos y de curación vigentes (sin vencimiento cumplido).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-3',
        section: 'Dotación Res. 0705 de 2007',
        code: '3',
        question: 'Guantes de látex/nitrilo descartables, tapabocas y gafas de protección biológica.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-4',
        section: 'Dotación Res. 0705 de 2007',
        code: '4',
        question: 'Inventario físico y formato de control de consumo diligenciado al día.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-bot-01-hist2',
    code: 'INSP-BOT-MED-02-2026-09',
    templateId: 'tpl-botiquines-09',
    templateName: 'Inspección Técnica • Botiquín Tipo B Industrial (BOT-MED-02)',
    category: 'BOTIQUINES',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-09-22',
    executionDate: '2026-09-22',
    areaLocation: 'Taller Mecánico - Muro Norte',
    assetId: 'asset-kit-01',
    assetCode: 'BOT-MED-02',
    optionalAssetTag: 'BOT-MED-02',
    inspectorSst: 'Dra. Marcela Rincón',
    inspectorRole: 'Brigadista Primeros Auxilios',
    executedByName: 'Dra. Marcela Rincón',
    executedByRole: 'Brigadista Primeros Auxilios',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-09-22 10:30',
      executedByName: 'Dra. Marcela Rincón',
      executedByRole: 'Brigadista Primeros Auxilios'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Inspección de botiquín conforme. Elementos de bioseguridad y vendajes sellados.',
    createdAt: '2026-09-22',
    updatedAt: '2026-09-22',
    items: [
      {
        criterionId: 'c-bot-1',
        section: 'Dotación Res. 0705 de 2007',
        code: '1',
        question: 'Gabinete limpio, sellado, accesible y debidamente señalizado con cruz verde/blanca.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-2',
        section: 'Dotación Res. 0705 de 2007',
        code: '2',
        question: 'Elementos antisépticos y de curación vigentes (sin vencimiento cumplido).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-3',
        section: 'Dotación Res. 0705 de 2007',
        code: '3',
        question: 'Guantes de látex/nitrilo descartables, tapabocas y gafas de protección biológica.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-4',
        section: 'Dotación Res. 0705 de 2007',
        code: '4',
        question: 'Inventario físico y formato de control de consumo diligenciado al día.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-asset-bot-01-hist3',
    code: 'INSP-BOT-MED-02-2026-08',
    templateId: 'tpl-botiquines-09',
    templateName: 'Inspección Técnica • Botiquín Tipo B Industrial (BOT-MED-02)',
    category: 'BOTIQUINES',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-08-15',
    executionDate: '2026-08-15',
    areaLocation: 'Taller Mecánico - Muro Norte',
    assetId: 'asset-kit-01',
    assetCode: 'BOT-MED-02',
    optionalAssetTag: 'BOT-MED-02',
    inspectorSst: 'Dra. Marcela Rincón',
    inspectorRole: 'Brigadista Primeros Auxilios',
    executedByName: 'Dra. Marcela Rincón',
    executedByRole: 'Brigadista Primeros Auxilios',
    totalCriteria: 4,
    conformingCount: 4,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: {
      sstSigned: true,
      copasstSigned: false,
      supervisorSigned: false,
      sstSignatureUrl: MOCK_INSPECTOR_SIG_SVG,
      sstSignedAt: '2026-08-15 11:20',
      executedByName: 'Dra. Marcela Rincón',
      executedByRole: 'Brigadista Primeros Auxilios'
    },
    signatureDataUrl: MOCK_INSPECTOR_SIG_SVG,
    generalObservations: 'Dotación completa, insumos vigentes, sin novedades.',
    createdAt: '2026-08-15',
    updatedAt: '2026-08-15',
    items: [
      {
        criterionId: 'c-bot-1',
        section: 'Dotación Res. 0705 de 2007',
        code: '1',
        question: 'Gabinete limpio, sellado, accesible y debidamente señalizado con cruz verde/blanca.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-2',
        section: 'Dotación Res. 0705 de 2007',
        code: '2',
        question: 'Elementos antisépticos y de curación vigentes (sin vencimiento cumplido).',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-3',
        section: 'Dotación Res. 0705 de 2007',
        code: '3',
        question: 'Guantes de látex/nitrilo descartables, tapabocas y gafas de protección biológica.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-bot-4',
        section: 'Dotación Res. 0705 de 2007',
        code: '4',
        question: 'Inventario físico y formato de control de consumo diligenciado al día.',
        response: 'CONFORME'
      }
    ]
  },
  // Inspecciones de Planta y Áreas Generales
  {
    id: 'ins-rec-001',
    code: 'INS-2026-0048',
    templateId: 'tpl-general-01',
    templateName: 'Inspección general de seguridad',
    category: 'SEGURIDAD_GENERAL',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-03-05',
    executionDate: '2026-03-05',
    areaLocation: 'Planta Principal - Nave de Ensamble y Mecanizado',
    optionalAssetTag: 'LOC-PROD-01',
    inspectorSst: 'Carolina Pérez (Líder SST)',
    inspectorCopasst: 'Carlos Ramírez (Rep. COPASST)',
    inspectorSupervisor: 'Ing. Mateo Morales (Supervisor Área)',
    totalCriteria: 28,
    conformingCount: 26,
    nonConformingCount: 2,
    notApplicableCount: 0,
    complianceScore: 93,
    findingsCount: 2,
    criticalFindings: 0,
    highFindings: 1,
    mediumFindings: 1,
    lowFindings: 0,
    acpmActionsGenerated: 1,
    signatures: { sstSigned: true, copasstSigned: true, supervisorSigned: true },
    generalObservations: 'Buen orden general. Se detectó derrame menor de aceite cerca de torno CNC y un pasillo secundario con cajas apiladas.',
    createdAt: '2026-03-01',
    updatedAt: '2026-03-05',
    items: [
      {
        criterionId: 'c-gen-101',
        section: '1. Orden y aseo (5S)',
        code: '1.1',
        question: 'Los pasillos y zonas de tránsito se encuentran libres de obstáculos, cajas o materiales.',
        response: 'NO_CONFORME',
        observations: 'Pasillo intermedio entre líneas 2 y 3 con 4 cajas de cartón sin ubicar.',
        photoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800',
        photos: ['https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800'],
        findingCriticality: 'MEDIO',
        generatedFindingId: 'FIND-INS-001',
        generatedAcpmCode: 'ACPM-2026-014'
      },
      {
        criterionId: 'c-gen-102',
        section: '1. Orden y aseo (5S)',
        code: '1.2',
        question: 'Los pisos se encuentran secos, limpios, sin charcos de agua, aceite o residuos resbaladizos.',
        response: 'NO_CONFORME',
        observations: 'Goteo de aceite refrigerante en piso frente a máquina fresadora.',
        photoUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800',
        photos: ['https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800'],
        findingCriticality: 'ALTO',
        generatedFindingId: 'FIND-INS-002',
        generatedAcpmCode: 'ACPM-2026-015'
      },
      {
        criterionId: 'c-gen-103',
        section: '1. Orden y aseo (5S)',
        code: '1.3',
        question: 'Demarcación perimetral de áreas operativas, almacenamiento y tránsito peatonal en buen estado.',
        response: 'CONFORME'
      },
      {
        criterionId: 'c-gen-401',
        section: '4. Rutas y salidas de emergencia',
        code: '4.1',
        question: 'Puertas de salida de emergencia destrabadas y sin candados durante la jornada de trabajo.',
        response: 'CONFORME'
      }
    ]
  },
  {
    id: 'ins-rec-002',
    code: 'INS-2026-0047',
    templateId: 'tpl-extintores-02',
    templateName: 'Extintores y equipos de emergencia',
    category: 'EQUIPOS_EMERGENCIA',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-03-07',
    executionDate: '2026-03-07',
    areaLocation: 'Bodega Central de Despachos y Racks',
    optionalAssetTag: 'EXT-BOD-001...018',
    inspectorSst: 'Carolina Pérez (Líder SST)',
    inspectorCopasst: 'Marta Gómez (Vigía SST)',
    totalCriteria: 22,
    conformingCount: 19,
    nonConformingCount: 3,
    notApplicableCount: 0,
    complianceScore: 86,
    findingsCount: 3,
    criticalFindings: 1,
    highFindings: 2,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 2,
    signatures: { sstSigned: true, copasstSigned: true, supervisorSigned: false },
    generalObservations: '18 extintores inspeccionados. Uno con manómetro en descarga y dos con estibas bloqueando el acceso.',
    createdAt: '2026-03-01',
    updatedAt: '2026-03-07',
    items: [
      {
        criterionId: 'c-ext-102',
        section: '1. Ubicación y accesibilidad',
        code: '1.2',
        question: 'Área frente al extintor completamente despejada en un radio mínimo de 1 metro.',
        response: 'NO_CONFORME',
        observations: 'Extintor No. 6 obstruido por estiba con producto terminado.',
        photoUrl: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800',
        photos: ['https://images.unsplash.com/photo-1563245372-f21724e3856d?w=800'],
        findingCriticality: 'ALTO',
        generatedFindingId: 'FIND-INS-003',
        generatedAcpmCode: 'ACPM-2026-016'
      },
      {
        criterionId: 'c-ext-202',
        section: '2. Estado físico y mecánico del extintor',
        code: '2.2',
        question: 'Manómetro con aguja indicadora dentro de la zona verde de presión operativa.',
        response: 'NO_CONFORME',
        observations: 'Extintor No. 12 PQS de 20 lbs con aguja en zona roja de descarga.',
        photoUrl: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800',
        photos: ['https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800'],
        findingCriticality: 'CRITICO',
        generatedFindingId: 'FIND-INS-004',
        generatedAcpmCode: 'ACPM-2026-017'
      }
    ]
  },
  {
    id: 'ins-rec-003',
    code: 'INS-2026-0046',
    templateId: 'tpl-epp-03',
    templateName: 'Elementos de protección personal (EPP)',
    category: 'EPP',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-03-10',
    executionDate: '2026-03-10',
    areaLocation: 'Taller de Soldadura y Corte Térmico',
    inspectorSst: 'Carolina Pérez (Líder SST)',
    totalCriteria: 20,
    conformingCount: 19,
    nonConformingCount: 1,
    notApplicableCount: 0,
    complianceScore: 95,
    findingsCount: 1,
    criticalFindings: 0,
    highFindings: 1,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 1,
    signatures: { sstSigned: true, copasstSigned: false, supervisorSigned: true },
    generalObservations: 'Cumplimiento adecuado. Un ayudante sin monogafas transparentes al realizar pulido.',
    createdAt: '2026-03-02',
    updatedAt: '2026-03-10',
    items: []
  },
  {
    id: 'ins-rec-004',
    code: 'INS-2026-0045',
    templateId: 'tpl-electricas-04',
    templateName: 'Instalaciones eléctricas (RETIE)',
    category: 'ELECTRICAS',
    system: 'SST',
    status: 'REALIZADA',
    scheduledDate: '2026-03-12',
    executionDate: '2026-03-12',
    areaLocation: 'Subestación y Tableros Generales',
    inspectorSst: 'Ing. Fabio Celis (Ingeniero Eléctrico)',
    totalCriteria: 25,
    conformingCount: 24,
    nonConformingCount: 1,
    notApplicableCount: 0,
    complianceScore: 96,
    findingsCount: 1,
    criticalFindings: 1,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 1,
    signatures: { sstSigned: true, copasstSigned: true, supervisorSigned: true },
    generalObservations: 'Tablero T-03 con cerradura averiada y puerta abierta.',
    createdAt: '2026-03-01',
    updatedAt: '2026-03-12',
    items: []
  },
  {
    id: 'ins-rec-005',
    code: 'INS-2026-0044',
    templateId: 'tpl-maquinas-05',
    templateName: 'Máquinas, herramientas y equipos',
    category: 'MAQUINAS_HERRAMIENTAS',
    system: 'SST',
    status: 'EN_EJECUCION',
    scheduledDate: '2026-03-15',
    executionDate: '2026-03-15',
    areaLocation: 'Línea de Prensas y Troquelado',
    inspectorSst: 'Carolina Pérez (Líder SST)',
    totalCriteria: 27,
    conformingCount: 12,
    nonConformingCount: 1,
    notApplicableCount: 0,
    complianceScore: 92,
    findingsCount: 1,
    criticalFindings: 1,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 1,
    signatures: { sstSigned: false, copasstSigned: false, supervisorSigned: false },
    generalObservations: 'Inspección en curso. Se verificaron guardas de prensas 1 a 4.',
    createdAt: '2026-03-10',
    updatedAt: '2026-03-15',
    items: []
  },
  {
    id: 'ins-rec-006',
    code: 'INS-2026-0043',
    templateId: 'tpl-vehiculos-11',
    templateName: 'Inspección preoperacional de vehículos (PESV)',
    category: 'VEHICULOS',
    system: 'PESV',
    status: 'EN_EJECUCION',
    scheduledDate: '2026-03-16',
    executionDate: '2026-03-16',
    areaLocation: 'Flota de Camiones de Distribución (Sede Principal)',
    inspectorSst: 'Javier Restrepo (Coordinador Flota)',
    totalCriteria: 26,
    conformingCount: 18,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 100,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    signatures: { sstSigned: false, copasstSigned: false, supervisorSigned: false },
    generalObservations: 'Revisión matutina preoperacional de 6 camiones en patio.',
    createdAt: '2026-03-16',
    updatedAt: '2026-03-16',
    items: []
  },
  {
    id: 'ins-rec-007',
    code: 'INS-2026-0042',
    templateId: 'tpl-almacenamiento-07',
    templateName: 'Almacenamiento seguro y bodegas',
    category: 'ALMACENAMIENTO',
    system: 'SST',
    status: 'EN_EJECUCION',
    scheduledDate: '2026-03-18',
    areaLocation: 'Bodega de Materias Primas',
    inspectorSst: 'Carolina Pérez',
    totalCriteria: 22,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-03-12',
    updatedAt: '2026-03-12',
    items: []
  },
  {
    id: 'ins-rec-008',
    code: 'INS-2026-0041',
    templateId: 'tpl-quimicas-08',
    templateName: 'Sustancias químicas y SGA',
    category: 'SUSTANCIAS_QUIMICAS',
    system: 'SST',
    status: 'PROGRAMADA',
    scheduledDate: '2026-03-20',
    areaLocation: 'Laboratorio de Calidad y Mezclas',
    inspectorSst: 'Química Industrial / SST',
    totalCriteria: 24,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-03-01',
    updatedAt: '2026-03-01',
    items: []
  },
  {
    id: 'ins-rec-009',
    code: 'INS-2026-0040',
    templateId: 'tpl-ergonomia-06',
    templateName: 'Puestos de trabajo y ergonomía',
    category: 'ERGONOMIA',
    system: 'SST',
    status: 'PROGRAMADA',
    scheduledDate: '2026-03-22',
    areaLocation: 'Edificio Administrativo - Oficinas Piso 2',
    inspectorSst: 'Fisioterapeuta SST',
    totalCriteria: 18,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-03-01',
    updatedAt: '2026-03-01',
    items: []
  },
  {
    id: 'ins-rec-010',
    code: 'INS-2026-0039',
    templateId: 'tpl-botiquines-09',
    templateName: 'Botiquines de primeros auxilios (Res. 0705/2007)',
    category: 'BOTIQUINES',
    system: 'SST',
    status: 'PROGRAMADA',
    scheduledDate: '2026-03-24',
    areaLocation: 'Toda la Empresa - 8 Botiquines Tipo B',
    inspectorSst: 'Brigada de Primeros Auxilios',
    totalCriteria: 16,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-03-01',
    updatedAt: '2026-03-01',
    items: []
  },
  {
    id: 'ins-rec-011',
    code: 'INS-2026-0038',
    templateId: 'tpl-rutas-10',
    templateName: 'Rutas de evacuación y salidas de emergencia',
    category: 'RUTAS_EVACUACION',
    system: 'SST',
    status: 'PROGRAMADA',
    scheduledDate: '2026-03-26',
    areaLocation: 'Naves 1, 2, 3 y Salidas Perimetrales',
    inspectorSst: 'Brigada de Evacuación / SST',
    totalCriteria: 18,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-03-01',
    updatedAt: '2026-03-01',
    items: []
  },
  {
    id: 'ins-rec-012',
    code: 'INS-2026-0037',
    templateId: 'tpl-ambientales-12',
    templateName: 'Condiciones ambientales e higiénicas',
    category: 'CONDICIONES_AMBIENTALES',
    system: 'AMBIENTAL',
    status: 'PROGRAMADA',
    scheduledDate: '2026-03-28',
    areaLocation: 'Puntos Ecológicos y Acopio Central de Residuos',
    inspectorSst: 'Líder Ambiental',
    totalCriteria: 16,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-03-01',
    updatedAt: '2026-03-01',
    items: []
  },
  // Vencidas (3)
  {
    id: 'ins-rec-013',
    code: 'INS-2026-0036',
    templateId: 'tpl-general-01',
    templateName: 'Inspección general de seguridad',
    category: 'SEGURIDAD_GENERAL',
    system: 'SST',
    status: 'VENCIDA',
    scheduledDate: '2026-02-15',
    areaLocation: 'Sede Norte - Bodega Externa',
    inspectorSst: 'Coordinador Sede Norte',
    totalCriteria: 28,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-02-01',
    updatedAt: '2026-02-16',
    items: []
  },
  {
    id: 'ins-rec-014',
    code: 'INS-2026-0035',
    templateId: 'tpl-extintores-02',
    templateName: 'Extintores y equipos de emergencia',
    category: 'EQUIPOS_EMERGENCIA',
    system: 'SST',
    status: 'VENCIDA',
    scheduledDate: '2026-02-20',
    areaLocation: 'Parqueadero y Patio de Maniobras',
    inspectorSst: 'Brigadista Asignado',
    totalCriteria: 22,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-02-01',
    updatedAt: '2026-02-21',
    items: []
  },
  {
    id: 'ins-rec-015',
    code: 'INS-2026-0034',
    templateId: 'tpl-epp-03',
    templateName: 'Elementos de protección personal (EPP)',
    category: 'EPP',
    system: 'SST',
    status: 'VENCIDA',
    scheduledDate: '2026-02-25',
    areaLocation: 'Área de Pintura y Acabados',
    inspectorSst: 'Supervisor Pintura',
    totalCriteria: 20,
    conformingCount: 0,
    nonConformingCount: 0,
    notApplicableCount: 0,
    complianceScore: 0,
    findingsCount: 0,
    criticalFindings: 0,
    highFindings: 0,
    mediumFindings: 0,
    lowFindings: 0,
    acpmActionsGenerated: 0,
    createdAt: '2026-02-01',
    updatedAt: '2026-02-26',
    items: []
  }
];
