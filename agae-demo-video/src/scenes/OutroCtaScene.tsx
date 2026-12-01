import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

type OutroProps = {
  readonly title: string;
  readonly subtitle: string;
  readonly cta: string;
};

export const OutroCtaScene: React.FC<OutroProps> = ({ title, subtitle, cta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(135deg, #0f766e 0%, #0b2436 100%)',
        padding: '90px 100px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 24,
          padding: '16px 32px',
          marginBottom: 36,
          opacity: interpolate(frame, [0, 0.5 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp'
          })
        }}
      >
        <Img
          src={staticFile('logo-agae-light.png')}
          style={{ height: 60, width: 'auto', objectFit: 'contain' }}
        />
      </div>

      <h2
        style={{
          color: '#ffffff',
          fontSize: 74,
          fontWeight: 900,
          margin: 0,
          maxWidth: 1450,
          lineHeight: 1.12,
          scale: interpolate(frame, [0.2 * fps, 0.8 * fps], [0.94, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.spring({ damping: 180 })
          })
        }}
      >
        {title}
      </h2>

      <p style={{ color: '#ccfbf1', fontSize: 34, marginTop: 24, maxWidth: 1200, fontWeight: 500 }}>
        {subtitle}
      </p>

      <div
        style={{
          marginTop: 42,
          padding: '22px 48px',
          borderRadius: 18,
          backgroundColor: '#ffffff',
          color: '#0f766e',
          fontSize: 32,
          fontWeight: 900,
          boxShadow: '0 20px 40px rgba(0,0,0,0.25)'
        }}
      >
        {cta}
      </div>
    </AbsoluteFill>
  );
};
