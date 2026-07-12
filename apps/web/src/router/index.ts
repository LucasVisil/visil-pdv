import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/auth/callback',
      name: 'auth-callback',
      component: () => import('../views/AuthCallbackView.vue'),
    },
    {
      path: '/onboarding',
      name: 'onboarding',
      component: () => import('../views/OnboardingView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('../views/DashboardMainView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/products',
      name: 'products',
      component: () => import('../views/ProductsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/customers',
      name: 'customers',
      component: () => import('../views/CustomersView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/pdv',
      name: 'pdv',
      component: () => import('../views/PdvView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/sales',
      name: 'sales',
      component: () => import('../views/SalesView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/fiado',
      name: 'fiado',
      component: () => import('../views/FiadoView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/financeiro',
      name: 'financeiro',
      component: () => import('../views/FinanceiroView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/relatorios',
      name: 'relatorios',
      component: () => import('../views/RelatoriosView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/analytics/geral',
      name: 'analytics-geral',
      component: () => import('../views/GeralIndicadoresView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/analytics/estoque',
      name: 'analytics-estoque',
      component: () => import('../views/EstoqueValorizacaoView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/analytics/clientes',
      name: 'analytics-clientes',
      component: () => import('../views/ClientesCampanhasView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/analytics/holerite',
      name: 'analytics-holerite',
      component: () => import('../views/HoleriteView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../views/SettingsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
      meta: { requiresAuth: true },
    },
  ],
})

router.beforeEach((to) => {
  const token = localStorage.getItem('pdv_token')
  if (to.meta.requiresAuth && !token) {
    return { name: 'login' }
  }
})

export default router
