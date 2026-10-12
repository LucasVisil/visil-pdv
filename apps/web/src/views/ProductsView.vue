<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Product {
  id: string
  name: string
  ean: string | null
  costPrice: number
  salePrice: number
  stock: number
  minStock: number
}

const products = ref<Product[]>([])
const loading = ref(false)
const error = ref('')
const showForm = ref(false)
const editingProduct = ref<Product | null>(null)

const form = ref({
  name: '',
  ean: '',
  costPrice: 0,
  salePrice: 0,
  stock: 0,
  minStock: 5,
})

const margin = computed(() => {
  if (!form.value.costPrice || !form.value.salePrice) return 0
  return (((form.value.salePrice - form.value.costPrice) / form.value.salePrice) * 100).toFixed(1)
})

async function loadProducts() {
  loading.value = true
  try {
    const response = await api.get<{ data: Product[] }>('/products')
    products.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar produtos'
  } finally {
    loading.value = false
  }
}

function openForm(product?: Product) {
  if (product) {
    editingProduct.value = product
    form.value = {
      name: product.name,
      ean: product.ean ?? '',
      costPrice: Number(product.costPrice),
      salePrice: Number(product.salePrice),
      stock: product.stock,
      minStock: product.minStock,
    }
  } else {
    editingProduct.value = null
    form.value = { name: '', ean: '', costPrice: 0, salePrice: 0, stock: 0, minStock: 5 }
  }
  showForm.value = true
}

async function saveProduct() {
  try {
    if (editingProduct.value) {
      await api.put(`/products/${editingProduct.value.id}`, form.value)
    } else {
      await api.post('/products', form.value)
    }
    showForm.value = false
    await loadProducts()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao salvar produto'
  }
}

async function deleteProduct(id: string) {
  if (!confirm('Deseja remover este produto?')) return
  try {
    await api.delete(`/products/${id}`)
    await loadProducts()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao remover produto'
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

onMounted(loadProducts)
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Produtos</h2>
        <button
          @click="openForm()"
          class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg transition"
        >
          + Novo Produto
        </button>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else class="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
        <table class="w-full min-w-[760px]">
          <thead>
            <tr class="border-b border-gray-800 text-gray-400 text-sm">
              <th class="text-left px-4 py-3">Nome</th>
              <th class="text-left px-4 py-3">EAN</th>
              <th class="text-right px-4 py-3">Custo</th>
              <th class="text-right px-4 py-3">Venda</th>
              <th class="text-right px-4 py-3">Margem</th>
              <th class="text-right px-4 py-3">Estoque</th>
              <th class="text-right px-4 py-3">Acoes</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="products.length === 0">
              <td colspan="7" class="text-center text-gray-500 py-8">Nenhum produto cadastrado</td>
            </tr>
            <tr
              v-for="product in products"
              :key="product.id"
              class="border-b border-gray-800 hover:bg-gray-800/50 transition"
            >
              <td class="px-4 py-3">{{ product.name }}</td>
              <td class="px-4 py-3 text-gray-400 text-sm">{{ product.ean ?? '-' }}</td>
              <td class="px-4 py-3 text-right text-gray-400">{{ formatCurrency(Number(product.costPrice)) }}</td>
              <td class="px-4 py-3 text-right">{{ formatCurrency(Number(product.salePrice)) }}</td>
              <td class="px-4 py-3 text-right">
                <span class="text-green-400 text-sm">
                  {{ (((Number(product.salePrice) - Number(product.costPrice)) / Number(product.salePrice)) * 100).toFixed(1) }}%
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <span :class="product.stock <= product.minStock ? 'text-red-400' : 'text-white'">
                  {{ product.stock }}
                </span>
              </td>
              <td class="px-4 py-3 text-right space-x-2">
                <button @click="openForm(product)" class="text-blue-400 hover:text-blue-300 text-sm">Editar</button>
                <button @click="deleteProduct(product.id)" class="text-red-400 hover:text-red-300 text-sm">Remover</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="showForm" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-md border border-gray-800">
          <h3 class="text-lg font-semibold mb-4">{{ editingProduct ? 'Editar Produto' : 'Novo Produto' }}</h3>

          <div class="space-y-3">
            <div>
              <label class="text-sm text-gray-400 block mb-1">Nome *</label>
              <input v-model="form.name" type="text" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">EAN (codigo de barras)</label>
              <input v-model="form.ean" type="text" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="text-sm text-gray-400 block mb-1">Preco de Custo *</label>
                <input v-model.number="form.costPrice" type="number" step="0.01" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="text-sm text-gray-400 block mb-1">Preco de Venda *</label>
                <input v-model.number="form.salePrice" type="number" step="0.01" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div class="bg-gray-800 rounded-lg px-4 py-2 text-sm">
              Margem: <span class="text-green-400 font-semibold">{{ margin }}%</span>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="text-sm text-gray-400 block mb-1">Estoque inicial</label>
                <input v-model.number="form.stock" type="number" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="text-sm text-gray-400 block mb-1">Estoque minimo</label>
                <input v-model.number="form.minStock" type="number" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>

          <div class="flex gap-3 mt-5">
            <button @click="showForm = false" class="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition">Cancelar</button>
            <button @click="saveProduct" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>