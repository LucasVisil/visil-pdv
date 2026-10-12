<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'
import ReceiptPrint from '../components/ReceiptPrint.vue'

interface SaleItem {
  id: string
  product: { name: string }
  quantity: number
  unitPrice: number
  total: number
}

interface Sale {
  id: string
  total: number
  discount: number
  payment: string
  status: string
  createdAt: string
  customer: { name: string } | null
  user: { name: string }
  items: SaleItem[]
}

const sales = ref<Sale[]>([])
const loading = ref(false)
const error = ref('')
const selectedSale = ref<Sale | null>(null)
const showReceipt = ref<Sale | null>(null)

const paymentLabel: Record<string, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'PIX',
  CREDITO: 'Cartao Credito',
  DEBITO: 'Cartao Debito',
  FIADO: 'Fiado',
}

const statusLabel: Record<string, string> = {
  COMPLETED: 'Concluida',
  CANCELLED: 'Cancelada',
  FIADO: 'Fiado',
}

const statusColor: Record<string, string> = {
  COMPLETED: 'text-green-400',
  CANCELLED: 'text-red-400',
  FIADO: 'text-yellow-400',
}

const totalVendas = computed(() =>
  sales.value.filter(s => s.status !== 'CANCELLED').reduce((sum, s) => sum + Number(s.total), 0)
)

async function loadSales() {
  loading.value = true
  try {
    const response = await api.get<{ data: Sale[] }>('/sales')
    sales.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar vendas'
  } finally {
    loading.value = false
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('pt-BR')
}

onMounted(loadSales)
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Historico de Vendas</h2>
        <div class="bg-gray-900 border border-gray-800 rounded-xl px-4 py-2 text-sm">
          Total: <span class="text-green-400 font-bold">{{ formatCurrency(totalVendas) }}</span>
        </div>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else class="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
        <table class="w-full min-w-[760px]">
          <thead>
            <tr class="border-b border-gray-800 text-gray-400 text-sm">
              <th class="text-left px-4 py-3">Data</th>
              <th class="text-left px-4 py-3">Cliente</th>
              <th class="text-left px-4 py-3">Operador</th>
              <th class="text-left px-4 py-3">Pagamento</th>
              <th class="text-left px-4 py-3">Status</th>
              <th class="text-right px-4 py-3">Total</th>
              <th class="text-right px-4 py-3">Detalhes</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="sales.length === 0">
              <td colspan="7" class="text-center text-gray-500 py-8">Nenhuma venda registrada</td>
            </tr>
            <tr
              v-for="sale in sales"
              :key="sale.id"
              class="border-b border-gray-800 hover:bg-gray-800/50 transition"
            >
              <td class="px-4 py-3 text-sm text-gray-400">{{ formatDate(sale.createdAt) }}</td>
              <td class="px-4 py-3 text-sm">{{ sale.customer?.name ?? 'Avulso' }}</td>
              <td class="px-4 py-3 text-sm text-gray-400">{{ sale.user.name }}</td>
              <td class="px-4 py-3 text-sm">{{ paymentLabel[sale.payment] ?? sale.payment }}</td>
              <td class="px-4 py-3 text-sm">
                <span :class="statusColor[sale.status]">{{ statusLabel[sale.status] ?? sale.status }}</span>
              </td>
              <td class="px-4 py-3 text-right font-semibold">{{ formatCurrency(Number(sale.total)) }}</td>
              <td class="px-4 py-3 text-right">
                <button @click="selectedSale = sale" class="text-blue-400 hover:text-blue-300 text-sm">Ver</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modal detalhes da venda -->
      <div v-if="selectedSale" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-md border border-gray-800">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold">Detalhes da Venda</h3>
            <button @click="selectedSale = null" class="text-gray-400 hover:text-white">✕</button>
          </div>

          <div class="space-y-1 text-sm text-gray-400 mb-4">
            <p>Data: <span class="text-white">{{ formatDate(selectedSale.createdAt) }}</span></p>
            <p>Cliente: <span class="text-white">{{ selectedSale.customer?.name ?? 'Avulso' }}</span></p>
            <p>Operador: <span class="text-white">{{ selectedSale.user.name }}</span></p>
            <p>Pagamento: <span class="text-white">{{ paymentLabel[selectedSale.payment] }}</span></p>
            <p>Status: <span :class="statusColor[selectedSale.status]">{{ statusLabel[selectedSale.status] }}</span></p>
          </div>

          <div class="border-t border-gray-700 pt-3 mb-3">
            <p class="text-sm text-gray-400 mb-2">Itens:</p>
            <div v-for="item in selectedSale.items" :key="item.id" class="flex justify-between text-sm mb-1">
              <span class="text-gray-300">{{ item.product.name }} x{{ item.quantity }}</span>
              <span>{{ formatCurrency(Number(item.total)) }}</span>
            </div>
          </div>

          <div class="border-t border-gray-700 pt-3 mb-4">
            <div v-if="Number(selectedSale.discount) > 0" class="flex justify-between text-sm text-red-400 mb-1">
              <span>Desconto</span>
              <span>- {{ formatCurrency(Number(selectedSale.discount)) }}</span>
            </div>
            <div class="flex justify-between font-bold">
              <span>Total</span>
              <span class="text-green-400">{{ formatCurrency(Number(selectedSale.total)) }}</span>
            </div>
          </div>

          <button
            @click="showReceipt = selectedSale; selectedSale = null"
            class="w-full mb-2 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-lg transition text-sm"
          >
            Imprimir Cupom
          </button>

          <button
            @click="selectedSale = null"
            class="w-full bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition text-sm"
          >
            Fechar
          </button>
        </div>
      </div>

      <!-- Modal cupom -->
      <div v-if="showReceipt" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-sm border border-gray-800 max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold">Cupom de Venda</h3>
            <button @click="showReceipt = null" class="text-gray-400 hover:text-white">✕</button>
          </div>
          <ReceiptPrint :sale="showReceipt" />
        </div>
      </div>

    </div>
  </AppLayout>
</template>