'use client';

import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Calendar,
  CheckSquare,
  Download,
  IdCard,
  Image as ImageIcon,
  Phone,
  Printer,
  Square,
  User,
  X
} from 'lucide-react';
import { BrigadeMember } from '@/types/emergency-management';

interface WorkerLite {
  id: string;
  firstName?: string;
  lastName?: string;
  position?: string;
  phone?: string;
  photoUrl?: string;
}

interface BrigadeIdCardModalProps {
  brigadeMembers: BrigadeMember[];
  workers: WorkerLite[];
  organization: {
    name?: string;
    nit?: string;
    logoUrl?: string;
  };
  initialMemberId?: string | null;
  onClose: () => void;
}

function formatShiftLabel(shift?: string): string {
  const s = String(shift || 'DIURNO').toUpperCase();
  if (s === 'NOCTURNO') return 'Nocturno';
  if (s === 'ROTATIVO') return 'Rotativo';
  return 'Diurno';
}

async function loadImageDataUrl(src?: string, alpha = 1): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG'; width: number; height: number } | null> {
  if (!src || typeof window === 'undefined') return null;
  return new Promise(resolve => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 300;
          canvas.height = img.naturalHeight || 300;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = alpha;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          ctx.globalAlpha = 1;
          resolve({
            dataUrl: canvas.toDataURL('image/png'),
            format: 'PNG',
            width: canvas.width,
            height: canvas.height
          });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

const CardVisual: React.FC<{
  member: BrigadeMember;
  photoUrl?: string;
  cargo: string;
  phone: string;
  companyLogoUrl?: string;
  companyName?: string;
  compact?: boolean;
}> = ({ member, photoUrl, cargo, phone, companyLogoUrl, companyName, compact = false }) => {
  return (
    <div
      className={`relative bg-white rounded-2xl border-2 border-[#0f2744] overflow-hidden select-none shadow-sm ${
        compact ? 'w-full aspect-[85.6/54]' : 'w-full max-w-[460px] aspect-[85.6/54]'
      }`}
    >
      {/* Marca de agua institucional AGAE */}
      <img
        src="/logo-agae.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-2.5 top-1.5 w-16 h-16 sm:w-20 sm:h-20 object-contain opacity-[0.14] z-0"
      />
      <div className="h-full flex flex-col justify-between p-3 sm:p-4 relative z-10">
        {/* Top Header */}
        <div>
          <div className="flex items-center justify-between gap-2 pb-2">
            {/* Client Logo */}
            <div className="w-[38%] h-10 flex items-center justify-center">
              {companyLogoUrl ? (
                <img
                  src={companyLogoUrl}
                  alt={companyName || 'Logo empresa'}
                  className="max-h-9 max-w-full object-contain"
                />
              ) : (
                <div className="w-full h-9 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 flex items-center justify-center gap-1 px-1.5 text-[9px] text-slate-400 text-center leading-tight">
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Logo de la empresa</span>
                </div>
              )}
            </div>

            <div className="h-8 w-[1.5px] bg-[#0f2744]/80 shrink-0" />

            {/* Title */}
            <div className="flex-1 flex items-center justify-between gap-1.5 min-w-0">
              <div className="font-black text-[#0f2744] leading-[1.05] tracking-tight text-[11px] sm:text-[13px] uppercase">
                BRIGADA DE
                <br />
                EMERGENCIAS
              </div>
            </div>
          </div>

          {/* Divider bar navy + lime */}
          <div className="flex items-center gap-1.5">
            <div className="h-[2.5px] flex-1 bg-[#0f2744] rounded-full" />
            <div className="h-[3px] w-[36%] bg-[#84cc16] rounded-full" />
          </div>
        </div>

        {/* Body */}
        <div className="flex items-center gap-3 sm:gap-4 my-auto py-1.5">
          {/* Photo */}
          <div className="w-[29%] aspect-[3/3.5] rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
            {photoUrl ? (
              <img src={photoUrl} alt={member.fullName} className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 p-1 text-center">
                <User className="w-7 h-7 opacity-60" />
                <span className="text-[8px] mt-0.5 leading-tight">Sin foto</span>
              </div>
            )}
          </div>

          {/* Info (NO medical data, NO docNumber) */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div>
              <div className="font-black text-[#0f2744] text-[12px] sm:text-[14px] leading-tight uppercase truncate">
                {member.fullName}
              </div>
              <div className="text-[10px] sm:text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                {cargo}
              </div>
            </div>

            {/* Role Pill */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0d7377] text-white font-black text-[9px] sm:text-[10px] tracking-wide uppercase">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 15h16M6 15a6 6 0 0 1 12 0M12 5v4" strokeLinecap="round" />
              </svg>
              <span>BRIGADISTA DE EMERGENCIAS</span>
            </div>

            <div className="border-t border-slate-200 pt-1.5 flex items-center gap-2 sm:gap-3 text-[9.5px] sm:text-[10.5px]">
              <div className="flex items-center gap-1 min-w-0">
                <Phone className="w-3.5 h-3.5 text-[#0f2744] shrink-0" />
                <div className="leading-tight">
                  <div className="font-bold text-[#0f2744] text-[8.5px]">Contacto:</div>
                  <div className="font-semibold text-slate-800 truncate">{phone}</div>
                </div>
              </div>
              <div className="h-5 w-px bg-slate-200 shrink-0" />
              <div className="flex items-center gap-1 min-w-0">
                <Calendar className="w-3.5 h-3.5 text-[#0f2744] shrink-0" />
                <div className="leading-tight">
                  <div className="font-bold text-[#0f2744] text-[8.5px]">Turno:</div>
                  <div className="font-semibold text-slate-800 truncate">{formatShiftLabel(member.shift)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom corporate accent wave */}
      <svg
        viewBox="0 0 400 26"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-3.5 pointer-events-none"
      >
        <path d="M0,10 Q160,26 400,2 L400,26 L0,26 Z" fill="#0f2744" />
        <path d="M220,24 Q320,16 400,0 L400,12 Q320,24 220,26 Z" fill="#84cc16" />
      </svg>
    </div>
  );
};

export const BrigadeIdCardModal: React.FC<BrigadeIdCardModalProps> = ({
  brigadeMembers,
  workers,
  organization,
  initialMemberId = null,
  onClose
}) => {
  const activeMembers = useMemo(
    () => brigadeMembers.filter(m => m.isActive !== false),
    [brigadeMembers]
  );

  const [mode, setMode] = useState<'INDIVIDUAL' | 'SHEET'>(initialMemberId ? 'INDIVIDUAL' : 'SHEET');
  const [selectedId, setSelectedId] = useState<string>(initialMemberId || activeMembers[0]?.id || '');
  const [selectedIdsForSheet, setSelectedIdsForSheet] = useState<string[]>(() => activeMembers.map(m => m.id));
  const [paperSize, setPaperSize] = useState<'letter' | 'a4'>('letter');
  const [isExporting, setIsExporting] = useState(false);

  const enrichedMembers = useMemo(() => {
    return activeMembers.map(m => {
      const worker = workers.find(w => w.id === m.workerIdRef);
      return {
        member: m,
        photoUrl: worker?.photoUrl || '',
        cargo: m.corporateRole || worker?.position || 'Por definir',
        phone: m.contactPhone || worker?.phone || 'Sin teléfono'
      };
    });
  }, [activeMembers, workers]);

  const cardsToRender = useMemo(() => {
    if (mode === 'INDIVIDUAL') {
      const found = enrichedMembers.find(e => e.member.id === selectedId) || enrichedMembers[0];
      return found ? [found] : [];
    }
    return enrichedMembers.filter(e => selectedIdsForSheet.includes(e.member.id));
  }, [enrichedMembers, mode, selectedId, selectedIdsForSheet]);

  const toggleMemberInSheet = (id: string) => {
    setSelectedIdsForSheet(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleDownloadPdf = async () => {
    if (cardsToRender.length === 0) return;
    setIsExporting(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: paperSize
      });

      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      // Standard CR80 horizontal card size (slightly scaled for crisp 2x4 grid on Letter/A4)
      const cardW = 86;
      const cardH = 54;
      const gapX = 10;
      const gapY = 8;
      const cols = 2;
      const rows = 4;
      const gridW = cols * cardW + (cols - 1) * gapX;
      const marginX = (pageW - gridW) / 2;
      const marginY = 18;

      const logoImg = await loadImageDataUrl(organization?.logoUrl);
      const agaeWatermark = await loadImageDataUrl('/logo-agae.png', 0.14);
      const photoCache = new Map<string, Awaited<ReturnType<typeof loadImageDataUrl>>>();
      for (const item of cardsToRender) {
        if (item.photoUrl) {
          photoCache.set(item.member.id, await loadImageDataUrl(item.photoUrl));
        }
      }

      const drawCard = (
        item: (typeof cardsToRender)[number],
        x: number,
        y: number
      ) => {
        // Cut / crop marks
        doc.setDrawColor(180, 190, 200);
        doc.setLineDashPattern([1.2, 1.2], 0);
        doc.setLineWidth(0.2);
        doc.rect(x - 1, y - 1, cardW + 2, cardH + 2);
        doc.setLineDashPattern([], 0);

        // White Card Body + Navy Border
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(15, 39, 68);
        doc.setLineWidth(0.55);
        doc.roundedRect(x, y, cardW, cardH, 3, 3, 'FD');

        // Marca de agua institucional AGAE
        if (agaeWatermark) {
          const wmMax = 16;
          const wmRatio = Math.min(wmMax / agaeWatermark.width, wmMax / agaeWatermark.height);
          const wmW = agaeWatermark.width * wmRatio;
          const wmH = agaeWatermark.height * wmRatio;
          doc.addImage(
            agaeWatermark.dataUrl,
            agaeWatermark.format,
            x + cardW - wmW - 3.5,
            y + 2,
            wmW,
            wmH
          );
        }

        // Header: Client Logo (never AGAE logo)
        const logoBoxX = x + 4;
        const logoBoxY = y + 3.5;
        const logoBoxW = 28;
        const logoBoxH = 10;
        if (logoImg) {
          const ratio = Math.min(logoBoxW / logoImg.width, logoBoxH / logoImg.height);
          const lw = logoImg.width * ratio;
          const lh = logoImg.height * ratio;
          doc.addImage(
            logoImg.dataUrl,
            logoImg.format,
            logoBoxX + (logoBoxW - lw) / 2,
            logoBoxY + (logoBoxH - lh) / 2,
            lw,
            lh
          );
        } else {
          doc.setDrawColor(203, 213, 225);
          doc.setLineWidth(0.25);
          doc.roundedRect(logoBoxX, logoBoxY, logoBoxW, logoBoxH, 1.2, 1.2, 'S');
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6);
          doc.setTextColor(148, 163, 184);
          doc.text('Logo de la empresa', logoBoxX + logoBoxW / 2, logoBoxY + 5.8, { align: 'center' });
        }

        // Vertical divider
        doc.setDrawColor(15, 39, 68);
        doc.setLineWidth(0.35);
        doc.line(x + 34, y + 4, x + 34, y + 13);

        // Title: BRIGADA DE EMERGENCIAS
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 39, 68);
        doc.text('BRIGADA DE', x + 36.5, y + 7.5);
        doc.text('EMERGENCIAS', x + 36.5, y + 11.8);

        // Header line (navy + lime)
        doc.setDrawColor(15, 39, 68);
        doc.setLineWidth(0.55);
        doc.line(x + 4, y + 15.2, x + 56, y + 15.2);
        doc.setDrawColor(132, 204, 22);
        doc.setLineWidth(0.75);
        doc.line(x + 57.5, y + 15.2, x + cardW - 4, y + 15.2);

        // Photo box
        const phX = x + 4.5;
        const phY = y + 18;
        const phW = 22.5;
        const phH = 27.5;
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.roundedRect(phX, phY, phW, phH, 2, 2, 'FD');

        const pImg = photoCache.get(item.member.id);
        if (pImg) {
          doc.addImage(pImg.dataUrl, pImg.format, phX + 0.4, phY + 0.4, phW - 0.8, phH - 0.8);
        } else {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.5);
          doc.setTextColor(148, 163, 184);
          doc.text('Sin fotografía', phX + phW / 2, phY + phH / 2 + 1, { align: 'center' });
        }

        // Right Column Info (NO medical data, NO docNumber)
        const infoX = x + 30;
        const maxInfoW = cardW - 34;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 39, 68);
        const nameLines = doc.splitTextToSize(item.member.fullName.toUpperCase(), maxInfoW);
        doc.text(nameLines.slice(0, 2), infoX, y + 21.5);

        const afterNameY = y + 21.5 + Math.min(2, nameLines.length) * 3.8;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(100, 116, 139);
        const cargoLines = doc.splitTextToSize(item.cargo, maxInfoW);
        doc.text(cargoLines.slice(0, 1), infoX, afterNameY + 0.5);

        // Role Pill: BRIGADISTA DE EMERGENCIAS
        const pillY = afterNameY + 3.2;
        doc.setFillColor(13, 115, 119);
        doc.roundedRect(infoX, pillY, maxInfoW, 6.2, 3, 3, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(255, 255, 255);
        doc.text('BRIGADISTA DE EMERGENCIAS', infoX + maxInfoW / 2, pillY + 4.2, { align: 'center' });

        // Contact & Shift
        const footY = pillY + 9;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.line(infoX, footY - 1.5, x + cardW - 4, footY - 1.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(15, 39, 68);
        doc.text('Contacto:', infoX, footY + 1.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        doc.text(String(item.phone).slice(0, 18), infoX, footY + 5);

        const shiftX = infoX + 29;
        doc.setDrawColor(226, 232, 240);
        doc.line(shiftX - 2, footY - 0.5, shiftX - 2, footY + 5.8);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(15, 39, 68);
        doc.text('Turno:', shiftX, footY + 1.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        doc.text(formatShiftLabel(item.member.shift), shiftX, footY + 5);

        // Bottom corporate accent bar
        doc.setFillColor(15, 39, 68);
        doc.rect(x + 1, y + cardH - 2.6, cardW * 0.65, 1.8, 'F');
        doc.setFillColor(132, 204, 22);
        doc.rect(x + 1 + cardW * 0.65, y + cardH - 2.6, cardW * 0.35 - 2, 1.8, 'F');
      };

      const perPage = mode === 'INDIVIDUAL' ? 1 : cols * rows;
      cardsToRender.forEach((item, idx) => {
        if (idx > 0 && idx % perPage === 0) {
          doc.addPage(paperSize, 'portrait');
        }
        const idxOnPage = idx % perPage;
        if (idxOnPage === 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(71, 85, 105);
          doc.text(
            `${organization?.name || 'Empresa'} — Carnets de Brigada de Emergencias (${paperSize === 'letter' ? 'Carta' : 'A4'})`,
            pageW / 2,
            11,
            { align: 'center' }
          );
        }
        const col = idxOnPage % cols;
        const row = Math.floor(idxOnPage / cols);
        const cx = mode === 'INDIVIDUAL' ? (pageW - cardW) / 2 : marginX + col * (cardW + gapX);
        const cy = marginY + row * (cardH + gapY);
        if (cy + cardH <= pageH - 8) {
          drawCard(item, cx, cy);
        }
      });

      const fileName =
        mode === 'INDIVIDUAL' && cardsToRender[0]
          ? `Carnet_Brigadista_${cardsToRender[0].member.fullName.replace(/\s+/g, '_')}.pdf`
          : `Carnets_Brigada_Emergencias_${paperSize.toUpperCase()}.pdf`;
      doc.save(fileName);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0f2744] text-white flex items-center justify-center">
              <IdCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">
                Carnet Institucional — Brigada de Emergencias
              </h3>
              <p className="text-[11px] text-slate-500">
                Identificación horizontal lista para impresión y recorte (sin datos médicos ni documento de identidad).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs bg-white">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 font-bold">
              <button
                type="button"
                onClick={() => setMode('INDIVIDUAL')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  mode === 'INDIVIDUAL' ? 'bg-[#0f2744] text-white' : 'text-slate-600'
                }`}
              >
                Carnet Individual
              </button>
              <button
                type="button"
                onClick={() => setMode('SHEET')}
                className={`px-3 py-1 rounded-lg cursor-pointer ${
                  mode === 'SHEET' ? 'bg-[#0f2744] text-white' : 'text-slate-600'
                }`}
              >
                Varios por Hoja ({selectedIdsForSheet.length})
              </button>
            </div>

            {mode === 'INDIVIDUAL' && activeMembers.length > 0 && (
              <select
                value={selectedId}
                onChange={e => setSelectedId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
              >
                {activeMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} — {m.shift}
                  </option>
                ))}
              </select>
            )}

            <select
              value={paperSize}
              onChange={e => setPaperSize(e.target.value as 'letter' | 'a4')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
            >
              <option value="letter">Hoja Carta (Letter)</option>
              <option value="a4">Hoja A4</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cardsToRender.length === 0 || isExporting}
              onClick={handleDownloadPdf}
              className="px-4 py-2 rounded-xl bg-[#0d7377] hover:bg-teal-800 disabled:bg-slate-300 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Generando PDF...' : 'Descargar PDF'}</span>
            </button>
          </div>
        </div>

        {/* Multi-select checklist in SHEET mode */}
        {mode === 'SHEET' && activeMembers.length > 0 && (
          <div className="px-5 py-2.5 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-600">Brigadistas en la hoja:</span>
            {activeMembers.map(m => {
              const checked = selectedIdsForSheet.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMemberInSheet(m.id)}
                  className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                    checked
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  {checked ? <CheckSquare className="w-3.5 h-3.5 text-emerald-700" /> : <Square className="w-3.5 h-3.5" />}
                  <span>{m.fullName}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Preview Area */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100">
          {cardsToRender.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-slate-300 text-xs text-slate-500">
              No hay brigadistas seleccionados o activos para generar el carnet.
            </div>
          ) : mode === 'INDIVIDUAL' ? (
            <div className="flex flex-col items-center justify-center py-4 gap-3">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Vista Previa — Carnet Horizontal Individual
              </div>
              <CardVisual
                member={cardsToRender[0].member}
                photoUrl={cardsToRender[0].photoUrl}
                cargo={cardsToRender[0].cargo}
                phone={cardsToRender[0].phone}
                companyLogoUrl={organization?.logoUrl}
                companyName={organization?.name}
              />
            </div>
          ) : (
            <div className="mx-auto bg-white border border-slate-300 shadow-md rounded-xl p-6 max-w-[820px] space-y-4">
              <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-200 pb-2">
                <span className="font-bold text-slate-700">
                  Vista Previa de Impresión ({paperSize === 'letter' ? 'Hoja Carta' : 'Hoja A4'})
                </span>
                <span>Líneas punteadas indican guía de recorte (86 × 54 mm)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cardsToRender.map(item => (
                  <div key={item.member.id} className="p-2 border border-dashed border-slate-300 rounded-xl bg-slate-50/30">
                    <CardVisual
                      compact
                      member={item.member}
                      photoUrl={item.photoUrl}
                      cargo={item.cargo}
                      phone={item.phone}
                      companyLogoUrl={organization?.logoUrl}
                      companyName={organization?.name}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
