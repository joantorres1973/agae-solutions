'use client';

import React, { useState, useMemo, useEffect } from 'react';
import QRCode from 'qrcode';
import { useApp } from '@/lib/store';
import { MasterWorkerDropdown, useMasterWorkerDefaults } from '@/components/workers/MasterWorkerDropdown';
import {
  FileText,
  QrCode,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Plus,
  Printer,
  Share2,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  Eye,
  Camera,
  Activity,
  Layers,
  Sparkles,
  ChevronRight,
  Check,
  X,
  Smartphone,
  Send,
  Building2,
  AlertCircle,
  Copy,
  Download,
  MapPin,
  Globe,
  CheckCircle,
  RefreshCw,
  Edit2,
  Trash2
} from 'lucide-react';
import { Site } from '@/types';
import { SstQrReport, QrReportType, QrReportPriority, QrReportStatus } from '@/types/communication';
import { AtelEventType, AtelSeverity } from '@/types/atel-investigation';
import { syncPublicQrReportsWithServer, savePublicQrReport, getPublicQrReports } from '@/lib/qr-reports-storage';

export const ReportsMasterModule: React.FC = () => {
  const {
    communicationState,
    atelGlobalState,
    acpmActions,
    createQrReport,
    closeQrReport,
    addQrReportInternalNote,
    generateAcpmFromQrReport,
    linkReportToIpevr,
    promoteQrReportToAtel,
    organization,
    updateOrganization,
    setActiveTab,
    setSstTargetSubTab,
    showNotification
  } = useApp();
  const { defaultSstLeader } = useMasterWorkerDefaults();

  const handleOpenAtel = (
    atelId?: string,
    targetTab: 'EVENTS_FURAT' | 'INVESTIGATION_RES1401' | 'INVESTIGATION_DOSSIER' = 'EVENTS_FURAT'
  ) => {
    const atelTabKey = targetTab === 'EVENTS_FURAT' ? 'EVENTS_TRAY' : 'INVESTIGATION_DOSSIER';
    if (atelId) {
      sessionStorage.setItem('agae_target_atel_id', atelId);
      sessionStorage.setItem('agae_target_atel_tab', atelTabKey);
      window.dispatchEvent(new CustomEvent('agae-target-atel', { detail: { id: atelId, tab: atelTabKey } }));
    } else {
      sessionStorage.setItem('agae_target_atel_tab', atelTabKey);
    }
    setSstTargetSubTab('ATEL');
    setActiveTab('sst');
  };

  const [activeSubTab, setActiveSubTab] = useState<'QR_REPORTS' | 'ATEL_REPORTS' | 'QR_POSTER' | 'NEW_REPORT'>('QR_REPORTS');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Sede selector & QR functional states
  const [selectedSedeForQr, setSelectedSedeForQr] = useState<string>('ALL');
  const [isManageSitesModalOpen, setIsManageSitesModalOpen] = useState(false);
  const [siteFormMode, setSiteFormMode] = useState<'LIST' | 'FORM'>('LIST');
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [siteFormName, setSiteFormName] = useState('');
  const [siteFormCity, setSiteFormCity] = useState('');
  const [siteFormAddress, setSiteFormAddress] = useState('');
  const [siteFormWorkers, setSiteFormWorkers] = useState('10');

  const handleOpenManageSites = () => {
    setSiteFormMode('LIST');
    setEditingSite(null);
    setIsManageSitesModalOpen(true);
  };

  const handleOpenAddSite = () => {
    setEditingSite(null);
    setSiteFormName('');
    setSiteFormCity('');
    setSiteFormAddress('');
    setSiteFormWorkers('10');
    setSiteFormMode('FORM');
  };

  const handleOpenEditSite = (site: Site) => {
    setEditingSite(site);
    setSiteFormName(site.name);
    setSiteFormCity(site.city || '');
    setSiteFormAddress(site.address || '');
    setSiteFormWorkers(String(site.workerCount || 1));
    setSiteFormMode('FORM');
  };

  const handleSaveSiteModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteFormName.trim()) {
      showNotification('El nombre de la sede es obligatorio', 'warning');
      return;
    }
    const currentSites = organization.sites || [];
    if (editingSite) {
      const updated = currentSites.map(s =>
        s.id === editingSite.id
          ? {
              ...s,
              name: siteFormName.trim(),
              city: siteFormCity.trim() || 'Colombia',
              address: siteFormAddress.trim() || 'Dirección no especificada',
              workerCount: parseInt(siteFormWorkers) || 1
            }
          : s
      );
      updateOrganization({ sites: updated });
      showNotification(`Sede "${siteFormName}" actualizada correctamente`, 'success');
    } else {
      const newId = `site_${Date.now()}`;
      const newSite: Site = {
        id: newId,
        name: siteFormName.trim(),
        city: siteFormCity.trim() || 'Colombia',
        address: siteFormAddress.trim() || 'Dirección no especificada',
        workerCount: parseInt(siteFormWorkers) || 1
      };
      updateOrganization({ sites: [...currentSites, newSite] });
      setSelectedSedeForQr(newId);
      showNotification(`Nueva sede "${siteFormName}" agregada exitosamente`, 'success');
    }
    setSiteFormMode('LIST');
    setEditingSite(null);
  };

  const handleDeleteSiteModal = (siteId: string) => {
    const currentSites = organization.sites || [];
    if (currentSites.length <= 1) {
      showNotification('Debe haber al menos una sede principal registrada en la empresa', 'warning');
      return;
    }
    const siteToDelete = currentSites.find(s => s.id === siteId);
    if (!window.confirm(`¿Estás seguro de eliminar la sede "${siteToDelete?.name}"?`)) return;
    const updated = currentSites.filter(s => s.id !== siteId);
    updateOrganization({ sites: updated });
    if (selectedSedeForQr === siteId) {
      setSelectedSedeForQr('ALL');
    }
    showNotification(`Sede "${siteToDelete?.name}" eliminada`, 'info');
  };

  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState<boolean>(false);
  const [showManualCopy, setShowManualCopy] = useState<boolean>(false);
  const [selectedPhotoForModal, setSelectedPhotoForModal] = useState<string | null>(null);
  const [isSyncingReports, setIsSyncingReports] = useState<boolean>(false);
  const [manualReportSyncOpen, setManualReportSyncOpen] = useState<boolean>(false);
  const [manualReportCodeInput, setManualReportCodeInput] = useState<string>('');
  const [localQrReports, setLocalQrReports] = useState<SstQrReport[]>(() => getPublicQrReports(organization?.name));

  const triggerReportsSync = async (silent: boolean = false) => {
    setIsSyncingReports(true);
    try {
      const res = await syncPublicQrReportsWithServer(organization?.nit, organization?.name);
      setLocalQrReports(res.reports.length > 0 ? res.reports : getPublicQrReports(organization?.name));
      if (res.updated) {
        if (!silent) {
          showNotification(`✓ Sincronización exitosa: ${res.count} reporte(s) nuevo(s) cargado(s) desde el celular.`, 'success');
        }
      } else if (!silent) {
        showNotification('✓ Reportes al día con la nube DonWeb.', 'info');
      }
    } catch {
      if (!silent) {
        showNotification('No se pudo verificar sincronización con el servidor.', 'warning');
      }
    } finally {
      setIsSyncingReports(false);
    }
  };

  // Polling automático en tiempo real para recibir reportes enviados desde celulares
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Sincronización inicial
    triggerReportsSync(true);

    const handleSyncEvent = () => {
      setLocalQrReports(getPublicQrReports(organization?.name));
    };
    window.addEventListener('agae-qr-reports-synced', handleSyncEvent);
    window.addEventListener('agae-qr-report-submitted', handleSyncEvent);
    window.addEventListener('agae-qr-report-updated', handleSyncEvent);
    window.addEventListener('agae-core-state-updated', handleSyncEvent);

    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && !document.hidden) {
        syncPublicQrReportsWithServer(organization?.nit, organization?.name).then(res => {
          if (res.updated) {
            setLocalQrReports(getPublicQrReports(organization?.name));
          }
        }).catch(() => {});
      }
    }, 4500);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('agae-qr-reports-synced', handleSyncEvent);
      window.removeEventListener('agae-qr-report-submitted', handleSyncEvent);
      window.removeEventListener('agae-qr-report-updated', handleSyncEvent);
      window.removeEventListener('agae-core-state-updated', handleSyncEvent);
    };
  }, [organization?.nit, organization?.name]);

  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const currentSedeName = useMemo(() => {
    if (selectedSedeForQr === 'ALL') return 'Todas las Sedes / General';
    const found = organization?.sites?.find(s => s.id === selectedSedeForQr || s.name === selectedSedeForQr);
    return found ? found.name : selectedSedeForQr;
  }, [selectedSedeForQr, organization?.sites]);

  const publicQrUrl = useMemo(() => {
    if (!baseOrigin) return '';
    const params = new URLSearchParams();
    if (organization?.nit) params.set('nit', organization.nit);
    if (organization?.name) params.set('empresa', organization.name);
    if (selectedSedeForQr !== 'ALL') {
      params.set('sede', currentSedeName);
    }
    const siteNames = (organization?.sites || [])
      .map(s => (s?.name || '').trim())
      .filter(Boolean);
    if (siteNames.length > 0) {
      params.set('sedes', siteNames.slice(0, 20).join('|'));
    }
    return `${baseOrigin}/reporte-qr/?${params.toString()}`;
  }, [baseOrigin, organization?.nit, organization?.name, organization?.sites, selectedSedeForQr, currentSedeName]);

  // Generación de código QR real
  useEffect(() => {
    if (!publicQrUrl) return;
    let isMounted = true;
    QRCode.toDataURL(publicQrUrl, {
      width: 440,
      margin: 2,
      color: {
        dark: '#090d16',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    })
      .then(url => {
        if (isMounted) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch(err => {
        console.error('Error generando QR code:', err);
        if (isMounted) setQrError('No se pudo generar el código QR.');
      });

    return () => {
      isMounted = false;
    };
  }, [publicQrUrl]);

  const handleCopyLink = async () => {
    if (!publicQrUrl) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(publicQrUrl);
        setCopiedFeedback(true);
        setShowManualCopy(false);
        showNotification('✓ Enlace copiado correctamente al portapapeles', 'success');
        setTimeout(() => setCopiedFeedback(false), 3500);
      } else {
        throw new Error('Clipboard API no disponible');
      }
    } catch (err) {
      console.warn('Fallo copia automática:', err);
      setShowManualCopy(true);
      showNotification('Selecciona y copia el enlace en el campo que se muestra a continuación', 'info');
    }
  };

  const handlePrintPoster = () => {
    document.body.classList.add('printing-qr-poster-mode');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-qr-poster-mode');
    }, 1200);
  };

  const handleDownloadQrPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `codigo-qr-sst-${(organization.name || 'empresa').toLowerCase().replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showNotification('Código QR descargado en formato PNG de alta resolución', 'success');
  };

  // New simulated report form
  const [reportType, setReportType] = useState<QrReportType>('CONDICION_INSEGURA');
  const [priority, setPriority] = useState<QrReportPriority>('ALTA');
  const [siteName, setSiteName] = useState(organization?.sites?.[0]?.name || 'Sede Principal');
  const [locationDetail, setLocationDetail] = useState('Pasillo central cerca a línea de ensamble');
  const [description, setDescription] = useState('Derrame de lubricante hidráulico sobre la vía peatonal sin demarcación.');
  const [immediateActionTaken, setImmediateActionTaken] = useState('Se colocaron conos preventivos provisionales.');
  const [reporterName, setReporterName] = useState('');
  const [affectedWorkerName, setAffectedWorkerName] = useState('');

  // Selected report for linking to ACPM modal
  const [linkingReport, setLinkingReport] = useState<SstQrReport | null>(null);
  const [acpmActionText, setAcpmActionText] = useState('');
  const [acpmResponsible, setAcpmResponsible] = useState(defaultSstLeader);
  const [acpmDueDate, setAcpmDueDate] = useState('2024-11-30');

  // Closure & full history modals
  const [closingReport, setClosingReport] = useState<SstQrReport | null>(null);
  const [closureJustification, setClosureJustification] = useState('');
  const [closureVerifiedBy, setClosureVerifiedBy] = useState(defaultSstLeader);
  const [closureEvidenceUrl, setClosureEvidenceUrl] = useState('');
  const [historyReportId, setHistoryReportId] = useState<string | null>(null);
  const [newHistoryNote, setNewHistoryNote] = useState('');
  const syncedOrphanAcpmRef = React.useRef<Set<string>>(new Set());

  // QR reports list merged from communicationState and localQrReports with ACPM link reconciliation
  const reports = useMemo(() => {
    const storeReports = communicationState?.reports || [];
    const localReports = localQrReports || [];
    const seen = new Set<string>();
    const merged: SstQrReport[] = [];

    const localMap = new Map<string, SstQrReport>();
    localReports.forEach(r => {
      if (r.consecutive) localMap.set(r.consecutive, r);
      if (r.id) localMap.set(r.id, r);
    });

    storeReports.forEach(r => {
      const key = r.consecutive || r.id;
      const local = (r.consecutive ? localMap.get(r.consecutive) : null) || (r.id ? localMap.get(r.id) : null);
      seen.add(key);
      if (r.id) seen.add(r.id);
      if (r.consecutive) seen.add(r.consecutive);

      const matchingAcpm = acpmActions.find(a =>
        (a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
        (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
        (r.linkedAcpmCode && a.code === r.linkedAcpmCode) ||
        (r.linkedAcpmId && a.id === r.linkedAcpmId)
      );

      const isLinkedToAcpm = !!matchingAcpm || r.status === 'VINCULADO_ACPM' || local?.status === 'VINCULADO_ACPM' || !!r.linkedAcpmId || !!local?.linkedAcpmId;
      const rawStatus = r.status || local?.status || 'RECIBIDO';
      const resolvedStatus =
        rawStatus === 'CERRADO' || local?.status === 'CERRADO'
          ? 'CERRADO'
          : isLinkedToAcpm
          ? 'VINCULADO_ACPM'
          : rawStatus;

      merged.push({
        ...(local || {}),
        ...r,
        evidencePhotoUrl: r.evidencePhotoUrl || local?.evidencePhotoUrl,
        linkedAcpmId: r.linkedAcpmId || local?.linkedAcpmId || matchingAcpm?.id,
        linkedAcpmCode: r.linkedAcpmCode || local?.linkedAcpmCode || matchingAcpm?.code,
        status: resolvedStatus
      });
    });

    localReports.forEach(r => {
      const key = r.consecutive || r.id;
      if (!seen.has(key) && (!r.id || !seen.has(r.id)) && (!r.consecutive || !seen.has(r.consecutive))) {
        seen.add(key);
        if (r.id) seen.add(r.id);
        if (r.consecutive) seen.add(r.consecutive);

        const matchingAcpm = acpmActions.find(a =>
          (a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
          (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
          (r.linkedAcpmCode && a.code === r.linkedAcpmCode) ||
          (r.linkedAcpmId && a.id === r.linkedAcpmId)
        );

        const isLinkedToAcpm = !!matchingAcpm || r.status === 'VINCULADO_ACPM' || !!r.linkedAcpmId;
        const resolvedStatus =
          r.status === 'CERRADO'
            ? 'CERRADO'
            : isLinkedToAcpm
            ? 'VINCULADO_ACPM'
            : (r.status || 'RECIBIDO');

        merged.push({
          ...r,
          linkedAcpmId: r.linkedAcpmId || matchingAcpm?.id,
          linkedAcpmCode: r.linkedAcpmCode || matchingAcpm?.code,
          status: resolvedStatus
        });
      }
    });

    return merged;
  }, [communicationState?.reports, localQrReports, acpmActions]);

  // Auto-reconciliar reportes marcados como VINCULADO_ACPM que aún no tengan acción en la matriz central ACPM
  React.useEffect(() => {
    reports.forEach(rep => {
      const wantsAcpm = rep.status === 'VINCULADO_ACPM' || !!rep.linkedAcpmId || !!rep.linkedAcpmCode;
      if (!wantsAcpm) return;
      const existsInMatrix = acpmActions.some(a =>
        (a.findingCode && (a.findingCode === rep.consecutive || a.findingCode === rep.id)) ||
        (a.findingId && (a.findingId === rep.id || a.findingId === `find-${rep.id}`)) ||
        (rep.linkedAcpmCode && a.code === rep.linkedAcpmCode) ||
        (rep.linkedAcpmId && a.id === rep.linkedAcpmId)
      );
      if (!existsInMatrix && !syncedOrphanAcpmRef.current.has(rep.id)) {
        syncedOrphanAcpmRef.current.add(rep.id);
        generateAcpmFromQrReport(
          rep.id,
          {
            title: `ACPM por reporte ${rep.consecutive}: ${rep.location}`,
            correctiveAction: `Subsanar y controlar de forma definitiva: ${rep.description}`,
            rootCauses: [
              `Condición o comportamiento evidenciado en ${rep.location}`,
              'Falta de control operacional o mantenimiento preventivo detectado por reporte ciudadano'
            ],
            immediateAction: rep.immediateActionTaken || 'Aislamiento preventivo del área.',
            responsibleName: rep.assignedResponsible || defaultSstLeader,
            responsibleEmail: 'sst@agaesolutions.com',
            dueDate: rep.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
            priority: rep.priority === 'CRITICA_INMEDIATA' || rep.priority === 'ALTA' ? 'ALTA' : 'MEDIA'
          },
          rep
        );
      }
    });
  }, [reports, acpmActions, defaultSstLeader, generateAcpmFromQrReport]);

  const handleProcessManualReportCode = () => {
    if (!manualReportCodeInput.trim()) return;
    try {
      const raw = manualReportCodeInput.trim();
      if (!raw.startsWith('AGAE-REP:')) {
        showNotification('Código inválido. Debe comenzar con AGAE-REP:', 'warning');
        return;
      }
      const b64 = raw.replace('AGAE-REP:', '');
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const p = JSON.parse(jsonStr);

      const importedReport: SstQrReport = {
        id: p.id || `rep-qr-${Date.now()}`,
        consecutive: p.c || 'QR-001',
        companyId: organization?.id || 'comp-client-001',
        companyName: p.cp || organization?.name || 'Mi Empresa',
        siteId: organization?.sites?.[0]?.id || 'site-principal',
        siteName: p.s || organization?.sites?.[0]?.name || 'Sede Principal',
        reportDate: p.d || new Date().toISOString().substring(0, 16).replace('T', ' '),
        reportType: p.t || 'CONDICION_INSEGURA',
        location: p.l || 'Instalaciones',
        description: p.ds || '',
        estimatedRisk: p.p === 'CRITICA_INMEDIATA' ? 'GRAVE_INMINENTE' : p.p === 'ALTA' ? 'ALTO' : 'MEDIO',
        isAnonymous: !!p.a,
        reporterName: p.rn,
        priority: p.p || 'ALTA',
        status: 'RECIBIDO',
        isGraveOrImminentRisk: p.p === 'CRITICA_INMEDIATA',
        requiresImmediateCorrection: p.p === 'CRITICA_INMEDIATA' || p.p === 'ALTA',
        requiresInspection: true,
        requiresHazardMatrixReview: p.p === 'CRITICA_INMEDIATA',
        requiresFormalInvestigation: p.t === 'INCIDENTE_TRABAJO',
        requiresAcpm: false,
        internalNotes: [
          {
            id: `note-${Date.now()}`,
            author: 'Importación Manual QR',
            date: new Date().toISOString().substring(0, 16).replace('T', ' '),
            comment: 'Reporte importado mediante código móvil.'
          }
        ],
        updatedAt: new Date().toISOString()
      };

      savePublicQrReport(importedReport);
      setLocalQrReports(getPublicQrReports());
      window.dispatchEvent(new CustomEvent('agae-qr-report-submitted', { detail: importedReport }));
      showNotification(`✓ Reporte ${importedReport.consecutive} importado exitosamente a la plataforma.`, 'success');
      setManualReportSyncOpen(false);
      setManualReportCodeInput('');
    } catch (err) {
      console.error(err);
      showNotification('Error al descifrar el código del reporte.', 'warning');
    }
  };

  interface UnifiedAtelRow {
    key: string;
    id: string;
    officialAtelId?: string;
    sourceReportId?: string;
    qrReportId?: string;
    code: string;
    qrReportCode?: string;
    eventType: AtelEventType;
    workerName: string;
    position: string;
    eventDate: string;
    severity: AtelSeverity;
    investigationStatus: string;
    isOfficialAtel: boolean;
    requiresPromotion: boolean;
    description?: string;
    location?: string;
  }

  // ATEL reports from atelGlobalState unified with reports that require formal investigation and/or ATEL filing
  const atelTableRows = useMemo<UnifiedAtelRow[]>(() => {
    const officialRecords = atelGlobalState?.records || [];
    const rows: UnifiedAtelRow[] = [];

    // 1. All official ATEL records
    officialRecords.forEach(rec => {
      rows.push({
        key: `atel-${rec.id}`,
        id: rec.id,
        officialAtelId: rec.id,
        sourceReportId: rec.qrReportId,
        code: rec.code,
        qrReportCode: rec.qrReportCode,
        eventType: rec.eventType,
        workerName: rec.workerName,
        position: rec.position,
        eventDate: rec.eventDate,
        severity: rec.severity,
        investigationStatus: rec.investigationStatus,
        isOfficialAtel: true,
        requiresPromotion: false,
        description: rec.furatDetails?.eventNarrative,
        location: rec.furatDetails?.areaName || rec.area
      });
    });

    // 2. Candidate reports from reports that require investigation or ATEL filing
    const candidateReports = reports.filter(r => {
      const requiresInv =
        r.reportType === 'ACCIDENTE_TRABAJO' ||
        r.reportType === 'INCIDENTE_TRABAJO' ||
        r.reportType === 'ENFERMEDAD_LABORAL' ||
        !!r.requiresFormalInvestigation ||
        r.priority === 'CRITICA_INMEDIATA' ||
        !!r.isGraveOrImminentRisk ||
        !!r.linkedAtelId ||
        !!r.linkedAtelCode;
      return requiresInv;
    });

    candidateReports.forEach(rep => {
      // Check if already in official ATEL records
      const alreadyLinked = officialRecords.some(
        a => a.id === rep.linkedAtelId ||
             a.code === rep.linkedAtelCode ||
             a.qrReportId === rep.id ||
             (rep.consecutive && a.qrReportCode === rep.consecutive)
      );
      if (alreadyLinked) return;

      let mappedType: AtelEventType = 'INCIDENTE_CASI_ACCIDENTE';
      if (rep.reportType === 'ACCIDENTE_TRABAJO') mappedType = 'ACCIDENTE_TRABAJO';
      else if (rep.reportType === 'ENFERMEDAD_LABORAL') mappedType = 'ENFERMEDAD_LABORAL';
      else if (rep.reportType === 'INCIDENTE_TRABAJO') mappedType = 'INCIDENTE_CASI_ACCIDENTE';

      rows.push({
        key: `rep-inv-${rep.id}`,
        id: rep.id,
        officialAtelId: undefined,
        sourceReportId: rep.id,
        code: rep.consecutive,
        qrReportCode: rep.consecutive,
        eventType: mappedType,
        workerName: rep.affectedPeople || 'Por asignar trabajador accidentado',
        position: rep.affectedPeople ? 'Trabajador involucrado' : 'Asignar en investigación ATEL',
        eventDate: rep.reportDate || new Date().toISOString().substring(0, 16).replace('T', ' '),
        severity: rep.priority === 'CRITICA_INMEDIATA' ? 'GRAVE' : 'LEVE',
        investigationStatus: 'PENDIENTE_INVESTIGACION',
        isOfficialAtel: false,
        requiresPromotion: true,
        description: rep.description,
        location: rep.location
      });
    });

    return rows;
  }, [atelGlobalState?.records, reports]);

  const handleViewFurat = (row: UnifiedAtelRow) => {
    if (row.isOfficialAtel && row.officialAtelId) {
      handleOpenAtel(row.officialAtelId, 'EVENTS_FURAT');
    } else if (row.sourceReportId) {
      const newAtelId = promoteQrReportToAtel(row.sourceReportId, row.eventType);
      setLocalQrReports(getPublicQrReports());
      showNotification(`Reporte ${row.code} radicado en ATEL exitosamente con FURAT generado.`, 'success');
      handleOpenAtel(newAtelId, 'EVENTS_FURAT');
    }
  };

  const handleOpenInvestigation = (row: UnifiedAtelRow) => {
    if (row.isOfficialAtel && row.officialAtelId) {
      handleOpenAtel(row.officialAtelId, 'INVESTIGATION_RES1401');
    } else if (row.sourceReportId) {
      const newAtelId = promoteQrReportToAtel(row.sourceReportId, row.eventType);
      setLocalQrReports(getPublicQrReports());
      showNotification(`Investigación oficial iniciada para el reporte ${row.code}`, 'success');
      handleOpenAtel(newAtelId, 'INVESTIGATION_RES1401');
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      if (statusFilter === 'VINCULADO_ACPM') {
        const isLinked = r.status === 'VINCULADO_ACPM' || !!r.linkedAcpmId || !!r.linkedAcpmCode || acpmActions.some(a =>
          (a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
          (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
          (r.linkedAcpmCode && a.code === r.linkedAcpmCode) ||
          (r.linkedAcpmId && a.id === r.linkedAcpmId)
        );
        if (!isLinked) return false;
      } else if (statusFilter !== 'ALL' && r.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== 'ALL' && r.priority !== priorityFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesConsec = (r.consecutive || '').toLowerCase().includes(q);
        const matchesDesc = (r.description || '').toLowerCase().includes(q);
        const matchesLoc = (r.location || '').toLowerCase().includes(q);
        if (!matchesConsec && !matchesDesc && !matchesLoc) return false;
      }
      return true;
    });
  }, [reports, statusFilter, priorityFilter, searchTerm, acpmActions]);

  // KPI counts
  const stats = useMemo(() => {
    const total = reports.length;
    const linkedToAcpm = reports.filter(r => {
      if (r.status === 'VINCULADO_ACPM' || r.linkedAcpmId || r.linkedAcpmCode) return true;
      return acpmActions.some(a =>
        (a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
        (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
        (r.linkedAcpmCode && a.code === r.linkedAcpmCode) ||
        (r.linkedAcpmId && a.id === r.linkedAcpmId)
      );
    }).length;
    const closed = reports.filter(r => {
      if (r.status === 'CERRADO') return true;
      return acpmActions.some(a =>
        ((a.findingCode && (a.findingCode === r.consecutive || a.findingCode === r.id)) ||
         (a.findingId && (a.findingId === r.id || a.findingId === `find-${r.id}`)) ||
         (r.linkedAcpmCode && a.code === r.linkedAcpmCode) ||
         (r.linkedAcpmId && a.id === r.linkedAcpmId)) &&
        a.status === 'CERRADA'
      );
    }).length;
    const received = reports.filter(r => !r.linkedAcpmId && !r.linkedAcpmCode && r.status !== 'VINCULADO_ACPM' && r.status !== 'CERRADO').length;
    const totalAtel = atelTableRows.length;
    return { total, received, linkedToAcpm, closed, totalAtel };
  }, [reports, acpmActions, atelTableRows]);

  // Handle submit quick report
  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      showNotification('Por favor ingresa la descripción del evento.', 'warning');
      return;
    }

    const now = new Date();
    const nowStr = now.toISOString().substring(0, 16).replace('T', ' ');

    createQrReport({
      companyId: organization.id || 'org-1',
      companyName: organization.name,
      siteId: organization.sites[0]?.id || 'site-1',
      siteName,
      reportDate: nowStr,
      reportType,
      location: locationDetail,
      description,
      estimatedRisk: priority === 'CRITICA_INMEDIATA' ? 'GRAVE_INMINENTE' : priority === 'ALTA' ? 'ALTO' : 'MEDIO',
      immediateActionTaken,
      affectedPeople: affectedWorkerName.trim() || undefined,
      isAnonymous: !reporterName.trim(),
      reporterName: reporterName.trim() || undefined,
      reporterPhone: '310 555 0192',
      priority,
      status: 'RECIBIDO',
      isGraveOrImminentRisk: priority === 'CRITICA_INMEDIATA',
      requiresImmediateCorrection: !!immediateActionTaken,
      requiresInspection: false,
      requiresHazardMatrixReview: false,
      requiresFormalInvestigation:
        reportType === 'ACCIDENTE_TRABAJO' ||
        reportType === 'INCIDENTE_TRABAJO' ||
        reportType === 'ENFERMEDAD_LABORAL' ||
        priority === 'CRITICA_INMEDIATA',
      requiresAcpm: priority === 'CRITICA_INMEDIATA' || priority === 'ALTA',
      evidencePhotoUrl: undefined
    });

    showNotification('Reporte recibido y registrado en la bandeja central.', 'success');
    setDescription('');
    setImmediateActionTaken('');
    setAffectedWorkerName('');
    setActiveSubTab('QR_REPORTS');
  };

  // Convert report to ACPM
  const handleLinkAcpm = () => {
    if (!linkingReport) return;
    if (!acpmActionText.trim()) {
      showNotification('Por favor define la acción correctiva.', 'warning');
      return;
    }

    generateAcpmFromQrReport(
      linkingReport.id,
      {
        title: `ACPM por reporte ${linkingReport.consecutive}: ${linkingReport.location}`,
        correctiveAction: acpmActionText,
        rootCauses: [
          `Condición o comportamiento evidenciado en ${linkingReport.location}`,
          'Falta de control operacional o mantenimiento preventivo detectado por reporte ciudadano'
        ],
        immediateAction: linkingReport.immediateActionTaken || 'Aislamiento preventivo del área.',
        responsibleName: acpmResponsible,
        responsibleEmail: 'sst@agaesolutions.com',
        dueDate: acpmDueDate,
        priority: linkingReport.priority === 'CRITICA_INMEDIATA' || linkingReport.priority === 'ALTA' ? 'ALTA' : 'MEDIA'
      },
      linkingReport
    );

    setLocalQrReports(getPublicQrReports());

    showNotification(
      `Reporte ${linkingReport.consecutive} vinculado con éxito a la Matriz central de ACPM.`,
      'success'
    );

    setLinkingReport(null);
    setAcpmActionText('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-md bg-sky-50 text-sky-700 border border-sky-200">
              Estándar 2.5.1 • Reporte de Condiciones de Salud y Trabajo
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Dec. 1072 Art. 2.2.4.6.14
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Reporte de Condiciones Inseguras, Incidentes y Accidentes
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Recepción y gestión de condiciones y actos inseguros mediante código QR móvil, avisos ciudadanos y reporte de incidentes/accidentes de trabajo vinculados a la Matriz de ACPM.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => triggerReportsSync(false)}
            disabled={isSyncingReports}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-xl text-xs font-bold transition-all shadow-2xs hover:shadow-xs"
            title="Sincronizar en tiempo real los reportes enviados desde el código QR móvil"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-sky-600 ${isSyncingReports ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sincronizar Reportes QR</span>
          </button>

          <button
            onClick={() => setManualReportSyncOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
            title="Importar código de reporte generado desde un celular"
          >
            <Smartphone className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden lg:inline">Pegar Código Móvil</span>
          </button>

          <button
            onClick={() => setActiveSubTab('QR_POSTER')}
            className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            Afiche QR Imprimible
          </button>
          <button
            onClick={() => setActiveSubTab('NEW_REPORT')}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-sky-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Nuevo Reporte
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Reportes QR Totales</span>
            <QrCode className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.total}</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Canal abierto 24/7</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-amber-600 mb-1">
            <span className="text-xs font-medium">En Análisis / Nuevos</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-amber-700">{stats.received}</div>
          <span className="text-[11px] text-amber-600 mt-0.5 block">Por gestionar</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-sky-600 mb-1">
            <span className="text-xs font-medium">Vinculados a ACPM</span>
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-sky-700">{stats.linkedToAcpm}</div>
          <span className="text-[11px] text-sky-600 mt-0.5 block">Acción correctiva</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-emerald-600 mb-1">
            <span className="text-xs font-medium">Cerrados Efectivos</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-emerald-700">{stats.closed}</div>
          <span className="text-[11px] text-emerald-600 mt-0.5 block">Intervención validada</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-rose-600 mb-1">
            <span className="text-xs font-medium">Eventos ATEL</span>
            <Activity className="w-4 h-4" />
          </div>
          <div className="text-2xl font-black text-rose-700">{stats.totalAtel}</div>
          <span className="text-[11px] text-rose-600 mt-0.5 block">Accidentes / FURAT</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveSubTab('QR_REPORTS')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'QR_REPORTS'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Bandeja de Reportes QR (Condiciones / Actos)
        </button>
        <button
          onClick={() => setActiveSubTab('ATEL_REPORTS')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'ATEL_REPORTS'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Eventos e Investigaciones ATEL ({atelTableRows.length})
        </button>
        <button
          onClick={() => setActiveSubTab('QR_POSTER')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeSubTab === 'QR_POSTER'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Póster & Enlace QR de Instalaciones
        </button>
      </div>

      {activeSubTab === 'QR_REPORTS' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por código, descripción, ubicación..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">Todos los Estados</option>
                <option value="RECIBIDO">Recibido</option>
                <option value="PENDIENTE_REVISION">Pendiente Revisión</option>
                <option value="EN_EVALUACION">En Evaluación</option>
                <option value="VINCULADO_ACPM">Vinculado a ACPM</option>
                <option value="CERRADO">Cerrado</option>
              </select>

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">Todas las Prioridades</option>
                <option value="CRITICA_INMEDIATA">Crítica Inmediata</option>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 font-medium">
              Mostrando <strong className="text-slate-800">{filteredReports.length}</strong> de {reports.length} reportes
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReports.map(rep => {
              const linkedAction = acpmActions.find(a =>
                (a.findingCode && (a.findingCode === rep.consecutive || a.findingCode === rep.id)) ||
                (a.findingId && (a.findingId === rep.id || a.findingId === `find-${rep.id}`)) ||
                (rep.linkedAcpmCode && a.code === rep.linkedAcpmCode) ||
                (rep.linkedAcpmId && a.id === rep.linkedAcpmId)
              );
              const isLinked = !!linkedAction || rep.status === 'VINCULADO_ACPM' || !!rep.linkedAcpmId || !!rep.linkedAcpmCode;
              const isAcpmClosed = linkedAction?.status === 'CERRADA' || rep.status === 'CERRADO';
              const targetAcpmCode = linkedAction?.code || rep.linkedAcpmCode || rep.consecutive;
              const isIpevrLinked = !!rep.linkedIpevr || !!rep.requiresHazardMatrixReview || !!rep.linkedHazardId || !!rep.linkedHazardCode;

              // Enlace oficial a Módulo ATEL
              const linkedAtelRecord = atelTableRows.find(a => (a.officialAtelId && a.officialAtelId === rep.linkedAtelId) || a.qrReportId === rep.id || (rep.linkedAtelCode && a.code === rep.linkedAtelCode));
              const isAtelLinked = !!linkedAtelRecord || !!rep.linkedAtelId || !!rep.linkedAtelCode;
              const targetAtelId = linkedAtelRecord?.officialAtelId || linkedAtelRecord?.id || rep.linkedAtelId;
              const targetAtelCode = linkedAtelRecord?.code || rep.linkedAtelCode;
              const isAtelEligible =
                rep.reportType === 'ACCIDENTE_TRABAJO' ||
                rep.reportType === 'INCIDENTE_TRABAJO' ||
                rep.reportType === 'ENFERMEDAD_LABORAL' ||
                !!rep.requiresFormalInvestigation ||
                rep.priority === 'CRITICA_INMEDIATA' ||
                !!rep.isGraveOrImminentRisk ||
                !!rep.linkedAtelId ||
                !!rep.linkedAtelCode;

              return (
                <div
                  key={rep.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 hover:border-sky-300 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{rep.consecutive}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          rep.reportType === 'CONDICION_INSEGURA'
                            ? 'bg-amber-100 text-amber-800'
                            : rep.reportType === 'ACTO_INSEGURO'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {rep.reportType.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          rep.status === 'CERRADO'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : rep.status === 'VINCULADO_ACPM'
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {rep.status === 'CERRADO'
                            ? 'Cerrado'
                            : rep.status === 'VINCULADO_ACPM'
                            ? 'Vinculado a ACPM'
                            : rep.status === 'EN_EVALUACION'
                            ? 'En Evaluación'
                            : rep.status === 'PENDIENTE_REVISION'
                            ? 'Pendiente Revisión'
                            : 'Recibido'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rep.priority === 'CRITICA_INMEDIATA'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : rep.priority === 'ALTA'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          Prioridad {rep.priority}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 font-medium line-clamp-3">
                      {rep.description}
                    </p>

                    <div className="text-[11px] text-slate-500 space-y-0.5 pt-1 border-t border-slate-100">
                      <div><strong className="text-slate-700">Ubicación:</strong> {rep.location} ({rep.siteName})</div>
                      <div><strong className="text-slate-700">Reportante:</strong> {rep.isAnonymous ? 'Anónimo' : rep.reporterName} • {rep.reportDate}</div>
                      {rep.immediateActionTaken && (
                        <div className="text-emerald-700 font-medium">
                          <strong>Acción inmediata:</strong> {rep.immediateActionTaken}
                        </div>
                      )}
                      {rep.evidencePhotoUrl && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setSelectedPhotoForModal(rep.evidencePhotoUrl!)}
                            className="group flex items-center gap-2.5 p-1.5 bg-sky-50/70 hover:bg-sky-100/80 border border-sky-200 rounded-lg text-left transition-all"
                          >
                            <img
                              src={rep.evidencePhotoUrl}
                              alt="Evidencia fotográfica"
                              className="w-10 h-10 object-cover rounded-md border border-sky-300 group-hover:scale-105 transition-transform"
                            />
                            <div>
                              <span className="text-[11px] font-bold text-sky-800 flex items-center gap-1">
                                <Eye className="w-3 h-3 text-sky-600" /> Ver Fotografía de Soporte
                              </span>
                              <span className="text-[10px] text-slate-500 block">Fotografía capturada desde móvil</span>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {/* Indicadores de estado ACPM e IPEVR */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Estado ACPM */}
                      {isLinked ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Vinculado a ACPM
                          {isAcpmClosed && (
                            <span className="inline-block px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] rounded font-bold uppercase tracking-wider border border-emerald-300">
                              Cerrada
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                          <Clock className="w-3.5 h-3.5" /> Pendiente de ACPM
                        </span>
                      )}

                      {/* Estado IPEVR (exactamente donde el usuario indicó) */}
                      {isIpevrLinked ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                          <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                          {rep.linkedHazardCode ? `Vinculado a IPEVR (${rep.linkedHazardCode})` : 'Vinculado a IPEVR (4.1.2)'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                          <Clock className="w-3.5 h-3.5 text-slate-400" /> Pendiente de IPEVR
                        </span>
                      )}

                      {/* Estado ATEL (Resolución 1401 y FURAT) */}
                      {isAtelLinked ? (
                        <button
                          type="button"
                          onClick={() => handleOpenAtel(targetAtelId, 'INVESTIGATION_RES1401')}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-200 transition-colors"
                          title="Ver investigación oficial en el Módulo ATEL (Resolución 1401)"
                        >
                          <Activity className="w-3.5 h-3.5 text-rose-600" />
                          <span>ATEL: {targetAtelCode || 'Radicado'} ↗</span>
                        </button>
                      ) : isAtelEligible ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                          <Clock className="w-3.5 h-3.5 text-slate-400" /> Pendiente de ATEL
                        </span>
                      ) : null}
                    </div>

                    {/* Botones de acción: ACPM e IPEVR */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Acción ACPM */}
                      {!isLinked ? (
                        <button
                          onClick={() => {
                            setLinkingReport(rep);
                            setAcpmActionText(`Subsanar y controlar de forma definitiva: ${rep.description}`);
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Vincular a ACPM
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            if (targetAcpmCode) {
                              sessionStorage.setItem('agae_target_acpm_code', targetAcpmCode);
                              window.dispatchEvent(new CustomEvent('agae-target-acpm', { detail: { code: targetAcpmCode } }));
                            }
                            setActiveTab('acpm');
                          }}
                          className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-sky-600 transition-colors"
                        >
                          Ver en ACPM <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Acción IPEVR */}
                      {!isIpevrLinked ? (
                        <button
                          onClick={() => {
                            linkReportToIpevr(rep.id);
                            setLocalQrReports(getPublicQrReports());
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                          title="Vincular este reporte a la Matriz IPEVR (aparecerá en la pestaña 4.1.2 Reportes de Trabajadores)"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Vincular a IPEVR
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            sessionStorage.setItem('agae_target_hazards_subtab', 'UNSAFE_REPORTS');
                            setActiveTab('riesgos');
                            window.dispatchEvent(new CustomEvent('agae-target-hazards-subtab', { detail: 'UNSAFE_REPORTS' }));
                          }}
                          className="flex items-center gap-1 text-xs font-bold text-orange-700 hover:text-orange-600 transition-colors"
                        >
                          Ver en IPEVR (4.1.2) <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Acción ATEL */}
                      {isAtelEligible && (
                        !isAtelLinked ? (
                          <button
                            onClick={() => {
                              promoteQrReportToAtel(rep.id);
                              setLocalQrReports(getPublicQrReports());
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                            title="Radicar este accidente/incidente en el Módulo Oficial ATEL (FURAT y Res. 1401)"
                          >
                            <Activity className="w-3.5 h-3.5" />
                            Radicar en ATEL
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOpenAtel(targetAtelId, 'INVESTIGATION_RES1401')}
                            className="flex items-center gap-1 text-xs font-bold text-rose-700 hover:text-rose-600 transition-colors"
                          >
                            Ver en ATEL (Res. 1401) <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                      {/* Botón Cerrar Reporte e Historial */}
                      {rep.status !== 'CERRADO' && (
                        <button
                          type="button"
                          onClick={() => {
                            setClosingReport(rep);
                            setClosureJustification('');
                            setClosureVerifiedBy(defaultSstLeader);
                            setClosureEvidenceUrl('');
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Cerrar Reporte</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setHistoryReportId(rep.id);
                          setNewHistoryNote('');
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Historial ({(rep.internalNotes || []).length + (rep.status === 'CERRADO' ? 2 : 1)})</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeSubTab === 'ATEL_REPORTS' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Registro de Accidentes de Trabajo e Incidentes (Resolución 1401)
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  {atelTableRows.length} eventos
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Alimentado en tiempo real desde el Módulo de Investigación ATEL (FURAT, ARL Positiva) y los reportes que requieren investigación oficial
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  sessionStorage.setItem('agae_target_atel_tab', 'EVENTS_TRAY');
                  setSstTargetSubTab('ATEL');
                  setActiveTab('sst');
                }}
                className="text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-sm shadow-rose-600/20 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Radicar Evento / FURAT</span>
              </button>
              <button
                onClick={() => handleOpenAtel(undefined, 'EVENTS_FURAT')}
                className="text-xs font-bold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-2xs"
              >
                <span>Abrir Módulo Completo ATEL</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Código</th>
                  <th className="py-2.5 px-3">Tipo de Evento</th>
                  <th className="py-2.5 px-3">Trabajador Afectado</th>
                  <th className="py-2.5 px-3">Fecha del Evento</th>
                  <th className="py-2.5 px-3">Severidad</th>
                  <th className="py-2.5 px-3">Estado Investigación</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {atelTableRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No se encontraron eventos ni reportes con investigación requerida.
                    </td>
                  </tr>
                ) : (
                  atelTableRows.map(rec => (
                    <tr key={rec.key} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3">
                        <button
                          onClick={() => handleViewFurat(rec)}
                          className={`font-bold hover:underline flex items-center gap-1 ${
                            rec.isOfficialAtel ? 'text-rose-700 hover:text-rose-900' : 'text-amber-700 hover:text-amber-900'
                          }`}
                          title={rec.isOfficialAtel ? 'Ver detalle del FURAT' : 'Radicar en ATEL y ver FURAT'}
                        >
                          {rec.code}
                          <ExternalLink className="w-3 h-3 opacity-60" />
                        </button>
                        {rec.qrReportCode && rec.isOfficialAtel && (
                          <span className="mt-0.5 inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                            QR: {rec.qrReportCode}
                          </span>
                        )}
                        {!rec.isOfficialAtel && (
                          <span className="mt-0.5 inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Reporte QR (Requiere Inv.)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">
                          {rec.eventType.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{rec.workerName}</div>
                        <div className="text-[11px] text-slate-500">{rec.position}</div>
                      </td>
                      <td className="py-2.5 px-3">{rec.eventDate}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          rec.severity === 'GRAVE' || rec.severity === 'MORTAL'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {rec.severity}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                          rec.investigationStatus === 'INVESTIGADO_CERRADO'
                            ? 'text-teal-700 bg-teal-50 border-teal-200'
                            : rec.investigationStatus === 'PENDIENTE_INVESTIGACION'
                            ? 'text-rose-700 bg-rose-50 border-rose-200'
                            : 'text-amber-700 bg-amber-50 border-amber-200'
                        }`}>
                          {rec.investigationStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleViewFurat(rec)}
                            className="px-2.5 py-1 text-[11px] font-bold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors"
                            title="Consultar formato FURAT / FUREL"
                          >
                            Ver FURAT
                          </button>
                          <button
                            onClick={() => handleOpenInvestigation(rec)}
                            className="px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1"
                            title="Abrir expediente de investigación Resolución 1401"
                          >
                            <span>{rec.investigationStatus === 'INVESTIGADO_CERRADO' ? 'Investigación' : 'Investigar'}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeSubTab === 'QR_POSTER' && (
        <div className="space-y-6 max-w-3xl mx-auto">
          {/* Barra de configuración y selector de Sede */}
          <div className="bg-white rounded-2xl p-4 md:p-5 border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 flex-shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Configuración de Afiche por Sede</h3>
                <p className="text-[11px] text-slate-500">
                  Selecciona la sede para generar el QR y la URL oficial de reporte asociada.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <select
                value={selectedSedeForQr}
                onChange={e => setSelectedSedeForQr(e.target.value)}
                className="flex-1 md:w-64 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">Todas las Sedes / General ({organization.name})</option>
                {organization.sites?.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleOpenManageSites}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs whitespace-nowrap"
                title="Administrar, agregar o editar sedes de la empresa"
              >
                <Building2 className="w-3.5 h-3.5 text-sky-400" />
                <span>Gestionar Sedes</span>
              </button>
            </div>
          </div>

          {/* Afiche Físico Imprimible (#printable-qr-poster) */}
          <div
            id="printable-qr-poster"
            className="bg-white rounded-2xl border-2 border-sky-600 p-6 md:p-8 shadow-md space-y-6 text-center transition-all"
          >
            {/* Header Afiche con Logo y Razón Social de la Organización */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                {organization.logoUrl ? (
                  <img
                    src={organization.logoUrl}
                    alt={organization.name}
                    className="h-10 max-w-[110px] object-contain rounded-lg border border-slate-200 bg-white p-1"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black tracking-tight text-sm shadow-sm">
                    {(organization.name || 'OR').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="text-left">
                  <span className="font-black text-slate-900 text-base tracking-tight uppercase block">
                    {organization.name}
                  </span>
                  <span className="text-[10px] font-bold text-sky-700 tracking-wider uppercase block">
                    NIT: {organization.nit} • Sistema de Gestión SG-SST
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="inline-block px-2.5 py-1 rounded-md text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 uppercase tracking-wide">
                  Canal Oficial • Dec. 1072 Art. 2.2.4.6.14
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">Resolución 0312 • Estándar 2.5.1</span>
              </div>
            </div>

            {/* Datos de Empresa y Sede */}
            <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Building2 className="w-4 h-4 text-sky-700" />
                <span>Empresa: {organization.name}</span>
              </div>
              <div className="flex items-center gap-1.5 font-bold text-sky-800 bg-white px-2.5 py-1 rounded-lg border border-sky-200">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span>Instalación: {currentSedeName}</span>
              </div>
            </div>

            {/* Título Principal de Concientización */}
            <div className="space-y-1.5 pt-1">
              <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                ¡Tu Reporte Oportuno Salva Vidas!
              </h2>
              <p className="text-xs md:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Escanea este código con la cámara de tu celular para notificar actos inseguros, condiciones peligrosas, incidentes o sugerencias de prevención.
              </p>
            </div>

            {/* Cuadro Central con Código QR Real */}
            <div className="w-64 h-64 md:w-72 md:h-72 mx-auto bg-slate-50 border-4 border-slate-900 rounded-2xl p-4 flex flex-col items-center justify-center shadow-lg relative">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Código QR de Reporte SST para ${currentSedeName}`}
                  className="w-48 h-48 md:w-56 md:h-56 object-contain rounded-xl bg-white p-1"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 text-xs">
                  <QrCode className="w-20 h-20 animate-pulse text-sky-600" />
                  <span className="mt-2 font-medium">Generando QR de alta resolución...</span>
                </div>
              )}
              <span className="text-[10px] font-black tracking-widest text-slate-900 uppercase mt-2">
                AGAE SOLUTIONS QR-SAFE • CANAL 24/7
              </span>
            </div>

            {/* Instrucciones Breves y Claras */}
            <div className="text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200 text-left space-y-2.5">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-sky-600" />
                Instrucciones para colaboradores, contratistas y visitantes:
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] pt-1">
                <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="font-bold text-slate-900 block mb-1">1. Apunta tu cámara</span>
                  <span className="text-slate-600">Enfoca el código QR sin descargar ninguna aplicación adicional.</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="font-bold text-slate-900 block mb-1">2. Describe el evento</span>
                  <span className="text-slate-600">Elige si es condición física, comportamiento o sugerencia y anota el lugar.</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col justify-between">
                  <span className="font-bold text-slate-900 block mb-1">3. Adjunta foto y envía</span>
                  <span className="text-slate-600">Sube foto de soporte si es seguro hacerlo y presiona "Enviar Reporte".</span>
                </div>
              </div>
            </div>

            {/* Enlace Web Alternativo Directo */}
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-center space-y-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Enlace web alternativo (si tu celular no dispone de lector QR)
              </span>
              <div className="font-mono text-xs text-sky-700 font-bold break-all select-all bg-white px-3 py-2 rounded-lg border border-slate-300 inline-block max-w-full">
                {publicQrUrl || 'URL no configurada'}
              </div>
            </div>

            {/* Pie Legal del Afiche */}
            <div className="text-[10px] text-slate-400 text-center pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-1 pr-20">
              <span>Canal confidencial amparado por el Decreto 1072 de 2015 Art. 2.2.4.6.14</span>
              <span className="font-bold text-slate-600">{organization.name} • Seguridad y Salud en el Trabajo</span>
            </div>
          </div>

          {/* Fallback de copia manual o confirmación si aplica */}
          {(showManualCopy || copiedFeedback) && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fadeIn">
              <div className="flex items-center gap-2 text-xs text-emerald-800 font-bold">
                <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{copiedFeedback ? '¡Enlace copiado correctamente al portapapeles!' : 'Copia manualmente el enlace público:'}</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  readOnly
                  value={publicQrUrl}
                  className="bg-white border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-mono w-full sm:w-80 select-all"
                  onFocus={e => e.target.select()}
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 flex-shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copiar
                </button>
              </div>
            </div>
          )}

          {/* Botonera de Acciones Principales */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handlePrintPoster}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm active:scale-95"
            >
              <Printer className="w-4 h-4" />
              Imprimir Afiche Físico (Carta / PDF)
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-sm shadow-sky-600/20 active:scale-95"
            >
              {copiedFeedback ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copiedFeedback ? 'Enlace Copiado' : 'Copiar Enlace Web'}
            </button>

            <a
              href={publicQrUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
            >
              <Smartphone className="w-4 h-4 text-slate-600" />
              Probar Formulario Móvil
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <button
              type="button"
              onClick={handleDownloadQrPng}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-slate-600" />
              Descargar Código QR (PNG)
            </button>
          </div>
        </div>
      )}

      {activeSubTab === 'NEW_REPORT' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm max-w-2xl mx-auto space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              Formulario Rápido de Reporte de Acto / Condición Insegura
            </h2>
            <p className="text-xs text-slate-500">
              Simulador del formulario móvil que abren los trabajadores al escanear el QR
            </p>
          </div>

          <form onSubmit={handleCreateReport} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Tipo de Evento</label>
                <select
                  value={reportType}
                  onChange={e => setReportType(e.target.value as QrReportType)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                >
                  <option value="CONDICION_INSEGURA">Condición Insegura (Entorno físico)</option>
                  <option value="ACTO_INSEGURO">Acto Inseguro (Comportamiento)</option>
                  <option value="PELIGRO_IDENTIFICADO">Peligro Identificado</option>
                  <option value="INCIDENTE_TRABAJO">Casi-Accidente / Incidente (Res. 1401)</option>
                  <option value="ACCIDENTE_TRABAJO">Accidente de Trabajo (FURAT / Res. 1401)</option>
                  <option value="ENFERMEDAD_LABORAL">Presunta Enfermedad Laboral (FUREL)</option>
                  <option value="PROPUESTA_MEJORA">Oportunidad de Mejora</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Prioridad Estimada</label>
                <select
                  value={priority}
                  onChange={e => setPriority(e.target.value as QrReportPriority)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-medium"
                >
                  <option value="CRITICA_INMEDIATA">Crítica Inmediata</option>
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Sede / Centro de Trabajo</label>
                <input
                  type="text"
                  value={siteName}
                  onChange={e => setSiteName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Ubicación Detallada</label>
                <input
                  type="text"
                  value={locationDetail}
                  onChange={e => setLocationDetail(e.target.value)}
                  placeholder="Ej: Pasillo frente a almacén"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Descripción del Hallazgo</label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Explica qué observaste, personas involucradas o riesgo inminente..."
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Acción Inmediata Realizada (Opcional)</label>
              <input
                type="text"
                value={immediateActionTaken}
                onChange={e => setImmediateActionTaken(e.target.value)}
                placeholder="Ej: Se retiró el elemento y se avisó al supervisor"
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Trabajador Accidentado / Involucrado (Si aplica ATEL)
                </label>
                <MasterWorkerDropdown
                  value={affectedWorkerName}
                  onChange={setAffectedWorkerName}
                  valueFormat="NAME_ONLY"
                  allowEmpty
                  emptyLabel="-- Seleccionar Trabajador Accidentado o Escribir --"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Quien Reporta el Evento (Opcional)</label>
                <MasterWorkerDropdown
                  value={reporterName}
                  onChange={setReporterName}
                  allowEmpty
                  emptyLabel="-- Reporte Anónimo o Seleccionar Quien Reporta --"
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setActiveSubTab('QR_REPORTS')}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-bold shadow-md shadow-sky-600/20"
              >
                Enviar Reporte
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Linking to ACPM Modal */}
      {linkingReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">
                Vincular Reporte {linkingReport.consecutive} a Matriz ACPM
              </h3>
              <button
                onClick={() => setLinkingReport(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-800 block">Hallazgo Reportado:</span>
                <p className="text-slate-600 mt-0.5">{linkingReport.description}</p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Acción Correctiva a Ejecutar</label>
                <textarea
                  rows={2}
                  value={acpmActionText}
                  onChange={e => setAcpmActionText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Responsable</label>
                  <MasterWorkerDropdown
                    value={acpmResponsible}
                    onChange={setAcpmResponsible}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Fecha Límite</label>
                  <input
                    type="date"
                    value={acpmDueDate}
                    onChange={e => setAcpmDueDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setLinkingReport(null)}
                className="px-3.5 py-1.5 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={handleLinkAcpm}
                className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold shadow-md shadow-sky-600/20"
              >
                Generar Acción en Matriz ACPM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Visor de Fotografía de Evidencia */}
      {selectedPhotoForModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-600" />
                Fotografía Adjunta de Evidencia
              </h3>
              <button
                type="button"
                onClick={() => setSelectedPhotoForModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex justify-center bg-slate-950 rounded-xl overflow-hidden max-h-[70vh]">
              <img
                src={selectedPhotoForModal}
                alt="Evidencia fotográfica en tamaño completo"
                className="object-contain w-full h-auto max-h-[70vh]"
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span>Soporte fotográfico del reporte ciudadano</span>
              <button
                type="button"
                onClick={() => setSelectedPhotoForModal(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
              >
                Cerrar Visor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Sync Modal for QR Reports */}
      {manualReportSyncOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Importar Reporte desde Celular</h3>
                  <p className="text-[11px] text-slate-500">Pega el código de sincronización generado por el móvil</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setManualReportSyncOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Código de Sincronización (Inicia con AGAE-REP:)
              </label>
              <textarea
                rows={4}
                value={manualReportCodeInput}
                onChange={e => setManualReportCodeInput(e.target.value)}
                placeholder="Pega aquí el código copiado desde el celular..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-hidden resize-none bg-slate-50"
              />
              <p className="text-[10px] text-slate-400">
                Si el celular no tiene internet, el usuario puede pulsar &quot;Copiar Código&quot; en su teléfono y enviarlo por WhatsApp o chat para pegarlo aquí.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setManualReportSyncOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleProcessManualReportCode}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition-all shadow-md shadow-sky-600/20"
              >
                Cargar Reporte
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Gestión de Sedes */}
      {isManageSitesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 rounded-xl text-sky-600 border border-sky-100">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {siteFormMode === 'FORM'
                      ? (editingSite ? 'Editar Sede / Centro de Trabajo' : 'Nueva Sede / Centro de Trabajo')
                      : 'Gestión de Sedes & Centros de Trabajo'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {siteFormMode === 'FORM'
                      ? 'Diligencia los datos del centro operativo'
                      : 'Centros de trabajo registrados para reportes QR, inspecciones y SG-SST'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsManageSitesModalOpen(false);
                  setEditingSite(null);
                  setSiteFormMode('LIST');
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {siteFormMode === 'LIST' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {organization.sites?.length || 0} sedes registradas
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenAddSite}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Sede</span>
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {organization.sites && organization.sites.length > 0 ? (
                    organization.sites.map(site => (
                      <div
                        key={site.id}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 hover:border-slate-300 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-900 truncate">{site.name}</h4>
                            {selectedSedeForQr === site.id && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-sky-100 text-sky-700 border border-sky-200">
                                Sede Activa
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              {site.city || 'Colombia'}
                            </span>
                            <span>•</span>
                            <span>{site.address || 'Sin dirección'}</span>
                            <span>•</span>
                            <span>{site.workerCount || 0} trab.</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditSite(site)}
                            className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-white rounded-lg transition border border-transparent hover:border-slate-200"
                            title="Editar sede"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSiteModal(site.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-white rounded-lg transition border border-transparent hover:border-slate-200"
                            title="Eliminar sede"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-slate-400">
                      No hay sedes registradas.
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsManageSitesModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveSiteModal} className="space-y-3.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Nombre de la Sede *</label>
                  <input
                    type="text"
                    required
                    value={siteFormName}
                    onChange={e => setSiteFormName(e.target.value)}
                    placeholder="Ej: Planta de Producción Norte, Hub Guayabal..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Ciudad / Municipio *</label>
                    <input
                      type="text"
                      required
                      value={siteFormCity}
                      onChange={e => setSiteFormCity(e.target.value)}
                      placeholder="Ej: Bogotá D.C., Medellín..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Trabajadores Estimados</label>
                    <input
                      type="number"
                      min="1"
                      value={siteFormWorkers}
                      onChange={e => setSiteFormWorkers(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Dirección / Ubicación</label>
                  <input
                    type="text"
                    value={siteFormAddress}
                    onChange={e => setSiteFormAddress(e.target.value)}
                    placeholder="Ej: Calle 17 # 96-45 Zona Industrial"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setSiteFormMode('LIST');
                      setEditingSite(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition"
                  >
                    Volver a Sedes
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition shadow-sm"
                  >
                    {editingSite ? 'Guardar Cambios' : 'Crear Sede'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Cerrar Reporte SST */}
      {closingReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!closureJustification.trim()) {
                showNotification('Ingresa la justificación o verificación del cierre.', 'warning');
                return;
              }
              closeQrReport(
                closingReport.id,
                {
                  justification: closureJustification.trim(),
                  verifiedBy: closureVerifiedBy.trim() || defaultSstLeader,
                  evidenceUrl: closureEvidenceUrl || undefined
                },
                closingReport
              );
              setLocalQrReports(getPublicQrReports());
              setClosingReport(null);
            }}
            className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  Cerrar Reporte {closingReport.consecutive}
                </h3>
                <p className="text-[11px] text-slate-500">
                  El reporte pasará a estado <strong>Cerrado</strong> conservando todo su historial de trazabilidad.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClosingReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Verificación y justificación de cierre *
                </label>
                <textarea
                  rows={3}
                  required
                  value={closureJustification}
                  onChange={e => setClosureJustification(e.target.value)}
                  placeholder="Describe la intervención ejecutada y cómo se verificó la solución definitiva..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Verificado por *</label>
                <input
                  type="text"
                  required
                  value={closureVerifiedBy}
                  onChange={e => setClosureVerifiedBy(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Evidencia de cierre (opcional: imagen)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      if (typeof r.result === 'string') setClosureEvidenceUrl(r.result);
                    };
                    r.readAsDataURL(f);
                  }}
                  className="text-[11px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setClosingReport(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar Cierre del Reporte
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Historial Completo del Reporte */}
      {historyReportId && (() => {
        const hRep = reports.find(r => r.id === historyReportId || r.consecutive === historyReportId);
        if (!hRep) return null;
        return (
          <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-slate-900">
                      Historial Completo — {hRep.consecutive}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      hRep.status === 'CERRADO'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}>
                      {hRep.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Trazabilidad desde la radicación del reporte hasta su cierre efectivo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryReportId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {/* Evento 1: Radicación inicial */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-black text-slate-900">1. Radicación del Reporte</span>
                    <span className="font-mono text-slate-500">{hRep.reportDate}</span>
                  </div>
                  <p className="text-slate-700">{hRep.description}</p>
                  <div className="text-[11px] text-slate-500">
                    Reportante: <strong>{hRep.isAnonymous ? 'Anónimo' : hRep.reporterName || 'Colaborador'}</strong> • Ubicación: {hRep.location} ({hRep.siteName})
                  </div>
                  {hRep.immediateActionTaken && (
                    <div className="text-[11px] text-emerald-700 font-medium">
                      Acción inmediata: {hRep.immediateActionTaken}
                    </div>
                  )}
                </div>

                {/* Eventos intermedios: internalNotes */}
                {(hRep.internalNotes || []).map((note, idx) => (
                  <div key={note.id || idx} className="p-3 rounded-xl bg-sky-50/50 border border-sky-100 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-sky-900">{note.author || 'Gestión SG-SST'}</span>
                      <span className="font-mono text-slate-500">{note.date}</span>
                    </div>
                    <p className="text-slate-700">{note.comment}</p>
                  </div>
                ))}

                {/* Cierre efectivo */}
                {hRep.status === 'CERRADO' && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-black text-emerald-900 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Cierre Efectivo del Reporte
                      </span>
                      <span className="font-mono text-emerald-700">{hRep.closedAt || hRep.updatedAt}</span>
                    </div>
                    {hRep.closureVerifiedBy && (
                      <div className="text-[11px] text-emerald-900">
                        Verificado por: <strong>{hRep.closureVerifiedBy}</strong>
                      </div>
                    )}
                    {hRep.closureJustification && (
                      <p className="text-slate-800">{hRep.closureJustification}</p>
                    )}
                    {hRep.closureEvidenceUrl && (
                      <img
                        src={hRep.closureEvidenceUrl}
                        alt="Evidencia de cierre"
                        className="h-28 rounded-lg border border-emerald-200 object-contain bg-white mt-1"
                      />
                    )}
                  </div>
                )}

                {/* Agregar nota de seguimiento */}
                <div className="pt-2 border-t border-slate-200 flex gap-2">
                  <input
                    type="text"
                    value={newHistoryNote}
                    onChange={e => setNewHistoryNote(e.target.value)}
                    placeholder="Agregar nota de seguimiento al historial..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newHistoryNote.trim()) return;
                      addQrReportInternalNote(hRep.id, newHistoryNote.trim(), defaultSstLeader, hRep);
                      setLocalQrReports(getPublicQrReports());
                      setNewHistoryNote('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Registrar Nota
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
