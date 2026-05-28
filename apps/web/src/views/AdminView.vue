<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../services/api'
import { useRouter } from 'vue-router'

const router = useRouter()

interface Tenant {
  id: string
  name: string
  slug: string
  plan: string
  isActive: boolean
  status: string
  inadimplenciaFase: number
  inadimplenciaAt: string | null
  createdAt: string
  users: { id: string; name: string; email: string; role: string }[]
  _count: { products: number; customers: number; sales: number }
}

interface Summary {
  totalTenants: number
  activeTenants: number
  pendingTenants: number
  inactiveTenants: number
  totalSales: number
  totalUsers: number
  inadimplentes: number
  tenantsByPlan: { plan: string; _count: number }[]
}

const tenants = ref<Tenant[]>([])
const summary = ref<Summary | null>(null)
const loading = ref(false)
const error = ref('')
const filter = ref<'ALL' | 'PENDING' | 'ACTIVE' | 'BLOCKED'>('ALL')

const statusLabel: Record<string, string> = {
  PENDING: 'Pendente',
  ACTIVE: 'Ativa',
  BLOCKED: 'Bloqueada',
}

const statusColor: Record<string, string> = {
  PENDING: 'bg-yellow-500/20 text-yellow-400',
  ACTIVE: 'bg-green-500/20 text-green-400',
  BLOCKED: 'bg-red-500/20 text-red-400',
}

const inadimplenciaLabel: Record<number, string> = {
  0: 'Regular',
  1: 'Fase 1 - Notificado',
  2: 'Fase 2 - Plano Reduzido',
  3: 'Fase 3 - Bloqueado',
}

const inadimplenciaColor: Record<number, string> = {
  0: 'text-green-400',
  1: 'text-yellow-400',
  2: 'text-orange-400',
  3: 'text-red-400',
}

const filteredTenants = computed(() => {
  if (filter.value === 'ALL') return tenants.value
  return tenants.value.filter(t => t.status === filter.value)
})

async function loadData() {
  loading.value = true
  try {
    const [tenantsRes, summaryRes] = await Promise.all([
      api.get<{ data: Tenant[] }>('/admin/tenants'),
      api.get<{ data: Summary }>('/admin/summary'),
    ])
    tenants.value = tenantsRes.data
    summary.value = summaryRes.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Acesso negado'
    if (error.value === 'Acesso negado') router.push('/dashboard')
  } finally {
    loading.value = false
  }
}

async function approveTenant(id: string) {
  try {
    await api.patch(`/admin/tenants/${id}/approve`, {})
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao aprovar'
  }
}

async function rejectTenant(id: string) {
  try {
    await api.patch(`/admin/tenants/${id}/reject`, {})
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao rejeitar'
  }
}

async function toggleTenant(id: string) {
  try {
    await api.patch(`/admin/tenants/${id}/toggle`, {})
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao alterar status'
  }
}

async function changePlan(id: string, plan: string) {
  try {
    await api.patch(`/admin/tenants/${id}/plan`, { plan })
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao alterar plano'
  }
}

async function avancarInadimplencia(id: string) {
  if (!confirm('Confirma avançar a fase de inadimplência?')) return
  try {
    await api.patch(`/admin/tenants/${id}/inadimplencia`, {})
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao avancar inadimplencia'
  }
}

async function regularizar(id: string) {
  try {
    await api.patch(`/admin/tenants/${id}/regularizar`, {})
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao regularizar'
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR')
}

onMounted(loadData)
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white">
    <header class="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <img src="/logo.png" alt="PDV Visil" class="w-8 h-8 rounded-lg" />
        <div>
          <span class="text-xl font-bold">PDV Visil</span>
          <span class="ml-2 text-xs bg-purple-600 text-white px-2 py-0.5 rounded-full">Admin</span>
        </div>
      </div>
      <button @click="router.push('/dashboard')" class="text-sm text-gray-400 hover:text-white transition">
        Voltar ao PDV
      </button>
    </header>

    <main class="p-6">
      <h2 class="text-2xl font-semibold mb-6">Painel Administrativo</h2>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else>
        <!-- Cards de resumo -->
        <div v-if="summary" class="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <p class="text-xs text-gray-400 mb-1">Total</p>
            <p class="text-2xl font-bold text-white">{{ summary.totalTenants }}</p>
          </div>
          <div class="bg-gray-900 border border-yellow-800 rounded-xl p-4 cursor-pointer" @click="filter = 'PENDING'">
            <p class="text-xs text-gray-400 mb-1">Pendentes</p>
            <p class="text-2xl font-bold text-yellow-400">{{ summary.pendingTenants }}</p>
          </div>
          <div class="bg-gray-900 border border-green-800 rounded-xl p-4 cursor-pointer" @click="filter = 'ACTIVE'">
            <p class="text-xs text-gray-400 mb-1">Ativas</p>
            <p class="text-2xl font-bold text-green-400">{{ summary.activeTenants }}</p>
          </div>
          <div class="bg-gray-900 border border-red-800 rounded-xl p-4 cursor-pointer" @click="filter = 'BLOCKED'">
            <p class="text-xs text-gray-400 mb-1">Bloqueadas</p>
            <p class="text-2xl font-bold text-red-400">{{ summary.inactiveTenants }}</p>
          </div>
          <div class="bg-gray-900 border border-orange-800 rounded-xl p-4">
            <p class="text-xs text-gray-400 mb-1">Inadimplentes</p>
            <p class="text-2xl font-bold text-orange-400">{{ summary.inadimplentes }}</p>
          </div>
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <p class="text-xs text-gray-400 mb-1">Vendas</p>
            <p class="text-2xl font-bold text-blue-400">{{ summary.totalSales }}</p>
          </div>
        </div>

        <!-- Filtros -->
        <div class="flex gap-2 mb-4">
          <button
            v-for="f in ['ALL', 'PENDING', 'ACTIVE', 'BLOCKED']"
            :key="f"
            @click="filter = f as any"
            :class="filter === f ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'"
            class="px-4 py-2 rounded-lg text-sm transition"
          >
            {{ f === 'ALL' ? 'Todas' : statusLabel[f] }}
          </button>
        </div>

        <!-- Tabela -->
        <div class="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="border-b border-gray-800 text-gray-400 text-sm">
                <th class="text-left px-4 py-3">Loja</th>
                <th class="text-left px-4 py-3">Dono</th>
                <th class="text-left px-4 py-3">Plano</th>
                <th class="text-center px-4 py-3">Vendas</th>
                <th class="text-left px-4 py-3">Cadastro</th>
                <th class="text-center px-4 py-3">Status</th>
                <th class="text-left px-4 py-3">Inadimplencia</th>
                <th class="text-right px-4 py-3">Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="filteredTenants.length === 0">
                <td colspan="8" class="text-center text-gray-500 py-8">Nenhuma loja encontrada</td>
              </tr>
              <tr
                v-for="tenant in filteredTenants"
                :key="tenant.id"
                class="border-b border-gray-800 hover:bg-gray-800/50 transition"
              >
                <td class="px-4 py-3">
                  <p class="font-medium">{{ tenant.name }}</p>
                  <p class="text-xs text-gray-500">{{ tenant.slug }}</p>
                </td>
                <td class="px-4 py-3 text-sm text-gray-400">
                  {{ tenant.users.find(u => u.role === 'OWNER')?.name ?? '-' }}
                </td>
                <td class="px-4 py-3">
                  <select
                    :value="tenant.plan"
                    @change="changePlan(tenant.id, ($event.target as HTMLSelectElement).value)"
                    class="bg-gray-800 text-sm rounded px-2 py-1 outline-none"
                  >
                    <option value="ESSENCIAL">Essencial</option>
                    <option value="COMERCIO_LOCAL">Comercio Local</option>
                    <option value="PARCEIRO_VISIL">Parceiro Visil</option>
                  </select>
                </td>
                <td class="px-4 py-3 text-center text-sm">{{ tenant._count.sales }}</td>
                <td class="px-4 py-3 text-sm text-gray-400">{{ formatDate(tenant.createdAt) }}</td>
                <td class="px-4 py-3 text-center">
                  <span :class="statusColor[tenant.status]" class="text-xs font-medium px-2 py-1 rounded-full">
                    {{ statusLabel[tenant.status] }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span :class="inadimplenciaColor[tenant.inadimplenciaFase ?? 0]" class="text-xs font-medium">
                    {{ inadimplenciaLabel[tenant.inadimplenciaFase ?? 0] }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right">
                  <div class="flex items-center justify-end gap-2 flex-wrap">
                    <template v-if="tenant.status === 'PENDING'">
                      <button @click="approveTenant(tenant.id)" class="text-green-400 hover:text-green-300 text-xs">Aprovar</button>
                      <button @click="rejectTenant(tenant.id)" class="text-red-400 hover:text-red-300 text-xs">Rejeitar</button>
                    </template>
                    <template v-else>
                      <button
                        v-if="(tenant.inadimplenciaFase ?? 0) < 3"
                        @click="avancarInadimplencia(tenant.id)"
                        class="text-orange-400 hover:text-orange-300 text-xs"
                      >
                        Inadimplencia
                      </button>
                      <button
                        v-if="(tenant.inadimplenciaFase ?? 0) > 0"
                        @click="regularizar(tenant.id)"
                        class="text-green-400 hover:text-green-300 text-xs"
                      >
                        Regularizar
                      </button>
                      <button
                        @click="toggleTenant(tenant.id)"
                        :class="tenant.isActive ? 'text-red-400 hover:text-red-300' : 'text-green-400 hover:text-green-300'"
                        class="text-xs transition"
                      >
                        {{ tenant.isActive ? 'Bloquear' : 'Ativar' }}
                      </button>
                    </template>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</template>