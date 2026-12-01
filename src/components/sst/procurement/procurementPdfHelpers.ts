import { jsPDF } from 'jspdf';
import {
  ProcurementContractorsState,
  ProcurementRequisition,
  ContractorCompany,
  ContractorPerformanceEvaluation
} from '@/types/procurement';
import {
  resolveOrganizationLogo,
  buildControlledDocumentHeaderHtml,
  buildControlledDocumentFooterHtml,
  sanitizeDocumentPersonName
} from '@/components/common/CompanyDocumentLogo';

interface CompanyHeaderInfo {
  name?: string;
  nit?: string;
  city?: string;
  address?: string;
  logoUrl?: string;
}

const getCompanyInitials = (name: string): string => {
  const cleaned = (name || 'ORG').replace(/\b(S\.?A\.?S\.?|S\.?A\.?|LTDA\.?|E\.?U\.?|BIC)\b/gi, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'ORG';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const getCompanyLogoHtml = (companyName: string, logoUrl?: string | null) => {
  const initials = getCompanyInitials(companyName);
  if (logoUrl) {
    return `<div style="height:46px;max-width:115px;margin:0 auto 4px auto;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:flex;align-items:center;justify-content:center;">
      <img src="${logoUrl}" alt="${companyName}" style="max-height:100%;max-width:100%;object-fit:contain;" />
    </div>`;
  }
  return `<div style="width:42px;height:42px;margin:0 auto 4px auto;background:#1e293b;color:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;">
    ${initials}
  </div>`;
};

const getRequisitionStatusLabel = (req: ProcurementRequisition): string => {
  if (req.requestStatus === 'ENTREGADO' || req.physicalVerificationStatus === 'CONFORME') return 'Entregado';
  if (req.requestStatus === 'CANCELADO' || req.sstConcept === 'RECHAZADO') return 'Cancelado';
  if (req.requestStatus === 'EN_GESTION') return 'En gestión';
  return 'Solicitado';
};

const getThirdPartyTypeLabel = (type?: ContractorCompany['thirdPartyType']): string => {
  if (type === 'PROVEEDOR_BIENES') return 'Proveedor de bienes';
  if (type === 'PROVEEDOR_SERVICIOS') return 'Proveedor de servicios';
  return 'Contratista';
};

const getEvalResultLabel = (res?: ContractorCompany['evaluationResult']): string => {
  if (res === 'APROBADO') return 'Aprobado';
  if (res === 'APROBADO_CON_RESTRICCIONES') return 'Aprobado con restricciones';
  if (res === 'NO_APROBADO') return 'No aprobado';
  return 'Pendiente de evaluación';
};

export function printProcedurePdf(
  procedure: ProcurementContractorsState['procedure'],
  company?: CompanyHeaderInfo
) {
  const win = window.open('', '_blank', 'width=1020,height=820');
  if (!win) return;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const companyName = company?.name || 'MI ORGANIZACIÓN';
  const dateStr = procedure.approvalDate || new Date().toISOString().substring(0, 10);
  const responsible = sanitizeDocumentPersonName(procedure.responsibleName, 'SST', company);
  const approvedBy = sanitizeDocumentPersonName(procedure.approvedBy, 'LEGAL', company);

  const sectionsHtml = procedure.sections
    .map(
      sec => `
      <div class="sec-box">
        <div class="sec-head">
          <span class="sec-num">${sec.numeral}</span>
          <span class="sec-title">${sec.title}</span>
          <span class="sec-law">${sec.legalBasis}</span>
        </div>
        <div class="sec-body">${sec.content.replace(/\n/g, '<br/>')}</div>
      </div>
    `
    )
    .join('');

  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <base href="${origin}/" />
      <title>${procedure.code} - ${procedure.title} - ${companyName}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 24px 24px 44px 24px; color: #0f172a; background: #fff; font-size: 12px; line-height: 1.5; }
        .sec-box { border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 10px; page-break-inside: avoid; }
        .sec-head { background: #f8fafc; padding: 6px 10px; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .sec-num { background: #0f766e; color: #fff; font-weight: 800; font-size: 10px; padding: 2px 6px; border-radius: 4px; }
        .sec-title { font-weight: 800; color: #0f172a; font-size: 11.5px; }
        .sec-law { margin-left: auto; font-size: 9.5px; color: #0f766e; font-weight: 600; }
        .sec-body { padding: 8px 12px; color: #334155; font-size: 11px; text-align: justify; }
        .agae-watermark { position: fixed; bottom: 10px; right: 16px; opacity: 0.22; pointer-events: none; z-index: 9999; }
        .agae-watermark img { height: 24px; width: auto; object-fit: contain; }
        @media print { .no-print { display: none !important; } body { padding: 10px 10px 34px 10px; } }
      </style>
    </head>
    <body>
      ${buildControlledDocumentHeaderHtml({
        org: company,
        code: procedure.code,
        title: procedure.title,
        subtitle: 'Estándares 2.6.1 y 2.7.1 (Res. 0312/2019) • Decreto 1072/2015 Arts. 2.2.4.6.27 y 2.2.4.6.28',
        version: procedure.version,
        date: dateStr,
        status: procedure.status,
        responsible,
        toolbarLabel: `Documento Maestro Controlado (${procedure.code})`
      })}

      ${sectionsHtml}

      ${buildControlledDocumentFooterHtml({
        org: company,
        version: procedure.version,
        date: dateStr,
        elaboratedBy: responsible,
        approvedBy,
        approvedDate: dateStr,
        defaultChangeDescription:
          'Emisión oficial inicial conforme a los Artículos 2.2.4.6.27 y 2.2.4.6.28 del Decreto 1072 de 2015 y Estándares 2.6.1 y 2.7.1 de la Resolución 0312 de 2019.',
        versionHistory: (procedure.versionHistory || []).map((v) => ({
          version: v.version,
          date: v.date,
          author: v.author,
          description: v.changeReason
        }))
      })}

      <div class="agae-watermark">
        <img src="${origin}/logo-agae-light.png" alt="AGAE Solutions" />
      </div>
    </body>
    </html>
  `);
  win.document.close();
}

export function printRequisitionTicketPdf(
  req: ProcurementRequisition,
  company?: CompanyHeaderInfo
) {
  const win = window.open('', '_blank', 'width=920,height=780');
  if (!win) return;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const companyName = company?.name || 'MI ORGANIZACIÓN';
  const companyNit = company?.nit || '900.000.000-1';
  const companyLogo = resolveOrganizationLogo(company) || null;
  const initials = getCompanyInitials(companyName);
  const statusLabel = getRequisitionStatusLabel(req);
  const priorityLabel = req.priority || 'MEDIA';
  const quantityLabel = req.quantity || '1 unidad / lote';
  const responsibleSst = sanitizeDocumentPersonName(req.responsibleSst || req.sstEvaluatorName, 'SST', company);
  const requestedByClean = sanitizeDocumentPersonName(req.requestedBy, 'SST', company);

  const inlineLogoHtml = companyLogo
    ? `<div style="height:48px;max-width:120px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
         <img src="${companyLogo}" alt="${companyName}" style="max-height:100%;max-width:100%;object-fit:contain;" />
       </div>`
    : `<div style="width:44px;height:44px;background:#1e293b;color:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;flex-shrink:0;">
         ${initials}
       </div>`;

  const specsListHtml =
    req.sstTechnicalRequirements && req.sstTechnicalRequirements.length > 0
      ? req.sstTechnicalRequirements.map(item => `<li>${item}</li>`).join('')
      : '<li>Cumplir especificaciones técnicas de seguridad aplicables al elemento o servicio solicitado.</li>';

  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <base href="${origin}/" />
      <title>Ticket Requisición SST ${req.consecutive} - ${companyName}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 24px 24px 44px 24px; color: #0f172a; background: #fff; font-size: 12px; }
        .ticket-card { border: 2px solid #0f766e; border-radius: 10px; overflow: hidden; }
        .ticket-header { background: #f0fdfa; border-bottom: 2px solid #0f766e; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; gap: 14px; }
        .brand { font-size: 17px; font-weight: 900; color: #0f172a; text-transform: uppercase; }
        .brand-sub { font-size: 10.5px; font-weight: 800; color: #0f766e; text-transform: uppercase; margin-top: 2px; }
        .ticket-badge { text-align: right; }
        .ticket-num { font-size: 16px; font-weight: 900; color: #0f172a; background: #fff; border: 1px solid #0f766e; padding: 4px 12px; border-radius: 6px; display: inline-block; }
        .section { padding: 14px 20px; border-bottom: 1px solid #e2e8f0; }
        .section-title { font-size: 11px; font-weight: 800; color: #0f766e; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 0.4px; }
        .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .field-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 10px; }
        .field-label { font-size: 9.5px; font-weight: 700; color: #64748b; text-transform: uppercase; }
        .field-val { font-size: 12px; font-weight: 700; color: #0f172a; margin-top: 2px; }
        .specs-list { margin: 6px 0 0 18px; padding: 0; }
        .specs-list li { margin-bottom: 4px; color: #1e293b; font-size: 11.5px; }
        .sig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 18px 20px; background: #f8fafc; }
        .sig-box { border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; padding: 12px; text-align: center; }
        .sig-line { border-top: 1px solid #334155; margin-top: 36px; padding-top: 6px; font-weight: 700; font-size: 11px; }
        .agae-watermark { position: fixed; bottom: 10px; right: 16px; opacity: 0.22; pointer-events: none; z-index: 9999; }
        .agae-watermark img { height: 24px; width: auto; object-fit: contain; }
        @media print { .no-print { display: none !important; } body { padding: 8px 8px 34px 8px; } }
      </style>
    </head>
    <body>
      ${buildControlledDocumentHeaderHtml({
        org: company,
        code: req.consecutive,
        title: `TICKET DE REQUISICIÓN Y ESPECIFICACIONES TÉCNICAS SST`,
        subtitle: 'Estándar 2.6.1 (Res. 0312/2019) • Decreto 1072 de 2015 Art. 2.2.4.6.27',
        version: '001',
        date: req.requestDate,
        status: statusLabel.toUpperCase(),
        responsible: responsibleSst,
        toolbarLabel: `Documento Maestro Controlado (${req.consecutive})`
      })}

      <div class="ticket-card">
        <div class="section">
          <div class="section-title">1. Información del Solicitante y Prioridad</div>
          <div class="grid-3">
            <div class="field-box">
              <div class="field-label">Fecha de Solicitud</div>
              <div class="field-val">${req.requestDate}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Área Solicitante</div>
              <div class="field-val">${req.department}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Nombre del Solicitante</div>
              <div class="field-val">${requestedByClean}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Categoría SST</div>
              <div class="field-val">${req.category.replace(/_/g, ' ')}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Prioridad</div>
              <div class="field-val">${priorityLabel}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Responsable SST</div>
              <div class="field-val">${responsibleSst}</div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">2. Elemento, Equipo o Servicio Requerido y Justificación</div>
          <div class="grid-2" style="margin-bottom:10px;">
            <div class="field-box">
              <div class="field-label">Elemento, Equipo o Servicio Requerido</div>
              <div class="field-val">${req.title}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Cantidad Solicitada</div>
              <div class="field-val">${quantityLabel}</div>
            </div>
          </div>
          <div class="field-box">
            <div class="field-label">Justificación de la Necesidad en SST</div>
            <div class="field-val" style="font-weight:500;line-height:1.45;">${req.description || 'Requerimiento operativo para control de riesgos en Seguridad y Salud en el Trabajo.'}</div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">3. Especificaciones Técnicas y Requisitos Obligatorios de SST</div>
          <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:6px;padding:10px 14px;">
            <div style="font-size:10.5px;font-weight:700;color:#0f766e;margin-bottom:4px;">
              El área de Compras debe exigir al proveedor el cumplimiento estricto de los siguientes criterios técnicos de SST:
            </div>
            <ul class="specs-list">
              ${specsListHtml}
            </ul>
          </div>
          ${
            req.generalObservations || req.sstConceptObservations
              ? `<div class="field-box" style="margin-top:10px;">
                  <div class="field-label">Observaciones de SST</div>
                  <div class="field-val" style="font-weight:500;">${req.generalObservations || req.sstConceptObservations}</div>
                </div>`
              : ''
          }
        </div>

        <div class="section">
          <div class="section-title">4. Control de Recepción, Entrega Física y Trazabilidad de Correo</div>
          <div class="grid-2">
            <div class="field-box">
              <div class="field-label">Fecha de Entrega / Recepción</div>
              <div class="field-val">${req.deliveryDate || req.physicalVerificationDate || 'Pendiente de recepción'}</div>
            </div>
            <div class="field-box">
              <div class="field-label">Observaciones de Entrega y Conformidad SST</div>
              <div class="field-val" style="font-weight:500;">${req.deliveryNotes || req.physicalVerificationNotes || 'Espacio para verificación al momento de recibir el elemento o servicio.'}</div>
            </div>
          </div>
          ${
            req.purchasesEmail || req.systemTraceEmail
              ? `<div class="grid-3" style="margin-top:10px;">
                  <div class="field-box">
                    <div class="field-label">Enviado a (Destinatario Compras)</div>
                    <div class="field-val" style="font-size:11px;">${req.purchasesRecipientName ? `${req.purchasesRecipientName} (${req.purchasesEmail || ''})` : req.purchasesEmail || 'Registrado'}</div>
                  </div>
                  <div class="field-box">
                    <div class="field-label">Copia Trazabilidad (Responsable Sistema)</div>
                    <div class="field-val" style="font-size:11px;">${req.systemTraceName ? `${req.systemTraceName} (${req.systemTraceEmail || ''})` : req.systemTraceEmail || responsibleSst}</div>
                  </div>
                  <div class="field-box">
                    <div class="field-label">Fecha y Hora de Envío</div>
                    <div class="field-val" style="font-size:11px;">${req.sentToPurchasesAt || req.requestDate}</div>
                  </div>
                </div>`
              : ''
          }
        </div>

        <div class="sig-grid">
          <div class="sig-box">
            <div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;">Solicitado por (Área)</div>
            <div class="sig-line">${requestedByClean}</div>
            <div style="font-size:10px;color:#64748b;">${req.department}</div>
          </div>
          <div class="sig-box">
            <div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;">Validado por Responsable SST</div>
            <div class="sig-line">${responsibleSst}</div>
            <div style="font-size:10px;color:#64748b;">Especificaciones SST verificadas</div>
          </div>
          <div class="sig-box">
            <div style="font-size:9.5px;font-weight:700;color:#64748b;text-transform:uppercase;">Constancia de Recepción / Entrega</div>
            <div class="sig-line">Firma y Fecha de Recibido Conforme</div>
            <div style="font-size:10px;color:#64748b;">Compras / Almacén / Usuario Final</div>
          </div>
        </div>
      </div>

      ${buildControlledDocumentFooterHtml({
        org: company,
        version: '001',
        date: req.requestDate,
        elaboratedBy: responsibleSst,
        defaultChangeDescription:
          'Emisión de especificaciones técnicas SST en compras y adquisiciones conforme al Decreto 1072 de 2015 Art. 2.2.4.6.27 y Estándar 2.6.1 de la Resolución 0312 de 2019.'
      })}

      <div class="agae-watermark">
        <img src="${origin}/logo-agae-light.png" alt="AGAE Solutions" />
      </div>
    </body>
    </html>
  `);
  win.document.close();
}

export function printFollowUpEvaluationHistoryPdf(
  contractors: ContractorCompany[],
  evaluations: ContractorPerformanceEvaluation[],
  company?: CompanyHeaderInfo,
  singleContractor?: ContractorCompany
) {
  const win = window.open('', '_blank', 'width=1040,height=840');
  if (!win) return;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const companyName = company?.name || 'MI ORGANIZACIÓN';
  const companyNit = company?.nit || '900.000.000-1';
  const companyLogo = resolveOrganizationLogo(company) || null;
  const initials = getCompanyInitials(companyName);
  const targetContractors = singleContractor ? [singleContractor] : contractors;
  const nowStr = new Date().toISOString().substring(0, 10);

  const inlineLogoHtml = companyLogo
    ? `<div style="height:48px;max-width:120px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
         <img src="${companyLogo}" alt="${companyName}" style="max-height:100%;max-width:100%;object-fit:contain;" />
       </div>`
    : `<div style="width:44px;height:44px;background:#1e293b;color:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;flex-shrink:0;">
         ${initials}
       </div>`;

  const thirdPartyBlocks = targetContractors
    .map(c => {
      const criteriaRows = (c.dynamicCriteria || [])
        .map(
          crit => `
          <tr>
            <td>${crit.requirement}</td>
            <td style="font-size:10px;color:#475569;">${crit.legalBasis}</td>
            <td style="text-align:center;font-weight:800;">
              ${crit.compliance === 'CUMPLE' ? 'CUMPLE' : crit.compliance === 'NO_CUMPLE' ? 'NO CUMPLE' : 'NO APLICA'}
            </td>
            <td>${crit.evidenceText || ''}${crit.observations ? ` — ${crit.observations}` : ''}</td>
          </tr>
        `
        )
        .join('');

      const docsRows = (c.documents || [])
        .map(
          d => `
          <tr>
            <td>${d.name}</td>
            <td>${d.type}</td>
            <td style="text-align:center;">${d.expirationDate || 'Sin vencimiento'}</td>
            <td>${d.fileReference}</td>
          </tr>
        `
        )
        .join('');

      const relEvals = evaluations.filter(ev => ev.contractorId === c.id);
      const evalRows = relEvals
        .map(
          ev => `
          <tr>
            <td>${ev.consecutive}</td>
            <td>${ev.evaluationDate}</td>
            <td>${ev.evaluatedPeriod}</td>
            <td style="text-align:center;font-weight:800;">${ev.totalScore}% (${ev.rating})</td>
            <td>${sanitizeDocumentPersonName(ev.evaluatorName, 'SST', company)}</td>
            <td>${ev.recommendations}</td>
          </tr>
        `
        )
        .join('');

      return `
        <div class="tp-card">
          <div class="tp-head">
            <div>
              <div style="font-size:14px;font-weight:800;color:#0f172a;">${c.companyName} <span style="font-size:11px;color:#475569;">(NIT: ${c.nit})</span></div>
              <div style="font-size:11px;color:#334155;">
                <strong>Tipo:</strong> ${getThirdPartyTypeLabel(c.thirdPartyType)} •
                <strong>Servicio/Actividad:</strong> ${c.serviceCategory} •
                <strong>Contacto:</strong> ${c.legalRepresentative} (${c.contactEmail})
              </div>
              <div style="font-size:10.5px;color:#475569;margin-top:2px;">
                ¿Ingresa a instalaciones?: <strong>${c.entersFacilities !== false ? 'Sí' : 'No'}</strong> |
                ¿Con trabajadores?: <strong>${c.hasWorkersOnSite !== false ? 'Sí' : 'No'}</strong> |
                ¿Tareas de alto riesgo?: <strong>${c.performsHighRiskTasks ? 'Sí' : 'No'}</strong>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;">Resultado Evaluación SST</div>
              <div style="font-size:13px;font-weight:900;color:#0f172a;">${getEvalResultLabel(c.evaluationResult).toUpperCase()}</div>
              <div style="font-size:10px;color:#475569;">Puntaje SST: ${c.lastSstAuditScore}% • Evaluador: ${sanitizeDocumentPersonName(c.evaluatedBy, 'SST', company)}</div>
            </div>
          </div>

          ${
            c.evaluationJustification || c.observations
              ? `<div style="padding:8px 12px;background:#f8fafc;border-bottom:1px solid #e2e8f0;font-size:11px;">
                  <strong>Justificación / Observaciones SST:</strong> ${c.evaluationJustification || c.observations}
                </div>`
              : ''
          }

          ${
            criteriaRows
              ? `<div style="padding:10px 12px;">
                  <div style="font-size:10.5px;font-weight:800;color:#0f766e;text-transform:uppercase;margin-bottom:4px;">Criterios Evaluados Según Perfil del Tercero</div>
                  <table>
                    <thead>
                      <tr>
                        <th style="width:38%;">Criterio / Requisito SST</th>
                        <th style="width:18%;">Base Legal</th>
                        <th style="width:12%;">Calificación</th>
                        <th>Evidencia y Observaciones</th>
                      </tr>
                    </thead>
                    <tbody>${criteriaRows}</tbody>
                  </table>
                </div>`
              : ''
          }

          ${
            docsRows
              ? `<div style="padding:6px 12px 10px 12px;">
                  <div style="font-size:10.5px;font-weight:800;color:#0f766e;text-transform:uppercase;margin-bottom:4px;"> Soportes Documentales y Control de Vencimientos</div>
                  <table>
                    <thead>
                      <tr>
                        <th>Documento / Evidencia</th>
                        <th>Categoría</th>
                        <th>Vencimiento</th>
                        <th>Referencia Archivo</th>
                      </tr>
                    </thead>
                    <tbody>${docsRows}</tbody>
                  </table>
                </div>`
              : ''
          }

          ${
            evalRows
              ? `<div style="padding:6px 12px 10px 12px;">
                  <div style="font-size:10.5px;font-weight:800;color:#0f766e;text-transform:uppercase;margin-bottom:4px;">Historial de Evaluaciones Periódicas de Desempeño</div>
                  <table>
                    <thead>
                      <tr>
                        <th>Código</th>
                        <th>Fecha</th>
                        <th>Periodo</th>
                        <th>Calificación</th>
                        <th>Evaluador</th>
                        <th>Conclusiones / Compromisos</th>
                      </tr>
                    </thead>
                    <tbody>${evalRows}</tbody>
                  </table>
                </div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <base href="${origin}/" />
      <title>Historial de Evaluación y Seguimiento de Terceros SST - ${companyName}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 22px 22px 44px 22px; color: #0f172a; background: #fff; font-size: 11.5px; }
        .header { border: 2px solid #0f766e; background: #f0fdfa; padding: 14px 18px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 14px; }
        .tp-card { border: 1px solid #cbd5e1; border-radius: 8px; margin-bottom: 16px; page-break-inside: avoid; overflow: hidden; }
        .tp-head { background: #f1f5f9; padding: 10px 14px; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
        th { background: #f8fafc; font-weight: 800; text-transform: uppercase; font-size: 9.5px; color: #334155; }
        .agae-watermark { position: fixed; bottom: 10px; right: 16px; opacity: 0.22; pointer-events: none; z-index: 9999; }
        .agae-watermark img { height: 24px; width: auto; object-fit: contain; }
        @media print { .no-print { display: none !important; } body { padding: 8px 8px 34px 8px; } }
      </style>
    </head>
    <body>
      ${buildControlledDocumentHeaderHtml({
        org: company,
        code: 'FT-SGSST-ADQ-002',
        title: 'SEGUIMIENTO Y EVALUACIÓN SST DE PROVEEDORES Y CONTRATISTAS',
        subtitle: 'Estándares 2.6.1 y 2.7.1 (Res. 0312/2019) • Decreto 1072/2015 Arts. 2.2.4.6.27 y 2.2.4.6.28',
        version: '001',
        date: nowStr,
        status: `${targetContractors.length} TERCERO(S)`,
        responsible: 'Responsable SG-SST',
        toolbarLabel: 'Documento Maestro Controlado (FT-SGSST-ADQ-002)'
      })}

      ${thirdPartyBlocks}

      ${buildControlledDocumentFooterHtml({
        org: company,
        version: '001',
        date: nowStr,
        defaultChangeDescription:
          'Informe oficial de evaluación y seguimiento SST de proveedores y contratistas conforme al Decreto 1072 de 2015 Arts. 2.2.4.6.27 y 2.2.4.6.28 y Estándares 2.6.1 y 2.7.1 de la Resolución 0312 de 2019.'
      })}

      <div class="agae-watermark">
        <img src="${origin}/logo-agae-light.png" alt="AGAE Solutions" />
      </div>
    </body>
    </html>
  `);
  win.document.close();
}

export function generateRequisitionTicketPdfBase64(
  req: ProcurementRequisition,
  company?: CompanyHeaderInfo,
  traceOverride?: {
    toEmail?: string;
    toName?: string;
    systemTraceEmail?: string;
    systemTraceName?: string;
    sentAt?: string;
  }
): { base64: string; fileName: string } {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const companyName = (company?.name || 'MI ORGANIZACIÓN').toUpperCase();
  const companyNit = company?.nit || '';
  const companyLogo = resolveOrganizationLogo(company);
  const statusLabel = getRequisitionStatusLabel(req).toUpperCase();
  const priorityLabel = req.priority || 'MEDIA';
  const quantityLabel = req.quantity || '1 unidad / lote';
  const responsibleSst = sanitizeDocumentPersonName(req.responsibleSst || req.sstEvaluatorName, 'SST', company);
  const requestedByClean = sanitizeDocumentPersonName(req.requestedBy, 'SST', company);

  const toEmailFinal = traceOverride?.toEmail || req.purchasesEmail || '';
  const toNameFinal = traceOverride?.toName || req.purchasesRecipientName || 'Área de Compras';
  const traceEmailFinal = traceOverride?.systemTraceEmail || req.systemTraceEmail || '';
  const traceNameFinal = traceOverride?.systemTraceName || req.systemTraceName || responsibleSst;
  const sentAtFinal = traceOverride?.sentAt || req.sentToPurchasesAt || new Date().toISOString().replace('T', ' ').substring(0, 19);

  // Encabezado Oficial Controlado con Logo en la parte superior izquierda encima del nombre
  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.5);
  doc.roundedRect(12, 12, 186, 30, 2, 2);

  let orgTextY = 20;
  if (companyLogo && companyLogo.startsWith('data:image/')) {
    try {
      const format = companyLogo.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(companyLogo, format, 15, 14, 28, 13, undefined, 'FAST');
      orgTextY = 31;
    } catch {
      orgTextY = 20;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(companyName.substring(0, 34), 15, orgTextY);
  if (companyNit) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`NIT: ${companyNit}`, 15, orgTextY + 4.5);
  }

  // Líneas divisoras verticales del encabezado
  doc.setDrawColor(203, 213, 225);
  doc.line(68, 12, 68, 42);
  doc.line(152, 12, 152, 42);

  // Título central
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 118, 110);
  doc.text('SISTEMA DE GESTIÓN SG-SST', 110, 19, { align: 'center' });
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TICKET DE REQUISICIÓN Y', 110, 25.5, { align: 'center' });
  doc.text('ESPECIFICACIONES TÉCNICAS SST', 110, 30.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Estándar 2.6.1 (Res. 0312/2019) • Dec. 1072 Art. 2.2.4.6.27', 110, 36.5, { align: 'center' });

  // Metadatos derecha
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`Código: ${req.consecutive}`, 155, 18.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Versión: 001`, 155, 24);
  doc.text(`Fecha: ${req.requestDate}`, 155, 29.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 118, 110);
  doc.text(`Estado: ${statusLabel}`, 155, 35);

  let y = 48;

  // SECCIÓN 1
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(15, 118, 110);
  doc.roundedRect(12, y, 186, 7, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 118, 110);
  doc.text('1. INFORMACIÓN DEL SOLICITANTE Y PRIORIDAD', 15, y + 4.8);
  y += 10;

  const drawFieldBox = (x: number, top: number, w: number, h: number, label: string, val: string) => {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, top, w, h, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(label.toUpperCase(), x + 2.5, top + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(val || '-', w - 5);
    doc.text(lines.slice(0, 2), x + 2.5, top + 8.8);
  };

  drawFieldBox(12, y, 60, 13, 'Fecha de Solicitud', req.requestDate);
  drawFieldBox(75, y, 60, 13, 'Área Solicitante', req.department);
  drawFieldBox(138, y, 60, 13, 'Nombre del Solicitante', requestedByClean);
  y += 15;

  drawFieldBox(12, y, 60, 13, 'Categoría SST', req.category.replace(/_/g, ' '));
  drawFieldBox(75, y, 60, 13, 'Prioridad', priorityLabel);
  drawFieldBox(138, y, 60, 13, 'Responsable SG-SST', responsibleSst);
  y += 17;

  // SECCIÓN 2
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(15, 118, 110);
  doc.roundedRect(12, y, 186, 7, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 118, 110);
  doc.text('2. ELEMENTO, EQUIPO O SERVICIO REQUERIDO Y JUSTIFICACIÓN', 15, y + 4.8);
  y += 10;

  drawFieldBox(12, y, 123, 13, 'Elemento, Equipo o Servicio Requerido', req.title);
  drawFieldBox(138, y, 60, 13, 'Cantidad Solicitada', quantityLabel);
  y += 15;

  const justText = req.description || 'Requerimiento operativo para control de riesgos en Seguridad y Salud en el Trabajo.';
  const justLines = doc.splitTextToSize(justText, 180);
  const justBoxH = Math.max(15, 7 + justLines.length * 4.2);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(12, y, 186, justBoxH, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('JUSTIFICACIÓN DE LA NECESIDAD EN SST', 14.5, y + 4.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(justLines, 14.5, y + 9);
  y += justBoxH + 4;

  // SECCIÓN 3
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(15, 118, 110);
  doc.roundedRect(12, y, 186, 7, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 118, 110);
  doc.text('3. ESPECIFICACIONES TÉCNICAS Y REQUISITOS OBLIGATORIOS DE SST', 15, y + 4.8);
  y += 10;

  const specs =
    req.sstTechnicalRequirements && req.sstTechnicalRequirements.length > 0
      ? req.sstTechnicalRequirements
      : ['Cumplir especificaciones técnicas de seguridad aplicables al elemento o servicio solicitado.'];

  const specLinesAll: string[] = [];
  specs.forEach(sp => {
    const wrapped = doc.splitTextToSize(`• ${sp}`, 178);
    specLinesAll.push(...wrapped);
  });

  const specBoxH = Math.max(18, 9 + specLinesAll.length * 4.2);
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(153, 246, 228);
  doc.roundedRect(12, y, 186, specBoxH, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 118, 110);
  doc.text(
    'El área de Compras debe exigir al proveedor el cumplimiento estricto de los siguientes criterios técnicos SST:',
    14.5,
    y + 4.8
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(15, 23, 42);
  doc.text(specLinesAll, 15, y + 9.5);
  y += specBoxH + 4;

  // SECCIÓN 4
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(15, 118, 110);
  doc.roundedRect(12, y, 186, 7, 1, 1, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 118, 110);
  doc.text('4. CONTROL DE RECEPCIÓN Y TRAZABILIDAD DE ENVÍO', 15, y + 4.8);
  y += 10;

  drawFieldBox(12, y, 91, 13, 'Destinatario (Compras / Proveedor)', `${toNameFinal} (${toEmailFinal || 'Registrado'})`);
  drawFieldBox(
    107,
    y,
    91,
    13,
    'Responsable del Sistema / Fecha Envío',
    `${traceNameFinal}${traceEmailFinal ? ` (${traceEmailFinal})` : ''} • ${sentAtFinal}`
  );
  y += 17;

  // FIRMAS
  const sigW = 59;
  const sigH = 22;
  const drawSig = (x: number, title: string, name: string, sub: string) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, y, sigW, sigH, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(title.toUpperCase(), x + sigW / 2, y + 4.5, { align: 'center' });
    doc.setDrawColor(51, 65, 85);
    doc.line(x + 5, y + 14.5, x + sigW - 5, y + 14.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(name.substring(0, 32), x + sigW / 2, y + 18, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(sub.substring(0, 34), x + sigW / 2, y + 21, { align: 'center' });
  };

  drawSig(12, 'Solicitado por (Área)', requestedByClean, req.department);
  drawSig(75.5, 'Validado por Responsable SST', responsibleSst, 'Especificaciones SST verificadas');
  drawSig(139, 'Constancia de Recepción', 'Firma y Fecha de Recibido', 'Compras / Almacén / Usuario');

  const dataUri = doc.output('datauristring');
  const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
  const cleanCode = (req.consecutive || 'REQ-SST').replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    base64,
    fileName: `Ticket_${cleanCode}.pdf`
  };
}
