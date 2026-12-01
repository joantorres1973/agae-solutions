# scripts/redesign_acpm_component.py
import sys

source_path = 'src/components/acpm/AcpmEngine.tsx'

with open(source_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Check imports at the top
header_code = '''import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Filter,
  Plus,
  Search,
  FileCheck,
  ShieldAlert,
  ArrowRight,
  Eye,
  History,
  Check,
  X,
  UploadCloud,
  FileText,
  AlertCircle,
  Download,
  Trash2,
  Upload,
  Link as LinkIcon,
  Image as ImageIcon,
  QrCode,
  Wrench,
  Shield,
  CheckCheck,
  HelpCircle,
  RefreshCw,
  Zap,
  Tag,
  ChevronRight,
  ChevronLeft,
  Layers,
  Award,
  FileQuestion,
  Sparkles,
  Bot,
  UserCheck,
  Edit3,
  Lightbulb,
  Calendar,
  CalendarDays,
  ExternalLink,
  RefreshCcw,
  CheckSquare,
  GitFork,
  ArrowUpRight,
  AlertTriangle,
  Scale,
  Users,
  Activity,
  ShieldCheck,
  Home,
  SlidersHorizontal,
  RotateCcw,
  ClipboardList,
  MoreVertical
} from 'lucide-react';
import { exportAcpmExcel } from '@/lib/export-acpm-excel';'''

# Find import section in lines 5 to 57
import_start = -1
import_end = -1
for i, line in enumerate(lines[:80]):
    if 'from \'lucide-react\';' in line:
        import_end = i + 1
        break

print(f'Import end at line {import_end}')
