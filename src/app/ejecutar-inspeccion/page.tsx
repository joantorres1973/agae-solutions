'use client';

import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  Camera,
  MapPin,
  Building2,
  Clock,
  Send,
  Save,
  Trash2,
  Eye,
  Check,
  X,
  FileCheck,
  ShieldAlert,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Info,
  Calendar,
  User,
  PenTool,
  RotateCcw,
  Copy
} from 'lucide-react';
import {
  InspectionRecord,
  InspectionTemplate,
  ChecklistResponse,
  FindingCriticality
} from '@/types/inspections';
import { Finding } from '@/types';
import {
  getStoredInspectionRecords,
  getStoredInspectionTemplates,
  saveStoredInspectionRecord,
  completeInspectionAndInjectFindings,
  fetchInspectionFromServer,
  pushInspectionToServer
} from '@/lib/inspections-storage';
import {
  getStoredSmartAssetChecklists,
  syncAssetChecklistToQrTemplateStore
} from '@/lib/smart-asset-checklists';
import { compressImageFile } from '@/lib/image-compressor';

interface CriterionEvaluation {
  response: ChecklistResponse;
  observations: string;
  criticality: FindingCriticality;
  photoUrl?: string;
  immediateAction?: string;
}

function MobileInspectionExecutorContent() {
  const searchParams = useSearchParams();
  const recordIdParam = searchParams?.get('id') || '';
  const templateIdParam = searchParams?.get('templateId') || '';
  const codeParam = searchParams?.get('code') || '';
  const areaParam = searchParams?.get('area') || '';
  const inspectorParam = searchParams?.get('inspector') || '';
  const dateParam = searchParams?.get('date') || '';
  const tplNameParam = searchParams?.get('tplName') || '';
  const assetIdParam = searchParams?.get('assetId') || '';
  const assetCodeParam = searchParams?.get('assetCode') || '';
  const tenantParam = searchParams?.get('tenant') || '';

  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<InspectionRecord | null>(null);
  const [template, setTemplate] = useState<InspectionTemplate | null>(null);

  // Inspector and general execution data
  const [inspectorName, setInspectorName] = useState(inspectorParam || 'Ing. Marcela Rincón (SST)');
  const [inspectorRole, setInspectorRole] = useState<'Líder SST' | 'Representante COPASST' | 'Supervisor de Área' | 'Inspector de Seguridad'>('Líder SST');
  const [inspectorDocument, setInspectorDocument] = useState('1.020.450.890');
  const [locationArea, setLocationArea] = useState(areaParam || 'Instalaciones Operativas');
  const [generalObservations, setGeneralObservations] = useState('');

  // Criteria responses map: criterionId -> CriterionEvaluation
  const [responses, setResponses] = useState<Record<string, CriterionEvaluation>>({});

  // Active section filter or collapse
  const [activeSectionIndex, setActiveSectionIndex] = useState<number | 'ALL'>('ALL');

  // Digital signature state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState('');

  // Finished receipt and cloud synchronization state
  const [isCompleted, setIsCompleted] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'IDLE' | 'SYNCING' | 'SYNCED' | 'OFFLINE'>('IDLE');
  const [lastCompletedRecord, setLastCompletedRecord] = useState<InspectionRecord | null>(null);
  const [lastNewFindings, setLastNewFindings] = useState<Finding[]>([]);
  const [manualCodeCopied, setManualCodeCopied] = useState(false);
  const [finalSummary, setFinalSummary] = useState<{
    score: number;
    conforming: number;
    nonConforming: number;
    notApplicable: number;
    findingsCount: number;
    completedAt: string;
  } | null>(null);

  // Load inspection record and template with multi-tier discovery (Local -> Remote Server -> URL Params)
  useEffect(() => {
    let isCancelled = false;

    const initData = async () => {
      const records = getStoredInspectionRecords();
      const templates = getStoredInspectionTemplates();

      let foundRecord: InspectionRecord | undefined;
      let foundTemplate: InspectionTemplate | undefined;

      // Tier 1: Buscar en registros guardados localmente en este navegador móvil
      if (recordIdParam) {
        foundRecord = records.find(r => r.id === recordIdParam || r.code === recordIdParam);
      }
      if (!foundRecord && codeParam) {
        const candidate = records.find(r => r.code === codeParam);
        if (candidate && candidate.status !== 'REALIZADA') {
          foundRecord = candidate;
        }
      }

      // Tier 2: Consultar al servidor central DonWeb si fue programada en la PC
      if (!foundRecord && (recordIdParam || codeParam)) {
        try {
          const remote = await fetchInspectionFromServer(recordIdParam || codeParam, tenantParam || undefined);
          if (remote) {
            foundRecord = remote;
            saveStoredInspectionRecord(remote);
          }
        } catch (e) {
          console.warn('No se pudo consultar servidor central:', e);
        }
      }

      // Tier 3: Determinar plantilla técnica (priorizando el checklist específico aprobado del activo o snapshot del servidor)
      if ((foundRecord as any)?.templateSnapshot) {
        foundTemplate = (foundRecord as any).templateSnapshot as InspectionTemplate;
      }
      if (!foundTemplate && (assetIdParam || assetCodeParam)) {
        const smartMap = getStoredSmartAssetChecklists();
        const matchedSmart =
          (assetIdParam ? smartMap[assetIdParam] : undefined) ||
          Object.values(smartMap).find(
            t => t.assetCode?.toUpperCase() === assetCodeParam.toUpperCase()
          );
        if (matchedSmart && matchedSmart.approvalStatus === 'APROBADO_VIGENTE' && matchedSmart.items.length > 0) {
          const syncedTplId = syncAssetChecklistToQrTemplateStore(matchedSmart);
          const refreshedTemplates = getStoredInspectionTemplates();
          foundTemplate = refreshedTemplates.find(t => t.id === syncedTplId);
        }
      }
      if (!foundTemplate && foundRecord) {
        foundTemplate = templates.find(
          t =>
            t.id === foundRecord!.templateId ||
            t.code === foundRecord!.templateId ||
            (foundRecord!.templateName && t.name.toLowerCase().trim() === foundRecord!.templateName.toLowerCase().trim())
        );
      }
      if (!foundTemplate && templateIdParam) {
        foundTemplate = templates.find(t => t.id === templateIdParam || t.code === templateIdParam);
      }
      if (!foundTemplate && tplNameParam) {
        foundTemplate = templates.find(t => (t.name || '').toLowerCase().trim() === tplNameParam.toLowerCase().trim()) ||
          templates.find(t => (t.name || '').toLowerCase().includes(tplNameParam.toLowerCase()));
      }
      if (!foundTemplate && foundRecord && Array.isArray(foundRecord.items) && foundRecord.items.length > 0) {
        const secMap = new Map<string, InspectionTemplate['sections'][number]>();
        foundRecord.items.forEach((it, idx) => {
          const secName = it.section || it.sectionName || 'Criterios de Inspección';
          if (!secMap.has(secName)) {
            secMap.set(secName, { name: secName, criteria: [] });
          }
          secMap.get(secName)!.criteria.push({
            id: it.criterionId || `crit-${idx + 1}`,
            section: secName,
            code: it.code || it.criterionCode || `${idx + 1}`,
            question: it.question,
            criticality: it.criticality || it.findingCriticality || 'MEDIO',
            required: true
          });
        });
        foundTemplate = {
          id: foundRecord.templateId || templateIdParam || `tpl-rec-${foundRecord.id}`,
          code: foundRecord.code || 'PLANT-INS-CUSTOM',
          name: foundRecord.templateName || tplNameParam || 'Inspección Personalizada',
          description: 'Plantilla reconstruida desde la inspección programada',
          category: foundRecord.category || 'SEGURIDAD_GENERAL',
          system: foundRecord.system || 'SST',
          defaultPeriodicity: foundRecord.periodicity || 'MENSUAL',
          iconName: 'ClipboardCheck',
          defaultResponsible: foundRecord.inspectorSst || 'Responsable SST',
          version: 'V001',
          criteriaCount: foundRecord.items.length,
          sections: Array.from(secMap.values()),
          createdAt: foundRecord.createdAt,
          updatedAt: foundRecord.updatedAt
        };
      }
      if (!foundTemplate && templates.length > 0) {
        foundTemplate = templates[0];
      }

      // Tier 4: Reconstrucción inmediata desde la URL del QR
      // Si la inspección fue recién programada en la PC o abierta desde el QR de un activo
      if (!foundRecord && (recordIdParam || codeParam || assetCodeParam)) {
        const todayIso = new Date().toISOString().substring(0, 10);
        foundRecord = {
          id: recordIdParam || `rec-ins-${Date.now()}`,
          code: codeParam || (assetCodeParam ? `INSP-${assetCodeParam}-${todayIso.substring(0, 4)}` : (recordIdParam.startsWith('INS-') ? recordIdParam : `INS-2026-${Math.floor(1000 + Math.random() * 9000)}`)),
          templateId: foundTemplate?.id || templateIdParam || 'tpl-general-01',
          templateName: foundTemplate?.name || tplNameParam || 'Inspección de Seguridad',
          category: foundTemplate?.category || 'SEGURIDAD_GENERAL',
          system: foundTemplate?.system || 'SST',
          status: 'PROGRAMADA',
          scheduledDate: dateParam || todayIso,
          areaLocation: areaParam || (assetCodeParam ? `Ubicación de Activo ${assetCodeParam}` : 'Instalaciones de la Empresa'),
          optionalAssetTag: assetCodeParam || undefined,
          assetId: assetIdParam || undefined,
          assetCode: assetCodeParam || undefined,
          tenantId: tenantParam || undefined,
          inspectorSst: inspectorParam || 'Líder SST / COPASST',
          items: [],
          totalCriteria: foundTemplate?.criteriaCount || 0,
          conformingCount: 0,
          nonConformingCount: 0,
          notApplicableCount: 0,
          complianceScore: 0,
          findingsCount: 0,
          criticalFindings: 0,
          highFindings: 0,
          mediumFindings: 0,
          lowFindings: 0,
          acpmActionsGenerated: 0,
          createdAt: dateParam || todayIso,
          updatedAt: todayIso
        };
        // Persistir en el navegador móvil para que sobreviva recargas de página
        if (foundRecord) {
          saveStoredInspectionRecord(foundRecord);
        }
      }

      if (isCancelled) return;

      if (foundRecord) {
        setRecord(foundRecord);
        setInspectorName(foundRecord.inspectorSst || inspectorParam || 'Ing. Marcela Rincón (SST)');
        const detectedRole = foundRecord.inspectorRole || foundRecord.executedByRole;
        if (detectedRole === 'Representante COPASST' || detectedRole === 'Supervisor de Área' || detectedRole === 'Inspector de Seguridad' || detectedRole === 'Líder SST') {
          setInspectorRole(detectedRole);
        } else if (foundRecord.inspectorSst?.toLowerCase().includes('copasst')) {
          setInspectorRole('Representante COPASST');
        } else if (foundRecord.inspectorSst?.toLowerCase().includes('supervisor')) {
          setInspectorRole('Supervisor de Área');
        }
        setLocationArea(foundRecord.areaLocation || areaParam || 'Instalaciones Operativas');
      } else if (inspectorParam) {
        setInspectorName(inspectorParam);
      }

      if (foundTemplate) {
        setTemplate(foundTemplate);
        if (!foundRecord && areaParam) {
          setLocationArea(areaParam);
        } else if (!foundRecord) {
          setLocationArea(foundTemplate.name + ' - Sede Principal');
        }

        // Inicializar respuestas desde los criterios de la plantilla
        const initResp: Record<string, CriterionEvaluation> = {};
        foundTemplate.sections.forEach(sec => {
          sec.criteria.forEach(c => {
            const existingItem = foundRecord?.items?.find(it => it.criterionId === c.id);
            initResp[c.id] = {
              response: existingItem?.response && existingItem.response !== 'PENDIENTE' ? existingItem.response : 'CONFORME',
              observations: existingItem?.observations || '',
              criticality: c.criticality,
              photoUrl: existingItem?.photoUrl,
              immediateAction: existingItem?.immediateAction
            };
          });
        });
        setResponses(initResp);
      }

      setLoading(false);
    };

    initData();

    return () => {
      isCancelled = true;
    };
  }, [recordIdParam, templateIdParam, codeParam, areaParam, inspectorParam, dateParam, tplNameParam]);

  // Touch canvas for digital signature
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const getPos = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
      const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
      if ('touches' in e && e.touches.length > 0) {
        return {
          x: (e.touches[0].clientX - rect.left) * scaleX,
          y: (e.touches[0].clientY - rect.top) * scaleY
        };
      }
      if ('clientX' in e) {
        return {
          x: ((e as MouseEvent).clientX - rect.left) * scaleX,
          y: ((e as MouseEvent).clientY - rect.top) * scaleY
        };
      }
      return { x: 0, y: 0 };
    };

    const startDrawing = (e: any) => {
      e.preventDefault();
      setIsSigning(true);
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    };

    const draw = (e: any) => {
      if (!isSigning) return;
      e.preventDefault();
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      setHasSignature(true);
    };

    const stopDrawing = () => {
      if (isSigning) {
        setIsSigning(false);
        try {
          const url = canvas.toDataURL('image/png');
          setSignatureDataUrl(url);
          setHasSignature(true);
        } catch (err) {
          console.error('Error al capturar dataURL de firma:', err);
        }
      }
    };

    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    window.addEventListener('mouseup', stopDrawing);

    canvas.addEventListener('touchstart', startDrawing, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    window.addEventListener('touchend', stopDrawing);

    return () => {
      canvas.removeEventListener('mousedown', startDrawing);
      canvas.removeEventListener('mousemove', draw);
      window.removeEventListener('mouseup', stopDrawing);
      canvas.removeEventListener('touchstart', startDrawing);
      canvas.removeEventListener('touchmove', draw);
      window.removeEventListener('touchend', stopDrawing);
    };
  }, [isSigning, loading]);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    setSignatureDataUrl('');
  };

  // Photo upload from mobile camera or gallery with high-speed canvas compression
  const handlePhotoUpload = async (criterionId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedDataUrl = await compressImageFile(file, 1200, 1200, 0.72);
      setResponses(prev => ({
        ...prev,
        [criterionId]: {
          ...prev[criterionId],
          photoUrl: compressedDataUrl
        }
      }));
    } catch (err) {
      console.warn('Error al comprimir foto:', err);
      // Fallback a lectura estándar
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setResponses(prev => ({
            ...prev,
            [criterionId]: {
              ...prev[criterionId],
              photoUrl: reader.result as string
            }
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = (criterionId: string) => {
    setResponses(prev => ({
      ...prev,
      [criterionId]: {
        ...prev[criterionId],
        photoUrl: undefined
      }
    }));
  };

  // Progress metrics
  const progressStats = useMemo(() => {
    if (!template) return { total: 0, answered: 0, pct: 0, nonConforming: 0 };
    const total = template.criteriaCount;
    let answered = 0;
    let nonConforming = 0;

    Object.values(responses).forEach(r => {
      if (r.response && r.response !== 'PENDIENTE') {
        answered++;
      }
      if (r.response === 'NO_CONFORME') {
        nonConforming++;
      }
    });

    const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    return { total, answered, pct, nonConforming };
  }, [template, responses]);

  // Handle save draft
  const handleSaveDraft = () => {
    if (!template) return;
    const nowIso = new Date().toISOString().substring(0, 10);
    const existingCode = record?.code || `INS-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const draftRecord: InspectionRecord = {
      id: record?.id || `rec-draft-${Date.now()}`,
      code: existingCode,
      templateId: template.id,
      templateName: template.name,
      category: template.category,
      system: template.system,
      status: 'EN_EJECUCION',
      scheduledDate: record?.scheduledDate || nowIso,
      executionDate: nowIso,
      areaLocation: locationArea,
      optionalAssetTag: assetCodeParam || record?.optionalAssetTag || undefined,
      assetId: assetIdParam || record?.assetId || undefined,
      assetCode: assetCodeParam || record?.assetCode || undefined,
      inspectorSst: inspectorName,
      items: template.sections.flatMap(sec =>
        sec.criteria.map(c => {
          const r = responses[c.id];
          return {
            criterionId: c.id,
            section: sec.name,
            sectionName: sec.name,
            code: c.code,
            criterionCode: c.code,
            question: c.question,
            response: r?.response || 'PENDIENTE',
            observations: r?.observations,
            photos: r?.photoUrl ? [r.photoUrl] : [],
            photoUrl: r?.photoUrl,
            immediateAction: r?.immediateAction,
            findingCriticality: c.criticality,
            criticality: c.criticality
          };
        })
      ),
      totalCriteria: template.criteriaCount,
      conformingCount: Object.values(responses).filter(r => r.response === 'CONFORME').length,
      nonConformingCount: Object.values(responses).filter(r => r.response === 'NO_CONFORME').length,
      notApplicableCount: Object.values(responses).filter(r => r.response === 'NO_APLICA').length,
      complianceScore: 0,
      findingsCount: Object.values(responses).filter(r => r.response === 'NO_CONFORME').length,
      criticalFindings: 0,
      highFindings: 0,
      mediumFindings: 0,
      lowFindings: 0,
      acpmActionsGenerated: 0,
      generalObservations,
      createdAt: record?.createdAt || nowIso,
      updatedAt: nowIso
    };

    saveStoredInspectionRecord(draftRecord);
    alert('✓ Avance de la inspección guardado en tu celular.');
  };

  // Handle finalize inspection
  const handleFinalize = () => {
    if (!template) return;

    if (!inspectorName.trim()) {
      alert('Por favor ingresa el nombre del inspector.');
      return;
    }

    const now = new Date();
    const nowIso = now.toISOString().substring(0, 10);
    const nowTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const nowYear = nowIso.substring(0, 4);

    let conforming = 0;
    let nonConforming = 0;
    let notApplicable = 0;
    let criticalFindings = 0;
    let highFindings = 0;
    let mediumFindings = 0;
    let lowFindings = 0;

    const newFindings: Finding[] = [];
    const isAssetInspection = !!assetCodeParam || !!assetIdParam;
    const isNewRecord = !record || record.status === 'REALIZADA' || isAssetInspection;
    const uniqueSuffix = Date.now().toString().slice(-4);

    const recordCode = isNewRecord
      ? (assetCodeParam ? `INSP-${assetCodeParam}-${nowYear}-${uniqueSuffix}` : `INS-${nowYear}-${Math.floor(1000 + Math.random() * 9000)}`)
      : (record?.code || `INS-${nowYear}-${Math.floor(1000 + Math.random() * 9000)}`);
    const recordId = isNewRecord ? `rec-ins-${Date.now()}-${uniqueSuffix}` : record.id;

    const executionItems = template.sections.flatMap(sec =>
      sec.criteria.map(c => {
        const r = responses[c.id] || { response: 'CONFORME', observations: '', criticality: c.criticality };

        const findingCode = r.response === 'NO_CONFORME' ? `HALL-${recordCode}-${c.code.replace('.', '-')}` : undefined;

        if (r.response === 'CONFORME') conforming++;
        else if (r.response === 'NO_CONFORME') {
          nonConforming++;
          if (c.criticality === 'CRITICO') criticalFindings++;
          else if (c.criticality === 'ALTO') highFindings++;
          else if (c.criticality === 'MEDIO') mediumFindings++;
          else lowFindings++;

          // Create Finding object for core state
          newFindings.push({
            id: `find-ins-${Date.now()}-${c.id}`,
            code: findingCode!,
            title: `Hallazgo en ${template.name}: ${c.question.slice(0, 80)}`,
            originModule: 'SST',
            originType: 'INSPECTION',
            originDetail: `Inspección ${recordCode} - ${template.name} (${locationArea})`,
            siteName: locationArea,
            processName: 'Inspecciones Técnicas de Seguridad',
            severity:
              c.criticality === 'CRITICO'
                ? 'CRITICA'
                : c.criticality === 'ALTO'
                  ? 'MAYOR'
                  : c.criticality === 'MEDIO'
                    ? 'MENOR'
                    : 'OBSERVACION',
            description: r.observations || `Incumplimiento detectado en criterio ${c.code}: ${c.question}`,
            reportedBy: `${inspectorName} (Inspector SST)`,
            createdAt: nowIso,
            status: 'ABIERTO',
            legalCriterion: 'Resolución 0312 de 2019 Estándar 4.1.1 / Decreto 1072 de 2015',
            photos: r.photoUrl ? [r.photoUrl] : []
          });
        } else if (r.response === 'NO_APLICA') notApplicable++;

        return {
          criterionId: c.id,
          section: sec.name,
          sectionName: sec.name,
          code: c.code,
          criterionCode: c.code,
          question: c.question,
          response: r.response,
          observations: r.observations,
          photos: r.photoUrl ? [r.photoUrl] : [],
          photoUrl: r.photoUrl,
          immediateAction: r.immediateAction,
          findingCriticality: c.criticality,
          criticality: c.criticality,
          generatedFindingId: findingCode,
          generatedAcpmCode: r.response === 'NO_CONFORME' ? `ACPM-INS-${recordCode.replace('INS-', '').replace('2026-', '')}-${c.code.replace('.', '')}` : undefined
        };
      })
    );

    const evaluable = conforming + nonConforming;
    const score = evaluable > 0 ? Math.round((conforming / evaluable) * 100) : 100;

    // Obtener imagen de firma trazada del estado o directamente del canvas
    let finalSig = signatureDataUrl;
    if (!finalSig && canvasRef.current && hasSignature) {
      try {
        finalSig = canvasRef.current.toDataURL('image/png');
      } catch (err) {
        console.error('Error exportando firma del canvas:', err);
      }
    }
    if (finalSig && !signatureDataUrl) {
      setSignatureDataUrl(finalSig);
    }

    const completedRecord: InspectionRecord = {
      id: recordId,
      code: recordCode,
      templateId: template.id,
      templateName: template.name,
      category: template.category,
      system: template.system,
      status: 'REALIZADA',
      scheduledDate: record?.scheduledDate || nowIso,
      executionDate: nowIso,
      areaLocation: locationArea,
      optionalAssetTag: assetCodeParam || record?.optionalAssetTag || undefined,
      assetId: assetIdParam || record?.assetId || undefined,
      assetCode: assetCodeParam || record?.assetCode || undefined,
      inspectorSst: inspectorName,
      inspectorRole,
      executedByRole: inspectorRole,
      executedByName: inspectorName,
      items: executionItems,
      totalCriteria: template.criteriaCount,
      conformingCount: conforming,
      nonConformingCount: nonConforming,
      notApplicableCount: notApplicable,
      complianceScore: score,
      findingsCount: nonConforming,
      criticalFindings,
      highFindings,
      mediumFindings,
      lowFindings,
      acpmActionsGenerated: criticalFindings + highFindings > 0 ? 1 : 0,
      signatures: {
        sstSigned: hasSignature || !!finalSig || !!record?.signatures?.sstSigned,
        copasstSigned: inspectorRole === 'Representante COPASST',
        supervisorSigned: inspectorRole === 'Supervisor de Área',
        sstSignatureUrl: finalSig || record?.signatures?.sstSignatureUrl || record?.signatureDataUrl || undefined,
        copasstSignatureUrl: inspectorRole === 'Representante COPASST' ? (finalSig || undefined) : undefined,
        supervisorSignatureUrl: inspectorRole === 'Supervisor de Área' ? (finalSig || undefined) : undefined,
        sstSignedAt: (hasSignature || !!finalSig) ? `${nowIso} ${nowTimeStr}` : record?.signatures?.sstSignedAt || `${nowIso} ${nowTimeStr}`,
        executedByRole: inspectorRole,
        executedByName: inspectorName
      },
      signatureDataUrl: finalSig || record?.signatures?.sstSignatureUrl || record?.signatureDataUrl || undefined,
      tenantId: tenantParam || record?.tenantId || 'default',
      generalObservations: generalObservations.trim() || undefined,
      createdAt: record?.createdAt || nowIso,
      updatedAt: new Date().toISOString()
    };

    // Save and inject findings into system
    completeInspectionAndInjectFindings(completedRecord, newFindings);

    setLastCompletedRecord(completedRecord);
    setLastNewFindings(newFindings);
    setSyncStatus('SYNCING');

    // Sincronizar inmediatamente con servidor DonWeb
    pushInspectionToServer(completedRecord, newFindings)
      .then(ok => {
        setSyncStatus(ok ? 'SYNCED' : 'OFFLINE');
      })
      .catch(() => {
        setSyncStatus('OFFLINE');
      });

    setFinalSummary({
      score,
      conforming,
      nonConforming,
      notApplicable,
      findingsCount: nonConforming,
      completedAt: `${nowIso} ${nowTimeStr}`
    });

    setIsCompleted(true);
  };

  const handleRetrySync = async () => {
    if (!lastCompletedRecord) return;
    setSyncStatus('SYNCING');
    try {
      const ok = await pushInspectionToServer(lastCompletedRecord, lastNewFindings);
      setSyncStatus(ok ? 'SYNCED' : 'OFFLINE');
      if (ok) {
        alert('✓ ¡Inspección sincronizada exitosamente con la plataforma en la nube!');
      } else {
        alert('⚠️ No se pudo conectar al servidor. Verifica que tengas conexión a internet.');
      }
    } catch {
      setSyncStatus('OFFLINE');
    }
  };

  const generateManualSyncCode = () => {
    if (!lastCompletedRecord) return '';
    try {
      const payload = {
        r: {
          id: lastCompletedRecord.id,
          c: lastCompletedRecord.code,
          t: lastCompletedRecord.templateId,
          s: lastCompletedRecord.complianceScore,
          co: lastCompletedRecord.conformingCount,
          nc: lastCompletedRecord.nonConformingCount,
          na: lastCompletedRecord.notApplicableCount,
          cf: lastCompletedRecord.criticalFindings,
          hf: lastCompletedRecord.highFindings,
          mf: lastCompletedRecord.mediumFindings,
          lf: lastCompletedRecord.lowFindings,
          ed: lastCompletedRecord.executionDate,
          ar: lastCompletedRecord.areaLocation,
          in: lastCompletedRecord.inspectorSst,
          ob: lastCompletedRecord.generalObservations,
          sg: lastCompletedRecord.signatures
        },
        f: lastNewFindings.map(f => ({
          c: f.code,
          t: f.title,
          s: f.severity,
          d: f.description,
          dt: f.createdAt
        }))
      };
      return 'AGAE-SYNC:' + btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    } catch {
      return '';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center">
        <div className="w-12 h-12 rounded-2xl border-4 border-teal-500 border-t-transparent animate-spin mb-4" />
        <h2 className="text-base font-bold">Cargando inspección en móvil...</h2>
        <p className="text-xs text-slate-400 mt-1">Conectando lista de verificación técnica de AGAE SOLUTIONS</p>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black">Inspección no encontrada</h2>
        <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
          El enlace no contiene un código de plantilla o registro válido.
        </p>
        <button
          onClick={() => (window.location.href = '/')}
          className="mt-5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs"
        >
          Volver a la Plataforma
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans pb-16">
      {/* Top Mobile Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-500 text-slate-950 font-black flex items-center justify-center text-xs shadow-md">
            AGAE
          </div>
          <div>
            <span className="text-[10px] font-black tracking-widest text-teal-400 uppercase block leading-none">
              EJECUCIÓN MÓVIL EN CAMPO
            </span>
            <span className="font-bold text-xs text-white truncate max-w-[200px] block">
              {record?.code || template.code}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveDraft}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 font-bold text-xs flex items-center gap-1.5 border border-slate-700"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Borrador</span>
        </button>
      </header>

      {/* Progress & Sticky Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 sticky top-[57px] z-30 shadow-md">
        <div className="flex items-center justify-between text-xs mb-1.5 font-bold">
          <span className="text-teal-400">
            {progressStats.answered} de {progressStats.total} criterios
          </span>
          <span className="text-slate-300">{progressStats.pct}% respondido</span>
        </div>
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-300"
            style={{ width: `${progressStats.pct}%` }}
          />
        </div>
      </div>

      {/* Main Container */}
      <main className="flex-1 max-w-xl w-full mx-auto p-4 space-y-4">
        {isCompleted && finalSummary ? (
          /* Success Receipt Screen */
          <div className="bg-slate-950 rounded-3xl p-6 border border-teal-500/40 shadow-2xl space-y-5 text-center animate-fadeIn">
            <div className="w-16 h-16 rounded-3xl bg-teal-500/20 text-teal-400 border border-teal-500/40 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase bg-teal-500/10 text-teal-400 border border-teal-500/30">
                Inspección Radicada en AGAE SOLUTIONS
              </span>
              <h2 className="text-2xl font-black text-white mt-2">
                ¡Inspección Finalizada con Éxito!
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Los resultados, evidencias fotográficas y hallazgos han sido guardados y procesados.
              </p>
            </div>

            {/* Cloud Real-Time Sync Banner */}
            <div className="text-left">
              {syncStatus === 'SYNCING' && (
                <div className="bg-slate-900 border border-teal-500/40 rounded-2xl p-4 text-xs flex items-center justify-center gap-3 text-teal-300">
                  <div className="w-4 h-4 border-2 border-teal-400 border-t-transparent rounded-full animate-spin shrink-0" />
                  <span className="font-bold">Sincronizando con la plataforma central (DonWeb Cloud)...</span>
                </div>
              )}

              {syncStatus === 'SYNCED' && (
                <div className="bg-emerald-950/60 border border-emerald-500/50 rounded-2xl p-4 space-y-1.5 shadow-lg shadow-emerald-950/40">
                  <div className="flex items-center gap-2 text-emerald-400 font-black text-xs">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>¡SINCRONIZADO EN VIVO CON LA PLATAFORMA!</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Esta inspección ya se cargó y actualizó en la pantalla del computador como <span className="font-bold text-emerald-400">REALIZADA</span>.
                  </p>
                </div>
              )}

              {syncStatus === 'OFFLINE' && (
                <div className="bg-amber-950/60 border border-amber-500/50 rounded-2xl p-4 space-y-2 shadow-lg shadow-amber-950/40">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Guardado localmente en tu celular</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Si tu teléfono tiene datos móviles o wifi, pulsa el botón para sincronizar con la nube de DonWeb:
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleRetrySync}
                      className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reintentar sincronización ahora</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const code = generateManualSyncCode();
                        if (code) {
                          navigator.clipboard.writeText(code);
                          setManualCodeCopied(true);
                          setTimeout(() => setManualCodeCopied(false), 3000);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs flex items-center gap-1.5"
                    >
                      {manualCodeCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{manualCodeCopied ? '¡Código Copiado!' : 'Copiar código de sincronización'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Score Ring / Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl p-5 border border-slate-800 flex items-center justify-around gap-2">
              <div>
                <span className="text-3xl font-black text-emerald-400 block">
                  {finalSummary.score}%
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Calificación Conforme
                </span>
              </div>
              <div className="h-10 w-px bg-slate-800" />
              <div>
                <span className="text-3xl font-black text-rose-400 block">
                  {finalSummary.nonConforming}
                </span>
                <span className="text-[10px] uppercase font-bold text-slate-400">
                  Hallazgos Detectados
                </span>
              </div>
            </div>

            {/* Breakdown */}
            <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 text-left space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Código de radicación:</span>
                <span className="font-mono font-bold text-teal-300">{record?.code}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Plantilla técnica:</span>
                <span className="font-bold text-white truncate max-w-[200px]">{template.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Ubicación verificada:</span>
                <span className="font-bold text-slate-300">{locationArea}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Inspector ejecutor:</span>
                <span className="font-bold text-slate-300">{inspectorName} ({inspectorRole})</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Fecha y hora de cierre:</span>
                <span className="font-bold text-slate-300">{finalSummary.completedAt}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Criterios cumplidos:</span>
                <span className="font-bold text-emerald-400">{finalSummary.conforming} de {template.criteriaCount}</span>
              </div>
            </div>

            {signatureDataUrl && (
              <div className="bg-slate-900 rounded-2xl p-3 border border-slate-800 text-left">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Firma Digital del Ejecutor ({inspectorRole}):
                </span>
                <img
                  src={signatureDataUrl}
                  alt="Firma del inspector"
                  className="h-14 bg-white rounded-lg p-1 mx-auto object-contain"
                />
              </div>
            )}

            {/* Activo Actualizado Receipt */}
            {(lastCompletedRecord?.assetCode || assetCodeParam) && (
              <div className="bg-teal-950/70 border border-teal-500/50 rounded-2xl p-3.5 text-left text-xs space-y-1.5 shadow-lg">
                <div className="flex items-center gap-2 font-bold text-teal-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Activo {lastCompletedRecord?.assetCode || assetCodeParam} Actualizado en Plataforma</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  ✓ Fecha de inspección actualizada al día de hoy.<br />
                  ✓ Próxima inspección programada a 30 días.<br />
                  ✓ Estado técnico sincronizado ({finalSummary.nonConforming > 0 ? 'REVISIÓN PENDIENTE POR HALLAZGOS' : 'OPERATIVO SEGURO'}).<br />
                  ✓ Registro incorporado en la Ficha Técnica e Historial de Activos.
                </p>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => (window.location.href = '/')}
                className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-teal-500/20"
              >
                Volver a la Plataforma Central
              </button>
            </div>
          </div>
        ) : (
          /* Execution Flow */
          <>
            {/* Activo Identificado por QR */}
            {(assetCodeParam || record?.assetCode || record?.optionalAssetTag) && (
              <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-teal-900/90 border border-teal-500/50 rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-3 animate-in fade-in duration-300">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/40 flex items-center justify-center font-black text-xs shrink-0 shadow-inner">
                    QR
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-black uppercase tracking-wider text-teal-400">
                        Activo Físico Escaneado
                      </span>
                      <span className="font-mono text-xs font-black text-white bg-teal-500/30 px-2 py-0.5 rounded border border-teal-500/40">
                        {assetCodeParam || record?.assetCode || record?.optionalAssetTag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5 font-medium">
                      Inspección vinculada automáticamente a la ficha del activo
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full whitespace-nowrap flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Conectado
                </span>
              </div>
            )}

            {/* Context Card */}
            <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-3">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  {template.category.replace(/_/g, ' ')}
                </span>
                <h1 className="text-base font-black text-white mt-1.5 leading-snug">
                  {template.name}
                </h1>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  {template.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-800">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Ubicación / Área
                  </label>
                  <input
                    type="text"
                    value={locationArea}
                    onChange={e => setLocationArea(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
                    placeholder="Ej: Bodega Central de Almacenamiento"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Inspector que Ejecuta
                  </label>
                  <input
                    type="text"
                    value={inspectorName}
                    onChange={e => setInspectorName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
                    placeholder="Nombre del inspector"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                    Rol / Cargo del Ejecutor
                  </label>
                  <select
                    value={inspectorRole}
                    onChange={e => setInspectorRole(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="Líder SST">Líder SST</option>
                    <option value="Representante COPASST">Representante COPASST</option>
                    <option value="Supervisor de Área">Supervisor de Área</option>
                    <option value="Inspector de Seguridad">Inspector de Seguridad</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveSectionIndex('ALL')}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${activeSectionIndex === 'ALL'
                  ? 'bg-teal-500 text-slate-950 shadow-md'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
              >
                Todas las secciones ({template.sections.length})
              </button>
              {template.sections.map((sec, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSectionIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${activeSectionIndex === idx
                    ? 'bg-teal-500 text-slate-950 shadow-md'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                >
                  {sec.name}
                </button>
              ))}
            </div>

            {/* Checklist Items */}
            <div className="space-y-4">
              {template.sections.map((sec, secIdx) => {
                if (activeSectionIndex !== 'ALL' && activeSectionIndex !== secIdx) {
                  return null;
                }

                return (
                  <div key={secIdx} className="space-y-3">
                    <div className="flex items-center gap-2 pt-2">
                      <span className="w-2 h-2 rounded-full bg-teal-400" />
                      <h3 className="font-black text-xs text-teal-300 uppercase tracking-wide">
                        {sec.name}
                      </h3>
                      <span className="text-[10px] text-slate-500 font-bold ml-auto">
                        {sec.criteria.length} criterios
                      </span>
                    </div>

                    {sec.criteria.map(crit => {
                      const curResp = responses[crit.id] || {
                        response: 'CONFORME',
                        observations: '',
                        criticality: crit.criticality
                      };

                      const isNonConforming = curResp.response === 'NO_CONFORME';

                      return (
                        <div
                          key={crit.id}
                          className={`bg-slate-950 rounded-2xl p-4 border transition-all space-y-3 ${isNonConforming
                            ? 'border-rose-500/70 shadow-lg shadow-rose-950/30'
                            : curResp.response === 'CONFORME'
                              ? 'border-slate-800 hover:border-slate-700'
                              : 'border-slate-800'
                            }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-teal-300 border border-slate-700 shrink-0">
                              {crit.code}
                            </span>
                            <div className="flex-1">
                              <h4 className="text-xs font-bold text-white leading-snug">
                                {crit.question}
                              </h4>
                              {crit.helpText && (
                                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                                  {crit.helpText}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Response Buttons */}
                          <div className="grid grid-cols-3 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setResponses(prev => ({
                                  ...prev,
                                  [crit.id]: {
                                    ...prev[crit.id],
                                    response: 'CONFORME'
                                  }
                                }));
                              }}
                              className={`py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all ${curResp.response === 'CONFORME'
                                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 ring-2 ring-emerald-400'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                                }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>CUMPLE</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setResponses(prev => ({
                                  ...prev,
                                  [crit.id]: {
                                    ...prev[crit.id],
                                    response: 'NO_CONFORME'
                                  }
                                }));
                              }}
                              className={`py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all ${curResp.response === 'NO_CONFORME'
                                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20 ring-2 ring-rose-400'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                                }`}
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>NO CUMPLE</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setResponses(prev => ({
                                  ...prev,
                                  [crit.id]: {
                                    ...prev[crit.id],
                                    response: 'NO_APLICA'
                                  }
                                }));
                              }}
                              className={`py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition-all ${curResp.response === 'NO_APLICA'
                                ? 'bg-slate-600 text-white shadow-md ring-2 ring-slate-500'
                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700'
                                }`}
                            >
                              <span>NO APLICA</span>
                            </button>
                          </div>

                          {/* Expanded Fields if NO CUMPLE */}
                          {isNonConforming && (
                            <div className="bg-rose-950/20 border border-rose-900/60 rounded-xl p-3 space-y-3 pt-3 animate-fadeIn text-xs">
                              <div>
                                <label className="font-bold text-rose-300 block mb-1 text-[11px]">
                                  Descripción del Hallazgo / Condición Insegura:
                                </label>
                                <textarea
                                  rows={2}
                                  value={curResp.observations}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setResponses(prev => ({
                                      ...prev,
                                      [crit.id]: {
                                        ...prev[crit.id],
                                        observations: val
                                      }
                                    }));
                                  }}
                                  placeholder="Describe qué se observó, pieza averiada, falta de orden..."
                                  className="w-full bg-slate-900 border border-rose-900/80 rounded-lg p-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                                />
                              </div>

                              {/* Camera Photo Upload */}
                              <div>
                                <label className="font-bold text-rose-300 block mb-1 text-[11px]">
                                  Evidencia Fotográfica (Cámara Móvil):
                                </label>

                                {curResp.photoUrl ? (
                                  <div className="flex items-center gap-3 bg-slate-900 p-2 rounded-xl border border-slate-800">
                                    <img
                                      src={curResp.photoUrl}
                                      alt="Foto de evidencia"
                                      className="w-14 h-14 object-cover rounded-lg border border-slate-700"
                                    />
                                    <div className="flex-1 min-w-0">
                                      <span className="text-[11px] font-bold text-emerald-400 block truncate">
                                        ✓ Fotografía capturada
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => removePhoto(crit.id)}
                                        className="text-[10px] text-rose-400 hover:underline flex items-center gap-1 mt-0.5"
                                      >
                                        <Trash2 className="w-3 h-3" /> Eliminar foto
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      capture="environment"
                                      id={`camera-${crit.id}`}
                                      className="hidden"
                                      onChange={e => handlePhotoUpload(crit.id, e)}
                                    />
                                    <label
                                      htmlFor={`camera-${crit.id}`}
                                      className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-teal-300 border border-dashed border-teal-500/40 flex items-center justify-center gap-2 font-bold cursor-pointer transition-all active:scale-98"
                                    >
                                      <Camera className="w-4 h-4 text-teal-400" />
                                      <span>Tomar Fotografía con la Cámara</span>
                                    </label>
                                  </div>
                                )}
                              </div>

                              {/* Immediate action */}
                              <div>
                                <label className="font-bold text-slate-400 block mb-1 text-[11px]">
                                  Acción Inmediata Aplicada (Opcional):
                                </label>
                                <input
                                  type="text"
                                  value={curResp.immediateAction || ''}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setResponses(prev => ({
                                      ...prev,
                                      [crit.id]: {
                                        ...prev[crit.id],
                                        immediateAction: val
                                      }
                                    }));
                                  }}
                                  placeholder="Ej: Se retiró del servicio provisionalmente"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* General Observations & Digital Signature Card */}
            <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Observaciones Generales de la Inspección
                </label>
                <textarea
                  rows={2}
                  value={generalObservations}
                  onChange={e => setGeneralObservations(e.target.value)}
                  placeholder="Conclusiones del recorrido en planta, recomendaciones generales..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white"
                />
              </div>

              {/* Signature Canvas */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <PenTool className="w-3.5 h-3.5 text-teal-400" />
                    Firma Digital de quien ejecutó ({inspectorRole})
                  </label>
                  {hasSignature && (
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="text-[10px] text-rose-400 font-bold hover:underline flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Limpiar
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-xl border-2 border-slate-700 overflow-hidden relative touch-none">
                  <canvas
                    ref={canvasRef}
                    width={360}
                    height={120}
                    className="w-full h-28 bg-white cursor-crosshair block"
                  />
                  {!hasSignature && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-[11px] font-medium">
                      Firma aquí con el dedo en tu pantalla táctil
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleFinalize}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-400 hover:from-teal-400 hover:to-emerald-300 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-teal-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Finalizar y Radicar Inspección</span>
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function MobileInspectionExecutorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
          <span>Iniciando módulo móvil de inspección...</span>
        </div>
      }
    >
      <MobileInspectionExecutorContent />
    </Suspense>
  );
}
