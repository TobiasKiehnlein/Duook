<script setup lang="ts">
import { install } from '../install';
import { t } from '../i18n';
import { demo } from '../native';
import { settings } from '../settings';

// The invitation to install the app. Shown in the browser only, until it is accepted or put aside; never in the demo.
</script>

<template>
  <section v-if="!demo && (install.ready || install.byHand) && !settings.installDismissed" class="card inst">
    <strong>{{ t('installTitle') }}</strong>
    <p>{{ install.ready ? t('installText') : t('installIos') }}</p>
    <div>
      <button class="later" data-press @click.stop="settings.installDismissed = true">{{ t('notNow') }}</button>
      <button v-if="install.ready" class="btn" data-press @click.stop="install.prompt()">{{ t('install') }}</button>
    </div>
  </section>
</template>

<style scoped>
.inst { padding: 18px; }
.inst strong { display: block; font-weight: 600; }
.inst p { font-size: .9375rem; color: var(--ink2); margin: 4px 0 14px; }
.inst div { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
.inst .later { min-height: 46px; padding: 0 16px; font-weight: 600; color: var(--accent-ink); }
.inst .btn { width: auto; min-height: 46px; padding: 0 22px; }
</style>
