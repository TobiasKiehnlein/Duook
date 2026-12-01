// A long press on an entry (anything carrying data-id), and its desktop counterpart, the right click.

/**
 * Handlers for the element that contains the entries; bind them with `v-on`. `open` is called with the
 * entry's id. `swallow()` tells the click handler to ignore the tap that ends a long press.
 */
export function useLongPress(open: (id: string) => void) {
  let timer = 0, held = false, start = { x: 0, y: 0 };
  const idOf = (event: Event) => (event.target as Element).closest<HTMLElement>('[data-id]')?.dataset.id;
  const stop = () => clearTimeout(timer);
  return {
    swallow() { const was = held; held = false; return was; },
    on: {
      pointerdown(event: PointerEvent) {
        const id = idOf(event);
        held = false;
        if (!id) return;
        start = { x: event.clientX, y: event.clientY };
        timer = window.setTimeout(() => { held = true; navigator.vibrate?.(12); open(id); }, 450);
      },
      // a finger that moves is scrolling, not pressing
      pointermove(event: PointerEvent) { if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) stop(); },
      pointerup: stop,
      pointercancel: stop,
      contextmenu(event: MouseEvent) {
        event.preventDefault();
        stop();
        const id = idOf(event);
        // on a touch screen the menu event follows a press that has already opened
        if (id && !held) open(id);
      },
    },
  };
}
