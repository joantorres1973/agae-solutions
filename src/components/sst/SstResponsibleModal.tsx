'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/lib/store';
import {
  UniversalSignatureModal,
  getUniversalSignature,
  StoredSignatureEvidence
} from '@/components/common/UniversalSignatureModal';
import {
  UserCheck,
  FileText,
  Upload,
  CheckCircle2,
  Printer,
  Shield,
  Award,
  X,
  Building,
  Check,
  Paperclip,
  Users,
  Eye,
  Trash2,
  RefreshCw,
  Clock
} from 'lucide-react';
import { SstResponsibleProfile } from '@/types/sst';
import { MasterWorker } from '@/types/worker';
import { WorkerSelector } from '@/components/workers/WorkerSelector';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { uploadEvidenceToServerIfAvailable } from '@/lib/cloud-tenant-sync';

interface SstResponsibleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEMO_EVIDENCE_IDS = new Set([
  'evi-hv-resp-01',
  'evi-lic-resp-01',
  'evi-curso50-resp-01'
]);

function sanitizeProfileForForm(
  profile: SstResponsibleProfile,
  isCleanClientEnvironment: boolean
): SstResponsibleProfile {
  if (!isCleanClientEnvironment) return { ...profile };

  const isDemoHv = !profile.hvEvidenceId || DEMO_EVIDENCE_IDS.has(profile.hvEvidenceId);
  const isDemoLic = !profile.licenseEvidenceId || DEMO_EVIDENCE_IDS.has(profile.licenseEvidenceId);
  const isDemoCourse = !profile.courseEvidenceId || DEMO_EVIDENCE_IDS.has(profile.courseEvidenceId);

  return {
    ...profile,
    fullName:
      profile.fullName === 'Pendiente de Designación por Gerencia' ||
      profile.fullName === 'Ing. Carlos Andrés Mendoza'
        ? ''
        : profile.fullName || '',
    docNumber: profile.docNumber === '80.123.456' ? '' : profile.docNumber || '',
    profession:
      profile.profession === 'Profesional / Especialista SST' ||
      profile.profession === 'Ingeniero Industrial - Esp. en Higiene y Seguridad Industrial'
        ? ''
        : profile.profession || '',
    licenseNumber:
      profile.licenseNumber === 'Pendiente de Designación' ||
      profile.licenseNumber === 'RES-14589-2021'
        ? ''
        : profile.licenseNumber || '',
    licenseExpDate: profile.licenseExpDate === '2031-08-15' ? '' : profile.licenseExpDate || '',
    course50hDate: profile.course50hDate === '2023-06-10' ? '' : profile.course50hDate || '',
    course20hDate: profile.course20hDate === '2026-02-14' ? '' : profile.course20hDate || '',
    courseEntity:
      profile.courseEntity === 'Servicio Nacional de Aprendizaje (SENA) / ARL Sura'
        ? ''
        : profile.courseEntity || '',
    managerDocNumber:
      profile.managerDocNumber === '79.456.123 de Bogotá' ? '' : profile.managerDocNumber || '',
    hvEvidenceId: isDemoHv ? undefined : profile.hvEvidenceId,
    hvFileName: isDemoHv ? undefined : profile.hvFileName,
    hvFileUrl: isDemoHv ? undefined : profile.hvFileUrl,
    licenseEvidenceId: isDemoLic ? undefined : profile.licenseEvidenceId,
    licenseFileName: isDemoLic ? undefined : profile.licenseFileName,
    licenseFileUrl: isDemoLic ? undefined : profile.licenseFileUrl,
    courseEvidenceId: isDemoCourse ? undefined : profile.courseEvidenceId,
    courseFileName: isDemoCourse ? undefined : profile.courseFileName,
    courseFileUrl: isDemoCourse ? undefined : profile.courseFileUrl
  };
}

export const SstResponsibleModal: React.FC<SstResponsibleModalProps> = ({ isOpen, onClose }) => {
  const {
    organization,
    sstResponsible,
    updateSstResponsible,
    evidences,
    addEvidence,
    attachEvidenceToStandard,
    updateStandardStatus,
    isCleanClientEnvironment,
    showNotification
  } = useApp();

  const [activeTab, setActiveTab] = useState<'PROFILE' | 'LETTER'>('PROFILE');
  const [formData, setFormData] = useState<SstResponsibleProfile>(() =>
    sanitizeProfileForForm(sstResponsible, isCleanClientEnvironment)
  );
  const [isSigning, setIsSigning] = useState(false);
  const [signingRoleModal, setSigningRoleModal] = useState<'MANAGER' | 'RESPONSIBLE' | null>(null);
  const cleanNitKey = (organization?.nit || 'default').replace(/[^0-9a-zA-Z]/g, '') || 'default';
  const versionStorageKey = `agae_sst_resp_letter_ver_${cleanNitKey}`;
  const [letterVersion, setLetterVersion] = useState<string>(() => {
    if (typeof window === 'undefined') return 'V001';
    return localStorage.getItem(`agae_sst_resp_letter_ver_${cleanNitKey}`) || 'V001';
  });
  const [sigRefreshTick, setSigRefreshTick] = useState(0);
  const [uploadingDocType, setUploadingDocType] = useState<'HV' | 'LICENCIA' | 'CURSO50' | null>(null);
  const [showSavedConfirmation, setShowSavedConfirmation] = useState(false);

  const hvInputRef = useRef<HTMLInputElement | null>(null);
  const licInputRef = useRef<HTMLInputElement | null>(null);
  const courseInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(sanitizeProfileForForm(sstResponsible, isCleanClientEnvironment));
      setShowSavedConfirmation(false);
      try {
        const raw = sessionStorage.getItem('agae_doc_deeplink');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.ts && Date.now() - parsed.ts < 10000 && (parsed.code === 'FT-SGSST-GEN-001' || parsed.subView === 'LETTER')) {
            setActiveTab('LETTER');
          }
        }
      } catch {
        // ignore
      }
    }
  }, [isOpen, sstResponsible, isCleanClientEnvironment]);

  const handleSelectMasterWorker = (w: MasterWorker | null) => {
    if (!w) return;
    const sstLic = w.licenses.find(l => l.type === 'LICENCIA_SST');
    const c50 = w.certifications.find(c => c.title.includes('50 Horas'));
    const c20 = w.certifications.find(c => c.title.includes('20 Horas'));
    setFormData(prev => ({
      ...prev,
      fullName: `${w.firstName} ${w.lastName}`,
      docType: w.docType === 'PASAPORTE' ? 'PASAPORTE' : w.docType === 'CE' ? 'CE' : 'CC',
      docNumber: w.docNumber,
      profession: w.academicRecords[0]?.degreeTitle || w.position,
      licenseNumber: sstLic?.number || prev.licenseNumber,
      licenseExpDate: sstLic?.expiryDate || prev.licenseExpDate,
      course50hDate: c50?.issueDate || prev.course50hDate,
      course20hDate: c20?.issueDate || prev.course20hDate
    }));
    showNotification(`Datos de ${w.firstName} ${w.lastName} vinculados desde la Base Maestra`, 'success');
  };

  const managerSigKey = `responsible_mgr_${cleanNitKey}_${letterVersion}`;
  const responsibleSigKey = `responsible_sst_${cleanNitKey}_${letterVersion}`;
  const managerSigEvidence: StoredSignatureEvidence | null = React.useMemo(
    () => getUniversalSignature(managerSigKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [managerSigKey, sigRefreshTick, formData.signedByManager]
  );
  const responsibleSigEvidence: StoredSignatureEvidence | null = React.useMemo(
    () => getUniversalSignature(responsibleSigKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [responsibleSigKey, sigRefreshTick, formData.signedByResponsible]
  );

  const hasRealManagerSig = Boolean(
    managerSigEvidence &&
      (managerSigEvidence.signatureDataUrl || managerSigEvidence.physicalFileName || managerSigEvidence.physicalFileUrl)
  );
  const hasRealResponsibleSig = Boolean(
    responsibleSigEvidence &&
      (responsibleSigEvidence.signatureDataUrl ||
        responsibleSigEvidence.physicalFileName ||
        responsibleSigEvidence.physicalFileUrl)
  );

  if (!isOpen) return null;

  const handleInputChange = (field: keyof SstResponsibleProfile, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const hadSignatures = Boolean(formData.signedByManager || formData.signedByResponsible);
    let nextVer = letterVersion;
    if (hadSignatures) {
      const currentNum = parseInt(letterVersion.replace(/\D/g, '') || '1', 10);
      nextVer = `V${String(currentNum + 1).padStart(3, '0')}`;
      setLetterVersion(nextVer);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(versionStorageKey, nextVer);
        } catch {}
      }
    }
    const updatedProfile: SstResponsibleProfile = {
      ...formData,
      appointmentDate: formData.appointmentDate || new Date().toISOString().split('T')[0],
      ...(hadSignatures
        ? {
            signedByManager: false,
            signedByResponsible: false,
            isFormallyAssigned: false,
            letterSignedAt: undefined
          }
        : {})
    };
    setFormData(updatedProfile);
    updateSstResponsible(updatedProfile);
    setShowSavedConfirmation(true);
    setTimeout(() => {
      setShowSavedConfirmation(false);
    }, 3500);
    showNotification(
      hadSignatures
        ? `Cambios guardados. Se generó la nueva versión ${nextVer}; se requieren nuevamente las firmas.`
        : '¡Cambios guardados con éxito! Información del Responsable del SG-SST actualizada.',
      'success'
    );
  };

  const handleRealFileUpload = async (
    type: 'HV' | 'LICENCIA' | 'CURSO50',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const maxBytes = 12 * 1024 * 1024;
    if (file.size > maxBytes) {
      showNotification('El archivo supera el límite permitido de 12 MB.', 'warning');
      return;
    }

    setUploadingDocType(type);

    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado'));
        reader.readAsDataURL(file);
      });

      const responsibleLabel = formData.fullName?.trim() || 'Responsable SG-SST';
      const titles: Record<'HV' | 'LICENCIA' | 'CURSO50', string> = {
        HV: `Hoja de Vida Responsable SG-SST - ${responsibleLabel}`,
        LICENCIA: `Licencia de SST ${formData.licenseNumber || 'Vigente'} - ${responsibleLabel}`,
        CURSO50: `Certificado Curso Virtual 50h / 20h SST - ${responsibleLabel}`
      };

      const finalUrl = await uploadEvidenceToServerIfAvailable(file.name, dataUrl);
      const sizeStr =
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;

      const isImage = file.type.startsWith('image/');
      const newEvidence = addEvidence({
        title: titles[type],
        fileType: isImage ? 'IMAGE' : type === 'CURSO50' ? 'CERTIFICATE' : 'DOCUMENT',
        fileName: file.name,
        fileSize: sizeStr,
        uploadedBy: responsibleLabel,
        url: finalUrl,
        tags: ['SST', type === 'CURSO50' ? 'ESTANDAR_1.2.3' : 'ESTANDAR_1.1.1', 'RESPONSABLE', type]
      });

      const updated: SstResponsibleProfile = {
        ...formData,
        ...(type === 'HV'
          ? {
              hvEvidenceId: newEvidence.id,
              hvFileName: file.name,
              hvFileUrl: finalUrl
            }
          : type === 'LICENCIA'
            ? {
                licenseEvidenceId: newEvidence.id,
                licenseFileName: file.name,
                licenseFileUrl: finalUrl
              }
            : {
                courseEvidenceId: newEvidence.id,
                courseFileName: file.name,
                courseFileUrl: finalUrl
              })
      };

      setFormData(updated);
      updateSstResponsible(updated);

      attachEvidenceToStandard('std-1.1.1', newEvidence.id);
      if (type === 'CURSO50') {
        attachEvidenceToStandard('std-1.2.3', newEvidence.id);
        updateStandardStatus(
          'std-1.2.3',
          'CUMPLE',
          `Certificado Curso 50h/20h (${file.name}) cargado y verificado para ${responsibleLabel}.`
        );
      }

      showNotification(`Documento "${file.name}" cargado exitosamente y vinculado al estándar.`, 'success');
    } catch {
      showNotification('No fue posible procesar el documento seleccionado. Intenta nuevamente.', 'warning');
    } finally {
      setUploadingDocType(null);
    }
  };

  const handleRemoveDocument = (type: 'HV' | 'LICENCIA' | 'CURSO50') => {
    const updated: SstResponsibleProfile = {
      ...formData,
      ...(type === 'HV'
        ? { hvEvidenceId: undefined, hvFileName: undefined, hvFileUrl: undefined }
        : type === 'LICENCIA'
          ? { licenseEvidenceId: undefined, licenseFileName: undefined, licenseFileUrl: undefined }
          : { courseEvidenceId: undefined, courseFileName: undefined, courseFileUrl: undefined })
    };
    setFormData(updated);
    updateSstResponsible(updated);
    showNotification('Documento retirado. Puedes cargar un nuevo archivo cuando lo requieras.', 'info');
  };

  const handleOpenDocument = (url?: string, evidenceId?: string) => {
    const resolvedUrl = url || evidences.find(ev => ev.id === evidenceId)?.url;
    if (!resolvedUrl || resolvedUrl === '#') {
      showNotification('No se encontró la vista previa del archivo. Por favor selecciónalo nuevamente desde tu equipo.', 'warning');
      return;
    }
    const win = window.open();
    if (win) {
      if (resolvedUrl.startsWith('data:application/pdf')) {
        win.document.write(
          `<iframe src="${resolvedUrl}" style="width:100%;height:100vh;border:none;" title="Documento SST"></iframe>`
        );
      } else if (resolvedUrl.startsWith('data:image/')) {
        win.document.write(
          `<div style="display:flex;justify-content:center;align-items:center;min-height:100vh;background:#0f172a;margin:0;"><img src="${resolvedUrl}" style="max-width:95%;max-height:95vh;object-fit:contain;" /></div>`
        );
      } else {
        win.location.href = resolvedUrl;
      }
    }
  };

  const handleCreateNewLetterVersion = () => {
    const currentNum = parseInt(letterVersion.replace(/\D/g, '') || '1', 10);
    const nextVer = `V${String(currentNum + 1).padStart(3, '0')}`;
    setLetterVersion(nextVer);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(versionStorageKey, nextVer);
      } catch {}
    }
    const updated: SstResponsibleProfile = {
      ...formData,
      signedByManager: false,
      signedByResponsible: false,
      isFormallyAssigned: false,
      letterSignedAt: undefined
    };
    setFormData(updated);
    updateSstResponsible(updated);
    setSigRefreshTick(t => t + 1);
    showNotification(`Versión ${nextVer} generada. Las firmas anteriores se conservan en historial y se requieren nuevas firmas.`, 'info');
  };

  const handleSignParty = (party: 'MANAGER' | 'RESPONSIBLE', evidence?: StoredSignatureEvidence) => {
    if (!formData.fullName?.trim() || !formData.docNumber?.trim()) {
      showNotification('Completa primero el nombre y documento del Responsable SG-SST antes de firmar.', 'warning');
      setActiveTab('PROFILE');
      return;
    }
    setIsSigning(true);
    const now = evidence?.signedAt || new Date().toISOString().replace('T', ' ').substring(0, 19);
    const todayIso = now.split(' ')[0];
    const nextSignedMgr = party === 'MANAGER' ? true : Boolean(formData.signedByManager);
    const nextSignedResp = party === 'RESPONSIBLE' ? true : Boolean(formData.signedByResponsible);
    const bothSigned = nextSignedMgr && nextSignedResp;

    let evidenceId = formData.assignmentLetterEvidenceId;
    if (bothSigned) {
      const letterEvidence = addEvidence({
        title: `Carta Oficial de Asignación Responsable SG-SST (${letterVersion}) - ${formData.fullName}`,
        fileType: evidence?.physicalFileUrl ? 'DOCUMENT' : 'DOCUMENT',
        fileName:
          evidence?.physicalFileName ||
          `Carta_Asignacion_SST_${cleanNitKey}_${letterVersion}_${todayIso}.pdf`,
        fileSize: '340 KB',
        uploadedBy: evidence?.signerName || formData.managerName || 'Representante Legal',
        url: evidence?.physicalFileUrl || '#',
        tags: ['SST', 'ESTANDAR_1.1.1', 'DEC_1072', 'ASIGNACION', letterVersion]
      });
      evidenceId = letterEvidence.id;
      attachEvidenceToStandard('std-1.1.1', letterEvidence.id);
      updateStandardStatus(
        'std-1.1.1',
        'CUMPLE',
        `Carta de asignación formal (${letterVersion}) de ${formData.fullName} firmada por ambas partes el ${now}.`
      );
    }

    const updated: SstResponsibleProfile = {
      ...formData,
      appointmentDate: formData.appointmentDate || todayIso,
      signedByManager: nextSignedMgr,
      signedByResponsible: nextSignedResp,
      letterSignedAt: bothSigned ? now : formData.letterSignedAt || now,
      isFormallyAssigned: bothSigned,
      assignmentLetterEvidenceId: evidenceId
    };
    setFormData(updated);
    updateSstResponsible(updated);
    setSigRefreshTick(t => t + 1);
    setIsSigning(false);
    showNotification(
      bothSigned
        ? `¡Carta ${letterVersion} firmada por ambas partes y bloqueada para integridad documental!`
        : `Firma registrada (${letterVersion}). Falta la firma de la otra parte para completar la carta.`,
      'success'
    );
  };

  const handlePrint = () => {
    const printEl = document.getElementById('printable-document');
    if (!printEl) {
      window.print();
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    const styleTags = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map(node => node.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Carta Designación Responsable SG-SST (${letterVersion})</title>
  ${styleTags}
  <style>
    @page {
      size: letter portrait;
      margin: 12mm 14mm;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      width: 100% !important;
      height: auto !important;
      overflow: visible !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    #printable-document {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      border-radius: 0 !important;
      font-size: 11.5px !important;
      line-height: 1.42 !important;
    }
  </style>
</head>
<body>
  ${printEl.outerHTML}
</body>
</html>`);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
          }
        }, 1500);
      }
    };

    if (iframe.contentDocument?.readyState === 'complete') {
      setTimeout(triggerPrint, 250);
    } else {
      iframe.onload = () => setTimeout(triggerPrint, 250);
    }
  };

  const hasValidHv = Boolean(
    formData.hvEvidenceId &&
      (!isCleanClientEnvironment || !DEMO_EVIDENCE_IDS.has(formData.hvEvidenceId))
  );
  const hasValidLic = Boolean(
    formData.licenseEvidenceId &&
      (!isCleanClientEnvironment || !DEMO_EVIDENCE_IDS.has(formData.licenseEvidenceId))
  );
  const hasValidCourse = Boolean(
    formData.courseEvidenceId &&
      (!isCleanClientEnvironment || !DEMO_EVIDENCE_IDS.has(formData.courseEvidenceId))
  );

  const hvEvidenceObj = hasValidHv ? evidences.find(e => e.id === formData.hvEvidenceId) : undefined;
  const licEvidenceObj = hasValidLic ? evidences.find(e => e.id === formData.licenseEvidenceId) : undefined;
  const courseEvidenceObj = hasValidCourse ? evidences.find(e => e.id === formData.courseEvidenceId) : undefined;

  const formattedLetterDate = (() => {
    const raw = formData.appointmentDate || new Date().toISOString().split('T')[0];
    const parts = raw.split('-');
    if (parts.length === 3) {
      const months = [
        'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
        'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
      ];
      const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
      return `${parseInt(parts[2], 10)} días del mes de ${months[mIdx]} de ${parts[0]}`;
    }
    return raw;
  })();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:static print:inset-auto print:block print:p-0 print:bg-white print:overflow-visible">
      <div className="bg-slate-50 border border-slate-300 rounded-2xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 print:block print:max-w-none print:w-full print:rounded-none print:max-h-none print:h-auto print:border-none print:shadow-none print:bg-white print:overflow-visible">
        
        {/* Hidden Real File Inputs */}
        <input
          ref={hvInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => handleRealFileUpload('HV', e)}
        />
        <input
          ref={licInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => handleRealFileUpload('LICENCIA', e)}
        />
        <input
          ref={courseInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
          className="hidden"
          onChange={(e) => handleRealFileUpload('CURSO50', e)}
        />

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-white/80 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-700 border border-orange-200 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                  Estándar 1.1.1 (Res. 0312)
                </span>
                <span className="text-[10px] font-semibold text-slate-600">
                  Decreto 1072 de 2015 Art. 2.2.4.6.8 Par. 1 y Art. 2.2.4.6.35
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">
                Asignación del Responsable del SG-SST & Carta Oficial
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-slate-50 rounded-lg p-0.5 border border-slate-300">
              <button
                type="button"
                onClick={() => setActiveTab('PROFILE')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === 'PROFILE' ? 'bg-orange-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Perfil y Documentos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('LETTER')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  activeTab === 'LETTER' ? 'bg-orange-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Carta de Asignación Formal</span>
                {formData.signedByManager && (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                )}
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 print:p-0 print:space-y-0 print:overflow-visible">
          {activeTab === 'PROFILE' ? (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              
              {/* Legal Reference Alert */}
              <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-800 flex items-start gap-3">
                <Shield className="w-4 h-4 text-orange-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block text-orange-700">Criterio Legal Resolución 0312 de 2019:</strong>
                  La persona designada debe contar con licencia vigente en Seguridad y Salud en el Trabajo y acreditar el curso de capacitación virtual de 50 horas de SST (o actualización de 20 horas). La asignación debe formalizarse por escrito con funciones y responsabilidades claras.
                </div>
              </div>

              {/* Personal and Professional Identification */}
              <div className="glass-card p-4 rounded-xl border border-slate-300 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-teal-700" />
                    1. Datos del Profesional Asignado
                  </h3>
                  <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    <span>Conexión Base Maestra</span>
                  </span>
                </div>

                {/* Selección rápida desde la Base Maestra */}
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1.5">
                  <label className="text-[11px] font-bold text-emerald-800 flex items-center gap-1.5">
                    <span>⚡ Vincular trabajador desde la Base Maestra Central:</span>
                  </label>
                  <WorkerSelector
                    onChange={handleSelectMasterWorker}
                    placeholder="Buscar y seleccionar trabajador de la Base Maestra..."
                  />
                  <p className="text-[10px] text-emerald-800">
                    Al seleccionar un trabajador, se autocompletan su nombre, documento, licencia SST y cursos de 50h/20h sin doble digitación.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="font-semibold text-slate-700 block mb-1">Nombre Completo del Responsable *</label>
                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                      placeholder="Ej: Ing. María Fernanda López"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Tipo de Documento</label>
                    <select
                      value={formData.docType}
                      onChange={(e) => handleInputChange('docType', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    >
                      <option value="CC">Cédula de Ciudadanía (C.C.)</option>
                      <option value="CE">Cédula de Extranjería (C.E.)</option>
                      <option value="PASAPORTE">Pasaporte</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Número de Identificación *</label>
                    <input
                      type="text"
                      value={formData.docNumber}
                      onChange={(e) => handleInputChange('docNumber', e.target.value)}
                      placeholder="Ej: 1.020.456.789"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Nivel Profesional SST *</label>
                    <select
                      value={formData.professionalRole}
                      onChange={(e) => handleInputChange('professionalRole', e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    >
                      <option value="TECNICO">Técnico en SST</option>
                      <option value="TECNOLOGO">Tecnólogo en SST</option>
                      <option value="PROFESIONAL">Profesional Universitario en SST</option>
                      <option value="ESPECIALISTA">Especialista o Magíster en SST</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Título / Profesión de Base</label>
                    <input
                      type="text"
                      value={formData.profession}
                      onChange={(e) => handleInputChange('profession', e.target.value)}
                      placeholder="Ej: Profesional en Seguridad y Salud en el Trabajo"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* License and 50h Course Credentials */}
              <div className="glass-card p-4 rounded-xl border border-slate-300 space-y-4">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-700" />
                  2. Licencia de SST y Certificación de Capacitación
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Número de Licencia de SST *</label>
                    <input
                      type="text"
                      value={formData.licenseNumber}
                      onChange={(e) => handleInputChange('licenseNumber', e.target.value)}
                      placeholder="Ej: RES-2024-08941"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Vencimiento de Licencia *</label>
                    <input
                      type="date"
                      value={formData.licenseExpDate}
                      onChange={(e) => handleInputChange('licenseExpDate', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Fecha Curso 50 Horas SST *</label>
                    <input
                      type="date"
                      value={formData.course50hDate}
                      onChange={(e) => handleInputChange('course50hDate', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Fecha Curso Actualización 20h</label>
                    <input
                      type="date"
                      value={formData.course20hDate}
                      onChange={(e) => handleInputChange('course20hDate', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-semibold text-slate-700 block mb-1">Entidad Certificadora del Curso</label>
                    <input
                      type="text"
                      value={formData.courseEntity}
                      onChange={(e) => handleInputChange('courseEntity', e.target.value)}
                      placeholder="Ej: SENA / ARL Positiva / ARL Sura / MinTrabajo"
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Evidence Upload Section: HV, License, Course */}
              <div className="glass-card p-4 rounded-xl border border-slate-300 space-y-4">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-purple-700" />
                  3. Cargue de Documentos, Idoneidad y Curso 50h/20h (Articulación 1.1.1 & 1.2.3)
                </h3>

                {/* Banner de Articulación Normativa con Estándar 1.2.3 */}
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-purple-900 text-xs flex items-start gap-2.5">
                  <Award className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-purple-950">Articulación Normativa Unificada (Estándares 1.1.1 y 1.2.3 - Res. 0312 / Dec. 1072):</strong>
                    <span className="text-[11px] text-purple-800 leading-relaxed block mt-0.5">
                      Selecciona y carga desde tu equipo los soportes en formato PDF, Word o Imagen. Al adjuntar el certificado de 50h/20h, el <strong>Estándar 1.2.3</strong> y el avance del <strong>Dashboard Principal</strong> se actualizan automáticamente.
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Hoja de Vida */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                          Hoja de Vida
                        </span>
                        {hasValidHv ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Cargado
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            Sin cargar
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900 mt-1">
                        HV del Responsable
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Con soportes de experiencia y formación académica.
                      </p>
                    </div>

                    {hasValidHv ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                          <span className="truncate font-medium" title={formData.hvFileName || hvEvidenceObj?.fileName || 'Hoja de Vida cargada'}>
                            {formData.hvFileName || hvEvidenceObj?.fileName || 'Hoja de Vida cargada'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocument(formData.hvFileUrl, formData.hvEvidenceId)}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold border border-slate-300 transition-colors"
                          >
                            <Eye className="w-3 h-3 text-teal-700" />
                            <span>Ver</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => hvInputRef.current?.click()}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-semibold border border-orange-200 transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Cambiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument('HV')}
                            title="Quitar documento"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingDocType === 'HV'}
                        onClick={() => hvInputRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingDocType === 'HV' ? 'Subiendo archivo...' : 'Subir Hoja de Vida (PDF/Img)'}</span>
                      </button>
                    )}
                  </div>

                  {/* Fotocopia Licencia */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                          Licencia SST
                        </span>
                        {hasValidLic ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Cargado
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            Sin cargar
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900 mt-1">
                        Fotocopia de Licencia Vigente
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Resolución emitida por la Seccional de Salud.
                      </p>
                    </div>

                    {hasValidLic ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                          <span className="truncate font-medium" title={formData.licenseFileName || licEvidenceObj?.fileName || 'Licencia SST cargada'}>
                            {formData.licenseFileName || licEvidenceObj?.fileName || `Licencia (${formData.licenseNumber || 'Vigente'})`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocument(formData.licenseFileUrl, formData.licenseEvidenceId)}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold border border-slate-300 transition-colors"
                          >
                            <Eye className="w-3 h-3 text-emerald-700" />
                            <span>Ver</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => licInputRef.current?.click()}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-semibold border border-orange-200 transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Cambiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument('LICENCIA')}
                            title="Quitar documento"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingDocType === 'LICENCIA'}
                        onClick={() => licInputRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingDocType === 'LICENCIA' ? 'Subiendo archivo...' : 'Subir Licencia SST (PDF/Img)'}</span>
                      </button>
                    )}
                  </div>

                  {/* Certificado Curso 50h */}
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                          Capacitación Virtual
                        </span>
                        {hasValidCourse ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Cargado
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            Sin cargar
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-900 mt-1">
                        Certificado 50h / 20h
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Resolución 4927 de 2016 del Ministerio del Trabajo.
                      </p>
                    </div>

                    {hasValidCourse ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-200">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                          <span className="truncate font-medium" title={formData.courseFileName || courseEvidenceObj?.fileName || 'Certificado 50h/20h cargado'}>
                            {formData.courseFileName || courseEvidenceObj?.fileName || 'Certificado 50h/20h cargado'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDocument(formData.courseFileUrl, formData.courseEvidenceId)}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold border border-slate-300 transition-colors"
                          >
                            <Eye className="w-3 h-3 text-purple-700" />
                            <span>Ver</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => courseInputRef.current?.click()}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-800 text-[11px] font-semibold border border-orange-200 transition-colors"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Cambiar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument('CURSO50')}
                            title="Quitar documento"
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={uploadingDocType === 'CURSO50'}
                        onClick={() => courseInputRef.current?.click()}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingDocType === 'CURSO50' ? 'Subiendo archivo...' : 'Subir Certificado 50h/20h'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Employer / Manager Details */}
              <div className="glass-card p-4 rounded-xl border border-slate-300 space-y-4">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Building className="w-4 h-4 text-sky-700" />
                  4. Datos del Representante Legal que Otorga la Asignación
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Nombre del Representante Legal *</label>
                    <input
                      type="text"
                      value={formData.managerName}
                      onChange={(e) => handleInputChange('managerName', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Cédula y Lugar de Expedición *</label>
                    <input
                      type="text"
                      value={formData.managerDocNumber}
                      onChange={(e) => handleInputChange('managerDocNumber', e.target.value)}
                      placeholder="Ej: 79.845.120 de Bogotá D.C."
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Aviso visual de cambios guardados con éxito */}
              {showSavedConfirmation && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/30 backdrop-blur-[1px] animate-in fade-in duration-200">
                  <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-2xl px-7 py-5 max-w-sm w-full mx-4 text-center space-y-3 animate-in zoom-in-95 duration-200">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="text-base font-black text-slate-900">
                        ¡Cambios guardados con éxito!
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        El perfil, los datos del representante legal y los documentos del Responsable del SG-SST han sido actualizados y sincronizados con el Dashboard.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSavedConfirmation(false)}
                      className="w-full py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition-colors"
                    >
                      Entendido
                    </button>
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('LETTER')}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center gap-2 transition-colors"
                >
                  <FileText className="w-4 h-4 text-orange-700" />
                  <span>Generar Vista Previa de la Carta</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    className={`px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-lg transition-all flex items-center gap-1.5 ${
                      showSavedConfirmation
                        ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30'
                        : 'bg-orange-600 hover:bg-orange-500 shadow-orange-600/30'
                    }`}
                  >
                    {showSavedConfirmation ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>¡Cambios Guardados con Éxito!</span>
                      </>
                    ) : (
                      <span>Guardar Cambios del Perfil</span>
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* LETTER TAB: Live Official Assignment Letter Generator */
            <div className="space-y-4 print:space-y-0">
              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white border border-slate-200 print:hidden">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Documento Legal Vigente ({letterVersion})
                  </span>
                  <span className="text-slate-600 text-[11px]">
                    {hasRealManagerSig && hasRealResponsibleSig
                      ? `Versión ${letterVersion} firmada y bloqueada (${formData.letterSignedAt})`
                      : 'Requiere firma en tablero digital o descarga, firma física y carga de evidencia por ambas partes'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-300 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Descargar / Imprimir PDF</span>
                  </button>

                  {!hasRealManagerSig && (
                    <button
                      type="button"
                      disabled={isSigning}
                      onClick={() => {
                        if (!formData.fullName?.trim() || !formData.docNumber?.trim()) {
                          showNotification('Completa primero el nombre y documento del Responsable SG-SST antes de firmar.', 'warning');
                          setActiveTab('PROFILE');
                          return;
                        }
                        setSigningRoleModal('MANAGER');
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Firmar Empleador</span>
                    </button>
                  )}

                  {!hasRealResponsibleSig && (
                    <button
                      type="button"
                      disabled={isSigning}
                      onClick={() => {
                        if (!formData.fullName?.trim() || !formData.docNumber?.trim()) {
                          showNotification('Completa primero el nombre y documento del Responsable SG-SST antes de firmar.', 'warning');
                          setActiveTab('PROFILE');
                          return;
                        }
                        setSigningRoleModal('RESPONSIBLE');
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Firmar Responsable SST</span>
                    </button>
                  )}

                  {(hasRealManagerSig || hasRealResponsibleSig) && (
                    <button
                      type="button"
                      onClick={handleCreateNewLetterVersion}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Nueva Versión</span>
                    </button>
                  )}

                  <UniversalSignatureModal
                    isOpen={signingRoleModal !== null}
                    title={
                      signingRoleModal === 'MANAGER'
                        ? 'Firma del Representante Legal — Carta SG-SST (1.1.1)'
                        : 'Firma del Responsable SG-SST — Aceptación (1.1.1)'
                    }
                    signerName={
                      signingRoleModal === 'MANAGER'
                        ? formData.managerName || 'Representante Legal'
                        : formData.fullName || 'Responsable SG-SST'
                    }
                    signerIdNumber={
                      signingRoleModal === 'MANAGER'
                        ? formData.managerDocNumber || ''
                        : formData.docNumber || ''
                    }
                    signerRole={
                      signingRoleModal === 'MANAGER'
                        ? 'Representante Legal (Empleador)'
                        : 'Responsable Asignado del SG-SST'
                    }
                    docKey={signingRoleModal === 'MANAGER' ? managerSigKey : responsibleSigKey}
                    docCode="FT-SST-001"
                    docVersion={letterVersion}
                    onClose={() => setSigningRoleModal(null)}
                    onDownloadForPhysical={handlePrint}
                    onConfirmDigital={(_url, ev) => {
                      const role = signingRoleModal;
                      setSigningRoleModal(null);
                      if (role) handleSignParty(role, ev);
                    }}
                    onConfirmPhysical={(_f, _url, ev) => {
                      const role = signingRoleModal;
                      setSigningRoleModal(null);
                      if (role) handleSignParty(role, ev);
                    }}
                  />
                </div>
              </div>

              {/* Printable Official Formal Letter Document Paper */}
              <div id="printable-document" className="bg-white text-slate-900 rounded-2xl p-6 sm:p-10 shadow-2xl font-serif text-sm leading-relaxed border border-slate-300 print:shadow-none print:border-none print:p-0 print:m-0">
                
                {/* Header */}
                <div className="border-b-2 border-slate-900 pb-4 mb-6 flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div className="flex items-center gap-4">
                    <CompanyDocumentLogo showCompanyName={false} align="left" size="md" />
                    <div>
                      <h1 className="text-lg font-black tracking-tight uppercase text-slate-950 font-sans">
                        {organization.name}
                      </h1>
                      <p className="text-xs font-mono text-slate-600 mt-0.5">
                        NIT: {organization.nit} • Actividad Económica: {organization.ciiu}
                      </p>
                      <p className="text-xs text-slate-600 font-sans">
                        Sede Principal: {organization.sites[0]?.address || 'Sede Principal'}, {organization.sites[0]?.city || 'Colombia'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right sm:self-start shrink-0">
                    <span className="inline-block px-2.5 py-1 bg-slate-100 text-slate-800 border border-slate-300 rounded font-sans text-[10px] font-bold tracking-wider">
                      CÓDIGO: FT-SST-001
                    </span>
                    <span className="block text-[10px] font-sans text-slate-600 mt-1">Versión {letterVersion} — 2026</span>
                  </div>
                </div>

                {/* Title */}
                <div className="text-center my-6 space-y-1">
                  <h2 className="text-base font-bold tracking-wide uppercase text-slate-950 font-sans">
                    CARTA OFICIAL DE ASIGNACIÓN DE RESPONSABILIDADES Y DESIGNACIÓN DEL RESPONSABLE DEL SISTEMA DE GESTIÓN DE LA SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)
                  </h2>
                  <p className="text-xs text-slate-600 font-sans italic">
                    En cumplimiento del Decreto 1072 de 2015 (Libro 2, Parte 2, Título 4, Capítulo 6, Artículos 2.2.4.6.8 y 2.2.4.6.12) y de la Resolución 0312 de 2019 (Estándar 1.1.1)
                  </p>
                </div>

                {/* Body Content */}
                <div className="space-y-4 text-justify font-sans text-xs leading-normal text-slate-800">
                  <p>
                    En la ciudad de <strong>{organization.sites[0]?.city || 'Bogotá D.C.'}</strong>, a los <strong>{formattedLetterDate}</strong>, la empresa <strong>{organization.name}</strong>, identificada con NIT <strong>{organization.nit}</strong>, a través de su Representante Legal, <strong>{formData.managerName || 'Representante Legal'}</strong>, identificado con cédula de ciudadanía No. <strong>{formData.managerDocNumber || 'N/A'}</strong>:
                  </p>

                  <h3 className="font-bold uppercase text-slate-950 text-center tracking-wider pt-1">
                    HACE CONSTAR:
                  </h3>

                  <p>
                    Que en virtud de las obligaciones legales asignadas al empleador en el <strong>Artículo 2.2.4.6.8 del Decreto 1072 de 2015</strong>, se procede a formalizar la designación y asignación del responsable del diseño, implementación, administración y mejora continua del <strong>Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST)</strong> a:
                  </p>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1 font-mono text-xs">
                    <p><strong>Nombres y Apellidos:</strong> {formData.fullName || 'Pendiente por registrar'}</p>
                    <p><strong>Documento de Identidad:</strong> {formData.docType} No. {formData.docNumber || 'Pendiente por registrar'}</p>
                    <p><strong>Formación Académica:</strong> {formData.profession || 'Pendiente por registrar'}</p>
                    <p><strong>Licencia de SST No.:</strong> {formData.licenseNumber || 'Pendiente'} (Vigencia hasta: {formData.licenseExpDate || 'Pendiente'})</p>
                    <p><strong>Certificación Curso Virtual:</strong> Curso 50 Horas SST ({formData.course50hDate || 'Pendiente'}) / Actualización 20 Horas ({formData.course20hDate || 'Vigente'}) expedido por {formData.courseEntity || 'Entidad Certificadora'}</p>
                  </div>

                  <p>
                    El designado contará con la debida autonomía técnica y los recursos asignados por la gerencia para liderar el SG-SST y tendrá entre sus funciones y responsabilidades fundamentales las siguientes:
                  </p>

                  <ol className="list-decimal pl-5 space-y-1.5 text-[11px] text-slate-700">
                    <li>Planificar, organizar, dirigir, desarrollar y aplicar el Sistema de Gestión de la Seguridad y Salud en el Trabajo SG-SST, y evaluar anualmente su cumplimiento bajo la Resolución 0312 de 2019.</li>
                    <li>Informar a la alta dirección sobre el funcionamiento y los resultados del SG-SST mediante la rendición de cuentas anual (Art. 2.2.4.6.8 Numeral 3).</li>
                    <li>Promover la participación de todos los miembros de la empresa en la implementación del SG-SST y coordinar las actividades con el COPASST y el Comité de Convivencia Laboral.</li>
                    <li>Liderar la identificación sistemática de peligros, evaluación y valoración de riesgos (GTC 45) y proponer la jerarquía de controles frente a la gerencia.</li>
                    <li>Coordinar las evaluaciones médicas ocupacionales reglamentarias y velar por el acatamiento de las restricciones y recomendaciones médicas.</li>
                    <li>Investigar los accidentes e incidentes de trabajo en conjunto con el COPASST conforme a la Resolución 1401 de 2007.</li>
                    <li>Elaborar y ejecutar el Plan Anual de Trabajo y el Programa de Capacitación Anual en SST.</li>
                    <li><strong>Facultad y Autoridad Expresa:</strong> Se delega expresamente la autoridad para ordenar la suspensión provisional o definitiva de cualquier trabajo o actividad en campo que represente un peligro inminente para la vida o la salud de los trabajadores.</li>
                  </ol>

                  <p className="pt-2">
                    Para constancia de lo anterior, se suscribe el presente documento formal por las partes interesadas, manifestando el designado su aceptación libre y voluntaria de las responsabilidades asignadas.
                  </p>
                </div>

                {/* Signatures Block */}
                <div className="grid grid-cols-2 gap-8 pt-12 mt-8 border-t border-slate-300 font-sans text-xs print:pt-6 print:mt-6 break-inside-avoid">
                  {/* Employer Signature */}
                  <div className="space-y-1.5">
                    <div className="border-b border-slate-300 pb-1.5 min-h-[56px] flex flex-col justify-end">
                      {hasRealManagerSig ? (
                        managerSigEvidence?.signatureDataUrl ? (
                          <div className="space-y-1">
                            <img
                              src={managerSigEvidence.signatureDataUrl}
                              alt="Firma Representante Legal"
                              className="h-12 object-contain"
                            />
                            <div className="text-[9px] text-emerald-800 font-sans">
                              Firma en tablero digital • {managerSigEvidence.signedAt} • {letterVersion}
                            </div>
                          </div>
                        ) : (
                          <div className="text-emerald-800 font-semibold text-[10px] font-sans">
                            ✓ Evidencia de firma física cargada
                            {managerSigEvidence?.physicalFileName ? ` (${managerSigEvidence.physicalFileName})` : ''}
                            <br />
                            <span className="text-[9px] text-slate-600">
                              {managerSigEvidence?.signedAt || ''} • {letterVersion}
                            </span>
                          </div>
                        )
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 italic text-[11px]">Pendiente de firma</span>
                          <button
                            type="button"
                            onClick={() => setSigningRoleModal('MANAGER')}
                            className="print:hidden px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer"
                          >
                            Firmar (Tablero / Física)
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="font-bold text-slate-900 leading-tight">{managerSigEvidence?.signerName || formData.managerName || 'Representante Legal'}</p>
                    <p className="text-[11px] text-slate-600">Representante Legal</p>
                    <p className="text-[10px] text-slate-600 font-mono">C.C. {managerSigEvidence?.signerIdNumber || formData.managerDocNumber || 'Pendiente'}</p>
                    <p className="text-[10px] text-slate-600">{organization.name}</p>
                  </div>

                  {/* Responsible Signature */}
                  <div className="space-y-1.5">
                    <div className="border-b border-slate-300 pb-1.5 min-h-[56px] flex flex-col justify-end">
                      {hasRealResponsibleSig ? (
                        responsibleSigEvidence?.signatureDataUrl ? (
                          <div className="space-y-1">
                            <img
                              src={responsibleSigEvidence.signatureDataUrl}
                              alt="Firma Responsable SG-SST"
                              className="h-12 object-contain"
                            />
                            <div className="text-[9px] text-emerald-800 font-sans">
                              Firma en tablero digital (Aceptación) • {responsibleSigEvidence.signedAt} • {letterVersion}
                            </div>
                          </div>
                        ) : (
                          <div className="text-emerald-800 font-semibold text-[10px] font-sans">
                            ✓ Evidencia de firma física cargada (Aceptación)
                            {responsibleSigEvidence?.physicalFileName ? ` (${responsibleSigEvidence.physicalFileName})` : ''}
                            <br />
                            <span className="text-[9px] text-slate-600">
                              {responsibleSigEvidence?.signedAt || ''} • {letterVersion}
                            </span>
                          </div>
                        )
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500 italic text-[11px]">Pendiente de aceptación y firma</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!formData.fullName?.trim() || !formData.docNumber?.trim()) {
                                showNotification('Completa primero el nombre y documento del Responsable SG-SST antes de firmar.', 'warning');
                                setActiveTab('PROFILE');
                                return;
                              }
                              setSigningRoleModal('RESPONSIBLE');
                            }}
                            className="print:hidden px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold cursor-pointer"
                          >
                            Firmar (Tablero / Física)
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="font-bold text-slate-900 leading-tight">{responsibleSigEvidence?.signerName || formData.fullName || 'Responsable SG-SST'}</p>
                    <p className="text-[11px] text-slate-600">Responsable Asignado del SG-SST</p>
                    <p className="text-[10px] text-slate-600 font-mono">{formData.docType} No. {responsibleSigEvidence?.signerIdNumber || formData.docNumber || 'Pendiente'}</p>
                    <p className="text-[10px] text-slate-600 font-mono">Licencia SST: {formData.licenseNumber || 'Pendiente'}</p>
                  </div>
                </div>

                {/* Footer notes */}
                <div className="mt-8 pt-3 border-t border-slate-200 text-[10px] text-slate-600 flex justify-between font-sans">
                  <span>Documento soporte de cumplimiento Estándar 1.1.1 Resolución 0312 de 2019</span>
                  <span>Custodia digital: Archivo central 20 años (Dec. 1072 Art. 2.2.4.6.13)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
