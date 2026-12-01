import re

filepath = 'src/components/sst/communication/CommunicationModule.tsx'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add isShareSurveyModalOpen state and storage sync
old_state_block = '''  const [isSurveyConfigModalOpen, setIsSurveyConfigModalOpen] = useState(false);
  const [isWorkerSurveyModalOpen, setIsWorkerSurveyModalOpen] = useState(false);
  const [isQrPosterModalOpen, setIsQrPosterModalOpen] = useState(false);'''

new_state_block = '''  const [isSurveyConfigModalOpen, setIsSurveyConfigModalOpen] = useState(false);
  const [isWorkerSurveyModalOpen, setIsWorkerSurveyModalOpen] = useState(false);
  const [isQrPosterModalOpen, setIsQrPosterModalOpen] = useState(false);
  const [isShareSurveyModalOpen, setIsShareSurveyModalOpen] = useState(false);
  const [surveyLinkCopied, setSurveyLinkCopied] = useState(false);
  const [showAllSurveyResponses, setShowAllSurveyResponses] = useState(false);

  // Escuchar respuestas de trabajadores enviadas desde la página pública /encuesta-eficacia
  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('agae_sst_comm_survey_responses');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setSurveyResponses(parsed);
        }
      } catch (e) {}
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleAddQuestion = () => {
    const nextNum = surveyQuestions.length + 1;
    const newQ: SurveyQuestionItem = {
      id: `Q${Date.now()}`,
      number: nextNum,
      text: 'Nueva pregunta para evaluar la claridad y efectividad de los canales de SST...',
      dimension: 'Canales de Información y Consulta'
    };
    setSurveyQuestions(prev => [...prev, newQ]);
    showNotification('Nueva pregunta agregada a la encuesta', 'info');
  };

  const handleDeleteQuestion = (id: string) => {
    if (surveyQuestions.length <= 1) {
      showNotification('Debe haber al menos 1 pregunta en la encuesta', 'warning');
      return;
    }
    setSurveyQuestions(prev => prev.filter(q => q.id !== id).map((q, idx) => ({ ...q, number: idx + 1 })));
    showNotification('Pregunta eliminada de la encuesta', 'info');
  };

  const handleDeleteSurveyResponse = (respId: string) => {
    const updated = surveyResponses.filter(r => r.id !== respId);
    setSurveyResponses(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('agae_sst_comm_survey_responses', JSON.stringify(updated));
      } catch (e) {}
    }
    showNotification('Respuesta de trabajador eliminada del consolidado', 'info');
  };

  const handleResetSurveyResponses = () => {
    if (confirm('¿Desea restablecer las respuestas de la encuesta a la muestra predeterminada?')) {
      setSurveyResponses(INITIAL_SURVEY_RESPONSES);
      if (typeof window !== 'undefined') {
        localStorage.setItem('agae_sst_comm_survey_responses', JSON.stringify(INITIAL_SURVEY_RESPONSES));
      }
      showNotification('Muestra de respuestas restablecida con éxito', 'info');
    }
  };'''

assert old_state_block in content, "old_state_block not found"
content = content.replace(old_state_block, new_state_block, 1)
print("Updated state and added question handlers")

# 2. Update Header buttons in EFFECTIVENESS tab
old_header_buttons = '''            {/* Botones de Acción para el Líder SST y el Trabajador */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsSurveyConfigModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors shadow-xs"
                title="Configurar o revisar las 5 preguntas sugeridas para evaluar la eficacia"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>Configurar Encuesta (Líder SST)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsWorkerSurveyModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs transition-colors shadow-xs"
                title="Permitir a un trabajador registrar su encuesta con solo CC y Nombre"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Responder Encuesta (Trabajador)</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors"
                title="Imprimir Ficha Consolidada Oficial en PDF"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span>Imprimir Ficha</span>
              </button>

              <button
                type="button"
                onClick={() => registerCommunicationInRepository('INFORME_DIAGNOSTICO')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors"
                title="Archivar en Repositorio Central (2.2.1)"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Archivar (2.2.1)</span>
              </button>
            </div>'''

new_header_buttons = '''            {/* Botones de Acción para el Líder SST y el Trabajador */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsShareSurveyModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"
                title="Compartir enlace público o código QR con los trabajadores para que respondan con su CC y Nombre"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartir Enlace Encuesta</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSurveyConfigModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors shadow-2xs cursor-pointer"
                title="Editar, agregar o eliminar preguntas del formulario de eficacia"
              >
                <Edit3 className="w-3.5 h-3.5 text-purple-600" />
                <span>Editar Formulario (Líder SST)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsWorkerSurveyModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-colors shadow-2xs cursor-pointer"
                title="Registrar respuesta manualmente con C.C. y Nombre"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Registrar Respuesta Trabajador</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
                title="Imprimir Ficha Consolidada Oficial en PDF"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600" />
                <span>Imprimir Ficha</span>
              </button>

              <button
                type="button"
                onClick={() => registerCommunicationInRepository('INFORME_DIAGNOSTICO')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"
                title="Archivar en Repositorio Central (2.2.1)"
              >
                <BookmarkCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Archivar (2.2.1)</span>
              </button>
            </div>'''

assert old_header_buttons in content, "old_header_buttons not found"
content = content.replace(old_header_buttons, new_header_buttons, 1)
print("Updated header buttons in EFFECTIVENESS tab")

# 3. Add Compact Registered Responses Section to Consolidated Card FT-SGSST-COM-002
# Insert right after the dimension table closing div and before section 5 (Síntesis Cualitativa)
old_dim_table_end = '''              </div>
            </div>

            {/* 5. Síntesis Cualitativa y Hallazgos Consolidados */}'''

new_dim_table_end = '''              </div>
            </div>

            {/* 4.1 REGISTRO BREVE CONSOLIDADO DE TRABAJADORES (CÉDULA Y NOMBRE) */}
            <div className="space-y-2.5 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-teal-700" />
                    <span>Registro Breve de Respuestas Consolidadas ({surveyResponses.length})</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Consolidado de trabajadores que diligenciaron la encuesta con su Cédula y Nombre.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {surveyResponses.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSurveyResponses(!showAllSurveyResponses)}
                      className="text-[11px] font-bold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    >
                      {showAllSurveyResponses ? `Ver Menos (Mostrar 8)` : `Ver Todos (${surveyResponses.length})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetSurveyResponses}
                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 px-2 py-1 rounded border border-slate-200 transition-colors"
                    title="Restablecer a la muestra de prueba"
                  >
                    Restablecer Muestra
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                      <th className="py-2 px-3 w-10 text-center">#</th>
                      <th className="py-2 px-3 w-28 font-mono">Fecha</th>
                      <th className="py-2 px-3 w-32 font-mono">Cédula (C.C.)</th>
                      <th className="py-2 px-3">Nombre del Colaborador</th>
                      <th className="py-2 px-3 w-28 text-center font-bold">Puntaje</th>
                      <th className="py-2 px-3 w-16 text-center print:hidden">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(showAllSurveyResponses ? surveyResponses : surveyResponses.slice(0, 8)).map((resp, idx) => {
                      const totalQ = Object.keys(resp.answers).length || 1;
                      let scoreSum = 0;
                      Object.values(resp.answers).forEach(val => {
                        if (val === 'SI') scoreSum += 100;
                        else if (val === 'PARCIAL') scoreSum += 50;
                      });
                      const individualScore = Math.round(scoreSum / totalQ);

                      return (
                        <tr key={resp.id} className="hover:bg-slate-50/70 transition-colors text-[11px]">
                          <td className="py-2 px-3 text-center text-slate-400 font-mono font-semibold">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 font-mono text-slate-600">
                            {resp.submittedAt}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-slate-900">
                            {resp.workerDocument}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {resp.workerName}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${
                              individualScore >= 80 ? 'bg-emerald-100 text-emerald-800' :
                              individualScore >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {individualScore}%
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center print:hidden">
                            <button
                              type="button"
                              onClick={() => handleDeleteSurveyResponse(resp.id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Eliminar registro"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 5. Síntesis Cualitativa y Hallazgos Consolidados */}'''

assert old_dim_table_end in content, "old_dim_table_end not found"
content = content.replace(old_dim_table_end, new_dim_table_end, 1)
print("Added compact registered responses section to consolidated sheet")

# 4. Enhance Survey Config Modal (Allow Leader SST to Add, Edit, Delete questions)
old_config_modal = '''              {surveyQuestions.map(q => (
                <div key={q.id} className="space-y-1 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span>Pregunta {q.number}: {q.dimension}</span>
                  </div>
                  <textarea
                    rows={2}
                    value={q.text}
                    onChange={e => {
                      const newText = e.target.value;
                      setSurveyQuestions(prev => prev.map(item => item.id === q.id ? { ...item, text: newText } : item));
                    }}
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800"
                  />
                </div>
              ))}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSurveyQuestions(DEFAULT_SURVEY_QUESTIONS);
                    showNotification('Preguntas sugeridas restauradas', 'info');
                  }}
                  className="text-xs text-purple-700 font-bold hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restaurar Preguntas Sugeridas por IA</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      try {
                        localStorage.setItem('agae_sst_comm_survey_questions', JSON.stringify(surveyQuestions));
                      } catch (e) {}
                    }
                    setIsSurveyConfigModalOpen(false);
                    showNotification('Configuración de encuesta guardada con éxito', 'success');
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-xs"
                >
                  Guardar Configuración
                </button>
              </div>'''

new_config_modal = '''              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs">
                  Banco de Preguntas ({surveyQuestions.length} formuladas):
                </span>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Pregunta</span>
                </button>
              </div>

              {surveyQuestions.map(q => (
                <div key={q.id} className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded bg-teal-700 text-white text-[10px] font-black flex items-center justify-center">
                        {q.number}
                      </span>
                      <input
                        type="text"
                        value={q.dimension}
                        onChange={e => {
                          const newDim = e.target.value;
                          setSurveyQuestions(prev => prev.map(item => item.id === q.id ? { ...item, dimension: newDim } : item));
                        }}
                        placeholder="Nombre de la Dimensión (ej: Canales Oficiales)"
                        className="font-bold text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-teal-600 bg-transparent px-1 py-0.5 outline-hidden text-xs"
                      />
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors"
                      title="Eliminar esta pregunta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={q.text}
                    onChange={e => {
                      const newText = e.target.value;
                      setSurveyQuestions(prev => prev.map(item => item.id === q.id ? { ...item, text: newText } : item));
                    }}
                    placeholder="Redacte la pregunta para el trabajador..."
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800 focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              ))}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setSurveyQuestions(DEFAULT_SURVEY_QUESTIONS);
                    showNotification('Preguntas sugeridas restauradas', 'info');
                  }}
                  className="text-xs text-purple-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restaurar Preguntas Sugeridas por IA</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSurveyConfigModalOpen(false)}
                    className="px-3 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        try {
                          localStorage.setItem('agae_sst_comm_survey_questions', JSON.stringify(surveyQuestions));
                        } catch (e) {}
                      }
                      setIsSurveyConfigModalOpen(false);
                      showNotification('✓ Formulario editable de encuesta guardado con éxito', 'success');
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    Guardar Formulario
                  </button>
                </div>
              </div>'''

assert old_config_modal in content, "old_config_modal not found"
content = content.replace(old_config_modal, new_config_modal, 1)
print("Enhanced survey config modal with add and delete capabilities")

# 5. Add Modal to Share Survey Link with Workers
modal_share_markup = '''      {/* =========================================================================
          MODAL: COMPARTIR ENLACE DE ENCUESTA CON TRABAJADORES (ENLACE / WHATSAPP / QR)
      ========================================================================= */}
      {isShareSurveyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-in zoom-in-95 border border-slate-200">
            <div className="p-5 bg-gradient-to-r from-teal-800 to-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-xl bg-white/10 backdrop-blur-xs">
                  <Share2 className="w-5 h-5 text-teal-200" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">Compartir Encuesta de Eficacia</h3>
                  <span className="text-[11px] text-teal-100">Enlace directo para trabajadores • Estándar 2.5.1</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareSurveyModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs text-slate-800">
              <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200 text-teal-950 space-y-1">
                <span className="font-bold block text-xs">📋 Instrucciones para el Líder SG-SST:</span>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  Envíe este enlace a sus trabajadores mediante WhatsApp, correo corporativo o publique el código QR en las carteleras informativas. Al ingresar, el trabajador <strong>solo registrará su C.C. y Nombre</strong> y responderá las preguntas configuradas.
                </p>
              </div>

              {/* Caja de Enlace Web Directo */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block text-xs">
                  Enlace Web de la Encuesta Móvil / PC:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? `${window.location.origin}/encuesta-eficacia` : 'https://agaesolutions.com/encuesta-eficacia'}
                    className="flex-1 p-2.5 rounded-xl border border-slate-300 font-mono text-xs bg-slate-50 text-slate-700 select-all"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const url = typeof window !== 'undefined' ? `${window.location.origin}/encuesta-eficacia` : 'https://agaesolutions.com/encuesta-eficacia';
                      navigator.clipboard.writeText(url);
                      setSurveyLinkCopied(true);
                      showNotification('✓ Enlace copiado al portapapeles', 'success');
                      setTimeout(() => setSurveyLinkCopied(false), 2500);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors shadow-xs cursor-pointer"
                  >
                    {surveyLinkCopied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    <span>{surveyLinkCopied ? '¡Copiado!' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Botón WhatsApp */}
              <div>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `Hola estimado colaborador, por favor apóyanos respondiendo esta breve encuesta de 2 minutos sobre la eficacia de los canales de comunicación de SST: ${
                      typeof window !== 'undefined' ? `${window.location.origin}/encuesta-eficacia` : 'https://agaesolutions.com/encuesta-eficacia'
                    }`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar por WhatsApp a los Trabajadores</span>
                </a>
              </div>

              {/* Visualizador de Código QR */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                  Escanear con Cámara de Teléfono Celular
                </span>
                <div className="flex justify-center">
                  <div className="p-3 bg-white rounded-2xl border-2 border-slate-300 shadow-sm inline-block">
                    <QrCode className="w-28 h-28 text-slate-800" />
                  </div>
                </div>
                <span className="text-[10px] text-slate-500 block">
                  Apunta la cámara de cualquier celular para abrir la encuesta al instante
                </span>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsShareSurveyModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
'''

# Insert the share modal before the existing QrPoster modal
old_poster_modal = '''      {/* =========================================================================
          MODAL: CÓDIGO QR PÚBLICO Y AFICHE PARA CARTELERA'''

assert old_poster_modal in content, "old_poster_modal not found"
content = content.replace(old_poster_modal, modal_share_markup + '\n' + old_poster_modal, 1)
print("Inserted share survey modal")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("CommunicationModule.tsx updated successfully!")
