import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

// Updating the Android app from its releases on GitHub. Only that app needs it: the web app updates itself,
// and an app on iOS cannot install anything. GitHub is asked at every start of that app and when it comes back from the background after more than an hour (UpdatePrompt.vue, a setting switches that off), and when someone taps "Check for updates".
const RELEASES = (import.meta.env.DEV && (import.meta.env.VITE_RELEASES_URL as string | undefined)) || 'https://api.github.com/repos/TobiasKiehnlein/Duook/releases/latest';

const Updater = registerPlugin<{
  install(options: { url: string }): Promise<void>;
  addListener(event: 'progress', handler: (state: { percent: number }) => void): Promise<PluginListenerHandle>;
}>('Updater');

export const updatable = Capacitor.getPlatform() === 'android';

/** Whether version `a` is newer than `b`, as in "0.19.0" against "0.18.2". A leading "v" does not matter. */
export function newer(a: string, b: string) {
  const [x, y] = [a, b].map(version => version.replace(/^v/, '').split('.').map(Number));
  for (let i = 0; i < 3; i++) if ((x![i] ?? 0) !== (y![i] ?? 0)) return (x![i] ?? 0) > (y![i] ?? 0);
  return false;
}

/** The latest release: its version and where its APK is. */
export async function latestRelease() {
  const answer = await fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' } });
  const release = answer.ok ? await answer.json() as { tag_name?: string; assets?: { name: string; browser_download_url: string }[] } : null;
  const apk = release?.assets?.find(asset => asset.name.endsWith('.apk'));
  if (!release?.tag_name || !apk) throw new Error('unreachable');
  return { version: release.tag_name.replace(/^v/, ''), url: apk.browser_download_url };
}

/** Downloads the APK and opens Android's installer on it. `progress` gets the percentage, or -1 where the size is unknown. */
export async function install(url: string, progress: (percent: number) => void) {
  const listening = await Updater.addListener('progress', state => progress(state.percent));
  try { await Updater.install({ url }); } finally { listening.remove(); }
}
