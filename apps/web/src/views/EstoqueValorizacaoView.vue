<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Alert {
  productId: string
  name: string
  stock: number
  minStock: number
  status: string
}
interface WeeklyMovement {
  period: string
  entradas: number
  saidas: number
  perdas: number
  status: string
}
interface EstoqueData {
  alerts: Alert[]
  weeklyMovement: WeeklyMovement[]
}

const loading = ref(true)
const error = ref('')
const data = ref<EstoqueData | null>(null)

function statusBadgeClass(status: string) {
  switch (status) {
    case 'Repor Urgente':
    case 'Sem Estoque':
      return 'bg-red-500/10 text-red-400'
    case 'Atencao':
      return 'bg-yellow-500/10 text-yellow-400'
    case 'Renovado':
      return 'bg-blue-500/10 text-blue-400'
    case 'Estavel':
      return 'bg-green-500/10 text-green-400'
    default:
      return 'bg-gray-700 text-gray-400'
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get<{ data: EstoqueData }>('/analytics/estoque')
    data.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar dados de estoque'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <div class="flex flex-col gap-6">
      <h2 class="text-2xl font-semibold">Estoque e Valorizacao</h2>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-500 text-center py-10">Carregando dados de estoque...</div>

      <template v-else-if="data">
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 md:p-6">
          <div class="flex items-center gap-2 mb-4">
            <span class="text-xl">🚨</span>
            <h3 class="font-semibold text-lg">Alerta de Reposicao - Estoque Minimo Atingido</h3>
          </div>
          <div v-if="data.alerts.length === 0" class="text-gray-500 text-sm text-center py-6">
            Nenhum produto abaixo do estoque minimo. Tudo certo por aqui!
          </div>
          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[520px] text-sm">
              <thead>
                <tr class="text-left text-gray-500 border-b border-gray-800">
                  <th class="pb-2 font-medium">Produto</th>
                  <th class="pb-2 font-medium text-right">Estoque Atual</th>
                  <th class="pb-2 font-medium text-right">Estoque Minimo</th>
                  <th class="pb-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in data.alerts" :key="a.productId" class="border-b border-gray-800/50">
                  <td class="py-3">{{ a.name }}</td>
                  <td class="py-3 text-right text-red-400 font-semibold">{{ a.stock }} un</td>
                  <td class="py-3 text-right text-gray-400">{{ a.minStock }} un</td>
                  <td class="py-3 text-right">
                    <span :class="statusBadgeClass(a.status)" class="text-xs px-2 py-1 rounded-full">{{ a.status }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 md:p-6">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-xl">📅</span>
            <h3 class="font-semibold text-lg">Historico de Movimentacao do Estoque</h3>
          </div>
          <p class="text-xs text-gray-500 mb-4">Acompanhamento semanal do mes atual</p>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[560px] text-sm">
              <thead>
                <tr class="text-left text-gray-500 border-b border-gray-800">
                  <th class="pb-2 font-medium">Periodo</th>
                  <th class="pb-2 font-medium text-right">Entradas</th>
                  <th class="pb-2 font-medium text-right">Saidas</th>
                  <th class="pb-2 font-medium text-right">Perdas/Ajustes</th>
                  <th class="pb-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="w in data.weeklyMovement" :key="w.period" class="border-b border-gray-800/50">
                  <td class="py-3">{{ w.period }}</td>
                  <td class="py-3 text-right text-green-400">+{{ w.entradas }} un</td>
                  <td class="py-3 text-right text-red-400">-{{ w.saidas }} un</td>
                  <td class="py-3 text-right text-gray-400">-{{ w.perdas }} un</td>
                  <td class="py-3 text-right">
                    <span :class="statusBadgeClass(w.status)" class="text-xs px-2 py-1 rounded-full">{{ w.status }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="text-xs text-gray-600 mt-4">
            * O registro de movimentacao comecou a ser gravado a partir desta atualizacao do sistema.
            Semanas anteriores podem aparecer zeradas.
          </p>
        </div>
      </template>
    </div>
  </AppLayout>
</template>
