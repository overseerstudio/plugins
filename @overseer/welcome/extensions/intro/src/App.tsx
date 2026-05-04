/** @format */

import { memo, useEffect, useState } from 'react';

import { onConfigChanged } from '@overseer-studio/sdk';

import Galaxy from './Galaxy';
import Logo from './Logo';

import type { OverseerEventDetail } from '@overseer-studio/sdk';

const App = ({ config: defaultConfig, language: defaultLanguage }: OverseerEventDetail) => {
  const [_config, setConfig] = useState(defaultConfig);
  const [_language, setLanguage] = useState(defaultLanguage);

  useEffect(() => {
    const configChanged = ({ detail: { config, language } }: CustomEvent<OverseerEventDetail>) => {
      setConfig(config);
      setLanguage(language);
    };

    // Listen to config changes
    const destroy = onConfigChanged(configChanged);
    return () => {
      destroy();
    };
  }, []);

  return (
    <div className="container">
      <div className="background">
        <Galaxy
          mouseInteraction
          mouseRepulsion
          density={2}
          glowIntensity={0.125}
          saturation={0.5}
          hueShift={30}
          twinkleIntensity={0.5}
          rotationSpeed={0.0025}
          repulsionStrength={0.1}
          starSpeed={2}
          speed={0.01}
        />
      </div>

      <div className="content">
        <Logo />
        <h1>Scroll to zoom out</h1>
        <p>Discover your GM screen</p>
        <div className="scroll-hint" aria-hidden="true">
          <div className="scroll-icon">
            <div className="scroll-wheel" />
          </div>
          <div className="scroll-arrows">
            <span className="arrow">&#x2304;</span>
            <span className="arrow">&#x2304;</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(App);
