import { watch } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { session } from './session';
import { settings } from './settings';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
    { path: '/', name: 'lists', component: () => import('./views/ListsView.vue') },
    { path: '/list/:id', name: 'list', props: true, component: () => import('./views/ListView.vue') },
    { path: '/list/:id/add/:category?', name: 'add', props: true, component: () => import('./views/AddView.vue') },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

let started = false;
router.beforeEach(to => {
  if (!session.token && to.name !== 'login') return { name: 'login' };
  if (session.token && to.name === 'login') return { name: 'lists' };
  // Opening the app lands in the list used last, with the overview one step back.
  const first = !started;
  started = true;
  if (first && to.name === 'lists' && settings.openLastList && settings.lastList) {
    router.replace({ name: 'lists' }).then(() => router.push({ name: 'list', params: { id: settings.lastList } }));
    return false;
  }
});

// Signing out, or Mealie rejecting the token, sends the app back to the sign-in screen.
watch(() => session.token, token => { if (!token) router.replace({ name: 'login' }); });
