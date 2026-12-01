import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

type KpiBoxProps = {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly color: string;
  readonly delaySec: number;
};

const KpiBox: React.FC<KpiBoxProps> = ({ label, value, detail, color, delaySec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: '#0f172a',
        border: '2px solid #1e293b',
        borderRadius: 26,
        padding: '34px 30px',
        opacity: interpolate(frame, [delaySec * fps, (delaySec + 0.45) * fps], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp'
        }),
        scale: interpolate(frame, [delaySec * fps, (delaySec + 0.55) * fps], [0.92, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.spring({ damping: 180 })
        })
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>
        {label}
      </div>
      <div style={{ fontSize: 66, fontWeight: 900, color, margin: '12px 0' }}>{value}</div>
      <div style={{ fontSize: 24, color: '#cbd5e1', fontWeight: 500 }}>{detail}</div>
    </div>
  );
};

export const DashboardKpisScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const barProgress = interpolate(frame, [0.8 * fps, 2.1 * fps], [0, 88], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1)
  });

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(135deg, #06131f 0%, #0f172a 100%)',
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
            backgroundColor: 'rgba(16, 185, 129, 0.18)',
            border: '2px solid rgba(52, 211, 153, 0.45)',
            color: '#6ee7b7',
            fontSize: 22,
            fontWeight: 800,
            textTransform: 'uppercase',
            marginBottom: 18
          }}
        >
          Paso 2 • Dashboard Gerencial en Tiempo Real
        </div>
        <h2 style={{ fontSize: 66, fontWeight: 900, color: '#ffffff', margin: 0, lineHeight: 1.1 }}>
          Control Total del SG-SST desde Inicio
        </h2>
      </div>

      <div style={{ display: 'flex', gap: 28 }}>
        <KpiBox
          label="Cumplimiento PHVA"
          value={`${Math.round(barProgress)}%`}
          detail="Cálculo en vivo por estándar evaluado"
          color="#34d399"
          delaySec={0.3}
        />
        <KpiBox
          label="Base Maestra"
          value="100%"
          detail="Trabajadores, cargos y sedes centralizados"
          color="#38bdf8"
          delaySec={0.5}
        />
        <KpiBox
          label="Acciones ACPM"
          value="Trazables"
          detail="Conectadas con Riesgos, Activos y Auditoría"
          color="#fbbf24"
          delaySec={0.7}
        />
      </div>

      <div
        style={{
          backgroundColor: '#0b1724',
          borderRadius: 22,
          padding: '28px 34px',
          border: '2px solid #1e293b'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            color: '#e2e8f0',
            fontSize: 26,
            fontWeight: 700,
            marginBottom: 14
          }}
        >
          <span>Avance consolidado de Estándares Mínimos (Ciclo PHVA)</span>
          <span style={{ color: '#34d399' }}>{Math.round(barProgress)}%</span>
        </div>
        <div
          style={{
            width: '100%',
            height: 24,
            borderRadius: 999,
            backgroundColor: '#1e293b',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              width: `${barProgress}%`,
              height: '100%',
              borderRadius: 999,
              background: 'linear-gradient(90deg, #0d9488 0%, #34d399 100%)'
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
