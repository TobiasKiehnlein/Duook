import { reactive } from 'vue';
import { native } from './native';

// Installing the app. Chrome (Android, desktop) announces that it could show its install dialog; the app
// keeps that offer and shows its own invitation instead of the browser's small bar. Safari on iOS has no
// such dialog: there the invitation explains the two taps it takes.

interface InstallOffer extends Event { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let offer: InstallOffer | undefined;

const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const install = reactive({
  /** The browser is ready to show its install dialog. */
  ready: false,
  /** iOS outside the installed app: installing works only through Safari's share menu. (The app from the store is installed already.) */
  byHand: ios && !installed && !native,
  async prompt() {
    if (!offer) return;
    await offer.prompt();
    await offer.userChoice;
    offer = undefined; // an offer can be used once
    install.ready = false;
  },
});

addEventListener('beforeinstallprompt', event => { event.preventDefault(); offer = event as InstallOffer; install.ready = true; });
addEventListener('appinstalled', () => { install.ready = false; });
