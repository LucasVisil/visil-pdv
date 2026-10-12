<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../services/api'
import { db } from '../db'
import { syncFromServer, syncPendingSales } from '../services/sync'
import { useAuthStore } from '../stores/auth'
import AppLayout from '../layouts/AppLayout.vue'
import ReceiptPrint from '../components/ReceiptPrint.vue'

interface Product {
  id: string
  name: string
  ean: string | null
  salePrice: number
  stock: number
}

interface Customer {
  id: string
  name: string
  phone: string | null
}

interface CartItem {
  productId: string
  name: string
  quantity: number
  unitPrice: number
}

const auth = useAuthStore()

const products = ref<Product[]>([])
const customers = ref<Customer[]>([])
const search = ref('')
const selectedCustomer = ref<Customer | null>(null)
const cart = ref<CartItem[]>([])
const payment = ref('DINHEIRO')
const discount = ref(0)
const showCheckout = ref(false)
const showReceipt = ref(false)
const lastSale = ref<any>(null)
const error = ref('')
const checkoutError = ref('')
const isOnline = ref(navigator.onLine)

const paymentOptions = [
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'PIX', label: 'PIX' },
  { value: 'CREDITO', label: 'Cartao Credito' },
  { value: 'DEBITO', label: 'Cartao Debito' },
  { value: 'FIADO', label: 'Fiado' },
]

const filteredProducts = computed(() => {
  if (!search.value) return products.value
  const q = search.value.toLowerCase()
  return products.value.filter(
    (p) => p.name.toLowerCase().includes(q) || p.ean?.includes(q)
  )
})

const cartTotal = computed(() =>
  cart.value.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
)

const finalTotal = computed(() => cartTotal.value - discount.value)

function addToCart(product: Product) {
  const existing = cart.value.find((i) => i.productId === product.id)
  if (existing) {
    if (existing.quantity >= product.stock) {
      error.value = `Estoque insuficiente para ${product.name}`
      return
    }
    existing.quantity++
  } else {
    cart.value.push({
      productId: product.id,
      name: product.name,
      quantity: 1,
      unitPrice: Number(product.salePrice),
    })
  }
  error.value = ''
  search.value = ''
}

function removeFromCart(productId: string) {
  cart.value = cart.value.filter((i) => i.productId !== productId)
}

function changeQuantity(productId: string, delta: number) {
  const item = cart.value.find((i) => i.productId === productId)
  if (!item) return
  item.quantity += delta
  if (item.quantity <= 0) removeFromCart(productId)
}

async function loadProducts() {
  try {
    if (isOnline.value) {
      const response = await api.get<{ data: Product[] }>('/products')
      products.value = response.data
    } else {
      const local = await db.products.toArray()
      products.value = local as any
    }
  } catch {
    const local = await db.products.toArray()
    products.value = local as any
  }
}

async function loadCustomers() {
  try {
    if (isOnline.value) {
      const response = await api.get<{ data: Customer[] }>('/customers')
      customers.value = response.data
    } else {
      const local = await db.customers.toArray()
      customers.value = local as any
    }
  } catch {
    const local = await db.customers.toArray()
    customers.value = local as any
  }
}

function openCheckout() {
  if (cart.value.length === 0) {
    error.value = 'Adicione pelo menos um produto'
    return
  }
  checkoutError.value = ''
  showCheckout.value = true
}

async function finalizeSale() {
  checkoutError.value = ''
  if (cart.value.length === 0) {
    checkoutError.value = 'Adicione pelo menos um produto'
    return
  }
  if (payment.value === 'FIADO' && !selectedCustomer.value) {
    checkoutError.value = 'Selecione um cliente para venda fiado'
    return
  }

  try {
    if (isOnline.value) {
      const response = await api.post<{ data: any }>('/sales', {
        customerId: selectedCustomer.value?.id,
        payment: payment.value,
        discount: discount.value,
        items: cart.value.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      })
      lastSale.value = response.data
    } else {
      const tempId = `offline-${Date.now()}`
      const createdAt = new Date().toISOString()
      await db.pendingSales.add({
        tempId,
        tenantId: '',
        customerId: selectedCustomer.value?.id ?? null,
        payment: payment.value,
        discount: discount.value,
        total: finalTotal.value,
        items: cart.value.map(i => ({
          productId: i.productId,
          name: i.name,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          total: i.unitPrice * i.quantity,
        })),
        createdAt,
        synced: false,
      })
      lastSale.value = {
        id: tempId,
        total: finalTotal.value,
        discount: discount.value,
        payment: payment.value,
        createdAt,
        customer: selectedCustomer.value ? { name: selectedCustomer.value.name } : null,
        user: { name: auth.user?.name ?? 'Operador' },
        items: cart.value.map(i => ({
          product: { name: i.name },
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          total: i.unitPrice * i.quantity,
        })),
        offline: true,
      }
    }

    showCheckout.value = false
    showReceipt.value = true
    cart.value = []
    discount.value = 0
    selectedCustomer.value = null
    payment.value = 'DINHEIRO'
    if (isOnline.value) await loadProducts()
  } catch (e: unknown) {
    checkoutError.value = e instanceof Error ? e.message : 'Erro ao finalizar venda'
  }
}

function closeReceipt() {
  showReceipt.value = false
  lastSale.value = null
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

onMounted(async () => {
  window.addEventListener('online', async () => {
    isOnline.value = true
    await syncFromServer()
    await syncPendingSales()
    await loadProducts()
    await loadCustomers()
  })
  window.addEventListener('offline', () => {
    isOnline.value = false
  })

  if (isOnline.value) {
    await syncFromServer()
  }
  await loadProducts()
  await loadCustomers()
})
</script>

<template>
  <AppLayout>
    <div class="flex flex-col lg:flex-row gap-4 lg:gap-6 lg:h-[calc(100vh-130px)]">

      <div class="flex-1 min-w-0 flex flex-col gap-4">
        <div class="flex items-center justify-between">
          <h2 class="text-2xl font-semibold">PDV</h2>
          <div class="flex items-center gap-2">
            <div :class="isOnline ? 'bg-green-500' : 'bg-red-500'" class="w-2 h-2 rounded-full"></div>
            <span class="text-xs text-gray-400">{{ isOnline ? 'Online' : 'Offline - vendas salvas localmente' }}</span>
          </div>
        </div>

        <input
          v-model="search"
          type="text"
          placeholder="Buscar produto por nome ou EAN..."
          class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[40vh] lg:max-h-none overflow-y-auto lg:flex-1">
          <div
            v-for="product in filteredProducts"
            :key="product.id"
            @click="addToCart(product)"
            class="bg-gray-900 border border-gray-800 hover:border-blue-500 rounded-xl p-4 cursor-pointer transition"
          >
            <p class="font-semibold text-sm">{{ product.name }}</p>
            <p class="text-blue-400 font-bold mt-1">{{ formatCurrency(Number(product.salePrice)) }}</p>
            <p :class="product.stock <= 5 ? 'text-red-400' : 'text-gray-500'" class="text-xs mt-1">
              Estoque: {{ product.stock }}
            </p>
          </div>
        </div>
      </div>

      <!-- Carrinho: prioriza a visualizacao da lista, detalhes da venda ficam no checkout -->
      <div class="w-full lg:w-96 flex flex-col bg-gray-900 border border-gray-800 rounded-xl p-4 lg:min-h-0">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-semibold text-lg">Carrinho</h3>
          <span v-if="cart.length > 0" class="text-xs text-gray-400">{{ cart.length }} {{ cart.length === 1 ? 'item' : 'itens' }}</span>
        </div>

        <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-3 py-2 mb-3 text-xs">
          {{ error }}
        </div>

        <div class="flex-1 min-h-[30vh] lg:min-h-0 overflow-y-auto space-y-2 mb-3">
          <div v-if="cart.length === 0" class="text-gray-500 text-sm text-center py-8">
            Nenhum item adicionado
          </div>
          <div
            v-for="item in cart"
            :key="item.productId"
            class="bg-gray-800 rounded-lg p-3"
          >
            <div class="flex items-start justify-between">
              <p class="text-sm font-medium flex-1">{{ item.name }}</p>
              <button @click="removeFromCart(item.productId)" class="text-red-400 text-xs ml-2">✕</button>
            </div>
            <div class="flex items-center justify-between mt-2">
              <div class="flex items-center gap-2">
                <button @click="changeQuantity(item.productId, -1)" class="bg-gray-700 hover:bg-gray-600 w-6 h-6 rounded text-sm">-</button>
                <span class="text-sm w-6 text-center">{{ item.quantity }}</span>
                <button @click="changeQuantity(item.productId, 1)" class="bg-gray-700 hover:bg-gray-600 w-6 h-6 rounded text-sm">+</button>
              </div>
              <span class="text-blue-400 text-sm font-semibold">{{ formatCurrency(item.unitPrice * item.quantity) }}</span>
            </div>
          </div>
        </div>

        <div class="border-t border-gray-700 pt-3">
          <div class="flex justify-between font-bold text-lg mb-3">
            <span>Total</span>
            <span class="text-blue-400">{{ formatCurrency(cartTotal) }}</span>
          </div>

          <button
            @click="openCheckout"
            :disabled="cart.length === 0"
            class="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition"
          >
            Finalizar Venda
          </button>
        </div>
      </div>
    </div>

    <!-- Checkout: detalhes da venda (cliente, desconto, pagamento) antes de confirmar -->
    <div v-if="showCheckout" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
      <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-sm border border-gray-800 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold">Finalizar Venda</h3>
          <button @click="showCheckout = false" class="text-gray-400 hover:text-white">✕</button>
        </div>

        <div v-if="checkoutError" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-3 py-2 mb-3 text-xs">
          {{ checkoutError }}
        </div>

        <div class="mb-3">
          <label class="text-xs text-gray-400 block mb-1">Cliente (opcional)</label>
          <select
            v-model="selectedCustomer"
            class="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none"
          >
            <option :value="null">Venda avulsa</option>
            <option v-for="c in customers" :key="c.id" :value="c">{{ c.name }}</option>
          </select>
        </div>

        <div class="mb-3">
          <label class="text-xs text-gray-400 block mb-1">Desconto (R$)</label>
          <input
            v-model.number="discount"
            type="number"
            min="0"
            step="0.01"
            class="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm outline-none"
          />
        </div>

        <div class="mb-4">
          <label class="text-xs text-gray-400 block mb-1">Pagamento</label>
          <div class="grid grid-cols-2 gap-1">
            <button
              v-for="opt in paymentOptions"
              :key="opt.value"
              @click="payment = opt.value"
              :class="payment === opt.value ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'"
              class="rounded-lg py-2 text-xs font-medium transition"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <div class="border-t border-gray-700 pt-3 mb-4">
          <div class="flex justify-between text-sm text-gray-400 mb-1">
            <span>Subtotal</span>
            <span>{{ formatCurrency(cartTotal) }}</span>
          </div>
          <div v-if="discount > 0" class="flex justify-between text-sm text-red-400 mb-1">
            <span>Desconto</span>
            <span>- {{ formatCurrency(discount) }}</span>
          </div>
          <div class="flex justify-between font-bold text-lg">
            <span>Total</span>
            <span class="text-blue-400">{{ formatCurrency(finalTotal) }}</span>
          </div>
        </div>

        <div class="flex gap-3">
          <button @click="showCheckout = false" class="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-xl transition">Cancelar</button>
          <button @click="finalizeSale" class="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition">Confirmar Venda</button>
        </div>
      </div>
    </div>

    <!-- Comprovante: aparece apos a venda confirmada, com opcao de imprimir -->
    <div v-if="showReceipt" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
      <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-sm border border-gray-800 max-h-[90vh] overflow-y-auto">
        <div class="text-center mb-4">
          <span class="text-4xl">✅</span>
          <h3 class="text-xl font-bold mt-2">
            {{ lastSale?.offline ? 'Venda Salva Offline!' : 'Venda Finalizada!' }}
          </h3>
          <p v-if="lastSale?.offline" class="text-yellow-400 text-xs mt-1">Sera sincronizada quando voltar online</p>
        </div>

        <ReceiptPrint v-if="lastSale" :sale="lastSale" />

        <button
          @click="closeReceipt"
          class="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
        >
          Nova Venda
        </button>
      </div>
    </div>
  </AppLayout>
</template>
