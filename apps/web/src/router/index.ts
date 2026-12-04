import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/maze' },
    { path: '/maze', name: 'maze', component: () => import('../views/MazeView.vue') },
    { path: '/watch', name: 'lobby', component: () => import('../views/LobbyView.vue') },
    { path: '/watch/:room', name: 'watch', component: () => import('../views/WatchView.vue') },
    { path: '/about', name: 'about', component: () => import('../views/AboutView.vue') },
  ],
})

export default router
