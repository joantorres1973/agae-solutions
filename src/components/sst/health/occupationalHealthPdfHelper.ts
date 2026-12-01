// src/components/sst/health/occupationalHealthPdfHelper.ts
import {
  OccupationalMedicalExamRecord,
  HealthProcedure18Sections,
  MedicalExamType,
  MedicalAptitudeConcept
} from '@/types/occupational-health';
import {
  resolveOrganizationLogo,
  buildControlledDocumentHeaderHtml,
  buildControlledDocumentFooterHtml,
  sanitizeDocumentPersonName
} from '@/components/common/CompanyDocumentLogo';

export interface OrgPrintInfo {
  name: string;
  nit: string;
  logoUrl?: string;
}

export const getExamTypeLabel = (type: MedicalExamType): string => {
  switch (type) {
    case 'INGRESO':
      return 'Evaluación Médica Preocupacional o de Ingreso';
    case 'PERIODICO':
      return 'Evaluación Médica Ocupacional Periódica';
    case 'EGRESO':
      return 'Evaluación Médica Ocupacional de Egreso / Retiro';
    case 'POST_INCAPACIDAD':
      return 'Evaluación Médica Post-Incapacidad';
    case 'CAMBIO_CARGO':
      return 'Evaluación Médica por Cambio de Ocupación / Cargo';
    case 'OTRA':
    default:
      return 'Evaluación Médica Ocupacional Complementaria';
  }
};

export const getAptitudeLabel = (concept: MedicalAptitudeConcept): string => {
  switch (concept) {
    case 'APTO':
      return 'Sin restricciones laborales para el cargo';
    case 'APTO_CON_RECOMENDACIONES':
      return 'Con recomendaciones médicas de salud en el trabajo';
    case 'APTO_CON_RESTRICCIONES_TEMPORALES':
      return 'Con restricciones laborales temporales';
    case 'APTO_CON_RESTRICCIONES_PERMANENTES':
      return 'Con restricciones laborales permanentes';
    case 'NO_APTO':
      return 'Condición que requiere evaluación / reubicación';
  }
};

export const printRecommendationLetterPdf = (
  exam: OccupationalMedicalExamRecord,
  org: OrgPrintInfo,
  options: {
    issuedDate: string;
    versionNumber: number;
    communicatedBy: string;
    communicatedRole: string;
    administrativeInstructions: string;
  }
) => {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=960,height=860');
  if (!win) return;

  const logoSrc = resolveOrganizationLogo(org);

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Carta de Recomendaciones - ${exam.workerName}</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Arial, sans-serif; }
    body { margin: 0; padding: 28px; color: #0f172a; background: #f8fafc; font-size: 12px; line-height: 1.5; }
    .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 32px; position: relative; }
    .toolbar { max-width: 820px; margin: 0 auto 14px auto; background: #0f766e; color: #fff; padding: 10px 16px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; }
    .toolbar button { background: #fff; color: #0f766e; border: none; padding: 6px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 12px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 14px; margin-bottom: 18px; }
    .org-left { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
    .org-logo { max-height: 52px; max-width: 150px; object-fit: contain; display: block; }
    .org-title { font-size: 15px; font-weight: 900; color: #0f172a; text-transform: uppercase; }
    .org-sub { font-size: 11px; font-weight: 700; color: #0f766e; margin-top: 2px; }
    .meta-right { text-align: right; font-size: 11px; color: #475569; }
    .section { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; }
    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #0f766e; border-bottom: 1px solid #f1f5f9; padding-bottom: 5px; margin-bottom: 8px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px 14px; }
    .label { font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; display: block; }
    .val { font-size: 12px; font-weight: 600; color: #0f172a; }
    .box-literal { background: #f8fafc; border-left: 4px solid #0f766e; padding: 10px 12px; border-radius: 6px; white-space: pre-line; }
    .box-admin { background: #f0fdf4; border-left: 4px solid #16a34a; padding: 10px 12px; border-radius: 6px; white-space: pre-line; }
    .legal-note { font-size: 10.5px; color: #475569; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-top: 10px; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 34px; padding-top: 10px; }
    .sig-box { border-top: 1px solid #334155; padding-top: 8px; font-size: 11px; }
    .agae-watermark { position: fixed; bottom: 10px; right: 16px; display: flex; align-items: center; gap: 5px; opacity: 0.25; font-size: 8.5px; font-weight: 700; color: #64748b; pointer-events: none; }
    .agae-watermark img { height: 13px; width: auto; object-fit: contain; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { border: none; padding: 12px; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    ${buildControlledDocumentHeaderHtml({
      org,
      code: 'FT-SGSST-MED-008',
      title: 'CARTA DE COMUNICACIÓN DE RECOMENDACIONES MÉDICAS OCUPACIONALES',
      subtitle: 'Estándares 3.1.4 y 3.1.5 (Res. 0312/2019) • Decreto 1072/2015 • Resolución 1843/2025',
      version: String(options.versionNumber || 1).padStart(3, '0'),
      date: options.issuedDate,
      status: 'VIGENTE',
      responsible: options.communicatedBy || 'Responsable SG-SST',
      toolbarLabel: 'Documento Maestro Controlado (FT-SGSST-MED-008)'
    })}

    <p style="margin: 0 0 12px 0;">
      Estimado(a) colaborador(a), por medio de la presente comunicación administrativa del Sistema de Gestión de Seguridad y Salud en el Trabajo (SG-SST) de <strong>${org.name}</strong>, se notifican formalmente las recomendaciones y/o restricciones emitidas en su evaluación médica ocupacional para su conocimiento, autocuidado y cumplimiento conjunto:
    </p>

    <div class="section">
      <div class="section-title">1. Datos del Trabajador y Referencia de la Evaluación Médica Ocupacional</div>
      <div class="grid-3">
        <div>
          <span class="label">Nombre del trabajador</span>
          <span class="val">${exam.workerName}</span>
        </div>
        <div>
          <span class="label">Identificación</span>
          <span class="val">${exam.documentNumber}</span>
        </div>
        <div>
          <span class="label">Cargo / Área</span>
          <span class="val">${exam.position} • ${exam.area}</span>
        </div>
        <div>
          <span class="label">Tipo de evaluación médica</span>
          <span class="val">${getExamTypeLabel(exam.examType)}</span>
        </div>
        <div>
          <span class="label">Fecha de realización del examen</span>
          <span class="val">${exam.examDate}</span>
        </div>
        <div>
          <span class="label">IPS / Prestador evaluador</span>
          <span class="val">${exam.medicalIpsName}${exam.doctorName ? ` (${exam.doctorName})` : ''}</span>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">2. Recomendaciones Médicas Emitidas por el Profesional (Transcripción Fiel)</div>
      <div class="box-literal">${exam.generalRecommendations || 'Sin recomendaciones específicas registradas.'}</div>
      <div class="grid-2" style="margin-top:8px;">
        <div>
          <span class="label">Concepto emitido</span>
          <span class="val">${getAptitudeLabel(exam.aptitudeConcept)}</span>
        </div>
        <div>
          <span class="label">Vigencia / Temporalidad de las recomendaciones</span>
          <span class="val">${exam.recommendationsValidity || (exam.nextDueDate ? `Hasta próxima evaluación (${exam.nextDueDate})` : 'Permanente / Según control médico')}</span>
        </div>
      </div>
    </div>

    ${exam.hasRestrictions && exam.restrictionsSummary
      ? `<div class="section">
            <div class="section-title">3. Restricciones Laborales Emitidas en el Concepto Médico</div>
            <div class="box-literal">${exam.restrictionsSummary}</div>
          </div>`
      : ''
    }

    <div class="section">
      <div class="section-title">${exam.hasRestrictions && exam.restrictionsSummary ? '4' : '3'}. Indicaciones Administrativas de la Empresa para el Seguimiento SG-SST</div>
      <div class="box-admin">${options.administrativeInstructions}</div>
    </div>

    <div class="legal-note">
      <strong>Nota aclaratoria legal y de confidencialidad:</strong> Las recomendaciones médicas contenidas en este documento corresponden a la transcripción fiel del concepto emitido por el profesional médico ocupacional competente. La presente carta es un instrumento administrativo de comunicación y seguimiento del SG-SST de <strong>${org.name}</strong> y no sustituye el concepto médico ocupacional ni se presenta como un documento clínico firmado por el médico. La custodia de la historia clínica ocupacional reposa exclusivamente en la IPS evaluadora conforme a la normatividad vigente.
    </div>

    <div class="signatures">
      <div class="sig-box">
        <strong>Responsable de Comunicación (SG-SST / Empleador)</strong><br/>
        Nombre: ${sanitizeDocumentPersonName(options.communicatedBy, 'SST', org)}<br/>
        Cargo: ${options.communicatedRole}<br/>
        Fecha: ${options.issuedDate}
      </div>
      <div class="sig-box">
        <strong>Constancia de Recibido del Trabajador</strong><br/>
        Nombre: ${exam.workerName}<br/>
        Identificación: ${exam.documentNumber}<br/>
        Fecha de recibido: ______________________ Firma: ______________________
      </div>
    </div>

    ${buildControlledDocumentFooterHtml({
      org,
      version: String(options.versionNumber || 1).padStart(3, '0'),
      date: options.issuedDate,
      elaboratedBy: options.communicatedBy,
      defaultChangeDescription:
        'Emisión y notificación de recomendaciones médicas ocupacionales conforme al Decreto 1072 de 2015, Resolución 0312 de 2019 (Estándares 3.1.4 y 3.1.5) y Resolución 1843 de 2025.'
    })}

    <div class="agae-watermark">
      <img src="/logo-agae-light.png" alt="AGAE" onerror="this.style.display='none'" />
      <span>Generado en AGAE SOLUTIONS</span>
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
};

export const printHealthProcedurePdf = (
  procedure: HealthProcedure18Sections,
  org: OrgPrintInfo
) => {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=960,height=860');
  if (!win) return;

  const sectionsHtml = procedure.sections
    .map(
      (sec) => `
      <div style="margin-bottom:12px; page-break-inside:avoid;">
        <div style="font-weight:800;font-size:11.5px;color:#0f766e;text-transform:uppercase;margin-bottom:3px;">
          ${sec.number}. ${sec.title}
        </div>
        <div style="font-size:11.5px;color:#1e293b;white-space:pre-line;text-align:justify;">${sec.content}</div>
      </div>`
    )
    .join('');

  const logoSrc = resolveOrganizationLogo(org);

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${procedure.code} - ${procedure.title}</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Arial, sans-serif; }
    body { margin: 0; padding: 24px; color: #0f172a; background: #fff; font-size: 12px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 16px; }
    .agae-watermark { position: fixed; bottom: 10px; right: 16px; display: flex; align-items: center; gap: 5px; opacity: 0.25; font-size: 8.5px; font-weight: 700; color: #64748b; pointer-events: none; }
    .agae-watermark img { height: 13px; width: auto; object-fit: contain; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  ${buildControlledDocumentHeaderHtml({
    org,
    code: procedure.code,
    title: procedure.title,
    subtitle: 'Estándares 3.1.1 al 3.1.7 (Res. 0312/2019) • Decreto 1072/2015 • Resolución 1843/2025',
    version: procedure.version,
    date: procedure.effectiveDate,
    status: 'APROBADO',
    responsible: 'Responsable SG-SST',
    toolbarLabel: `Documento Maestro Controlado (${procedure.code})`
  })}
  ${sectionsHtml}
  ${buildControlledDocumentFooterHtml({
    org,
    version: procedure.version,
    date: procedure.effectiveDate,
    defaultChangeDescription:
      'Emisión oficial del Procedimiento de Gestión de la Salud, Evaluaciones Médicas Ocupacionales y Vigilancia Epidemiológica conforme al Decreto 1072 de 2015, Resolución 0312 de 2019 y Resolución 1843 de 2025.'
  })}
  <div class="agae-watermark">
    <img src="/logo-agae-light.png" alt="AGAE" onerror="this.style.display='none'" />
    <span>AGAE SOLUTIONS</span>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
};

