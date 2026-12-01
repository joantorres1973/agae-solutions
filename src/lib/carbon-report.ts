import type { GhgEmissionRecord, Organization } from '@/types';
import { resolveOrganizationDocumentActors } from '@/components/common/CompanyDocumentLogo';

/**
 * Informe PDF del inventario de emisiones de GEI (huella de carbono).
 * Se genera en el navegador con jsPDF; las librerías se cargan solo al descargar.
 */

const SCOPE_INFO: Record<1 | 2 | 3, { name: string; description: string; color: [number, number, number] }> = {
  1: { name: 'Alcance 1', description: 'Emisiones directas: combustibles en fuentes propias (vehículos, plantas, calderas).', color: [14, 124, 143] },
  2: { name: 'Alcance 2', description: 'Emisiones indirectas por consumo de energía eléctrica comprada.', color: [76, 154, 42] },
  3: { name: 'Alcance 3', description: 'Otras emisiones indirectas de la cadena de valor (residuos, viajes, transporte contratado).', color: [224, 97, 42] },
};

const NAVY: [number, number, number] = [22, 36, 92];
const GRAY: [number, number, number] = [90, 100, 120];

const fmt = (n: number, decimals = 2) => n.toLocaleString('es-CO', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

async function loadImage(src: string, opacity = 1): Promise<{ data: string; ratio: number } | null> {
  try {
    if (!src) return null;
    const data = src.startsWith('data:')
      ? src
      : await new Promise<string>(async (resolve, reject) => {
        const blob = await (await fetch(src)).blob();
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    return await new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const ratio = img.width / img.height || 1;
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
      img.src = data;
    });
  } catch {
    return null;
  }
}

export async function downloadCarbonReport(records: GhgEmissionRecord[], organization: Organization, periodLabel: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 16;
  const lastY = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  // --- Header con Logo en esquina superior izquierda encima de la Razón Social ---
  const cleanNitKey = (organization.nit || '').replace(/[^0-9a-zA-Z]/g, '');
  const digitsOnly = (organization.nit || '').split('-')[0].replace(/\D+/g, '');
  const normalized9 = digitsOnly.length > 9 ? digitsOnly.slice(0, 9) : digitsOnly;
  const orgLogoSrc =
    (organization.logoUrl && !organization.logoUrl.includes('/logo-starking') ? organization.logoUrl : '') ||
    (typeof window !== 'undefined'
      ? (cleanNitKey ? localStorage.getItem(`agae_company_logo_${cleanNitKey}`) : null) ||
        (normalized9 ? localStorage.getItem(`agae_company_logo_${normalized9}`) : null) ||
        localStorage.getItem('agae_company_logo') ||
        organization.logoUrl ||
        ''
      : '');
  const [orgLogo, agaeWatermark] = await Promise.all([
    orgLogoSrc ? loadImage(orgLogoSrc, 1) : Promise.resolve(null),
    loadImage('/logo-agae-light.png', 0.24)
  ]);

  let nameY = 18;
  if (orgLogo) {
    const h = 11;
    const w = Math.min(34, h * orgLogo.ratio);
    doc.addImage(orgLogo.data, 'PNG', margin, 9, w, h);
    nameY = 25;
  }
  doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...NAVY);
  doc.text((organization.name || '').toUpperCase(), margin, nameY);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...GRAY);
  doc.text(`NIT: ${organization.nit}`, margin, nameY + 4.5);

  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...GRAY);
  doc.text('SISTEMA DE GESTIÓN AMBIENTAL • INVENTARIO GEI', pageW - margin, 16, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Generado: ${new Date().toLocaleString('es-CO')}`, pageW - margin, 21, { align: 'right' });

  doc.setDrawColor(14, 124, 143).setLineWidth(0.8).line(margin, 33, pageW - margin, 33);
  doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor(...NAVY);
  doc.text('Informe de Huella de Carbono', margin, 42);
  doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(...GRAY);
  doc.text('Inventario de emisiones de gases de efecto invernadero (GEI)', margin, 48);

  doc.setFontSize(10).setTextColor(40, 40, 40);
  doc.text(`Organización: ${organization.name}`, margin, 58);
  doc.text(`NIT: ${organization.nit}`, margin, 64);
  doc.text(`Periodo reportado: ${periodLabel}`, margin, 70);
  doc.text(`Registros de actividad: ${records.length}`, margin, 76);

  // --- Summary ---
  const total = records.reduce((a, r) => a + r.totalKgCO2eq, 0);
  const byScope = ([1, 2, 3] as const).map(scope => {
    const kg = records.filter(r => r.scope === scope).reduce((a, r) => a + r.totalKgCO2eq, 0);
    return { scope, kg, pct: total > 0 ? (kg / total) * 100 : 0 };
  });

  doc.setFillColor(236, 248, 241).roundedRect(margin, 82, pageW - margin * 2, 22, 3, 3, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...GRAY);
  doc.text('EMISIONES TOTALES', margin + 5, 89);
  doc.setFontSize(18).setTextColor(...NAVY);
  doc.text(`${fmt(total / 1000)} t CO2e`, margin + 5, 99);
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...GRAY);
  doc.text(`(${fmt(total, 0)} kg CO2e)`, margin + 62, 99);

  autoTable(doc, {
    startY: 110,
    margin: { left: margin, right: margin },
    head: [['Alcance', 'Descripción', 't CO2e', '% del total']],
    body: byScope.map(s => [SCOPE_INFO[s.scope].name, SCOPE_INFO[s.scope].description, fmt(s.kg / 1000), `${fmt(s.pct, 1)} %`]),
    foot: [['Total', '', fmt(total / 1000), total > 0 ? '100,0 %' : '0,0 %']],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: NAVY, textColor: 255 },
    footStyles: { fillColor: [236, 248, 241], textColor: NAVY, fontStyle: 'bold' },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 24 }, 2: { halign: 'right', cellWidth: 24 }, 3: { halign: 'right', cellWidth: 24 } },
    didParseCell: data => {
      if (data.section === 'body' && data.column.index === 0) data.cell.styles.textColor = SCOPE_INFO[(data.row.index + 1) as 1 | 2 | 3].color;
    },
  });

  // --- Emissions by site ---
  const sites = new Map<string, number>();
  records.forEach(r => sites.set(r.siteName, (sites.get(r.siteName) ?? 0) + r.totalKgCO2eq));
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...NAVY);
  doc.text('Emisiones por sede', margin, lastY() + 10);
  autoTable(doc, {
    startY: lastY() + 13,
    margin: { left: margin, right: margin },
    head: [['Sede', 't CO2e', '% del total']],
    body: [...sites.entries()].sort((a, b) => b[1] - a[1]).map(([site, kg]) => [site, fmt(kg / 1000), `${fmt(total > 0 ? (kg / total) * 100 : 0, 1)} %`]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: NAVY, textColor: 255 },
    columnStyles: { 1: { halign: 'right', cellWidth: 28 }, 2: { halign: 'right', cellWidth: 28 } },
  });

  // --- Detail ---
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...NAVY);
  doc.text('Detalle de fuentes de emisión', margin, lastY() + 10);
  autoTable(doc, {
    startY: lastY() + 13,
    margin: { left: margin, right: margin },
    head: [['Alc.', 'Periodo', 'Sede / Proceso', 'Fuente', 'Dato de actividad', 'Factor de emisión', 'kg CO2e']],
    body: [...records]
      .sort((a, b) => a.scope - b.scope || a.period.localeCompare(b.period))
      .map(r => [
        String(r.scope),
        r.period,
        `${r.siteName}\n${r.processName}`,
        r.sourceCategory,
        `${fmt(r.consumptionValue)} ${r.consumptionUnit}`,
        `${fmt(r.emissionFactor, 4)} ${r.factorUnit}\n${r.factorSource} (${r.factorYear})`,
        fmt(r.totalKgCO2eq),
      ]),
    theme: 'striped',
    styles: { fontSize: 7.2, cellPadding: 1.8, valign: 'middle' },
    headStyles: { fillColor: NAVY, textColor: 255 },
    columnStyles: { 0: { halign: 'center', cellWidth: 9 }, 1: { cellWidth: 16 }, 6: { halign: 'right', cellWidth: 20, fontStyle: 'bold' } },
  });

  // --- Methodology ---
  let y = lastY() + 10;
  if (y > doc.internal.pageSize.getHeight() - 50) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(...NAVY);
  doc.text('Metodología', margin, y);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(60, 60, 60);
  const methodology = [
    'Las emisiones se calculan como: dato de actividad × factor de emisión, expresadas en kilogramos de CO2 equivalente (kg CO2e).',
    'El inventario sigue el enfoque del GHG Protocol (Estándar Corporativo) y la norma ISO 14064-1:2018, clasificando las emisiones en los alcances 1, 2 y 3.',
    'Los factores de emisión corresponden a la fuente indicada en cada registro (p. ej. FECOC / UPME para Colombia).',
    'Este informe es un reporte de cálculo generado a partir de la información registrada por la organización en la plataforma; no constituye una verificación de tercera parte.',
  ];
  doc.text(methodology.map(t => `• ${t}`), margin, y + 6, { maxWidth: pageW - margin * 2, lineHeightFactor: 1.45 });

  // --- Control de Cambios y Firmas ---
  const actors = resolveOrganizationDocumentActors(organization);
  let ctrlY = y + 32;
  if (ctrlY + 55 > doc.internal.pageSize.getHeight() - 18) {
    doc.addPage();
    ctrlY = 22;
  }
  doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(...NAVY);
  doc.text('CONTROL DE CAMBIOS Y VERSIONES', margin, ctrlY);
  autoTable(doc, {
    startY: ctrlY + 3,
    margin: { left: margin, right: margin },
    head: [['VERSIÓN', 'FECHA', 'RESPONSABLE', 'DESCRIPCIÓN / MOTIVO DE LA VERSIÓN']],
    body: [
      [
        'v001',
        new Date().toISOString().split('T')[0],
        actors.sstLeader,
        'Emisión oficial del Inventario de Emisiones de GEI (Huella de Carbono) bajo GHG Protocol e ISO 14064-1:2018.'
      ]
    ],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [241, 245, 249], textColor: NAVY, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 26, halign: 'center' },
      2: { cellWidth: 48, fontStyle: 'bold' },
      3: { cellWidth: 'auto' }
    }
  });

  let sigY = lastY() + 18;
  if (sigY + 20 > doc.internal.pageSize.getHeight() - 15) {
    doc.addPage();
    sigY = 30;
  }
  const colW = (pageW - margin * 2 - 14) / 2;
  doc.setDrawColor(160, 160, 160).setLineWidth(0.4);
  doc.line(margin + 4, sigY, margin + colW - 4, sigY);
  doc.line(margin + colW + 14, sigY, pageW - margin - 4, sigY);
  doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...NAVY);
  doc.text(actors.sstLeader, margin + colW / 2, sigY + 4, { align: 'center' });
  doc.text(actors.legalRep, margin + colW + 14 + colW / 2, sigY + 4, { align: 'center' });
  doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...GRAY);
  doc.text('ELABORÓ Y REVISÓ (RESPONSABLE SG-SST)', margin + colW / 2, sigY + 8, { align: 'center' });
  doc.text('APROBÓ (ALTA DIRECCIÓN)', margin + colW + 14 + colW / 2, sigY + 8, { align: 'center' });

  // --- Footer con Razón Social y Marca de Agua Sutil AGAE en Borde Inferior Derecho ---
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...GRAY);
    const h = doc.internal.pageSize.getHeight();
    doc.text(`${organization.name} (NIT: ${organization.nit}) · Página ${i} de ${pages}`, margin, h - 8);
    if (agaeWatermark) {
      const wmH = 6.5;
      const wmW = wmH * agaeWatermark.ratio;
      doc.addImage(agaeWatermark.data, 'PNG', pageW - margin - wmW, h - 12, wmW, wmH);
    }
  }

  const safeName = organization.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`Huella-de-Carbono_${safeName}_${periodLabel.replace(/\s+/g, '-')}.pdf`);
}
