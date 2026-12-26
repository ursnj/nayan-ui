'use client';

import { LogoScene, type LogoSceneControls } from './LogoScene';
import { logoModules } from './logoModules';
import type { LogoId } from './logos';

export default function SharedLogoRuntime({ logo, ...controls }: LogoSceneControls & { logo: LogoId }) {
  const { logoParts, drawLogo, artwork } = logoModules[logo];
  return <LogoScene {...controls} makeParts={logoParts} draw={drawLogo} artwork={artwork} />;
}
