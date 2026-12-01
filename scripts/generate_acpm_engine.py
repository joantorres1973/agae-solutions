# scripts/generate_acpm_engine.py
import os

source_file = 'src/components/acpm/AcpmEngine.tsx'

with open(source_file, 'r', encoding='utf-8') as f:
    orig = f.read()

# Let's locate key boundaries
import_lucide_marker = "import {\n  AlertOctagon,"
import_lucide_end_marker = "} from 'lucide-react';"

# State declaration inside AcpmEngine
use_app_start = "export const AcpmEngine: React.FC = () => {\n  const {\n    acpmActions,"
use_app_end = "setSstTargetSubTab\n  } = useApp();"

# Start of return statement
return_marker = "  return (\n    <div className=\"space-y-5 animate-in fade-in duration-300\">"
# End of actions workspace / start of findings view
findings_branch_marker = "      ) : (\n        /* Findings list view & Central Triage Workspace */"

print("All markers identified successfully")
