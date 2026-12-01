import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import {
  EmergencyDirectoryContact,
  EmergencyOperationProcedure
} from '@/types/emergency-management';

export interface ThreatScenarioQuestion {
  key: string;
  label: string;
  placeholder: string;
  options?: string[];
}

export function getAdaptiveScenarioQuestions(threatName: string): {
  categoryLabel: string;
  questions: ThreatScenarioQuestion[];
} {
  const txt = (threatName || '').toLowerCase();

  if (txt.includes('incendio') || txt.includes('fuego') || txt.includes('explos')) {
    return {
      categoryLabel: 'Escenario Específico: Incendio / Explosión',
      questions: [
        {
          key: 'fireClass',
          label: 'Clase de fuego probable según materiales presentes',
          placeholder: 'Ej: Clase A (papel/madera), Clase B (inflamables), Clase C (eléctrico)',
          options: ['Clase A (Sólidos)', 'Clase B (Líquidos/Gases)', 'Clase C (Eléctrico)', 'Clase K (Cocinas)', 'Mixto A-B-C']
        },
        {
          key: 'ignitionSource',
          label: 'Áreas críticas y fuentes de ignición identificadas',
          placeholder: 'Ej: Tableros eléctricos, bodega de insumos, cocineta, maquinaria térmica'
        },
        {
          key: 'consequences',
          label: 'Posibles consecuencias sobre personas, infraestructura y operación',
          placeholder: 'Ej: Quemaduras, intoxicación por humo, afectación eléctrica o parada operativa'
        },
        {
          key: 'cutoffProtocol',
          label: 'Criterio de corte de energía, gas y aislamiento del área',
          placeholder: 'Ej: Desenergizar breaker principal del piso antes de usar agente extintor'
        }
      ]
    };
  }

  if (txt.includes('derrame') || txt.includes('químic') || txt.includes('fuga') || txt.includes('sustancia')) {
    return {
      categoryLabel: 'Escenario Específico: Derrame o Fuga Química',
      questions: [
        {
          key: 'chemicalAgent',
          label: 'Sustancias químicas involucradas y disponibilidad de FDS (SGA)',
          placeholder: 'Ej: Solventes, ácidos, combustibles — FDS ubicada en carpeta de bodega'
        },
        {
          key: 'spillScale',
          label: 'Escenario de contención (derrame menor controlable vs. fuga mayor)',
          placeholder: 'Ej: Menor a 5 litros sin vapores tóxicos vs. fuga continua con nube tóxica'
        },
        {
          key: 'consequences',
          label: 'Consecuencias potenciales (salud, ambiente y alcantarillado)',
          placeholder: 'Ej: Irritación dérmica/respiratoria, contaminación de suelo o red pluvial'
        },
        {
          key: 'decontamination',
          label: 'Protocolo de descontaminación y disposición de RESPEL',
          placeholder: 'Ej: Uso de kit antiderrames, ducha lavaojos y bolsa roja rotulada RESPEL'
        }
      ]
    };
  }

  if (txt.includes('sismo') || txt.includes('terremoto')) {
    return {
      categoryLabel: 'Escenario Específico: Sismo / Movimiento Telúrico',
      questions: [
        {
          key: 'safeZones',
          label: 'Zonas de autoprotección interna durante el sismo',
          placeholder: 'Ej: Columnas estructurales lejos de ventanales, estanterías o luminarias'
        },
        {
          key: 'structuralRisks',
          label: 'Elementos con riesgo de caída o bloqueo de rutas de evacuación',
          placeholder: 'Ej: Estanterías altas, vidrios perimetrales, escaleras del segundo piso'
        },
        {
          key: 'consequences',
          label: 'Posibles consecuencias y criterio de evacuación post-sismo',
          placeholder: 'Ej: Atrapamientos, lesiones por caída de objetos, evacuación ordenada tras cesar el sismo'
        },
        {
          key: 'postInspection',
          label: 'Verificación estructural y censo en punto de encuentro antes de reingreso',
          placeholder: 'Ej: Revisión de grietas, fugas de gas/agua y conteo nominal por líder de evacuación'
        }
      ]
    };
  }

  if (txt.includes('médic') || txt.includes('accidente') || txt.includes('salud')) {
    return {
      categoryLabel: 'Escenario Específico: Emergencia Médica / Accidente',
      questions: [
        {
          key: 'medicalEvent',
          label: 'Eventos probables (trauma, paro cardiorrespiratorio, desmayo, intoxicación)',
          placeholder: 'Ej: Trauma por caída, herida cortante, urgencia cardiovascular'
        },
        {
          key: 'firstAidAccess',
          label: 'Ubicación de botiquín Res. 0705, camilla rígida y DEA (si aplica)',
          placeholder: 'Ej: Recepción primer piso y zona de producción'
        },
        {
          key: 'consequences',
          label: 'Riesgos de agravamiento y criterio de traslado en ambulancia',
          placeholder: 'Ej: Hemorragia severa, pérdida de conciencia o sospecha de fractura'
        },
        {
          key: 'ipsReferral',
          label: 'Flujo de notificación a ARL / IPS y acompañamiento al trabajador',
          placeholder: 'Ej: Reporte inmediato a línea ARL y traslado a IPS verificada en directorio'
        }
      ]
    };
  }

  return {
    categoryLabel: `Escenario Específico: ${threatName || 'Amenaza Operacional'}`,
    questions: [
      {
        key: 'triggerCondition',
        label: 'Condiciones bajo las cuales se materializa esta amenaza',
        placeholder: 'Describa cómo inicia el evento en las instalaciones o entorno de la sede'
      },
      {
        key: 'exposedPopulation',
        label: 'Áreas, procesos y población expuesta',
        placeholder: 'Ej: Personal operativo, administrativo, visitantes o contratistas'
      },
      {
        key: 'consequences',
        label: 'Posibles consecuencias sobre personas, bienes y continuidad',
        placeholder: 'Describa lesiones posibles, daños materiales o interrupción del servicio'
      },
      {
        key: 'safetyBoundary',
        label: 'Límite seguro de actuación interna antes de evacuar y pedir apoyo externo',
        placeholder: 'Indique cuándo interviene la brigada y cuándo se ordena evacuación total'
      }
    ]
  };
}

export function exportPonToWord(params: {
  pon: EmergencyOperationProcedure;
  organization: { name?: string; nit?: string; logoUrl?: string };
  directoryContacts: EmergencyDirectoryContact[];
}) {
  const { pon, organization, directoryContacts } = params;
  const company = organization.name || 'AGAE SOLUTIONS';
  const nit = organization.nit || 'Por registrar';

  const esc = (s?: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const scenarioEntries = Object.entries(pon.scenarioDetails || {}).filter(([, v]) => String(v || '').trim().length > 0);

  const stepsRows = (pon.steps || [])
    .map(
      s => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-weight:bold;">${s.actionOrder}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(s.phase)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;font-weight:bold;">${esc(s.actionTitle)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(s.instruction)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(s.responsibleRole)}</td>
      </tr>`
    )
    .join('');

  const dirRows =
    directoryContacts.length > 0
      ? directoryContacts
          .map(
            c => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;font-weight:bold;">${esc(c.category)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(c.entityName)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(c.phone || 'Pendiente validar')}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(c.alternativePhone || '-')}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">${esc(c.address || '-')}</td>
      </tr>`
          )
          .join('')
      : `<tr><td colspan="5" style="border:1px solid #cbd5e1;padding:8px;text-align:center;color:#64748b;">Pendiente configurar contactos en Directorio de Emergencias de la sede.</td></tr>`;

  const logoImg =
    organization.logoUrl && organization.logoUrl.startsWith('data:image/')
      ? `<img src="${organization.logoUrl}" style="max-height:54px;max-width:110px;" />`
      : '<strong>AGAE</strong>';

  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" /><title>${esc(pon.title)}</title></head>
<body style="font-family:Calibri,Arial,sans-serif;color:#0f172a;margin:22px;">
  <table style="width:100%;border-collapse:collapse;border:1px solid #94a3b8;background:#f8fafc;">
    <tr>
      <td style="width:18%;padding:10px;text-align:center;border-right:1px solid #cbd5e1;">${logoImg}</td>
      <td style="width:54%;padding:10px;border-right:1px solid #cbd5e1;">
        <div style="font-size:12pt;font-weight:bold;">${esc(company)}</div>
        <div style="font-size:9.5pt;color:#475569;">NIT: ${esc(nit)} • Sede: ${esc(pon.siteName || 'Sede Principal')}</div>
        <div style="font-size:11pt;font-weight:bold;color:#047857;margin-top:4px;">${esc(pon.title)}</div>
      </td>
      <td style="width:28%;padding:10px;font-size:9.5pt;">
        <div><strong>Código:</strong> ${esc(pon.code)}</div>
        <div><strong>Versión:</strong> ${esc(pon.version)}</div>
        <div><strong>Estado:</strong> ${esc(pon.status)}</div>
        <div><strong>Fecha:</strong> ${esc(pon.approvedDate || new Date().toISOString().slice(0, 10))}</div>
      </td>
    </tr>
  </table>

  <h3 style="background:#0f172a;color:#fff;padding:6px 10px;font-size:10.5pt;margin-top:14px;">1. OBJETIVO, ALCANCE Y AMENAZA ASOCIADA</h3>
  <p style="font-size:10pt;"><strong>Amenaza:</strong> ${esc(pon.threatRef)}</p>
  <p style="font-size:10pt;"><strong>Objetivo:</strong> ${esc(pon.objective || 'Establecer el procedimiento operativo normalizado de respuesta ante la amenaza identificada.')}</p>
  <p style="font-size:10pt;"><strong>Alcance:</strong> ${esc(pon.scope || `Aplica a todo el personal, brigada, contratistas y visitantes de ${pon.siteName || 'la sede'}.`)}</p>
  <p style="font-size:10pt;"><strong>Criterio de activación:</strong> ${esc(pon.activationCriteria || 'Pendiente definir')}</p>

  <h3 style="background:#0f172a;color:#fff;padding:6px 10px;font-size:10.5pt;margin-top:14px;">2. ESCENARIO Y CONSECUENCIAS</h3>
  ${
    scenarioEntries.length > 0
      ? `<ul>${scenarioEntries.map(([k, v]) => `<li style="font-size:10pt;"><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('')}</ul>`
      : '<p style="font-size:10pt;color:#64748b;">Pendiente registrar detalles de escenario.</p>'
  }

  <h3 style="background:#0f172a;color:#fff;padding:6px 10px;font-size:10.5pt;margin-top:14px;">3. RECURSOS Y RESPONSABLES</h3>
  <p style="font-size:10pt;"><strong>Recursos disponibles:</strong> ${esc((pon.resourcesAvailable || []).join(', ') || 'Pendiente validar en etapa de recursos')}</p>
  <p style="font-size:10pt;"><strong>Roles responsables:</strong> ${esc((pon.responsibleRoles || []).join(', ') || 'Por definir')}</p>

  <h3 style="background:#0f172a;color:#fff;padding:6px 10px;font-size:10.5pt;margin-top:14px;">4. PROCEDIMIENTO OPERATIVO PASO A PASO</h3>
  <table style="width:100%;border-collapse:collapse;font-size:9.5pt;">
    <thead>
      <tr style="background:#e2e8f0;">
        <th style="border:1px solid #cbd5e1;padding:6px;">#</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Fase</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Actividad</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Instrucción</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Responsable</th>
      </tr>
    </thead>
    <tbody>${stepsRows}</tbody>
  </table>

  <h3 style="background:#0f172a;color:#fff;padding:6px 10px;font-size:10.5pt;margin-top:14px;">5. DIRECTORIO DE EMERGENCIAS DE LA SEDE (${esc(pon.siteName || 'Sede Principal')})</h3>
  <table style="width:100%;border-collapse:collapse;font-size:9.5pt;">
    <thead>
      <tr style="background:#e2e8f0;">
        <th style="border:1px solid #cbd5e1;padding:6px;">Categoría</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Entidad</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Teléfono</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Alternativo</th>
        <th style="border:1px solid #cbd5e1;padding:6px;">Dirección</th>
      </tr>
    </thead>
    <tbody>${dirRows}</tbody>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${pon.code}_${pon.version}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function svgElementToPngDataUrl(
  svgEl: SVGSVGElement | null
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (!svgEl) return null;
  try {
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    const vb = svgEl.viewBox.baseVal;
    const width = vb?.width && vb.width > 0 ? vb.width : 1120;
    const height = vb?.height && vb.height > 0 ? vb.height : 530;

    return await new Promise<{ dataUrl: string; width: number; height: number } | null>(resolve => {
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve({ dataUrl: canvas.toDataURL('image/png'), width, height });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  } catch {
    return null;
  }
}

export async function buildPonOfficialPdf(params: {
  pon: EmergencyOperationProcedure;
  organization: { name?: string; nit?: string; logoUrl?: string };
  directoryContacts: EmergencyDirectoryContact[];
  svgElement?: SVGSVGElement | null;
}): Promise<{ doc: jsPDF; fileName: string; dataUri: string }> {
  const { pon, organization, directoryContacts, svgElement } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const topStartY = 38;
  let y = topStartY;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = topStartY;
    }
  };

  const addSection = (title: string) => {
    ensureSpace(12);
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(marginX, y, contentWidth, 6.5, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(255, 255, 255);
    doc.text(title.toUpperCase(), marginX + 3, y + 4.5);
    y += 9;
  };

  const addText = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(text, contentWidth - 2);
    for (const line of lines) {
      ensureSpace(5);
      doc.text(line, marginX + 1, y);
      y += 4.3;
    }
    y += 2;
  };

  addSection('1. Identificación, Objetivo y Alcance');
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.6, cellPadding: 2 },
    body: [
      ['Amenaza Asociada', pon.threatRef, 'Sede', pon.siteName || 'Sede Principal'],
      ['Código / Versión', `${pon.code} • ${pon.version}`, 'Estado', pon.status]
    ]
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  if (pon.objective) addText(`Objetivo: ${pon.objective}`);
  if (pon.scope) addText(`Alcance: ${pon.scope}`);
  if (pon.activationCriteria) addText(`Criterio de activación: ${pon.activationCriteria}`);

  const scenEntries = Object.entries(pon.scenarioDetails || {}).filter(([, v]) => String(v || '').trim().length > 0);
  if (scenEntries.length > 0) {
    addSection('2. Escenario y Posibles Consecuencias');
    scenEntries.forEach(([, val]) => addText(`• ${val}`));
  }

  addSection('3. Recursos Disponibles y Responsables');
  addText(`Recursos verificados: ${(pon.resourcesAvailable || []).join(', ') || 'Pendiente validar recursos de la sede.'}`);
  addText(`Roles responsables: ${(pon.responsibleRoles || []).join(', ') || 'Por definir.'}`);

  addSection('4. Procedimiento Operativo Paso a Paso');
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.3, cellPadding: 2 },
    headStyles: { fillColor: [4, 120, 87], textColor: [255, 255, 255] },
    head: [['#', 'Fase', 'Actividad', 'Instrucción', 'Responsable']],
    body:
      (pon.steps || []).length > 0
        ? pon.steps.map(s => [String(s.actionOrder), s.phase, s.actionTitle, s.instruction, s.responsibleRole])
        : [['-', '-', 'Sin pasos definidos', '-', '-']]
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  const diagramRendered = await svgElementToPngDataUrl(svgElement || null);
  if (diagramRendered) {
    const isHorizontal = (pon.flowchart?.layoutOrientation || 'HORIZONTAL') === 'HORIZONTAL';
    doc.addPage('letter', isHorizontal ? 'landscape' : 'portrait');
    const curPageW = doc.internal.pageSize.getWidth();
    const curPageH = doc.internal.pageSize.getHeight();
    const curContentW = curPageW - marginX * 2;
    const availH = curPageH - topStartY - 26;
    y = topStartY;

    doc.setFillColor(15, 23, 42);
    doc.roundedRect(marginX, y, curContentW, 6.5, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(255, 255, 255);
    doc.text('5. DIAGRAMA DE FLUJO OPERATIVO DE RESPUESTA', marginX + 3, y + 4.5);
    y += 9;

    const ratio = diagramRendered.width / diagramRendered.height;
    let drawW = curContentW;
    let drawH = drawW / ratio;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * ratio;
    }
    const drawX = marginX + (curContentW - drawW) / 2;
    doc.addImage(diagramRendered.dataUrl, 'PNG', drawX, y, drawW, drawH, undefined, 'FAST');

    // Volver a orientación vertical para el Directorio
    doc.addPage('letter', 'portrait');
    y = topStartY;
  }

  addSection(`6. Directorio de Emergencias — ${pon.siteName || 'Sede Principal'}`);
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, top: topStartY, bottom: 18 },
    theme: 'grid',
    styles: { fontSize: 7.4, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255] },
    head: [['Categoría', 'Entidad', 'Teléfono', 'Alternativo', 'Estado']],
    body:
      directoryContacts.length > 0
        ? directoryContacts.map(c => [
            c.category,
            c.entityName,
            c.phone || 'Pendiente validar',
            c.alternativePhone || '-',
            c.verifiedByProfessional ? 'Verificado' : 'Pendiente validar'
          ])
        : [['-', 'Pendiente registrar contactos en Directorio de Emergencias', '-', '-', '-']]
  });

  applyInstitutionalPdfChrome(doc, {
    title: pon.title,
    code: pon.code,
    version: pon.version,
    date: pon.approvedDate || new Date().toISOString().slice(0, 10),
    status: pon.status,
    responsible: 'Líder SG-SST / Brigada de Emergencias',
    companyName: organization.name || 'EMPRESA / ORGANIZACIÓN',
    companyNit: organization.nit || 'Por registrar',
    companyLogo: organization.logoUrl
  });

  const fileName = `${pon.code}_${pon.version}.pdf`;
  return { doc, fileName, dataUri: doc.output('datauristring') };
}
