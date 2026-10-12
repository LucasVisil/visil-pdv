<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface HoleriteData {
  month: number
  year: number
  salesCount?: number
  grossRevenue: number
  cmv: number
  fees: number
  taxes: number
  netRevenue: number
  cashBalance: number
  stockValueCost: number
  stockValueSale: number
  cardPixFeeRate?: number
  simplesNacionalRate?: number
  closed: boolean
  closedAt: string | null
}
interface Settings {
  storeName?: string | null
  storeAddress?: string | null
}

const now = new Date()
const month = ref(now.getMonth() + 1)
const year = ref(now.getFullYear())

const loading = ref(true)
const closingMonth = ref(false)
const error = ref('')
const data = ref<HoleriteData | null>(null)
const settings = ref<Settings | null>(null)

const monthNames = [
  'Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]
const competencia = computed(() => `${String(month.value).padStart(2, '0')}/${year.value}`)

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function changeMonth(delta: number) {
  let m = month.value + delta
  let y = year.value
  if (m < 1) { m = 12; y-- }
  if (m > 12) { m = 1; y++ }
  month.value = m
  year.value = y
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get<{ data: HoleriteData }>(
      `/analytics/holerite?month=${month.value}&year=${year.value}`
    )
    data.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar holerite'
  } finally {
    loading.value = false
  }
}

async function loadSettings() {
  try {
    const response = await api.get<{ data: Settings }>('/settings')
    settings.value = response.data
  } catch {
    settings.value = null
  }
}

async function closeMonth() {
  if (!data.value || data.value.closed) return
  const confirmed = window.confirm(
    `Fechar o mes ${competencia.value}? Depois de fechado, os valores ficam travados e nao mudam mais, mesmo que o estoque ou vendas sejam alterados depois.`
  )
  if (!confirmed) return

  closingMonth.value = true
  error.value = ''
  try {
    await api.post('/analytics/holerite/close', { month: month.value, year: year.value })
    await load()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao fechar o mes'
  } finally {
    closingMonth.value = false
  }
}

function printDocument() {
  window.print()
}

watch([month, year], load)

onMounted(async () => {
  await Promise.all([load(), loadSettings()])
})
</script>

<template>
  <AppLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 class="text-2xl font-semibold">Holerite Mensal</h2>
        <div class="flex items-center gap-2">
          <button @click="changeMonth(-1)" class="bg-gray-800 hover:bg-gray-700 text-white w-8 h-8 rounded-lg">‹</button>
          <span class="text-sm font-medium w-36 text-center">{{ monthNames[month - 1] }} / {{ year }}</span>
          <button @click="changeMonth(1)" class="bg-gray-800 hover:bg-gray-700 text-white w-8 h-8 rounded-lg">›</button>
        </div>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-500 text-center py-10">Carregando holerite...</div>

      <template v-else-if="data">
        <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div class="bg-gray-900 border border-gray-800 border-l-4 border-l-green-500 rounded-xl p-4">
            <p class="text-xs text-gray-500">Faturamento Montante</p>
            <p class="text-lg font-bold mt-1">{{ formatCurrency(data.grossRevenue) }}</p>
          </div>
          <div class="bg-gray-900 border border-gray-800 border-l-4 border-l-blue-500 rounded-xl p-4">
            <p class="text-xs text-gray-500">Faturamento Liquido</p>
            <p class="text-lg font-bold mt-1">{{ formatCurrency(data.netRevenue) }}</p>
          </div>
          <div class="bg-gray-900 border border-gray-800 border-l-4 border-l-cyan-500 rounded-xl p-4">
            <p class="text-xs text-gray-500">Saldo de Caixa</p>
            <p class="text-lg font-bold mt-1">{{ formatCurrency(data.cashBalance) }}</p>
          </div>
          <div class="bg-gray-900 border border-gray-800 border-l-4 border-l-purple-500 rounded-xl p-4">
            <p class="text-xs text-gray-500">Valor Bruto Loja</p>
            <p class="text-lg font-bold mt-1">{{ formatCurrency(data.stockValueCost) }}</p>
          </div>
          <div class="bg-gray-900 border border-gray-800 border-l-4 border-l-pink-500 rounded-xl p-4">
            <p class="text-xs text-gray-500">Valor Previsivel Loja</p>
            <p class="text-lg font-bold mt-1">{{ formatCurrency(data.stockValueSale) }}</p>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div v-if="data.closed" class="bg-green-500/10 text-green-400 text-sm px-3 py-2 rounded-lg">
            ✅ Mes fechado{{ data.closedAt ? ` em ${new Date(data.closedAt).toLocaleDateString('pt-BR')}` : '' }}
          </div>
          <div v-else class="bg-yellow-500/10 text-yellow-400 text-sm px-3 py-2 rounded-lg">
            ⏳ Previa — ainda nao fechado
          </div>
          <div class="flex gap-2">
            <button @click="printDocument" class="bg-gray-800 hover:bg-gray-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
              🖨️ Imprimir Documento
            </button>
            <button
              v-if="!data.closed"
              @click="closeMonth"
              :disabled="closingMonth"
              class="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              {{ closingMonth ? 'Fechando...' : 'Fechar Mes' }}
            </button>
          </div>
        </div>

        <div id="holerite-print" class="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-2xl mx-auto w-full font-mono text-sm">
          <div class="flex items-start justify-between border-b border-dashed border-gray-700 pb-3 mb-3">
            <div>
              <p class="font-bold text-base">{{ settings?.storeName || 'PDV Visil' }}</p>
              <p v-if="settings?.storeAddress" class="text-gray-500 text-xs mt-1">{{ settings.storeAddress }}</p>
            </div>
            <div class="text-right">
              <p class="font-bold">HOLERITE DE FATURAMENTO</p>
              <p class="text-gray-500 text-xs mt-1">Competencia: {{ competencia }}</p>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full min-w-[520px] text-xs mb-3">
              <thead>
                <tr class="text-gray-500 text-left border-b border-gray-800">
                  <th class="pb-2">Descricao</th>
                  <th class="pb-2 text-right">Vencimentos (+)</th>
                  <th class="pb-2 text-right">Descontos (-)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-gray-800/50">
                  <td class="py-2">Faturamento Bruto de Vendas ({{ data.salesCount ?? '-' }} vendas)</td>
                  <td class="py-2 text-right text-green-400">{{ formatCurrency(data.grossRevenue) }}</td>
                  <td class="py-2 text-right">-</td>
                </tr>
                <tr class="border-b border-gray-800/50">
                  <td class="py-2">Custo de Mercadoria Vendida (CMV)</td>
                  <td class="py-2 text-right">-</td>
                  <td class="py-2 text-right text-red-400">{{ formatCurrency(data.cmv) }}</td>
                </tr>
                <tr class="border-b border-gray-800/50">
                  <td class="py-2">Taxas de Intermediacao Financeira (PIX/Cartao{{ data.cardPixFeeRate ? ' ' + data.cardPixFeeRate + '%' : '' }})</td>
                  <td class="py-2 text-right">-</td>
                  <td class="py-2 text-right text-red-400">{{ formatCurrency(data.fees) }}</td>
                </tr>
                <tr>
                  <td class="py-2">Provisao de Impostos (Simples{{ data.simplesNacionalRate ? ' ' + data.simplesNacionalRate + '%' : '' }})</td>
                  <td class="py-2 text-right">-</td>
                  <td class="py-2 text-right text-red-400">{{ formatCurrency(data.taxes) }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="border-t border-dashed border-gray-700 pt-3 flex justify-between text-xs text-gray-400">
            <span>Total Vencimentos: {{ formatCurrency(data.grossRevenue) }}</span>
            <span>Total Descontos: {{ formatCurrency(data.cmv + data.fees + data.taxes) }}</span>
          </div>

          <div class="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mt-4 flex items-center justify-between">
            <span class="font-semibold">💰 Valor Faturamento Liquido do Mes:</span>
            <span class="text-green-400 font-bold text-lg">{{ formatCurrency(data.netRevenue) }}</span>
          </div>
        </div>
      </template>
    </div>

    <Teleport to="head">
      <style>
        @media print {
          body * { visibility: hidden; }
          #holerite-print, #holerite-print * { visibility: visible; }
          #holerite-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            border: none !important;
          }
          #holerite-print .text-green-400,
          #holerite-print .text-red-400,
          #holerite-print .text-gray-400,
          #holerite-print .text-gray-500 {
            color: black !important;
          }
        }
      </style>
    </Teleport>
  </AppLayout>
</template>
