import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

type RuleCardProps = {
  readonly standards: string;
  readonly article: string;
  readonly criteria: string;
  readonly delaySec: number;
  readonly accent: string;
};

const RuleCard: React.FC<RuleCardProps> = ({
  standards,
  article,
  criteria,
  delaySec,
  accent
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: '#ffffff',
        borderRadius: 28,
        padding: '38px 34px',
        border: `3px solid ${accent}`,
        boxShadow: '0 24px 60px rgba(15, 23, 42, 0.12)',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        opacity: interpolate(frame, [delaySec * fps, (delaySec + 0.5) * fps], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp'
        }),
        translate: interpolate(
          frame,
          [delaySec * fps, (delaySec + 0.6) * fps],
          ['0px 44px', '0px 0px'],
          {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.16, 1, 0.3, 1)
          }
        )
      }}
    >
      <div style={{ fontSize: 64, fontWeight: 900, color: accent, lineHeight: 1 }}>
        {standards}
      </div>
      <div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a' }}>{article}</div>
      <div style={{ fontSize: 26, fontWeight: 500, color: '#475569', lineHeight: 1.35 }}>
        {criteria}
      </div>
    </div>
  );
};

export const CharacterizationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #f0fdfa 0%, #f8fafc 100%)',
        padding: '90px 100px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
      }}
    >
      <div>
        <div
          style={{
            display: 'inline-block',
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: '#ccfbf1',
            color: '#0f766e',
            fontSize: 22,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: 1.2,
            marginBottom: 20,
            opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp'
            })
          }}
        >
          Paso 1 • Caracterización Automática
        </div>
        <h2
          style={{
            fontSize: 68,
            fontWeight: 900,
            color: '#0f172a',
            margin: 0,
            lineHeight: 1.1,
            opacity: interpolate(frame, [0.15 * fps, 0.65 * fps], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp'
            })
          }}
        >
          Motor Normativo Resolución 0312 de 2019
        </h2>
        <p style={{ fontSize: 32, color: '#475569', marginTop: 18, fontWeight: 500 }}>
          Según tu código CIIU, clase de riesgo ARL y número de trabajadores, AGAE asigna exactamente los estándares aplicables:
        </p>
      </div>

      <div style={{ display: 'flex', gap: 36 }}>
        <RuleCard
          standards="7 Estándares"
          article="Artículo 3 • Microempresa"
          criteria="10 o menos trabajadores • Riesgo I, II o III. Incluye Vigía SST."
          delaySec={0.45}
          accent="#0284c7"
        />
        <RuleCard
          standards="21 Estándares"
          article="Artículo 9 • Pequeña Empresa"
          criteria="11 a 50 trabajadores • Riesgo I, II o III. Conformación COPASST."
          delaySec={0.75}
          accent="#0d9488"
        />
        <RuleCard
          standards="60 Estándares"
          article="Artículo 16 • Estándar Completo"
          criteria="Más de 50 trabajadores o Riesgo IV y V. Cobertura integral PHVA."
          delaySec={1.05}
          accent="#ea580c"
        />
      </div>
    </AbsoluteFill>
  );
};
