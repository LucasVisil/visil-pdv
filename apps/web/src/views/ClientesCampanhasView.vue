<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Birthday {
  customerId: string
  name: string
  phone: string | null
  birthDate: string
  suggestion: string
}
interface Promotion {
  productId: string
  name: string
  cost: number
  originalPrice: number
  soldLast30Days: number
  promoPrice: number
  margin: number
}
interface ClientesData {
  birthdays: Birthday[]
  promotions: Promotion[]
}

const loading = ref(true)
const error = ref('')
const data = ref<ClientesData | null>(null)

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}
function formatDate(value: string) {
  const d = new Date(value)
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}
function whatsappLink(phone: string | null, name: string) {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  const number = digits.length <= 11 ? `55${digits}` : digits
  const message = encodeURIComponent(
    `Oi ${name}! Passando pra desejar um feliz aniversario e deixar um cupom de 15% de desconto pra voce usar esse mes. 🎉`
  )
  return `https://wa.me/${number}?text=${message}`
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await api.get<{ data: ClientesData }>('/analytics/clientes')
    data.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar dados de clientes'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <div class="flex flex-col gap-6">
      <h2 class="text-2xl font-semibold">Clientes e Campanhas</h2>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-500 text-center py-10">Carregando...</div>

      <template v-else-if="data">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 md:p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="text-xl">🎂</span>
              <h3 class="font-semibold text-lg">Aniversariantes do Mes</h3>
              <span class="ml-auto bg-green-500/10 text-green-400 text-xs px-2 py-1 rounded-full">Fidelizacao</span>
            </div>
            <div v-if="data.birthdays.length === 0" class="text-gray-500 text-sm text-center py-6">
              Nenhum aniversariante este mes
            </div>
            <div v-else class="space-y-3">
              <div v-for="b in data.birthdays" :key="b.customerId" class="flex items-center justify-between bg-gray-800 rounded-lg p-3 gap-3">
                <div class="min-w-0">
                  <p class="font-medium text-sm truncate">{{ b.name }}</p>
                  <p class="text-xs text-gray-500 mt-1">{{ formatDate(b.birthDate) }} — {{ b.suggestion }}</p>
                </div>
                <a
                  v-if="whatsappLink(b.phone, b.name)"
                  :href="whatsappLink(b.phone, b.name)!"
                  target="_blank"
                  rel="noopener"
                  class="bg-green-600 hover:bg-green-700 text-white text-xs font-medium px-3 py-2 rounded-lg transition whitespace-nowrap"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 md:p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="text-xl">🔥</span>
              <h3 class="font-semibold text-lg">Sugestao de Campanhas e Promocoes</h3>
              <span class="ml-auto bg-orange-500/10 text-orange-400 text-xs px-2 py-1 rounded-full">Baixa Saida</span>
            </div>
            <p class="text-xs text-gray-500 mb-4">
              Produtos com baixo giro nos ultimos 30 dias, com preco promocional acima do custo
            </p>
            <div v-if="data.promotions.length === 0" class="text-gray-500 text-sm text-center py-6">
              Sem produtos de baixo giro no momento
            </div>
            <div v-else class="overflow-x-auto">
              <table class="w-full min-w-[420px] text-sm">
                <thead>
                  <tr class="text-left text-gray-500 border-b border-gray-800">
                    <th class="pb-2 font-medium">Produto</th>
                    <th class="pb-2 font-medium text-right">Original</th>
                    <th class="pb-2 font-medium text-right">Promo</th>
                    <th class="pb-2 font-medium text-right">Margem</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in data.promotions" :key="p.productId" class="border-b border-gray-800/50">
                    <td class="py-3">{{ p.name }}</td>
                    <td class="py-3 text-right text-gray-500 line-through">{{ formatCurrency(p.originalPrice) }}</td>
                    <td class="py-3 text-right text-green-400 font-semibold">{{ formatCurrency(p.promoPrice) }}</td>
                    <td class="py-3 text-right">
                      <span class="bg-orange-500/10 text-orange-400 text-xs px-2 py-1 rounded-full">{{ p.margin }}%</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </template>
    </div>
  </AppLayout>
</template>
