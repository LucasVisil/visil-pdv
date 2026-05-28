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

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('pdv_token'))
  const user = ref<User | null>(null)
  const tenant = ref<Tenant | null>(null)

  const isAuthenticated = computed(() => !!token.value)

  async function login(email: string, password: string) {
    const response = await api.post<{ token: string; user: User; tenant: Tenant }>(
      '/auth/login',
      { email, password }
    )
    token.value = response.token
    user.value = response.user
    tenant.value = response.tenant
    localStorage.setItem('pdv_token', response.token)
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
  }

  function logout() {
    token.value = null
    user.value = null
    tenant.value = null
    localStorage.removeItem('pdv_token')
  }

  return { token, user, tenant, isAuthenticated, login, register, logout }
})