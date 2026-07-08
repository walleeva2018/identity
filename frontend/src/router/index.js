import { createRouter, createWebHistory } from 'vue-router';
import { useAdminStore } from '../stores/admin.js';

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/',         name: 'home',         component: () => import('../views/HomeView.vue') },
    { path: '/register', name: 'register',      component: () => import('../views/RegisterView.vue') },
    { path: '/verify',   name: 'verify',        component: () => import('../views/VerifyView.vue') },
    { path: '/admin',    name: 'admin',         component: () => import('../views/AdminView.vue'), meta: { admin: true } },
    { path: '/admin/fingerprint/:fpId', name: 'admin-detail', component: () => import('../views/AdminDetailView.vue'), meta: { admin: true } },
  ],
});

router.beforeEach((to) => {
  if (to.meta.admin) {
    const admin = useAdminStore();
    if (!admin.isAuthenticated) {
      // Store intended destination and redirect to admin login
      admin.pendingRoute = to.fullPath;
    }
  }
});

export default router;
