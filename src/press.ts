/** The springy "click": every element marked data-press dips and comes back when tapped. */
export function initPress() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('click', event => {
    const el = (event.target as Element | null)?.closest<HTMLElement>('[data-press]');
    if (!el || still.matches) return;
    const width = el.getBoundingClientRect().width;
    const depth = width < 70 ? .86 : width < 190 ? .93 : .97; // large surfaces move less
    el.animate([{ transform: 'scale(1)' }, { transform: `scale(${depth})`, offset: .45 }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
  });
}
