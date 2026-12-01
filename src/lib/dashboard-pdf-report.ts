// src/lib/dashboard-pdf-report.ts
import { Organization } from '@/types';
import {
  sanitizeDocumentPersonName,
  resolveOrganizationDocumentActors
} from '@/components/common/CompanyDocumentLogo';

export interface DashboardReportData {
  organization: Organization;
  periodLabel: string;
  evaluatorName: string;
  complianceSST: number;
  totalStandards: number;
  cumplidosCount: number;
  enProcesoCount: number;
  noConformesCount: number;
  acpmStats: {
    total: number;
    enEjecucion: number;
    vencidas: number;
    porVerificar: number;
  };
  findingsStats: {
    total: number;
    criticos: number;
    altos: number;
    mediosBajos: number;
  };
  evidenceStats: {
    total: number;
    vencidas: number;
    enRevision: number;
    pendientes: number;
  };
  phvaBreakdown: {
    planear: number;
    hacer: number;
    verificar: number;
    actuar: number;
  };
  systemsCompliance: {
    sst: number;
    ambiental: number;
    pesv: number;
    iso: number;
  };
  pendingTasks: {
    title: string;
    module: string;
    dueDate: string;
    status: string;
  }[];
}

const NAVY = [11, 23, 36] as const;
const TEAL = [14, 124, 143] as const;
const GRAY = [100, 116, 139] as const;

async function loadImage(url: string, opacity = 1): Promise<{ data: string; ratio: number } | null> {
  return new Promise(resolve => {
    if (typeof window === 'undefined' || !url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ratio = img.naturalWidth / (img.naturalHeight || 1);
      const canvas = document.createElement('canvas');
      canvas.height = 120;
      canvas.width = Math.max(1, Math.round(120 * ratio));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.globalAlpha = opacity;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      }
      resolve({ data: canvas.toDataURL('image/png'), ratio });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function downloadExecutiveDashboardPdf(data: DashboardReportData) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable')
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;

  const now = new Date();
  const dateStr = now.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // --- 1. HEADER CON LOGO EN ESQUINA SUPERIOR IZQUIERDA ENCIMA DE LA RAZÓN SOCIAL ---
  const cleanNitKey = (data.organization.nit || '').replace(/[^0-9a-zA-Z]/g, '');
  const digitsOnly = (data.organization.nit || '').split('-')[0].replace(/\D+/g, '');
  const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
  const orgLogoSrc =
    (data.organization.logoUrl && !data.organization.logoUrl.includes('/logo-starking') ? data.organization.logoUrl : '') ||
    (typeof window !== 'undefined'
      ? (cleanNitKey ? localStorage.getItem(`agae_company_logo_${cleanNitKey}`) : null) ||
        (normalized9 ? localStorage.getItem(`agae_company_logo_${normalized9}`) : null) ||
        localStorage.getItem('agae_company_logo') ||
        data.organization.logoUrl ||
        ''
      : '');
  const [orgLogo, agaeWatermark] = await Promise.all([
    orgLogoSrc ? loadImage(orgLogoSrc, 1) : Promise.resolve(null),
    loadImage('/logo-agae-light.png', 0.24)
  ]);

  let nameY = 16;
  if (orgLogo) {
    const h = 10.5;
    const w = Math.min(34, h * orgLogo.ratio);
    doc.addImage(orgLogo.data, 'PNG', margin, 8, w, h);
    nameY = 23;
  }

  doc.setFont('helvetica', 'bold').setFontSize(11.5).setTextColor(...NAVY);
  doc.text((data.organization?.name || '').toUpperCase(), margin, nameY);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...GRAY);
  doc.text(`NIT: ${data.organization.nit}`, margin, nameY + 4);

  const actors = resolveOrganizationDocumentActors(data.organization);
  const evaluatorClean = sanitizeDocumentPersonName(data.evaluatorName, 'SST', data.organization) || actors.sstLeader;
  const approverClean = actors.legalRep || 'Representante Legal / Gerencia General';

  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...GRAY);
  doc.text('SISTEMA INTEGRADO DE GESTIÓN HSEQ', pageW - margin, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...GRAY);
  doc.text(`Fecha de emisión: ${dateStr}`, pageW - margin, 20, { align: 'right' });
  doc.text(`Responsable SST: ${evaluatorClean}`, pageW - margin, 24, { align: 'right' });

  // Divider Line
  doc.setDrawColor(...TEAL).setLineWidth(0.8).line(margin, 29.5, pageW - margin, 29.5);

  // Document Title
  doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(...NAVY);
  doc.text('INFORME EJECUTIVO GERENCIAL HSEQ', margin, 36);
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...GRAY);
  doc.text('Consolidación general de desempeño, cumplimiento normativo y plan de acción', margin, 41);

  // Company Information Block
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, 45, pageW - (margin * 2), 22, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240).setLineWidth(0.3);
  doc.roundedRect(margin, 45, pageW - (margin * 2), 22, 2, 2, 'S');

  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...NAVY);
  doc.text(`Razón Social: ${data.organization.name}`, margin + 4, 51);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(50, 50, 50);
  doc.text(`NIT: ${data.organization.nit}  |  Actividad: ${data.organization.economicActivity.substring(0, 55)}`, margin + 4, 56);
  doc.text(`Periodo evaluado: ${data.periodLabel}  |  Nivel de Riesgo ARL: Clase ${data.organization.riskLevelArl}  |  PESV: ${data.organization.pesvLevel}`, margin + 4, 61);

  // --- 2. RESUMEN EJECUTIVO DE INDICADORES (KPIs) ---
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...NAVY);
  doc.text('1. Indicadores Clave de Cumplimiento (KPIs)', margin, 74);

  const kpiTableData = [
    [
      'Cumplimiento Global SG-SST (Dec. 1072)',
      `${data.complianceSST}%`,
      data.complianceSST >= 85 ? 'ACEPTABLE' : data.complianceSST >= 60 ? 'MODERADO' : 'CRÍTICO',
      'Puntaje ponderado oficial s/ Res. 0312 de 2019'
    ],
    [
      'Estándares Mínimos Aplicables',
      `${data.totalStandards} Est.`,
      `${data.cumplidosCount} Cumplidos (${Math.round((data.cumplidosCount / data.totalStandards) * 100)}%)`,
      `${data.enProcesoCount} En proceso  |  ${data.noConformesCount} No conformes`
    ],
    [
      'Acciones ACPM Abiertas',
      `${data.acpmStats.total}`,
      `${data.acpmStats.enEjecucion} En ejecución`,
      `${data.acpmStats.vencidas} Vencidas  |  ${data.acpmStats.porVerificar} Por verificar eficacia`
    ],
    [
      'Hallazgos Pendientes de Cierre',
      `${data.findingsStats.total}`,
      `${data.findingsStats.criticos} Críticos`,
      `${data.findingsStats.altos} Altos  |  ${data.findingsStats.mediosBajos} Medios / Bajos`
    ],
    [
      'Evidencias Digitales por Validar',
      `${data.evidenceStats.total}`,
      `${data.evidenceStats.enRevision} En revisión`,
      `${data.evidenceStats.vencidas} Vencidas  |  ${data.evidenceStats.pendientes} Pendientes de soporte`
    ]
  ];

  autoTable(doc, {
    startY: 77,
    margin: { left: margin, right: margin },
    head: [['Indicador HSEQ', 'Resultado', 'Estado Actual', 'Detalle Operativo']],
    body: kpiTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [...NAVY],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5
    },
    columnStyles: {
      0: { cellWidth: 65, fontStyle: 'bold' },
      1: { cellWidth: 26, fontStyle: 'bold', halign: 'center' },
      2: { cellWidth: 42 },
      3: { cellWidth: 'auto' }
    }
  });

  let currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // --- 3. DESGLOSE POR CICLO PHVA Y SISTEMAS DE GESTIÓN ---
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...NAVY);
  doc.text('2. Desempeño por Ciclo PHVA & Sistemas de Gestión', margin, currentY);

  const systemsData = [
    ['Fase Planear (Recursos, Política, Objetivos)', `${data.phvaBreakdown.planear}%`, 'SG-SST (Dec. 1072)', `${data.systemsCompliance.sst}%`],
    ['Fase Hacer (Peligros, Salud, Emergencias)', `${data.phvaBreakdown.hacer}%`, 'Gestión Ambiental (ISO 14001 / GEI)', `${data.systemsCompliance.ambiental}%`],
    ['Fase Verificar (Auditorías, Rendición de Cuentas)', `${data.phvaBreakdown.verificar}%`, 'Seguridad Vial (PESV Res. 40595)', `${data.systemsCompliance.pesv}%`],
    ['Fase Actuar (Mejora Continua, Acciones ACPM)', `${data.phvaBreakdown.actuar}%`, 'Sistemas ISO Tri-Norma (HLS)', `${data.systemsCompliance.iso}%`]
  ];

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: margin, right: margin },
    head: [['Ciclo PHVA (SG-SST)', 'Cumplimiento', 'Sistema de Gestión', 'Cumplimiento']],
    body: systemsData,
    theme: 'striped',
    headStyles: {
      fillColor: [...TEAL],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2
    },
    columnStyles: {
      1: { halign: 'center', fontStyle: 'bold' },
      3: { halign: 'center', fontStyle: 'bold' }
    }
  });

  currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // --- 4. TAREAS Y COMPROMISOS PRIORITARIOS ---
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...NAVY);
  doc.text('3. Plan de Acción Inmediato: Compromisos y Tareas Prioritarias', margin, currentY);

  const pendingTableData = data.pendingTasks.map(t => [
    t.title,
    t.module,
    t.dueDate,
    t.status
  ]);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: margin, right: margin },
    head: [['Tarea / Actividad Requerida', 'Módulo', 'Fecha Límite', 'Estado']],
    body: pendingTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [71, 85, 105],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2
    },
    columnStyles: {
      0: { cellWidth: 95 },
      1: { cellWidth: 30, halign: 'center' },
      2: { cellWidth: 32, halign: 'center' },
      3: { cellWidth: 'auto', halign: 'center', fontStyle: 'bold' }
    }
  });

  currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // --- 5. CONTROL DE CAMBIOS Y VERSIONES ---
  if (currentY + 55 > pageH - margin) {
    doc.addPage();
    currentY = 22;
  }

  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...NAVY);
  doc.text('CONTROL DE CAMBIOS Y VERSIONES', margin, currentY);

  autoTable(doc, {
    startY: currentY + 3,
    margin: { left: margin, right: margin },
    head: [['VERSIÓN', 'FECHA', 'RESPONSABLE', 'DESCRIPCIÓN / MOTIVO DE LA VERSIÓN']],
    body: [
      [
        'v001',
        new Date().toISOString().split('T')[0],
        evaluatorClean,
        'Emisión oficial del Informe Ejecutivo Gerencial HSEQ conforme al Decreto 1072 de 2015 y la Resolución 0312 de 2019.'
      ]
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [...NAVY],
      fontStyle: 'bold',
      fontSize: 8
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.2
    },
    columnStyles: {
      0: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 28, halign: 'center' },
      2: { cellWidth: 50, fontStyle: 'bold' },
      3: { cellWidth: 'auto' }
    }
  });

  currentY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  if (currentY + 28 > pageH - margin) {
    doc.addPage();
    currentY = 25;
  }

  // --- 6. FIRMAS DE RESPONSABILIDAD ---
  const signColW = (pageW - (margin * 2) - 15) / 2;
  const signY = currentY + 15;

  doc.setDrawColor(180, 180, 180).setLineWidth(0.4);
  doc.line(margin + 5, signY, margin + signColW - 5, signY);
  doc.line(margin + signColW + 15, signY, pageW - margin - 5, signY);

  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...NAVY);
  doc.text(evaluatorClean, margin + (signColW / 2), signY + 4, { align: 'center' });
  doc.text(approverClean, margin + signColW + 15 + ((signColW - 10) / 2), signY + 4, { align: 'center' });

  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...GRAY);
  doc.text('ELABORÓ Y REVISÓ (RESPONSABLE SG-SST)', margin + (signColW / 2), signY + 8, { align: 'center' });
  doc.text('APROBÓ (ALTA DIRECCIÓN)', margin + signColW + 15 + ((signColW - 10) / 2), signY + 8, { align: 'center' });

  // --- FOOTER (PAGINATION & MARCA DE AGUA SUTIL AGAE EN BORDE INFERIOR DERECHO) ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(140, 140, 140);
    doc.text(
      `${data.organization.name} (NIT: ${data.organization.nit}) • Página ${i} de ${totalPages}`,
      margin,
      pageH - 8
    );
    if (agaeWatermark) {
      const wmH = 6.5;
      const wmW = wmH * agaeWatermark.ratio;
      doc.addImage(agaeWatermark.data, 'PNG', pageW - margin - wmW, pageH - 12, wmW, wmH);
    }
  }

  const safeFileName = `Informe-Gerencial-HSE-${data.organization.name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '')}-${data.periodLabel.replace(/\s+/g, '-')}.pdf`;
  doc.save(safeFileName);
}
