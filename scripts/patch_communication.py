filepath = 'src/components/sst/communication/CommunicationModule.tsx'

with open(filepath, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# 1. Replace header buttons (between line 1070 and line 1111)
start_btn = None
end_btn = None
for i, l in enumerate(lines):
    if 'Botones de' in l and 'L' in l and 'der SST y el Trabajador' in l:
        start_btn = i
    if start_btn is not None and i > start_btn and '</div>' in l and any('FICHA CONSOLIDADA' in lines[k] for k in range(i+1, min(i+6, len(lines)))):
        end_btn = i
        break

assert start_btn is not None and end_btn is not None, "Buttons block not found"

new_buttons_lines = [
    '            {/* Botones de Accion para el Lider SST y el Trabajador */}\n',
    '            <div className="flex flex-wrap items-center gap-2 shrink-0">\n',
    '              <button\n',
    '                type="button"\n',
    '                onClick={() => setIsShareSurveyModalOpen(true)}\n',
    '                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-800 hover:bg-teal-700 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"\n',
    '                title="Compartir enlace publico o codigo QR con los trabajadores para que respondan con su CC y Nombre"\n',
    '              >\n',
    '                <Share2 className="w-3.5 h-3.5" />\n',
    '                <span>Compartir Enlace Encuesta</span>\n',
    '              </button>\n',
    '\n',
    '              <button\n',
    '                type="button"\n',
    '                onClick={() => setIsSurveyConfigModalOpen(true)}\n',
    '                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors shadow-2xs cursor-pointer"\n',
    '                title="Editar, agregar o eliminar preguntas del formulario de eficacia"\n',
    '              >\n',
    '                <Edit3 className="w-3.5 h-3.5 text-purple-600" />\n',
    '                <span>Editar Formulario (Lider SST)</span>\n',
    '              </button>\n',
    '\n',
    '              <button\n',
    '                type="button"\n',
    '                onClick={() => setIsWorkerSurveyModalOpen(true)}\n',
    '                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-colors shadow-2xs cursor-pointer"\n',
    '                title="Registrar respuesta manualmente con C.C. y Nombre"\n',
    '              >\n',
    '                <Plus className="w-3.5 h-3.5" />\n',
    '                <span>Registrar Respuesta Trabajador</span>\n',
    '              </button>\n',
    '\n',
    '              <button\n',
    '                type="button"\n',
    '                onClick={() => window.print()}\n',
    '                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"\n',
    '                title="Imprimir Ficha Consolidada Oficial en PDF"\n',
    '              >\n',
    '                <Printer className="w-3.5 h-3.5 text-slate-600" />\n',
    '                <span>Imprimir Ficha</span>\n',
    '              </button>\n',
    '\n',
    '              <button\n',
    '                type="button"\n',
    '                onClick={() => registerCommunicationInRepository(\'INFORME_DIAGNOSTICO\')}\n',
    '                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs border border-slate-300 transition-colors cursor-pointer"\n',
    '                title="Archivar en Repositorio Central (2.2.1)"\n',
    '              >\n',
    '                <BookmarkCheck className="w-3.5 h-3.5 text-teal-600" />\n',
    '                <span>Archivar (2.2.1)</span>\n',
    '              </button>\n',
    '            </div>\n'
]

lines[start_btn:end_btn+1] = new_buttons_lines
print("Replaced header buttons successfully!")

# 2. Insert Compact Registered Responses Section right after Dimension Table
insert_pos = None
for i, l in enumerate(lines):
    if 'Consolidado Cuantitativo por Dimensi' in l:
        # find closing div of this section
        for k in range(i, len(lines)):
            if '5. S' in lines[k] and 'ntesis Cualitativa' in lines[k]:
                insert_pos = k
                break
        break

assert insert_pos is not None, "Insert pos after dimension table not found"

compact_table_lines = [
    '            {/* 4.1 REGISTRO BREVE CONSOLIDADO DE TRABAJADORES (CEDULA Y NOMBRE) */}\n',
    '            <div className="space-y-2.5 pt-2">\n',
    '              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">\n',
    '                <div>\n',
    '                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">\n',
    '                    <Users className="w-4 h-4 text-teal-700" />\n',
    '                    <span>Registro Breve de Respuestas Consolidadas ({surveyResponses.length})</span>\n',
    '                  </h4>\n',
    '                  <p className="text-[11px] text-slate-500">\n',
    '                    Consolidado de trabajadores que diligenciaron la encuesta con su Cedula y Nombre.\n',
    '                  </p>\n',
    '                </div>\n',
    '\n',
    '                <div className="flex items-center gap-2">\n',
    '                  {surveyResponses.length > 8 && (\n',
    '                    <button\n',
    '                      type="button"\n',
    '                      onClick={() => setShowAllSurveyResponses(!showAllSurveyResponses)}\n',
    '                      className="text-[11px] font-bold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"\n',
    '                    >\n',
    '                      {showAllSurveyResponses ? `Ver Menos (Mostrar 8)` : `Ver Todos (${surveyResponses.length})`}\n',
    '                    </button>\n',
    '                  )}\n',
    '                  <button\n',
    '                    type="button"\n',
    '                    onClick={handleResetSurveyResponses}\n',
    '                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 px-2 py-1 rounded border border-slate-200 transition-colors cursor-pointer"\n',
    '                    title="Restablecer a la muestra de prueba"\n',
    '                  >\n',
    '                    Restablecer Muestra\n',
    '                  </button>\n',
    '                </div>\n',
    '              </div>\n',
    '\n',
    '              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">\n',
    '                <table className="w-full text-left text-xs border-collapse">\n',
    '                  <thead>\n',
    '                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">\n',
    '                      <th className="py-2 px-3 w-10 text-center">#</th>\n',
    '                      <th className="py-2 px-3 w-28 font-mono">Fecha</th>\n',
    '                      <th className="py-2 px-3 w-32 font-mono">Cedula (C.C.)</th>\n',
    '                      <th className="py-2 px-3">Nombre del Colaborador</th>\n',
    '                      <th className="py-2 px-3 w-28 text-center font-bold">Puntaje</th>\n',
    '                      <th className="py-2 px-3 w-16 text-center print:hidden">Accion</th>\n',
    '                    </tr>\n',
    '                  </thead>\n',
    '                  <tbody className="divide-y divide-slate-100">\n',
    '                    {(showAllSurveyResponses ? surveyResponses : surveyResponses.slice(0, 8)).map((resp, idx) => {\n',
    '                      const totalQ = Object.keys(resp.answers).length || 1;\n',
    '                      let scoreSum = 0;\n',
    '                      Object.values(resp.answers).forEach(val => {\n',
    '                        if (val === \'SI\') scoreSum += 100;\n',
    '                        else if (val === \'PARCIAL\') scoreSum += 50;\n',
    '                      });\n',
    '                      const individualScore = Math.round(scoreSum / totalQ);\n',
    '\n',
    '                      return (\n',
    '                        <tr key={resp.id} className="hover:bg-slate-50/70 transition-colors text-[11px]">\n',
    '                          <td className="py-2 px-3 text-center text-slate-400 font-mono font-semibold">\n',
    '                            {idx + 1}\n',
    '                          </td>\n',
    '                          <td className="py-2 px-3 font-mono text-slate-600">\n',
    '                            {resp.submittedAt}\n',
    '                          </td>\n',
    '                          <td className="py-2 px-3 font-mono font-bold text-slate-900">\n',
    '                            {resp.workerDocument}\n',
    '                          </td>\n',
    '                          <td className="py-2 px-3 font-semibold text-slate-800">\n',
    '                            {resp.workerName}\n',
    '                          </td>\n',
    '                          <td className="py-2 px-3 text-center">\n',
    '                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-mono font-black ${\n',
    '                              individualScore >= 80 ? \'bg-emerald-100 text-emerald-800\' :\n',
    '                              individualScore >= 60 ? \'bg-amber-100 text-amber-800\' : \'bg-rose-100 text-rose-800\'\n',
    '                            }`}>\n',
    '                              {individualScore}%\n',
    '                            </span>\n',
    '                          </td>\n',
    '                          <td className="py-2 px-3 text-center print:hidden">\n',
    '                            <button\n',
    '                              type="button"\n',
    '                              onClick={() => handleDeleteSurveyResponse(resp.id)}\n',
    '                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"\n',
    '                              title="Eliminar registro"\n',
    '                            >\n',
    '                              <Trash2 className="w-3.5 h-3.5" />\n',
    '                            </button>\n',
    '                          </td>\n',
    '                        </tr>\n',
    '                      );\n',
    '                    })}\n',
    '                  </tbody>\n',
    '                </table>\n',
    '              </div>\n',
    '            </div>\n\n'
]

lines[insert_pos:insert_pos] = compact_table_lines
print("Inserted compact registered responses table!")

# 3. Enhance Survey Config Modal (lines with isSurveyConfigModalOpen)
cfg_start = None
cfg_end = None
for i, l in enumerate(lines):
    if 'isSurveyConfigModalOpen && (' in l:
        cfg_start = i
    if cfg_start is not None and i > cfg_start and 'C' in l and 'DIGO QR P' in l and 'BLICO' in l:
        cfg_end = i
        break

assert cfg_start is not None and cfg_end is not None, "Survey config modal not found"

new_config_modal_str = '''      {isSurveyConfigModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Configuración de Encuesta Editable (Líder SST)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Agregue, edite o elimine las preguntas que medirán la eficacia de las comunicaciones.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSurveyConfigModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs leading-relaxed">
                💡 <strong>Orientación SG-SST:</strong> Las preguntas evalúan los canales de reporte, divulgación de riesgos, comités (COPASST/Vigía), claridad de mensajes y retroalimentación oportuna (Dec. 1072/15 Art. 2.2.4.6.14).
              </div>

              <div className="flex items-center justify-between pt-1">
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
                      className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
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
                    className="px-3 py-2 rounded-xl text-slate-600 hover:text-slate-800 text-xs font-semibold cursor-pointer"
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
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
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
                  className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
\n'''

lines[cfg_start:cfg_end] = [new_config_modal_str]
print("Replaced survey config modal and added share survey modal successfully!")

with open(filepath, 'w', encoding='utf-8') as f:
    f.writelines(lines)

print("Patch applied to CommunicationModule.tsx successfully!")
