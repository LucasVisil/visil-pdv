<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface TopProduct {
  productId: string
  name: string
  quantity: number
  revenue: number
}
interface MostProfitable {
  productId: string
  name: string
  quantity: number
  profit: number
}
interface BestDay {
  date: string
  total: number
}
interface TopCustomer {
  customerId: string
  name: string
  total: number
}
interface GeralData {
  period: { start: string; end: string }
  top5Products: TopProduct[]
  mostProfitable: MostProfitable | null
  bestDay: BestDay | null
  topCustomer: TopCustomer | null
}

const loading = ref(true)
const error = ref('')
const data = ref<GeralData | null>(null)

function firstDayOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const startDate = ref(firstDayOfMonth())
const endDate = ref(today())

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}
function formatDate(value: string) {
  return new Date(value).toLocaleDateString('pt-BR')
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get<{ data: GeralData }>(
      `/analytics/geral?start=${startDate.value}&end=${endDate.value}`
    )
    data.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar indicadores'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 class="text-2xl font-semibold">Geral e Indicadores</h2>
        <div class="flex flex-wrap items-end gap-3">
          <div>
            <label class="text-xs text-gray-400 block mb-1">Data Inicio</label>
            <input v-model="startDate" type="date" class="bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label class="text-xs text-gray-400 block mb-1">Data Fim</label>
            <input v-model="endDate" type="date" class="bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none" />
          </div>
          <button @click="load" class="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            Aplicar
          </button>
        </div>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-500 text-center py-10">Carregando indicadores...</div>

      <template v-else-if="data">
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 md:p-6">
          <div class="flex items-center gap-2 mb-4">
            <span class="text-xl">🏆</span>
            <h3 class="font-semibold text-lg">Top 5 Produtos Mais Vendidos</h3>
            <span class="text-xs text-gray-500 ml-auto">Por volume de saida</span>
          </div>
          <div v-if="data.top5Products.length === 0" class="text-gray-500 text-sm text-center py-6">
            Nenhuma venda no periodo selecionado
          </div>
          <div v-else class="overflow-x-auto">
            <table class="w-full min-w-[480px] text-sm">
              <thead>
                <tr class="text-left text-gray-500 border-b border-gray-800">
                  <th class="pb-2 font-medium">Produto</th>
                  <th class="pb-2 font-medium text-right">Vendas</th>
                  <th class="pb-2 font-medium text-right">Faturamento</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in data.top5Products" :key="p.productId" class="border-b border-gray-800/50">
                  <td class="py-3">{{ p.name }}</td>
                  <td class="py-3 text-right">
                    <span class="bg-blue-500/10 text-blue-400 text-xs px-2 py-1 rounded-full">{{ p.quantity }} un</span>
                  </td>
                  <td class="py-3 text-right font-semibold text-green-400">{{ formatCurrency(p.revenue) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 border-l-4 border-l-green-500">
            <p class="text-xs text-gray-500 mb-1">Produto Mais Lucrativo</p>
            <p v-if="data.mostProfitable" class="font-semibold">{{ data.mostProfitable.name }}</p>
            <p v-if="data.mostProfitable" class="text-green-400 text-sm mt-1">
              Lucro: {{ formatCurrency(data.mostProfitable.profit) }} ({{ data.mostProfitable.quantity }} un)
            </p>
            <p v-else class="text-gray-500 text-sm">Sem dados no periodo</p>
          </div>

          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 border-l-4 border-l-blue-500">
            <p class="text-xs text-gray-500 mb-1">Dia com Maior Faturamento</p>
            <p v-if="data.bestDay" class="font-semibold">{{ formatDate(data.bestDay.date) }}</p>
            <p v-if="data.bestDay" class="text-blue-400 text-sm mt-1">{{ formatCurrency(data.bestDay.total) }}</p>
            <p v-else class="text-gray-500 text-sm">Sem dados no periodo</p>
          </div>

          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 border-l-4 border-l-purple-500">
            <p class="text-xs text-gray-500 mb-1">Maior Comprador (Cliente VIP)</p>
            <p v-if="data.topCustomer" class="font-semibold">{{ data.topCustomer.name }}</p>
            <p v-if="data.topCustomer" class="text-purple-400 text-sm mt-1">{{ formatCurrency(data.topCustomer.total) }}</p>
            <p v-else class="text-gray-500 text-sm">Sem dados no periodo</p>
          </div>
        </div>
      </template>
    </div>
  </AppLayout>
</template>
