import { createRouter, createWebHistory } from 'vue-router'

// Lazy-load các view để giảm bundle ban đầu
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'upload', component: () => import('@/views/UploadView.vue') },
    {
      path: '/editor/:id',
      name: 'editor',
      component: () => import('@/views/EditorView.vue'),
      props: true,
    },
    { path: '/settings', name: 'settings', component: () => import('@/views/SettingsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
