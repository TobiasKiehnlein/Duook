import { watch } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import { session } from './session';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
    { path: '/', name: 'lists', component: () => import('./views/ListsView.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
});

router.beforeEach(to => {
  if (!session.token && to.name !== 'login') return { name: 'login' };
  if (session.token && to.name === 'login') return { name: 'lists' };
});

// Signing out, or Mealie rejecting the token, sends the app back to the sign-in screen.
watch(() => session.token, token => { if (!token) router.replace({ name: 'login' }); });
