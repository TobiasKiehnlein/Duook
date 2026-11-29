import { createApp } from 'vue';
import { VueQueryPlugin } from '@tanstack/vue-query';
import './styles/base.css';
import App from './App.vue';
import { router } from './router';
import { initPress } from './press';
import { initTheme } from './theme';

initTheme();
initPress();
createApp(App).use(router).use(VueQueryPlugin).mount('#app');
