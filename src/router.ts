import { nextTick, watch } from 'vue';
import { createRouter, createWebHistory, type RouteLocationNormalized, type RouteLocationRaw } from 'vue-router';
import { ms } from './flip';
import { session } from './session';
import { mainList, settings } from './settings';

// A system back gesture that the browser already animated itself (the edge swipe on iOS, predictive back
// on Android) must not be animated a second time. Registered before the router listens, so it is known in time.
let animatedBySystem = false;
addEventListener('popstate', event => { animatedBySystem = !!event.hasUAVisualTransition; });

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue') },
    { path: '/', name: 'lists', component: () => import('./views/ListsView.vue') },
    { path: '/list/:id', name: 'list', props: true, component: () => import('./views/ListView.vue') },
    { path: '/list/:id/add/:category?', name: 'add', props: true, component: () => import('./views/AddView.vue') },
    { path: '/list/:id/icon', name: 'listIcon', props: true, component: () => import('./views/ListIconView.vue') },
    { path: '/list/:id/edit', name: 'listEdit', props: true, component: () => import('./views/ListEditView.vue') },
    // the home screen shortcut "add item": straight into the main list
    { path: '/add', redirect: () => (mainList() ? { name: 'add', params: { id: mainList() } } : { name: 'lists' }) },
    { path: '/settings', name: 'settings', component: () => import('./views/SettingsView.vue') },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  // going back returns to where the page was left; a link to a part of a page (the categories in the settings) lands there
  scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash, top: 84 } : { top: 0 }),
});

// Only a real start of the app jumps into the main list. Reloading the overview, or coming back to it,
// happens within the same browser session and stays where it is.
const SESSION = 'duook.started';
let started = sessionStorage.getItem(SESSION) !== null, instant = false;
sessionStorage.setItem(SESSION, '1');
router.beforeEach(to => {
  if (!session.ready && to.name !== 'login') return { name: 'login' };
  if (session.ready && to.name === 'login') return { name: 'lists' };
  // Opening the app lands in the main list (the chosen one, otherwise the one used last), with the overview one step back.
  const first = !started;
  started = true;
  if (first && to.name === 'lists' && settings.openLastList && mainList()) {
    instant = true;
    router.replace({ name: 'lists' }).then(() => router.push({ name: 'list', params: { id: mainList() } })).finally(() => { instant = false; });
    return false;
  }
});

// Signing out, or Mealie rejecting the token, sends the app back to the sign-in screen.
watch(() => session.token, token => { if (!token) router.replace({ name: 'login' }); });

/**
 * The back arrow of a page. It really goes back when the page above is the previous entry of the history,
 * so the system's back gesture and the arrow always agree; otherwise (opened by a link) it takes its place.
 */
export const goUp = (to: RouteLocationRaw) =>
  history.state?.back === router.resolve(to).fullPath ? router.back() : router.replace(to);

// --- page transitions ---------------------------------------------------------------------------
// The browser cross-fades a picture of the old page into the new one (View Transitions). Background,
// header and input bar look the same on both and so stand still; the new page's content also slides in
// from the side it comes from. Browsers without the feature switch pages at once.
// The slide starts together with the cross-fade and only ever touches the new page: moving anything
// before the old page is captured would make it jump. It is a transform only, because fading the content
// itself would switch off the blur behind its tiles.
const GLIDE = { duration: 300, easing: 'cubic-bezier(.2, .9, .25, 1)' }; // the cross-fade in styles/base.css uses the same

const depth = (route: RouteLocationNormalized) =>
  route.name === 'lists' ? 0 : route.name === 'add' ? (route.params.category ? 3 : 2) : route.name === 'listEdit' ? 4 : route.name === 'listIcon' ? 5 : route.name === 'login' ? -1 : 1;

let shown: (() => void) | undefined;
router.beforeResolve((to, from) => {
  const skip = animatedBySystem || instant || !from.name || to.path === from.path || !ms(1) || !document.startViewTransition;
  animatedBySystem = false;
  if (skip) return;
  const fromX = depth(to) < depth(from) ? -26 : 26;
  // wait until the old page is captured, then let the navigation go on; `shown` tells the browser the new page is there
  return new Promise<void>(captured => {
    const transition = document.startViewTransition(() => new Promise<void>(done => { shown = done; captured(); }));
    transition.ready.then(() => document.querySelector('main')?.animate([{ transform: `translateX(${fromX}px)` }, { transform: 'none' }], GLIDE), () => {});
  });
});
router.afterEach(() => nextTick(() => { shown?.(); shown = undefined; }));
router.onError(() => { shown?.(); shown = undefined; });
