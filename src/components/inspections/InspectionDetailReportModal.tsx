// src/components/inspections/InspectionDetailReportModal.tsx
// Modal de Informe y Detalle Técnico de Inspección con Registro Fotográfico de Campo
// AGAE SOLUTIONS

'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  Printer,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  MapPin,
  User,
  ShieldCheck,
  Building2,
  Camera,
  Share2,
  Clock,
  ArrowRight,
  Eye,
  Download,
  Maximize2,
  Check,
  Sparkles
} from 'lucide-react';
import { InspectionRecord, InspectionExecutionItem, ChecklistResponse, INSPECTION_CATEGORIES_CONFIG } from '@/types/inspections';
import { Finding } from '@/types';
import { CORE_STATE_STORAGE_KEY } from '@/lib/inspections-storage';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import { CompanyDocumentHeader } from '@/components/common/CompanyDocumentHeader';
import { useApp } from '@/lib/store';

interface InspectionDetailReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: InspectionRecord | null;
  onNavigateToAcpm?: (acpmCode: string, item?: InspectionExecutionItem, record?: InspectionRecord) => void;
  findings?: Finding[];
}

interface PhotoViewerData {
  url: string;
  title: string;
  description?: string;
  status?: ChecklistResponse;
  itemCode?: string;
}

export const InspectionDetailReportModal: React.FC<InspectionDetailReportModalProps> = ({
  isOpen,
  onClose,
  record,
  onNavigateToAcpm,
  findings: propFindings
}) => {
  const { organization, showNotification } = useApp();
  const [selectedPhotoForViewer, setSelectedPhotoForViewer] = useState<PhotoViewerData | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Fallback findings from localStorage if not passed via props
  const effectiveFindings = useMemo<Finding[]>(() => {
    if (propFindings && propFindings.length > 0) return propFindings;
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(CORE_STATE_STORAGE_KEY);
      if (!raw) return [];
      const core = JSON.parse(raw);
      return Array.isArray(core.findings) ? core.findings : [];
    } catch {
      return [];
    }
  }, [propFindings]);

  // Helper to extract photos for a specific item
  const getItemPhotos = (item: InspectionExecutionItem): string[] => {
    const photos: string[] = [];
    if (item.photoUrl && typeof item.photoUrl === 'string' && item.photoUrl.trim()) {
      photos.push(item.photoUrl);
    }
    if (Array.isArray(item.photos)) {
      item.photos.forEach(p => {
        if (p && typeof p === 'string' && p.trim() && !photos.includes(p)) {
          photos.push(p);
        }
      });
    }

    // Secondary lookup in findings related to this inspection code & criterion
    if (record) {
      const matchingFindings = effectiveFindings.filter(
        f =>
          (f.code?.includes(record.code) || f.originDetail?.includes(record.code)) &&
          (f.code?.endsWith(item.code.replace('.', '-')) ||
           f.description?.includes(item.code) ||
           (item.question && f.title?.includes(item.question.slice(0, 30))))
      );

      matchingFindings.forEach(f => {
        if (Array.isArray(f.photos)) {
          f.photos.forEach(p => {
            if (p && typeof p === 'string' && p.trim() && !photos.includes(p)) {
              photos.push(p);
            }
          });
        }
      });
    }

    return photos;
  };

  // Compile all photos across all items for the dedicated dossier
  const allInspectionPhotos = useMemo(() => {
    if (!record || !record.items) return [];
    const list: {
      photo: string;
      itemCode: string;
      question: string;
      response: ChecklistResponse;
      observations?: string;
      immediateAction?: string;
      section?: string;
    }[] = [];

    record.items.forEach(item => {
      const photos = getItemPhotos(item);
      photos.forEach(photo => {
        list.push({
          photo,
          itemCode: item.code,
          question: item.question,
          response: item.response,
          observations: item.observations,
          immediateAction: item.immediateAction,
          section: item.section || item.sectionName
        });
      });
    });

    return list;
  }, [record, effectiveFindings]);

  if (!isOpen || !record) return null;

  const activeSignatureImg =
    record.signatures?.sstSignatureUrl ||
    record.signatureDataUrl ||
    (record as any)?.sstSignatureUrl ||
    record.signatures?.copasstSignatureUrl ||
    record.signatures?.supervisorSignatureUrl;

  const isSigned =
    !!activeSignatureImg ||
    !!record.signatures?.sstSigned ||
    !!record.signatures?.copasstSigned ||
    !!record.signatures?.supervisorSigned ||
    record.status === 'REALIZADA' ||
    (record.status as string) === 'EJECUTADA_CONFORME';

  const signedDateDisplay =
    record.signatures?.sstSignedAt ||
    record.signatures?.copasstSignedAt ||
    record.signatures?.supervisorSignedAt ||
    record.executionDate ||
    record.scheduledDate;

  // Resolve single executor role and name
  const inspectorRoleDisplay = (() => {
    if (record.executedByRole) return record.executedByRole;
    if (record.signatures?.executedByRole) return record.signatures.executedByRole;
    if (record.inspectorRole) return record.inspectorRole;

    // Intelligent role inference
    if (record.signatures?.copasstSignatureUrl || (record.signatures?.copasstSigned && !record.signatures?.sstSigned)) {
      return 'Representante COPASST';
    }
    if (record.signatures?.supervisorSignatureUrl || (record.signatures?.supervisorSigned && !record.signatures?.sstSigned)) {
      return 'Supervisor de Área';
    }
    if (record.inspectorCopasst && !record.inspectorSst) {
      return 'Representante COPASST';
    }
    if (record.inspectorSupervisor && !record.inspectorSst) {
      return 'Supervisor de Área';
    }
    return 'Líder SST / Inspector';
  })();

  const inspectorNameDisplay = (() => {
    if (record.executedByName) return record.executedByName;
    if (record.signatures?.executedByName) return record.signatures.executedByName;
    if (inspectorRoleDisplay.toLowerCase().includes('copasst') && record.inspectorCopasst) {
      return record.inspectorCopasst;
    }
    if (inspectorRoleDisplay.toLowerCase().includes('supervisor') && record.inspectorSupervisor) {
      return record.inspectorSupervisor;
    }
    return record.inspectorSst || record.inspectorCopasst || record.inspectorSupervisor || 'Inspector Responsable';
  })();

  const handleDownloadPdf = async () => {
    if (!record || isGeneratingPdf) return;
    setIsGeneratingPdf(true);

    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
      ]);

      const doc = new jsPDF({ unit: 'mm', format: 'letter' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;
      const contentWidth = pageWidth - margin * 2;
      const bottomSafeY = pageHeight - 18;

      const loadImageForPdf = (src?: string | null): Promise<{ data: string; format: 'PNG' | 'JPEG'; ratio: number } | null> =>
        new Promise(resolve => {
          if (typeof window === 'undefined' || !src) return resolve(null);
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            try {
              const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1);
              const maxDim = 600;
              const w = img.naturalWidth > maxDim ? maxDim : img.naturalWidth || 200;
              const h = Math.max(1, Math.round(w / ratio));
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
              }
              resolve({ data: canvas.toDataURL('image/jpeg', 0.92), format: 'JPEG', ratio });
            } catch {
              resolve(null);
            }
          };
          img.onerror = () => resolve(null);
          img.src = src;
        });

      const cleanNitKey = (organization?.nit || '').replace(/[^0-9a-zA-Z]/g, '');
      const digitsOnly = (organization?.nit || '').split('-')[0].replace(/\D+/g, '');
      const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
      const orgLogoSrc =
        (organization?.logoUrl && !organization.logoUrl.includes('/logo-starking') ? organization.logoUrl : '') ||
        (typeof window !== 'undefined'
          ? (cleanNitKey ? localStorage.getItem(`agae_company_logo_${cleanNitKey}`) : null) ||
            (normalized9 ? localStorage.getItem(`agae_company_logo_${normalized9}`) : null) ||
            localStorage.getItem('agae_company_logo') ||
            organization?.logoUrl ||
            ''
          : '');

      const [logoImg, sigImg] = await Promise.all([
        loadImageForPdf(orgLogoSrc),
        loadImageForPdf(activeSignatureImg)
      ]);

      // 1. ENCABEZADO OFICIAL (Página 1, perfectamente ubicado desde y = 12mm)
      let y = 12;
      const headerH = 26;
      const leftW = 36;
      const rightW = 46;
      const centerW = contentWidth - leftW - rightW;

      doc.setDrawColor(13, 148, 136);
      doc.setLineWidth(0.45);
      doc.rect(margin, y, contentWidth, headerH);
      doc.line(margin + leftW, y, margin + leftW, y + headerH);
      doc.line(margin + leftW + centerW, y, margin + leftW + centerW, y + headerH);

      // Celda izquierda: Logo + NIT
      if (logoImg) {
        const maxLogoW = leftW - 8;
        const maxLogoH = 14;
        let drawW = maxLogoW;
        let drawH = drawW / logoImg.ratio;
        if (drawH > maxLogoH) {
          drawH = maxLogoH;
          drawW = drawH * logoImg.ratio;
        }
        doc.addImage(
          logoImg.data,
          logoImg.format,
          margin + (leftW - drawW) / 2,
          y + 2.5 + (maxLogoH - drawH) / 2,
          drawW,
          drawH
        );
      } else {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        const initials = (organization?.name || 'EMP').slice(0, 3).toUpperCase();
        doc.text(initials, margin + leftW / 2, y + 11, { align: 'center' });
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(51, 65, 85);
      doc.text((organization?.name || 'EMPRESA').slice(0, 22).toUpperCase(), margin + leftW / 2, y + 20, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(100, 116, 139);
      doc.text(`NIT: ${organization?.nit || 'N/A'}`, margin + leftW / 2, y + 23.8, { align: 'center' });

      // Celda centro: Título oficial
      const centerX = margin + leftW + centerW / 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(15, 118, 110);
      doc.text('SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)', centerX, y + 6.5, {
        align: 'center',
        maxWidth: centerW - 6
      });
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      const titleLines = doc.splitTextToSize((record.templateName || 'INSPECCIÓN TÉCNICA').toUpperCase(), centerW - 8);
      doc.text(titleLines.slice(0, 2), centerX, y + 13.5, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      doc.text('ACTA E INFORME OFICIAL DE INSPECCIÓN TÉCNICA', centerX, y + 23, { align: 'center' });

      // Celda derecha: Control documental
      const rightX = margin + leftW + centerW + 3;
      const metaRows = [
        ['Código:', record.code],
        ['Versión:', 'V001'],
        ['Fecha:', record.executionDate || record.scheduledDate || 'N/A'],
        ['Estado:', record.status]
      ];
      metaRows.forEach(([k, v], idx) => {
        const rowY = y + 5.5 + idx * 5.2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(71, 85, 105);
        doc.text(k, rightX, rowY);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(String(v || '').slice(0, 20), margin + contentWidth - 2.5, rowY, { align: 'right' });
      });

      y += headerH + 5;

      // 2. TARJETA DE METADATOS DE LA INSPECCIÓN
      const metaBoxH = 14;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.roundedRect(margin, y, contentWidth, metaBoxH, 2, 2, 'FD');

      const colW = contentWidth / 4;
      const metaCols = [
        { label: 'Ubicación / Área', value: record.areaLocation || 'Sede Principal' },
        { label: 'Fecha Ejecución', value: record.executionDate || record.scheduledDate || 'N/A' },
        { label: 'Inspector Responsable', value: inspectorNameDisplay },
        { label: 'COPASST / Vigía', value: record.inspectorCopasst || 'No asignado' }
      ];
      metaCols.forEach((col, i) => {
        const cx = margin + i * colW + 3;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text(col.label, cx, y + 4.8);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(15, 23, 42);
        const valText = doc.splitTextToSize(col.value, colW - 5)[0] || col.value;
        doc.text(valText, cx, y + 10.2);
      });

      y += metaBoxH + 5;

      // 3. TARJETAS DE RESULTADOS (3 columnas)
      const kpiGap = 4;
      const kpiW = (contentWidth - kpiGap * 2) / 3;
      const kpiH = 20;
      const kpiCards = [
        {
          title: 'Porcentaje de Conformidad',
          value: `${record.complianceScore}%`,
          sub: `${record.conformingCount} de ${record.totalCriteria} criterios conformes`,
          bg: [240, 253, 250] as [number, number, number],
          border: [153, 246, 228] as [number, number, number],
          accent: [15, 118, 110] as [number, number, number]
        },
        {
          title: 'Hallazgos Identificados',
          value: `${record.findingsCount}`,
          sub: `${record.criticalFindings} Críticos · ${record.highFindings} Altos · ${record.mediumFindings} Medios`,
          bg: [255, 251, 235] as [number, number, number],
          border: [253, 230, 138] as [number, number, number],
          accent: [180, 83, 9] as [number, number, number]
        },
        {
          title: 'Acciones en ACPM',
          value: `${record.acpmActionsGenerated}`,
          sub: 'Planes de acción vinculados',
          bg: [250, 245, 255] as [number, number, number],
          border: [233, 213, 255] as [number, number, number],
          accent: [126, 34, 206] as [number, number, number]
        }
      ];

      kpiCards.forEach((card, i) => {
        const kx = margin + i * (kpiW + kpiGap);
        doc.setFillColor(...card.bg);
        doc.setDrawColor(...card.border);
        doc.setLineWidth(0.35);
        doc.roundedRect(kx, y, kpiW, kpiH, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(...card.accent);
        doc.text(card.title, kx + 3.5, y + 5.2);

        doc.setFontSize(15);
        doc.setTextColor(15, 23, 42);
        doc.text(card.value, kx + 3.5, y + 12.8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(71, 85, 105);
        doc.text(card.sub, kx + 3.5, y + 17.5, { maxWidth: kpiW - 6 });
      });

      y += kpiH + 5;

      // 4. OBSERVACIONES GENERALES DEL INSPECTOR (si existen)
      if (record.generalObservations && record.generalObservations.trim()) {
        const obsLines = doc.splitTextToSize(record.generalObservations.trim(), contentWidth - 8);
        const obsH = Math.max(12, 7 + obsLines.length * 3.8);
        if (y + obsH > bottomSafeY) {
          doc.addPage();
          y = 16;
        }
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(margin, y, contentWidth, obsH, 2, 2, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        doc.text('Observaciones Generales del Inspector:', margin + 4, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text(obsLines, margin + 4, y + 9.2);
        y += obsH + 5;
      }

      // 5. TABLA DE CRITERIOS EVALUADOS (Paginación automática limpia sin cortar filas)
      if (record.items && record.items.length > 0) {
        if (y + 22 > bottomSafeY) {
          doc.addPage();
          y = 16;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(`Criterios Evaluados (${record.items.length} registrados)`, margin, y + 3);
        y += 5;

        const tableBody = record.items.map(item => {
          const detailParts: string[] = [];
          if (item.observations) detailParts.push(`Hallazgo: ${item.observations}`);
          if (item.immediateAction) detailParts.push(`Acción Inmediata: ${item.immediateAction}`);
          if (item.generatedAcpmCode) detailParts.push(`ACPM: ${item.generatedAcpmCode}`);
          return [
            item.code,
            item.question,
            item.response === 'NO_CONFORME' ? 'NO CONFORME' : item.response === 'NO_APLICA' ? 'N/A' : 'CONFORME',
            detailParts.length > 0 ? detailParts.join('\n') : 'Sin novedades'
          ];
        });

        autoTable(doc, {
          startY: y,
          margin: { top: 16, left: margin, right: margin, bottom: 20 },
          head: [['Código', 'Criterio / Aspecto Evaluado', 'Estado', 'Hallazgo / Acción Inmediata']],
          body: tableBody,
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: {
            fontSize: 7.2,
            cellPadding: 2.3,
            textColor: [30, 41, 59],
            lineColor: [226, 232, 240],
            lineWidth: 0.25,
            valign: 'middle'
          },
          headStyles: {
            fillColor: [15, 107, 92],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5
          },
          columnStyles: {
            0: { cellWidth: 16, fontStyle: 'bold', halign: 'center' },
            1: { cellWidth: 78 },
            2: { cellWidth: 26, halign: 'center', fontStyle: 'bold' },
            3: { cellWidth: contentWidth - 16 - 78 - 26 }
          },
          didParseCell: (hookData) => {
            if (hookData.section === 'body' && hookData.column.index === 2) {
              const txt = String(hookData.cell.raw || '');
              if (txt === 'NO CONFORME') {
                hookData.cell.styles.textColor = [190, 18, 60];
                hookData.cell.styles.fillColor = [255, 241, 242];
              } else if (txt === 'CONFORME') {
                hookData.cell.styles.textColor = [4, 120, 87];
                hookData.cell.styles.fillColor = [236, 253, 245];
              } else {
                hookData.cell.styles.textColor = [71, 85, 105];
                hookData.cell.styles.fillColor = [248, 250, 252];
              }
            }
          }
        });

        y = ((doc as any).lastAutoTable?.finalY || y + 20) + 6;
      }

      // 6. REGISTRO FOTOGRÁFICO DE CAMPO (si hay fotografías, ubicadas en grilla de 2 columnas sin cortes entre páginas)
      if (allInspectionPhotos.length > 0) {
        if (y + 20 > bottomSafeY) {
          doc.addPage();
          y = 16;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(`Registro Fotográfico y Evidencias de Campo (${allInspectionPhotos.length})`, margin, y + 3);
        y += 7;

        const loadedPhotos = await Promise.all(
          allInspectionPhotos.map(async p => ({
            ...p,
            img: await loadImageForPdf(p.photo)
          }))
        );

        const photoGap = 5;
        const cardW = (contentWidth - photoGap) / 2;
        const imgBoxH = 44;
        const cardH = imgBoxH + 22;

        for (let i = 0; i < loadedPhotos.length; i += 2) {
          if (y + cardH > bottomSafeY) {
            doc.addPage();
            y = 16;
          }

          const rowItems = loadedPhotos.slice(i, i + 2);
          rowItems.forEach((pItem, colIdx) => {
            const cx = margin + colIdx * (cardW + photoGap);
            doc.setDrawColor(203, 213, 225);
            doc.setFillColor(255, 255, 255);
            doc.roundedRect(cx, y, cardW, cardH, 2, 2, 'FD');

            if (pItem.img) {
              let drawW = cardW - 4;
              let drawH = drawW / pItem.img.ratio;
              if (drawH > imgBoxH - 3) {
                drawH = imgBoxH - 3;
                drawW = drawH * pItem.img.ratio;
              }
              doc.addImage(
                pItem.img.data,
                pItem.img.format,
                cx + (cardW - drawW) / 2,
                y + 2 + (imgBoxH - 3 - drawH) / 2,
                drawW,
                drawH
              );
            }

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(15, 118, 110);
            doc.text(`${pItem.itemCode} • ${pItem.response}`, cx + 3, y + imgBoxH + 3.5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.8);
            doc.setTextColor(51, 65, 85);
            const caption = pItem.observations || pItem.question;
            const capLines = doc.splitTextToSize(caption, cardW - 6).slice(0, 3);
            doc.text(capLines, cx + 3, y + imgBoxH + 7.8);
          });

          y += cardH + 5;
        }
      }

      // 7. BLOQUE DE FIRMA DIGITAL ÚNICA (nunca se parte entre dos páginas)
      const sigBlockH = 44;
      if (y + sigBlockH > bottomSafeY) {
        doc.addPage();
        y = 20;
      }

      const sigBoxW = 92;
      const sigBoxX = (pageWidth - sigBoxW) / 2;
      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(sigBoxX, y, sigBoxW, 20, 2, 2, 'FD');

      if (sigImg) {
        let sW = sigBoxW - 10;
        let sH = sW / sigImg.ratio;
        if (sH > 16) {
          sH = 16;
          sW = sH * sigImg.ratio;
        }
        doc.addImage(sigImg.data, sigImg.format, sigBoxX + (sigBoxW - sW) / 2, y + (20 - sH) / 2, sW, sH);
      } else if (isSigned) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(15, 118, 110);
        doc.text('FIRMA DIGITAL CERTIFICADA', pageWidth / 2, y + 9.5, { align: 'center' });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.setTextColor(100, 116, 139);
        doc.text('Dispositivo Verificado', pageWidth / 2, y + 14.5, { align: 'center' });
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text('Sin firma registrada', pageWidth / 2, y + 11, { align: 'center' });
      }

      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.5);
      doc.line(sigBoxX, y + 22, sigBoxX + sigBoxW, y + 22);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(inspectorNameDisplay, pageWidth / 2, y + 27, { align: 'center' });

      doc.setFontSize(7.5);
      doc.setTextColor(15, 118, 110);
      doc.text(inspectorRoleDisplay, pageWidth / 2, y + 31.5, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(71, 85, 105);
      const signedAtLine = signedDateDisplay
        ? `Inspección ejecutada y firmada digitalmente • ${signedDateDisplay.replace('T', ' ').slice(0, 16)}`
        : 'Inspección ejecutada y firmada digitalmente';
      doc.text(signedAtLine, pageWidth / 2, y + 36, { align: 'center' });
      doc.setFontSize(6);
      doc.setTextColor(100, 116, 139);
      doc.text('Firma única válida ante MinTrabajo • Conforme a Res. 0312/2019 y Dec. 1072/2015', pageWidth / 2, y + 40, {
        align: 'center'
      });

      // 8. PIE DE PÁGINA UNIFORME EN TODAS LAS HOJAS
      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `${organization?.name || 'Empresa'} • NIT: ${organization?.nit || 'N/A'} • ${record.code} • SG-SST`,
          margin,
          pageHeight - 8.5
        );
        doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 8.5, { align: 'right' });
      }

      const safeCode = (record.code || 'inspeccion').replace(/[^a-zA-Z0-9_-]/g, '_');
      doc.save(`Informe_Inspeccion_${safeCode}.pdf`);
      showNotification?.(`✓ PDF ${safeCode} descargado correctamente (${totalPages} página${totalPages > 1 ? 's' : ''})`, 'success');
    } catch (error) {
      console.error('Error generando PDF de inspección:', error);
      showNotification?.('No se pudo generar el PDF de la inspección. Intente nuevamente.', 'warning');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadPhoto = (photoUrl: string, fileName = 'evidencia-inspeccion.jpg') => {
    try {
      const a = document.createElement('a');
      a.href = photoUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      window.open(photoUrl, '_blank');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in print:p-0 print:m-0 print:bg-white print:static print:overflow-visible">
      <div
        id="printable-isolated-document"
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto print:max-h-none print:shadow-none print:border-none print:p-0 print:w-full print:m-0 print:overflow-visible print:bg-white"
      >
        {/* Encabezado Oficial Impreso con Membrete Institucional de la Empresa */}
        <CompanyDocumentHeader
          title={record.templateName}
          documentType="ACTA E INFORME OFICIAL DE INSPECCIÓN TÉCNICA"
          subtitle="SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)"
          code={record.code}
          version="V001"
          date={record.executionDate || record.scheduledDate}
          status={record.status}
          location={record.areaLocation}
          variant="print-only"
        />

        {/* Header en Pantalla (Interactivo) */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 print:hidden">
          <div className="flex items-center gap-4">
            <CompanyDocumentLogo showCompanyName={false} align="left" size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                  {record.code}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {record.status}
                </span>
                <span className="text-[11px] font-bold text-slate-600 hidden sm:inline">
                  • {organization.name}
                </span>
                {allInspectionPhotos.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1">
                    <Camera className="w-3 h-3 text-teal-600" />
                    <span>{allInspectionPhotos.length} foto{allInspectionPhotos.length > 1 ? 's' : ''}</span>
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                {record.templateName}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="px-3.5 py-1.5 rounded-xl border border-teal-600 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              title="Descargar informe oficial en PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'Generando PDF...' : 'Descargar PDF'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-xs text-slate-700 print:overflow-visible print:p-2">
          
          {/* Metadata Card */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/90 print:bg-slate-50/50 print:border-slate-300">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 block">Ubicación / Área</span>
              <p className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{record.areaLocation}</span>
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 block">Fecha Ejecución</span>
              <p className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{record.executionDate || record.scheduledDate}</span>
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 block">Inspector SST</span>
              <p className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                <User className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{record.inspectorSst}</span>
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-slate-400 block">COPASST / Vigía</span>
              <p className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{record.inspectorCopasst || 'No asignado'}</span>
              </p>
            </div>
          </div>

          {/* Results Summary & Gauge */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:grid-cols-3">
            {/* Score */}
            <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 flex items-center justify-between print:border-slate-300">
              <div>
                <span className="text-[11px] font-bold text-teal-800 block">Porcentaje de Conformidad</span>
                <span className="text-3xl font-black text-teal-900 leading-none">
                  {record.complianceScore}%
                </span>
                <span className="text-[10px] text-teal-700 font-semibold block mt-1">
                  {record.conformingCount} de {record.totalCriteria} criterios conformes
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-xs print:bg-teal-700">
                <CheckCircle2 className="w-7 h-7" />
              </div>
            </div>

            {/* Hallazgos */}
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex items-center justify-between print:border-slate-300">
              <div>
                <span className="text-[11px] font-bold text-amber-900 block">Hallazgos Identificados</span>
                <span className="text-3xl font-black text-amber-950 leading-none">
                  {record.findingsCount}
                </span>
                <div className="flex items-center gap-2 mt-1 text-[10px] font-bold">
                  <span className="text-rose-600">{record.criticalFindings} Críticos</span>
                  <span className="text-orange-600">{record.highFindings} Altos</span>
                  <span className="text-amber-700">{record.mediumFindings} Medios</span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-xs print:bg-amber-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>

            {/* Acciones ACPM */}
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 flex items-center justify-between print:border-slate-300">
              <div>
                <span className="text-[11px] font-bold text-purple-900 block">Acciones en ACPM</span>
                <span className="text-3xl font-black text-purple-950 leading-none">
                  {record.acpmActionsGenerated}
                </span>
                <span className="text-[10px] text-purple-700 font-semibold block mt-1">
                  Planes de acción vinculados
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-xs print:bg-purple-700">
                <FileText className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Observations */}
          {record.generalObservations && (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1 print:border-slate-300">
              <span className="font-bold text-slate-800 block text-xs">Observaciones Generales del Inspector:</span>
              <p className="text-[11px] text-slate-600">{record.generalObservations}</p>
            </div>
          )}

          {/* DEDICATED SECTION: Registro Fotográfico y Dossier de Campo */}
          {allInspectionPhotos.length > 0 && (
            <div className="space-y-3 pt-2 print:break-inside-avoid print:page-break-inside-avoid">
              <div className="flex items-center justify-between border-b pb-2 border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-teal-100 text-teal-800">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2">
                      <span>Registro Fotográfico y Evidencias de Campo</span>
                      <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {allInspectionPhotos.length} fotografía{allInspectionPhotos.length > 1 ? 's' : ''}
                      </span>
                    </h4>
                    <p className="text-[10px] text-slate-500">
                      Evidencias visuales capturadas durante la inspección en {record.areaLocation}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 print:hidden">
                  Clic sobre la imagen para ver en alta resolución
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 print:grid-cols-2 print:gap-4">
                {allInspectionPhotos.map((item, pIndex) => (
                  <div
                    key={pIndex}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col print:break-inside-avoid print:page-break-inside-avoid print:border-slate-300"
                  >
                    <div
                      onClick={() => setSelectedPhotoForViewer({
                        url: item.photo,
                        title: `${record.code} • Criterio ${item.itemCode}`,
                        description: item.observations || item.question,
                        status: item.response,
                        itemCode: item.itemCode
                      })}
                      className="relative aspect-4/3 bg-slate-100 cursor-pointer overflow-hidden group print:aspect-video"
                    >
                      <img
                        src={item.photo}
                        alt={`Evidencia ${item.itemCode}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 print:object-contain print:bg-white"
                      />
                      
                      <div className="absolute top-2 left-2 flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/75 text-white backdrop-blur-xs shadow-xs">
                          {item.itemCode}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs ${
                            item.response === 'NO_CONFORME'
                              ? 'bg-rose-600 text-white'
                              : item.response === 'CONFORME'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-700 text-white'
                          }`}
                        >
                          {item.response}
                        </span>
                      </div>

                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold text-xs gap-1.5 print:hidden">
                        <Eye className="w-4 h-4" />
                        <span>Ver en detalle</span>
                      </div>
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-between text-[11px] bg-slate-50/60">
                      <div>
                        <p className="font-bold text-slate-800 line-clamp-2 leading-tight">
                          {item.question}
                        </p>
                        {item.observations && (
                          <div className="text-slate-600 mt-1.5 text-[10px] bg-white p-2 rounded-lg border border-slate-200/80">
                            <strong className="text-rose-700 font-bold">Hallazgo:</strong> {item.observations}
                          </div>
                        )}
                        {item.immediateAction && (
                          <div className="text-teal-800 mt-1 text-[10px] bg-teal-50/80 p-2 rounded-lg border border-teal-200">
                            <strong className="text-teal-900 font-bold">Acción Inmediata:</strong> {item.immediateAction}
                          </div>
                        )}
                      </div>
                      
                      <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[9px] text-slate-400">
                        <span className="flex items-center gap-1 font-medium">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {record.executionDate || record.scheduledDate}
                        </span>
                        <span className="truncate max-w-[120px] font-medium text-slate-500">
                          {record.inspectorSst}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Criteria Evaluated */}
          {record.items && record.items.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-xs border-b pb-2 flex items-center justify-between border-slate-200">
                <span>Criterios con Observaciones o No Conformes</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  Total registrados: {record.items.length}
                </span>
              </h4>

              <div className="space-y-3">
                {record.items.map((item, idx) => {
                  const itemPhotos = getItemPhotos(item);

                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border transition-all print:break-inside-avoid print:page-break-inside-avoid ${
                        item.response === 'NO_CONFORME'
                          ? 'bg-rose-50/30 border-rose-200 print:bg-rose-50/20'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200">
                            {item.code}
                          </span>
                          <span className="font-bold text-xs text-slate-800">{item.question}</span>
                        </div>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            item.response === 'CONFORME'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : item.response === 'NO_CONFORME'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {item.response}
                        </span>
                      </div>

                      {item.observations && (
                        <p className="text-[11px] text-slate-600 mt-2 bg-white/90 p-2.5 rounded-lg border border-slate-200">
                          <span className="font-semibold text-slate-800">Hallazgo:</span> {item.observations}
                        </p>
                      )}

                      {item.immediateAction && (
                        <p className="text-[11px] text-teal-800 mt-1.5 bg-teal-50/70 p-2 rounded-lg border border-teal-200">
                          <span className="font-semibold text-teal-900">Acción Inmediata:</span> {item.immediateAction}
                        </p>
                      )}

                      {/* IN-LINE EVIDENCE PHOTOS FOR THIS CRITERION */}
                      {itemPhotos.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-slate-100 print:border-slate-200">
                          <div className="flex items-center gap-1.5 mb-2 text-[10px] font-bold text-slate-700">
                            <Camera className="w-3.5 h-3.5 text-teal-600" />
                            <span>Evidencia Fotográfica de Campo ({itemPhotos.length})</span>
                            <span className="text-[9px] text-slate-400 font-normal print:hidden">
                              (Clic para ampliar)
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2.5">
                            {itemPhotos.map((photo, pIdx) => (
                              <div
                                key={pIdx}
                                onClick={() => setSelectedPhotoForViewer({
                                  url: photo,
                                  title: `${record.code} • Criterio ${item.code}`,
                                  description: item.observations || item.question,
                                  status: item.response,
                                  itemCode: item.code
                                })}
                                className="group relative cursor-pointer rounded-xl overflow-hidden border border-slate-200 shadow-2xs hover:shadow-md hover:border-teal-400 transition-all bg-slate-100 print:border-slate-300"
                              >
                                <img
                                  src={photo}
                                  alt={`Evidencia ${item.code} foto #${pIdx + 1}`}
                                  className="w-24 h-24 sm:w-28 sm:h-28 object-cover group-hover:scale-105 transition-transform duration-200 print:w-36 print:h-36 print:object-contain"
                                />
                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white print:hidden">
                                  <Eye className="w-4 h-4" />
                                </div>
                                <span className="absolute bottom-1 right-1 bg-black/60 text-[9px] text-white px-1.5 py-0.5 rounded font-mono font-bold print:hidden">
                                  #{pIdx + 1}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {item.generatedAcpmCode ? (
                        <div className="mt-2.5 flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-100">
                          <span className="text-purple-700 font-semibold flex items-center gap-1">
                            Acción generada en Matriz ACPM: <strong className="font-mono">{item.generatedAcpmCode}</strong>
                          </span>
                          {onNavigateToAcpm && (
                            <button
                              onClick={() => onNavigateToAcpm(item.generatedAcpmCode!, item, record)}
                              className="text-purple-700 hover:text-purple-900 font-bold underline flex items-center gap-1 print:hidden"
                            >
                              <span>Ver en ACPM</span>
                              <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      ) : item.response === 'NO_CONFORME' ? (
                        <div className="mt-2.5 flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-100">
                          <span className="text-slate-500 font-medium">
                            Condición no conforme registrada
                          </span>
                          {onNavigateToAcpm && (
                            <button
                              onClick={() => {
                                const newCode = `ACPM-INS-${record.code.replace('INS-', '').replace('2026-', '')}-${item.code.replace('.', '')}`;
                                item.generatedAcpmCode = newCode;
                                onNavigateToAcpm(newCode, item, record);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold flex items-center gap-1 border border-purple-200 transition-colors print:hidden"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Generar y Ver en ACPM</span>
                              <ArrowRight className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Signatures Block - Firma única del ejecutor (Líder SST, COPASST o Supervisor) */}
          <div className="pt-6 border-t border-slate-200 flex flex-col items-center justify-center text-center text-xs print:pt-4 print:border-slate-300 print:break-inside-avoid">
            <div className="w-full max-w-sm flex flex-col items-center">
              {/* Stroke / Signature canvas visual */}
              <div className="h-24 w-full flex items-center justify-center mb-2 bg-slate-50/80 rounded-2xl p-2 border border-dashed border-slate-300 print:border-none print:bg-transparent shadow-inner">
                {activeSignatureImg ? (
                  <img
                    src={activeSignatureImg}
                    alt={`Firma digital de ${inspectorNameDisplay}`}
                    className="max-h-20 max-w-full object-contain filter contrast-125 mix-blend-multiply print:mix-blend-normal"
                  />
                ) : isSigned ? (
                  <div className="flex flex-col items-center justify-center text-teal-800 py-1">
                    <CheckCircle2 className="w-6 h-6 text-teal-600 mb-0.5" />
                    <span className="font-mono text-[10px] font-bold tracking-tight">FIRMA DIGITAL CERTIFICADA</span>
                    <span className="text-[9px] text-slate-500 font-mono">Dispositivo Móvil Verificado</span>
                  </div>
                ) : (
                  <span className="text-slate-400 text-xs italic">Sin firma registrada</span>
                )}
              </div>

              {/* Name, Role & Verification Badge */}
              <div className="w-full border-t-2 border-slate-800 pt-2 text-center">
                <span className="font-black text-slate-900 block text-sm tracking-tight">{inspectorNameDisplay}</span>
                <span className="text-xs text-teal-800 font-bold block mt-0.5">{inspectorRoleDisplay}</span>
                <div className="inline-flex items-center justify-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-emerald-200 print:border-none print:bg-transparent">
                  <Check className="w-3.5 h-3.5 text-emerald-600 inline" />
                  <span>Inspección ejecutada y firmada digitalmente</span>
                </div>
                {signedDateDisplay && (
                  <span className="text-[9px] text-slate-500 font-mono block mt-1">
                    Fecha y hora: {signedDateDisplay.replace('T', ' ').slice(0, 16)}
                  </span>
                )}
                <span className="text-[8px] text-slate-400 block mt-0.5">
                  Firma única válida ante MinTrabajo • Conforme a Res. 0312/2019 y Dec. 1072/2015
                </span>
              </div>
            </div>
          </div>

          {/* Pie de Página Oficial del Documento Impreso */}
          <div className="hidden print:flex items-center justify-between pt-3 mt-4 border-t border-slate-400 text-[9px] text-slate-500 font-mono print:break-inside-avoid">
            <span>{organization.name} • NIT: {organization.nit} • Sistema de Gestión SG-SST</span>
            <span>Documento Oficial de Inspección • Res. 0312/2019 y Dec. 1072/2015 Art. 2.2.4.6.12</span>
          </div>
        </div>

        {/* Footer en Pantalla */}
        <div className="px-6 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50/60 print:hidden text-xs">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>AGAE SOLUTIONS • Sistema de Verificación e Inspecciones</span>
            {allInspectionPhotos.length > 0 && (
              <span className="text-teal-700 font-semibold flex items-center gap-1">
                • <Camera className="w-3 h-3" /> {allInspectionPhotos.length} foto(s) registrada(s)
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>

      {/* Estilos dedicados de impresión limpia y aislamiento */}
      <style jsx global>{`
        @media print {
          body.printing-isolated-report *,
          body:has(#printable-isolated-document) * {
            visibility: hidden !important;
          }
          body.printing-isolated-report #printable-isolated-document,
          body.printing-isolated-report #printable-isolated-document *,
          body:has(#printable-isolated-document) #printable-isolated-document,
          body:has(#printable-isolated-document) #printable-isolated-document * {
            visibility: visible !important;
          }
          body.printing-isolated-report #printable-isolated-document,
          body:has(#printable-isolated-document) #printable-isolated-document {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            max-height: none !important;
            overflow: visible !important;
          }
          #printable-isolated-document .print\:hidden,
          #printable-isolated-document [class*="print:hidden"],
          #printable-isolated-document button {
            display: none !important;
            visibility: hidden !important;
          }
        }
      `}</style>

      {/* LIGHTBOX / ZOOM PHOTO MODAL */}
      {selectedPhotoForViewer && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm animate-in fade-in print:hidden"
          onClick={() => setSelectedPhotoForViewer(null)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-teal-50 text-teal-700">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-slate-900">
                    {selectedPhotoForViewer.title}
                  </h4>
                  {selectedPhotoForViewer.status && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full inline-block mt-0.5 ${
                        selectedPhotoForViewer.status === 'NO_CONFORME'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {selectedPhotoForViewer.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadPhoto(
                      selectedPhotoForViewer.url,
                      `inspeccion-${record.code}-${selectedPhotoForViewer.itemCode || 'foto'}.jpg`
                    )
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                  title="Descargar fotografía"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Descargar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPhotoForViewer(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Lightbox Image Preview */}
            <div className="p-4 bg-slate-950 flex items-center justify-center flex-1 overflow-hidden min-h-[300px]">
              <img
                src={selectedPhotoForViewer.url}
                alt="Evidencia ampliada"
                className="max-h-[60vh] max-w-full object-contain rounded-lg shadow-lg"
              />
            </div>

            {/* Lightbox Caption */}
            {selectedPhotoForViewer.description && (
              <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-700">
                <span className="font-bold text-slate-900 block mb-0.5">Descripción / Hallazgo:</span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  {selectedPhotoForViewer.description}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
