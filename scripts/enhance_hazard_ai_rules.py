# -*- coding: utf-8 -*-
import sys

enhanced_hazard_rules_code = '''// src/lib/hazard-ai-rules.ts
// Motor Asistente de IA HSEQ para Identificación de Peligros y Medidas de Intervención GTC 45
// Conforme a: Decreto 1072 de 2015 Art. 2.2.4.6.15 y 2.2.4.6.24, Resolución 0312 de 2019 Estándar 4.1.1 y GTC 45
// AGAE SOLUTIONS

import { HazardClassificationType } from '@/types/hazards-identification';

export interface HazardAiRecommendationResult {
  classification: HazardClassificationType;
  subType?: string;
  applicableLegalNorm: string;
  normSummary: string;
  suggestedCauses: string;
  suggestedEffects: string;
  suggestedWorstConsequence: string;
  existingControls: {
    source: string;
    medium: string;
    worker: string;
  };
  hierarchyMeasures: {
    elimination: string;
    substitution: string;
    engineering: string;
    administrative: string;
    epp: string;
  };
}

/**
 * Normaliza texto para búsqueda semántica de palabras clave
 */
function cleanText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .trim();
}

/**
 * Genera efectos en salud, peor consecuencia y medidas de intervención jerarquizadas
 * altamente específicas basadas en la descripción del peligro que ingrese el profesional.
 */
export function getHazardAiRecommendations(params: {
  classification: HazardClassificationType;
  activity?: string;
  task?: string;
  description?: string;
  zone?: string;
  process?: string;
}): HazardAiRecommendationResult {
  const { classification, activity = '', task = '', description = '', zone = '', process = '' } = params;
  const descClean = cleanText(description);
  const context = cleanText(`${description} ${activity} ${task} ${zone} ${process}`);

  // Base común obligatoria en Colombia para toda la matriz IPEVR
  const BASE_COLOMBIAN_NORM = 'Decreto 1072 de 2015 Art. 2.2.4.6.15 • Resolución 0312 de 2019 Est. 4.1.1';

  // =========================================================================
  // 1. CONDICIONES DE SEGURIDAD
  // =========================================================================
  if (classification === 'CONDICIONES_SEGURIDAD') {
    
    // 1.1 Seguridad Vial, Transporte, Patios de Maniobras, Vehículos Automotores y Peatones
    if (/vial|vehicul|conducc|transporte|carretera|ruta|choque|colision|camion|tracto|automotor|moto|volqueta|patio|maniobra|reversa|acople|freno|transito|peaton|atropell/.test(context)) {
      const hasPedestriansOrYard = /peaton|patio|maniobra|reversa|acople|bodega/.test(context);
      
      return {
        classification,
        subType: hasPedestriansOrYard ? 'SEGURIDAD VIAL / MANIOBRAS EN PATIOS Y PEATONES' : 'SEGURIDAD VIAL / TRANSPORTE EN CARRETERA',
        applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Ley 1503 de 2011 • Ley 2251 de 2022 • Resolución 40595 de 2022 (Metodología del PESV) • Código Nacional de Tránsito (Ley 769/02)`,
        normSummary: 'Exige formulación y ejecución del Plan Estratégico de Seguridad Vial (PESV), mantenimiento preventivo de flota, control de velocidad y jornadas de descanso.',
        suggestedCauses: description || 'Operación y conducción de vehículos automotores con interacción de peatones, maniobras en reversa o circulación en vías públicas.',
        suggestedEffects: hasPedestriansOrYard
          ? 'Politraumatismos severos, fracturas de miembros inferiores y pelvis por aprisionamiento o atropello, contusiones graves, traumatismo craneoencefálico.'
          : 'Politraumatismos múltiples, fracturas complejas, contusiones toracoabdominales, traumatismo craneoencefálico (TCE) severo, latigazo cervical agudo.',
        suggestedWorstConsequence: hasPedestriansOrYard
          ? 'Muerte por arrollamiento / aplastamiento vehicular o invalidez permanente total del colaborador o terceros.'
          : 'Fallecimiento por accidente de tránsito, volcadura o choque frontal; invalidez permanente de conductores y terceros.',
        existingControls: {
          source: 'Mantenimiento preventivo bimensual de vehículos y revisión técnico-mecánica vigente.',
          medium: 'Planificación de rutas seguras, telemetría GPS con alertas de velocidad y demarcación vial en patios.',
          worker: 'Licencia de conducción correspondiente, capacitación en manejo defensivo y pruebas periódicas de alcoholimetría.'
        },
        hierarchyMeasures: {
          elimination: hasPedestriansOrYard
            ? 'Segregar físicamente los corredores peatonales de las zonas de maniobra, reversa y acople de vehículos pesados en patio.'
            : 'Racionalizar rutas de viaje mediante consolidación de carga y sustitución de trayectos nocturnos por diurnos.',
          substitution: 'Renovación paulatina de flota incorporando vehículos con sistemas ADAS (asistencia de frenado de emergencia, detección de puntos ciegos y sensores 360°).',
          engineering: hasPedestriansOrYard
            ? 'Instalar alarmas sonoras y lumínicas de reversa en todos los vehículos, sensores perimetrales de proximidad, espejos convexos en esquinas ciegas y reductores de velocidad en patio (máx. 10 km/h).'
            : 'Instalar cámaras de control de fatiga y somnolencia en cabina, limitadores electrónicos de velocidad por software y frenos ABS con control de estabilidad (ESP).',
          administrative: hasPedestriansOrYard
            ? 'Procedimiento operativo de reversa obligatoria con señalero/palafrenero acreditado, prohibición estricta de peatones en radio de giro de vehículos y plan de tráfico interno del PESV.'
            : 'Política de regulación de velocidad, jornada máxima de conducción de 8 horas continuas con pausas activas obligatorias de 15 minutos cada 3 horas, e inspección preoperacional diaria de frenos y neumáticos.',
          epp: 'Chaleco reflectivo de alta visibilidad clase 2 permanente (norma ANSI/ISEA 107) para conductores y personal en patio, calzado de seguridad con puntera de protección y silbato de alerta.'
        }
      };
    }

    // 1.2 Trabajo Seguro en Alturas
    if (/altura|andamio|cubierta|escalera|techo|poste|canastilla|arnes|caida|viga|fachada|abismo|foso/.test(context)) {
      return {
        classification,
        subType: 'TRABAJO EN ALTURAS',
        applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 4272 de 2021 (Reglamento de Seguridad para Protección Contra Caídas en Alturas) • Resolución 2400 de 1979 Título XI`,
        normSummary: 'Obliga a implementar sistemas de ingeniería para protección contra caídas, delimitación, certificación anual de equipos y personas calificadas.',
        suggestedCauses: description || 'Trabajos rutinarios o no rutinarios ejecutados a una altura superior a 2.0 metros sobre el nivel inferior.',
        suggestedEffects: 'Traumatismos múltiples, fracturas expuestas, traumatismo craneoencefálico severo (TCE), hemorragias internas o fallecimiento por impacto contra el suelo u objetos.',
        suggestedWorstConsequence: 'Muerte o pérdida total de capacidad laboral (invalidez permanente) por caída libre desde altura.',
        existingControls: {
          source: 'Puntos de anclaje estructurales e inspección preoperacional de equipos.',
          medium: 'Delimitación perimetral, señalización de zona de exclusión y rodapiés en andamios.',
          worker: 'Capacitación en alturas vigente (avanzado/reentrenamiento), aptitud médica ocupacional y permiso de trabajo validado.'
        },
        hierarchyMeasures: {
          elimination: 'Automatizar o realizar la tarea a nivel de suelo mediante pértigas telescópicas, drones de inspección o plataformas mecánicas fijas.',
          substitution: 'Utilizar plataformas elevadoras móviles de personal (PEMP) certificadas en lugar de escaleras manuales o andamios tubulares.',
          engineering: 'Instalar líneas de vida continuas horizontales o verticales certificadas (norma ANSI Z359.6) y barandas perimetrales fijas de 1.20 m con travesaño intermedio y rodapié.',
          administrative: 'Permiso de trabajo en alturas obligatorio (PTA), lista de verificación preoperacional de EPC/EPP y procedimiento de rescate documentado con brigadista competente.',
          epp: 'Arnés de cuerpo entero multipropósito en reata de poliéster certificado (ANSI Z359.11), eslinga con absorbedor de impacto, conectores de anclaje (Tie-off) y casco con barbuquejo de 3 o 4 puntos dieléctrico.'
        }
      };
    }

    // 1.3 Espacios Confinados
    if (/confinado|tanque|alcantarilla|silo|pozo|tuberia|camara|manhole|fosa|cisterna/.test(context)) {
      return {
        classification,
        subType: 'ESPACIOS CONFINADOS',
        applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 0491 de 2020 (Requisitos Mínimos de Seguridad para Trabajo en Espacios Confinados) • Decreto 1072 de 2015 Art. 2.2.4.6.24`,
        normSummary: 'Reglamenta el ingreso seguro, monitoreo continuo de atmósferas peligrosas, ventilación mecánica forzada, vigía exterior permanente y plan de rescate.',
        suggestedCauses: description || 'Ingreso a recintos con aberturas limitadas de entrada y salida, ventilación natural deficiente y potencial presencia de gases tóxicos.',
        suggestedEffects: 'Asfixia súbita por deficiencia de oxígeno (< 19.5%), intoxicación aguda por H₂S o CO, pérdida de consciencia, quemaduras por atmósfera inflamable.',
        suggestedWorstConsequence: 'Muerte por asfixia o intoxicación letal inmediata del entrante y personal de rescate.',
        existingControls: {
          source: 'Purga, despresurización y bloqueo físico de líneas de proceso (LOTO).',
          medium: 'Medición atmosférica inicial y ventilación mecánica forzada con extractor antichispa.',
          worker: 'Entrenamiento en espacios confinados, vigía de seguridad en boca de entrada y sistema de comunicación.'
        },
        hierarchyMeasures: {
          elimination: 'Inspección y limpieza remota mediante cámaras robóticas, toberas hidráulicas o sondas sin requerir ingreso humano.',
          substitution: 'Limpieza química hidrostática exterior en circuito cerrado.',
          engineering: 'Ventilación mecánica continua por presión positiva con extractor a prueba de explosión y trípode de acceso con malacate retráctil anticaídas.',
          administrative: 'Permiso de trabajo clase A/B para espacios confinados, monitoreo multigás continuo calibrado (O₂, LEL, CO, H₂S) y presencia obligatoria de vigía exterior permanente.',
          epp: 'Equipo de respiración autónoma (SCBA) o línea de aire asistido para atmósfera IDLH, arnés de rescate tipo Y o cruzado y detector multigás personal activo.'
        }
      };
    }

    // 1.4 Riesgo Eléctrico
    if (/electric|subestacion|alta tension|baja tension|tablero|cable|cortocircuito|retie|transformador|energiz/.test(context)) {
      return {
        classification,
        subType: 'RIESGO ELÉCTRICO',
        applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 5018 de 2019 (Seguridad en Redes e Instalaciones Eléctricas) • Reglamento Técnico de Instalaciones Eléctricas (RETIE)`,
        normSummary: 'Reglamenta las 5 Reglas de Oro de la electricidad, distancias mínimas de seguridad y competencias del personal electricista con matrícula profesional.',
        suggestedCauses: description || 'Contacto directo o indirecto con conductores energizados, fallas de aislamiento, arcos eléctricos o intervención sin desenergización previa.',
        suggestedEffects: 'Quemaduras de segundo y tercer grado por arco eléctrico, fibrilación ventricular, paro cardiorrespiratorio, tetanización muscular o fracturas secundarias a choque eléctrico.',
        suggestedWorstConsequence: 'Electrocución mortal inmediata o quemaduras graves incapacitantes de tercer grado.',
        existingControls: {
          source: 'Puestas a tierra calibradas, interruptores termomagnéticos y diferenciales (GFCI).',
          medium: 'Tableros cerrados con llave, señalización de peligro eléctrico y tapetes dieléctricos.',
          worker: 'Personal con matrícula profesional CONTE/CONALTEL, aplicación de las 5 Reglas de Oro y bloqueo LOTO.'
        },
        hierarchyMeasures: {
          elimination: 'Desenergización total, apertura de circuitos y comprobación física de ausencia de tensión antes de cualquier maniobra.',
          substitution: 'Reemplazar circuitos de control de alta potencia por sistemas de comando a bajo voltaje (24V DC).',
          engineering: 'Instalar relés ultrarrápidos de mitigación de arco eléctrico, apantallamiento de barras, barreras físicas de policarbonato IP65 y puesta a tierra equipotencial.',
          administrative: 'Protocolo de las 5 Reglas de Oro de la electricidad, procedimiento LOTO (Bloqueo/Etiquetado) con candado personal y permisos de trabajo eléctrico en caliente.',
          epp: 'Guantes dieléctricos certificados acordes al nivel de tensión con sobreguantes de vaqueta, careta facial contra arco eléctrico (cal/cm² certificada), botas dieléctricas 18 kV y ropa de algodón ignífuga (NFPA 70E).'
        }
      };
    }

    // 1.5 Mecánico / Locativo / Herramientas / Atrapamientos
    return {
      classification,
      subType: 'MECÁNICO Y LOCATIVO',
      applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 2400 de 1979 (Estatuto de Seguridad Industrial) Título II, IV y VII • NTC 4114`,
      normSummary: 'Establece normas sobre resguardos de máquinas, herramientas manuales, pisos antideslizantes, pasillos despejados y orden y aseo.',
      suggestedCauses: description || 'Puntos de atrapamiento, partes móviles sin guarda de protección, proyección de partículas o superficies de trabajo irregulares.',
      suggestedEffects: 'Heridas cortopunzantes, amputación de miembros distales, contusiones musculares severas, fracturas óseas, caídas a nivel.',
      suggestedWorstConsequence: 'Amputación traumática de extremidades o pérdida funcional permanente de dedos o manos.',
      existingControls: {
        source: 'Guardas de protección fijas en transmisiones y paradas de emergencia en máquinas.',
        medium: 'Demarcación de zonas de tránsito peatonal y cinta antideslizante en escalones.',
        worker: 'Capacitación en uso seguro de herramientas e inspecciones preoperacionales de maquinaria.'
      },
      hierarchyMeasures: {
        elimination: 'Eliminar el uso de herramientas manuales hechizas, modificadas o sin certificación de fabricante.',
        substitution: 'Reemplazar herramientas manuales de impacto por herramientas neumáticas o eléctricas de torque regulado.',
        engineering: 'Instalar guardas fijas envolventes, enclavamientos electromecánicos (interlocks de seguridad) que detengan el motor al abrir compuertas y cortinas fotoeléctricas de paro.',
        administrative: 'Procedimiento de Bloqueo y Etiquetado (LOTO) para mantenimiento e intervención de máquinas, programa de orden y aseo 5S y lista de inspección preoperacional.',
        epp: 'Guantes anticorte nivel 5 certificados (norma EN 388), gafas de seguridad de policarbonato con protección lateral antirrayadura y calzado de seguridad con puntera de acero o composite.'
      }
    };
  }

  // =========================================================================
  // 2. QUÍMICO (Sustancias, Vapores, Polvos, FDS, SGA)
  // =========================================================================
  if (classification === 'QUIMICO') {
    return {
      classification,
      subType: 'RIESGO QUÍMICO Y SGA',
      applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Decreto 1496 de 2018 (Adopción del SGA en Colombia) • Ley 55 de 1993 • Resolución 773 de 2021 • Ley 9 de 1979`,
      normSummary: 'Exige clasificación, etiquetado bajo SGA con pictogramas oficiales, disponibilidad de Fichas de Datos de Seguridad (FDS) en 16 secciones y diques antiderrame.',
      suggestedCauses: description || 'Manipulación, almacenamiento, trasvase o exposición a polvos, humos, gases, vapores o líquidos corrosivos/inflamables.',
      suggestedEffects: 'Irritación severa de vías respiratorias, dermatitis química por contacto, quemaduras dérmicas u oculares por salpicadura, intoxicación aguda o crónica sistémica.',
      suggestedWorstConsequence: 'Enfermedad laboral respiratoria crónica (silicosis, neumoconiosis, asma ocupacional), daño hepatorrenal irreversible o muerte por intoxicación aguda.',
      existingControls: {
        source: 'Sustancias almacenadas en envases originales cerrados con FDS disponible.',
        medium: 'Ventilación natural en bodegas, diques de contención y kit para derrames químicos.',
        worker: 'Etiquetado SGA con pictogramas visibles y capacitación en interpretación de FDS.'
      },
      hierarchyMeasures: {
        elimination: 'Eliminar el uso de sustancias químicas clasificadas como carcinógenas o mutagénicas categoría 1A/1B según IARC.',
        substitution: 'Sustituir solventes clorados o base hidrocarburo por desengrasantes acuosos biodegradables con pH neutro.',
        engineering: 'Instalar sistema de extracción localizada en el punto de emisión química (campana extractora), diques de contención estancos y gabinetes ignífugos ventilados para inflamables.',
        administrative: 'Matriz de compatibilidad química actualizada, procedimiento de trasvase seguro con puesta a tierra, capacitación en FDS (16 secciones) y rotulado estricto SGA.',
        epp: 'Respirador de media cara o cara completa con cartuchos químicos específicos para vapores orgánicos / gases ácidos (NIOSH), guantes de nitrilo, butilo o neopreno según FDS, delantal de PVC y monogafas herméticas antisalpicaduras.'
      }
    };
  }

  // =========================================================================
  // 3. FÍSICO (Ruido, Iluminación, Vibración, Temperaturas)
  // =========================================================================
  if (classification === 'FISICO') {
    if (/ruido|sonido|decibel|sordera|audiometria|compresor|sierra|prensa|maquinaria/.test(context)) {
      return {
        classification,
        subType: 'RUIDO OCUPACIONAL',
        applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 1792 de 1990 (Valores Límites Permisibles para Ruido: 85 dBA para 8h) • Resolución 2400 de 1979 Art. 88-92`,
        normSummary: 'Establece los límites máximos permitidos de exposición a ruido continuo e intermitente y obliga a mediciones higiénicas (sonometrías/dosimetrías).',
        suggestedCauses: description || 'Operación continuada de maquinaria rotativa, compresores, motores o herramientas de impacto sin control acústico.',
        suggestedEffects: 'Hipoacusia neurosensorial inducida por ruido bilateral e irreversible, acúfenos (tinnitus permanente), fatiga auditiva, hipertensión e irritabilidad laboral.',
        suggestedWorstConsequence: 'Sordera profesional permanente e incapacitante (hipoacusia neurosensorial severa bilateral).',
        existingControls: {
          source: 'Mantenimiento de rodamientos y anclajes antivibratorios en equipos.',
          medium: 'Cabinas de aislamiento acústico o separación espacial del operario.',
          worker: 'Protección auditiva tipo copa o inserción y audiometrías ocupacionales de seguimiento.'
        },
        hierarchyMeasures: {
          elimination: 'Sustituir procesos de corte o impacto por corte hidráulico o asistido de baja emisión sonora.',
          substitution: 'Adquirir maquinaria o motores con certificación de baja emisión acústica (< 75 dBA).',
          engineering: 'Instalar silenciadores en escapes de aire comprimido, cerramientos acústicos fonoabsorbentes y soportes elastoméricos antivibración en motores.',
          administrative: 'Programa de vigilancia epidemiológica de conservación auditiva (PVE-CA), rotación de trabajadores para limitar dosis diaria de ruido y dosimetrías higiénicas anuales.',
          epp: 'Protectores auditivos de inserción en silicona moldeable (NRR mínimo 25 dB) o tipo copa dieléctricos de alta atenuación (NRR 27-30 dB) con prueba de ajuste.'
        }
      };
    }

    if (/iluminac|luz|lux|penumbra|deslumbramiento/.test(context)) {
      return {
        classification,
        subType: 'ILUMINACIÓN DEFICIENTE O EXCESIVA',
        applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 2400 de 1979 Art. 79-87 • Reglamento Técnico de Iluminación y Alumbrado Público (RETILAP)`,
        normSummary: 'Fija niveles mínimos de iluminancia (Lux) según la exigencia visual de la tarea y uniformidad en planos de trabajo.',
        suggestedCauses: description || 'Luminarias defectuosas, niveles de iluminancia inferiores a los requeridos por la tarea visual o contrastes excesivos.',
        suggestedEffects: 'Fatiga visual (astenoopía), cefaleas recurrentes, sequedad ocular, visión borrosa temporal, mayor propensión a cometer errores operativos y accidentes.',
        suggestedWorstConsequence: 'Deterioro visual crónico y accidentes graves por visión deficiente de partes móviles o desniveles.',
        existingControls: {
          source: 'Limpieza periódica de difusores y reemplazo de tubos fluorescentes por luminarias LED.',
          medium: 'Aprovechamiento de luz natural con claraboyas y pintura blanca en techos.',
          worker: 'Exámenes optométricos de ingreso y periódicos.'
        },
        hierarchyMeasures: {
          elimination: 'Eliminar fuentes de deslumbramiento directo o reflejo en pantallas y planos de trabajo.',
          substitution: 'Reemplazar lámparas tradicionales por paneles LED de luz blanca neutra con índice de reproducción cromática CRI > 80.',
          engineering: 'Diseño fotométrico de iluminación general y focos direccionales articulados en puestos de inspección técnica (> 500 Lux).',
          administrative: 'Programa de mantenimiento y limpieza trimestral de luminarias y medición con luxómetro calibrado.',
          epp: 'Lentes con filtro antirreflejo y protección contra fatiga visual o radiación UV según aplique.'
        }
      };
    }

    // Físico General (Vibraciones, Temperaturas extremas)
    return {
      classification,
      subType: 'FACTORES FÍSICOS AMBIENTALES',
      applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 2400 de 1979 Título III • NTC 5254`,
      normSummary: 'Reglamenta límites de exposición ambiental a vibraciones, calor, frío y radiaciones no ionizantes.',
      suggestedCauses: description || 'Exposición a vibración mano-brazo o cuerpo entero, estrés térmico por calor o frío en ambientes operativos.',
      suggestedEffects: 'Síndrome de Raynaud (dedo blanco), lumbalgias mecánicas por vibración, golpe de calor, deshidratación severa o hipotermia.',
      suggestedWorstConsequence: 'Patología osteoarticular incapacitante, shock térmico agudo o falla multisistémica.',
      existingControls: {
        source: 'Amortiguadores en asientos de vehículos y aislamiento térmico de tuberías.',
        medium: 'Ventilación forzada y zonas de sombra para hidratación.',
        worker: 'Puntos de hidratación permanente y pausas de aclimatación.'
      },
      hierarchyMeasures: {
        elimination: 'Automatizar tareas con vibración intensa o exposición directa a fuentes de calor radiante.',
        substitution: 'Herramientas con mangos ergonómicos y amortiguadores antivibración integrados.',
        engineering: 'Asientos con suspensión neumática en tractocamiones y aislamiento térmico de tuberías de vapor o calderas.',
        administrative: 'Régimen de trabajo-descanso por índice WBGT, rotación de personal, suministro de bebidas hidratantes y pausas de aclimatación.',
        epp: 'Guantes antivibratorios certificados (ISO 10819), ropa térmica transpirable y calzado con suela anticalórica o dieléctrica.'
      }
    };
  }

  // =========================================================================
  // 4. BIOMECÁNICO (Posturas, Cargas, Movimientos Repetitivos)
  // =========================================================================
  if (classification === 'BIOMECANICO') {
    return {
      classification,
      subType: 'ERGONOMÍA Y BIOMECÁNICA',
      applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 2400 de 1979 Art. 388-397 (Levantamiento y Transporte Manual de Cargas) • NTC 5693-1 / NTC 5693-2 • NTC 3955`,
      normSummary: 'Limita el levantamiento de carga manual a 25 kg en hombres y 12.5 kg en mujeres en condiciones ideales; exige ayudas mecánicas y pausas activas.',
      suggestedCauses: description || 'Manipulación manual de cargas pesadas o voluminosas, posturas prolongadas estáticas (bípeda o sedente), movimientos repetitivos de miembros superiores sin pausas.',
      suggestedEffects: 'Desórdenes musculoesqueléticos (DME), lumbalgias agudas y crónicas, espasmos paravertebrales, hernias discales, síndrome del túnel carpiano, tendinitis de manguito rotador.',
      suggestedWorstConsequence: 'Incapacidad permanente parcial por hernia discal lumbosacra o lesión osteomuscular compresiva de columna vertebral.',
      existingControls: {
        source: 'Cajas con manijas y pesos estandarizados inferiores a 25 kg.',
        medium: 'Mesas y planos de trabajo a la altura de los codos del operario.',
        worker: 'Programa de pausas activas diarias y capacitación en higiene postural y técnica de levantamiento.'
      },
      hierarchyMeasures: {
        elimination: 'Automatizar el paletizado y cargue pesado mediante brazos robóticos, polipastos mecánicos o bandas transportadoras.',
        substitution: 'Reemplazar bultos de 50 kg por presentaciones comerciales fraccionadas de 25 kg o granel asistido.',
        engineering: 'Suministro de carretillas hidráulicas (zorras/estibadoras), mesas elevadoras de tijera para ajuste de altura y transportadores de rodillos.',
        administrative: 'Rotación entre puestos de trabajo con diferente exigencia postural, programa de pausas activas dirigidas dos veces al día y programa de vigilancia biomecánica (PVE-DME).',
        epp: 'Calzado ergonómico con suela antifatiga amortiguada con absorción de impacto y guantes con recubrimiento de látex corrugado para agarre seguro.'
      }
    };
  }

  // =========================================================================
  // 5. PSICOSOCIAL (Carga mental, Jornada, Batería Psicosocial, Acoso)
  // =========================================================================
  if (classification === 'PSICOSOCIAL') {
    return {
      classification,
      subType: 'FACTORES DE RIESGO PSICOSOCIAL',
      applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Resolución 2764 de 2022 (Batería de Instrumentos de Evaluación del Riesgo Psicosocial) • Resolución 2404 de 2019 • Ley 1010 de 2006 (Acoso Laboral)`,
      normSummary: 'Obliga a aplicar periódicamente la Batería oficial del Ministerio de Trabajo por psicólogo con posgrado y licencia SST, y ejecutar planes de intervención.',
      suggestedCauses: description || 'Sobrecarga cuantitativa o cualitativa de tareas, ambigüedad de rol, jornadas extensas sin descanso, bajo control sobre el trabajo o relaciones interpersonales conflictivas.',
      suggestedEffects: 'Estrés laboral crónico, síndrome de Burnout (agotamiento emocional y despersonalización), ansiedad reactiva, trastornos del sueño (insomnio), gastritis nerviosa.',
      suggestedWorstConsequence: 'Trastorno depresivo mayor, crisis de angustia o ideación suicida con pérdida total de capacidad laboral.',
      existingControls: {
        source: 'Definición clara de manual de funciones y responsabilidades por puesto.',
        medium: 'Comité de Convivencia Laboral (CCL) constituido con buzón confidencial de quejas.',
        worker: 'Talleres de manejo del estrés, comunicación asertiva y resolución pacífica de conflictos.'
      },
      hierarchyMeasures: {
        elimination: 'Eliminar ambigüedades en la asignación de responsabilidades y suprimir horas extras desreguladas o sobretiempos continuos.',
        substitution: 'Flexibilización de horarios, trabajo en casa cuando aplique y redistribución equitativa de cargas operativas.',
        engineering: 'Optimización de software y plataformas digitales para evitar reprocesos administrativos y saturación informativa.',
        administrative: 'Aplicación de la Batería de Riesgo Psicosocial del MinTrabajo, política de desconexión laboral (Ley 2191), protocolo de prevención del acoso laboral y talleres de liderazgo positivo.',
        epp: 'No aplica EPP físico. Se aplican medidas organizacionales de bienestar, clima laboral y primeros auxilios psicológicos.'
      }
    };
  }

  // =========================================================================
  // 6. BIOLÓGICO (Microorganismos, Virus, Bacterias, Fluidos)
  // =========================================================================
  if (classification === 'BIOLOGICO') {
    return {
      classification,
      subType: 'AGENTES BIOLÓGICOS',
      applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Decreto 1477 de 2014 (Tabla de Enfermedades Laborales) • Ley 9 de 1979 • Resolución 2400 de 1979`,
      normSummary: 'Exige protocolos de bioseguridad, esquema de vacunación ocupacional, disposición de residuos biocontaminados (PGIRASA) y elementos de protección biológica.',
      suggestedCauses: description || 'Contacto con fluidos corporales, secreciones biológicas, residuos anatomopatológicos, vectores (mosquitos/roedores) o aguas residuales.',
      suggestedEffects: 'Infecciones respiratorias agudas, hepatitis viral B/C, tétanos, parasitosis gastrointestinal, micosis dérmica, leptospirosis transmitida por vectores.',
      suggestedWorstConsequence: 'Enfermedad infecciosa grave (sepsis, hepatitis viral crónica o tétanos) con riesgo de muerte o daño hepático permanente.',
      existingControls: {
        source: 'Esterilización y desinfección de superficies con amonios cuaternarios o hipoclorito.',
        medium: 'Canecas con pedal y bolsa roja para residuos biológicos, dispensadores de gel antibacterial.',
        worker: 'Esquema de vacunación ocupacional completo (Hepatitis B, Tétanos, Influenza) y lavado de manos.'
      },
      hierarchyMeasures: {
        elimination: 'Sustituir procedimientos de limpieza manual por sistemas automáticos de desinfección térmica o hidrolavado asistido.',
        substitution: 'Utilizar desinfectantes de alto nivel de baja toxicidad química y biodegradables.',
        engineering: 'Dispensadores de agua y jabón con sensor infrarrojo sin contacto, barreras físicas de acrílico y cuarto exclusivo de residuos biológicos con refrigeración.',
        administrative: 'Protocolo de bioseguridad institucional, plan de gestión integral de residuos hospitalarios y similares (PGIRASA) y seguimiento estricto al carné de vacunas.',
        epp: 'Guantes de nitrilo o látex estériles, mascarilla de alta eficiencia N95/FFP2 para aerosoles, bata antifluido manga larga y monogafas herméticas de policarbonato.'
      }
    };
  }

  // =========================================================================
  // 7. FENÓMENOS NATURALES (Sismos, Vendavales, Inundaciones)
  // =========================================================================
  return {
    classification,
    subType: 'FENÓMENOS NATURALES Y EMERGENCIAS',
    applicableLegalNorm: `${BASE_COLOMBIAN_NORM} • Decreto 1072 de 2015 Art. 2.2.4.6.25 (Plan de Prevención, Preparación y Respuesta ante Emergencias) • Ley 1523 de 2012`,
    normSummary: 'Obliga a formular el Plan de Emergencias, conformar y entrenar la brigada de emergencia, realizar simulacros anuales y señalización de evacuación.',
    suggestedCauses: description || 'Amenazas naturales externas como movimientos sísmicos, vendavales, granizadas, inundaciones por desbordamiento o tormentas eléctricas.',
    suggestedEffects: 'Aplastamiento por colapso estructural, politraumatismos, heridas cortantes por caída de vidrios o mampostería, crisis de pánico colectiva y asfixia.',
    suggestedWorstConsequence: 'Víctimas mortales múltiples, atrapamiento por colapso estructural severo y pérdida total de instalaciones.',
    existingControls: {
      source: 'Mantenimiento estructural de techos, bajantes y redes de drenaje pluvial.',
      medium: 'Rutas de evacuación señalizadas, luces de emergencia, puntos de encuentro delimitados y botiquines.',
      worker: 'Brigada de emergencias conformada y simulacro nacional anual ejecutado.'
    },
    hierarchyMeasures: {
      elimination: 'No construir ni operar bodegas o patios en zonas de alta susceptibilidad a inundación o rondas hídricas no autorizadas.',
      substitution: 'Reemplazar tejas pesadas de asbesto o fibrocemento deterioradas por cubiertas termoacústicas livianas y sismorresistentes.',
      engineering: 'Instalar sistema integral de pararrayos con malla a tierra certificada, anclajes sismorresistentes en estanterías pesadas y compuertas antirretorno de aguas lluvias.',
      administrative: 'Plan de Emergencias actualizado, conformación y capacitación periódica de la brigada integral (evacuación, primeros auxilios y conatos) y simulacros de evacuación evaluados.',
      epp: 'Equipamiento completo para la brigada: cascos con barbuquejo, chalecos reflectivos de identificación, guantes de rescate en vaqueta, linternas antiexplosión y silbatos.'
    }
  };
}
'''

with open('src/lib/hazard-ai-rules.ts', 'w', encoding='utf-8') as f:
    f.write(enhanced_hazard_rules_code)

print("hazard-ai-rules.ts enhanced successfully!")
