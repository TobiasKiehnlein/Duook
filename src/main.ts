import { createApp } from 'vue';
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { persistQueryClient } from '@tanstack/query-persist-client-core';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import './styles/base.css';
import './install'; // listens from the first moment: the browser makes its install offer only once
import App from './App.vue';
import { scoped } from './accounts';
import { router } from './router';
import { initPress } from './press';
import { initTheme } from './theme';

const WEEK = 7 * 24 * 60 * 60 * 1000;
// What was last fetched from Mealie is kept on the device, so the lists open without a connection.
const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: WEEK, retry: 1 } } });
persistQueryClient({ queryClient, persister: createSyncStoragePersister({ storage: localStorage, key: scoped('duook.cache') }), maxAge: WEEK, buster: '1' });

initTheme();
initPress();
createApp(App).use(router).use(VueQueryPlugin, { queryClient }).mount('#app');
