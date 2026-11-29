<script setup lang="ts">
import type { Face } from '../list-model';
import ItemIcon from '../icons/ItemIcon.vue';
import UiIcon from './UiIcon.vue';

// A list without foods (hardware store, drugstore) is a checklist: a circle instead of an icon.
defineProps<{ entry: Face; on?: boolean; quiet?: boolean; state?: string; checklist?: boolean }>();
</script>

<template>
  <div class="line row" :class="[{ quiet, plain: entry.hue === null }, state]" :data-id="entry.id" :style="{ '--h': entry.hue ?? 0 }">
    <i class="wash"><UiIcon name="check" :weight="2.6" /></i>
    <i v-if="checklist" class="cb"><UiIcon name="check" :weight="3.4" /></i>
    <div v-else class="ico sm"><ItemIcon :icon="entry.icon" :letter="entry.letter" /></div>
    <div class="lt">
      <b>{{ entry.name }}</b>
      <small v-if="entry.note && !quiet">{{ entry.note }}</small>
    </div>
    <span v-if="entry.qty && !quiet" class="qty in">{{ entry.qty }}</span>
  </div>
</template>
