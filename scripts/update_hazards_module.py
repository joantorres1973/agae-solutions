import os

filepath = 'src/components/sst/hazards/HazardsIdentificationModule.tsx'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update handleSuggestCausesAndEffects
old_causes = '''  const handleSuggestCausesAndEffects = (openAssistant = false) => {
    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity || 'Actividad operativa',
      task: hTask || '',
      description: hDesc || 'Peligro identificado en puesto de trabajo',
      zone: hZone,
      process: hProcess
    });

    if (!hDesc) setHDesc(rec.suggestedCauses);
    setHEffects(rec.suggestedEffects);
    setHWorstConsequence(rec.suggestedWorstConsequence);
    showNotification('✓ Causas, efectos en salud y peor consecuencia sugeridos con IA', 'success');

    if (openAssistant && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('agae-open-ai-assistant', {
          detail: {
            targetPrompt: 'hazard_causes_effects',
            hazardContext: {
              classification: hClass,
              activity: hActivity,
              task: hTask,
              description: hDesc,
              zone: hZone,
              process: hProcess
            }
          }
        })
      );
    }
  };'''

new_causes = '''  const handleSuggestCausesAndEffects = (openAssistant = false) => {
    if (!hDesc || !hDesc.trim()) {
      showNotification('Por favor ingrese primero la descripción del peligro para sugerir efectos y peor consecuencia acordes a su identificación', 'warning');
      return;
    }

    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity || 'Actividad operativa',
      task: hTask || '',
      description: hDesc.trim(),
      zone: hZone,
      process: hProcess
    });

    // Solo sugerir efectos posibles a la salud y peor consecuencia a partir de la descripción que coloque el profesional
    setHEffects(rec.suggestedEffects);
    setHWorstConsequence(rec.suggestedWorstConsequence);
    showNotification('✓ Efectos en salud y peor consecuencia sugeridos con IA a partir de la descripción', 'success');
  };'''

assert old_causes in content, "old_causes not found"
content = content.replace(old_causes, new_causes, 1)

# 2. Update handleSuggestInterventionMeasures
old_measures = '''  const handleSuggestInterventionMeasures = (openAssistant = false) => {
    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity,
      task: hTask,
      description: hDesc,
      zone: hZone,
      process: hProcess
    });

    setHElimination(rec.hierarchyMeasures.elimination);
    setHSubstitution(rec.hierarchyMeasures.substitution);
    setHEngineering(rec.hierarchyMeasures.engineering);
    setHAdministrative(rec.hierarchyMeasures.administrative);
    setHEpp(rec.hierarchyMeasures.epp);
    showNotification('✓ Medidas jerarquizadas GTC 45 / Dec. 1072 sugeridas con IA', 'success');

    if (openAssistant && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('agae-open-ai-assistant', {
          detail: {
            targetPrompt: 'gtc45_controls',
            hazardContext: {
              classification: hClass,
              activity: hActivity,
              task: hTask,
              description: hDesc,
              zone: hZone,
              process: hProcess
            }
          }
        })
      );
    }
  };'''

new_measures = '''  const handleSuggestInterventionMeasures = (openAssistant = false) => {
    if (!hDesc || !hDesc.trim()) {
      showNotification('Por favor ingrese primero la descripción del peligro en la Pestaña 1 para sugerir medidas específicas', 'warning');
      return;
    }

    const rec = getHazardAiRecommendations({
      classification: hClass,
      activity: hActivity,
      task: hTask,
      description: hDesc.trim(),
      zone: hZone,
      process: hProcess
    });

    // Medidas acordes y no genéricas a partir de la descripción del profesional
    setHElimination(rec.hierarchyMeasures.elimination);
    setHSubstitution(rec.hierarchyMeasures.substitution);
    setHEngineering(rec.hierarchyMeasures.engineering);
    setHAdministrative(rec.hierarchyMeasures.administrative);
    setHEpp(rec.hierarchyMeasures.epp);
    showNotification('✓ Medidas propuestas sugeridas con IA acordes al peligro descrito', 'success');
  };'''

assert old_measures in content, "old_measures not found"
content = content.replace(old_measures, new_measures, 1)

# 3. Update handleAiSuggestionApplied to never overwrite hDesc
old_ai_applied = '''      } else if (s.targetField === 'hazardCausesAndEffects' || s.category?.includes('CAUSAS')) {
        if (s.structuredDetails?.causes && !hDesc) {
          setHDesc(s.structuredDetails.causes);
        }
        if (s.structuredDetails?.effects) {
          setHEffects(s.structuredDetails.effects);
        }
        if (s.structuredDetails?.worstConsequence) {
          setHWorstConsequence(s.structuredDetails.worstConsequence);
        }
        showNotification('✓ Causas y efectos en salud sugeridos por IA aplicados', 'success');'''

new_ai_applied = '''      } else if (s.targetField === 'hazardCausesAndEffects' || s.category?.includes('CAUSAS')) {
        if (s.structuredDetails?.effects) {
          setHEffects(s.structuredDetails.effects);
        }
        if (s.structuredDetails?.worstConsequence) {
          setHWorstConsequence(s.structuredDetails.worstConsequence);
        }
        showNotification('✓ Efectos en salud y peor consecuencia sugeridos por IA aplicados', 'success');'''

assert old_ai_applied in content, "old_ai_applied not found"
content = content.replace(old_ai_applied, new_ai_applied, 1)

# 4. Remove Banner Asistente IA Central Unificado inside modal
# Find the exact banner slice
lines = content.splitlines(keepends=True)
start_banner = None
end_banner = None

for i, l in enumerate(lines):
    if '{/* Banner Asistente IA Central Unificado */}' in l:
        start_banner = i
    if start_banner is not None and i > start_banner and '</div>' in l and any('<form onSubmit={handleSaveHazard}' in lines[k] for k in range(i+1, min(i+4, len(lines)))):
        end_banner = i
        break

if start_banner is not None and end_banner is not None:
    print(f"Removing banner from line {start_banner+1} to {end_banner+1}")
    del lines[start_banner:end_banner+1]
    content = ''.join(lines)
else:
    print("WARNING: Banner slice not found by line scan")

# 5. Tab 1 - Button for effects and worst consequence
old_tab1_btn = '''                          <button
                            type="button"
                            onClick={() => handleSuggestCausesAndEffects(false)}
                            className="text-[10px] font-bold text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-2 py-0.5 rounded flex items-center gap-1 transition-all cursor-pointer"
                            title="Sugerir causas, efectos sobre la salud y peor consecuencia con IA"
                          >
                            <Sparkles className="w-3 h-3 text-orange-600" />
                            <span>Sugerir con IA</span>
                          </button>'''

new_tab1_btn = '''                          <button
                            type="button"
                            onClick={() => handleSuggestCausesAndEffects(false)}
                            className="text-[10px] font-bold text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-2 py-0.5 rounded flex items-center gap-1 transition-all cursor-pointer"
                            title="Sugerir efectos posibles sobre la salud y peor consecuencia a partir de la descripción del peligro"
                          >
                            <Sparkles className="w-3 h-3 text-orange-600" />
                            <span>Sugerir Efectos y Peor Consecuencia con IA</span>
                          </button>'''

assert old_tab1_btn in content, "old_tab1_btn not found"
content = content.replace(old_tab1_btn, new_tab1_btn, 1)

# 6. Tab 1 - Remove legal suggestion buttons
old_legal_block = '''                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold text-slate-700 block">Norma o Requisito Legal Relacionado:</label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSuggestLegalNorm(false)}
                              className="text-[11px] font-bold text-orange-700 hover:text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-300 px-2 py-0.5 rounded-md flex items-center gap-1 transition-all shadow-2xs cursor-pointer"
                              title="Identificar la norma legal colombiana aplicable a este peligro con IA"
                            >
                              <Sparkles className="w-3 h-3 text-orange-600" />
                              <span>Sugerir Norma con IA</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSuggestLegalNorm(true)}
                              className="text-[11px] font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 px-1.5 py-0.5 rounded-md flex items-center gap-1 transition-all cursor-pointer"
                              title="Consultar análisis normativo en el Asistente IA Central"
                            >
                              <Scale className="w-3 h-3 text-slate-600" />
                              <span>Detalle IA</span>
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={hLegalReq}
                          onChange={(e) => setHLegalReq(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium text-slate-800 text-xs focus:ring-1 focus:ring-orange-500"
                          placeholder="ej: Ley 1503/11, Res. 40595/22 (PESV), Res. 2400/79"
                        />
                        <span className="text-[10px] text-slate-500 block mt-1">
                          El Asistente IA identifica automáticamente Decreto 1072, Res. 0312 y la norma técnica sectorial aplicable ({hClass}).
                        </span>
                      </div>'''

# Also handle potential encoding of special characters in title / quotes
if old_legal_block not in content:
    # let's find the sm:col-span-2 block for Norma o Requisito Legal
    import re
    legal_pattern = re.compile(r'<div className="sm:col-span-2">\s*<div className="flex items-center justify-between mb-1">\s*<label className="font-semibold text-slate-700 block">Norma o Requisito Legal Relacionado:</label>.*?</div>\s*</div>\s*<input\s+type="text"\s+value=\{hLegalReq\}\s+onChange=\{\(e\) => setHLegalReq\(e\.target\.value\)\}\s+className="[^"]*"\s+placeholder="[^"]*"\s*/>\s*<span className="text-\[10px\] text-slate-500 block mt-1">.*?</span>\s*</div>', re.DOTALL)
    m = legal_pattern.search(content)
    assert m is not None, "legal_pattern not found"
    new_legal_block = '''<div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700 block mb-1">Norma o Requisito Legal Relacionado:</label>
                        <input
                          type="text"
                          value={hLegalReq}
                          onChange={(e) => setHLegalReq(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium text-slate-800 text-xs focus:ring-1 focus:ring-orange-500"
                          placeholder="ej: Ley 1503/11, Res. 40595/22 (PESV), Res. 2400/79"
                        />
                        <span className="text-[10px] text-slate-500 block mt-1">
                          Normativa aplicable según criterio técnico y legal del profesional.
                        </span>
                      </div>'''
    content = content[:m.start()] + new_legal_block + content[m.end():]
    print("Replaced legal requirement block via regex")
else:
    new_legal_block = '''                      <div className="sm:col-span-2">
                        <label className="font-semibold text-slate-700 block mb-1">Norma o Requisito Legal Relacionado:</label>
                        <input
                          type="text"
                          value={hLegalReq}
                          onChange={(e) => setHLegalReq(e.target.value)}
                          className="w-full p-2 rounded-lg border border-slate-300 font-medium text-slate-800 text-xs focus:ring-1 focus:ring-orange-500"
                          placeholder="ej: Ley 1503/11, Res. 40595/22 (PESV), Res. 2400/79"
                        />
                        <span className="text-[10px] text-slate-500 block mt-1">
                          Normativa aplicable según criterio técnico y legal del profesional.
                        </span>
                      </div>'''
    content = content.replace(old_legal_block, new_legal_block, 1)
    print("Replaced legal requirement block directly")

# 7. Tab 2 - Remove existing controls suggestion button
import re
controls_pattern = re.compile(r'<div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">.*?<button\s+type="button"\s+onClick=\{\(\) => handleSuggestExistingControls\(false\)\}.*?</button>\s*</div>', re.DOTALL)
m2 = controls_pattern.search(content)
assert m2 is not None, "controls_pattern not found"
new_controls_header = '''<div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
                    <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-bold">Definición de Controles Existentes:</strong>
                      <span>
                        Son los controles que la empresa <strong>ya tiene implementados en la realidad</strong> en la fuente, en el medio o en el individuo según la verificación directa del profesional. Estos controles determinan el Nivel de Deficiencia (ND) inicial.
                      </span>
                    </div>
                  </div>'''
content = content[:m2.start()] + new_controls_header + content[m2.end():]
print("Replaced existing controls header")

# 8. Tab 4 - Update intervention measures button
measures_pattern = re.compile(r'<div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">.*?<button\s+type="button"\s+onClick=\{\(\) => handleSuggestInterventionMeasures\(false\)\}.*?<span>Sugerir Medidas GTC 45 con IA</span>\s*</button>\s*</div>', re.DOTALL)
m3 = measures_pattern.search(content)
assert m3 is not None, "measures_pattern not found"
new_measures_header = '''<div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block font-bold">Regla de Jerarquía y No Reducción Arbitraria:</strong>
                        <span>
                          Decreto 1072 Art. 2.2.4.6.24. Medidas jerarquizadas acordes a la descripción del peligro identificado por el profesional.
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSuggestInterventionMeasures(false)}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-bold flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                      title="Sugerir medidas jerarquizadas acordes al peligro descrito por el profesional"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Sugerir Medidas con IA (según Peligro)</span>
                    </button>
                  </div>'''
content = content[:m3.start()] + new_measures_header + content[m3.end():]
print("Replaced intervention measures header")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print("HazardsIdentificationModule.tsx updated successfully!")
