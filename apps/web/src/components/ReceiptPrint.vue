<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'

interface SaleItem {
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
  createdAt: string
  customer: { name: string } | null
  user: { name: string }
  items: SaleItem[]
}

interface Settings {
  storeName: string | null
  storeAddress: string | null
  storePhone: string | null
  storeLogo: string | null
  receiptFooter: string | null
}

const props = defineProps<{ sale: Sale }>()

const settings = ref<Settings | null>(null)

const paymentLabel: Record<string, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'PIX',
  CREDITO: 'Cartao Credito',
  DEBITO: 'Cartao Debito',
  FIADO: 'Fiado',
}

async function loadSettings() {
  try {
    const response = await api.get<{ data: Settings }>('/settings')
    settings.value = response.data
  } catch {
    // usa defaults
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('pt-BR')
}

function print() {
  window.print()
}

onMounted(loadSettings)
</script>

<template>
  <div>
    <!-- Botao de impressao - nao aparece na impressao -->
    <div class="no-print flex gap-2 mb-4">
      <button
        @click="print"
        class="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-lg transition text-sm"
      >
        Imprimir Cupom
      </button>
    </div>

    <!-- Cupom de impressao -->
    <div id="receipt" class="receipt-paper bg-white text-black font-mono text-xs w-72 mx-auto p-4">
      <!-- Cabecalho -->
      <div class="text-center mb-3">
        <img
          v-if="settings?.storeLogo"
          :src="settings.storeLogo"
          alt="Logo"
          class="w-16 h-16 object-contain mx-auto mb-2"
        />
        <p class="font-bold text-sm">{{ settings?.storeName ?? 'PDV Visil' }}</p>
        <p v-if="settings?.storeAddress" class="text-gray-600">{{ settings.storeAddress }}</p>
        <p v-if="settings?.storePhone" class="text-gray-600">{{ settings.storePhone }}</p>
      </div>

      <div class="border-t border-dashed border-gray-400 my-2"></div>

      <!-- Info da venda -->
      <div class="mb-2 space-y-1">
        <div class="flex justify-between">
          <span class="text-gray-600">Data:</span>
          <span>{{ formatDate(sale.createdAt) }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Cliente:</span>
          <span>{{ sale.customer?.name ?? 'Avulso' }}</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Operador:</span>
          <span>{{ sale.user.name }}</span>
        </div>
      </div>

      <div class="border-t border-dashed border-gray-400 my-2"></div>

      <!-- Itens -->
      <div class="mb-2 space-y-1">
        <div
          v-for="(item, index) in sale.items"
          :key="index"
        >
          <p class="font-semibold">{{ item.product.name }}</p>
          <div class="flex justify-between text-gray-600">
            <span>{{ item.quantity }}x {{ formatCurrency(Number(item.unitPrice)) }}</span>
            <span class="text-black">{{ formatCurrency(Number(item.total)) }}</span>
          </div>
        </div>
      </div>

      <div class="border-t border-dashed border-gray-400 my-2"></div>

      <!-- Totais -->
      <div class="space-y-1 mb-2">
        <div v-if="Number(sale.discount) > 0" class="flex justify-between text-gray-600">
          <span>Desconto:</span>
          <span>- {{ formatCurrency(Number(sale.discount)) }}</span>
        </div>
        <div class="flex justify-between font-bold text-sm">
          <span>TOTAL:</span>
          <span>{{ formatCurrency(Number(sale.total)) }}</span>
        </div>
        <div class="flex justify-between text-gray-600">
          <span>Pagamento:</span>
          <span>{{ paymentLabel[sale.payment] ?? sale.payment }}</span>
        </div>
      </div>

      <div class="border-t border-dashed border-gray-400 my-2"></div>

      <!-- Rodape -->
      <p class="text-center text-gray-600 text-xs mt-2">
        {{ settings?.receiptFooter ?? 'Obrigado pela preferencia!' }}
      </p>
      <p class="text-center text-gray-500 text-xs mt-1">PDV Visil</p>
    </div>
  </div>
</template>

<style>
@media print {
  .no-print {
    display: none !important;
  }

  body * {
    visibility: hidden;
  }

  #receipt, #receipt * {
    visibility: visible;
  }

  #receipt {
    position: absolute;
    left: 0;
    top: 0;
    width: 80mm;
  }
}
</style>