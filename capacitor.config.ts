import type { CapacitorConfig } from '@capacitor/cli';

// The Android app: the built web app in a WebView. Requests to Mealie leave through Android's own HTTP stack
// (CapacitorHttp), so no CORS applies and nothing has to be hosted besides Mealie.
// CAP_DEV_SERVER (e.g. http://localhost:5174, reached with `adb reverse`) loads the app from the dev server instead.
const config: CapacitorConfig = {
  appId: 'app.duook',
  appName: 'Duook',
  webDir: 'dist',
  plugins: { CapacitorHttp: { enabled: true } },
  ios: { contentInset: 'never' }, // the page draws behind the status bar and the home indicator itself
  server: process.env.CAP_DEV_SERVER ? { url: process.env.CAP_DEV_SERVER, cleartext: true } : undefined,
};

export default config;
