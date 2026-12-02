import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { tour } from './accounts';

/** Running as the Android app (Capacitor) rather than in a browser. */
export const native = Capacitor.isNativePlatform();

/**
 * Nobody is signed in, and an invented household stands in for Mealie (src/demo.ts): in the public demo (built with
 * `--mode demo`), and everywhere while the introduction runs (see `tour` in src/accounts.ts).
 */
export const demo = import.meta.env.MODE === 'demo' || tour;

/** Where the identity provider sends the app back to; registered for the app in AndroidManifest.xml. */
export const APP_LOGIN = 'duook://login';

// Android's back: first whatever is open on the page (a sheet listens for "duook:back" and cancels it),
// then one step back in the app, and from the first page out of the app.
if (native) {
  document.documentElement.dataset.native = ''; // for the few styles that differ in the app
  App.addListener('backButton', () => {
    if (!dispatchEvent(new Event('duook:back', { cancelable: true }))) return;
    // Whether there is a step back is asked of the app's own history, where the router notes in every entry what
    // lies before it. Android's answer leaves out the pages the app opened by itself: started straight into a
    // list, it saw nothing behind it and closed the app instead of going to the overview.
    if (history.state?.back != null) history.back(); else App.minimizeApp();
  });
}
