// The seasonal background: for a few weeks of the year, two motifs stand where the ring and the disc are
// (AppBackground.vue). The rest of the year, and with the setting off, it is the ring and the disc.
export type Season = '' | 'winter' | 'christmas' | 'easter' | 'halloween';

/** Easter Sunday of a year (Gregorian calendar; the "anonymous" algorithm). */
export function easter(year: number) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/**
 * What the day calls for: Halloween from mid-October, Christmas from 1 December to Boxing Day, deep winter from
 * then to the end of February, Easter from two weeks before the Sunday to Easter Monday.
 */
// ponytail: the northern hemisphere's winter for everyone; a setting for the hemisphere if someone shops in Sydney
export function seasonOf(date: Date): Season {
  const month = date.getMonth() + 1, day = date.getDate();
  if (month === 10 && day >= 15) return 'halloween';
  if (month === 12) return day <= 26 ? 'christmas' : 'winter';
  if (month <= 2) return 'winter';
  const days = Math.round((new Date(date.getFullYear(), month - 1, day).getTime() - easter(date.getFullYear()).getTime()) / 864e5);
  return days >= -14 && days <= 1 ? 'easter' : '';
}

// A snowflake as one path: six arms, each with pairs of twigs at the given distances ([distance, length]).
function flake(twigs: [number, number][]) {
  const at = (k: number, x: number, y: number) => { const w = k * Math.PI / 3; return `${+(x * Math.cos(w) - y * Math.sin(w)).toFixed(1)} ${+(x * Math.sin(w) + y * Math.cos(w)).toFixed(1)}`; };
  return Array.from({ length: 6 }, (_, k) => `M0 0L${at(k, 0, -43)}` + twigs.map(([r, l]) => `M${at(k, -l, -r - l)}L${at(k, 0, -r)}L${at(k, l, -r - l)}`).join('')).join('');
}

/**
 * The two motifs of each season, the first in the ring's place, the second in the disc's. Each is drawn as a mask
 * in a field of 100 around its middle: white shows the shape's colour, black cuts into it.
 */
export const MOTIFS: Record<Exclude<Season, ''>, [string, string]> = {
  winter: [
    `<path fill="none" stroke-width="6.5" d="${flake([[17, 9], [30, 8]])}"/>`,
    `<path fill="none" stroke-width="9" d="${flake([[24, 12]])}"/>`,
  ],
  // a fir with two garlands, and the disc as a bauble
  christmas: [
    '<path stroke-width="5" d="M0-44L17-19H9L25 5H14L33 30H5V44H-5V30H-33L-14 5H-25L-9-19H-17Z"/><path fill="none" stroke="#000" stroke-width="3.5" d="M-10-15Q1-8 13-14M-18 11Q1 21 22 10"/>',
    '<circle cy="9" r="37"/><rect x="-8" y="-37" width="16" height="12" rx="2"/><circle cy="-41" r="5" fill="none" stroke-width="3"/><path fill="none" stroke="#000" stroke-width="4" d="M-34 0L-25 9L-17 0L-8 9L0 0L8 9L17 0L25 9L34 0M-31 25Q0 36 31 25"/>',
  ],
  // a painted egg, and the disc with a hare's ears
  easter: [
    '<path d="M0-46C24-46 36-8 36 12C36 32 20 46 0 46C-20 46-36 32-36 12C-36-8-24-46 0-46Z"/><path fill="none" stroke="#000" stroke-width="4.5" d="M-36-6L-24 4L-12-6L0 4L12-6L24 4L36-6M-36 24Q-18 14 0 24T36 24"/><g fill="#000" stroke="none"><circle cx="-10" cy="-24" r="3.5"/><circle cx="10" cy="-24" r="3.5"/></g>',
    '<circle cy="19" r="27"/><ellipse cx="-13" cy="-21" rx="9" ry="25" transform="rotate(-9 -13 -21)"/><ellipse cx="13" cy="-21" rx="9" ry="25" transform="rotate(9 13 -21)"/><g fill="#000" stroke="none"><ellipse cx="-13" cy="-21" rx="3.5" ry="16" transform="rotate(-9 -13 -21)"/><ellipse cx="13" cy="-21" rx="3.5" ry="16" transform="rotate(9 13 -21)"/></g>',
  ],
  // a ghost, and the disc as a carved pumpkin
  halloween: [
    '<path stroke-width="4" d="M-30 42V-12A30 30 0 0 1 30-12V42L20 32L10 42L0 32L-10 42L-20 32Z"/><g fill="#000" stroke="none"><ellipse cx="-11" cy="-10" rx="5" ry="7.5"/><ellipse cx="11" cy="-10" rx="5" ry="7.5"/><ellipse cy="9" rx="4.5" ry="6"/></g>',
    '<ellipse cy="9" rx="45" ry="36"/><path stroke-width="3" d="M-4-26Q-5-39 6-43L9-37Q4-35 4-26Z"/><path fill="#000" stroke="none" d="M-26 1L-8 1L-17-14ZM26 1L8 1L17-14ZM-27 15L-15 21L-8 15L0 21L8 15L15 21L27 15Q0 44-27 15Z"/>',
  ],
};
