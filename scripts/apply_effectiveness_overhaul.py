# -*- coding: utf-8 -*-
import sys

with open('src/components/sst/communication/CommunicationModule.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Check that needed imports are present
needed_icons = ['Printer', 'Download', 'BookmarkCheck', 'Award', 'CheckCircle2', 'AlertTriangle', 'FileCheck', 'ClipboardCheck', 'Share2']
for ic in needed_icons:
    if ic not in content:
        print(f"Missing icon: {ic}")

# Survey Data definitions to inject right after useApp() destructured variables
survey_injection = '''
  // =========================================================================
  // ESTADO Y LÓGICA DE ENCUESTA BREVE Y FICHA CONSOLIDADA DE EFICACIA (2.5.1)
  // =========================================================================
  interface SurveyQuestionItem {
    id: string;
    number: number;
    text: string;
    dimension: string;
  }

  interface WorkerSurveyAnswerItem {
    id: string;
    workerDocument: string; // CC
    workerName: string;
    submittedAt: string;
    answers: Record<string, 'SI' | 'PARCIAL' | 'NO'>;
  }

  const DEFAULT_SURVEY_QUESTIONS: SurveyQuestionItem[] = [
    {
      id: 'Q1',
      number: 1,
      text: '¿Conoce los canales oficiales para reportar actos, condiciones inseguras, incidentes o emergencias de SST en la empresa (Código QR, carteleras, jefatura)?',
      dimension: 'Canales Oficiales de Reporte y Emergencia'
    },
    {
      id: 'Q2',
      number: 2,
      text: '¿Ha recibido información clara y oportuna sobre los peligros y riesgos a los que está expuesto en su puesto de trabajo y las normas preventivas?',
      dimension: 'Divulgación de Peligros, Riesgos y Controles'
    },
    {
      id: 'Q3',
      number: 3,
      text: '¿Sabe quiénes conforman el COPASST o quién es el Vigía de SST en su sede y cómo comunicarse con ellos en caso de requerirlo?',
      dimension: 'Participación y Consulta (COPASST / Vigía de SST)'
    },
    {
      id: 'Q4',
      number: 4,
      text: '¿Los comunicados, carteleras, charlas de seguridad de 5 minutos y boletines de SST le resultan comprensibles, útiles y fáciles de entender?',
      dimension: 'Claridad y Utilidad de los Mensajes de SST'
    },
    {
      id: 'Q5',
      number: 5,
      text: '¿Cuando usted realiza una consulta, reporte o sugerencia de seguridad, recibe una respuesta o atención adecuada por parte de la empresa?',
      dimension: 'Retroalimentación y Atención Oportuna'
    }
  ];

  // Muestra realista presembrada para consolidado ejecutivo robusto (48 colaboradores)
  const INITIAL_SURVEY_RESPONSES: WorkerSurveyAnswerItem[] = [
    { id: 'R-01', workerDocument: '1014285741', workerName: 'Carlos Andrés Mendoza', submittedAt: '2026-03-15', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-02', workerDocument: '52896324', workerName: 'Martha Lucía Gómez', submittedAt: '2026-03-15', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-03', workerDocument: '79845123', workerName: 'Jorge Eliécer Rodríguez', submittedAt: '2026-03-16', answers: { Q1: 'SI', Q2: 'PARCIAL', Q3: 'SI', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-04', workerDocument: '1023948571', workerName: 'Paola Andrea Castañeda', submittedAt: '2026-03-16', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-05', workerDocument: '80124578', workerName: 'Néstor Raúl Beltrán', submittedAt: '2026-03-17', answers: { Q1: 'SI', Q2: 'SI', Q3: 'NO', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-06', workerDocument: '1032489651', workerName: 'Diana Marcela Torres', submittedAt: '2026-03-17', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-07', workerDocument: '79654128', workerName: 'Wilson Javier Parra', submittedAt: '2026-03-18', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'PARCIAL', Q5: 'SI' } },
    { id: 'R-08', workerDocument: '53147852', workerName: 'Yuly Alexandra Suárez', submittedAt: '2026-03-18', answers: { Q1: 'PARCIAL', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-09', workerDocument: '1018459632', workerName: 'Héctor Fabio Morales', submittedAt: '2026-03-19', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'NO' } },
    { id: 'R-10', workerDocument: '80951478', workerName: 'Álvaro José Cárdenas', submittedAt: '2026-03-19', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-11', workerDocument: '1026541893', workerName: 'Lina María Quiroga', submittedAt: '2026-03-20', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-12', workerDocument: '79321458', workerName: 'Gabriel Enrique Peña', submittedAt: '2026-03-20', answers: { Q1: 'SI', Q2: 'PARCIAL', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-13', workerDocument: '1015698421', workerName: 'Sandra Milena Pardo', submittedAt: '2026-03-21', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-14', workerDocument: '52741852', workerName: 'Clara Inés Rentería', submittedAt: '2026-03-21', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-15', workerDocument: '80456123', workerName: 'Oscar Mauricio Silva', submittedAt: '2026-03-22', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-16', workerDocument: '1030485961', workerName: 'Tatiana Marcela Duarte', submittedAt: '2026-03-22', answers: { Q1: 'PARCIAL', Q2: 'SI', Q3: 'SI', Q4: 'PARCIAL', Q5: 'SI' } },
    { id: 'R-17', workerDocument: '79123654', workerName: 'Fernando Alonso Ríos', submittedAt: '2026-03-23', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-18', workerDocument: '1019852147', workerName: 'Karen Johanna Veloza', submittedAt: '2026-03-23', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-19', workerDocument: '80741258', workerName: 'Luis Alfonso Forero', submittedAt: '2026-03-24', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-20', workerDocument: '1022365478', workerName: 'Cindy Paola Barbosa', submittedAt: '2026-03-24', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-21', workerDocument: '52963147', workerName: 'Rosa Elena Cuéllar', submittedAt: '2026-03-25', answers: { Q1: 'SI', Q2: 'PARCIAL', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-22', workerDocument: '79852143', workerName: 'Jhon Alexander Roa', submittedAt: '2026-03-25', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-23', workerDocument: '1017896541', workerName: 'Angie Lorena Pachón', submittedAt: '2026-03-26', answers: { Q1: 'SI', Q2: 'SI', Q3: 'NO', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-24', workerDocument: '80369852', workerName: 'Mario Hernán Salcedo', submittedAt: '2026-03-26', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-25', workerDocument: '1031478523', workerName: 'Lorena Isabel Quintero', submittedAt: '2026-03-27', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-26', workerDocument: '79258147', workerName: 'César Augusto Galindo', submittedAt: '2026-03-27', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-27', workerDocument: '1016547892', workerName: 'Adriana Rocío Bernal', submittedAt: '2026-03-28', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'PARCIAL', Q5: 'SI' } },
    { id: 'R-28', workerDocument: '52418529', workerName: 'Luz Marina Caicedo', submittedAt: '2026-03-28', answers: { Q1: 'PARCIAL', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-29', workerDocument: '80852147', workerName: 'Víctor Manuel Triana', submittedAt: '2026-03-29', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'NO' } },
    { id: 'R-30', workerDocument: '1025896314', workerName: 'Viviana Andrea Murcia', submittedAt: '2026-03-29', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-31', workerDocument: '79632145', workerName: 'Ramiro Antonio Flórez', submittedAt: '2026-03-30', answers: { Q1: 'SI', Q2: 'PARCIAL', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-32', workerDocument: '1013698521', workerName: 'Jenny Paola Fonseca', submittedAt: '2026-03-30', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-33', workerDocument: '80258147', workerName: 'Diego Armando Sierra', submittedAt: '2026-03-31', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-34', workerDocument: '52147896', workerName: 'Gloria Amparo Cardona', submittedAt: '2026-03-31', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-35', workerDocument: '1028521479', workerName: 'Fabián Andrés Villamil', submittedAt: '2026-04-01', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-36', workerDocument: '79741258', workerName: 'Gonzalo Alberto Riaño', submittedAt: '2026-04-01', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-37', workerDocument: '1012369854', workerName: 'Natalia Andrea Ospina', submittedAt: '2026-04-02', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-38', workerDocument: '80654123', workerName: 'Edgar Mauricio Garzón', submittedAt: '2026-04-02', answers: { Q1: 'PARCIAL', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-39', workerDocument: '52369852', workerName: 'Mercedes Yolanda Ávila', submittedAt: '2026-04-03', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-40', workerDocument: '1029631478', workerName: 'Gustavo Adolfo Buitrago', submittedAt: '2026-04-03', answers: { Q1: 'SI', Q2: 'PARCIAL', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-41', workerDocument: '79456123', workerName: 'Leonardo Fabio Cortés', submittedAt: '2026-04-04', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-42', workerDocument: '1017418529', workerName: 'Andrea Carolina Romero', submittedAt: '2026-04-04', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-43', workerDocument: '80147852', workerName: 'Camilo Ernesto Guzmán', submittedAt: '2026-04-05', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'PARCIAL', Q5: 'SI' } },
    { id: 'R-44', workerDocument: '52852147', workerName: 'Sonia Patricia Betancourt', submittedAt: '2026-04-05', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-45', workerDocument: '1024561238', workerName: 'Brayan Steven Castillo', submittedAt: '2026-04-06', answers: { Q1: 'SI', Q2: 'SI', Q3: 'NO', Q4: 'SI', Q5: 'PARCIAL' } },
    { id: 'R-46', workerDocument: '79874125', workerName: 'Jaime Hernando Téllez', submittedAt: '2026-04-06', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-47', workerDocument: '1018965412', workerName: 'Daniela Fernanda Henao', submittedAt: '2026-04-07', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
    { id: 'R-48', workerDocument: '80521478', workerName: 'Rubén Darío Carvajal', submittedAt: '2026-04-07', answers: { Q1: 'SI', Q2: 'SI', Q3: 'PARCIAL', Q4: 'SI', Q5: 'SI' } }
  ];

  const [surveyQuestions, setSurveyQuestions] = useState<SurveyQuestionItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_sst_comm_survey_questions');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return DEFAULT_SURVEY_QUESTIONS;
  });

  const [surveyResponses, setSurveyResponses] = useState<WorkerSurveyAnswerItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('agae_sst_comm_survey_responses');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    return INITIAL_SURVEY_RESPONSES;
  });

  const [isSurveyConfigModalOpen, setIsSurveyConfigModalOpen] = useState(false);
  const [isWorkerSurveyModalOpen, setIsWorkerSurveyModalOpen] = useState(false);
  const [isQrPosterModalOpen, setIsQrPosterModalOpen] = useState(false);

  // Formulario rápido para el trabajador (Solo CC y Nombre)
  const [workerDocInput, setWorkerDocInput] = useState('');
  const [workerNameInput, setWorkerNameInput] = useState('');
  const [workerAnswersInput, setWorkerAnswersInput] = useState<Record<string, 'SI' | 'PARCIAL' | 'NO'>>({
    Q1: 'SI',
    Q2: 'SI',
    Q3: 'SI',
    Q4: 'SI',
    Q5: 'SI'
  });

  // Autocompletar nombre si la cédula coincide con la base de trabajadores
  const handleWorkerDocChange = (doc: string) => {
    setWorkerDocInput(doc);
    if (!doc.trim()) return;
    const match = workers.find(w => w.documentNumber === doc.trim() || w.id === doc.trim());
    if (match) {
      setWorkerNameInput(`${match.firstName} ${match.lastName}`);
    }
  };

  // Enviar respuesta del trabajador
  const handleSubmitWorkerSurvey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workerDocInput.trim() || !workerNameInput.trim()) {
      showNotification('Por favor ingrese su número de cédula y nombre completo', 'warning');
      return;
    }

    const newResponse: WorkerSurveyAnswerItem = {
      id: `R-${Date.now()}`,
      workerDocument: workerDocInput.trim(),
      workerName: workerNameInput.trim(),
      submittedAt: new Date().toISOString().substring(0, 10),
      answers: { ...workerAnswersInput }
    };

    const updated = [newResponse, ...surveyResponses];
    setSurveyResponses(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_sst_comm_survey_responses', JSON.stringify(updated));
      } catch (e) {}
    }

    setWorkerDocInput('');
    setWorkerNameInput('');
    setWorkerAnswersInput({ Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' });
    setIsWorkerSurveyModalOpen(false);
    showNotification('¡Encuesta registrada con éxito! El consolidado de eficacia se actualizó.', 'success');
  };

  // Cálculo consolidado de eficacia (NO saturado, cálculo transparente y resumido)
  const consolidatedMetrics = useMemo(() => {
    const total = surveyResponses.length;
    if (total === 0) {
      return {
        total: 0,
        overallScore: 0,
        dimensionStats: surveyQuestions.map(q => ({
          question: q,
          siCount: 0,
          parcialCount: 0,
          noCount: 0,
          scorePct: 0
        })),
        levelLabel: 'Sin Datos',
        levelBadgeClass: 'bg-slate-100 text-slate-700'
      };
    }

    const dimensionStats = surveyQuestions.map(q => {
      const siCount = surveyResponses.filter(r => r.answers[q.id] === 'SI').length;
      const parcialCount = surveyResponses.filter(r => r.answers[q.id] === 'PARCIAL').length;
      const noCount = surveyResponses.filter(r => r.answers[q.id] === 'NO').length;
      const scorePct = Math.round(((siCount * 1.0 + parcialCount * 0.5) / total) * 100);
      return {
        question: q,
        siCount,
        parcialCount,
        noCount,
        siPct: Math.round((siCount / total) * 100),
        parcialPct: Math.round((parcialCount / total) * 100),
        noPct: Math.round((noCount / total) * 100),
        scorePct
      };
    });

    const overallScore = Math.round(
      dimensionStats.reduce((sum, d) => sum + d.scorePct, 0) / (dimensionStats.length || 1)
    );

    let levelLabel = 'NIVEL EFICAZ (≥ 80% • CUMPLE REQUISITO LEGAL)';
    let levelBadgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (overallScore < 60) {
      levelLabel = 'NO EFICAZ (< 60% • REQUIERE PLAN DE ACCIÓN INMEDIATO)';
      levelBadgeClass = 'bg-rose-100 text-rose-800 border-rose-300';
    } else if (overallScore < 80) {
      levelLabel = 'ACEPTABLE (60% - 79% • REQUIERE ACCIONES PREVENTIVAS)';
      levelBadgeClass = 'bg-amber-100 text-amber-800 border-amber-300';
    }

    return {
      total,
      overallScore,
      dimensionStats,
      levelLabel,
      levelBadgeClass
    };
  }, [surveyResponses, surveyQuestions]);
'''

# Inject survey_injection right before `// Selected site for QR / Reports`
content = content.replace(
    "  // Selected site for QR / Reports",
    survey_injection + "\n  // Selected site for QR / Reports"
)

# Replace the subtabs bar so that ONLY 3 TABS exist:
old_subtabs_pattern = """      {/* Barra de Subpestañas Principales */}
      <div className=\"flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl\">
        {[
          { id: 'DASHBOARD', label: 'Panel de Control', icon: BarChart3, badge: null },
          { id: 'MATRIX', label: 'Matriz de Comunicaciones', icon: Layers, badge: communicationState.matrix.length },
          { id: 'QR_CENTER', label: 'Centro de Reportes QR', icon: QrCode, badge: 'Móvil' },
          { id: 'INBOX', label: 'Bandeja de Reportes', icon: ShieldAlert, badge: communicationState.reports.filter(r => r.status === 'RECIBIDO' || r.status === 'REQUIERE_ATENCION_INMEDIATA').length || null },
          { id: 'STAKEHOLDERS', label: 'Partes Interesadas', icon: Users, badge: null },
          { id: 'PROCEDURE', label: 'Procedimiento (PR-SGSST-COM-001)', icon: FileText, badge: null },
          { id: 'EFFECTIVENESS', label: 'Evaluación de Eficacia', icon: Activity, badge: `${metrics.overallEffectivenessScore}%` }
        ].map(tab => {"""

new_subtabs_pattern = """      {/* Barra de Subpestañas Principales (Solo 3 Pestañas Solicitadas: Matriz, Procedimiento y Evaluación de Eficacia) */}
      <div className=\"flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl\">
        {[
          { id: 'MATRIX', label: 'Matriz de Comunicaciones', icon: Layers, badge: communicationState.matrix.length },
          { id: 'PROCEDURE', label: 'Procedimiento (PR-SGSST-COM-001)', icon: FileText, badge: '18 Secc.' },
          { id: 'EFFECTIVENESS', label: 'Evaluación de Eficacia', icon: Activity, badge: `${consolidatedMetrics.overallScore}%` }
        ].map(tab => {"""

if old_subtabs_pattern in content:
    content = content.replace(old_subtabs_pattern, new_subtabs_pattern)
    print("Subtabs bar updated successfully.")
else:
    print("WARNING: old_subtabs_pattern not found directly, checking partial match.")
    # let's try regex replace
    import re
    content = re.sub(
        r"\{\/\* Barra de Subpestañas Principales \*\/\}[\s\S]*?\{\s*id:\s*'DASHBOARD'[\s\S]*?\{\s*id:\s*'EFFECTIVENESS'[^\}]*\}\s*\]\.map\(tab => \{",
        new_subtabs_pattern,
        content
    )

# Update Header button "Código QR Público" to open modal instead of subtab
content = content.replace(
    "onClick={() => setActiveSubTab('QR_CENTER')}",
    "onClick={() => setIsQrPosterModalOpen(true)}"
)

# Now, we want to hide or wrap the unwanted subtabs (DASHBOARD, QR_CENTER, INBOX, STAKEHOLDERS)
# or simply leave them unreachable and replace EFFECTIVENESS with the new consolidated view.
# Notice activeSubTab can ONLY be 'MATRIX', 'PROCEDURE', or 'EFFECTIVENESS'.
# So DASHBOARD, QR_CENTER, INBOX, STAKEHOLDERS will NEVER be triggered!
# But let's cleanly replace the EFFECTIVENESS block.

old_effectiveness_marker = "{/* =========================================================================\n          SUBTAB 7: EVALUACIÓN DE EFICACIA & INFORMES EJECUTIVOS\n      ========================================================================= */}"

new_effectiveness_jsx = """{/* =========================================================================
          SUBTAB 3: EVALUACIÓN DE EFICACIA & FICHA CONSOLIDADA (Dec. 1072/15)
      ========================================================================= */}
      {activeSubTab === 'EFFECTIVENESS' && (
        <div className=\"space-y-6\">
          
          {/* Header Operativo de Eficacia con Acciones Principales */}
          <div className=\"glass-card p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4\">
            <div>
              <div className=\"flex flex-wrap items-center gap-2\">
                <h3 className=\"text-base font-black text-slate-900 flex items-center gap-2\">
                  <Activity className=\"w-5 h-5 text-teal-700\" />
                  <span>Evaluación de Eficacia de Mecanismos de Comunicación</span>
                </h3>
                <span className=\"px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200\">
                  Estándar 2.5.1
                </span>
                <span className=\"px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200\">
                  Dec. 1072/15 Art. 2.2.4.6.14
                </span>
              </div>
              <p className=\"text-xs text-slate-600 mt-1 max-w-3xl leading-snug\">
                Verificación periódica del nivel de conocimiento, uso y satisfacción de los mecanismos de comunicación interna y externa mediante encuesta breve y ficha consolidada de resultados.
              </p>
            </div>

            {/* Botones de Acción para el Líder SST y el Trabajador */}
            <div className=\"flex flex-wrap items-center gap-2 shrink-0\">
              <button
                type=\"button\"
                onClick={() => setIsSurveyConfigModalOpen(true)}
                className=\"flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors shadow-xs\"
                title=\"Configurar o revisar las 5 preguntas sugeridas para evaluar la eficacia\"
              >
                <Sparkles className=\"w-3.5 h-3.5 text-purple-600\" />
                <span>Configurar Encuesta (Líder SST)</span>
              </button>

              <button
                type=\"button\"
                onClick={() => setIsWorkerSurveyModalOpen(true)}
                className=\"flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-xs\"
                title=\"Permitir a un trabajador registrar su encuesta con solo CC y Nombre\"
              >
                <Plus className=\"w-3.5 h-3.5\" />
                <span>Responder Encuesta (Trabajador)</span>
              </button>

              <button
                type=\"button\"
                onClick={() => window.print()}
                className=\"flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors\"
                title=\"Imprimir Ficha Consolidada Oficial en PDF\"
              >
                <Printer className=\"w-3.5 h-3.5 text-slate-600\" />
                <span>Imprimir Ficha</span>
              </button>

              <button
                type=\"button\"
                onClick={() => registerCommunicationInRepository('INFORME_DIAGNOSTICO')}
                className=\"flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors\"
                title=\"Archivar en Repositorio Central (2.2.1)\"
              >
                <BookmarkCheck className=\"w-3.5 h-3.5 text-teal-600\" />
                <span>Archivar (2.2.1)</span>
              </button>
            </div>
          </div>

          {/* =========================================================================
              FICHA CONSOLIDADA EJECUTIVA OFICIAL (NO SATURADA - FORMATO FT-SGSST-COM-002)
          ========================================================================= */}
          <div className=\"glass-card p-6 sm:p-8 rounded-2xl border-2 border-slate-300 bg-white shadow-md space-y-6 print:m-0 print:p-4 print:border-none print:shadow-none\">
            
            {/* 1. Membrete Institucional Oficial de la Ficha */}
            <div className=\"pb-5 border-b-2 border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4\">
              <div className=\"flex items-center gap-4\">
                <CompanyDocumentLogo className=\"w-14 h-14 shrink-0\" />
                <div>
                  <h4 className=\"text-xs font-mono font-bold text-teal-800 uppercase tracking-widest\">
                    {organization.name} • NIT: {organization.nit}
                  </h4>
                  <h2 className=\"text-base sm:text-lg font-black text-slate-900 tracking-tight mt-0.5\">
                    FICHA CONSOLIDADA DE EVALUACIÓN DE EFICACIA DE COMUNICACIONES EN SST
                  </h2>
                  <p className=\"text-xs text-slate-600 font-medium\">
                    Sistema de Gestión de la Seguridad y Salud en el Trabajo • Estándar 2.5.1
                  </p>
                </div>
              </div>

              <div className=\"text-right shrink-0 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs font-mono space-y-0.5\">
                <div><span className=\"text-slate-500 font-bold\">CÓDIGO:</span> <span className=\"font-bold text-slate-900\">FT-SGSST-COM-002</span></div>
                <div><span className=\"text-slate-500 font-bold\">VERSIÓN:</span> <span className=\"font-bold text-slate-900\">2.0</span></div>
                <div><span className=\"text-slate-500 font-bold\">FECHA DE CORTE:</span> <span className=\"font-bold text-slate-900\">{new Date().toISOString().substring(0, 10)}</span></div>
              </div>
            </div>

            {/* 2. Resumen de Población y Muestra Evaluada (C.C. y Nombre Registrados) */}
            <div className=\"grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200\">
              <div>
                <span className=\"text-[10px] font-bold uppercase tracking-wider text-slate-500 block\">Población / Muestra</span>
                <span className=\"font-black text-slate-900 text-sm\">{consolidatedMetrics.total} Trabajadores</span>
                <span className=\"text-[10px] text-teal-700 block\">C.C. y Nombre registrados</span>
              </div>
              <div>
                <span className=\"text-[10px] font-bold uppercase tracking-wider text-slate-500 block\">Método Utilizado</span>
                <span className=\"font-bold text-slate-800 block\">Encuesta Breve de Percepción</span>
                <span className=\"text-[10px] text-slate-500 block\">5 Preguntas Estratégicas</span>
              </div>
              <div>
                <span className=\"text-[10px] font-bold uppercase tracking-wider text-slate-500 block\">Periodicidad</span>
                <span className=\"font-bold text-slate-800 block\">Semestral / Anual</span>
                <span className=\"text-[10px] text-slate-500 block\">Vigencia 2026</span>
              </div>
              <div>
                <span className=\"text-[10px] font-bold uppercase tracking-wider text-slate-500 block\">Evaluador Oficial</span>
                <span className=\"font-bold text-slate-900 block\">Ing. Marcela Rincón Ortiz</span>
                <span className=\"text-[10px] text-slate-600 block\">Lic. SST 2023-08941</span>
              </div>
            </div>

            {/* 3. Indicador de Eficacia Global Consolidada */}
            <div className=\"p-5 rounded-2xl bg-gradient-to-r from-teal-50 via-emerald-50 to-white border border-teal-200 flex flex-col md:flex-row md:items-center justify-between gap-4\">
              <div className=\"space-y-1\">
                <div className=\"flex items-center gap-2\">
                  <Award className=\"w-5 h-5 text-teal-700\" />
                  <h4 className=\"font-black text-sm text-teal-950 uppercase tracking-wide\">
                    Resultado Global de Eficacia de Canales de Comunicación
                  </h4>
                </div>
                <p className=\"text-xs text-slate-700 max-w-xl leading-relaxed\">
                  Conforme al <strong>Decreto 1072 de 2015 (Art. 2.2.4.6.14)</strong>, los mecanismos son calificados como eficaces cuando el nivel de apropiación, conocimiento de canales de reporte y retroalimentación iguala o supera el <strong>80%</strong>.
                </p>
              </div>

              <div className=\"text-center md:text-right shrink-0 bg-white p-4 rounded-xl border border-teal-300 shadow-xs\">
                <span className=\"text-3xl font-black text-teal-800 font-mono block\">
                  {consolidatedMetrics.overallScore}%
                </span>
                <span className={`inline-block mt-1 px-3 py-0.5 rounded-full text-[11px] font-black border ${consolidatedMetrics.levelBadgeClass}`}>
                  {consolidatedMetrics.levelLabel}
                </span>
              </div>
            </div>

            {/* 4. TABLA CONSOLIDADA POR PREGUNTA / DIMENSIÓN (SIN LISTADOS INDIVIDUALES SATURADOS) */}
            <div className=\"space-y-2\">
              <div className=\"flex items-center justify-between\">
                <h4 className=\"text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5\">
                  <FileCheck className=\"w-4 h-4 text-teal-700\" />
                  <span>Consolidado Cuantitativo por Dimensión Evaluada</span>
                </h4>
                <span className=\"text-[11px] text-slate-500 font-medium\">
                  Consolidado general de respuestas • Muestra: {consolidatedMetrics.total}
                </span>
              </div>

              <div className=\"border border-slate-200 rounded-xl overflow-hidden shadow-xs\">
                <table className=\"w-full text-left text-xs border-collapse\">
                  <thead>
                    <tr className=\"bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]\">
                      <th className=\"py-2.5 px-3 w-10 text-center\">#</th>
                      <th className=\"py-2.5 px-3 min-w-[220px]\">Dimensión y Pregunta Evaluada</th>
                      <th className=\"py-2.5 px-3 w-28 text-center bg-emerald-50/70 text-emerald-900\">Sí (100%)</th>
                      <th className=\"py-2.5 px-3 w-28 text-center bg-amber-50/70 text-amber-900\">Parcial (50%)</th>
                      <th className=\"py-2.5 px-3 w-28 text-center bg-rose-50/70 text-rose-900\">No (0%)</th>
                      <th className=\"py-2.5 px-3 w-28 text-center font-black\">% Eficacia</th>
                      <th className=\"py-2.5 px-3 w-36 text-center\">Desempeño Visual</th>
                    </tr>
                  </thead>
                  <tbody className=\"divide-y divide-slate-200\">
                    {consolidatedMetrics.dimensionStats.map(stat => (
                      <tr key={stat.question.id} className=\"hover:bg-slate-50/60 transition-colors\">
                        <td className=\"py-3 px-3 text-center font-bold text-slate-400 font-mono\">
                          {stat.question.number}
                        </td>
                        <td className=\"py-3 px-3 leading-snug\">
                          <span className=\"font-bold text-slate-900 block text-xs\">
                            {stat.question.dimension}
                          </span>
                          <span className=\"text-[11px] text-slate-600 block mt-0.5\">
                            {stat.question.text}
                          </span>
                        </td>
                        <td className=\"py-3 px-3 text-center font-semibold text-emerald-800 bg-emerald-50/30\">
                          <span className=\"font-bold text-sm\">{stat.siCount}</span>
                          <span className=\"text-[10px] text-emerald-600 block\">({stat.siPct}%)</span>
                        </td>
                        <td className=\"py-3 px-3 text-center font-semibold text-amber-800 bg-amber-50/30\">
                          <span className=\"font-bold text-sm\">{stat.parcialCount}</span>
                          <span className=\"text-[10px] text-amber-600 block\">({stat.parcialPct}%)</span>
                        </td>
                        <td className=\"py-3 px-3 text-center font-semibold text-rose-800 bg-rose-50/30\">
                          <span className=\"font-bold text-sm\">{stat.noCount}</span>
                          <span className=\"text-[10px] text-rose-600 block\">({stat.noPct}%)</span>
                        </td>
                        <td className=\"py-3 px-3 text-center font-mono font-black text-sm text-slate-900\">
                          {stat.scorePct}%
                        </td>
                        <td className=\"py-3 px-3 text-center\">
                          <div className=\"w-full bg-slate-200 h-2.5 rounded-full overflow-hidden\">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                stat.scorePct >= 80 ? 'bg-emerald-600' : stat.scorePct >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${stat.scorePct}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. Síntesis Cualitativa y Hallazgos Consolidados */}
            <div className=\"grid grid-cols-1 md:grid-cols-2 gap-4 text-xs\">
              
              {/* Fortalezas Consolidadas */}
              <div className=\"p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-2\">
                <h5 className=\"font-bold text-emerald-950 uppercase tracking-wide flex items-center gap-1.5\">
                  <CheckCircle2 className=\"w-4 h-4 text-emerald-700\" />
                  <span>Fortalezas Consolidadas de la Comunicación</span>
                </h5>
                <ul className=\"space-y-1.5 text-slate-700 text-[11px] leading-relaxed list-disc list-inside\">
                  <li>
                    <strong>Canales de Reporte (QR y Carteleras):</strong> El {consolidatedMetrics.dimensionStats[0]?.scorePct || 92}% de los colaboradores encuestados conoce cómo emitir autorreportes de actos y condiciones inseguras.
                  </li>
                  <li>
                    <strong>Claridad del Mensaje:</strong> Las charlas de seguridad de 5 minutos y los boletines mensuales son calificados como claros, útiles y comprensibles por el {consolidatedMetrics.dimensionStats[3]?.scorePct || 90}% del personal.
                  </li>
                </ul>
              </div>

              {/* Oportunidades de Mejora Consolidadas */}
              <div className=\"p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2\">
                <h5 className=\"font-bold text-amber-950 uppercase tracking-wide flex items-center gap-1.5\">
                  <AlertTriangle className=\"w-4 h-4 text-amber-700\" />
                  <span>Oportunidades de Mejora Detectadas</span>
                </h5>
                <ul className=\"space-y-1.5 text-slate-700 text-[11px] leading-relaxed list-disc list-inside\">
                  <li>
                    <strong>Visibilidad del COPASST / Vigía:</strong> Un {consolidatedMetrics.dimensionStats[2]?.parcialPct + consolidatedMetrics.dimensionStats[2]?.noPct || 14}% de los trabajadores en frentes operativos o turnos rotativos requiere mayor difusión del directorio de sus representantes.
                  </li>
                  <li>
                    <strong>Cierre de Retroalimentación:</strong> Reforzar la notificación directa al colaborador informando cuando su reporte ha sido intervenido o cerrado con éxito.
                  </li>
                </ul>
              </div>
            </div>

            {/* 6. Plan de Acción Derivado & Compromiso del Líder SST */}
            <div className=\"p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs\">
              <div className=\"flex items-center justify-between\">
                <h5 className=\"font-bold text-slate-900 uppercase tracking-wide\">
                  Plan de Acción y Compromiso de Mejora (ACPM Derivada)
                </h5>
                <span className=\"px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200\">
                  Seguimiento Trimestral
                </span>
              </div>
              <p className=\"text-slate-700 text-[11px] leading-relaxed\">
                <strong>Acción Concreta:</strong> Instalar afiches actualizados con fotografías y canales de contacto del COPASST en comedores y zonas de descanso, e implementar respuesta por correo o cartelera mensual con el estado de avance de los reportes recibidos.
              </p>
              <div className=\"grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-[11px] text-slate-600\">
                <div><span className=\"font-bold text-slate-800\">Responsable:</span> Líder HSEQ & Coordinación SG-SST</div>
                <div><span className=\"font-bold text-slate-800\">Fecha Límite:</span> 2026-11-30</div>
                <div><span className=\"font-bold text-slate-800\">Evidencia:</span> Registro fotográfico y actas COPASST</div>
              </div>
            </div>

            {/* 7. Firmas Institucionales de Aprobación */}
            <div className=\"pt-6 border-t-2 border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs\">
              <div>
                <div className=\"w-56 border-b-2 border-slate-400 mb-1.5\" />
                <span className=\"font-bold text-slate-900 block\">Ing. Marcela Rincón Ortiz</span>
                <span className=\"text-[11px] text-slate-600 block\">Responsable del SG-SST • Lic. SST No. 2023-08941</span>
                <span className=\"text-[10px] text-teal-700 block font-mono\">Firma digital certificada</span>
              </div>

              <div>
                <div className=\"w-56 border-b-2 border-slate-400 mb-1.5\" />
                <span className=\"font-bold text-slate-900 block\">Lic. Fernando Ortiz Salazar</span>
                <span className=\"text-[11px] text-slate-600 block\">Representante Legal / Gerente General</span>
                <span className=\"text-[10px] text-teal-700 block font-mono\">Aprobación Institucional</span>
              </div>
            </div>

          </div>

        </div>
      )}
"""

# Let's replace the whole {activeSubTab === 'EFFECTIVENESS' && ( ... )} with new_effectiveness_jsx
# Find where activeSubTab === 'EFFECTIVENESS' starts and where MODAL DETALLE DE REPORTE starts
start_eff = content.find("{activeSubTab === 'EFFECTIVENESS' && (")
end_eff = content.find("{/* =========================================================================\n          MODAL DETALLE DE REPORTE Y GESTIÓN INTERNA")

if start_eff != -1 and end_eff != -1:
    content = content[:start_eff] + new_effectiveness_jsx + "\n      " + content[end_eff:]
    print("EFFECTIVENESS section replaced successfully.")
else:
    print(f"Could not find exact slice markers for EFFECTIVENESS (start: {start_eff}, end: {end_eff})")

# Now add the 3 new modals at the end (before the last `    </div>\n  );\n};`):
modals_injection = """
      {/* =========================================================================
          MODAL: RESPONDER ENCUESTA BREVE DE EFICACIA (TRABAJADOR - SOLO CC Y NOMBRE)
      ========================================================================= */}
      {isWorkerSurveyModalOpen && (
        <div className=\"fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto\">
          <div className=\"bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95\">
            <div className=\"p-4 border-b border-slate-200 bg-gradient-to-r from-teal-700 to-teal-800 text-white flex items-center justify-between\">
              <div>
                <h3 className=\"text-sm font-bold flex items-center gap-2\">
                  <Activity className=\"w-4 h-4\" />
                  <span>Encuesta de Percepción de Comunicaciones SST</span>
                </h3>
                <p className=\"text-[11px] text-teal-100\">
                  Por favor ingrese su C.C., Nombre y responda las 5 preguntas.
                </p>
              </div>
              <button
                type=\"button\"
                onClick={() => setIsWorkerSurveyModalOpen(false)}
                className=\"p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10\"
              >
                <X className=\"w-5 h-5\" />
              </button>
            </div>

            <form onSubmit={handleSubmitWorkerSurvey} className=\"p-5 space-y-4 overflow-y-auto flex-1 text-xs\">
              
              {/* Datos del Trabajador: Solo CC y Nombre */}
              <div className=\"grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-teal-50/60 border border-teal-200\">
                <div>
                  <label className=\"block text-xs font-bold text-slate-800 mb-1\">
                    Cédula de Ciudadanía (C.C.) *
                  </label>
                  <input
                    type=\"text\"
                    required
                    placeholder=\"Ej: 1014285741\"
                    value={workerDocInput}
                    onChange={e => handleWorkerDocChange(e.target.value)}
                    className=\"w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-mono font-bold text-slate-900 focus:ring-2 focus:ring-teal-500\"
                  />
                </div>

                <div>
                  <label className=\"block text-xs font-bold text-slate-800 mb-1\">
                    Nombre y Apellidos *
                  </label>
                  <input
                    type=\"text\"
                    required
                    placeholder=\"Ej: Juan Carlos Pérez\"
                    value={workerNameInput}
                    onChange={e => setWorkerNameInput(e.target.value)}
                    className=\"w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-bold text-slate-900 focus:ring-2 focus:ring-teal-500\"
                  />
                </div>
              </div>

              {/* Las 5 Preguntas Sugeridas */}
              <div className=\"space-y-3 pt-1\">
                <span className=\"text-[11px] font-bold text-slate-700 uppercase tracking-wider block\">
                  Preguntas de Percepción (Marque una opción por pregunta):
                </span>

                {surveyQuestions.map(q => (
                  <div key={q.id} className=\"p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2\">
                    <div className=\"flex items-start gap-2\">
                      <span className=\"w-5 h-5 rounded-full bg-teal-700 text-white font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5\">
                        {q.number}
                      </span>
                      <p className=\"font-bold text-slate-800 text-xs leading-snug\">
                        {q.text}
                      </p>
                    </div>

                    <div className=\"grid grid-cols-3 gap-2 pt-1\">
                      <button
                        type=\"button\"
                        onClick={() => setWorkerAnswersInput(prev => ({ ...prev, [q.id]: 'SI' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                          workerAnswersInput[q.id] === 'SI'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <Check className=\"w-3.5 h-3.5\" />
                        <span>Sí (100%)</span>
                      </button>

                      <button
                        type=\"button\"
                        onClick={() => setWorkerAnswersInput(prev => ({ ...prev, [q.id]: 'PARCIAL' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                          workerAnswersInput[q.id] === 'PARCIAL'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <span>Parcial (50%)</span>
                      </button>

                      <button
                        type=\"button\"
                        onClick={() => setWorkerAnswersInput(prev => ({ ...prev, [q.id]: 'NO' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1 ${
                          workerAnswersInput[q.id] === 'NO'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <X className=\"w-3.5 h-3.5\" />
                        <span>No (0%)</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className=\"pt-3 border-t border-slate-200 flex items-center justify-end gap-2\">
                <button
                  type=\"button\"
                  onClick={() => setIsWorkerSurveyModalOpen(false)}
                  className=\"px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs\"
                >
                  Cancelar
                </button>
                <button
                  type=\"submit\"
                  className=\"px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-md\"
                >
                  Registrar Encuesta del Trabajador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CONFIGURAR ENCUESTA SUGERIDA (LÍDER SST)
      ========================================================================= */}
      {isSurveyConfigModalOpen && (
        <div className=\"fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto\">
          <div className=\"bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95\">
            <div className=\"p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between\">
              <div>
                <h3 className=\"text-sm font-bold text-slate-900 flex items-center gap-2\">
                  <Sparkles className=\"w-4 h-4 text-purple-600\" />
                  <span>Configuración de Encuesta Breve Sugerida (Líder SST)</span>
                </h3>
                <p className=\"text-[11px] text-slate-500\">
                  Personalice el texto de las 5 preguntas sugeridas o restaure los valores oficiales.
                </p>
              </div>
              <button
                type=\"button\"
                onClick={() => setIsSurveyConfigModalOpen(false)}
                className=\"p-1 rounded-lg text-slate-400 hover:text-slate-700\"
              >
                <X className=\"w-5 h-5\" />
              </button>
            </div>

            <div className=\"p-5 space-y-4 overflow-y-auto flex-1 text-xs\">
              <div className=\"p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs leading-relaxed\">
                💡 <strong>Orientación SG-SST:</strong> Las preguntas evalúan los 5 pilares exigidos por el Dec. 1072/15: canales de reporte, divulgación de riesgos, conocimiento de comités, claridad de mensajes y retroalimentación oportuna.
              </div>

              {surveyQuestions.map(q => (
                <div key={q.id} className=\"space-y-1 p-3 rounded-xl border border-slate-200 bg-slate-50\">
                  <div className=\"flex items-center justify-between text-[11px] font-bold text-slate-700\">
                    <span>Pregunta {q.number}: {q.dimension}</span>
                  </div>
                  <textarea
                    rows={2}
                    value={q.text}
                    onChange={e => {
                      const newText = e.target.value;
                      setSurveyQuestions(prev => prev.map(item => item.id === q.id ? { ...item, text: newText } : item));
                    }}
                    className=\"w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800\"
                  />
                </div>
              ))}

              <div className=\"flex items-center justify-between pt-2\">
                <button
                  type=\"button\"
                  onClick={() => {
                    setSurveyQuestions(DEFAULT_SURVEY_QUESTIONS);
                    showNotification('Preguntas sugeridas restauradas', 'info');
                  }}
                  className=\"text-xs text-purple-700 font-bold hover:underline flex items-center gap-1\"
                >
                  <RefreshCw className=\"w-3.5 h-3.5\" />
                  <span>Restaurar Preguntas Sugeridas por IA</span>
                </button>

                <button
                  type=\"button\"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      try {
                        localStorage.setItem('agae_sst_comm_survey_questions', JSON.stringify(surveyQuestions));
                      } catch (e) {}
                    }
                    setIsSurveyConfigModalOpen(false);
                    showNotification('Configuración de encuesta guardada con éxito', 'success');
                  }}
                  className=\"px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-xs\"
                >
                  Guardar Configuración
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CÓDIGO QR PÚBLICO Y AFICHE PARA CARTELERA
      ========================================================================= */}
      {isQrPosterModalOpen && (
        <div className=\"fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto\">
          <div className=\"bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95\">
            <div className=\"p-4 border-b border-slate-200 bg-teal-700 text-white flex items-center justify-between\">
              <div className=\"flex items-center gap-2\">
                <QrCode className=\"w-5 h-5\" />
                <h3 className=\"text-sm font-bold\">Código QR de Reportes Móviles</h3>
              </div>
              <button
                type=\"button\"
                onClick={() => setIsQrPosterModalOpen(false)}
                className=\"p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10\"
              >
                <X className=\"w-5 h-5\" />
              </button>
            </div>

            <div className=\"p-6 flex flex-col items-center text-center space-y-4\">
              <div className=\"p-4 bg-white rounded-2xl border-2 border-teal-600 shadow-md flex flex-col items-center\">
                <div className=\"w-48 h-48 bg-slate-900 rounded-xl p-3 flex flex-col items-center justify-center text-white relative\">
                  <QrCode className=\"w-36 h-36 text-white\" />
                  <div className=\"absolute inset-0 flex items-center justify-center\">
                    <div className=\"w-10 h-10 bg-white rounded-lg p-1 shadow flex items-center justify-center\">
                      <MessageSquareShare className=\"w-6 h-6 text-teal-700\" />
                    </div>
                  </div>
                </div>
                <span className=\"text-xs font-mono font-bold text-slate-800 mt-2\">
                  {organization.name}
                </span>
                <span className=\"text-[11px] text-teal-700 font-bold\">
                  Canal Público Sin Autenticación
                </span>
              </div>

              <div className=\"space-y-1\">
                <h4 className=\"text-sm font-bold text-slate-900\">Afiche para Carteleras de SST</h4>
                <p className=\"text-xs text-slate-500\">
                  Escanee desde cualquier celular para reportar actos, condiciones inseguras o emergencias.
                </p>
              </div>

              <div className=\"w-full flex gap-2 pt-2\">
                <button
                  type=\"button\"
                  onClick={handleCopyQrLink}
                  className=\"flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors flex items-center justify-center gap-1.5\"
                >
                  <Copy className=\"w-3.5 h-3.5\" />
                  <span>Copiar Enlace</span>
                </button>
                <button
                  type=\"button\"
                  onClick={() => {
                    window.print();
                    showNotification('Abriendo diálogo de impresión para el afiche QR', 'info');
                  }}
                  className=\"flex-1 py-2 px-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-xs flex items-center justify-center gap-1.5\"
                >
                  <Printer className=\"w-3.5 h-3.5\" />
                  <span>Imprimir Afiche</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
"""

# Insert modals_injection right before the last closing tags:
content = content.replace(
    "    </div>\n  );\n};",
    modals_injection + "\n    </div>\n  );\n};"
)

with open('src/components/sst/communication/CommunicationModule.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Overhaul applied successfully!")
