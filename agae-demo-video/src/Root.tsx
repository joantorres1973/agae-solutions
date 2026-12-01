import React from 'react';
import { Composition } from 'remotion';
import { InicioDashboardDemo } from './InicioDashboardDemo';
import { ResumenGeneralDemo } from './ResumenGeneralDemo';
import { AgaeLaunchCinematic } from './AgaeLaunchCinematic';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="InicioDashboardDemo"
        component={InicioDashboardDemo}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          moduleTitle: 'Inicio, Dashboard y Caracterización Res. 0312',
          ctaUrl: 'agaesolutions.com'
        }}
      />
      <Composition
        id="ResumenGeneralDemo"
        component={ResumenGeneralDemo}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          ctaUrl: 'agaesolutions.com'
        }}
      />
      <Composition
        id="AgaeLaunchCinematic"
        component={AgaeLaunchCinematic}
        durationInFrames={540}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          brandName: 'AGAE SOLUTIONS',
          ctaUrl: 'agaesolutions.com'
        }}
      />
    </>
  );
};
