import { createRouter, createWebHistory } from 'vue-router'

export const SITE_NAME = 'Le labyrinthe des inventions'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/maze' },
    {
      path: '/maze',
      name: 'maze',
      component: () => import('../views/MazeView.vue'),
      meta: { title: 'Jouer' },
    },
    {
      path: '/watch',
      name: 'lobby',
      component: () => import('../views/LobbyView.vue'),
      meta: { title: 'Parties en direct' },
    },
    {
      path: '/watch/:room',
      name: 'watch',
      component: () => import('../views/WatchView.vue'),
      meta: { title: 'Spectateur' },
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
      meta: { title: 'À propos' },
    },
  ],
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : null
  document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME
})

export default router
