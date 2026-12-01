import { nextTick } from 'vue';

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const ms = (duration: number) => (still.matches ? 0 : duration);
export const wait = (duration: number) => new Promise(resolve => setTimeout(resolve, ms(duration)));

/**
 * FLIP: remember where every entry is, let the list change, then let each entry glide from its old
 * place to its new one. `moved` is the entry the user touched; it travels a little longer than the rest,
 * and with an overshoot when it comes back onto the list.
 * What stands between the entries (headings, the word that all is bought) carries `data-glide` with a name of its
 * own and takes part too: it glides along with what it belongs to, and where it is new it fades in instead of
 * being there all of a sudden.
 */
export async function flip(box: HTMLElement, mutate: () => void, moved?: string, back = false) {
  const parts = () => [...box.querySelectorAll<HTMLElement>('[data-id], [data-glide]')];
  const nameOf = (el: HTMLElement) => el.dataset.id ?? `glide ${el.dataset.glide}`;
  const first = new Map(parts().map(el => [nameOf(el), el.getBoundingClientRect()]));
  mutate();
  await nextTick();
  for (const el of parts()) {
    const from = first.get(nameOf(el)), to = el.getBoundingClientRect(), entry = el.dataset.id !== undefined;
    if (!from) {
      el.animate(entry ? [{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: ms(entry ? 260 : 320), delay: ms(entry ? 0 : 60), fill: 'backwards', easing: 'ease-out' });
      continue;
    }
    const dx = from.left - to.left, dy = from.top - to.top;
    if (!dx && !dy) continue;
    const isMoved = entry && el.dataset.id === moved;
    if (isMoved) el.style.zIndex = '2';
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${isMoved && back ? 1.07 : 1})` }, { transform: 'none' }], {
      duration: ms(isMoved ? 480 : 360), delay: ms(isMoved ? 0 : 50), fill: 'backwards',
      easing: isMoved ? (back ? 'cubic-bezier(.3,1.35,.5,1)' : 'cubic-bezier(.2,.9,.25,1)') : 'cubic-bezier(.3,.8,.3,1)',
    });
  }
}
