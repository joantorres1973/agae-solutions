import React from 'react';
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig
} from 'remotion';

interface AgaeLaunchCinematicProps {
  brandName?: string;
  ctaUrl?: string;
}

const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  x: (i * 97) % 100,
  y: (i * 53 + 17) % 100,
  size: 4 + (i % 5) * 3,
  speed: 0.4 + (i % 4) * 0.25,
  delay: i * 4
}));

const CinemaBars: React.FC<{ progress: number }> = ({ progress }) => {
  const barHeight = interpolate(progress, [0, 1], [110, 56], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  return (
    <>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: barHeight,
          backgroundColor: '#020617',
          zIndex: 40,
          borderBottom: '1px solid rgba(16, 185, 129, 0.25)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: barHeight,
          backgroundColor: '#020617',
          zIndex: 40,
          borderTop: '1px solid rgba(16, 185, 129, 0.25)'
        }}
      />
    </>
  );
};

const ShockwaveBurst: React.FC<{ triggerFrame?: number; color?: string }> = ({
  triggerFrame = 0,
  color = 'rgba(16, 185, 129, 0.7)'
}) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - triggerFrame);
  const scale = interpolate(local, [0, 32], [0.15, 2.8], {
    easing: Easing.out(Easing.cubic),
    extrapolateRight: 'clamp'
  });
  const opacity = interpolate(local, [0, 8, 32], [0, 0.9, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  if (local <= 0 || local >= 34) return null;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 25
      }}
    >
      <div
        style={{
          width: 480,
          height: 480,
          borderRadius: '9999px',
          border: `4px solid ${color}`,
          boxShadow: `0 0 80px ${color}, inset 0 0 60px ${color}`,
          transform: `scale(${scale})`,
          opacity
        }}
      />
    </div>
  );
};

const LaunchParticles: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 15
      }}
    >
      {PARTICLES.map(p => {
        const yOffset = ((frame * p.speed + p.delay * 3) % 120) - 10;
        const opacity = interpolate(
          yOffset,
          [0, 20, 85, 110],
          [0, 0.75, 0.65, 0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        );
        return (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: `${p.x}%`,
              bottom: `${yOffset}%`,
              width: p.size,
              height: p.size,
              borderRadius: '9999px',
              background:
                p.id % 2 === 0
                  ? 'radial-gradient(circle, #34d399 0%, transparent 70%)'
                  : 'radial-gradient(circle, #22d3ee 0%, transparent 70%)',
              boxShadow: '0 0 18px rgba(52, 211, 153, 0.85)',
              opacity
            }}
          />
        );
      })}
    </div>
  );
};

const FlashTransition: React.FC<{ atFrame: number }> = ({ atFrame }) => {
  const frame = useCurrentFrame();
  const dist = Math.abs(frame - atFrame);
  if (dist > 8) return null;
  const opacity = interpolate(dist, [0, 8], [0.85, 0], {
    extrapolateRight: 'clamp'
  });
  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at center, rgba(255,255,255,0.95) 0%, rgba(16,185,129,0.55) 45%, transparent 80%)',
        opacity,
        zIndex: 50,
        pointerEvents: 'none'
      }}
    />
  );
};

/* ESCENA 1: Apertura Cinematográfica & Shockwave Launch (0 - 120 frames) */
const SceneIntroLaunch: React.FC<{ brandName: string }> = ({ brandName }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({ frame: frame - 12, fps, config: { damping: 14, stiffness: 90 } });
  const subSpring = spring({ frame: frame - 26, fps, config: { damping: 16, stiffness: 80 } });
  const badgeSpring = spring({ frame: frame - 4, fps, config: { damping: 14, stiffness: 100 } });

  const videoScale = interpolate(frame, [0, 120], [1.02, 1.14]);
  const sweepX = interpolate(frame, [15, 65], [-600, 2200], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      <OffthreadVideo
        src={staticFile('comfy/agae_launch_intro.mp4')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${videoScale})`,
          filter: 'brightness(0.78) contrast(1.12) saturate(1.15)'
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.78) 80%, rgba(2,6,23,0.94) 100%)'
        }}
      />
      <ShockwaveBurst triggerFrame={10} color="rgba(52, 211, 153, 0.85)" />
      <ShockwaveBurst triggerFrame={22} color="rgba(34, 211, 238, 0.65)" />
      <LaunchParticles />

      {/* Haz de luz horizontal de lanzamiento */}
      <div
        style={{
          position: 'absolute',
          top: '49%',
          left: sweepX,
          width: 420,
          height: 6,
          background: 'linear-gradient(90deg, transparent, #34d399, #ffffff, #22d3ee, transparent)',
          filter: 'blur(3px)',
          zIndex: 22
        }}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 30,
          padding: '0 120px',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            transform: `scale(${badgeSpring})`,
            opacity: badgeSpring,
            padding: '10px 26px',
            borderRadius: 999,
            border: '1px solid rgba(52, 211, 153, 0.55)',
            backgroundColor: 'rgba(6, 78, 59, 0.45)',
            backdropFilter: 'blur(10px)',
            color: '#6ee7b7',
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            marginBottom: 28
          }}
        >
          LANZAMIENTO OFICIAL • NUEVA GENERACIÓN SST & HSEQ
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: 108,
            fontWeight: 900,
            letterSpacing: '-0.03em',
            lineHeight: 1.0,
            color: '#ffffff',
            textShadow: '0 12px 50px rgba(16, 185, 129, 0.45)',
            transform: `scale(${interpolate(titleSpring, [0, 1], [1.22, 1])}) translateY(${interpolate(
              titleSpring,
              [0, 1],
              [35, 0]
            )}px)`,
            opacity: titleSpring
          }}
        >
          {brandName}{' '}
          <span
            style={{
              background: 'linear-gradient(90deg, #34d399 0%, #22d3ee 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            360+
          </span>
        </h1>

        <p
          style={{
            marginTop: 26,
            fontSize: 34,
            fontWeight: 500,
            color: '#e2e8f0',
            maxWidth: 1180,
            lineHeight: 1.35,
            opacity: subSpring,
            transform: `translateY(${interpolate(subSpring, [0, 1], [24, 0])}px)`
          }}
        >
          Gestión Inteligente de Seguridad, Salud en el Trabajo, Ambiente, Vialidad e ISO en una sola plataforma auditada.
        </p>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ESCENA 2: Operación Industrial Real & Normativa (120 - 270 frames) */
const SceneIndustryOperation: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({ frame: frame - 14, fps, config: { damping: 15, stiffness: 85 } });
  const videoScale = interpolate(frame, [0, 150], [1.0, 1.1]);

  const badges = [
    'Decreto 1072 de 2015',
    'Resolución 0312 de 2019 (60 Estándares)',
    'Matriz IPERV GTC 45 en Tiempo Real'
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      <OffthreadVideo
        src={staticFile('comfy/agae_launch_industry.mp4')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${videoScale})`,
          filter: 'brightness(0.72) contrast(1.1)'
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(90deg, rgba(2,6,23,0.92) 0%, rgba(2,6,23,0.65) 52%, rgba(2,6,23,0.25) 100%)'
        }}
      />
      <LaunchParticles />

      {/* Marco HUD cinematográfico */}
      <div
        style={{
          position: 'absolute',
          inset: '86px 72px',
          border: '1px solid rgba(52, 211, 153, 0.28)',
          borderRadius: 28,
          pointerEvents: 'none',
          zIndex: 20
        }}
      />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          padding: '0 130px',
          zIndex: 30
        }}
      >
        <div
          style={{
            maxWidth: 920,
            transform: `translateX(${interpolate(cardSpring, [0, 1], [-60, 0])}px)`,
            opacity: cardSpring
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 18px',
              borderRadius: 10,
              backgroundColor: 'rgba(16, 185, 129, 0.2)',
              border: '1px solid rgba(52, 211, 153, 0.45)',
              color: '#34d399',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.16em',
              marginBottom: 20
            }}
          >
            DE LA OPERACIÓN EN CAMPO A LA AUDITORÍA PERFECTA
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: 68,
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1.08,
              letterSpacing: '-0.02em'
            }}
          >
            Cero reprocesos.{' '}
            <span style={{ color: '#34d399' }}>100% trazabilidad legal.</span>
          </h2>
          <p
            style={{
              marginTop: 22,
              fontSize: 28,
              color: '#cbd5e1',
              lineHeight: 1.4
            }}
          >
            Cada inspección, mantenimiento de activos, capacitación y firma digital queda conectado automáticamente con tu Plan Anual y la matriz ACPM.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 34 }}>
            {badges.map((b, idx) => {
              const s = spring({ frame: frame - 26 - idx * 8, fps, config: { damping: 14 } });
              return (
                <div
                  key={b}
                  style={{
                    transform: `scale(${s})`,
                    opacity: s,
                    padding: '12px 22px',
                    borderRadius: 14,
                    backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    border: '1px solid rgba(56, 189, 248, 0.4)',
                    color: '#f8fafc',
                    fontSize: 20,
                    fontWeight: 700
                  }}
                >
                  ✓ {b}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ESCENA 3: Centro de Comando 360 & Módulos en Lanzamiento (270 - 420 frames) */
const SceneCommandModules: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const modules = [
    {
      tag: 'GTC 45 + 0312',
      title: 'Matriz IPERV & Riesgos',
      desc: 'Evaluación dinámica de peligros y controles operacionales vinculados al Plan Anual.'
    },
    {
      tag: 'RES. 2013/1986',
      title: 'COPASST & Votación Digital',
      desc: 'Postulación, voto secreto por cédula, actas editables y firma táctil por trabajador en PDF.'
    },
    {
      tag: 'ESTÁNDAR 4.2.5',
      title: 'Activos & Mantenimiento',
      desc: 'Hoja de vida, programación preventiva/correctiva, agenda y conexión directa con ACPM.'
    },
    {
      tag: 'CONTROL 20 AÑOS',
      title: 'Documentación & Firma Legal',
      desc: 'Generación automática de procedimientos, actas e informes listos para auditoría.'
    }
  ];

  const headerSpring = spring({ frame: frame - 6, fps, config: { damping: 15 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      <OffthreadVideo
        src={staticFile('comfy/agae_launch_command.mp4')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.55) contrast(1.12) saturate(1.15)'
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(6,78,59,0.35) 0%, rgba(2,6,23,0.92) 85%)'
        }}
      />
      <ShockwaveBurst triggerFrame={8} color="rgba(34, 211, 238, 0.7)" />
      <LaunchParticles />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: '80px 110px',
          zIndex: 30
        }}
      >
        <div
          style={{
            textAlign: 'center',
            marginBottom: 42,
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [-24, 0])}px)`
          }}
        >
          <div
            style={{
              color: '#22d3ee',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.2em',
              marginBottom: 10
            }}
          >
            ARQUITECTURA INTEGRAL 360+
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: 58,
              fontWeight: 900,
              color: '#ffffff'
            }}
          >
            Todo tu sistema de gestión, conectado en tiempo real
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 26,
            width: '100%',
            maxWidth: 1520
          }}
        >
          {modules.map((m, idx) => {
            const s = spring({ frame: frame - 18 - idx * 10, fps, config: { damping: 14, stiffness: 95 } });
            return (
              <div
                key={m.title}
                style={{
                  transform: `scale(${interpolate(s, [0, 1], [0.85, 1])}) translateY(${interpolate(
                    s,
                    [0, 1],
                    [30, 0]
                  )}px)`,
                  opacity: s,
                  padding: '28px 32px',
                  borderRadius: 22,
                  backgroundColor: 'rgba(15, 23, 42, 0.82)',
                  backdropFilter: 'blur(14px)',
                  border: '1px solid rgba(52, 211, 153, 0.38)',
                  boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)'
                }}
              >
                <div
                  style={{
                    display: 'inline-block',
                    padding: '5px 12px',
                    borderRadius: 8,
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    color: '#6ee7b7',
                    fontSize: 14,
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    marginBottom: 12
                  }}
                >
                  {m.tag}
                </div>
                <div style={{ fontSize: 30, fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
                  {m.title}
                </div>
                <div style={{ fontSize: 21, color: '#cbd5e1', lineHeight: 1.38 }}>{m.desc}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ESCENA 4: Impacto & Cierre de Lanzamiento (420 - 540 frames) */
const SceneOutroLaunch: React.FC<{ ctaUrl: string }> = ({ ctaUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const mainSpring = spring({ frame: frame - 8, fps, config: { damping: 14, stiffness: 90 } });
  const kpiProgress = interpolate(frame, [10, 55], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      <OffthreadVideo
        src={staticFile('comfy/agae_launch_intro.mp4')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.5) contrast(1.15) hue-rotate(-10deg)'
        }}
      />
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at center, rgba(6,78,59,0.4) 0%, rgba(2,6,23,0.94) 85%)'
        }}
      />
      <ShockwaveBurst triggerFrame={6} color="rgba(52, 211, 153, 0.9)" />
      <LaunchParticles />

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          padding: '0 120px',
          zIndex: 30
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: 44,
            marginBottom: 44,
            opacity: mainSpring
          }}
        >
          {[
            { value: `${Math.round(60 * kpiProgress)}`, label: 'Estándares Res. 0312' },
            { value: `${Math.round(100 * kpiProgress)}%`, label: 'Trazabilidad Digital' },
            { value: `${Math.round(20 * kpiProgress)} Años`, label: 'Custodia Documental' }
          ].map(k => (
            <div
              key={k.label}
              style={{
                padding: '20px 34px',
                borderRadius: 20,
                backgroundColor: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(52, 211, 153, 0.4)'
              }}
            >
              <div style={{ fontSize: 52, fontWeight: 900, color: '#34d399' }}>{k.value}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#cbd5e1', marginTop: 4 }}>
                {k.label}
              </div>
            </div>
          ))}
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: 74,
            fontWeight: 900,
            color: '#ffffff',
            transform: `scale(${mainSpring})`,
            opacity: mainSpring
          }}
        >
          Lleva tu empresa al siguiente nivel
        </h2>

        <div
          style={{
            marginTop: 34,
            padding: '20px 54px',
            borderRadius: 999,
            background: 'linear-gradient(90deg, #10b981 0%, #06b6d4 100%)',
            color: '#020617',
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: '0.03em',
            boxShadow: '0 0 60px rgba(16, 185, 129, 0.65)',
            transform: `scale(${mainSpring})`,
            opacity: mainSpring
          }}
        >
          {ctaUrl}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const AgaeLaunchCinematic: React.FC<AgaeLaunchCinematicProps> = ({
  brandName = 'AGAE SOLUTIONS',
  ctaUrl = 'agaesolutions.com'
}) => {
  const frame = useCurrentFrame();
  const barProgress = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#020617',
        fontFamily: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif'
      }}
    >
      <CinemaBars progress={barProgress} />

      <Sequence durationInFrames={120}>
        <SceneIntroLaunch brandName={brandName} />
      </Sequence>

      <Sequence from={120} durationInFrames={150}>
        <SceneIndustryOperation />
      </Sequence>

      <Sequence from={270} durationInFrames={150}>
        <SceneCommandModules />
      </Sequence>

      <Sequence from={420} durationInFrames={120}>
        <SceneOutroLaunch ctaUrl={ctaUrl} />
      </Sequence>

      <FlashTransition atFrame={120} />
      <FlashTransition atFrame={270} />
      <FlashTransition atFrame={420} />
    </AbsoluteFill>
  );
};
