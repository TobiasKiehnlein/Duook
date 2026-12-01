import { onBeforeUnmount, onMounted, watch } from 'vue';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { settings } from './settings';

// Keeping the screen on while a list is open, for walking through the shop without unlocking the phone at every
// shelf. The Android app sets a flag on its window; everywhere else the browser is asked for a wake lock.
const Screen = registerPlugin<{ keepOn(options: { on: boolean }): Promise<void> }>('Screen');
const native = Capacitor.getPlatform() === 'android';
/** Whether this device can do it at all; the setting is only shown where it can. */
export const canStayAwake = native || (typeof navigator !== 'undefined' && 'wakeLock' in navigator);

/** The page that calls this keeps the screen on for as long as it is shown, if the setting says so. */
export function useAwake() {
  let lock: WakeLockSentinel | null = null;
  async function keep(on: boolean) {
    if (native) return void Screen.keepOn({ on }).catch(() => {});
    if (on && !lock && !document.hidden) lock = await navigator.wakeLock?.request('screen').catch(() => null) ?? null;
    if (!on && lock) { lock.release().catch(() => {}); lock = null; }
  }
  // the browser lets go of the screen whenever the page is hidden, and has to be asked again when it is back
  const back = () => { if (!document.hidden) { lock = null; keep(settings.keepAwake); } };
  onMounted(() => { keep(settings.keepAwake); document.addEventListener('visibilitychange', back); });
  watch(() => settings.keepAwake, keep);
  onBeforeUnmount(() => { document.removeEventListener('visibilitychange', back); keep(false); });
}
