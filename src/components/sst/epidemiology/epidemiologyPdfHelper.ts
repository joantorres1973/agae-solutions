// src/components/sst/epidemiology/epidemiologyPdfHelper.ts
import {
  EpidemiologicalSurveillanceProgram,
  EpidemiologyProcedure18Sections
} from '@/types/epidemiology-indicators';
import { HealthDiagnosticSociodemographic } from '@/types/occupational-health';
import {
  resolveOrganizationLogo,
  buildControlledDocumentHeaderHtml,
  buildControlledDocumentFooterHtml,
  sanitizeDocumentPersonName
} from '@/components/common/CompanyDocumentLogo';
import { resolvePveSections } from '@/lib/pve-templates';

const buildAgaeWatermarkHtml = () => `
  <div style="position:fixed;bottom:10px;right:16px;display:flex;align-items:center;gap:5px;opacity:0.25;font-size:8.5px;font-weight:700;color:#64748b;pointer-events:none;z-index:50;">
    <img src="/logo-agae.png" alt="AGAE" style="height:13px;width:auto;object-fit:contain;" onerror="this.style.display='none'" />
    <span>AGAE SOLUTIONS</span>
  </div>
`;

export interface EpidemiologyPdfOrgInfo {
  name: string;
  nit: string;
  logoUrl?: string;
}

export function printPveReportPdf(params: {
  org: EpidemiologyPdfOrgInfo;
  diagnostic: HealthDiagnosticSociodemographic;
  programs: EpidemiologicalSurveillanceProgram[];
  selectedProgram?: EpidemiologicalSurveillanceProgram | null;
}) {
  const { org, diagnostic, programs, selectedProgram } = params;
  const targetList = selectedProgram ? [selectedProgram] : programs;
  const today = new Date().toISOString().slice(0, 10);

  const logoSrc = resolveOrganizationLogo(org);
  const logoHtml = `
    <div style="display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:4px;">
      ${logoSrc ? `<img src="${logoSrc}" alt="Logo" style="max-height:48px;max-width:130px;object-fit:contain;display:block;" />` : ''}
      <div style="font-weight:900;font-size:11.5px;color:#0f172a;text-transform:uppercase;">${org.name}</div>
      <div style="font-size:10px;font-weight:600;color:#475569;">NIT: ${org.nit}</div>
    </div>`;

  const programsHtml = targetList
    .map((prog, index) => {
      const sections = resolvePveSections(prog, org.name);
      const totalActs = (prog.activities || []).length;
      const execActs = (prog.activities || []).filter((a) => a.status === 'EJECUTADA').length;
      const compliancePct = totalActs > 0 ? Math.round((execActs / totalActs) * 100) : 0;
      const coveragePct =
        prog.targetWorkersCount > 0
          ? Math.min(100, Math.round((prog.coveredWorkersCount / prog.targetWorkersCount) * 100))
          : 0;

      const actsRows =
        (prog.activities || []).length === 0
          ? `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:10px;">Sin actividades registradas</td></tr>`
          : (prog.activities || [])
              .map(
                (a) => `
              <tr>
                <td><strong>${a.title}</strong><br/><span style="color:#64748b;font-size:10px;">${a.interventionDescription || ''}</span></td>
                <td>${a.measureType.replace(/_/g, ' ')}</td>
                <td>${a.scheduledDate}${a.executedDate ? `<br/><span style="color:#047857;font-size:10px;">Ejec: ${a.executedDate}</span>` : ''}</td>
                <td>${sanitizeDocumentPersonName(a.responsible, 'SST', org)}</td>
                <td style="text-align:center;">${a.coveredWorkersCount}</td>
                <td><strong>${a.status.replace(/_/g, ' ')}</strong>${a.evidenceFileName ? `<br/><span style="font-size:9px;color:#0f766e;">${a.evidenceFileName}</span>` : ''}</td>
              </tr>`
              )
              .join('');

      const evoRows =
        (prog.evolutionHistory || []).length === 0
          ? `<div style="font-size:11px;color:#64748b;padding:4px 0;">Indicadores actuales en monitoreo: Cobertura ${coveragePct}% (${prog.coveredWorkersCount}/${prog.targetWorkersCount} trabajadores) • Cumplimiento cronograma: ${compliancePct}% (${execActs}/${totalActs} actividades).</div>`
          : (prog.evolutionHistory || [])
              .map(
                (ev) => `
              <div style="border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;margin-top:6px;background:#f8fafc;">
                <div style="font-size:11px;font-weight:700;color:#0f172a;">
                  Periodo ${ev.period} (${ev.evaluationDate}) • Cobertura: ${ev.coveragePct}% • Cumplimiento: ${ev.compliancePct}% • Resultado: ${ev.effectivenessResult.replace(/_/g, ' ')}
                </div>
                <div style="font-size:11px;color:#334155;margin-top:3px;"><strong>Evolución:</strong> ${ev.evolutionSummary}</div>
                <div style="font-size:11px;color:#475569;margin-top:2px;"><strong>Recomendaciones próximo ciclo:</strong> ${ev.nextCycleRecommendations}</div>
              </div>`
              )
              .join('');

      const nineSectionsList = [
        { num: '1', title: 'OBJETIVOS DEL PROGRAMA (GENERAL Y ESPECÍFICOS)', content: sections.objectives },
        { num: '2', title: 'ALCANCE', content: sections.scope },
        { num: '3', title: 'RESPONSABILIDADES', content: sections.responsibilities },
        { num: '4', title: 'MARCO LEGAL (NORMATIVIDAD LEGAL VIGENTE RELACIONADA)', content: sections.legalFramework },
        { num: '5', title: 'MARCO CONCEPTUAL', content: sections.conceptualFramework },
        { num: '6', title: 'METODOLOGÍA QUE SE VA A EMPLEAR (CICLO PHVA)', content: sections.methodology },
        { num: '7', title: 'CARACTERÍSTICAS DE LA POBLACIÓN OBJETO DE ESTUDIO', content: sections.targetPopulationCharacteristics },
        { num: '8', title: 'RECURSOS DESTINADOS PARA EL PVE', content: sections.allocatedResources },
        { num: '9', title: 'EVALUACIÓN DEL PVE (INDICADORES DE COBERTURA, CUMPLIMIENTO E IMPACTO)', content: sections.programEvaluation }
      ];

      return `
        <div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:16px;margin-bottom:20px;${index > 0 ? 'page-break-before:always;' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:12px;">
            <div>
              <span style="background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4;padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:800;">${prog.code}</span>
              <strong style="font-size:14px;color:#0f172a;margin-left:6px;">${prog.name}</strong>
            </div>
            <span style="font-size:11px;font-weight:700;color:#047857;">Estado: ${prog.status}</span>
          </div>

          <table style="width:100%;border-collapse:collapse;margin-bottom:12px;font-size:11px;">
            <tr>
              <td style="width:22%;background:#f8fafc;font-weight:700;border:1px solid #cbd5e1;padding:6px;">Factor de Riesgo</td>
              <td style="width:28%;border:1px solid #cbd5e1;padding:6px;">${prog.riskCategory.replace(/_/g, ' ')}</td>
              <td style="width:22%;background:#f8fafc;font-weight:700;border:1px solid #cbd5e1;padding:6px;">Responsable PVE</td>
              <td style="width:28%;border:1px solid #cbd5e1;padding:6px;">${sanitizeDocumentPersonName(prog.responsible, 'SST', org)}</td>
            </tr>
            <tr>
              <td style="background:#f8fafc;font-weight:700;border:1px solid #cbd5e1;padding:6px;">Población Objeto</td>
              <td style="border:1px solid #cbd5e1;padding:6px;">${(prog.targetPopulationRoles || []).join(', ') || 'Personal expuesto'} (${prog.targetWorkersCount} trabajadores)</td>
              <td style="background:#f8fafc;font-weight:700;border:1px solid #cbd5e1;padding:6px;">Cobertura y Cumplimiento</td>
              <td style="border:1px solid #cbd5e1;padding:6px;"><strong>Cobertura: ${coveragePct}%</strong> (${prog.coveredWorkersCount}/${prog.targetWorkersCount}) • <strong>Cumplimiento: ${compliancePct}%</strong> (${execActs}/${totalActs} act.)</td>
            </tr>
            <tr>
              <td style="background:#f8fafc;font-weight:700;border:1px solid #cbd5e1;padding:6px;">Articulación SG-SST</td>
              <td colspan="3" style="border:1px solid #cbd5e1;padding:6px;">
                Peligro priorizado: ${prog.priorityHazardSummary || 'Matriz GTC 45'} • Énfasis Exámenes Médicos: ${(prog.linkedExamEmphasis || []).join(', ') || 'General'}
              </td>
            </tr>
          </table>

          ${nineSectionsList
            .map(
              (sec) => `
              <div style="margin-bottom:10px;page-break-inside:avoid;">
                <div style="background:#f0fdfa;border-left:4px solid #0f766e;padding:4px 8px;font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;margin-bottom:4px;">
                  ${sec.num}. ${sec.title}
                </div>
                <div style="font-size:11px;color:#1e293b;white-space:pre-line;padding:4px 8px;border:1px solid #e2e8f0;border-radius:6px;background:#ffffff;">${sec.content}</div>
              </div>`
            )
            .join('')}

          <div style="font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;margin:12px 0 4px;">10. Cronograma y Seguimiento de Actividades del PVE</div>
          <table style="width:100%;border-collapse:collapse;font-size:10.5px;">
            <thead>
              <tr style="background:#f1f5f9;">
                <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Actividad / Medida</th>
                <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Tipo</th>
                <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Fechas</th>
                <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Responsable</th>
                <th style="border:1px solid #cbd5e1;padding:5px;text-align:center;">Cubiertos</th>
                <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Estado / Evidencia</th>
              </tr>
            </thead>
            <tbody>
              ${actsRows}
            </tbody>
          </table>

          <div style="font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;margin:10px 0 4px;">11. Registro de Evaluación y Evolución del PVE</div>
          ${evoRows}
        </div>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Programa de Vigilancia Epidemiológica (PVE) - ${org.name}</title>
  <style>
    @page { size: letter; margin: 14mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; font-size: 12px; line-height: 1.45; margin: 0; padding: 0; }
    .header-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    .header-table td { border: 1px solid #cbd5e1; padding: 8px 12px; vertical-align: middle; }
    .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #0f766e; border-bottom: 2px solid #0f766e; padding-bottom: 4px; margin: 12px 0 8px; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  ${buildControlledDocumentHeaderHtml({
    org,
    code: selectedProgram ? selectedProgram.code : 'PG-SGSST-PVE-002',
    title: selectedProgram
      ? `PROGRAMA DE VIGILANCIA EPIDEMIOLÓGICA: ${selectedProgram.name}`
      : 'PROGRAMA DE VIGILANCIA EPIDEMIOLÓGICA DE LA SALUD EN EL TRABAJO',
    subtitle: 'Estándares 3.1.2, 3.3.4, 3.3.5 y 3.3.6 (Res. 0312/2019) • Decreto 1072/2015 Arts. 2.2.4.6.12 y 2.2.4.6.22 • GATISO',
    version: '001',
    date: today,
    status: 'APROBADO',
    responsible: selectedProgram?.responsible || diagnostic.evaluatingDoctor || 'Responsable SG-SST',
    toolbarLabel: `Documento Maestro Controlado (${selectedProgram ? selectedProgram.code : 'PG-SGSST-PVE-002'})`
  })}

  <div class="section-title">Diagnóstico Base de Condiciones de Salud (${diagnostic.period})</div>
  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;background:#f8fafc;margin-bottom:14px;font-size:11.5px;">
    <div><strong>IPS / Prestador Evaluador:</strong> ${diagnostic.ipsName} • <strong>Médico Especialista SST:</strong> ${diagnostic.evaluatingDoctor} (${diagnostic.medicalLicense})</div>
    <div style="margin-top:4px;"><strong>Trabajadores Evaluados:</strong> ${diagnostic.totalEvaluatedWorkers} (${diagnostic.coveragePercentage}% Cobertura)</div>
    <div style="margin-top:4px;"><strong>Resumen Ejecutivo Colectivo:</strong> ${diagnostic.executiveSummary}</div>
  </div>

  ${programsHtml}

  ${buildControlledDocumentFooterHtml({
    org,
    version: '001',
    date: today,
    elaboratedBy: selectedProgram?.responsible || 'Responsable SG-SST',
    defaultChangeDescription:
      'Emisión oficial y estructuración técnica de Programas de Vigilancia Epidemiológica (PVE) conforme al Decreto 1072 de 2015 Arts. 2.2.4.6.12 y 2.2.4.6.22 y Resolución 0312 de 2019.'
  })}

  ${buildAgaeWatermarkHtml()}
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1020,height=860');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

export function printEpidemiologyProcedurePdf(
  org: EpidemiologyPdfOrgInfo,
  procedure: EpidemiologyProcedure18Sections
) {
  const logoSrc = resolveOrganizationLogo(org);
  const logoHtml = `
    <div style="display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:4px;">
      ${logoSrc ? `<img src="${logoSrc}" alt="Logo" style="max-height:48px;max-width:130px;object-fit:contain;display:block;" />` : ''}
      <div style="font-weight:900;font-size:11.5px;color:#0f172a;text-transform:uppercase;">${org.name}</div>
      <div style="font-size:10px;font-weight:600;color:#475569;">NIT: ${org.nit}</div>
    </div>`;

  const sectionsHtml = procedure.sections
    .map(
      (s) => `
      <div style="margin-bottom:12px;page-break-inside:avoid;">
        <div style="font-weight:800;font-size:12px;color:#0f766e;border-bottom:1px solid #e2e8f0;padding-bottom:3px;margin-bottom:4px;">
          ${s.number}. ${s.title}
        </div>
        <div style="font-size:11.5px;color:#334155;white-space:pre-line;text-align:justify;">${s.content}</div>
      </div>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${procedure.code} - ${org.name}</title>
  <style>
    @page { size: letter; margin: 16mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; font-size: 12px; line-height: 1.45; margin: 0; padding: 0; }
    .header-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    .header-table td { border: 1px solid #cbd5e1; padding: 8px 12px; vertical-align: middle; }
    @media print { .no-print { display: none !important; } }
  </style>
</head>
<body>
  ${buildControlledDocumentHeaderHtml({
    org,
    code: procedure.code,
    title: procedure.title,
    subtitle: 'Estándares 3.1.2 y 3.3.1 al 3.3.6 (Res. 0312/2019) • Decreto 1072/2015 Arts. 2.2.4.6.12 y 2.2.4.6.22',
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
      'Emisión oficial del procedimiento de Vigilancia Epidemiológica e Indicadores del SG-SST conforme al Decreto 1072 de 2015 y la Resolución 0312 de 2019.'
  })}

  ${buildAgaeWatermarkHtml()}
</body>
</html>`;

  const win = window.open('', '_blank', 'width=950,height=800');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
