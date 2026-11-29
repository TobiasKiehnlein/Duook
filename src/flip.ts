import { nextTick } from 'vue';

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const ms = (duration: number) => (still.matches ? 0 : duration);
export const wait = (duration: number) => new Promise(resolve => setTimeout(resolve, ms(duration)));

/**
 * FLIP: remember where every entry is, let the list change, then let each entry glide from its old
 * place to its new one. `moved` is the entry the user touched; it travels a little longer than the rest,
 * and with an overshoot when it comes back onto the list.
 */
export async function flip(box: HTMLElement, mutate: () => void, moved?: string, back = false) {
  const first = new Map([...box.querySelectorAll<HTMLElement>('[data-id]')].map(el => [el.dataset.id!, el.getBoundingClientRect()]));
  mutate();
  await nextTick();
  for (const el of box.querySelectorAll<HTMLElement>('[data-id]')) {
    const from = first.get(el.dataset.id!), to = el.getBoundingClientRect();
    if (!from) {
      el.animate([{ opacity: 0, transform: 'scale(.85)' }, { opacity: 1, transform: 'none' }], { duration: ms(260), easing: 'ease-out' });
      continue;
    }
    const dx = from.left - to.left, dy = from.top - to.top;
    if (!dx && !dy) continue;
    const isMoved = el.dataset.id === moved;
    if (isMoved) el.style.zIndex = '2';
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${isMoved && back ? 1.07 : 1})` }, { transform: 'none' }], {
      duration: ms(isMoved ? 480 : 360), delay: ms(isMoved ? 0 : 50), fill: 'backwards',
      easing: isMoved ? (back ? 'cubic-bezier(.3,1.35,.5,1)' : 'cubic-bezier(.2,.9,.25,1)') : 'cubic-bezier(.3,.8,.3,1)',
    });
  }
}
