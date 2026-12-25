import type { DrawLogo, LogoArtwork } from './LogoScene';
import type { LogoId } from './logos';
import type { LogoPart } from './scultaAssets';
import * as microsoft from './logos/microsoft';
import * as google from './logos/google';
import * as slack from './logos/slack';
import * as netflix from './logos/netflix';
import * as spotify from './logos/spotify';
import * as cisco from './logos/cisco';
import * as adidas from './logos/adidas';
import * as audi from './logos/audi';
import * as mastercard from './logos/mastercard';
import * as target from './logos/target';
import * as mitsubishi from './logos/mitsubishi';
import * as youtube from './logos/youtube';
import * as figma from './logos/figma';
import * as dropbox from './logos/dropbox';
import * as linkedin from './logos/linkedin';
import * as nike from './logos/nike';
import * as mercedes from './logos/mercedes';
import * as bmw from './logos/bmw';
import * as telegram from './logos/telegram';
import * as zoom from './logos/zoom';
import * as twitch from './logos/twitch';
import * as opera from './logos/opera';
import * as xbox from './logos/xbox';
import * as stackoverflow from './logos/stackoverflow';
import * as playtua from './logos/playtua';
import * as nayanUI from './logos/nayan-ui';

type LogoModule = { logoParts: () => LogoPart[]; drawLogo: DrawLogo; artwork?: LogoArtwork };

export const logoModules: Record<LogoId, LogoModule> = {
  microsoft,
  google,
  slack,
  netflix,
  spotify,
  cisco,
  adidas,
  audi,
  mastercard,
  target,
  mitsubishi,
  youtube,
  figma,
  dropbox,
  linkedin,
  nike,
  mercedes,
  bmw,
  telegram,
  zoom,
  twitch,
  opera,
  xbox,
  stackoverflow,
  playtua,
  'nayan-ui': nayanUI
};
