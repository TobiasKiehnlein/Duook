// While a sheet is open the page behind it stays where it is: only the sheet moves. The lock is set on the root
// by hand; a rule like html:has(.veil) looks the same, but Chrome then kept the page from scrolling after the
// sheet was gone. Where the window shows a scroll bar its place is kept, so the page does not jump sideways,
// and dimmed like the page beside it (the veil cannot reach there).
let sheets = 0;
const root = typeof document === 'undefined' ? undefined : document.documentElement;

export function lockPage() {
  if (!root || sheets++) return;
  if (innerWidth > root.clientWidth) Object.assign(root.style, { scrollbarGutter: 'stable', background: 'linear-gradient(var(--dim), var(--dim)), var(--app-base)' });
  root.style.overflow = 'hidden';
}
export function unlockPage() {
  if (!root || !sheets || --sheets) return;
  root.style.overflow = root.style.scrollbarGutter = root.style.background = '';
}
