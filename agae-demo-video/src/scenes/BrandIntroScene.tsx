import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig
} from 'remotion';

type BrandIntroProps = {
  readonly badge: string;
  readonly headline: string;
  readonly subheadline: string;
};

export const BrandIntroScene: React.FC<BrandIntroProps> = ({
  badge,
  headline,
  subheadline
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(135deg, #06131f 0%, #0b2436 55%, #0f4c45 100%)',
        padding: '90px 100px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 24,
          padding: '18px 34px',
          marginBottom: 42,
          boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
          opacity: interpolate(frame, [0, 0.6 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp'
          }),
          scale: interpolate(frame, [0, 0.8 * fps], [0.88, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.spring({ damping: 180 })
          })
        }}
      >
        <Img
          src={staticFile('logo-agae-light.png')}
          style={{ height: 68, width: 'auto', objectFit: 'contain' }}
        />
      </div>

      <div
        style={{
          padding: '10px 24px',
          borderRadius: 999,
          backgroundColor: 'rgba(20, 184, 166, 0.18)',
          border: '2px solid rgba(45, 212, 191, 0.45)',
          color: '#5eead4',
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: 1.5,
          textTransform: 'uppercase',
          marginBottom: 26,
          opacity: interpolate(frame, [0.25 * fps, 0.8 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp'
          })
        }}
      >
        {badge}
      </div>

      <h1
        style={{
          color: '#ffffff',
          fontSize: 82,
          fontWeight: 900,
          lineHeight: 1.08,
          margin: 0,
          maxWidth: 1480,
          opacity: interpolate(frame, [0.35 * fps, 1.0 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp'
          }),
          translate: interpolate(frame, [0.35 * fps, 1.0 * fps], ['0px 36px', '0px 0px'], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.16, 1, 0.3, 1)
          })
        }}
      >
        {headline}
      </h1>

      <p
        style={{
          color: '#cbd5e1',
          fontSize: 38,
          fontWeight: 500,
          lineHeight: 1.35,
          marginTop: 28,
          maxWidth: 1380,
          opacity: interpolate(frame, [0.6 * fps, 1.2 * fps], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp'
          })
        }}
      >
        {subheadline}
      </p>
    </AbsoluteFill>
  );
};
