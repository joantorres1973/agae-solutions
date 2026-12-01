'use client';

import React from 'react';
import { SgaHazardPictogram } from '@/types/hazards-identification';

export interface SgaPictogramMeta {
  id: SgaHazardPictogram;
  code: string;
  title: string;
  hazard: string;
  description: string;
}

export const SGA_PICTOGRAMS_LIST: SgaPictogramMeta[] = [
  {
    id: 'GHS01_EXPLOSIVO',
    code: 'GHS 01',
    title: 'Explosivo',
    hazard: 'Peligro de explosión',
    description: 'Sustancias y mezclas explosivas, autorreactivas y peróxidos orgánicos térmicamente inestables.',
  },
  {
    id: 'GHS02_INFLAMABLE',
    code: 'GHS 02',
    title: 'Inflamable',
    hazard: 'Gases, líquidos y sólidos inflamables',
    description: 'Sustancias que pueden arder con facilidad por ignición, calor, fricción o contacto con el aire o agua.',
  },
  {
    id: 'GHS03_COMBURENTE',
    code: 'GHS 03',
    title: 'Comburente',
    hazard: 'Oxidante / Favorece el fuego',
    description: 'Sustancias oxidantes que pueden provocar o facilitar la combustión de otras materias combustibles.',
  },
  {
    id: 'GHS04_GAS_PRESION',
    code: 'GHS 04',
    title: 'Gas a Presión',
    hazard: 'Gas comprimido, licuado o disuelto',
    description: 'Gases bajo presión en un recipiente que pueden explotar con calor o provocar quemaduras criogénicas.',
  },
  {
    id: 'GHS05_CORROSIVO',
    code: 'GHS 05',
    title: 'Corrosivo',
    hazard: 'Corrosión cutánea y metálica grave',
    description: 'Sustancias que provocan quemaduras graves en la piel, lesiones oculares irreversibles o corrosión de metales.',
  },
  {
    id: 'GHS06_TOXICIDAD_AGUDA',
    code: 'GHS 06',
    title: 'Toxicidad Aguda',
    hazard: 'Mortal o tóxico grave',
    description: 'Sustancias con alta letalidad o toxicidad extrema incluso en dosis muy bajas por vía oral, dérmica o inhalatoria.',
  },
  {
    id: 'GHS07_IRRITACION_NOCIVO',
    code: 'GHS 07',
    title: 'Nocivo / Irritante',
    hazard: 'Toxicidad moderada e irritación',
    description: 'Irritación cutánea u ocular, sensibilización dérmica, toxicidad específica moderada y efectos narcóticos.',
  },
  {
    id: 'GHS08_PELIGRO_SALUD_CMR',
    code: 'GHS 08',
    title: 'Peligro para la Salud (CMR)',
    hazard: 'Carcinógeno, mutágeno y toxicidad orgánica',
    description: 'Sustancias cancerígenas (IARC), mutágenas, tóxicas para la reproducción, sensibilizantes respiratorias o peligro por aspiración.',
  },
  {
    id: 'GHS09_MEDIO_AMBIENTE',
    code: 'GHS 09',
    title: 'Medio Ambiente',
    hazard: 'Peligro para ecosistemas acuáticos',
    description: 'Toxicidad aguda o crónica grave para organismos acuáticos, fauna marina y biósfera con efectos a largo plazo.',
  },
];

export const SGA_PICTOGRAMS_MAP = SGA_PICTOGRAMS_LIST.reduce<Record<SgaHazardPictogram, SgaPictogramMeta>>(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SgaHazardPictogram, SgaPictogramMeta>
);

/**
 * Renderizador SVG vectorial del símbolo interior según la norma oficial SGA (GHS)
 */
export const SgaSymbolGraphic: React.FC<{ pictogram: SgaHazardPictogram }> = ({ pictogram }) => {
  switch (pictogram) {
    case 'GHS01_EXPLOSIVO':
      return (
        <g fill="#0f172a" stroke="#0f172a" strokeWidth="1.5">
          {/* Bomba central explotando */}
          <circle cx="50" cy="52" r="9" />
          {/* Fragmentos y esquirlas */}
          <path d="M50 30 L52 22 L48 22 Z" />
          <path d="M66 38 L74 32 L72 36 Z" />
          <path d="M72 52 L81 50 L80 55 Z" />
          <path d="M66 66 L75 72 L70 73 Z" />
          <path d="M50 74 L52 82 L48 82 Z" />
          <path d="M34 66 L25 72 L28 66 Z" />
          <path d="M28 52 L19 50 L20 55 Z" />
          <path d="M34 38 L26 32 L30 36 Z" />
          {/* Rayos de onda expansiva */}
          <line x1="50" y1="38" x2="50" y2="25" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="60" y1="43" x2="71" y2="35" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="63" y1="52" x2="76" y2="52" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="60" y1="61" x2="71" y2="69" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="50" y1="65" x2="50" y2="78" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="40" y1="61" x2="29" y2="69" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="37" y1="52" x2="24" y2="52" strokeWidth="2" strokeDasharray="2,2" />
          <line x1="40" y1="43" x2="29" y2="35" strokeWidth="2" strokeDasharray="2,2" />
        </g>
      );

    case 'GHS02_INFLAMABLE':
      return (
        <g fill="#0f172a">
          {/* Llama oficial SGA triple lengua */}
          <path d="M50 22 C53 30 49 35 45 39 C46 32 42 28 38 24 C36 35 39 44 45 49 C36 47 31 40 31 31 C26 38 25 46 27 54 C30 63 38 71 50 72 C62 72 71 63 71 52 C71 40 63 32 54 26 C53 30 51 32 49 34 C53 30 52 25 50 22 Z" />
          <path d="M50 50 C46 50 42 54 43 59 C44 64 47 66 50 66 C53 66 56 64 57 59 C57 54 53 50 50 50 Z" fill="#ffffff" />
          {/* Base de combustible */}
          <rect x="26" y="74" width="48" height="3" rx="1.5" />
        </g>
      );

    case 'GHS03_COMBURENTE':
      return (
        <g fill="#0f172a">
          {/* Círculo base oxidante */}
          <circle cx="50" cy="57" r="14" fill="#ffffff" stroke="#0f172a" strokeWidth="4.5" />
          {/* Llamas que emergen de la parte superior del círculo */}
          <path d="M50 22 C53 29 50 33 46 37 C47 31 44 28 40 25 C38 34 41 42 47 46 C41 45 38 41 38 35 C34 40 33 46 35 52 C37 51 40 50 44 50 C46 45 49 42 51 42 C50 45 49 48 51 50 C54 50 57 51 60 52 C62 46 61 40 57 35 C57 41 54 45 48 46 C54 42 57 34 55 25 C51 28 48 31 49 37 C45 33 42 29 50 22 Z" />
        </g>
      );

    case 'GHS04_GAS_PRESION':
      return (
        <g fill="#0f172a">
          {/* Bombona / Cilindro de gas horizontal o vertical */}
          <rect x="36" y="38" width="28" height="38" rx="6" />
          <rect x="44" y="31" width="12" height="7" rx="1" />
          <path d="M42 26 H58 V31 H42 Z" rx="2" />
          <ellipse cx="50" cy="38" rx="14" ry="4" fill="#334155" />
          {/* Reflejo metálico del cilindro */}
          <rect x="40" y="42" width="3" height="30" rx="1" fill="#ffffff" opacity="0.4" />
        </g>
      );

    case 'GHS05_CORROSIVO':
      return (
        <g fill="#0f172a" stroke="#0f172a" strokeLinecap="round" strokeLinejoin="round">
          {/* Barra metálica a la izquierda sufriendo corrosión */}
          <rect x="23" y="63" width="22" height="8" rx="1" fill="#0f172a" stroke="none" />
          <path d="M30 63 Q34 66 38 63" fill="#ffffff" stroke="none" />
          
          {/* Mano humana a la derecha */}
          <path
            d="M54 65 L60 62 L68 62 L74 65 L76 68 L68 70 L54 70 Z"
            fill="#0f172a"
            stroke="none"
          />
          <circle cx="64" cy="64" r="2.5" fill="#ffffff" stroke="none" />

          {/* Tubo de ensayo 1 (izquierdo) vertiendo gotas */}
          <g transform="rotate(-35 32 36)">
            <rect x="28" y="28" width="8" height="20" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M30 38 H34 V44 H30 Z" fill="#0f172a" stroke="none" />
          </g>
          {/* Gotas cayendo del tubo 1 */}
          <circle cx="34" cy="54" r="1.5" fill="#0f172a" stroke="none" />
          <circle cx="34" cy="58" r="1.8" fill="#0f172a" stroke="none" />

          {/* Tubo de ensayo 2 (derecho) vertiendo gotas */}
          <g transform="rotate(35 68 36)">
            <rect x="64" y="28" width="8" height="20" rx="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
            <path d="M66 38 H70 V44 H66 Z" fill="#0f172a" stroke="none" />
          </g>
          {/* Gotas cayendo del tubo 2 */}
          <circle cx="64" cy="54" r="1.5" fill="#0f172a" stroke="none" />
          <circle cx="64" cy="58" r="1.8" fill="#0f172a" stroke="none" />
        </g>
      );

    case 'GHS06_TOXICIDAD_AGUDA':
      return (
        <g fill="#0f172a">
          {/* Huesos cruzados al fondo */}
          <path
            d="M26 30 C24 30 22 32 24 35 C22 38 24 40 26 40 L70 70 C72 70 74 68 72 65 C74 62 72 60 70 60 Z"
            fill="#0f172a"
          />
          <path
            d="M70 30 C72 30 74 32 72 35 C74 38 72 40 70 40 L26 70 C24 70 22 68 24 65 C22 62 24 60 26 60 Z"
            fill="#0f172a"
          />
          {/* Calavera */}
          <ellipse cx="50" cy="46" rx="14" ry="12" fill="#0f172a" />
          <rect x="44" y="54" width="12" height="7" rx="1" fill="#0f172a" />
          {/* Cuencas oculares */}
          <circle cx="45" cy="46" r="3.2" fill="#ffffff" />
          <circle cx="55" cy="46" r="3.2" fill="#ffffff" />
          {/* Fosas nasales */}
          <polygon points="50,49 48.5,53 51.5,53" fill="#ffffff" />
          {/* Dientes */}
          <line x1="47" y1="56" x2="47" y2="60" stroke="#ffffff" strokeWidth="1" />
          <line x1="50" y1="56" x2="50" y2="60" stroke="#ffffff" strokeWidth="1" />
          <line x1="53" y1="56" x2="53" y2="60" stroke="#ffffff" strokeWidth="1" />
        </g>
      );

    case 'GHS07_IRRITACION_NOCIVO':
      return (
        <g fill="#0f172a">
          {/* Signo de admiración grueso oficial */}
          <path d="M46 25 H54 L52.5 56 H47.5 Z" />
          <circle cx="50" cy="68" r="5" />
        </g>
      );

    case 'GHS08_PELIGRO_SALUD_CMR':
      return (
        <g fill="#0f172a">
          {/* Cabeza */}
          <circle cx="50" cy="30" r="7" />
          {/* Torso humano */}
          <path d="M33 66 C33 54 41 45 50 45 C59 45 67 54 67 66 Z" />
          {/* Estrella de seis puntas de daño celular / carcinógeno en el pecho */}
          <path
            d="M50 46 L51.5 51 L56 50 L53 54 L57 56.5 L52.5 58 L54.5 62.5 L50 60 L45.5 62.5 L47.5 58 L43 56.5 L47 54 L44 50 L48.5 51 Z"
            fill="#ffffff"
          />
        </g>
      );

    case 'GHS09_MEDIO_AMBIENTE':
      return (
        <g fill="#0f172a" stroke="#0f172a" strokeLinecap="round" strokeLinejoin="round">
          {/* Línea de costa / suelo */}
          <path d="M22 65 Q35 63 50 65 T78 65" strokeWidth="2.5" fill="none" />
          <path d="M22 68 H78 V72 H22 Z" fill="#0f172a" stroke="none" opacity="0.3" />

          {/* Árbol seco sin hojas en la orilla derecha */}
          <path d="M64 64 V40" strokeWidth="3" fill="none" />
          <path d="M64 52 L72 45" strokeWidth="2" fill="none" />
          <path d="M64 47 L58 41" strokeWidth="2" fill="none" />
          <path d="M64 42 L68 36" strokeWidth="1.8" fill="none" />
          <path d="M64 40 L61 34" strokeWidth="1.8" fill="none" />

          {/* Pez flotando boca arriba en el agua a la izquierda */}
          <g transform="translate(30, 52)">
            <ellipse cx="10" cy="5" rx="8" ry="4" fill="#0f172a" stroke="none" />
            <polygon points="18,5 24,1 24,9" fill="#0f172a" stroke="none" />
            <circle cx="5" cy="4" r="1" fill="#ffffff" stroke="none" />
            <line x1="8" y1="2" x2="14" y2="2" stroke="#ffffff" strokeWidth="0.8" />
          </g>
        </g>
      );

    default:
      return null;
  }
};

/**
 * Diamante oficial SGA / GHS con borde rojo y fondo blanco
 */
export const SgaPictogramDiamond: React.FC<{
  pictogram: SgaHazardPictogram;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showTooltip?: boolean;
}> = ({ pictogram, size = 'md', className = '', showTooltip = true }) => {
  const meta = SGA_PICTOGRAMS_MAP[pictogram] || {
    id: pictogram,
    code: 'SGA',
    title: pictogram,
    hazard: 'Peligro Químico',
    description: '',
  };

  const sizeClasses = {
    xs: 'w-7 h-7',
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20',
  }[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 group ${sizeClasses} ${className}`}
      title={showTooltip ? `${meta.code} - ${meta.title}: ${meta.hazard}` : undefined}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-xs"
        aria-label={`${meta.code} - ${meta.title}`}
      >
        {/* Rombo blanco oficial con borde rojo SGA */}
        <polygon
          points="50,6 94,50 50,94 6,50"
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth="7"
          strokeLinejoin="round"
        />
        {/* Símbolo negro interior */}
        <SgaSymbolGraphic pictogram={pictogram} />
      </svg>
    </div>
  );
};

/**
 * Tarjeta completa con Pictograma SGA + Código + Título para fichas de productos
 */
export const SgaPictogramCard: React.FC<{
  pictogram: SgaHazardPictogram;
  compact?: boolean;
}> = ({ pictogram, compact = false }) => {
  const meta = SGA_PICTOGRAMS_MAP[pictogram];
  if (!meta) return null;

  if (compact) {
    return (
      <div
        className="inline-flex items-center gap-2 p-1.5 pr-2.5 rounded-lg bg-white border border-slate-200 shadow-2xs hover:border-red-300 transition-colors"
        title={`${meta.code}: ${meta.hazard}`}
      >
        <SgaPictogramDiamond pictogram={pictogram} size="sm" showTooltip={false} />
        <div className="leading-tight text-left">
          <span className="font-mono text-[9px] font-bold text-red-700 block">{meta.code}</span>
          <span className="text-[11px] font-bold text-slate-800 block truncate max-w-[120px]">{meta.title}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-slate-200 shadow-xs hover:border-red-400 transition-all">
      <SgaPictogramDiamond pictogram={pictogram} size="md" showTooltip={false} />
      <div className="text-left leading-tight min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-red-50 text-red-700 border border-red-200">
            {meta.code}
          </span>
          <strong className="text-xs text-slate-900 truncate">{meta.title}</strong>
        </div>
        <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{meta.hazard}</p>
      </div>
    </div>
  );
};

/**
 * Selector interactivo de pictogramas para el modal de registro/edición de sustancias
 */
export const SgaPictogramSelector: React.FC<{
  selected: SgaHazardPictogram[];
  onChange: (selected: SgaHazardPictogram[]) => void;
}> = ({ selected, onChange }) => {
  const toggle = (id: SgaHazardPictogram) => {
    if (selected.includes(id)) {
      onChange(selected.filter(item => item !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
          <span>Pictogramas SGA Oficiales (Resolución 773/2021):</span>
        </label>
        <span className="text-[11px] font-semibold text-slate-500">
          {selected.length} {selected.length === 1 ? 'seleccionado' : 'seleccionados'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {SGA_PICTOGRAMS_LIST.map((meta) => {
          const isSelected = selected.includes(meta.id);
          return (
            <button
              key={meta.id}
              type="button"
              onClick={() => toggle(meta.id)}
              className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col items-center justify-between gap-1.5 ${
                isSelected
                  ? 'bg-red-50/80 border-red-400 ring-2 ring-red-400/30 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300 opacity-75 hover:opacity-100'
              }`}
            >
              <SgaPictogramDiamond pictogram={meta.id} size="md" showTooltip={false} />
              <div className="text-center w-full">
                <span className={`block font-mono text-[9px] font-bold ${isSelected ? 'text-red-700' : 'text-slate-400'}`}>
                  {meta.code}
                </span>
                <span className={`block text-[10px] font-bold leading-tight ${isSelected ? 'text-slate-900' : 'text-slate-600'}`}>
                  {meta.title}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
