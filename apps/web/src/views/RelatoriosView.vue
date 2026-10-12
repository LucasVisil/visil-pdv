<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Sale {
  id: string
  total: number
  discount: number
  payment: string
  status: string
  createdAt: string
  customer: { name: string } | null
  user: { name: string }
  items: { product: { name: string }; quantity: number; unitPrice: number; total: number }[]
}

interface Expense {
  id: string
  description: string
  amount: number
  dueDate: string
  isPaid: boolean
}

const sales = ref<Sale[]>([])
const expenses = ref<Expense[]>([])
const loading = ref(false)
const error = ref('')

const filters = ref({
  startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().substring(0, 10),
  endDate: new Date().toISOString().substring(0, 10),
})

const paymentLabel: Record<string, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'PIX',
  CREDITO: 'Credito',
  DEBITO: 'Debito',
  FIADO: 'Fiado',
}

async function loadData() {
  loading.value = true
  try {
    const [salesRes, expensesRes] = await Promise.all([
      api.get<{ data: Sale[] }>('/sales'),
      api.get<{ data: Expense[] }>('/expenses'),
    ])
    sales.value = salesRes.data
    expenses.value = expensesRes.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar dados'
  } finally {
    loading.value = false
  }
}

const filteredSales = () => {
  return sales.value.filter(s => {
    const date = new Date(s.createdAt)
    const start = new Date(filters.value.startDate)
    const end = new Date(filters.value.endDate)
    end.setHours(23, 59, 59)
    return date >= start && date <= end && s.status === 'COMPLETED'
  })
}

const totalVendas = () => filteredSales().reduce((sum, s) => sum + Number(s.total), 0)
const totalDespesas = () => expenses.value.filter(e => e.isPaid).reduce((sum, e) => sum + Number(e.amount), 0)
const lucro = () => totalVendas() - totalDespesas()

const vendasPorPagamento = () => {
  const result: Record<string, number> = {}
  filteredSales().forEach(s => {
    result[s.payment] = (result[s.payment] ?? 0) + Number(s.total)
  })
  return result
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR')
}

function exportCSV() {
  const rows = [
    ['Data', 'Cliente', 'Operador', 'Pagamento', 'Total'],
    ...filteredSales().map(s => [
      formatDate(s.createdAt),
      s.customer?.name ?? 'Avulso',
      s.user.name,
      paymentLabel[s.payment] ?? s.payment,
      Number(s.total).toFixed(2).replace('.', ','),
    ]),
  ]

  const csv = rows.map(r => r.join(';')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `relatorio-vendas-${filters.value.startDate}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

onMounted(loadData)
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Relatorios</h2>
        <button
          @click="exportCSV"
          class="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg transition text-sm"
        >
          Exportar CSV
        </button>
      </div>

      <!-- Filtros de data -->
      <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
        <div class="flex items-center gap-4">
          <div>
            <label class="text-xs text-gray-400 block mb-1">Data Inicio</label>
            <input
              v-model="filters.startDate"
              type="date"
              class="bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="text-xs text-gray-400 block mb-1">Data Fim</label>
            <input
              v-model="filters.endDate"
              type="date"
              class="bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <!-- Cards de resumo -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Total Vendas</p>
          <p class="text-xl font-bold text-green-400">{{ formatCurrency(totalVendas()) }}</p>
          <p class="text-xs text-gray-500 mt-1">{{ filteredSales().length }} vendas</p>
        </div>
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Total Despesas</p>
          <p class="text-xl font-bold text-red-400">{{ formatCurrency(totalDespesas()) }}</p>
        </div>
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Lucro Estimado</p>
          <p class="text-xl font-bold" :class="lucro() >= 0 ? 'text-green-400' : 'text-red-400'">
            {{ formatCurrency(lucro()) }}
          </p>
        </div>
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Ticket Medio</p>
          <p class="text-xl font-bold text-blue-400">
            {{ filteredSales().length > 0 ? formatCurrency(totalVendas() / filteredSales().length) : 'R$ 0,00' }}
          </p>
        </div>
      </div>

      <!-- Vendas por forma de pagamento -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <h3 class="text-sm font-semibold mb-3">Vendas por Pagamento</h3>
          <div class="space-y-2">
            <div
              v-for="(value, key) in vendasPorPagamento()"
              :key="key"
              class="flex justify-between items-center"
            >
              <span class="text-sm text-gray-400">{{ paymentLabel[key] ?? key }}</span>
              <span class="text-sm font-semibold text-white">{{ formatCurrency(value) }}</span>
            </div>
            <div v-if="Object.keys(vendasPorPagamento()).length === 0" class="text-gray-500 text-sm">
              Nenhuma venda no periodo
            </div>
          </div>
        </div>

        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <h3 class="text-sm font-semibold mb-3">Ultimas Vendas</h3>
          <div class="space-y-2">
            <div
              v-for="sale in filteredSales().slice(0, 5)"
              :key="sale.id"
              class="flex justify-between items-center text-sm"
            >
              <div>
                <p class="text-white">{{ sale.customer?.name ?? 'Avulso' }}</p>
                <p class="text-xs text-gray-500">{{ formatDate(sale.createdAt) }}</p>
              </div>
              <span class="text-green-400 font-semibold">{{ formatCurrency(Number(sale.total)) }}</span>
            </div>
            <div v-if="filteredSales().length === 0" class="text-gray-500 text-sm">
              Nenhuma venda no periodo
            </div>
          </div>
        </div>
      </div>

      <!-- Tabela completa -->
      <div class="bg-gray-900 rounded-xl border border-gray-800">
        <div class="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
          <h3 class="text-sm font-semibold">Todas as Vendas do Periodo</h3>
          <span class="text-xs text-gray-400">{{ filteredSales().length }} registros</span>
        </div>
        <div class="overflow-x-auto">
        <table class="w-full min-w-[560px]">
          <thead>
            <tr class="border-b border-gray-800 text-gray-400 text-sm">
              <th class="text-left px-4 py-3">Data</th>
              <th class="text-left px-4 py-3">Cliente</th>
              <th class="text-left px-4 py-3">Pagamento</th>
              <th class="text-right px-4 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredSales().length === 0">
              <td colspan="4" class="text-center text-gray-500 py-8">Nenhuma venda no periodo selecionado</td>
            </tr>
            <tr
              v-for="sale in filteredSales()"
              :key="sale.id"
              class="border-b border-gray-800 hover:bg-gray-800/50 transition text-sm"
            >
              <td class="px-4 py-3 text-gray-400">{{ formatDate(sale.createdAt) }}</td>
              <td class="px-4 py-3">{{ sale.customer?.name ?? 'Avulso' }}</td>
              <td class="px-4 py-3 text-gray-400">{{ paymentLabel[sale.payment] ?? sale.payment }}</td>
              <td class="px-4 py-3 text-right font-semibold text-green-400">{{ formatCurrency(Number(sale.total)) }}</td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>
    </div>
  </AppLayout>
</template>