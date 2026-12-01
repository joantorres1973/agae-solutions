'use client';

import React, { useState, useMemo } from 'react';
import { MasterWorker } from '@/types/worker';
import { useApp } from '@/lib/store';
import { useAuth } from '@/lib/auth';
import {
  resolveOrganizationLogo,
  buildControlledDocumentHeaderHtml,
  buildControlledDocumentFooterHtml
} from '@/components/common/CompanyDocumentLogo';
import {
  FolderTree,
  Printer,
  Sparkles,
  Users,
  ShieldCheck,
  Building,
  UserCheck,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  AlertCircle,
  Search,
  Layers
} from 'lucide-react';

interface WorkersOrgChartViewProps {
  onEditWorker: (worker: MasterWorker) => void;
  onOpenDossier: (workerId: string) => void;
}

export interface OrgTreeNode {
  worker: MasterWorker;
  children: OrgTreeNode[];
  level: number;
  resolvedBossName?: string;
}

export interface PositionedOrgNode {
  node: OrgTreeNode;
  x: number; // Centro horizontal en px
  y: number; // Borde superior en px
  children: PositionedOrgNode[];
  leftContour: number[];
  rightContour: number[];
}

export interface OrgConnectorLine {
  id: string;
  parentX: number;
  parentBottomY: number;
  midY: number;
  firstChildX: number;
  lastChildX: number;
  childrenCoords: Array<{ id: string; x: number; topY: number }>;
}

// Dimensiones geométricas exactas del organigrama (Plataforma y PDF)
const CARD_W = 236;
const CARD_H = 128;
const H_GAP = 26;
const V_GAP = 62;
const LEVEL_STRIDE = CARD_H + V_GAP;
const CANVAS_PAD_X = 24;
const CANVAS_PAD_Y = 16;

/**
 * Clasifica el nivel jerárquico estimado de un cargo para auto-estructuración
 * 1 = Alta Dirección / Gerencia General
 * 2 = Directores / Jefes de Área / Líderes HSEQ
 * 3 = Coordinadores / Supervisores / Mandos Medios
 * 4 = Profesionales / Analistas / Asistentes / Auxiliares / Operativos
 */
export function inferPositionRank(
  position: string,
  sstRoleCategory?: MasterWorker['sstRoleCategory']
): number {
  const pos = (position || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Asistentes, auxiliares, practicantes y aprendices siempre son nivel operativo/asistencial (4)
  if (
    pos.includes('asistente') ||
    pos.includes('auxiliar') ||
    pos.includes('practicante') ||
    pos.includes('aprendiz')
  ) {
    return 4;
  }

  if (
    sstRoleCategory === 'ALTA_DIRECCION' ||
    pos.includes('gerente general') ||
    pos.includes('presidente') ||
    pos.includes('representante legal') ||
    pos.includes('director general') ||
    pos.includes('propietario') ||
    pos === 'gerente'
  ) {
    return 1;
  }

  if (
    sstRoleCategory === 'LIDERES_PROCESO' ||
    sstRoleCategory === 'RESPONSABLE_SST' ||
    pos.includes('subgerente') ||
    pos.includes('director') ||
    pos.includes('jefe') ||
    pos.includes('lider')
  ) {
    return 2;
  }

  if (
    sstRoleCategory === 'SUPERVISORES_MANDOS_MEDIOS' ||
    pos.includes('coordinador') ||
    pos.includes('supervisor') ||
    pos.includes('encargado') ||
    pos.includes('administrador')
  ) {
    return 3;
  }

  return 4;
}

/**
 * Desplaza recursivamente un subárbol posicionado en el eje X
 */
function shiftSubtree(sub: PositionedOrgNode, dx: number): void {
  sub.x += dx;
  sub.leftContour = sub.leftContour.map(v => v + dx);
  sub.rightContour = sub.rightContour.map(v => v + dx);
  sub.children.forEach(c => shiftSubtree(c, dx));
}

/**
 * Algoritmo de posicionamiento simétrico por contornos (Tidy Tree Layout):
 * - Evita colisiones en cualquier nivel de profundidad.
 * - Si un nodo tiene un número impar de hijos, se alinea exactamente con el hijo central (línea recta perfecta).
 * - Si un nodo tiene un número par de hijos, se ubica exactamente en el punto medio entre los dos hijos centrales,
 *   evitando que la línea vertical del padre quede corrida o montada sobre uno de los hijos.
 */
function buildPositionedSubtree(
  node: OrgTreeNode,
  depth: number,
  collapsedIds: Record<string, boolean>
): PositionedOrgNode {
  const y = CANVAS_PAD_Y + depth * LEVEL_STRIDE;
  const isCollapsed = !!collapsedIds[node.worker.id];
  const visibleChildren = isCollapsed ? [] : node.children;

  if (visibleChildren.length === 0) {
    return {
      node,
      x: 0,
      y,
      children: [],
      leftContour: [-CARD_W / 2],
      rightContour: [CARD_W / 2]
    };
  }

  const childLayouts = visibleChildren.map(c =>
    buildPositionedSubtree(c, depth + 1, collapsedIds)
  );

  // Colocar el primer hijo en x = 0 e ir acumulando el contorno derecho por nivel
  const accRight = [...childLayouts[0].rightContour];

  for (let i = 1; i < childLayouts.length; i++) {
    const curr = childLayouts[i];
    let minShift = CARD_W + H_GAP;
    const sharedDepth = Math.min(accRight.length, curr.leftContour.length);
    for (let d = 0; d < sharedDepth; d++) {
      const needed = accRight[d] - curr.leftContour[d] + H_GAP;
      if (needed > minShift) {
        minShift = needed;
      }
    }
    shiftSubtree(curr, minShift);

    for (let d = 0; d < curr.rightContour.length; d++) {
      if (d < accRight.length) {
        accRight[d] = Math.max(accRight[d], curr.rightContour[d]);
      } else {
        accRight.push(curr.rightContour[d]);
      }
    }
  }

  // Uniformizar el espaciado entre hermanos directos cuando un hermano del extremo tiene subárbol ancho
  // para que todas las tarjetas del mismo nivel conserven simetría visual
  if (childLayouts.length >= 3) {
    const gaps: number[] = [];
    for (let i = 0; i < childLayouts.length - 1; i++) {
      gaps.push(childLayouts[i + 1].x - childLayouts[i].x);
    }
    const maxGap = Math.max(...gaps);
    const minGap = Math.min(...gaps);
    if (maxGap > minGap) {
      // Distribuir de forma equilibrada para que el centro quede limpio y simétrico
      const balancedStep = Math.round(minGap + (maxGap - minGap) * 0.65);
      for (let i = 1; i < childLayouts.length; i++) {
        const currentDist = childLayouts[i].x - childLayouts[i - 1].x;
        if (currentDist < balancedStep) {
          const extra = balancedStep - currentDist;
          for (let j = i; j < childLayouts.length; j++) {
            shiftSubtree(childLayouts[j], extra);
          }
        }
      }
    }
  }

  // Calcular la posición X ideal del padre según paridad de hijos:
  // - Impar: colineal con el hijo central
  // - Par: punto medio exacto entre los dos hijos centrales (nunca cae encima de un hijo)
  const k = childLayouts.length;
  let parentX = 0;
  if (k === 1) {
    parentX = childLayouts[0].x;
  } else if (k % 2 === 1) {
    parentX = childLayouts[Math.floor(k / 2)].x;
  } else {
    const mid = k / 2;
    parentX = Math.round((childLayouts[mid - 1].x + childLayouts[mid].x) / 2);
  }

  // Centrar los hijos respecto al padre en x = 0
  childLayouts.forEach(c => shiftSubtree(c, -parentX));

  // Construir contornos combinados del subárbol con raíz en x = 0
  const maxChildDepth = Math.max(...childLayouts.map(c => c.leftContour.length));
  const leftContour: number[] = [-CARD_W / 2];
  const rightContour: number[] = [CARD_W / 2];

  for (let d = 0; d < maxChildDepth; d++) {
    let minL = Infinity;
    let maxR = -Infinity;
    for (const c of childLayouts) {
      if (d < c.leftContour.length) {
        if (c.leftContour[d] < minL) minL = c.leftContour[d];
        if (c.rightContour[d] > maxR) maxR = c.rightContour[d];
      }
    }
    leftContour.push(minL);
    rightContour.push(maxR);
  }

  return {
    node,
    x: 0,
    y,
    children: childLayouts,
    leftContour,
    rightContour
  };
}

/**
 * Empaqueta múltiples raíces de izquierda a derecha y normaliza todas las coordenadas a valores positivos
 */
function computeOrgChartLayout(
  roots: OrgTreeNode[],
  collapsedIds: Record<string, boolean>
): {
  flatNodes: PositionedOrgNode[];
  connectors: OrgConnectorLine[];
  totalWidth: number;
  totalHeight: number;
} {
  if (roots.length === 0) {
    return { flatNodes: [], connectors: [], totalWidth: 0, totalHeight: 0 };
  }

  const rootLayouts = roots.map(r => buildPositionedSubtree(r, 0, collapsedIds));

  // Separar múltiples raíces entre sí
  let cursorRight = Math.max(...rootLayouts[0].rightContour);
  for (let i = 1; i < rootLayouts.length; i++) {
    const rLayout = rootLayouts[i];
    const rLeft = Math.min(...rLayout.leftContour);
    const shift = cursorRight - rLeft + H_GAP * 1.5;
    shiftSubtree(rLayout, shift);
    cursorRight = Math.max(...rLayout.rightContour);
  }

  // Encontrar minX, maxX y maxY globales
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = 0;

  const flatNodes: PositionedOrgNode[] = [];
  const connectors: OrgConnectorLine[] = [];

  const collect = (pNode: PositionedOrgNode) => {
    if (pNode.x - CARD_W / 2 < minX) minX = pNode.x - CARD_W / 2;
    if (pNode.x + CARD_W / 2 > maxX) maxX = pNode.x + CARD_W / 2;
    if (pNode.y + CARD_H > maxY) maxY = pNode.y + CARD_H;
    flatNodes.push(pNode);
    pNode.children.forEach(collect);
  };
  rootLayouts.forEach(collect);

  // Normalizar X para que inicie en CANVAS_PAD_X
  const offsetX = Math.round(-minX + CANVAS_PAD_X);
  rootLayouts.forEach(r => shiftSubtree(r, offsetX));

  // Construir conectores ortogonales exactos
  const buildConnectors = (pNode: PositionedOrgNode) => {
    if (pNode.children.length > 0) {
      const parentBottomY = pNode.y + CARD_H;
      const firstChild = pNode.children[0];
      const lastChild = pNode.children[pNode.children.length - 1];
      const childTopY = firstChild.y;
      const midY = Math.round(parentBottomY + (childTopY - parentBottomY) * 0.56);

      connectors.push({
        id: `conn-${pNode.node.worker.id}`,
        parentX: Math.round(pNode.x),
        parentBottomY,
        midY,
        firstChildX: Math.round(firstChild.x),
        lastChildX: Math.round(lastChild.x),
        childrenCoords: pNode.children.map(c => ({
          id: c.node.worker.id,
          x: Math.round(c.x),
          topY: c.y
        }))
      });

      pNode.children.forEach(buildConnectors);
    }
  };
  rootLayouts.forEach(buildConnectors);

  const totalWidth = Math.round(maxX - minX + CANVAS_PAD_X * 2);
  const totalHeight = Math.round(maxY + CANVAS_PAD_Y);

  return { flatNodes, connectors, totalWidth, totalHeight };
}

export const WorkersOrgChartView: React.FC<WorkersOrgChartViewProps> = ({
  onEditWorker,
  onOpenDossier
}) => {
  const { isDemo } = useAuth();
  const { organization, workers, updateWorker, showNotification } = useApp();

  const [includeInactive, setIncludeInactive] = useState(false);
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState<number>(100);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [showQuickAssignTable, setShowQuickAssignTable] = useState(false);

  const visibleWorkers = useMemo(() => {
    const seenIds = new Set<string>();
    const seenDocs = new Set<string>();
    return workers.filter(w => {
      if (!w || !w.id) return false;
      if (seenIds.has(w.id)) return false;
      seenIds.add(w.id);

      const cleanDoc = (w.docNumber || '').replace(/\D/g, '');
      if (cleanDoc && cleanDoc.length >= 6) {
        if (seenDocs.has(cleanDoc)) return false;
        seenDocs.add(cleanDoc);
      }

      if (!includeInactive && w.status === 'INACTIVO') return false;
      if (areaFilter !== 'ALL' && w.area !== areaFilter) return false;
      return true;
    });
  }, [workers, includeInactive, areaFilter]);

  const availableAreas = useMemo(() => {
    return Array.from(new Set(workers.map(w => w.area).filter(Boolean)));
  }, [workers]);

  // Resolver padre de cada trabajador (por ID, por nombre o por cargo)
  const parentMap = useMemo(() => {
    const map = new Map<string, string | null>();
    const workerById = new Map<string, MasterWorker>();
    visibleWorkers.forEach(w => workerById.set(w.id, w));

    visibleWorkers.forEach(w => {
      if (
        w.immediateBossId === 'ROOT' ||
        (w.immediateBoss &&
          /cabeza|nivel directivo|junta directiva|no reporta|ninguno/i.test(w.immediateBoss))
      ) {
        map.set(w.id, 'ROOT');
        return;
      }

      if (w.immediateBossId && workerById.has(w.immediateBossId) && w.immediateBossId !== w.id) {
        map.set(w.id, w.immediateBossId);
        return;
      }

      if (w.immediateBoss && w.immediateBoss.trim()) {
        const raw = w.immediateBoss.trim().toLowerCase();
        const byNameOrPos = visibleWorkers.find(candidate => {
          if (candidate.id === w.id) return false;
          const full = `${candidate.firstName} ${candidate.lastName}`.toLowerCase();
          const pos = (candidate.position || '').toLowerCase();
          return (
            raw === full ||
            raw.includes(full) ||
            full.includes(raw) ||
            (pos.length > 4 && raw === pos)
          );
        });
        if (byNameOrPos) {
          map.set(w.id, byNameOrPos.id);
          return;
        }
      }

      if (inferPositionRank(w.position, w.sstRoleCategory) === 1 && !w.immediateBoss) {
        map.set(w.id, 'ROOT');
        return;
      }

      map.set(w.id, null);
    });

    // Prevención de ciclos
    visibleWorkers.forEach(w => {
      const visited = new Set<string>();
      let curr: string | null | undefined = w.id;
      while (curr && curr !== 'ROOT') {
        if (visited.has(curr)) {
          map.set(w.id, 'ROOT');
          break;
        }
        visited.add(curr);
        curr = map.get(curr) || null;
      }
    });

    return map;
  }, [visibleWorkers]);

  // Construir árbol jerárquico
  const { rootNodes, unassignedWorkers, maxDepth, assignedCount } = useMemo(() => {
    const nodeMap = new Map<string, OrgTreeNode>();
    visibleWorkers.forEach(w => {
      nodeMap.set(w.id, {
        worker: w,
        children: [],
        level: 1
      });
    });

    const roots: OrgTreeNode[] = [];
    const unassigned: MasterWorker[] = [];
    let assignedCounter = 0;

    visibleWorkers.forEach(w => {
      const parentId = parentMap.get(w.id);
      const node = nodeMap.get(w.id)!;

      if (parentId === 'ROOT') {
        assignedCounter++;
        node.resolvedBossName = 'Cabeza del Organigrama';
        roots.push(node);
      } else if (parentId && nodeMap.has(parentId)) {
        assignedCounter++;
        const parentNode = nodeMap.get(parentId)!;
        node.resolvedBossName = `${parentNode.worker.firstName} ${parentNode.worker.lastName}`;
        parentNode.children.push(node);
      } else if (w.immediateBoss && w.immediateBoss.trim()) {
        assignedCounter++;
        node.resolvedBossName = w.immediateBoss;
        roots.push(node);
      } else {
        unassigned.push(w);
      }
    });

    const sortNodes = (list: OrgTreeNode[], depth: number): number => {
      list.sort((a, b) => {
        const rankDiff =
          inferPositionRank(a.worker.position, a.worker.sstRoleCategory) -
          inferPositionRank(b.worker.position, b.worker.sstRoleCategory);
        if (rankDiff !== 0) return rankDiff;
        return `${a.worker.firstName} ${a.worker.lastName}`.localeCompare(
          `${b.worker.firstName} ${b.worker.lastName}`
        );
      });
      let deepest = depth;
      list.forEach(n => {
        n.level = depth;
        if (n.children.length > 0) {
          const childDepth = sortNodes(n.children, depth + 1);
          if (childDepth > deepest) deepest = childDepth;
        }
      });
      return deepest;
    };

    const computedMaxDepth = roots.length > 0 ? sortNodes(roots, 1) : 1;

    return {
      rootNodes: roots,
      unassignedWorkers: unassigned,
      maxDepth: computedMaxDepth,
      assignedCount: assignedCounter
    };
  }, [visibleWorkers, parentMap]);

  // Layout geométrico exacto para la vista en pantalla
  const mainTreeLayout = useMemo(
    () => computeOrgChartLayout(rootNodes, collapsedIds),
    [rootNodes, collapsedIds]
  );

  // Función para actualizar a quién reporta un trabajador inmediatamente
  const handleAssignBoss = (worker: MasterWorker, selectedValue: string) => {
    if (isDemo) {
      showNotification('Modo demostración: edición deshabilitada', 'warning');
      return;
    }

    if (selectedValue === '__ROOT__') {
      updateWorker(
        worker.id,
        {
          immediateBossId: 'ROOT',
          immediateBoss: 'Nivel Directivo Superior / Cabeza del Organigrama'
        },
        'Definido como Cabeza del Organigrama / Nivel Directivo'
      );
      return;
    }

    if (selectedValue === '') {
      updateWorker(
        worker.id,
        {
          immediateBossId: undefined,
          immediateBoss: undefined
        },
        'Línea de reporte removida en el Organigrama'
      );
      return;
    }

    const boss = workers.find(w => w.id === selectedValue);
    if (boss) {
      updateWorker(
        worker.id,
        {
          immediateBossId: boss.id,
          immediateBoss: `${boss.firstName} ${boss.lastName} (${boss.position})`
        },
        `Asignado reporte jerárquico a ${boss.firstName} ${boss.lastName} en el Organigrama`
      );
    }
  };

  // Auto-estructurar organigrama según cargos y áreas
  const handleAutoBuildHierarchy = () => {
    if (isDemo) return;
    const activeList = workers.filter(w => w.status !== 'INACTIVO');
    if (activeList.length === 0) {
      showNotification('No hay trabajadores activos para estructurar el organigrama', 'warning');
      return;
    }

    const ranked = activeList.map(w => ({
      worker: w,
      rank: inferPositionRank(w.position, w.sstRoleCategory)
    }));
    const minRank = Math.min(...ranked.map(r => r.rank));
    const topLeaders = ranked.filter(r => r.rank === minRank).map(r => r.worker);
    const primaryLeader = topLeaders[0];

    const areaManagers = new Map<string, MasterWorker>();
    ranked
      .filter(r => r.rank === 2 || r.rank === 3)
      .sort((a, b) => a.rank - b.rank)
      .forEach(r => {
        if (r.worker.area && !areaManagers.has(r.worker.area)) {
          areaManagers.set(r.worker.area, r.worker);
        }
      });

    const productionBoss = ranked.find(
      r =>
        (r.rank === 2 || r.rank === 3) &&
        /produccion|operacion|planta|bodega/i.test(
          `${r.worker.position} ${r.worker.area}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        )
    )?.worker;

    let updatedCount = 0;

    activeList.forEach(w => {
      const rank = inferPositionRank(w.position, w.sstRoleCategory);

      if (w.id === primaryLeader.id || (rank === 1 && minRank === 1)) {
        updateWorker(
          w.id,
          {
            immediateBossId: 'ROOT',
            immediateBoss: 'Nivel Directivo Superior / Cabeza del Organigrama'
          },
          'Auto-estructuración de Organigrama: Nivel Directivo'
        );
        updatedCount++;
        return;
      }

      if (rank === 2) {
        updateWorker(
          w.id,
          {
            immediateBossId: primaryLeader.id,
            immediateBoss: `${primaryLeader.firstName} ${primaryLeader.lastName} (${primaryLeader.position})`
          },
          'Auto-estructuración de Organigrama: Reporta a Gerencia General'
        );
        updatedCount++;
        return;
      }

      const sameAreaBoss = areaManagers.get(w.area);
      if (
        sameAreaBoss &&
        sameAreaBoss.id !== w.id &&
        inferPositionRank(sameAreaBoss.position, sameAreaBoss.sstRoleCategory) < rank
      ) {
        updateWorker(
          w.id,
          {
            immediateBossId: sameAreaBoss.id,
            immediateBoss: `${sameAreaBoss.firstName} ${sameAreaBoss.lastName} (${sameAreaBoss.position})`
          },
          `Auto-estructuración de Organigrama: Reporta a Jefatura de ${w.area}`
        );
        updatedCount++;
        return;
      }

      const posNorm = `${w.position} ${w.area}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (
        productionBoss &&
        productionBoss.id !== w.id &&
        /produccion|impresion|instalador|operari|auxiliar de produccion|planta|bodega/.test(posNorm)
      ) {
        updateWorker(
          w.id,
          {
            immediateBossId: productionBoss.id,
            immediateBoss: `${productionBoss.firstName} ${productionBoss.lastName} (${productionBoss.position})`
          },
          'Auto-estructuración de Organigrama: Reporta a Jefatura de Producción / Operaciones'
        );
        updatedCount++;
        return;
      }

      updateWorker(
        w.id,
        {
          immediateBossId: primaryLeader.id,
          immediateBoss: `${primaryLeader.firstName} ${primaryLeader.lastName} (${primaryLeader.position})`
        },
        'Auto-estructuración de Organigrama: Reporta a Dirección General'
      );
      updatedCount++;
    });

    showNotification(
      `✓ Organigrama estructurado automáticamente para ${updatedCount} trabajadores según cargos y áreas`,
      'success'
    );
  };

  const toggleCollapse = (id: string) => {
    setCollapsedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Descargar / Imprimir Organigrama en PDF (Tamaño Oficio Horizontal con misma estructura e imágenes de los trabajadores)
  const handlePrintOrgChartPdf = () => {
    const printWindow = window.open('', '_blank', 'width=1360,height=880');
    if (!printWindow) {
      showNotification(
        'Por favor habilite las ventanas emergentes para descargar el Organigrama en PDF.',
        'warning'
      );
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];

    const escapeHtml = (str: string) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const resolveAbsolutePhotoUrl = (rawUrl?: string): string => {
      if (!rawUrl || !rawUrl.trim()) return '';
      const trimmed = rawUrl.trim();
      if (
        trimmed.startsWith('data:') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://') ||
        trimmed.startsWith('blob:')
      ) {
        return trimmed;
      }
      try {
        return new URL(trimmed, window.location.origin).href;
      } catch {
        return trimmed;
      }
    };

    // En el PDF siempre imprimimos el árbol completo expandido (incluyendo los no asignados si existen)
    const allRootsForPrint: OrgTreeNode[] = [
      ...rootNodes,
      ...unassignedWorkers.map(w => ({
        worker: w,
        children: [],
        level: 1,
        resolvedBossName: 'Pendiente por asignar'
      }))
    ];

    const pdfLayout = computeOrgChartLayout(allRootsForPrint, {});

    // SVG de líneas conectoras gruesas y precisas para el PDF
    const svgLinesHtml = pdfLayout.connectors
      .map(conn => {
        const horizLine =
          conn.firstChildX !== conn.lastChildX
            ? `<line x1="${conn.firstChildX}" y1="${conn.midY}" x2="${conn.lastChildX}" y2="${conn.midY}" stroke="#0f766e" stroke-width="3" stroke-linecap="round" />`
            : '';
        const childVerticals = conn.childrenCoords
          .map(
            c => `
            <line x1="${c.x}" y1="${conn.midY}" x2="${c.x}" y2="${c.topY}" stroke="#0f766e" stroke-width="3" stroke-linecap="round" />
            <circle cx="${c.x}" cy="${c.topY}" r="3.5" fill="#0f766e" />
          `
          )
          .join('');
        const countLabel = conn.childrenCoords.length;
        const badgeW = 108;
        const badgeH = 18;
        const badgeY = Math.round(conn.parentBottomY + (conn.midY - conn.parentBottomY) / 2 - badgeH / 2);

        return `
          <g>
            <line x1="${conn.parentX}" y1="${conn.parentBottomY}" x2="${conn.parentX}" y2="${conn.midY}" stroke="#0f766e" stroke-width="3" stroke-linecap="round" />
            ${horizLine}
            <circle cx="${conn.parentX}" cy="${conn.midY}" r="3.5" fill="#0f766e" />
            ${childVerticals}
            <rect x="${conn.parentX - badgeW / 2}" y="${badgeY}" width="${badgeW}" height="${badgeH}" rx="9" fill="#ffffff" stroke="#0f766e" stroke-width="1.5" />
            <text x="${conn.parentX}" y="${badgeY + 12}" text-anchor="middle" font-size="9" font-weight="800" fill="#0f766e" font-family="Segoe UI, Arial, sans-serif">
              ${countLabel} ${countLabel === 1 ? 'reporte directo' : 'reportes directos'}
            </text>
          </g>
        `;
      })
      .join('');

    // Tarjetas posicionadas idénticas a la plataforma, conservando las fotos de los trabajadores
    const cardsHtml = pdfLayout.flatNodes
      .map(pNode => {
        const w = pNode.node.worker;
        const rank = inferPositionRank(w.position, w.sstRoleCategory);
        const left = Math.round(pNode.x - CARD_W / 2);
        const top = Math.round(pNode.y);
        const photoSrc = resolveAbsolutePhotoUrl(w.photoUrl);
        const initials = `${(w.firstName || 'T').charAt(0)}${(w.lastName || 'R').charAt(0)}`.toUpperCase();

        const headerGrad =
          rank === 1
            ? 'background: linear-gradient(90deg, #047857, #0f766e); color: #ffffff;'
            : rank === 2
            ? 'background: linear-gradient(90deg, #0d9488, #0e7490); color: #ffffff;'
            : rank === 3
            ? 'background: linear-gradient(90deg, #0284c7, #1d4ed8); color: #ffffff;'
            : 'background: #f1f5f9; color: #1e293b; border-bottom: 1px solid #e2e8f0;';

        const cardBorder =
          rank === 1
            ? 'border: 2px solid #6ee7b7;'
            : rank === 2
            ? 'border: 2px solid #5eead4;'
            : 'border: 1.5px solid #cbd5e1;';

        const levelBadgeStyle =
          rank <= 3
            ? 'background: rgba(255,255,255,0.22); color: #ffffff;'
            : 'background: #e2e8f0; color: #334155;';

        const avatarColors =
          rank === 1
            ? 'background: #d1fae5; color: #065f46; border: 1px solid #a7f3d0;'
            : rank === 2
            ? 'background: #ccfbf1; color: #115e59; border: 1px solid #99f6e4;'
            : 'background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1;';

        const parentId = parentMap.get(w.id);
        let bossShort = 'Sin asignar';
        if (parentId === 'ROOT') {
          bossShort = '⭐ Cabeza del Organigrama';
        } else if (parentId) {
          const bossObj = workers.find(b => b.id === parentId);
          if (bossObj) {
            bossShort = `${bossObj.firstName} ${bossObj.lastName}`;
          }
        } else if (w.immediateBoss) {
          bossShort = w.immediateBoss;
        }

        const photoHtml = photoSrc
          ? `<div class="pdf-avatar-wrap">
               <img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(w.firstName)}" class="pdf-avatar-img" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
               <div class="pdf-avatar-fallback" style="display:none;${avatarColors}">${escapeHtml(initials)}</div>
             </div>`
          : `<div class="pdf-avatar-fallback" style="display:flex;${avatarColors}">${escapeHtml(initials)}</div>`;

        const sstBadgeHtml = w.hasSstResponsibilities
          ? `<span class="pdf-sst-badge">🛡️ ${escapeHtml(w.sstRoleTitle || 'Rol SST')}</span>`
          : `<span class="pdf-general-badge">Personal General</span>`;

        return `
          <div class="pdf-org-card" style="left:${left}px;top:${top}px;width:${CARD_W}px;height:${CARD_H}px;${cardBorder}">
            <div class="pdf-card-header" style="${headerGrad}">
              <span class="pdf-card-pos">${escapeHtml(w.position)}</span>
              <span class="pdf-card-lvl" style="${levelBadgeStyle}">Nivel ${pNode.node.level}</span>
            </div>
            <div class="pdf-card-body">
              <div class="pdf-worker-row">
                ${photoHtml}
                <div class="pdf-worker-info">
                  <div class="pdf-worker-name">${escapeHtml(w.firstName)} ${escapeHtml(w.lastName)}</div>
                  <div class="pdf-worker-area">🏢 ${escapeHtml(w.area)}</div>
                </div>
              </div>
              <div class="pdf-boss-row">
                <span class="pdf-boss-lbl">Jefe:</span>
                <span class="pdf-boss-val">${escapeHtml(bossShort)}</span>
              </div>
              <div class="pdf-card-footer">
                ${sstBadgeHtml}
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Organigrama Organizacional (Oficio Horizontal) - ${escapeHtml(organization.name)}</title>
        <style>
          /* Tamaño Oficio en Horizontal (Legal Landscape: 355.6mm x 215.9mm) */
          @page {
            size: 355.6mm 215.9mm;
            margin: 6mm;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 12px;
            background: #ffffff;
          }
          .pdf-page-sheet {
            width: 100%;
            max-width: 1310px;
            margin: 0 auto;
          }
          .org-stage-viewport {
            width: 100%;
            border: 1.5px solid #cbd5e1;
            border-radius: 14px;
            background: #f8fafc;
            padding: 10px;
            display: flex;
            justify-content: center;
            align-items: flex-start;
            overflow: hidden;
          }
          #org-scalable-canvas {
            position: relative;
            width: ${pdfLayout.totalWidth}px;
            height: ${pdfLayout.totalHeight}px;
            transform-origin: top center;
            margin: 0 auto;
          }
          .pdf-org-card {
            position: absolute;
            background: #ffffff;
            border-radius: 14px;
            overflow: hidden;
            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
            display: flex;
            flex-direction: column;
            text-align: left;
          }
          .pdf-card-header {
            height: 28px;
            padding: 0 10px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
          }
          .pdf-card-pos {
            font-size: 9.5px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.25px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .pdf-card-lvl {
            font-size: 8.5px;
            font-weight: 800;
            padding: 2px 6px;
            border-radius: 5px;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .pdf-card-body {
            padding: 7px 10px 6px 10px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            flex: 1;
          }
          .pdf-worker-row {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .pdf-avatar-wrap {
            width: 38px;
            height: 38px;
            flex-shrink: 0;
            position: relative;
          }
          .pdf-avatar-img {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            object-fit: cover;
            border: 1.5px solid #cbd5e1;
            display: block;
          }
          .pdf-avatar-fallback {
            width: 38px;
            height: 38px;
            border-radius: 10px;
            align-items: center;
            justify-content: center;
            font-weight: 900;
            font-size: 12px;
            flex-shrink: 0;
          }
          .pdf-worker-info {
            min-width: 0;
            flex: 1;
          }
          .pdf-worker-name {
            font-size: 10.5px;
            font-weight: 800;
            color: #0f172a;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .pdf-worker-area {
            font-size: 9px;
            color: #64748b;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-top: 2px;
          }
          .pdf-boss-row {
            display: flex;
            align-items: center;
            gap: 4px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 2px 6px;
            font-size: 8.5px;
          }
          .pdf-boss-lbl {
            font-weight: 800;
            color: #64748b;
            text-transform: uppercase;
            flex-shrink: 0;
          }
          .pdf-boss-val {
            font-weight: 700;
            color: #1e293b;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .pdf-card-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-top: 2px;
          }
          .pdf-sst-badge {
            display: inline-block;
            padding: 1.5px 7px;
            border-radius: 999px;
            background: #fff7ed;
            color: #9a3412;
            border: 1px solid #fed7aa;
            font-size: 8.5px;
            font-weight: 800;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 195px;
          }
          .pdf-general-badge {
            font-size: 8.5px;
            color: #64748b;
            font-weight: 600;
          }
          .format-note {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 10px;
            color: #065f46;
            font-weight: 700;
            margin-bottom: 6px;
          }
          .watermark {
            position: fixed;
            bottom: 4mm;
            right: 6mm;
            font-size: 8.5px;
            color: #94a3b8;
            opacity: 0.55;
            font-weight: 700;
            letter-spacing: 0.4px;
            pointer-events: none;
          }
          @media print {
            .no-print, .no-print-bar { display: none !important; }
            body { padding: 0; margin: 0; }
            .pdf-page-sheet { max-width: 100%; }
          }
        </style>
      </head>
      <body>
        <div class="pdf-page-sheet">
          ${buildControlledDocumentHeaderHtml({
            org: organization,
            code: 'ORG-SST-001',
            title: 'ORGANIGRAMA GENERAL DE CARGOS Y ESTRUCTURA DE REPORTE SG-SST',
            subtitle: 'Estándar 2.3.1 (Res. 0312/2019) • Decreto 1072 de 2015 Art. 2.2.4.6.8 • Formato Oficio Horizontal',
            version: '001',
            date: todayStr,
            status: `${visibleWorkers.length} CARGOS`,
            responsible: 'Responsable SG-SST',
            toolbarLabel: 'Organigrama Oficial en Tamaño Oficio Horizontal (ORG-SST-001)'
          })}

          <div class="format-note">
            <span>ESTRUCTURA JERÁRQUICA OFICIAL Y LÍNEAS DE REPORTE (${assignedCount} de ${visibleWorkers.length} cargos • ${maxDepth} niveles)</span>
            <span>Formato de Impresión: Oficio Horizontal (Legal Landscape 35.6 × 21.6 cm)</span>
          </div>

          <div class="org-stage-viewport" id="org-stage-viewport">
            <div id="org-scalable-canvas">
              <svg
                width="${pdfLayout.totalWidth}"
                height="${pdfLayout.totalHeight}"
                viewBox="0 0 ${pdfLayout.totalWidth} ${pdfLayout.totalHeight}"
                style="position:absolute;top:0;left:0;pointer-events:none;z-index:1;"
              >
                ${svgLinesHtml}
              </svg>
              <div style="position:relative;z-index:2;width:${pdfLayout.totalWidth}px;height:${pdfLayout.totalHeight}px;">
                ${cardsHtml}
              </div>
            </div>
          </div>

          ${buildControlledDocumentFooterHtml({
            org: organization,
            version: '001',
            date: todayStr,
            defaultChangeDescription:
              'Emisión oficial del Organigrama Organizacional y Estructura de Reporte SG-SST conforme al Artículo 2.2.4.6.8 del Decreto 1072 de 2015 y Estándar 2.3.1 de la Resolución 0312 de 2019.'
          })}
        </div>

        <div class="watermark">AGAE SOLUTIONS</div>

        <script>
          (function() {
            function fitOrgChartToLegalLandscape() {
              var canvas = document.getElementById('org-scalable-canvas');
              var viewport = document.getElementById('org-stage-viewport');
              if (!canvas || !viewport) return;
              var naturalW = ${pdfLayout.totalWidth};
              var naturalH = ${pdfLayout.totalHeight};
              // Área útil en Tamaño Oficio Horizontal (355.6mm x 215.9mm con márgenes y encabezado/pie)
              var maxPrintW = Math.min(viewport.clientWidth ? viewport.clientWidth - 20 : 1260, 1260);
              var maxPrintH = 470;
              var scaleX = maxPrintW / Math.max(naturalW, 1);
              var scaleY = maxPrintH / Math.max(naturalH, 1);
              var scale = Math.min(1, scaleX, scaleY);
              canvas.style.transform = 'scale(' + scale.toFixed(4) + ')';
              viewport.style.height = Math.ceil(naturalH * scale + 22) + 'px';
            }
            window.addEventListener('load', fitOrgChartToLegalLandscape);
            window.addEventListener('resize', fitOrgChartToLegalLandscape);
            window.addEventListener('beforeprint', fitOrgChartToLegalLandscape);
            setTimeout(fitOrgChartToLegalLandscape, 60);
          })();
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Render de una tarjeta de trabajador posicionada (o en la bandeja de no asignados)
  const renderWorkerCard = (
    w: MasterWorker,
    level: number,
    stylePos?: React.CSSProperties
  ): React.ReactNode => {
    const rank = inferPositionRank(w.position, w.sstRoleCategory);
    const matchesSearch =
      searchQuery.trim().length > 0 &&
      (`${w.firstName} ${w.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (w.position || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (w.area || '').toLowerCase().includes(searchQuery.toLowerCase()));

    const currentBossSelectValue =
      parentMap.get(w.id) === 'ROOT' ? '__ROOT__' : parentMap.get(w.id) || '';

    const headerStyle =
      rank === 1
        ? 'bg-gradient-to-r from-emerald-700 to-teal-700 text-white'
        : rank === 2
        ? 'bg-gradient-to-r from-teal-600 to-cyan-700 text-white'
        : rank === 3
        ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white'
        : 'bg-slate-100 text-slate-800 border-b border-slate-200';

    return (
      <div
        key={w.id}
        style={stylePos}
        className={`rounded-2xl bg-white border-2 transition-shadow shadow-sm hover:shadow-md overflow-hidden flex flex-col justify-between ${
          matchesSearch
            ? 'ring-2 ring-emerald-500 border-emerald-500'
            : rank === 1
            ? 'border-emerald-300'
            : rank === 2
            ? 'border-teal-300'
            : 'border-slate-200/90'
        }`}
      >
        {/* Franja Superior del Cargo */}
        <div className={`h-7 px-3 flex items-center justify-between gap-2 shrink-0 ${headerStyle}`}>
          <span
            className="text-[10.5px] font-extrabold uppercase tracking-wide truncate"
            title={w.position}
          >
            {w.position}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
              rank <= 3 ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            Nivel {level}
          </span>
        </div>

        {/* Cuerpo Compacto */}
        <div className="px-3 py-2 flex-1 flex flex-col justify-between text-left">
          {/* Foto y Nombre */}
          <div className="flex items-center gap-2.5">
            {w.photoUrl ? (
              <img
                src={w.photoUrl}
                alt={w.firstName}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                  rank === 1
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : rank === 2
                    ? 'bg-teal-100 text-teal-800 border border-teal-200'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {w.firstName.charAt(0)}
                {w.lastName.charAt(0)}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div
                className="font-bold text-slate-900 text-[11.5px] leading-tight truncate cursor-pointer hover:text-emerald-700"
                onClick={() => onOpenDossier(w.id)}
                title={`${w.firstName} ${w.lastName}`}
              >
                {w.firstName} {w.lastName}
              </div>
              <div className="text-[10px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                <Building className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{w.area}</span>
              </div>
            </div>
          </div>

          {/* Selector compacto de 1 sola línea: Jefe Inmediato */}
          <div className="flex items-center gap-1.5 bg-slate-50/90 border border-slate-200/80 rounded-lg px-2 py-0.5">
            <span className="text-[9px] font-extrabold uppercase text-slate-400 shrink-0">
              Jefe:
            </span>
            <select
              value={currentBossSelectValue}
              onChange={e => handleAssignBoss(w, e.target.value)}
              disabled={isDemo}
              className="flex-1 min-w-0 bg-transparent text-slate-700 text-[10px] font-semibold truncate focus:outline-none cursor-pointer"
              title="Seleccionar a quién reporta / Jefe inmediato"
            >
              <option value="">-- Sin asignar --</option>
              <option value="__ROOT__">⭐ Cabeza del Organigrama</option>
              {workers
                .filter(cand => cand.id !== w.id && (includeInactive || cand.status !== 'INACTIVO'))
                .map(cand => (
                  <option key={cand.id} value={cand.id}>
                    {cand.firstName} {cand.lastName} — {cand.position}
                  </option>
                ))}
            </select>
          </div>

          {/* Pie de Tarjeta: Rol SST y Botones */}
          <div className="flex items-center justify-between gap-1.5 pt-0.5">
            {w.hasSstResponsibilities ? (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-orange-50 text-orange-800 border border-orange-200 truncate max-w-[148px]"
                title={w.sstRoleTitle || 'Con Responsabilidades SST'}
              >
                <ShieldCheck className="w-3 h-3 text-orange-600 shrink-0" />
                <span className="truncate">{w.sstRoleTitle || 'Rol SST'}</span>
              </span>
            ) : (
              <span className="text-[9.5px] text-slate-400 font-medium">Personal General</span>
            )}

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenDossier(w.id)}
                className="p-1 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                title="Abrir Expediente 360°"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
              {!isDemo && (
                <button
                  type="button"
                  onClick={() => onEditWorker(w)}
                  className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                  title="Editar trabajador"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Barra Superior del Organigrama */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0 shadow-2xs">
            <FolderTree className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Organigrama Dinámico y Líneas de Reporte
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {assignedCount} de {visibleWorkers.length} ubicados • {maxDepth}{' '}
                {maxDepth === 1 ? 'nivel' : 'niveles'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Se construye dinámicamente según el campo <strong>¿A quién reporta? / Jefe Inmediato</strong> de cada trabajador. Al imprimir en PDF se ajusta a <strong>Tamaño Oficio Horizontal</strong> conservando fotos y estructura.
            </p>
          </div>
        </div>

        {/* Acciones Principales */}
        <div className="flex flex-wrap items-center gap-2">
          {!isDemo && visibleWorkers.length > 0 && (
            <button
              type="button"
              onClick={handleAutoBuildHierarchy}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-all cursor-pointer"
              title="Organiza automáticamente los niveles jerárquicos según los cargos (Gerente -> Jefes -> Auxiliares/Asistentes)"
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Auto-estructurar por Cargos</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowQuickAssignTable(!showQuickAssignTable)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              showQuickAssignTable
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>
              {showQuickAssignTable ? 'Ocultar Matriz de Reportes' : 'Asignación Rápida en Tabla'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrintOrgChartPdf}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / PDF (Oficio Horizontal)</span>
          </button>
        </div>
      </div>

      {/* Banner de Ayuda cuando hay trabajadores sin jefe asignado */}
      {unassignedWorkers.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950">
              <strong className="font-bold block">
                Hay {unassignedWorkers.length} trabajador(es) pendientes por definir a quién reportan
              </strong>
              <span className="text-amber-800 text-[11px]">
                Haz clic en <strong>&ldquo;Auto-estructurar por Cargos&rdquo;</strong> para organizar toda la jerarquía en 1 clic, o selecciona el jefe inmediato en cada tarjeta inferior.
              </span>
            </div>
          </div>

          {!isDemo && (
            <button
              type="button"
              onClick={handleAutoBuildHierarchy}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Organizar Automáticamente Ahora</span>
            </button>
          )}
        </div>
      )}

      {/* Matriz Rápida de Asignación de Jefes Inmediatos (Desplegable) */}
      {showQuickAssignTable && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-700" />
              <span>Asignación Rápida de Líneas de Reporte (¿A quién reporta cada trabajador?)</span>
            </h4>
            <button
              type="button"
              onClick={() => setShowQuickAssignTable(false)}
              className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
            >
              Cerrar tabla ×
            </button>
          </div>

          <div className="overflow-x-auto max-h-72 border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] uppercase sticky top-0">
                <tr>
                  <th className="py-2 px-3">Trabajador</th>
                  <th className="py-2 px-3">Cargo Actual</th>
                  <th className="py-2 px-3">Área</th>
                  <th className="py-2 px-3">¿A quién reporta? / Jefe Inmediato</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleWorkers.map(w => {
                  const val =
                    parentMap.get(w.id) === 'ROOT' ? '__ROOT__' : parentMap.get(w.id) || '';
                  return (
                    <tr key={w.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-3 font-bold text-slate-900">
                        {w.firstName} {w.lastName}
                      </td>
                      <td className="py-2 px-3 text-emerald-800 font-semibold">{w.position}</td>
                      <td className="py-2 px-3 text-slate-600">{w.area}</td>
                      <td className="py-2 px-3">
                        <select
                          value={val}
                          onChange={e => handleAssignBoss(w, e.target.value)}
                          disabled={isDemo}
                          className="w-full max-w-xs px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-medium focus:outline-none focus:border-emerald-500"
                        >
                          <option value="">-- Seleccionar a quién reporta --</option>
                          <option value="__ROOT__">
                            ⭐ Nivel Directivo Superior / Cabeza del Organigrama
                          </option>
                          {workers
                            .filter(
                              cand =>
                                cand.id !== w.id && (includeInactive || cand.status !== 'INACTIVO')
                            )
                            .map(cand => (
                              <option key={cand.id} value={cand.id}>
                                {cand.firstName} {cand.lastName} — {cand.position} ({cand.area})
                              </option>
                            ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Controles de Filtro y Zoom del Lienzo */}
      <div className="p-3 rounded-xl bg-white border border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Resaltar trabajador o cargo en el organigrama..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-emerald-500 text-xs"
            />
          </div>

          <select
            value={areaFilter}
            onChange={e => setAreaFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Todas las Áreas ({availableAreas.length})</option>
            {availableAreas.map(a => (
              <option key={a} value={a}>
                Área: {a}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={e => setIncludeInactive(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>Incluir inactivos</span>
          </label>
        </div>

        {/* Controles de Zoom */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setZoom(z => Math.max(65, z - 10))}
            className="p-1 rounded hover:bg-white text-slate-700 transition-colors cursor-pointer"
            title="Alejar"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-mono font-bold text-[11px] text-slate-700">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom(z => Math.min(130, z + 10))}
            className="p-1 rounded hover:bg-white text-slate-700 transition-colors cursor-pointer"
            title="Acercar"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(100);
              setCollapsedIds({});
            }}
            className="p-1 rounded hover:bg-white text-slate-600 transition-colors cursor-pointer"
            title="Restablecer vista y expandir todo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Lienzo Visual del Organigrama con Coordenadas Simétricas y Líneas SVG Gruesas */}
      <div className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/90 overflow-x-auto min-h-[420px]">
        {visibleWorkers.length === 0 ? (
          <div className="py-16 text-center text-slate-500 space-y-2">
            <Users className="w-10 h-10 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-700">
              No hay trabajadores registrados para mostrar en el organigrama
            </p>
            <p className="text-xs text-slate-500">
              Registra trabajadores o importa la nómina desde Excel indicando a quién reporta cada cargo.
            </p>
          </div>
        ) : (
          <div
            className="flex flex-col items-center min-w-full transition-transform origin-top"
            style={{ transform: `scale(${zoom / 100})` }}
          >
            {/* Árbol Jerárquico Principal Posicionado */}
            {mainTreeLayout.flatNodes.length > 0 && (
              <div
                className="relative mx-auto"
                style={{
                  width: `${mainTreeLayout.totalWidth}px`,
                  height: `${mainTreeLayout.totalHeight}px`
                }}
              >
                {/* Capa SVG de líneas conectoras gruesas (3px) y alineadas al pixel */}
                <svg
                  width={mainTreeLayout.totalWidth}
                  height={mainTreeLayout.totalHeight}
                  viewBox={`0 0 ${mainTreeLayout.totalWidth} ${mainTreeLayout.totalHeight}`}
                  className="absolute inset-0 pointer-events-none z-0"
                >
                  {mainTreeLayout.connectors.map(conn => (
                    <g key={conn.id}>
                      {/* Línea vertical del jefe hasta la barra horizontal */}
                      <line
                        x1={conn.parentX}
                        y1={conn.parentBottomY}
                        x2={conn.parentX}
                        y2={conn.midY}
                        stroke="#0f766e"
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                      {/* Barra horizontal entre el primer y último reporte directo */}
                      {conn.firstChildX !== conn.lastChildX && (
                        <line
                          x1={conn.firstChildX}
                          y1={conn.midY}
                          x2={conn.lastChildX}
                          y2={conn.midY}
                          stroke="#0f766e"
                          strokeWidth={3}
                          strokeLinecap="round"
                        />
                      )}
                      <circle cx={conn.parentX} cy={conn.midY} r={3.5} fill="#0f766e" />
                      {/* Bajantes verticales a cada reporte directo */}
                      {conn.childrenCoords.map(c => (
                        <React.Fragment key={c.id}>
                          <line
                            x1={c.x}
                            y1={conn.midY}
                            x2={c.x}
                            y2={c.topY}
                            stroke="#0f766e"
                            strokeWidth={3}
                            strokeLinecap="round"
                          />
                          <circle cx={c.x} cy={c.topY} r={3.5} fill="#0f766e" />
                        </React.Fragment>
                      ))}
                    </g>
                  ))}
                </svg>

                {/* Tarjetas de cada nodo y botón de colapsar/expandir equipo */}
                {mainTreeLayout.flatNodes.map(pNode => {
                  const w = pNode.node.worker;
                  const hasChildren = pNode.node.children.length > 0;
                  const isCollapsed = !!collapsedIds[w.id];
                  const cardLeft = Math.round(pNode.x - CARD_W / 2);
                  const cardTop = Math.round(pNode.y);

                  return (
                    <React.Fragment key={w.id}>
                      {renderWorkerCard(w, pNode.node.level, {
                        position: 'absolute',
                        left: `${cardLeft}px`,
                        top: `${cardTop}px`,
                        width: `${CARD_W}px`,
                        height: `${CARD_H}px`,
                        zIndex: 10
                      })}

                      {hasChildren && (
                        <button
                          type="button"
                          onClick={() => toggleCollapse(w.id)}
                          style={{
                            position: 'absolute',
                            left: `${Math.round(pNode.x)}px`,
                            top: `${cardTop + CARD_H + 17}px`,
                            transform: 'translate(-50%, -50%)',
                            zIndex: 20
                          }}
                          className="px-2.5 py-0.5 rounded-full bg-white hover:bg-emerald-50 border-2 border-teal-700/80 text-[9.5px] font-extrabold text-teal-900 flex items-center gap-1 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                          title={isCollapsed ? 'Mostrar equipo a cargo' : 'Contraer equipo a cargo'}
                        >
                          {isCollapsed ? (
                            <ChevronRight className="w-3 h-3 text-teal-700" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-teal-700" />
                          )}
                          <span>
                            {pNode.node.children.length}{' '}
                            {pNode.node.children.length === 1
                              ? 'reporte directo'
                              : 'reportes directos'}
                          </span>
                        </button>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Trabajadores pendientes de asignar jefe inmediato */}
            {unassignedWorkers.length > 0 && (
              <div className="w-full mt-6 pt-6 border-t border-dashed border-slate-300">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold">
                    Cargos pendientes por asignar ¿A quién reporta? ({unassignedWorkers.length})
                  </span>
                </div>
                <div className="flex flex-wrap items-start justify-center gap-5">
                  {unassignedWorkers.map(w =>
                    renderWorkerCard(w, 1, {
                      width: `${CARD_W}px`,
                      height: `${CARD_H}px`
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
