import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api } from '../services/api'

interface User {
  id: string
  name: string
  email: string
  role: string
}

interface Tenant {
  id: string
  name: string
  slug: string
  plan: string
}

const ADMIN_EMAIL = 'consultoriadolucas@gmail.com'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('pdv_token'))
  const user = ref<User | null>(JSON.parse(localStorage.getItem('pdv_user') ?? 'null'))
  const tenant = ref<Tenant | null>(JSON.parse(localStorage.getItem('pdv_tenant') ?? 'null'))

  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.email === ADMIN_EMAIL)

  async function login(email: string, password: string) {
    const response = await api.post<{ token: string; user: User; tenant: Tenant }>(
      '/auth/login',
      { email, password }
    )
    token.value = response.token
    user.value = response.user
    tenant.value = response.tenant
    localStorage.setItem('pdv_token', response.token)
    localStorage.setItem('pdv_user', JSON.stringify(response.user))
    localStorage.setItem('pdv_tenant', JSON.stringify(response.tenant))
  }

  async function register(data: {
    name: string
    email: string
    password: string
    tenantName: string
  }) {
    const response = await api.post<{ token: string; user: User; tenant: Tenant }>(
      '/auth/register',
      data
    )
    token.value = response.token
    user.value = response.user
    tenant.value = response.tenant
    localStorage.setItem('pdv_token', response.token)
    localStorage.setItem('pdv_user', JSON.stringify(response.user))
    localStorage.setItem('pdv_tenant', JSON.stringify(response.tenant))
  }

  function logout() {
    token.value = null
    user.value = null
    tenant.value = null
    localStorage.removeItem('pdv_token')
    localStorage.removeItem('pdv_user')
    localStorage.removeItem('pdv_tenant')
  }

  return { token, user, tenant, isAuthenticated, isAdmin, login, register, logout }
})