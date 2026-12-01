// src/components/sst/emergency/PonSvgFlowchart.tsx
'use client';

import React, { useMemo, useRef, useState } from 'react';
import { PonFlowNode, PonFlowchartGraph, PonRouteCategory } from '@/types/pon-flowchart';
import { jsPDF } from 'jspdf';
import { applyInstitutionalPdfChrome } from '@/lib/pdf-institutional-header';
import { svgElementToPngDataUrl } from '@/lib/pon-adaptive-questions';

interface PonSvgFlowchartProps {
  graph: PonFlowchartGraph;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string) => void;
  onMoveNode?: (nodeId: string, x: number, y: number) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const ROUTE_COLORS: Record<
  PonRouteCategory,
  { fill: string; stroke: string; text: string; badge: string }
> = {
  DETECCION_ALERTA: {
    fill: '#EFF6FF',
    stroke: '#3B82F6',
    text: '#1E3A8A',
    badge: '#2563EB'
  },
  CONTROL: {
    fill: '#ECFDF5',
    stroke: '#10B981',
    text: '#064E3B',
    badge: '#059669'
  },
  EVACUACION: {
    fill: '#FFF1F2',
    stroke: '#E11D48',
    text: '#881337',
    badge: '#E11D48'
  },
  ATENCION_MEDICA: {
    fill: '#FAF5FF',
    stroke: '#9333EA',
    text: '#581C87',
    badge: '#9333EA'
  },
  RECUPERACION: {
    fill: '#F0FDFA',
    stroke: '#0D9488',
    text: '#134E4A',
    badge: '#0D9488'
  }
};

function wrapLines(text: string, maxChars: number, maxLines?: number): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (maxLines && lines.length >= maxLines - 1) break;
    }
  }
  if (current && (!maxLines || lines.length < maxLines)) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

interface PositionedNode {
  node: PonFlowNode;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

export const PonSvgFlowchart: React.FC<PonSvgFlowchartProps> = ({
  graph,
  selectedNodeId,
  onSelectNode,
  onMoveNode,
  svgRef
}) => {
  const localSvgRef = useRef<SVGSVGElement | null>(null);
  const activeSvgRef = svgRef || localSvgRef;
  const [dragging, setDragging] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const orientation = graph.layoutOrientation || 'HORIZONTAL';

  const layout = useMemo(() => {
    const sorted = [...graph.nodes].sort((a, b) => a.order - b.order);

    const positioned: PositionedNode[] = sorted.map((node, idx) => {
      let w = 225;
      let h = 84;
      if (node.type === 'START' || node.type === 'END') {
        const pillTitle = node.type === 'START' ? (node.title || 'Inicio') : (node.title || 'Fin');
        const pLines = wrapLines(pillTitle, 26);
        w = Math.max(185, Math.min(280, pillTitle.length * 7.5 + 48));
        h = Math.max(46, 20 + pLines.length * 16);
      } else if (node.type === 'DECISION') {
        const dLines = wrapLines(node.title, 22);
        w = Math.max(205, 185 + Math.max(0, dLines.length - 2) * 24);
        h = Math.max(110, 48 + dLines.length * 16);
      } else {
        const tLines = wrapLines(node.title, 28);
        const dLines = wrapLines(node.description, 32);
        w = 228;
        h = Math.max(82, 24 + tLines.length * 14 + dLines.length * 12 + 12);
      }

      let defaultCx: number;
      let defaultCy: number;

      if (orientation === 'HORIZONTAL') {
        // Diseño horizontal limpio estilo referencia visual
        if (node.type === 'START') {
          defaultCx = 145;
          defaultCy = 65;
        } else if (node.type === 'END') {
          defaultCx = 480;
          defaultCy = 470;
        } else if (node.type === 'DECISION') {
          const decIndex = sorted.filter(n => n.type === 'DECISION').indexOf(node);
          defaultCx = 440 + decIndex * 240;
          defaultCy = 235;
        } else if (node.routeCategory === 'CONTROL') {
          defaultCx = 145;
          defaultCy = 355;
        } else if (node.routeCategory === 'EVACUACION') {
          defaultCx = 440;
          defaultCy = 365;
        } else if (node.routeCategory === 'ATENCION_MEDICA') {
          defaultCx = 710;
          defaultCy = 365;
        } else if (node.routeCategory === 'RECUPERACION') {
          defaultCx = 970;
          defaultCy = 365;
        } else {
          // DETECCION_ALERTA u otros iniciales en fila superior
          const topIdx = sorted
            .filter(n => n.type !== 'START' && n.type !== 'END' && n.type !== 'DECISION' && n.routeCategory === 'DETECCION_ALERTA')
            .indexOf(node);
          defaultCx = 145 + Math.max(0, topIdx) * 285;
          defaultCy = 145;
        }
      } else {
        // Diseño vertical centrado sin columnas de carriles
        defaultCx = 450;
        if (node.routeCategory === 'EVACUACION') defaultCx = 660;
        else if (node.routeCategory === 'CONTROL') defaultCx = 240;
        defaultCy = 70 + idx * 124;
      }

      const cx = typeof node.x === 'number' ? node.x : defaultCx;
      const cy = typeof node.y === 'number' ? node.y : defaultCy;
      return { node, cx, cy, w, h };
    });

    const maxX = positioned.reduce((m, p) => Math.max(m, p.cx + p.w / 2 + 60), orientation === 'HORIZONTAL' ? 1120 : 900);
    const maxY = positioned.reduce((m, p) => Math.max(m, p.cy + p.h / 2 + 50), orientation === 'HORIZONTAL' ? 530 : 600);

    const posMap = new Map(positioned.map(p => [p.node.id, p]));
    const edges: Array<{
      id: string;
      from: PositionedNode;
      to: PositionedNode;
      label?: 'SÍ' | 'NO';
      color: string;
    }> = [];

    positioned.forEach(p => {
      const n = p.node;
      if (n.type === 'DECISION') {
        if (n.yesTargetId && posMap.has(n.yesTargetId)) {
          edges.push({
            id: `${n.id}-yes-${n.yesTargetId}`,
            from: p,
            to: posMap.get(n.yesTargetId)!,
            label: 'SÍ',
            color: '#16A34A'
          });
        }
        if (n.noTargetId && posMap.has(n.noTargetId)) {
          edges.push({
            id: `${n.id}-no-${n.noTargetId}`,
            from: p,
            to: posMap.get(n.noTargetId)!,
            label: 'NO',
            color: '#DC2626'
          });
        }
      } else if (n.nextTargetId && posMap.has(n.nextTargetId)) {
        edges.push({
          id: `${n.id}-next-${n.nextTargetId}`,
          from: p,
          to: posMap.get(n.nextTargetId)!,
          color: '#334155'
        });
      }
    });

    return { positioned, edges, totalWidth: maxX, totalHeight: maxY };
  }, [graph.nodes, orientation]);

  const toSvgCoords = (e: React.PointerEvent<SVGElement>) => {
    const svg = activeSvgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = layout.totalWidth / (rect.width || 1);
    const scaleY = layout.totalHeight / (rect.height || 1);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, p: PositionedNode) => {
    e.stopPropagation();
    onSelectNode?.(p.node.id);
    if (!onMoveNode) return;
    const pt = toSvgCoords(e);
    (e.currentTarget as SVGGElement).setPointerCapture?.(e.pointerId);
    setDragging({
      id: p.node.id,
      offsetX: pt.x - p.cx,
      offsetY: pt.y - p.cy
    });
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !onMoveNode) return;
    const pt = toSvgCoords(e);
    const nx = Math.max(95, Math.round(pt.x - dragging.offsetX));
    const ny = Math.max(35, Math.round(pt.y - dragging.offsetY));
    onMoveNode(dragging.id, nx, ny);
  };

  const handleSvgPointerUp = () => {
    if (dragging) setDragging(null);
  };

  return (
    <svg
      ref={activeSvgRef}
      viewBox={`0 0 ${layout.totalWidth} ${layout.totalHeight}`}
      onPointerMove={handleSvgPointerMove}
      onPointerUp={handleSvgPointerUp}
      onPointerCancel={handleSvgPointerUp}
      className="w-full h-auto select-none mx-auto block"
      style={{ minWidth: orientation === 'HORIZONTAL' ? 920 : 680 }}
    >
      <defs>
        <marker id="pon-arrow-dark" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#334155" />
        </marker>
        <marker id="pon-arrow-yes" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#16A34A" />
        </marker>
        <marker id="pon-arrow-no" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#DC2626" />
        </marker>
      </defs>

      {/* Fondo limpio unificado */}
      <rect x={0} y={0} width={layout.totalWidth} height={layout.totalHeight} fill="#FFFFFF" rx={14} />

      {/* Conectores / Flechas */}
      {layout.edges.map(edge => {
        const { from, to, label, color } = edge;
        const dx = to.cx - from.cx;
        const dy = to.cy - from.cy;

        let x1 = from.cx;
        let y1 = from.cy + from.h / 2;
        let x2 = to.cx;
        let y2 = to.cy - to.h / 2;
        let d = '';

        if (Math.abs(dx) > Math.abs(dy) * 1.1) {
          // Conexión horizontal
          x1 = dx >= 0 ? from.cx + from.w / 2 : from.cx - from.w / 2;
          y1 = from.cy;
          x2 = dx >= 0 ? to.cx - to.w / 2 : to.cx + to.w / 2;
          y2 = to.cy;
          const midX = (x1 + x2) / 2;
          d = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
        } else {
          // Conexión vertical
          x1 = from.cx;
          y1 = dy >= 0 ? from.cy + from.h / 2 : from.cy - from.h / 2;
          x2 = to.cx;
          y2 = dy >= 0 ? to.cy - to.h / 2 : to.cy + to.h / 2;
          const midY = (y1 + y2) / 2;
          d = `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
        }

        const marker =
          label === 'SÍ'
            ? 'url(#pon-arrow-yes)'
            : label === 'NO'
            ? 'url(#pon-arrow-no)'
            : 'url(#pon-arrow-dark)';

        const labelX = (x1 + x2) / 2;
        const labelY = (y1 + y2) / 2;

        return (
          <g key={edge.id}>
            <path d={d} fill="none" stroke={color} strokeWidth={2} markerEnd={marker} />
            {label && (
              <g>
                <rect
                  x={labelX - 18}
                  y={labelY - 10}
                  width={36}
                  height={20}
                  rx={6}
                  fill={label === 'SÍ' ? '#16A34A' : '#DC2626'}
                />
                <text
                  x={labelX}
                  y={labelY + 4}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={800}
                  fill="#FFFFFF"
                >
                  {label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Nodos movibles */}
      {layout.positioned.map(p => {
        const { node, cx, cy, w, h } = p;
        const isSelected = selectedNodeId === node.id;
        const style = ROUTE_COLORS[node.routeCategory] || ROUTE_COLORS.DETECCION_ALERTA;

        if (node.type === 'START' || node.type === 'END') {
          const pillTitle = node.type === 'START' ? 'Inicio' : 'Fin';
          return (
            <g
              key={node.id}
              onPointerDown={e => handleNodePointerDown(e, p)}
              style={{ cursor: onMoveNode ? 'grab' : 'pointer' }}
            >
              <rect
                x={cx - w / 2}
                y={cy - h / 2}
                width={w}
                height={h}
                rx={h / 2}
                fill="#059669"
                stroke={isSelected ? '#0F172A' : '#047857'}
                strokeWidth={isSelected ? 3 : 1.5}
              />
              <text
                x={cx}
                y={cy + 5}
                textAnchor="middle"
                fontSize={14}
                fontWeight={800}
                fill="#FFFFFF"
              >
                ✓ {pillTitle}
              </text>
            </g>
          );
        }

        if (node.type === 'DECISION') {
          const lines = wrapLines(node.title, 22);
          const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
          return (
            <g
              key={node.id}
              onPointerDown={e => handleNodePointerDown(e, p)}
              style={{ cursor: onMoveNode ? 'grab' : 'pointer' }}
            >
              <polygon
                points={pts}
                fill="#FEF08A"
                stroke={isSelected ? '#0F172A' : '#D97706'}
                strokeWidth={isSelected ? 3 : 1.8}
              />
              {lines.map((ln, idx) => (
                <text
                  key={idx}
                  x={cx}
                  y={cy - ((lines.length - 1) * 7) + idx * 14 + 4}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={800}
                  fill="#78350F"
                >
                  {ln}
                </text>
              ))}
            </g>
          );
        }

        const titleLines = wrapLines(node.title, 28);
        const descLines = wrapLines(node.description, 32);

        return (
          <g
            key={node.id}
            onPointerDown={e => handleNodePointerDown(e, p)}
            style={{ cursor: onMoveNode ? 'grab' : 'pointer' }}
          >
            <rect
              x={cx - w / 2}
              y={cy - h / 2}
              width={w}
              height={h}
              rx={12}
              fill={style.fill}
              stroke={isSelected ? '#0F172A' : style.stroke}
              strokeWidth={isSelected ? 3 : 1.6}
            />
            {titleLines.map((ln, idx) => (
              <text
                key={`t-${idx}`}
                x={cx}
                y={cy - h / 2 + 22 + idx * 14}
                textAnchor="middle"
                fontSize={12}
                fontWeight={800}
                fill={style.text}
              >
                {ln}
              </text>
            ))}
            {descLines.map((ln, idx) => (
              <text
                key={`d-${idx}`}
                x={cx}
                y={cy - h / 2 + 24 + titleLines.length * 14 + idx * 12}
                textAnchor="middle"
                fontSize={10}
                fontWeight={500}
                fill="#475569"
              >
                {ln}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
};

export async function exportPonFlowchartPdf(params: {
  svgEl: SVGSVGElement | null;
  graph: PonFlowchartGraph;
  companyName?: string;
  companyNit?: string;
  companyLogo?: string;
  responsibleName?: string;
  version?: string;
  status?: string;
  resources?: string[];
  communicationProtocol?: string;
}) {
  const {
    svgEl,
    graph,
    companyName = 'EMPRESA / ORGANIZACIÓN',
    companyNit = 'Por registrar',
    companyLogo,
    responsibleName = 'Líder SG-SST',
    version = 'V001',
    status = 'VIGENTE'
  } = params;

  const isHorizontal = (graph.layoutOrientation || 'HORIZONTAL') === 'HORIZONTAL';
  const doc = new jsPDF({
    orientation: isHorizontal ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'letter'
  });

  const rendered = await svgElementToPngDataUrl(svgEl);
  if (rendered) {
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const marginX = 14;
    const availW = pageW - marginX * 2;
    const availH = pageH - 56;
    const ratio = rendered.width / rendered.height;
    let w = availW;
    let h = w / ratio;
    if (h > availH) {
      h = availH;
      w = h * ratio;
    }
    doc.addImage(rendered.dataUrl, 'PNG', marginX + (availW - w) / 2, 36, w, h, undefined, 'FAST');
  }

  applyInstitutionalPdfChrome(doc, {
    title: `FLUJOGRAMA PON — ${graph.threatName.toUpperCase()}`,
    code: graph.ponCode,
    version,
    date: new Date().toISOString().slice(0, 10),
    status,
    responsible: responsibleName,
    companyName,
    companyNit,
    companyLogo
  });

  doc.save(`${graph.ponCode}_${version}_Diagrama.pdf`);
}
