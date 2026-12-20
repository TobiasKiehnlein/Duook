import packs from './packs.json';
import { settings } from '../settings';

// Icon packs: pictures that stand in for the drawn icons (public/packs/<pack>/<icon>.webp). A pack need not be
// complete; an icon it lacks stays drawn.
const HAS: Record<string, Set<string>> = Object.fromEntries(Object.entries(packs).map(([pack, icons]) => [pack, new Set(icons)]));
export const PACKS = Object.keys(HAS);
export const packImage = (icon: string) => (HAS[settings.iconPack]?.has(icon) ? `/packs/${settings.iconPack}/${icon}.webp` : undefined);
