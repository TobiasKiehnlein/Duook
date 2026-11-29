<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api/client';
import { finishOidc, signInWithToken, startOidc } from '../auth';
import { t } from '../i18n';
import Wordmark from '../components/Wordmark.vue';

const router = useRouter();
const about = ref<{ version: string; enableOidc: boolean; oidcProviderName: string } | null>(null);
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

onMounted(async () => {
  const params = new URLSearchParams(location.search);
  if (params.has('code')) {
    history.replaceState(null, '', '/login'); // the code is single-use; keep it out of the address bar
    await run(() => finishOidc(params));
  }
  const { data } = await api.GET('/api/app/about').catch(() => ({ data: undefined }));
  about.value = data ?? null;
  reachable.value = !!data;
  if (data && !data.enableOidc) pasting.value = true;
});
</script>

<template>
  <main class="login">
    <div class="brand">
      <Wordmark />
      <p>{{ t('tagline') }}</p>
    </div>

    <form v-if="pasting" @submit.prevent="run(() => signInWithToken(token))">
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
      {{ error || (reachable ? (about ? t('connected', about.version) : '') : t('unreachable')) }}
    </p>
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
</style>
