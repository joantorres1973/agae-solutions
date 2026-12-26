'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import {
  Sparkles,
  X,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Edit3,
  Trash2,
  Wand2,
  HelpCircle,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  FileText,
  RotateCcw,
  Send,
  Sliders,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { getHazardAiRecommendations } from '@/lib/hazard-ai-rules';
import { getGeminiStatus, askGeminiSst } from '@/lib/gemini-client';

export interface AiSuggestionResult {
  id: string;
  category: string;
  title: string;
  targetField: string;
  content: string;
  structuredDetails?: {
    cincoPorques?: string[];
    ishikawa?: {
      manoDeObra?: string;
      metodo?: string;
      maquina?: string;
      material?: string;
      medioAmbiente?: string;
      medida?: string;
    };
    jerarquiaGtc45?: {
      eliminacion?: string;
      sustitucion?: string;
      ingenieria?: string;
      administrativo?: string;
      epp?: string;
    };
    accionInmediata?: string;
    accionCorrectiva?: string;
    metodoVerificacion?: string;
    presupuestoEstimado?: number;
    legalNorm?: string;
    normSummary?: string;
    causes?: string;
    effects?: string;
    worstConsequence?: string;
    existingControls?: {
      source: string;
      medium: string;
      worker: string;
    };
  };
  generatedAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  suggestion?: AiSuggestionResult;
}

export const ContextualAiAssistant: React.FC = () => {
  const { activeTab, findings, acpmActions, organization, showNotification } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedPromptType, setSelectedPromptType] = useState<string>('auto');
  const [customQuery, setCustomQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Current active suggestion waiting for user decision
  const [currentSuggestion, setCurrentSuggestion] = useState<AiSuggestionResult | null>(null);

  // Modal for "Editar antes de utilizar"
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editedText, setEditedText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  useEffect(() => {
    getGeminiStatus().then(st => {
      setGeminiConfigured(st.configured);
    });
  }, []);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isGenerating, isOpen, isMinimized]);

  // Listen for custom trigger events to open the AI assistant
  useEffect(() => {
    const handleOpenEvent = (e?: Event) => {
      const customEvt = e as CustomEvent<{ targetPrompt?: string; hazardContext?: any }>;
      setIsOpen(true);
      setIsMinimized(false);
      if (customEvt?.detail?.targetPrompt) {
        setSelectedPromptType(customEvt.detail.targetPrompt);
        handleGenerate(customEvt.detail.targetPrompt, customEvt.detail.hazardContext);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('agae-open-ai-assistant', handleOpenEvent);
      return () => window.removeEventListener('agae-open-ai-assistant', handleOpenEvent);
    }
  }, []);

  // Context name according to activeTab
  const getModuleName = (tab: string) => {
    switch (tab) {
      case 'riesgos':
      case 'hazards':
        return 'Matriz de Peligros (GTC 45)';
      case 'mi-gestion':
      case 'tasks':
      case 'gestion':
        return 'Cronograma y Agenda SG-SST';
      case 'acpm':
      case 'acciones':
        return 'Matriz de ACPM';
      case 'sst':
        return 'SG-SST (Dec. 1072 & Res. 0312)';
      case 'assets':
      case 'activos':
        return 'Equipos y Mantenimiento';
      case 'evidences':
      case 'documentos':
      case 'documents':
        return 'Listado Maestro de Documentos';
      case 'audits':
        return 'Auditoría Interna del SG-SST';
      case 'environmental':
      case 'ambiental':
        return 'Sistema de Gestión Ambiental';
      case 'pesv':
        return 'Seguridad Vial (PESV - Res. 40595)';
      case 'iso':
        return 'Sistema Integrado ISO';
      case 'dashboard':
      case 'inicio':
        return 'Panel Principal del SG-SST';
      case 'trabajadores':
      case 'workers':
        return 'Base Maestra de Trabajadores';
      case 'inspecciones':
      case 'inspections':
        return 'Programa de Inspecciones de Seguridad';
      case 'reportes':
      case 'reports':
        return 'Reporte de Condiciones e Incidentes';
      case 'capacitacion':
      case 'training':
        return 'Programa de Capacitación';
      case 'indicadores':
      case 'indicators':
        return 'Indicadores del SG-SST';
      default:
        return 'Módulo del SG-SST';
    }
  };

  // Predefined prompts per module
  const getSuggestedPrompts = () => {
    switch (activeTab) {
      case 'riesgos':
      case 'hazards':
        return [
          { id: 'hazard_legal_norm', label: 'Normativa Legal Aplicable al Peligro (Dec. 1072 / Res. 0312)', icon: HelpCircle },
          { id: 'hazard_causes_effects', label: 'Causas, Fuentes y Efectos en Salud', icon: Lightbulb },
          { id: 'hazard_existing_controls', label: 'Controles Existentes (Fuente, Medio, Individuo)', icon: ShieldCheck },
          { id: 'gtc45_controls', label: 'Medidas de Intervención Jerárquicas GTC 45', icon: Sliders }
        ];
      case 'mi-gestion':
      case 'tasks':
      case 'gestion':
        return [
          { id: 'task_draft', label: 'Redacción de Tarea / Actividad PAT', icon: FileText },
          { id: 'action_plan', label: 'Plan de Acción & Jerarquía de Control', icon: ShieldCheck },
          { id: 'evidence_validation', label: 'Criterios de Idoneidad de Evidencia', icon: CheckCircle2 },
          { id: 'normative_guidance', label: 'Alineación con Estándar Res. 0312', icon: HelpCircle }
        ];
      case 'acpm':
        return [
          { id: '5_why', label: 'Análisis Causa Raíz (5 Porqués)', icon: Lightbulb },
          { id: 'ishikawa', label: 'Diagrama Ishikawa (6M)', icon: Sliders },
          { id: 'action_plan', label: 'Plan de Acción & Jerarquía de Control', icon: ShieldCheck },
          { id: 'finding_draft', label: 'Redacción Técnica de Hallazgo', icon: FileText }
        ];
      case 'sst':
        return [
          { id: 'hazard_legal_norm', label: 'Identificar Normativa Aplicable al Peligro GTC 45', icon: HelpCircle },
          { id: 'gtc45_controls', label: 'Controles Jerárquicos GTC 45', icon: ShieldCheck },
          { id: 'safe_procedure', label: 'Procedimiento Seguro de Trabajo', icon: FileText },
          { id: 'sst_objectives', label: 'Objetivos SST según Dec. 1072', icon: Lightbulb }
        ];
      case 'assets':
        return [
          { id: 'asset_checklist', label: 'Criterios de Inspección Técnica', icon: CheckCircle2 },
          { id: 'asset_preventive', label: 'Protocolo de Mantenimiento Preventivo', icon: Sliders }
        ];
      case 'evidences':
        return [
          { id: 'evidence_validation', label: 'Criterios de Idoneidad Probatoria (Res. 0312)', icon: ShieldCheck }
        ];
      default:
        return [
          { id: 'hazard_legal_norm', label: 'Consulta de Normativa Aplicable SST', icon: HelpCircle },
          { id: 'normative_guidance', label: 'Consulta Normativa SST Colombia', icon: HelpCircle },
          { id: 'phva_improvement', label: 'Oportunidades de Mejora Ciclo PHVA', icon: Lightbulb }
        ];
    }
  };

  const handleGenerate = async (promptId: string, overrideHazardContext?: any, displayLabel?: string) => {
    const queryText = customQuery.trim();
    const userDisplayText =
      queryText ||
      displayLabel ||
      getSuggestedPrompts().find(p => p.id === promptId)?.label ||
      `Consulta técnica (${promptId})`;

    if (queryText) {
      setCustomQuery('');
    }

    const userMsg: AiChatMessage = {
      id: `USR-${Date.now()}`,
      role: 'user',
      text: userDisplayText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatMessages(prev => [...prev, userMsg]);
    setIsGenerating(true);
    setCurrentSuggestion(null);

    // Si la IA real no responde, se muestra una plantilla de referencia: hay que decirlo,
    // para que nadie la tome como una respuesta generada para su consulta.
    let motivoPlantilla = geminiConfigured
      ? ''
      : 'El motor de IA no está configurado en el servidor (/admin → Motor IA Multi-Proveedor).';

    if (geminiConfigured) {
      const moduleKey =
        activeTab === 'riesgos' || activeTab === 'hazards'
          ? 'IPERV'
          : activeTab === 'acpm'
            ? 'ACPM'
            : 'ASSISTANT';
      const promptText =
        queryText ||
        `Genera una recomendación técnica profesional para "${userDisplayText}" en el módulo ${getModuleName(activeTab)}.`;
      const gemRes = await askGeminiSst({
        module: moduleKey,
        prompt: promptText,
        context: {
          activeTab,
          promptId,
          organizationName: organization?.name,
          riskLevelArl: organization?.riskLevelArl,
          employeeCount: organization?.employeeCount,
          hazardContext: overrideHazardContext || undefined,
          recentHistory: chatMessages.slice(-4).map(m => ({ role: m.role, text: m.text }))
        }
      });

      // Gemini response
if (gemRes.ok && gemRes.text) {
  const sug: AiSuggestionResult = {
    id: `GEM-${Date.now()}`,
    category: `GEMINI AI (${gemRes.model || 'gemini-3.8-flash'})`,
    title: `Asistencia IA Contextual • ${getModuleName(activeTab)}`,
    targetField: 'generalSuggestion',
    content: gemRes.text,
    generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
  setCurrentSuggestion(sug);
  setChatMessages(prev => [
    ...prev,
    {
      id: sug.id,
      role: 'assistant',
      text: gemRes.text as string,
      timestamp: sug.generatedAt,
      suggestion: sug
    }
  ]);
  setIsGenerating(false);
  return;
}
motivoPlantilla =
  gemRes.error === 'AI_NOT_CONFIGURED'
    ? 'El motor de IA no está configurado en el servidor (/admin → Motor IA Multi-Proveedor).'
    : `No fue posible obtener respuesta del motor de IA (${gemRes.error || 'sin respuesta del servidor'}). Verifica la API Key, el límite o el saldo del proveedor en /admin → Motor IA Multi-Proveedor.`;
    }

// Una pregunta libre no se puede contestar con una plantilla fija: solo se informa el problema
if (promptId === 'custom' && motivoPlantilla) {
  setChatMessages(prev => [
    ...prev,
    {
      id: `ERR-${Date.now()}`,
      role: 'assistant',
      text: `⚠️ ${motivoPlantilla}\n\nNo puedo responder tu pregunta hasta que el motor de IA esté activo.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  setIsGenerating(false);
  return;
}

setTimeout(() => {
  let result: AiSuggestionResult;

  // 0. MÓDULO RIESGOS / PELIGROS GTC 45 (Normativa, Causas, Controles)
  if (
    activeTab === 'riesgos' ||
    activeTab === 'hazards' ||
    promptId === 'hazard_legal_norm' ||
    promptId === 'hazard_causes_effects' ||
    promptId === 'hazard_existing_controls' ||
    (activeTab === 'sst' && promptId === 'gtc45_controls')
  ) {
    const activeHazard =
      overrideHazardContext ||
      (typeof window !== 'undefined' && (window as any).__agae_active_hazard_draft) ||
      null;

    const rec = getHazardAiRecommendations({
      classification: activeHazard?.classification || 'CONDICIONES_SEGURIDAD',
      activity: activeHazard?.activity || customQuery || 'Actividad operativa con maquinaria y herramientas',
      task: activeHazard?.task || '',
      description: activeHazard?.description || customQuery || 'Condición de riesgo identificada en campo'
    });

    if (promptId === 'hazard_legal_norm') {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'NORMATIVA LEGAL APLICABLE (DEC. 1072 / RES. 0312)',
        title: `Normativa Aplicable para ${rec.subType || rec.classification}`,
        targetField: 'associatedLegalRequirement',
        content: rec.applicableLegalNorm,
        structuredDetails: {
          legalNorm: rec.applicableLegalNorm,
          normSummary: rec.normSummary
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    } else if (promptId === 'hazard_causes_effects') {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'ANÁLISIS DE CAUSAS Y EFECTOS EN SALUD (GTC 45)',
        title: `Causas, Fuentes y Efectos para ${rec.subType || rec.classification}`,
        targetField: 'hazardCausesAndEffects',
        content: `• Fuente Generadora / Causas:\n${rec.suggestedCauses}\n\n• Efectos Posibles en la Salud:\n${rec.suggestedEffects}\n\n• Peor Consecuencia Previsible:\n${rec.suggestedWorstConsequence}`,
        structuredDetails: {
          causes: rec.suggestedCauses,
          effects: rec.suggestedEffects,
          worstConsequence: rec.suggestedWorstConsequence
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    } else if (promptId === 'hazard_existing_controls') {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'CONTROLES EXISTENTES IMPLEMENTADOS (PILAR 2)',
        title: `Controles Existentes Sugeridos (${rec.subType || rec.classification})`,
        targetField: 'hazardExistingControls',
        content: `1. Control en la Fuente:\n${rec.existingControls.source}\n\n2. Control en el Medio:\n${rec.existingControls.medium}\n\n3. Control en el Individuo:\n${rec.existingControls.worker}`,
        structuredDetails: {
          existingControls: rec.existingControls
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    } else {
      // gtc45_controls
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'JERARQUÍA DE CONTROLES GTC 45 (PILAR 4)',
        title: `Medidas de Intervención para ${rec.subType || rec.classification}`,
        targetField: 'hazardInterventionMeasures',
        content: `1. Eliminación: ${rec.hierarchyMeasures.elimination}\n\n2. Sustitución: ${rec.hierarchyMeasures.substitution}\n\n3. Controles de Ingeniería: ${rec.hierarchyMeasures.engineering}\n\n4. Controles Administrativos: ${rec.hierarchyMeasures.administrative}\n\n5. EPP Certificado: ${rec.hierarchyMeasures.epp}`,
        structuredDetails: {
          jerarquiaGtc45: {
            eliminacion: rec.hierarchyMeasures.elimination,
            sustitucion: rec.hierarchyMeasures.substitution,
            ingenieria: rec.hierarchyMeasures.engineering,
            administrativo: rec.hierarchyMeasures.administrative,
            epp: rec.hierarchyMeasures.epp
          }
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    }
  } else if (activeTab === 'acpm' || promptId === '5_why' || promptId === 'ishikawa' || promptId === 'action_plan' || promptId === 'finding_draft') {
    if (promptId === '5_why') {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'ANÁLISIS DE CAUSA RAÍZ (5 PORQUÉS)',
        title: 'Árbol Causal de 5 Porqués para Hallazgo Operativo',
        targetField: 'rootCauses & causeAnalysisMethod',
        content: `1. ¿Por qué ocurrió la condición insegura? Porque la guarda de seguridad del equipo fue retirada durante el cambio de turno.\n2. ¿Por qué se retiró la guarda? Porque el operador requería agilizar la limpieza de virutas acumuladas.\n3. ¿Por qué no se detuvo el equipo para la limpieza? Porque no existía un procedimiento estándar de parada segura LOTO divulgado a los operarios.\n4. ¿Por qué no se había divulgado el procedimiento? Porque la matriz de procedimientos seguros no contemplaba la tarea de desatasco.\n5. ¿Por qué faltaba en la matriz? Causa Básica: Deficiencia en la identificación de peligros en tareas no rutinarias y falta de supervisión operativa en campo.\n\n[Causa Básica Raíz]: Factores de trabajo: Ausencia de procedimiento seguro documentado y falta de controles de ingeniería redundantes.`,
        structuredDetails: {
          cincoPorques: [
            '1. Guarda de protección retirada en cambio de turno.',
            '2. Operador necesitaba agilizar desatasco de virutas.',
            '3. No se aplicó parada segura LOTO antes de intervenir.',
            '4. Falta de divulgación y entrenamiento en intervención de maquinaria.',
            '5. Causa Básica: Deficiencia en controles de ingeniería y supervisión operativa.'
          ],
          accionInmediata: 'Instalar guarda de seguridad perimetral con enclavamiento electromecánico y suspender operación hasta verificación.',
          accionCorrectiva: 'Actualizar procedimiento de intervención segura, capacitar al 100% de operadores y auditar el cumplimiento semanalmente.',
          metodoVerificacion: 'Inspección de seguridad en puesto de trabajo y evaluación práctica de LOTO.',
          presupuestoEstimado: 850000
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    } else if (promptId === 'ishikawa') {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'DIAGRAMA DE ISHIKAWA (6M)',
        title: 'Análisis Causa-Efecto por Factores Metodológicos (6M)',
        targetField: 'rootCauses & causeAnalysisMethod',
        content: `• Mano de Obra: Falta de inducción específica en riesgo mecánico y percepción del riesgo tolerada.\n• Método: Carencia de estándar de operación segura y lista de chequeo preoperacional.\n• Máquina: Falta de sensor de parada de emergencia accesible al operario.\n• Material: Herramienta inadecuada utilizada para remoción de residuos.\n• Medio Ambiente: Nivel de iluminación bajo en la bahía de maquinado (inferior a 300 Lux).\n• Medida: Ausencia de indicadores de frecuencia de inspecciones locativas y operativas.`,
        structuredDetails: {
          ishikawa: {
            manoDeObra: 'Falta de inducción específica y baja percepción del riesgo.',
            metodo: 'Carencia de procedimiento estándar preoperacional.',
            maquina: 'Falta de sensor de proximidad / parada de emergencia.',
            material: 'Herramienta de limpieza no estandarizada.',
            medioAmbiente: 'Iluminación deficiente (< 300 Lux) en puesto de trabajo.',
            medida: 'Falta de indicador de seguimiento a inspecciones.'
          },
          accionInmediata: 'Dotar de herramienta extensora de limpieza y corregir luminaria en bahía.',
          accionCorrectiva: 'Implementar sensor de seguridad y protocolizar inducción de riesgo mecánico con evaluación.',
          metodoVerificacion: 'Medición fotométrica e inspección técnica mensual.',
          presupuestoEstimado: 1200000
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    } else if (promptId === 'action_plan') {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'PLAN DE ACCIÓN CON JERARQUÍA DE CONTROL',
        title: 'Plan Integral Correctivo según Jerarquía GTC 45 & Dec. 1072',
        targetField: 'correctiveAction, allocatedBudget & verificationMethod',
        content: `Acción Inmediata: Corrección de la condición física en un plazo máximo de 24 horas por el líder de mantenimiento.\n\nAcción Correctiva Estructurada:\n1. Control de Ingeniería: Adecuación de barrera física fija y microswitch de parada automática.\n2. Control Administrativo: Actualización de la matriz de peligros IPEVR, diseño de lección aprendida y reinducción técnica.\n3. EPP: Suministro de guantes anticorte nivel 5 y careta de protección facial.\n\nPresupuesto Estimado: $1,450,000 COP\nMétodo de Verificación: Inspección técnica en campo y muestreo de comportamiento a los 30 días calendario post-cierre.`,
        structuredDetails: {
          accionInmediata: 'Subsanación inmediata de la condición subestándar y bloqueo preventivo.',
          accionCorrectiva: 'Control de ingeniería (enclavamiento) + Actualización de IPEVR y capacitación formal.',
          metodoVerificacion: 'Inspección de seguridad en puesto de trabajo a los 30 días.',
          presupuestoEstimado: 1450000
        },
        generatedAt: new Date().toLocaleTimeString()
      };
    } else {
      result = {
        id: `AI-SUG-${Date.now()}`,
        category: 'REDACCIÓN TÉCNICA DE HALLAZGO',
        title: 'Descripción Objetiva de Hallazgo Normativo',
        targetField: 'description & criteria',
        content: `Condición Observada: Se constató en recorrido de inspección que el área de almacenamiento químico carece de rotulado bajo el Sistema Globalmente Armonizado (SGA) y dique de contención secundario para derrames.\n\nCriterio Incumplido: Decreto 1496 de 2018 (Adopción SGA) y Art. 2.2.4.6.15 del Decreto 1072 de 2015 (Identificación de sustancias químicas peligrosas).\n\nPeligro / Severidad: Químico (Líquidos inflamables y corrosivos) con potencial de intoxicación por inhalación o contaminación ambiental. Severidad Estimada: ALTA.`,
        generatedAt: new Date().toLocaleTimeString()
      };
    }
  } else if (promptId === 'task_draft' || activeTab === 'mi-gestion' || activeTab === 'tasks') {
    result = {
      id: `AI-SUG-${Date.now()}`,
      category: 'PLAN ANUAL DE TRABAJO (ESTÁNDAR 2.1.4)',
      title: 'Estructuración Técnica de Actividad Preventiva',
      targetField: 'title, objective & legalBasis',
      content: `Actividad: Inspección periódica y verificación de sistemas de protección contra caídas (Líneas de vida y arneses).\n\nObjetivo: Garantizar la integridad física y certificación anual vigente de los equipos para trabajo en alturas conforme a la Res. 4272 de 2021.\n\nFundamento Legal: Decreto 1072 de 2015 Art. 2.2.4.6.24 y Resolución 0312 de 2019 Estándar 4.2.5.\n\nResponsable Sugerido: Coordinador de Trabajo en Alturas / Especialista SST.\nEvidencia Esperada: Formato de inspección de arneses con número de serie y certificado de calibración/inspección anual por persona calificada.`,
      structuredDetails: {
        accionInmediata: 'Retiro temporal de equipos con costuras deterioradas o etiquetas ilegibles.',
        accionCorrectiva: 'Implementar hoja de vida digital por equipo con trazabilidad de inspección mensual.',
        metodoVerificacion: 'Lista de chequeo técnica firmada y registro fotográfico archivado a 20 años.',
        presupuestoEstimado: 450000
      },
      generatedAt: new Date().toLocaleTimeString()
    };
  } else if (activeTab === 'sst' || promptId === 'gtc45_controls') {
    result = {
      id: `AI-SUG-${Date.now()}`,
      category: 'JERARQUÍA DE CONTROLES GTC 45',
      title: 'Matriz de Intervención según Jerarquía de Controles',
      targetField: 'hierarchyControls',
      content: `1. Eliminación: No aplicable por requerimiento operacional del proceso productivo.\n2. Sustitución: Evaluar sustitución de desengrasante clorado por solvente biodegradable base acuosa con pH neutro.\n3. Controles de Ingeniería: Instalación de campana extractora localizada con ducto al exterior y bandeja antiderrame en acero inoxidable.\n4. Controles Administrativos: Procedimiento PTS-QUI-002, rotulación SGA en español, FDS visibles en 16 secciones y capacitación anual de 2 horas.\n5. EPP Específico: Respirador de media cara con cartuchos para vapores orgánicos (NIOSH OV), guantes de nitrilo de 13 mil y gafas de seguridad herméticas.`,
      structuredDetails: {
        jerarquiaGtc45: {
          eliminacion: 'No técnicamente viable.',
          sustitucion: 'Sustituir solvente clorado por desengrasante biodegradable.',
          ingenieria: 'Extractor de vapores con campana de captación.',
          administrativo: 'FDS en 16 secciones, estándar PTS-QUI-002 y rotulado SGA.',
          epp: 'Respirador NIOSH con cartucho OV y guantes de nitrilo 13 mil.'
        }
      },
      generatedAt: new Date().toLocaleTimeString()
    };
  } else if (activeTab === 'assets' || promptId === 'asset_checklist') {
    result = {
      id: `AI-SUG-${Date.now()}`,
      category: 'INSPECCIÓN TÉCNICA DE ACTIVO',
      title: 'Criterios de Verificación Preoperacional de Seguridad',
      targetField: 'inspectionChecklist',
      content: `1. Integridad estructural: Ausencia de grietas, deformaciones, fisuras o corrosión visible.\n2. Dispositivos de seguridad: Manómetro en franja verde (operativo), pasador de seguridad con precinto plástico intacto.\n3. Señalización y demarcación: Altura de montaje reglamentaria (1.50 m sobre nivel de piso), franja amarilla reflectiva.\n4. Manguera y boquilla: Sin obstrucciones, resequedad o fisuras por intemperie.\n5. Tarjeta de control de inspección: Fechas actualizadas y firma de responsable de SST.`,
      generatedAt: new Date().toLocaleTimeString()
    };
  } else {
    result = {
      id: `AI-SUG-${Date.now()}`,
      category: 'ORIENTACIÓN TÉCNICA NORMATIVA',
      title: 'Recomendación de Cumplimiento Legal Colombiano (SST)',
      targetField: 'complianceRecommendation',
      content: `Para el nivel de riesgo ${organization.riskLevelArl} y ${organization.employeeCount} trabajadores conforme a la Resolución 0312 de 2019:\n\n• Es obligatorio conservar los registros de entrega de EPP, evaluaciones médicas ocupacionales y capacitaciones durante 20 años posteriores al retiro del trabajador (Art. 2.2.4.6.13 Decreto 1072).\n• Toda acción correctiva derivada de auditoría o investigación de accidente requiere asignación presupuestal y verificación formal de eficacia en campo por parte del Responsable de SST con licencia vigente.`,
      generatedAt: new Date().toLocaleTimeString()
    };
  }

  setCurrentSuggestion(result);
  setChatMessages(prev => [
    ...prev,
    {
      id: result.id,
      role: 'assistant',
      // El aviso va solo en el chat: «Utilizar» inserta únicamente el contenido de la plantilla
      text: motivoPlantilla
        ? `⚠️ ${motivoPlantilla} Se muestra una plantilla de referencia, no una respuesta generada para tu caso.\n\n${result.content}`
        : result.content,
      timestamp: result.generatedAt || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestion: result
    }
  ]);
  setIsGenerating(false);
}, 600);
  };

// 1. OBLIGATORIA: "Utilizar sugerencia"
const handleUseSuggestion = () => {
  if (!currentSuggestion) return;

  // Copy to clipboard for instant use in any open form
  navigator.clipboard.writeText(currentSuggestion.content).catch(() => { });

  showNotification(
    `¡Sugerencia IA aplicada! Copiada al portapapeles y lista para inserción en «${currentSuggestion.targetField}».`,
    'success'
  );

  // Dispatch global custom event for forms listening to AI insertion
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('agae-ai-suggestion-applied', {
        detail: currentSuggestion
      })
    );
  }

  setCurrentSuggestion(null);
};

// 2. OBLIGATORIA: "Editar antes de utilizar"
const handleOpenEdit = () => {
  if (!currentSuggestion) return;
  setEditedText(currentSuggestion.content);
  setIsEditModalOpen(true);
};

const handleSaveEdited = () => {
  if (!currentSuggestion) return;
  const updated: AiSuggestionResult = {
    ...currentSuggestion,
    content: editedText
  };

  navigator.clipboard.writeText(editedText).catch(() => { });
  showNotification(
    `¡Sugerencia personalizada aplicada exitosamente en «${updated.targetField}»!`,
    'success'
  );

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('agae-ai-suggestion-applied', {
        detail: updated
      })
    );
  }

  setIsEditModalOpen(false);
  setCurrentSuggestion(null);
};

// 3. OBLIGATORIA: "Descartar"
const handleDiscard = () => {
  setCurrentSuggestion(null);
  showNotification('Sugerencia descartada. Ningún dato fue modificado.', 'info');
};

const copyToClipboard = (text: string, id: string) => {
  navigator.clipboard.writeText(text).catch(() => { });
  setCopiedId(id);
  setTimeout(() => setCopiedId(null), 2000);
};

return (
  <>
    {/* Floating Circular Avatar Trigger Button */}
    {!isOpen && (
      <div className="fixed bottom-5 right-5 z-40 animate-in fade-in duration-300 print:hidden group">
        <div className="hidden group-hover:flex items-center gap-1.5 absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-lg whitespace-nowrap border border-slate-700 pointer-events-none">
          <span>Asistente IA SST</span>
          <span className="text-[10px] text-emerald-400 font-mono">• En línea</span>
        </div>
        <button
          id="agae-contextual-ai-trigger"
          onClick={() => setIsOpen(true)}
          className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-white p-0.5 shadow-2xl border-2 border-indigo-900 hover:scale-105 active:scale-95 transition-all cursor-pointer focus:outline-none focus:ring-4 focus:ring-teal-500/30"
          title="Abrir Asistente IA SST"
        >
          <img
            src="/images/agae-ia-avatar.jpg"
            alt="Asistente IA AGAE"
            className="w-full h-full rounded-full object-cover"
          />
          <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-sm" />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-indigo-950 text-white text-[9px] font-black tracking-wider border border-white shadow">
            IA SST
          </span>
        </button>
      </div>
    )}

    {/* Slide-out / Floating Practical Chat Drawer */}
    {isOpen && (
      <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2rem)] max-w-md sm:max-w-[440px] bg-white rounded-2xl shadow-2xl border border-slate-300 overflow-hidden flex flex-col h-[560px] max-h-[85vh] animate-in slide-in-from-bottom-5 duration-200 print:hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-800 via-teal-900 to-slate-950 text-white px-3.5 py-3 flex items-center justify-between border-b border-teal-700/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-9 h-9 rounded-full bg-white p-0.5 shrink-0 border border-teal-300/60">
              <img
                src="/images/agae-ia-avatar.jpg"
                alt="Asistente IA"
                className="w-full h-full rounded-full object-cover"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-xs font-bold tracking-tight text-white truncate">
                  Asistente IA • AGAE SST
                </h3>
                {geminiConfigured && (
                  <span
                    className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shrink-0"
                    title="Motor Gemini IA activo"
                  >
                    Gemini IA
                  </span>
                )}
              </div>
              <p className="text-[10px] text-teal-200/90 truncate">
                Módulo: <strong className="text-white font-semibold">{getModuleName(activeTab)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {chatMessages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setChatMessages([]);
                  setCurrentSuggestion(null);
                }}
                className="px-2 py-1 rounded-lg hover:bg-white/10 text-[10px] text-teal-200 hover:text-white transition-colors flex items-center gap-1"
                title="Nueva conversación"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Limpiar</span>
              </button>
            )}
            <button
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1 rounded-lg hover:bg-white/10 text-teal-200 hover:text-white transition-colors"
              title={isMinimized ? 'Expandir' : 'Minimizar'}
            >
              {isMinimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
              }}
              className="p-1 rounded-lg hover:bg-white/10 text-teal-200 hover:text-white transition-colors"
              title="Cerrar Asistente"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Scrollable Chat Stream */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
              {/* Welcome + Quick Actions when chat is empty */}
              {chatMessages.length === 0 && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <img
                      src="/images/agae-ia-avatar.jpg"
                      alt="IA"
                      className="w-7 h-7 rounded-full object-cover border border-indigo-200 shrink-0 mt-0.5"
                    />
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-3 text-xs text-slate-700 shadow-sm space-y-1.5">
                      <p className="font-semibold text-slate-900">
                        ¡Hola! Soy tu Asistente IA en SST & HSEQ.
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        Pregúntame cualquier duda sobre normativa colombiana (<strong>Dec. 1072</strong>, <strong>Res. 0312</strong>, <strong>GTC 45</strong>), controles, EPP, ACPM o emergencias, o elige una acción rápida:
                      </p>
                    </div>
                  </div>

                  <div className="pl-9 flex flex-wrap gap-1.5">
                    {getSuggestedPrompts().map(prompt => {
                      const IconComponent = prompt.icon;
                      return (
                        <button
                          key={prompt.id}
                          onClick={() => handleGenerate(prompt.id, undefined, prompt.label)}
                          disabled={isGenerating}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-400 text-[11px] font-medium text-slate-700 hover:text-teal-900 transition-all shadow-xs text-left disabled:opacity-50 cursor-pointer"
                        >
                          <IconComponent className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                          <span>{prompt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chat Messages */}
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'items-start gap-2'}`}
                >
                  {msg.role === 'assistant' && (
                    <img
                      src="/images/agae-ia-avatar.jpg"
                      alt="IA"
                      className="w-7 h-7 rounded-full object-cover border border-indigo-200 shrink-0 mt-0.5"
                    />
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${msg.role === 'user'
                      ? 'bg-teal-700 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm space-y-2'
                      }`}
                  >
                    <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                    <div
                      className={`flex items-center justify-between gap-2 pt-1 text-[10px] ${msg.role === 'user' ? 'text-teal-100/80' : 'text-slate-400 border-t border-slate-100'
                        }`}
                    >
                      <span>{msg.timestamp}</span>
                      {msg.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(msg.text, msg.id)}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-teal-800 font-medium cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {msg.role === 'assistant' &&
                      msg.suggestion &&
                      currentSuggestion?.id === msg.suggestion.id && (
                        <div className="pt-1.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={handleUseSuggestion}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Utilizar</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleOpenEdit}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-[10px] font-bold cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleDiscard}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-[10px] font-semibold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Descartar</span>
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              ))}

              {/* Thinking indicator */}
              {isGenerating && (
                <div className="flex items-start gap-2">
                  <img
                    src="/images/agae-ia-avatar.jpg"
                    alt="IA"
                    className="w-7 h-7 rounded-full object-cover border border-indigo-200 shrink-0"
                  />
                  <div className="bg-white border border-teal-200 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2 shadow-xs">
                    <Wand2 className="w-3.5 h-3.5 text-teal-600 animate-spin" />
                    <span>Analizando tu consulta...</span>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Pinned Bottom Chat Input */}
            <div className="p-3 bg-white border-t border-slate-200 shrink-0 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customQuery.trim() && !isGenerating) {
                      handleGenerate('custom');
                    }
                  }}
                  placeholder="Escribe tu pregunta SST aquí..."
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
                <button
                  type="button"
                  onClick={() => handleGenerate('custom')}
                  disabled={isGenerating || !customQuery.trim()}
                  className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition-colors shadow-sm shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar</span>
                </button>
              </div>
              <div className="text-center text-[10px] text-slate-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3 h-3 text-teal-700 shrink-0" />
                <span>AGAE Security: nunca sobreescribe datos sin tu autorización.</span>
              </div>
            </div>
          </>
        )}
      </div>
    )}

    {/* Modal: Editar Antes de Utilizar */}
    {isEditModalOpen && currentSuggestion && (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
        <div className="bg-white rounded-2xl max-w-xl w-full p-5 shadow-2xl border border-slate-300 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-teal-100 text-teal-800">
                <Edit3 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Editar Sugerencia de IA Antes de Aplicar</h3>
                <p className="text-[11px] text-slate-600">Ajusta el texto a la realidad operativa de tu organización.</p>
              </div>
            </div>
            <button
              onClick={() => setIsEditModalOpen(false)}
              className="text-slate-500 hover:text-slate-800 p-1"
            >
              ✕
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-700">
              <span className="font-semibold">Campo Destino: <code className="bg-slate-100 px-1 py-0.5 rounded text-teal-800">{currentSuggestion.targetField}</code></span>
              <span className="text-[11px] text-slate-500">Puedes reescribir o complementar libremente</span>
            </div>
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              rows={8}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-sans focus:outline-none focus:ring-2 focus:ring-teal-600 leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200"
            >
              Cancelar Edición
            </button>
            <button
              type="button"
              onClick={handleSaveEdited}
              className="px-4 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 shadow"
            >
              <Check className="w-3.5 h-3.5" />
              Aplicar Sugerencia Editada
            </button>
          </div>
        </div>
      </div>
    )}
  </>
);
};
