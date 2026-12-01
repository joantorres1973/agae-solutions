# -*- coding: utf-8 -*-
import re

with open('src/components/sst/communication/CommunicationModule.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Fix docNumber lookup
content = content.replace(
    "const match = workers.find(w => w.documentNumber === doc.trim() || w.id === doc.trim());",
    "const match = workers.find(w => w.docNumber === doc.trim() || w.id === doc.trim());"
)

# 2. Fix dimensionStats fallback in consolidatedMetrics
old_fallback = """        dimensionStats: surveyQuestions.map(q => ({
          question: q,
          siCount: 0,
          parcialCount: 0,
          noCount: 0,
          scorePct: 0
        })),"""

new_fallback = """        dimensionStats: surveyQuestions.map(q => ({
          question: q,
          siCount: 0,
          parcialCount: 0,
          noCount: 0,
          siPct: 0,
          parcialPct: 0,
          noPct: 0,
          scorePct: 0
        })),"""

content = content.replace(old_fallback, new_fallback)

# 3. Remove unused SUBTAB 1 (DASHBOARD)
# It starts at: {/* =========================================================================\n          SUBTAB 1: PANEL DE CONTROL E INDICADORES (DASHBOARD)
# And ends right before: {/* =========================================================================\n          SUBTAB 2: MATRIZ DE COMUNICACIONES DEL SG-SST
content = re.sub(
    r"\{\/\* =========================================================================\s*SUBTAB 1: PANEL DE CONTROL E INDICADORES \(DASHBOARD\)[\s\S]*?\}\)\s*\}\s*\{\/\* =========================================================================\s*SUBTAB 2: MATRIZ DE COMUNICACIONES DEL SG-SST",
    "{/* =========================================================================\n          SUBTAB 1: MATRIZ DE COMUNICACIONES DEL SG-SST",
    content
)

# 4. Remove unused SUBTAB 3 (QR_CENTER), SUBTAB 4 (INBOX), SUBTAB 5 (STAKEHOLDERS)
# They are between the end of MATRIX and before PROCEDURE.
# MATRIX ends with: {activeSubTab === 'MATRIX' && ( ... )}
# Then comes: {/* =========================================================================\n          SUBTAB 3: CENTRO DE REPORTES SST MEDIANTE CÓDIGO QR
# And it goes until right before: {/* =========================================================================\n          SUBTAB 6: PROCEDIMIENTO DOCUMENTADO (PR-SGSST-COM-001)
content = re.sub(
    r"\{\/\* =========================================================================\s*SUBTAB 3: CENTRO DE REPORTES SST MEDIANTE C[ÓO]DIGO QR[\s\S]*?\{\/\* =========================================================================\s*SUBTAB 6: PROCEDIMIENTO DOCUMENTADO",
    "{/* =========================================================================\n          SUBTAB 2: PROCEDIMIENTO DOCUMENTADO",
    content
)

with open('src/components/sst/communication/CommunicationModule.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fix script completed.")
