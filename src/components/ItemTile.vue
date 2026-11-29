<script setup lang="ts">
import type { Entry } from '../list-model';
import ItemIcon from '../icons/ItemIcon.vue';
import UiIcon from './UiIcon.vue';

defineProps<{ entry: Entry; quiet?: boolean; state?: string }>();
</script>

<template>
  <div class="tile" :class="[{ quiet, plain: entry.hue === null }, state]" :data-id="entry.id" :style="{ '--h': entry.hue ?? 0 }">
    <i class="wash"><UiIcon name="check" :weight="2.6" /></i>
    <span v-if="entry.qty && !quiet" class="qty">{{ entry.qty }}</span>
    <div class="ico"><ItemIcon :icon="entry.icon" :letter="entry.letter" /></div>
    <div class="txt">
      <b>{{ entry.name }}</b>
      <small>{{ quiet ? '' : entry.note }}</small>
    </div>
  </div>
</template>
