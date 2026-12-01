import React from 'react';
import { Series, useVideoConfig } from 'remotion';
import { BrandIntroScene } from './scenes/BrandIntroScene';
import { CharacterizationScene } from './scenes/CharacterizationScene';
import { DashboardKpisScene } from './scenes/DashboardKpisScene';
import { OutroCtaScene } from './scenes/OutroCtaScene';

export type InicioDashboardDemoProps = {
  readonly moduleTitle: string;
  readonly ctaUrl: string;
};

export const InicioDashboardDemo: React.FC<InicioDashboardDemoProps> = ({
  moduleTitle,
  ctaUrl
}) => {
  const { fps } = useVideoConfig();

  return (
    <Series>
      <Series.Sequence durationInFrames={3 * fps}>
        <BrandIntroScene
          badge="Módulo 1 • Inicio y Caracterización"
          headline={moduleTitle}
          subheadline="Configuración automática según CIIU, riesgo ARL y trabajadores, con tablero gerencial en tiempo real."
        />
      </Series.Sequence>
      <Series.Sequence durationInFrames={3.5 * fps}>
        <CharacterizationScene />
      </Series.Sequence>
      <Series.Sequence durationInFrames={3.5 * fps}>
        <DashboardKpisScene />
      </Series.Sequence>
      <Series.Sequence durationInFrames={2 * fps}>
        <OutroCtaScene
          title="Gestiona tu SG-SST sin duplicar información"
          subtitle="Datos centralizados, trazabilidad documental a 20 años y cumplimiento Res. 0312."
          cta={ctaUrl}
        />
      </Series.Sequence>
    </Series>
  );
};
