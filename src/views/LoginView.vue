<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { api, reconnect } from '../api/client';
import { PENDING, finishOidc, signInWithToken, startOidc } from '../auth';
import { t } from '../i18n';
import { APP_LOGIN, native } from '../native';
import { session } from '../session';
import Wordmark from '../components/Wordmark.vue';

const router = useRouter();
type About = { version: string; enableOidc: boolean; oidcProviderName: string };
const about = ref<About | null>(null);
// The app's first step: which Mealie. The web app is served next to its Mealie and never asks.
const asking = computed(() => native && !session.server);
const address = ref('');
const reachable = ref(true);
const pasting = ref(false);
const token = ref('');
const busy = ref(false);
const error = ref('');

async function run(action: () => Promise<void>) {
  busy.value = true;
  error.value = '';
  try {
    await action();
    await router.replace('/');
  } catch (e) {
    const code = e instanceof Error ? e.message : '';
    error.value = code === 'token-rejected' ? t('tokenRejected') : code === 'unreachable' ? t('unreachable') : t('signInFailed');
  } finally {
    busy.value = false;
  }
}

function meet(found: About | null) {
  about.value = found;
  reachable.value = !!found;
  pasting.value = !!found && !found.enableOidc;
}

/** Takes what was typed as the address of a Mealie if one answers there. Without a scheme, https is tried before http. */
async function connect() {
  busy.value = true;
  error.value = '';
  const typed = address.value.trim();
  for (const candidate of /^https?:\/\//i.test(typed) ? [typed] : [`https://${typed}`, `http://${typed}`]) {
    const origin = URL.canParse(candidate) ? new URL(candidate).origin : '';
    const found = origin && await fetch(`${origin}/api/app/about`).then(r => (r.ok ? r.json() as Promise<About> : null), () => null);
    if (!found || !found.version) continue;
    session.setServer(origin);
    reconnect();
    meet(found);
    break;
  }
  if (asking.value) error.value = t('noMealie');
  busy.value = false;
  if (session.ready) await router.replace('/'); // only a development build is signed in before it knows its Mealie
}
function forget() {
  session.setServer('');
  reconnect();
  about.value = null;
  error.value = '';
}

/** The identity provider called the app back (duook://login?code=...). */
function arrive({ url }: { url: string }) {
  if (!url.startsWith(APP_LOGIN) || !localStorage.getItem(PENDING)) return;
  Browser.close().catch(() => {});
  run(() => finishOidc(new URL(url).searchParams));
}
let listening: { remove(): void } | undefined;
onBeforeUnmount(() => listening?.remove());

onMounted(async () => {
  const params = new URLSearchParams(location.search);
  if (params.has('code')) {
    history.replaceState(null, '', '/login'); // the code is single-use; keep it out of the address bar
    await run(() => finishOidc(params));
  }
  if (native) {
    listening = await App.addListener('appUrlOpen', arrive);
    // Android may have closed the app while the browser tab was in front; then the call back is what started it again
    const launch = await App.getLaunchUrl();
    if (launch?.url) arrive(launch);
  }
  if (asking.value) return;
  const { data } = await api.GET('/api/app/about').catch(() => ({ data: undefined }));
  meet(data ?? null);
});
</script>

<template>
  <main class="login">
    <div class="brand">
      <Wordmark />
      <p>{{ t('tagline') }}</p>
    </div>

    <form v-if="asking" @submit.prevent="connect">
      <input v-model="address" class="field" inputmode="url" placeholder="mealie.example.org" :aria-label="t('serverLabel')" autocomplete="url" autocapitalize="off" spellcheck="false" />
      <p class="note">{{ t('serverLabel') }}. {{ t('serverHelp') }}</p>
      <button class="btn" data-press :disabled="busy || !address.trim()">{{ t('next') }}</button>
    </form>
    <form v-else-if="pasting" @submit.prevent="run(() => signInWithToken(token))">
      <input v-model="token" class="field" :placeholder="t('tokenPlaceholder')" :aria-label="t('tokenPlaceholder')" autocomplete="off" autocapitalize="off" spellcheck="false" />
      <p class="note">{{ t('tokenHelp') }}</p>
      <button class="btn" data-press :disabled="busy || !token.trim()">{{ t('signIn') }}</button>
      <button v-if="about?.enableOidc" type="button" class="ghost" data-press @click="pasting = false">{{ t('back') }}</button>
    </form>
    <template v-else>
      <button class="btn" data-press :disabled="busy || !about" @click="run(startOidc)">{{ t('signInWith', about?.oidcProviderName ?? 'Mealie') }}</button>
      <button class="ghost" data-press @click="pasting = true">{{ t('pasteToken') }}</button>
    </template>

    <p class="note" :class="{ bad: error || !reachable }" role="status">
      {{ error || (asking ? '' : reachable ? (about ? (native ? t('connectedTo', session.server.replace(/^https?:\/\//, ''), about.version) : t('connected', about.version)) : '') : t('unreachable')) }}
    </p>
    <button v-if="native && !asking" class="server" data-press @click="forget">{{ t('changeServer') }}</button>
  </main>
</template>

<style scoped>
.login {
  min-height: 100dvh; display: flex; flex-direction: column; max-width: 430px; margin: 0 auto;
  padding: env(safe-area-inset-top) 28px calc(28px + env(safe-area-inset-bottom));
}
.brand { flex: 1; display: flex; flex-direction: column; justify-content: center; }
.brand p { font-size: 1.25rem; color: var(--ink2); margin-top: 14px; }
form { display: grid; gap: 10px; }
form .btn { margin-top: 6px; }
.ghost { margin-top: 6px; }
.login > .note { min-height: 1.2em; margin-top: 8px; }
/* the way to another Mealie: there, but well behind the ways to sign in */
.server { align-self: center; min-height: 44px; padding: 0 16px; font-size: .8125rem; font-weight: 600; color: var(--accent-ink); }
</style>
