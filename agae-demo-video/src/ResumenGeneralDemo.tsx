import React from 'react';
import { AbsoluteFill, Easing, Series, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BrandIntroScene } from './scenes/BrandIntroScene';
import { OutroCtaScene } from './scenes/OutroCtaScene';

const ModulesGridScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const modules = [
    { num: '01', name: 'Inicio & Res. 0312', desc: 'Caracterización automática y KPIs PHVA', color: '#0d9488' },
    { num: '02', name: 'Trabajadores & Aula', desc: 'Base Maestra, capacitaciones y constancias QR', color: '#0284c7' },
    { num: '03', name: 'IPERV & Activos 4.2.5', desc: 'Matriz GTC 45, mantenimientos y Mi Agenda', color: '#d97706' },
    { num: '04', name: 'COPASST & COCOLA', desc: 'Postulación, voto secreto con foto y actas', color: '#7c3aed' },
    { num: '05', name: '4.2.3 & Emergencias', desc: 'Procedimientos Word/PDF y diagramas PON', color: '#dc2626' },
    { num: '06', name: 'Listado Maestro & ACPM', desc: 'Control documental 20 años e Indicadores', color: '#059669' }
  ];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#f8fafc',
        padding: '80px 100px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
      }}
    >
      <div>
        <div style={{ fontSize: 24, fontWeight: 800, color: '#0f766e', textTransform: 'uppercase' }}>
          Arquitectura Modular Integrada
        </div>
        <h2 style={{ fontSize: 64, fontWeight: 900, color: '#0f172a', margin: '10px 0 0 0' }}>
          Todos tus módulos conectados sin duplicidad
        </h2>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 28
        }}
      >
        {modules.map((m, idx) => {
          const start = idx * 0.18 * fps;
          return (
            <div
              key={m.num}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 24,
                padding: '30px 28px',
                border: '2px solid #e2e8f0',
                borderTop: `8px solid ${m.color}`,
                boxShadow: '0 14px 36px rgba(15, 23, 42, 0.08)',
                opacity: interpolate(frame, [start, start + 0.4 * fps], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp'
                }),
                translate: interpolate(frame, [start, start + 0.5 * fps], ['0px 30px', '0px 0px'], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.bezier(0.16, 1, 0.3, 1)
                })
              }}
            >
              <div style={{ fontSize: 22, fontWeight: 900, color: m.color }}>{m.num}</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#0f172a', marginTop: 8 }}>{m.name}</div>
              <div style={{ fontSize: 23, color: '#475569', marginTop: 10, lineHeight: 1.35 }}>{m.desc}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export type ResumenGeneralDemoProps = {
  readonly ctaUrl: string;
};

export const ResumenGeneralDemo: React.FC<ResumenGeneralDemoProps> = ({ ctaUrl }) => {
  const { fps } = useVideoConfig();

  return (
    <Series>
      <Series.Sequence durationInFrames={3 * fps}>
        <BrandIntroScene
          badge="Plataforma Integral HSEQ & ISO"
          headline="AGAE SOLUTIONS"
          subheadline="Sistema digital por módulos para SG-SST, Ambiental, PESV y Normas ISO."
        />
      </Series.Sequence>
      <Series.Sequence durationInFrames={5 * fps}>
        <ModulesGridScene />
      </Series.Sequence>
      <Series.Sequence durationInFrames={2 * fps}>
        <OutroCtaScene
          title="Solicita tu demo personalizada"
          subtitle="Implementación ágil, multiempresa y lista para auditorías."
          cta={ctaUrl}
        />
      </Series.Sequence>
    </Series>
  );
};
