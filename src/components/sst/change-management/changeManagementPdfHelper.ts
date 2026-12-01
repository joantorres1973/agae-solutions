import { ChangeManagementRecord, ChangeProcedure18Sections, ChangeSourceType, ChangeStatus } from '@/types/change-management';
import {
  resolveOrganizationLogo,
  buildControlledDocumentHeaderHtml,
  buildControlledDocumentFooterHtml,
  sanitizeDocumentPersonName
} from '@/components/common/CompanyDocumentLogo';

export const getChangeCategoryLabel = (sourceType: ChangeSourceType): string => {
  const map: Record<ChangeSourceType, string> = {
    PROCESOS: 'Procesos',
    INSTALACIONES: 'Instalaciones',
    EQUIPOS: 'Equipos',
    MAQUINARIA: 'Maquinaria',
    METODOS_TRABAJO: 'Métodos de trabajo',
    PERSONAL: 'Personal',
    SUSTANCIAS_QUIMICAS: 'Sustancias químicas',
    TECNOLOGIA: 'Tecnología',
    NORMATIVIDAD: 'Normatividad',
    NUEVO_PROCESO: 'Procesos',
    METODO_TRABAJO: 'Métodos de trabajo',
    INSTALACIONES_LOCATIVAS: 'Instalaciones',
    MAQUINARIA_EQUIPOS: 'Maquinaria y equipos',
    CAMBIO_ORGANIZACIONAL: 'Personal / Organizacional',
    CARGOS_CRITICOS: 'Personal (Cargos críticos)',
    NUEVA_LEGISLACION: 'Normatividad',
    AVANCE_TECNOLOGICO: 'Tecnología',
    EMERGENCIA_SANITARIA: 'Condiciones externas / Sanitarias',
    PROVEEDORES_CRITICOS: 'Procesos / Proveedores'
  };
  return map[sourceType] || sourceType;
};

export const normalizeChangeStatus = (
  status: ChangeStatus
): 'RADICADO' | 'EN_EVALUACION' | 'PENDIENTE_CONTROLES' | 'AUTORIZADO' | 'EN_IMPLEMENTACION' | 'CERRADO' | 'RECHAZADO' | 'CANCELADO' => {
  if (status === 'RADICADO' || status === 'SOLICITADO') return 'RADICADO';
  if (status === 'EN_EVALUACION' || status === 'EVALUACION_SST') return 'EN_EVALUACION';
  if (status === 'PENDIENTE_CONTROLES' || status === 'CONCEPTO_COPASST') return 'PENDIENTE_CONTROLES';
  if (status === 'AUTORIZADO' || status === 'APROBADO_CON_PLAN') return 'AUTORIZADO';
  if (status === 'EN_IMPLEMENTACION' || status === 'VERIFICACION_POST') return 'EN_IMPLEMENTACION';
  if (status === 'CERRADO' || status === 'CERRADO_EFECTIVO') return 'CERRADO';
  if (status === 'CANCELADO') return 'CANCELADO';
  return 'RECHAZADO';
};

export const getNormalizedStatusLabel = (status: ChangeStatus): string => {
  const norm = normalizeChangeStatus(status);
  const labels = {
    RADICADO: 'Radicado',
    EN_EVALUACION: 'En evaluación',
    PENDIENTE_CONTROLES: 'Pendiente de controles',
    AUTORIZADO: 'Autorizado',
    EN_IMPLEMENTACION: 'En implementación',
    CERRADO: 'Cerrado',
    RECHAZADO: 'Rechazado',
    CANCELADO: 'Cancelado'
  };
  return labels[norm];
};

const getCompanyInitials = (name: string): string => {
  const cleaned = (name || 'ORG').replace(/\b(S\.?A\.?S\.?|S\.?A\.?|LTDA\.?|E\.?U\.?|BIC)\b/gi, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'ORG';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

export function printChangeDossierPdf(
  record: ChangeManagementRecord,
  orgInfo?: { name?: string; nit?: string; logoUrl?: string },
  relatedLabels?: {
    linkedHazards?: string[];
    linkedDocuments?: string[];
    linkedWorkPlan?: string[];
    linkedTrainings?: string[];
  }
) {
  const win = window.open('', '_blank', 'width=1020,height=840');
  if (!win) return;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const companyName = orgInfo?.name || 'MI ORGANIZACIÓN';
  const companyNit = orgInfo?.nit || '900.000.000-1';
  const companyLogo = resolveOrganizationLogo(orgInfo) || null;
  const initials = getCompanyInitials(companyName);
  const statusLabel = getNormalizedStatusLabel(record.status);
  const categoryLabel = getChangeCategoryLabel(record.sourceType);
  const hasImpact = record.hasSstImpact !== false;

  const companyLogoHtml = companyLogo
    ? `<div style="height:48px;max-width:120px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
         <img src="${companyLogo}" alt="${companyName}" style="max-height:100%;max-width:100%;object-fit:contain;" />
       </div>`
    : `<div style="width:44px;height:44px;background:#1e293b;color:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;flex-shrink:0;">
         ${initials}
       </div>`;

  const hazardsHtml =
    record.hazardAssessments.length > 0
      ? record.hazardAssessments
          .map(
            h => `
          <tr>
            <td><strong>${h.hazardCategory}</strong><br/>${h.specificHazard}</td>
            <td>${h.potentialHarm}</td>
            <td style="text-align:center;">${h.inherentRisk.replace(/_/g, ' ')}</td>
            <td>
              ${h.hierarchyControls.engineering ? `<div><strong>Ing:</strong> ${h.hierarchyControls.engineering}</div>` : ''}
              ${h.hierarchyControls.administrative ? `<div><strong>Adm:</strong> ${h.hierarchyControls.administrative}</div>` : ''}
              ${h.hierarchyControls.epp ? `<div><strong>EPP:</strong> ${h.hierarchyControls.epp}</div>` : ''}
            </td>
            <td>${sanitizeDocumentPersonName(h.responsible || record.requesterName, 'SST', orgInfo)}<br/><span style="font-size:10px;color:#64748b;">Fecha: ${h.dueDate || record.targetImplementationDate}</span></td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:#64748b;">${
          !hasImpact
            ? 'Cambio evaluado sin impacto crítico en SST (revisión simplificada).'
            : 'Sin peligros adicionales registrados.'
        }</td></tr>`;

  const controlsHtml =
    record.transitionPlan.length > 0
      ? record.transitionPlan
          .map(
            t => `
          <tr>
            <td>${t.description}</td>
            <td>${t.category.replace(/_/g, ' ')}</td>
            <td>${sanitizeDocumentPersonName(t.responsible, 'SST', orgInfo)}</td>
            <td style="text-align:center;">${t.deadline}</td>
            <td style="text-align:center;font-weight:700;">${t.status}</td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:#64748b;">No se registraron medidas adicionales en el plan de controles.</td></tr>`;

  const evidencesHtml =
    record.evidences && record.evidences.length > 0
      ? record.evidences
          .map(ev => `<li><strong>[${ev.stage}]</strong> ${ev.name} — Ref: ${ev.fileRef} (${ev.date})</li>`)
          .join('')
      : '<li>Soportes integrados en el expediente digital.</li>';

  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <base href="${origin}/" />
      <title>Expediente Gestión del Cambio ${record.code} - ${companyName}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 22px 22px 42px 22px; color: #0f172a; background: #fff; font-size: 11.5px; line-height: 1.45; position: relative; }
        .header { border: 2px solid #0f766e; background: #f0fdfa; border-radius: 8px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; gap: 14px; }
        .header-left { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
        .sec { border: 1px solid #cbd5e1; border-radius: 8px; margin-bottom: 12px; overflow: hidden; page-break-inside: avoid; }
        .sec-title { background: #f1f5f9; padding: 8px 12px; font-weight: 800; font-size: 11px; text-transform: uppercase; color: #0f766e; border-bottom: 1px solid #cbd5e1; }
        .sec-body { padding: 10px 12px; }
        .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 9px; }
        .lbl { font-size: 9.5px; font-weight: 700; color: #64748b; text-transform: uppercase; }
        .val { font-size: 11.5px; font-weight: 700; color: #0f172a; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; font-size: 10.5px; margin-top: 6px; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; vertical-align: top; }
        th { background: #f8fafc; font-size: 9.5px; text-transform: uppercase; color: #334155; }
        .sig-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-top: 18px; page-break-inside: avoid; }
        .sig-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; text-align: center; }
        .sig-line { border-top: 1px solid #334155; margin-top: 32px; padding-top: 5px; font-weight: 700; }
        .agae-watermark { position: fixed; bottom: 10px; right: 16px; opacity: 0.22; pointer-events: none; z-index: 9999; }
        .agae-watermark img { height: 24px; width: auto; object-fit: contain; }
        @media print { .no-print { display: none !important; } body { padding: 8px 8px 32px 8px; } }
      </style>
    </head>
    <body>
      ${buildControlledDocumentHeaderHtml({
        org: orgInfo,
        code: record.code,
        title: `EXPEDIENTE DE GESTIÓN DEL CAMBIO EN SST: ${record.title}`,
        subtitle: 'Estándar 2.8.1 (Res. 0312/2019) • Decreto 1072 de 2015 Art. 2.2.4.6.26',
        version: '001',
        date: record.requestDate,
        status: statusLabel.toUpperCase(),
        responsible: record.signatures.sstLeaderName || record.requesterName || 'Responsable SG-SST',
        toolbarLabel: `Documento Maestro Controlado (${record.code})`
      })}

      <div class="sec">
        <div class="sec-title">A. Radicación e Identificación del Cambio</div>
        <div class="sec-body">
          <div class="grid-3" style="margin-bottom:8px;">
            <div class="box"><div class="lbl">Tipo de Cambio</div><div class="val">${record.category === 'INTERNO' ? 'Interno' : 'Externo'}</div></div>
            <div class="box"><div class="lbl">Categoría</div><div class="val">${categoryLabel}</div></div>
            <div class="box"><div class="lbl">Área Involucrada</div><div class="val">${record.areaAffected}</div></div>
            <div class="box"><div class="lbl">Responsable</div><div class="val">${sanitizeDocumentPersonName(record.requesterName, 'SST', orgInfo)} (${record.requesterRole})</div></div>
            <div class="box"><div class="lbl">Fecha Prevista Implementación</div><div class="val">${record.targetImplementationDate}</div></div>
            <div class="box"><div class="lbl">¿Genera Impacto en SST?</div><div class="val">${hasImpact ? 'Sí requiere evaluación de peligros y controles' : 'Sin impacto crítico en SST'}</div></div>
          </div>
          <div class="box" style="margin-bottom:6px;">
            <div class="lbl">Descripción del Cambio (${record.title})</div>
            <div class="val" style="font-weight:500;">${record.description}</div>
          </div>
          <div class="grid-2">
            <div class="box">
              <div class="lbl">Justificación</div>
              <div class="val" style="font-weight:500;">${record.justification}</div>
            </div>
            <div class="box">
              <div class="lbl">Posibles Impactos en SST</div>
              <div class="val" style="font-weight:500;">${record.possibleSstImpacts || record.noImpactJustification || 'Evaluados en la sección de identificación de peligros.'}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="sec">
        <div class="sec-title">B. Evaluación SST, Peligros Relacionados y Medidas de Prevención y Control</div>
        <div class="sec-body">
          ${
            !hasImpact
              ? `<div class="box">
                  <div class="lbl">Justificación de Cambio sin Impacto en SST y Revisión</div>
                  <div class="val" style="font-weight:500;">${record.noImpactJustification || 'Se verificó que el cambio no introduce peligros nuevos ni modifica los existentes.'}</div>
                  <div style="font-size:10px;color:#475569;margin-top:4px;">Revisado por: <strong>${record.noImpactReviewedBy || record.signatures.sstLeaderName}</strong></div>
                </div>`
              : `
                ${
                  relatedLabels?.linkedHazards && relatedLabels.linkedHazards.length > 0
                    ? `<div class="box" style="margin-bottom:8px;">
                        <div class="lbl">Peligros Relacionados de la Matriz de Peligros (IPEVR)</div>
                        <div class="val" style="font-weight:600;font-size:11px;">${relatedLabels.linkedHazards.join(' • ')}</div>
                      </div>`
                    : ''
                }
                <div style="font-weight:800;font-size:10.5px;color:#334155;margin-bottom:4px;">Peligros Nuevos o Modificados y Valoración de Riesgos:</div>
                <table>
                  <thead>
                    <tr>
                      <th>Peligro Identificado</th>
                      <th>Efectos / Consecuencias</th>
                      <th>Riesgo</th>
                      <th>Medidas de Prevención y Control</th>
                      <th>Responsable y Fecha</th>
                    </tr>
                  </thead>
                  <tbody>${hazardsHtml}</tbody>
                </table>

                <div style="font-weight:800;font-size:10.5px;color:#334155;margin-top:10px;margin-bottom:4px;">Plan de Medidas de Prevención y Control Previas:</div>
                <table>
                  <thead>
                    <tr>
                      <th>Medida de Control / Actividad</th>
                      <th>Categoría</th>
                      <th>Responsable</th>
                      <th>Fecha Límite</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>${controlsHtml}</tbody>
                </table>
              `
          }

          ${
            record.copasstConcept
              ? `<div class="box" style="margin-top:8px;">
                  <div class="lbl">Participación del COPASST o Vigía SST (Acta ${record.copasstConcept.actaNumber} - ${record.copasstConcept.meetingDate})</div>
                  <div class="val" style="font-weight:500;">Concepto: <strong>${record.copasstConcept.verdict.replace(/_/g, ' ')}</strong> — ${record.copasstConcept.recommendations}</div>
                </div>`
              : ''
          }
        </div>
      </div>

      <div class="sec">
        <div class="sec-title">C. Autorización, Implementación, Integraciones y Verificación Posterior</div>
        <div class="sec-body">
          <div class="grid-2" style="margin-bottom:8px;">
            <div class="box">
              <div class="lbl">Autorización Previa a la Ejecución</div>
              <div class="val" style="font-weight:600;">
                ${
                  record.authorization
                    ? `Autorizado por ${sanitizeDocumentPersonName(record.authorization.authorizedBy, 'LEGAL', orgInfo)} (${record.authorization.authorizedDate}) • Controles previos verificados: ${
                        record.authorization.preControlsVerified ? 'Sí' : 'Pendiente'
                      }`
                    : record.signatures.managerSigned
                    ? `Autorizado por ${sanitizeDocumentPersonName(record.signatures.managerName, 'LEGAL', orgInfo)} (${record.signatures.managerDate || record.requestDate})`
                    : 'Pendiente de autorización formal'
                }
              </div>
            </div>
            <div class="box">
              <div class="lbl">Comunicación y Capacitación a Trabajadores</div>
              <div class="val" style="font-weight:500;">
                ${
                  record.workerCommunicationDetails ||
                  (relatedLabels?.linkedTrainings && relatedLabels.linkedTrainings.length > 0
                    ? relatedLabels.linkedTrainings.join(', ')
                    : 'Divulgación de riesgos y controles a los trabajadores del área involucrada.')
                }
              </div>
            </div>
          </div>

          <div class="grid-3" style="margin-bottom:8px;">
            <div class="box">
              <div class="lbl">Documentos Relacionados (Gestión Documental)</div>
              <div class="val" style="font-weight:500;font-size:10.5px;">
                ${relatedLabels?.linkedDocuments && relatedLabels.linkedDocuments.length > 0 ? relatedLabels.linkedDocuments.join(', ') : 'Procedimientos operativos del área'}
              </div>
            </div>
            <div class="box">
              <div class="lbl">Actividades del Plan Anual Relacionadas</div>
              <div class="val" style="font-weight:500;font-size:10.5px;">
                ${relatedLabels?.linkedWorkPlan && relatedLabels.linkedWorkPlan.length > 0 ? relatedLabels.linkedWorkPlan.join(', ') : 'Seguimiento en Plan Anual SST'}
              </div>
            </div>
            <div class="box">
              <div class="lbl">Evidencias Adjuntas</div>
              <ul style="margin:2px 0 0 14px;padding:0;font-size:10px;">${evidencesHtml}</ul>
            </div>
          </div>

          ${
            record.postVerification
              ? `<div class="box" style="background:#f0fdfa;border-color:#99f6e4;">
                  <div class="lbl" style="color:#0f766e;">Verificación Posterior y Cierre del Cambio (${record.postVerification.verificationDate})</div>
                  <div class="val" style="font-weight:600;">
                    Verificador: ${sanitizeDocumentPersonName(record.postVerification.inspector, 'SST', orgInfo)} (${record.postVerification.inspectorRole}) • Efectividad: ${record.postVerification.effectivenessScore}% • Matriz IPEVR actualizada: ${
                      record.postVerification.ipecUpdated ? 'Sí' : 'No'
                    } • Plan Anual actualizado: ${record.postVerification.annualPlanUpdated ? 'Sí' : 'No'}
                  </div>
                  <div style="font-size:11px;margin-top:3px;">${record.postVerification.closingNotes}</div>
                </div>`
              : ''
          }
        </div>
      </div>

      ${buildControlledDocumentFooterHtml({
        org: orgInfo,
        version: '001',
        date: record.requestDate,
        elaboratedBy: record.signatures.sstLeaderName || record.requesterName,
        approvedBy: record.authorization?.authorizedBy || record.signatures.managerName,
        approvedDate: record.authorization?.authorizedDate || record.signatures.managerDate || record.requestDate,
        defaultChangeDescription:
          'Expediente oficial de evaluación de impacto SST y gestión del cambio conforme al Artículo 2.2.4.6.26 del Decreto 1072 de 2015 y Estándar 2.8.1 de la Resolución 0312 de 2019.'
      })}

      <div class="agae-watermark">
        <img src="${origin}/logo-agae-light.png" alt="AGAE Solutions" />
      </div>
    </body>
    </html>
  `);
  win.document.close();
}

export function printChangeProcedurePdf(
  procedure: ChangeProcedure18Sections,
  orgInfo?: { name?: string; nit?: string; logoUrl?: string }
) {
  const win = window.open('', '_blank', 'width=980,height=800');
  if (!win) return;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const companyName = orgInfo?.name || 'MI ORGANIZACIÓN';
  const companyNit = orgInfo?.nit || '900.000.000-1';
  const companyLogo = resolveOrganizationLogo(orgInfo) || null;
  const initials = getCompanyInitials(companyName);

  const companyLogoHtml = companyLogo
    ? `<div style="height:48px;max-width:120px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
         <img src="${companyLogo}" alt="${companyName}" style="max-height:100%;max-width:100%;object-fit:contain;" />
       </div>`
    : `<div style="width:44px;height:44px;background:#1e293b;color:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;flex-shrink:0;">
         ${initials}
       </div>`;

  const sectionsHtml = procedure.sections
    .map(
      s => `
      <div style="border:1px solid #e2e8f0;border-radius:6px;margin-bottom:8px;page-break-inside:avoid;">
        <div style="background:#f8fafc;padding:6px 10px;border-bottom:1px solid #e2e8f0;font-weight:800;font-size:11px;color:#0f766e;">
          ${s.number}. ${s.title}
        </div>
        <div style="padding:8px 12px;font-size:11px;color:#334155;">${s.content.replace(/\n/g, '<br/>')}</div>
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
      <title>${procedure.code} - ${companyName}</title>
      <style>
        * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
        body { margin: 0; padding: 24px 24px 42px 24px; color: #0f172a; font-size: 12px; line-height: 1.45; }
        .agae-watermark { position: fixed; bottom: 10px; right: 16px; opacity: 0.22; pointer-events: none; z-index: 9999; }
        .agae-watermark img { height: 24px; width: auto; object-fit: contain; }
        @media print { .no-print { display: none !important; } }
      </style>
    </head>
    <body>
      ${buildControlledDocumentHeaderHtml({
        org: orgInfo,
        code: procedure.code,
        title: procedure.title,
        subtitle: 'Estándar 2.8.1 (Res. 0312/2019) • Decreto 1072 de 2015 Art. 2.2.4.6.26',
        version: procedure.version,
        date: procedure.effectiveDate,
        status: 'APROBADO',
        responsible: 'Responsable SG-SST',
        toolbarLabel: `Documento Maestro Controlado (${procedure.code})`
      })}
      ${sectionsHtml}
      ${buildControlledDocumentFooterHtml({
        org: orgInfo,
        version: procedure.version,
        date: procedure.effectiveDate,
        defaultChangeDescription:
          'Emisión oficial del Procedimiento de Gestión del Cambio en SST conforme al Artículo 2.2.4.6.26 del Decreto 1072 de 2015 y Estándar 2.8.1 de la Resolución 0312 de 2019.'
      })}
      <div class="agae-watermark">
        <img src="${origin}/logo-agae-light.png" alt="AGAE Solutions" />
      </div>
    </body>
    </html>
  `);
  win.document.close();
}
