# scripts/apply_acpm_redesign.py
import re

source_path = 'src/components/acpm/AcpmEngine.tsx'

with open(source_path, 'r', encoding='utf-8') as f:
    full_text = f.read()

# 1. Update imports
old_import = '''import {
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
  ShieldCheck
} from 'lucide-react';'''

new_import = '''import {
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

if old_import not in full_text:
    print('Error: old_import not found')
    exit(1)

full_text = full_text.replace(old_import, new_import, 1)

# 2. Add organization to useApp and add new states
old_use_app = '''export const AcpmEngine: React.FC = () => {
  const {
    acpmActions,
    findings,
    evidences,
    updateAcpmStatus,
    addAcpmRootCause,
    saveAcpmCauseAnalysis,
    attachEvidenceToAcpm,
    uploadAndAttachEvidenceToAcpm,
    detachEvidenceFromAcpm,
    verifyAcpmEfficacy,
    createManualAcpm,
    triageFinding,
    showNotification,
    reopenAcpmAction,
    advanceAcpmStage,
    validateAcpmCauses,
    saveAcpmIshikawaAnalysis,
    updateAcpmDates,
    setActiveTab,
    setSstTargetSubTab
  } = useApp();

  const [selectedAcpmId, setSelectedAcpmId] = useState<string>(acpmActions[0]?.id || '');
  const selectedAcpm = useMemo(() => {
    return acpmActions.find(a => a.id === selectedAcpmId) || acpmActions[0] || null;
  }, [acpmActions, selectedAcpmId]);

  const [filterModule, setFilterModule] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [activeTabSub, setActiveTabSub] = useState<'ACTIONS' | 'FINDINGS'>('ACTIONS');'''

new_use_app = '''export const AcpmEngine: React.FC = () => {
  const {
    acpmActions,
    findings,
    evidences,
    organization,
    updateAcpmStatus,
    addAcpmRootCause,
    saveAcpmCauseAnalysis,
    attachEvidenceToAcpm,
    uploadAndAttachEvidenceToAcpm,
    detachEvidenceFromAcpm,
    verifyAcpmEfficacy,
    createManualAcpm,
    triageFinding,
    showNotification,
    reopenAcpmAction,
    advanceAcpmStage,
    validateAcpmCauses,
    saveAcpmIshikawaAnalysis,
    updateAcpmDates,
    setActiveTab,
    setSstTargetSubTab
  } = useApp();

  const [selectedAcpmId, setSelectedAcpmId] = useState<string>(acpmActions[0]?.id || '');
  const selectedAcpm = useMemo(() => {
    return acpmActions.find(a => a.id === selectedAcpmId) || acpmActions[0] || null;
  }, [acpmActions, selectedAcpmId]);

  const [acpmSearch, setAcpmSearch] = useState<string>('');
  const [filterModule, setFilterModule] = useState<string>('ALL');
  const [filterStage, setFilterStage] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [isSidePanelOpen, setIsSidePanelOpen] = useState<boolean>(true);
  const [sidePanelTab, setSidePanelTab] = useState<'DETALLE' | 'PHVA' | 'EVIDENCIAS' | 'TRAZABILIDAD'>('DETALLE');
  const [openMenuAcpmId, setOpenMenuAcpmId] = useState<string | null>(null);
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState<boolean>(false);
  const [activeTabSub, setActiveTabSub] = useState<'ACTIONS' | 'FINDINGS'>('ACTIONS');'''

if old_use_app not in full_text:
    print('Error: old_use_app not found')
    exit(1)

full_text = full_text.replace(old_use_app, new_use_app, 1)

# 3. Update filteredAcpm to support acpmSearch and filterStage
old_filtered = '''  // Filtered ACPM actions with Overdue option
  const filteredAcpm = useMemo(() => {
    return acpmActions.filter(a => {
      if (filterModule !== 'ALL' && a.originModule !== filterModule) return false;
      if (filterStatus === 'VENCIDAS') {
        return getAcpmDueDateStatus(a).isOverdue;
      }
      if (filterStatus !== 'ALL' && a.status !== filterStatus) return false;
      return true;
    });
  }, [acpmActions, filterModule, filterStatus]);'''

new_filtered = '''  // Helper para abreviar responsable para formato compacto tipo hoja de cálculo
  const formatShortResponsible = (name?: string) => {
    if (!name) return 'Sin asignar';
    const clean = name.replace(/^Ing\.\s+|^Dra\.\s+|^Dr\.\s+|^Lic\.\s+/i, '').trim();
    const parts = clean.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}. ${parts[parts.length - 1]}`;
    }
    return clean;
  };

  // Filtered ACPM actions with search, module, PHVA stage, and status
  const filteredAcpm = useMemo(() => {
    return acpmActions.filter(a => {
      // Filtro módulo
      if (filterModule !== 'ALL') {
        if (filterModule === 'SST' && a.originModule !== 'SST') return false;
        if (filterModule === 'ENVIRONMENTAL' && a.originModule !== 'ENVIRONMENTAL') return false;
        if (filterModule === 'PESV' && a.originModule !== 'PESV') return false;
        if (filterModule === 'ISO_9001' && a.originModule !== 'ISO_9001') return false;
      }
      // Filtro etapa PHVA
      if (filterStage !== 'ALL') {
        const stage = getAcpmStage(a);
        if (stage !== filterStage) return false;
      }
      // Filtro estado
      if (filterStatus === 'VENCIDAS') {
        if (!getAcpmDueDateStatus(a).isOverdue && a.status !== 'VENCIDA') return false;
      } else if (filterStatus === 'CERRADA') {
        if (a.status !== 'CERRADA') return false;
      } else if (filterStatus === 'EN_EJECUCION') {
        if (a.status !== 'EN_EJECUCION') return false;
      } else if (filterStatus === 'ABIERTA') {
        if (a.status !== 'ABIERTA') return false;
      } else if (filterStatus === 'PENDIENTE_VERIFICACION') {
        if (a.status !== 'PENDIENTE_VERIFICACION') return false;
      } else if (filterStatus !== 'ALL') {
        if (a.status !== filterStatus) return false;
      }
      // Búsqueda por texto libre
      if (acpmSearch.trim()) {
        const q = acpmSearch.toLowerCase();
        const matchesCode = a.code.toLowerCase().includes(q);
        const matchesTitle = a.title.toLowerCase().includes(q);
        const matchesOrigin = (a.originEntityCode || a.findingCode || '').toLowerCase().includes(q);
        const matchesResp = (a.responsibleName || '').toLowerCase().includes(q);
        const matchesReq = (a.associatedRequirement || '').toLowerCase().includes(q);
        const matchesDesc = (a.correctiveAction || a.immediateAction || '').toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesOrigin && !matchesResp && !matchesReq && !matchesDesc) {
          return false;
        }
      }
      return true;
    });
  }, [acpmActions, filterModule, filterStage, filterStatus, acpmSearch]);

  // Cálculos de paginación
  const totalResults = filteredAcpm.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalResults);
  const paginatedAcpm = useMemo(() => {
    return filteredAcpm.slice(startIndex, endIndex);
  }, [filteredAcpm, startIndex, endIndex]);

  // Contadores dinámicos para los 4 indicadores superiores
  const kpiTotal = acpmActions.length;
  const kpiOverdue = acpmActions.filter(a => getAcpmDueDateStatus(a).isOverdue || a.status === 'VENCIDA').length;
  const kpiInExecution = acpmActions.filter(a => a.status === 'EN_EJECUCION').length;
  const kpiClosed = acpmActions.filter(a => a.status === 'CERRADA').length;'''

if old_filtered not in full_text:
    print('Error: old_filtered not found')
    exit(1)

full_text = full_text.replace(old_filtered, new_filtered, 1)

print('First 3 replacements completed successfully')
with open(source_path, 'w', encoding='utf-8') as f:
    f.write(full_text)
