// src/components/sst/emergency/EmergencyVisualComponents.tsx
'use client';

import React, { useRef, useState } from 'react';
import { PonSvgFlowchart, exportPonFlowchartPdf } from './PonSvgFlowchart';
import { buildFlowchartFromExistingPon } from '@/lib/pon-flowchart-builder';
import { PonFlowchartGraph } from '@/types/pon-flowchart';
import {
  ThreatFrequencyRating,
  VulnerabilityLevelColor,
  OverallEmergencyRiskLevel,
  EmergencyOperationProcedure,
  BrigadeMember,
  EmergencyDrillRecord,
  EvacuationRoutePlan
} from '@/types/emergency-management';
import { MasterWorker } from '@/types/worker';
import {
  EnhancedPonDetails,
  EnhancedDrillMetadata,
  getThreatRatingColor,
  getVulnerabilityColorHex
} from '@/lib/emergency-ai-engine';
import { CompanyDocumentLogo } from '@/components/common/CompanyDocumentLogo';
import {
  AlertTriangle,
  ShieldCheck,
  Flame,
  HeartPulse,
  Compass,
  Users,
  PhoneCall,
  Wrench,
  CheckCircle2,
  Printer,
  X,
  ArrowRight,
  Clock,
  Radio,
  HardHat,
  MapPin,
  FileText
} from 'lucide-react';

// ============================================================================
// 1. COMPONENTE SVG DEL DIAMANTE DE RIESGO (METODOLOGÍA DE COLORES)
// ============================================================================

interface RiskDiamondSvgProps {
  threatRating: ThreatFrequencyRating;
  vulnPeople: VulnerabilityLevelColor;
  vulnResources: VulnerabilityLevelColor;
  vulnSystems: VulnerabilityLevelColor;
  size?: 'sm' | 'md' | 'lg';
}

export const RiskDiamondSvg: React.FC<RiskDiamondSvgProps> = ({
  threatRating,
  vulnPeople,
  vulnResources,
  vulnSystems,
  size = 'md'
}) => {
  const pCol = getVulnerabilityColorHex(vulnPeople);
  const rCol = getVulnerabilityColorHex(vulnResources);
  const sCol = getVulnerabilityColorHex(vulnSystems);
  const aCol = getThreatRatingColor(threatRating);

  const pxSize = size === 'sm' ? 68 : size === 'md' ? 110 : 165;
  const fontSize = size === 'sm' ? 12 : size === 'md' ? 11 : 10;

  return (
    <div
      className="inline-flex flex-col items-center justify-center select-none"
      title={`Diamante de Riesgo — Personas: ${pCol.shortLabel} | Recursos: ${rCol.shortLabel} | Sistemas: ${sCol.shortLabel} | Amenaza: ${aCol.label}`}
    >
      <svg
        width={pxSize}
        height={pxSize}
        viewBox="0 0 120 120"
        className="drop-shadow-xs"
      >
        {/* Rombo Superior: PERSONAS (P) */}
        <polygon
          points="60,6 87,33 60,60 33,33"
          fill={pCol.bgHex}
          stroke="#ffffff"
          strokeWidth="2.5"
        />
        <text
          x="60"
          y="36"
          textAnchor="middle"
          fill={pCol.textHex}
          fontSize={fontSize}
          fontWeight="800"
        >
          {size === 'lg' ? 'PER' : 'P'}
        </text>

        {/* Rombo Izquierdo: RECURSOS (R) */}
        <polygon
          points="33,33 60,60 33,87 6,60"
          fill={rCol.bgHex}
          stroke="#ffffff"
          strokeWidth="2.5"
        />
        <text
          x="33"
          y="64"
          textAnchor="middle"
          fill={rCol.textHex}
          fontSize={fontSize}
          fontWeight="800"
        >
          {size === 'lg' ? 'REC' : 'R'}
        </text>

        {/* Rombo Derecho: SISTEMAS Y PROCESOS (S) */}
        <polygon
          points="87,33 114,60 87,87 60,60"
          fill={sCol.bgHex}
          stroke="#ffffff"
          strokeWidth="2.5"
        />
        <text
          x="87"
          y="64"
          textAnchor="middle"
          fill={sCol.textHex}
          fontSize={fontSize}
          fontWeight="800"
        >
          {size === 'lg' ? 'SIS' : 'S'}
        </text>

        {/* Rombo Inferior: AMENAZA (A) */}
        <polygon
          points="60,60 87,87 60,114 33,87"
          fill={aCol.bgHex}
          stroke="#ffffff"
          strokeWidth="2.5"
        />
        <text
          x="60"
          y="91"
          textAnchor="middle"
          fill={aCol.textHex}
          fontSize={fontSize}
          fontWeight="800"
        >
          {size === 'lg' ? 'AME' : 'A'}
        </text>

        {/* Borde exterior del diamante */}
        <polygon
          points="60,6 114,60 60,114 6,60"
          fill="none"
          stroke="#1e293b"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
};

// ============================================================================
// 2. DIAGRAMA VISUAL E IMPRIMIBLE DE PON PARA SOCIALIZACIÓN
// ============================================================================

interface VisualPonDiagramModalProps {
  pon: EmergencyOperationProcedure;
  enhanced?: EnhancedPonDetails;
  companyName: string;
  companyNit: string;
  onClose: () => void;
  onApprovePon?: () => void;
  onEditPon?: () => void;
}

export const VisualPonDiagramModal: React.FC<VisualPonDiagramModalProps> = ({
  pon,
  enhanced,
  companyName,
  companyNit,
  onClose,
  onApprovePon,
  onEditPon
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [flowGraph, setFlowGraph] = useState<PonFlowchartGraph>(() =>
    buildFlowchartFromExistingPon(pon)
  );
  const beforeSteps = pon.steps.filter(s => s.phase === 'ANTES_PREVENCION');
  const duringSteps = pon.steps.filter(s => s.phase === 'DURANTE_RESPUESTA');
  const afterSteps = pon.steps.filter(s => s.phase === 'DESPUES_RECUPERACION');

  const activationText =
    enhanced?.activationCriteria ||
    `Se activa inmediatamente al detectarse señales de alerta o materialización de: ${pon.threatRef}.`;

  const communicationText =
    enhanced?.communicationProtocol ||
    'Notificación inmediata al Jefe de Brigada → Activación de alarma de evacuación → Llamado a organismos de socorro (123 / Bomberos 119 / ARL).';

  const requiredResources =
    enhanced?.requiredResources && enhanced.requiredResources.length > 0
      ? enhanced.requiredResources
      : [
          'Extintores portátiles certificados (NTC 2885) y Botiquín Tipo B',
          'Camilla rígida con inmovilizadores y señalización fotoluminiscente',
          'Sistema de alarma / megáfono y directorio de emergencia'
        ];

  const postActions =
    enhanced?.postEventActions && enhanced.postEventActions.length > 0
      ? enhanced.postEventActions
      : [
          'Realizar censo nominal completo en el Punto de Encuentro.',
          'Inspeccionar condiciones de seguridad antes de autorizar el retorno.',
          'Investigar causas, reponer equipos utilizados y registrar acciones en ACPM.'
        ];

  const responsibleRoles =
    enhanced?.responsibleRoles && enhanced.responsibleRoles.length > 0
      ? enhanced.responsibleRoles
      : [
          { role: 'Comandante de Incidente / Jefe de Brigada', responsibility: 'Activación del PON, toma de decisiones y enlace con socorro externo.' },
          { role: 'Brigada de Emergencias', responsibility: 'Control inicial seguro, evacuación, primeros auxilios y censo.' },
          { role: 'Trabajadores, Contratistas y Visitantes', responsibility: 'Acatar instrucciones de autoprotección y desplazarse al Punto de Encuentro.' }
        ];

  // Reglas de decisión SÍ / NO contextualizadas según la amenaza del PON
  const flowDecisions = (() => {
    const txt = `${pon.title} ${pon.threatRef}`.toLowerCase();
    if (txt.includes('incendio') || txt.includes('fuego') || txt.includes('explos')) {
      return {
        q1: '¿Es un conato incipiente y es seguro intervenir con extintor?',
        no1Title: 'NO intervenir ni arriesgar la vida',
        no1Steps: [
          'Activar pulsador de alarma y dar aviso al Jefe de Brigada.',
          'Desenergizar tablero / cerrar válvulas solo si no hay exposición al fuego.',
          'Evacuar de inmediato al Punto de Encuentro sin usar ascensores.',
          'Llamar a Bomberos (119) / Línea 123 y esperar orden de censo.'
        ],
        q2: '¿El conato fue extinguido completamente y sin riesgo de reignición?',
        no2Action: 'Retirarse sin dar la espalda al fuego, evacuar toda el área al Punto de Encuentro y entregar control a Bomberos (119).'
      };
    }
    if (txt.includes('derrame') || txt.includes('químic') || txt.includes('fuga')) {
      return {
        q1: '¿Sustancia identificada en FDS y es seguro contener con kit antiderrames?',
        no1Title: 'NO tocar, inhalar ni acercarse sin EPP adecuado',
        no1Steps: [
          'Aislar y acordonar el perímetro a favor del viento.',
          'Activar alarma de evacuación del área expuesta.',
          'Evacuar al Punto de Encuentro y notificar al Jefe de Brigada.',
          'Llamar a Bomberos (119) / 123 indicando la sustancia de la FDS.'
        ],
        q2: '¿El derrame quedó contenido, absorbido y sin vapores peligrosos?',
        no2Action: 'Mantener evacuación externa, ventilar si es seguro y esperar atención especializada de Bomberos / HazMat.'
      };
    }
    if (txt.includes('sismo') || txt.includes('terremoto')) {
      return {
        q1: '¿Finalizó el movimiento sísmico y la ruta de salida está libre?',
        no1Title: 'NO correr ni evacuar durante el sismo',
        no1Steps: [
          'Agacharse, cubrirse y sujetarse en triángulo de vida / zona segura.',
          'Alejarse de ventanas, estanterías altas y cables energizados.',
          'Esperar a que cese el movimiento antes de iniciar el desplazamiento.'
        ],
        q2: '¿Las instalaciones y el punto de encuentro son seguros tras la inspección?',
        no2Action: 'Permanecer en Punto de Encuentro externo, activar socorro (123) si hay atrapados y prohibir el reingreso.'
      };
    }
    if (txt.includes('médic') || txt.includes('accidente') || txt.includes('lesión') || txt.includes('primeros')) {
      return {
        q1: '¿La escena es segura para acercarse al lesionado?',
        no1Title: 'NO ingresar a escena insegura',
        no1Steps: [
          'Asegurar el área o solicitar corte de energías peligrosas.',
          'Llamar de inmediato a Línea 123 / Ambulancia / ARL.',
          'Señalizar perímetro hasta llegada de brigada o socorro externo.'
        ],
        q2: '¿El paciente está estable y no requiere traslado de urgencia?',
        no2Action: 'Activar traslado asistido en ambulancia (123 / ARL), entregar reporte de signos vitales y acompañar al trabajador.'
      };
    }
    return {
      q1: '¿Las condiciones del área permiten ejecutar la respuesta inicial de forma segura?',
      no1Title: 'NO exponerse al peligro',
      no1Steps: [
        'Activar alarma interna de emergencia y notificar al Jefe de Brigada.',
        'Evacuar ordenadamente hacia el Punto de Encuentro.',
        'Contactar organismos de socorro externo (123 / Bomberos 119 / ARL).'
      ],
      q2: '¿La emergencia quedó controlada con los recursos internos?',
      no2Action: 'Ordenar evacuación general al Punto de Encuentro, entregar mando a socorro externo (123) y realizar censo.'
    };
  })();

  // Impresión dedicada en hoja tamaño OFICIO (Legal 8.5in x 14in) con EL MISMO DIAGRAMA mostrado en pantalla
  const handlePrintLegalSheet = () => {
    const win = window.open('', '_blank', 'width=1100,height=950');
    if (!win) {
      window.print();
      return;
    }

    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    let serializedSvg = '';
    if (svgRef.current) {
      const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
      clone.removeAttribute('style');
      clone.setAttribute('style', 'width:100%;height:auto;max-width:100%;display:block;margin:0 auto;');
      serializedSvg = new XMLSerializer().serializeToString(clone);
    }

    const contactsHtml = pon.emergencyContacts
      .map(
        ct => `<div class="contact-pill">
          <div class="contact-entity">${esc(ct.entity)}</div>
          <div class="contact-phone">${esc(ct.phone)}</div>
          ${ct.address ? `<div class="contact-addr">${esc(ct.address)}</div>` : ''}
        </div>`
      )
      .join('');

    const isHorizontal = (flowGraph.layoutOrientation || 'HORIZONTAL') === 'HORIZONTAL';

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${esc(pon.code)} - ${esc(pon.title)}</title>
        <style>
          @page { size: ${isHorizontal ? '8.5in 14in landscape' : '8.5in 14in portrait'}; margin: 8mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 9.5px; line-height: 1.3; }
          .sheet { width: 100%; display: flex; flex-direction: column; gap: 8px; }
          .header-table { width: 100%; border-collapse: collapse; border: 1.8px solid #0f172a; }
          .header-table td { border: 1.2px solid #0f172a; padding: 5px 8px; vertical-align: middle; }
          .header-org { width: 24%; text-align: center; font-weight: 800; font-size: 10px; }
          .header-title { width: 52%; text-align: center; }
          .header-title small { display: block; font-size: 8px; color: #475569; font-weight: 700; text-transform: uppercase; }
          .header-title h1 { margin: 2px 0; font-size: 11.5px; font-weight: 900; text-transform: uppercase; }
          .header-title .pon-name { color: #be123c; font-weight: 800; font-size: 10px; }
          .header-meta { width: 24%; font-size: 8.5px; font-family: monospace; background: #f8fafc; }
          .top-banners { display: grid; grid-template-columns: 1fr 2fr; gap: 8px; }
          .banner { border-radius: 6px; padding: 6px 9px; border: 1.2px solid; }
          .banner-threat { background: #fff1f2; border-color: #fda4af; }
          .banner-act { background: #fffbeb; border-color: #fcd34d; }
          .banner h3 { margin: 0 0 3px 0; font-size: 9px; text-transform: uppercase; font-weight: 900; }
          .diagram-box { border: 1.2px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #ffffff; page-break-inside: avoid; }
          .diagram-title { font-size: 9.5px; font-weight: 900; text-transform: uppercase; color: #0f172a; margin-bottom: 6px; }
          .bottom-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; page-break-inside: avoid; }
          .info-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 9px; background: #f8fafc; }
          .info-box h4 { margin: 0 0 5px 0; font-size: 9px; text-transform: uppercase; font-weight: 900; color: #0f172a; }
          .contact-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 5px; margin-top: 5px; }
          .contact-pill { background: #ffffff; border: 1px solid #bfdbfe; border-radius: 5px; padding: 5px 7px; }
          .contact-entity { font-weight: 700; color: #1e293b; font-size: 9px; word-break: break-word; }
          .contact-phone { font-family: monospace; font-weight: 900; color: #1d4ed8; font-size: 10px; margin-top: 1px; }
          .contact-addr { font-size: 8px; color: #64748b; margin-top: 1px; }
          .footer-bar { border: 1px solid #cbd5e1; background: #f8fafc; padding: 4px 8px; border-radius: 5px; display: flex; justify-content: space-between; font-size: 8.5px; color: #475569; }
        </style>
      </head>
      <body>
        <div class="sheet">
          <table class="header-table">
            <tr>
              <td class="header-org">${esc(companyName)}<br/><span style="font-weight:500;font-size:8.5px;">NIT: ${esc(companyNit)}</span></td>
              <td class="header-title">
                <small>Sistema de Gestión de Seguridad y Salud en el Trabajo • Estándar 5.1.1</small>
                <h1>Procedimiento Operativo Normalizado (PON) — Diagrama de Flujo</h1>
                <div class="pon-name">${esc(pon.title)}</div>
              </td>
              <td class="header-meta">
                <div><strong>Código:</strong> ${esc(pon.code)}</div>
                <div><strong>Versión:</strong> V${esc(String(pon.version).replace(/^V/i, '').padStart(3, '0'))}</div>
                <div><strong>Fecha:</strong> ${esc(pon.approvedDate)}</div>
                <div><strong>Estado:</strong> ${esc(pon.status)}</div>
              </td>
            </tr>
          </table>

          <div class="top-banners">
            <div class="banner banner-threat">
              <h3 style="color:#be123c;">1. Escenario / Amenaza que Controla</h3>
              <div><strong>${esc(pon.threatRef)}</strong></div>
            </div>
            <div class="banner banner-act">
              <h3 style="color:#92400e;">2. Criterios de Activación Inmediata</h3>
              <div>${esc(activationText)}</div>
            </div>
          </div>

          <div class="diagram-box">
            <div class="diagram-title">3. Diagrama de Flujo Operativo (Óvalos, Rombos SÍ/NO y Acciones)</div>
            ${serializedSvg || '<div style="padding:12px;color:#64748b;">Diagrama no disponible.</div>'}
          </div>

          <div class="bottom-grid">
            <div class="info-box">
              <h4>4. Responsables de la Cadena de Respuesta</h4>
              ${responsibleRoles
                .map(r => `<div style="margin-bottom:4px;"><strong>${esc(r.role)}:</strong> ${esc(r.responsibility)}</div>`)
                .join('')}
            </div>
            <div class="info-box">
              <h4>5. Recursos y Equipos de Emergencia Asignados</h4>
              <ul style="margin:0 0 0 14px; padding:0;">
                ${requiredResources.map(r => `<li style="margin-bottom:3px;">${esc(r)}</li>`).join('')}
              </ul>
            </div>
            <div class="info-box" style="background:#eff6ff;border-color:#bfdbfe;">
              <h4 style="color:#1e3a8a;">6. Protocolo de Comunicación Interna y Externa</h4>
              <div style="font-size:9px; margin-bottom:4px;">${esc(communicationText)}</div>
              <div class="contact-grid">${contactsHtml}</div>
            </div>
            <div class="info-box" style="background:#ecfdf5;border-color:#a7f3d0;">
              <h4 style="color:#065f46;">7. Actuación Posterior y Retorno Seguro</h4>
              <ol style="margin:0 0 0 14px; padding:0;">
                ${postActions.map(act => `<li style="margin-bottom:3px;">${esc(act)}</li>`).join('')}
              </ol>
            </div>
          </div>

          <div class="footer-bar">
            <span><strong>Organización:</strong> ${esc(companyName)} (NIT: ${esc(companyNit)})</span>
            <span><strong>Control Documental:</strong> ${esc(pon.code)} V${esc(String(pon.version).replace(/^V/i, '').padStart(3, '0'))} • Estado: ${esc(pon.status)}</span>
            <span>Formato Oficio para cartelera SST y socialización</span>
          </div>
        </div>
        <script>window.onload = () => { setTimeout(() => window.print(), 250); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl max-w-5xl w-full p-6 space-y-5 border border-slate-200 shadow-2xl text-xs max-h-[94vh] overflow-y-auto print:max-h-none print:shadow-none print:border-none print:p-2">
        {/* Barra superior de acciones (oculta en impresión) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono font-bold border border-blue-200">
              {pon.code} • v{pon.version}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                pon.status === 'VIGENTE'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {pon.status === 'VIGENTE' ? '✓ APROBADO VIGENTE (Control Documental)' : '⏳ EN REVISIÓN / PROPUESTA IA'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {pon.status !== 'VIGENTE' && onApprovePon && (
              <button
                type="button"
                onClick={onApprovePon}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Validar y Aprobar PON</span>
              </button>
            )}
            {onEditPon && (
              <button
                type="button"
                onClick={onEditPon}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Editar PON
              </button>
            )}
            <button
              type="button"
              onClick={handlePrintLegalSheet}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Diagrama en Hoja Oficio (PDF)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ENCABEZADO OFICIAL INSTITUCIONAL (CONSERVA MEMBRETE AGAE) */}
        <div className="border-2 border-slate-800 rounded-xl overflow-hidden text-xs">
          <div className="grid grid-cols-4 divide-x-2 divide-slate-800 text-center bg-white">
            <div className="p-3 flex flex-col items-center justify-center font-bold">
              <CompanyDocumentLogo showCompanyName={true} align="center" size="sm" />
            </div>
            <div className="col-span-2 p-3 flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO • ESTÁNDAR 5.1.1
              </span>
              <span className="font-black text-sm uppercase text-slate-900 mt-0.5">
                PROCEDIMIENTO OPERATIVO NORMALIZADO (PON) — DIAGRAMA DE FLUJO
              </span>
              <span className="text-xs font-extrabold text-rose-700 mt-0.5">{pon.title}</span>
            </div>
            <div className="p-2.5 text-[10px] divide-y divide-slate-300 text-left font-mono bg-slate-50">
              <div className="pb-1"><strong>Código:</strong> {pon.code}</div>
              <div className="py-1"><strong>Versión:</strong> {pon.version}</div>
              <div className="py-1"><strong>Fecha:</strong> {pon.approvedDate}</div>
              <div className="pt-1"><strong>Estado:</strong> {pon.status}</div>
            </div>
          </div>
        </div>

        {/* BANNER 1: ESCENARIO / AMENAZA Y CRITERIO DE ACTIVACIÓN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-200 space-y-1">
            <div className="flex items-center gap-1.5 text-rose-800 font-black uppercase text-[10px]">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>1. Escenario / Amenaza que Controla</span>
            </div>
            <p className="font-bold text-slate-900 text-xs">{pon.threatRef}</p>
          </div>

          <div className="md:col-span-2 p-3.5 rounded-xl bg-amber-50 border-2 border-amber-200 space-y-1">
            <div className="flex items-center gap-1.5 text-amber-900 font-black uppercase text-[10px]">
              <Radio className="w-4 h-4 text-amber-600" />
              <span>2. Criterios de Activación Inmediata</span>
            </div>
            <p className="text-slate-800 font-medium leading-relaxed">{activationText}</p>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 3. DIAGRAMA DE FLUJO VISUAL DINÁMICO (PROTAGONISTA)            */}
        {/* ============================================================== */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-black text-[#25234A] uppercase text-xs flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#167C80]" />
              <span>3. Diagrama de Flujo Operativo (Óvalos, Rombos SÍ/NO, Acciones y Carriles)</span>
            </h4>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() =>
                  setFlowGraph(prev => ({ ...prev, useSwimlanes: !prev.useSwimlanes }))
                }
                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                {flowGraph.useSwimlanes ? 'Carriles: Activos' : 'Carriles: Desactivados'}
              </button>
              {onEditPon && (
                <button
                  type="button"
                  onClick={onEditPon}
                  className="px-2.5 py-1 rounded-lg bg-[#25234A] hover:bg-[#167C80] text-white text-[11px] font-bold cursor-pointer"
                >
                  Editar en Arma tu PON
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  exportPonFlowchartPdf({
                    svgEl: svgRef.current,
                    graph: flowGraph,
                    companyName,
                    companyNit,
                    version: `V${String(pon.version).replace(/^V/i, '').padStart(3, '0')}`,
                    status: pon.status,
                    resources: requiredResources,
                    communicationProtocol: communicationText
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-[#167C80] hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Exportar Flujograma PDF
              </button>
            </div>
          </div>

          <PonSvgFlowchart svgRef={svgRef} graph={flowGraph} />
        </div>

        {/* SECCIÓN INFERIOR: RESPONSABLES, RECURSOS, COMUNICACIÓN Y ACTUACIÓN POSTERIOR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 4. Responsables y Roles */}
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
            <h5 className="font-black text-slate-900 uppercase text-[11px] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>4. Responsables de la Cadena de Respuesta</span>
            </h5>
            <div className="space-y-1.5">
              {responsibleRoles.map((r, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                  <div className="font-bold text-indigo-950 text-[11px]">{r.role}</div>
                  <div className="text-slate-600 text-[10px]">{r.responsibility}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Recursos de Emergencia Requeridos */}
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
            <h5 className="font-black text-slate-900 uppercase text-[11px] flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-purple-600" />
              <span>5. Recursos y Equipos de Emergencia Asignados</span>
            </h5>
            <ul className="space-y-1.5">
              {requiredResources.map((res, idx) => (
                <li key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-purple-50/40 border border-purple-200/70 text-slate-800 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                  <span>{res}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 6. Protocolo de Comunicación y Líneas de Socorro */}
          <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2">
            <h5 className="font-black text-blue-950 uppercase text-[11px] flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4 text-blue-600" />
              <span>6. Protocolo de Comunicación Interna y Externa</span>
            </h5>
            <p className="text-slate-700 leading-relaxed text-[11px]">{communicationText}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {pon.emergencyContacts.map((ct, i) => (
                <div key={i} className="p-2 rounded-lg bg-white border border-blue-200 flex items-start justify-between gap-2 text-[10px]">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 whitespace-normal break-words">{ct.entity}</div>
                    {ct.address && <div className="text-[9px] text-slate-500 whitespace-normal break-words">{ct.address}</div>}
                  </div>
                  <span className="font-mono font-black text-blue-700 shrink-0">{ct.phone}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 7. Actuación Posterior y Vuelta a la Normalidad */}
          <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
            <h5 className="font-black text-emerald-950 uppercase text-[11px] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>7. Actuación Posterior y Retorno Seguro</span>
            </h5>
            <ul className="space-y-1.5">
              {postActions.map((act, idx) => (
                <li key={idx} className="flex items-start gap-2 text-slate-800 text-[11px]">
                  <span className="font-black text-emerald-700">{idx + 1}.</span>
                  <span>{act}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Pie de custodia documental */}
        <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50 flex flex-wrap items-center justify-between text-[10px] text-slate-600">
          <span>
            <strong>Organización:</strong> {companyName} (NIT: {companyNit})
          </span>
          <span>
            <strong>Control Documental:</strong> {pon.code} v{pon.version} • Estado: {pon.status}
          </span>
          <span>Impreso en formato Oficio (1 hoja) para cartelera SST y socialización</span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. MAPA VISUAL INTERACTIVO DE BRIGADISTAS POR SEDE / ESPECIALIDAD
// ============================================================================

interface VisualBrigadeMapProps {
  brigadeMembers: BrigadeMember[];
  evacuationPlans: EvacuationRoutePlan[];
  companyName: string;
  companyNit?: string;
  workers?: MasterWorker[];
}

export const VisualBrigadeMap: React.FC<VisualBrigadeMapProps> = ({
  brigadeMembers,
  evacuationPlans,
  companyName,
  companyNit = '',
  workers = []
}) => {
  const activeMembers = brigadeMembers.filter(b => b.isActive !== false);

  const roleMeta: Record<
    BrigadeMember['brigadeRole'],
    {
      order: number;
      title: string;
      shortLabel: string;
      subtitle: string;
      hexColor: string;
      borderClass: string;
      headerBg: string;
      badgeBg: string;
      vestHint: string;
    }
  > = {
    JEFE_DE_BRIGADA: {
      order: 1,
      title: 'Comando de Incidente / Jefe de Brigada',
      shortLabel: 'JEFE DE BRIGADA',
      subtitle: 'Dirección táctica, activación de PON y enlace con socorro externo',
      hexColor: '#6d28d9',
      borderClass: 'border-purple-300',
      headerBg: 'bg-purple-700 text-white',
      badgeBg: 'bg-purple-50 text-purple-900 border-purple-200',
      vestHint: 'Chaleco / Brazalete Morado o Blanco + Radio'
    },
    LIDER_PRIMEROS_AUXILIOS: {
      order: 2,
      title: 'Primeros Auxilios y Triaje',
      shortLabel: 'PRIMEROS AUXILIOS',
      subtitle: 'Atención prehospitalaria, botiquines, inmovilización y traslado',
      hexColor: '#e11d48',
      borderClass: 'border-rose-300',
      headerBg: 'bg-rose-600 text-white',
      badgeBg: 'bg-rose-50 text-rose-900 border-rose-200',
      vestHint: 'Chaleco / Brazalete Rojo o Cruz Roja + Botiquín'
    },
    LIDER_CONTRAINCENDIOS: {
      order: 3,
      title: 'Contraincendios y Control de Energías',
      shortLabel: 'CONTRAINCENDIOS',
      subtitle: 'Manejo de extintores NFPA 10, gabinetes y corte de fluidos',
      hexColor: '#d97706',
      borderClass: 'border-amber-300',
      headerBg: 'bg-amber-600 text-white',
      badgeBg: 'bg-amber-50 text-amber-900 border-amber-200',
      vestHint: 'Chaleco / Casco Naranja o Rojo + Silbato'
    },
    LIDER_EVACUACION_Y_RESCATE: {
      order: 4,
      title: 'Evacuación, Búsqueda y Censo',
      shortLabel: 'EVACUACIÓN Y RESCATE',
      subtitle: 'Despeje de salidas, guía hacia Punto de Encuentro y conteo',
      hexColor: '#059669',
      borderClass: 'border-emerald-300',
      headerBg: 'bg-emerald-600 text-white',
      badgeBg: 'bg-emerald-50 text-emerald-900 border-emerald-200',
      vestHint: 'Chaleco Verde Neón + Paleta PARE/SIGA + Silbato'
    },
    BRIGADISTA_OPERATIVO: {
      order: 5,
      title: 'Brigadista Integral de Apoyo',
      shortLabel: 'BRIGADISTA INTEGRAL',
      subtitle: 'Cobertura por área, apoyo en rutas, control inicial y comunicación',
      hexColor: '#4338ca',
      borderClass: 'border-indigo-300',
      headerBg: 'bg-indigo-600 text-white',
      badgeBg: 'bg-indigo-50 text-indigo-900 border-indigo-200',
      vestHint: 'Chaleco Reflectivo / Brazalete de Brigada + Silbato'
    }
  };

  const resolveWorkerPhoto = (member: BrigadeMember): string | undefined => {
    const matched = workers.find(
      w =>
        (member.workerIdRef && w.id === member.workerIdRef) ||
        (member.docNumber && w.docNumber === member.docNumber)
    );
    return matched?.photoUrl;
  };

  const getInitials = (name: string) =>
    (name || 'BR')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() || '')
      .join('');

  const sortedMembers = [...activeMembers].sort(
    (a, b) => (roleMeta[a.brigadeRole]?.order || 99) - (roleMeta[b.brigadeRole]?.order || 99)
  );

  const sites = Array.from(new Set(activeMembers.map(m => m.headquarters || 'Sede Principal')));
  const primaryEvac = evacuationPlans[0];

  // Impresión limpia de Cartelera SST en UNA hoja tamaño OFICIO (8.5in x 14in)
  const handlePrintBrigadePosterLegal = () => {
    const win = window.open('', '_blank', 'width=1000,height=950');
    if (!win) {
      window.print();
      return;
    }

    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const cardsHtml = sortedMembers
      .map(m => {
        const meta = roleMeta[m.brigadeRole] || roleMeta.BRIGADISTA_OPERATIVO;
        const photo = resolveWorkerPhoto(m);
        const trainings =
          m.trainingsCompleted && m.trainingsCompleted.length > 0
            ? m.trainingsCompleted.map(t => `<span class="pill">${esc(t)}</span>`).join('')
            : '<span class="pill pill-muted">Formación básica de brigada</span>';
        const identification =
          m.equipmentAssigned && m.equipmentAssigned.length > 0
            ? m.equipmentAssigned.join(', ')
            : meta.vestHint;

        return `
          <div class="card" style="border-color:${meta.hexColor};">
            <div class="card-banner" style="background:${meta.hexColor};">
              <span>${esc(meta.shortLabel)}</span>
              <span class="shift">${esc(m.shift)}</span>
            </div>
            <div class="card-body">
              <div class="photo-wrap" style="border-color:${meta.hexColor};">
                ${
                  photo
                    ? `<img src="${esc(photo)}" alt="${esc(m.fullName)}" />`
                    : `<div class="initials" style="color:${meta.hexColor};">${esc(getInitials(m.fullName))}</div>`
                }
              </div>
              <div class="info">
                <div class="name">${esc(m.fullName)}</div>
                <div class="role">${esc(m.corporateRole)} • ${esc(m.headquarters)}</div>
                <div class="meta-line">
                  <span><strong>Tel:</strong> ${esc(m.contactPhone || 'No reg.')}</span>
                  <span class="apto">${m.medicalFitnessStatus === 'APTO_CLINICO' ? '✓ Apto Médico' : 'En revisión'}</span>
                </div>
              </div>
            </div>
            <div class="card-section">
              <div class="sec-label">Formación de Brigada:</div>
              <div class="pills">${trainings}</div>
            </div>
            <div class="card-id">
              <strong>¿Cómo identificarlo?</strong> ${esc(identification)}
            </div>
          </div>
        `;
      })
      .join('');

    win.document.write(`
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Cartelera Brigada de Emergencias - ${esc(companyName)}</title>
        <style>
          @page { size: 8.5in 14in portrait; margin: 7mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 9.5px; }
          .poster { display: flex; flex-direction: column; gap: 8px; }
          .header { border: 2px solid #0f172a; border-radius: 8px; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; background: #f8fafc; }
          .header h1 { margin: 0; font-size: 15px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
          .header p { margin: 2px 0 0 0; font-size: 9.5px; color: #334155; }
          .header-right { text-align: right; font-size: 9px; }
          .evac-bar { border: 1.2px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background: #eff6ff; display: flex; justify-content: space-between; font-size: 9.5px; }
          .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
          .card { border: 1.8px solid; border-radius: 8px; overflow: hidden; background: #fff; page-break-inside: avoid; }
          .card-banner { color: #fff; padding: 4px 8px; font-weight: 900; font-size: 9.5px; display: flex; justify-content: space-between; align-items: center; }
          .shift { background: rgba(255,255,255,0.22); padding: 1px 6px; border-radius: 999px; font-size: 8px; }
          .card-body { display: flex; gap: 8px; padding: 7px 8px; align-items: center; }
          .photo-wrap { width: 58px; height: 58px; border-radius: 8px; border: 2px solid; overflow: hidden; flex-shrink: 0; background: #f1f5f9; display: flex; align-items: center; justify-content: center; }
          .photo-wrap img { width: 100%; height: 100%; object-fit: cover; }
          .initials { font-size: 18px; font-weight: 900; }
          .info { min-width: 0; flex: 1; }
          .name { font-size: 11px; font-weight: 900; color: #0f172a; }
          .role { font-size: 9px; color: #475569; margin-top: 1px; }
          .meta-line { display: flex; justify-content: space-between; margin-top: 4px; font-size: 8.5px; }
          .apto { color: #047857; font-weight: 800; }
          .card-section { padding: 4px 8px 5px; border-top: 1px solid #e2e8f0; }
          .sec-label { font-size: 8px; font-weight: 800; text-transform: uppercase; color: #475569; margin-bottom: 3px; }
          .pills { display: flex; flex-wrap: wrap; gap: 3px; }
          .pill { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; padding: 1px 5px; border-radius: 4px; font-size: 8px; font-weight: 700; }
          .pill-muted { background: #f1f5f9; border-color: #cbd5e1; color: #475569; }
          .card-id { background: #fffbeb; border-top: 1px solid #fde68a; padding: 4px 8px; font-size: 8.5px; color: #78350f; }
          .footer { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background: #f8fafc; display: flex; justify-content: space-between; font-size: 8.5px; color: #475569; }
        </style>
      </head>
      <body>
        <div class="poster">
          <div class="header">
            <div>
              <h1>Brigada de Emergencias — ${esc(companyName)}</h1>
              <p>Identificación oficial de brigadistas, formación y distintivos en planta • Estándar 5.1.2 (Res. 0312 / Dec. 1072)</p>
            </div>
            <div class="header-right">
              <div><strong>NIT:</strong> ${esc(companyNit || 'N/A')}</div>
              <div><strong>Brigadistas Activos:</strong> ${activeMembers.length}</div>
            </div>
          </div>

          <div class="evac-bar">
            <span><strong>Sedes cubiertas:</strong> ${esc(sites.join(', '))}</span>
            <span><strong>Punto de Encuentro:</strong> ${esc(primaryEvac?.assemblyPointName || 'Según señalización de sede')}</span>
            <span><strong>Emergencias:</strong> Línea 123 • Bomberos 119</span>
          </div>

          <div class="grid">${cardsHtml}</div>

          <div class="footer">
            <span>Publicar en cartelera visible de SST y puntos de acceso</span>
            <span>En caso de emergencia siga las instrucciones del brigadista identificado con chaleco o brazalete</span>
          </div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden space-y-5 p-5">
      {/* Encabezado limpio */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 shrink-0">
            <MapPin className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-black text-slate-900">
              Mapa Visual y Cartelera de la Brigada de Emergencias
            </h3>
            <p className="text-xs text-slate-500">
              Identifique a cada brigadista por fotografía, especialidad, formación y distintivo en planta ({companyName}).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold">
            {activeMembers.length} Brigadistas Activos
          </span>
          <button
            type="button"
            onClick={handlePrintBrigadePosterLegal}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Cartelera (Hoja Oficio)</span>
          </button>
        </div>
      </div>

      {activeMembers.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-2">
          <HardHat className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="font-bold text-slate-700 text-sm">Aún no hay brigadistas vinculados en el mapa</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Utilice la pestaña &quot;5.1.2 Brigada de Emergencias&quot; para vincular trabajadores y visualizar su ficha fotográfica aquí.
          </p>
        </div>
      ) : (
        <>
          {/* Tira compacta de Puntos de Encuentro */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                <strong className="text-slate-700">Sedes:</strong> {sites.join(', ')}
              </span>
              {primaryEvac && (
                <span>
                  <strong className="text-slate-700">Punto de Encuentro:</strong> {primaryEvac.assemblyPointName}
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold text-rose-700">
              Líneas de Emergencia: 123 • Bomberos 119
            </span>
          </div>

          {/* Grid visual limpio tipo cartelera con fotografía, formación e identificación */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {sortedMembers.map(m => {
              const meta = roleMeta[m.brigadeRole] || roleMeta.BRIGADISTA_OPERATIVO;
              const photo = resolveWorkerPhoto(m);
              const identification =
                m.equipmentAssigned && m.equipmentAssigned.length > 0
                  ? m.equipmentAssigned.join(', ')
                  : meta.vestHint;

              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border-2 ${meta.borderClass} bg-white overflow-hidden shadow-xs flex flex-col justify-between`}
                >
                  <div>
                    {/* Banda superior de especialidad */}
                    <div className={`px-3.5 py-2 flex items-center justify-between ${meta.headerBg}`}>
                      <span className="font-black text-[11px] tracking-wide uppercase">
                        {meta.shortLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                        Turno {m.shift}
                      </span>
                    </div>

                    {/* Foto + Info básica */}
                    <div className="p-3.5 flex items-center gap-3.5">
                      <div
                        className={`w-16 h-16 rounded-xl border-2 ${meta.borderClass} bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center`}
                      >
                        {photo ? (
                          <img
                            src={photo}
                            alt={m.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-lg font-black text-slate-500">
                            {getInitials(m.fullName)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-extrabold text-slate-900 text-sm leading-tight truncate">
                          {m.fullName}
                        </div>
                        <div className="text-xs text-slate-600 truncate">
                          {m.corporateRole} • {m.headquarters}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                          <span className="text-slate-700 font-medium">
                            📞 {m.contactPhone || 'Sin teléfono'}
                          </span>
                          <span className="text-emerald-700 font-bold">
                            ✓ {m.medicalFitnessStatus === 'APTO_CLINICO' ? 'Apto Médico' : 'En revisión'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Formación de Brigada */}
                    <div className="px-3.5 pb-3 pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        Formación de Brigada:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {m.trainingsCompleted && m.trainingsCompleted.length > 0 ? (
                          m.trainingsCompleted.map((tr, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold"
                            >
                              {tr}
                            </span>
                          ))
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-semibold">
                            Formación básica de brigada
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Distintivo / Cómo identificarlo */}
                  <div className="px-3.5 py-2 bg-amber-50/90 border-t border-amber-200 text-[11px] text-amber-950">
                    <strong>¿Cómo identificarlo?</strong> {identification}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================================
// 4. INFORME OFICIAL DE EVALUACIÓN DE SIMULACRO (IMPRIMIBLE / PDF)
// ============================================================================

interface PrintableDrillReportModalProps {
  drill: EmergencyDrillRecord;
  meta?: EnhancedDrillMetadata;
  companyName: string;
  companyNit: string;
  onClose: () => void;
  onSendFindingsToAcpm?: () => void;
}

export const PrintableDrillReportModal: React.FC<PrintableDrillReportModalProps> = ({
  drill,
  meta,
  companyName,
  companyNit,
  onClose,
  onSendFindingsToAcpm
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 space-y-5 border border-slate-200 shadow-2xl text-xs max-h-[94vh] overflow-y-auto print:max-h-none print:shadow-none print:border-none print:p-2">
        {/* Barra superior de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-mono font-bold border border-rose-200">
              {drill.consecutive}
            </span>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              INFORME OFICIAL DE EVALUACIÓN DE SIMULACRO (5.1.3)
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onSendFindingsToAcpm && (
              <button
                type="button"
                onClick={onSendFindingsToAcpm}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Enviar Hallazgos a ACPM</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Exportar Informe PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Membrete Oficial */}
        <div className="border-2 border-slate-800 rounded-xl overflow-hidden text-xs">
          <div className="grid grid-cols-4 divide-x-2 divide-slate-800 text-center bg-white">
            <div className="p-3 flex flex-col items-center justify-center font-bold">
              <CompanyDocumentLogo showCompanyName={true} align="center" size="sm" />
            </div>
            <div className="col-span-2 p-3 flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                SISTEMA DE GESTIÓN DE SEGURIDAD Y SALUD EN EL TRABAJO • ESTÁNDAR 5.1.3
              </span>
              <span className="font-black text-sm uppercase text-slate-900 mt-0.5">
                ACTA E INFORME TÉCNICO DE EVALUACIÓN DE SIMULACRO DE EMERGENCIA
              </span>
              <span className="text-xs font-bold text-rose-700 mt-0.5">
                {drill.headquarters} — Fecha: {drill.drillDate}
              </span>
            </div>
            <div className="p-2.5 text-[10px] divide-y divide-slate-300 text-left font-mono bg-slate-50">
              <div className="pb-1"><strong>Código:</strong> FT-SST-SIM-001</div>
              <div className="py-1"><strong>Consecutivo:</strong> {drill.consecutive}</div>
              <div className="py-1"><strong>Fecha:</strong> {drill.drillDate}</div>
              <div className="pt-1"><strong>Puntaje:</strong> {drill.overallDrillScore}/100</div>
            </div>
          </div>
        </div>

        {/* 1. Datos Generales del Ejercicio */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Amenaza / Escenario</span>
            <strong className="text-slate-900 text-xs">{meta?.threatName || 'Emergencia General'}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Sede Evaluada</span>
            <strong className="text-slate-900 text-xs">{drill.headquarters}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Modalidad / Aviso</span>
            <strong className="text-slate-900 text-xs">{drill.announcementType}</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">PON Evaluado</span>
            <strong className="text-slate-900 text-xs">{meta?.ponCode || 'Protocolo General de Evacuación'}</strong>
          </div>
          <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Descripción del Escenario Simulado</span>
            <p className="text-slate-800 mt-0.5">{drill.simulatedScenario}</p>
          </div>
        </div>

        {/* 2. Cronometraje Oficial de Tiempos y Participantes */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-white border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 block">Hora Inicio</span>
            <strong className="text-sm font-black text-slate-900 font-mono">{drill.startTime}</strong>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 block">Activación Alarma</span>
            <strong className="text-sm font-black text-slate-900 font-mono">{drill.evacuationAlarmTime}</strong>
          </div>
          <div className="p-3 rounded-xl bg-white border border-slate-200 text-center">
            <span className="text-[10px] font-bold text-slate-400 block">Evacuación Total</span>
            <strong className="text-sm font-black text-slate-900 font-mono">{drill.allEvacuatedTime}</strong>
          </div>
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-center">
            <span className="text-[10px] font-bold text-rose-700 block">Tiempo Total Real</span>
            <strong className="text-sm font-black text-rose-800">{drill.totalEvacuationMinutes} min</strong>
            <span className="block text-[9px] text-rose-600">Meta: &le; {drill.expectedEvacuationMinutesGoal} min</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
            <span className="text-[10px] font-bold text-emerald-700 block">Personas Evacuadas</span>
            <strong className="text-sm font-black text-emerald-800">{drill.totalPeopleEvacuated} pax</strong>
            <span className="block text-[9px] text-emerald-600">Calificación: {drill.overallDrillScore}/100</span>
          </div>
        </div>

        {/* 3. Cuadro Minuto a Minuto Evaluado y Responsables */}
        {((drill.scriptSteps && drill.scriptSteps.length > 0) || (meta && meta.scriptSteps.length > 0)) && (
          <div className="space-y-2">
            <h4 className="font-black text-slate-900 uppercase text-xs">
              3. Cuadro Minuto a Minuto Ejecutado y Evaluación de Responsables
            </h4>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500 text-[10px]">
                  <tr>
                    <th className="p-2">Tiempo Prog. / Real</th>
                    <th className="p-2">Fase</th>
                    <th className="p-2">Actividad / Situación Simulada</th>
                    <th className="p-2">Respuesta Esperada</th>
                    <th className="p-2">Responsable</th>
                    <th className="p-2 text-center">Evaluación</th>
                    <th className="p-2">Observación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(drill.scriptSteps && drill.scriptSteps.length > 0 ? drill.scriptSteps : meta?.scriptSteps || []).map((st: any, idx: number) => (
                    <tr key={idx}>
                      <td className="p-2 font-mono font-bold text-rose-700 whitespace-nowrap">
                        <div>{st.timeMark}</div>
                        {st.actualTimeMark && (
                          <div className="text-[10px] text-slate-500 font-normal">Real: {st.actualTimeMark}</div>
                        )}
                      </td>
                      <td className="p-2 font-bold text-slate-700">{st.phase}</td>
                      <td className="p-2 text-slate-700">{st.eventDescription}</td>
                      <td className="p-2 text-slate-700">{st.expectedAction}</td>
                      <td className="p-2 font-semibold text-slate-900">{st.responsible}</td>
                      <td className="p-2 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                            st.evaluationStatus === 'CUMPLIDO'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : st.evaluationStatus === 'PARCIAL'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : st.evaluationStatus === 'NO_CUMPLIDO'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {(st.evaluationStatus || 'EVALUADO').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="p-2 text-slate-600">{st.observation || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. Evaluación por Criterios */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 block">Respuesta de Brigada</span>
            <strong className="text-base font-black text-slate-900">{drill.brigadeResponseScore} / 100</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 block">Alarma y Comunicaciones</span>
            <strong className="text-base font-black text-slate-900">{drill.communicationSystemsScore} / 100</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 block">Rutas y Salidas</span>
            <strong className="text-base font-black text-slate-900">{drill.evacuationRoutesScore} / 100</strong>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 block">Conducta en Pto. Encuentro</span>
            <strong className="text-base font-black text-slate-900">{drill.assemblyPointConductScore} / 100</strong>
          </div>
        </div>

        {/* 5. Hallazgos, Observaciones y Acciones Correctivas ACPM */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1.5">
            <h5 className="font-black text-emerald-950 uppercase text-[11px]">Aspectos Positivos y Observaciones</h5>
            <ul className="list-disc pl-4 space-y-1 text-slate-700">
              {drill.findingsAndObservations.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <h5 className="font-black text-amber-950 uppercase text-[11px]">Hallazgos y Oportunidades de Mejora (ACPM)</h5>
              {drill.linkedAcpmId && (
                <span className="px-2 py-0.5 rounded bg-amber-200/70 text-amber-950 font-mono font-bold text-[10px]">
                  {drill.linkedAcpmId}
                </span>
              )}
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-700">
              {drill.correctiveActionsRequired.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* 6. Evidencias Registradas */}
        {meta && meta.evidenceNotes && meta.evidenceNotes.length > 0 && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h5 className="font-black text-slate-900 uppercase text-[11px]">Evidencias Documentales y Fotográficas Registradas</h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {meta.evidenceNotes.map(ev => (
                <div key={ev.id} className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block">{ev.title}</span>
                    <span className="text-[10px] text-slate-500">{ev.description}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    {ev.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. Firmas de Validación */}
        <div className="grid grid-cols-2 gap-6 pt-6 border-t border-slate-300 text-center">
          <div className="pt-8 border-t border-slate-400">
            <div className="font-bold text-slate-900">{drill.sstLeaderName}</div>
            <div className="text-[10px] text-slate-500">Responsable del SG-SST / Director del Ejercicio</div>
          </div>
          <div className="pt-8 border-t border-slate-400">
            <div className="font-bold text-slate-900">{drill.copasstObserverName}</div>
            <div className="text-[10px] text-slate-500">Veedor COPASST / Vigía SST</div>
          </div>
        </div>
      </div>
    </div>
  );
};

