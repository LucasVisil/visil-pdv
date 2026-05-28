<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'
import { useRouter } from 'vue-router'

const router = useRouter()

interface DashboardData {
  vendas: {
    hoje: number
    qtdHoje: number
    mes: number
    qtdMes: number
    semaforo: 'green' | 'yellow' | 'red'
  }
  estoque: {
    produtosComEstoqueBaixo: number
    produtos: { id: string; name: string; stock: number; minStock: number }[]
    semaforo: 'green' | 'yellow' | 'red'
  }
  fiado: {
    parcelasVencidas: number
    semaforo: 'green' | 'yellow' | 'red'
  }
  financeiro: {
    despesasPendentes: number
    qtdDespesas: number
    semaforo: 'green' | 'yellow' | 'red'
  }
  clientes: {
    total: number
  }
}

const data = ref<DashboardData | null>(null)
const loading = ref(false)
const error = ref('')

const semaforoColor = {
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
}

const semaforoBorder = {
  green: 'border-green-500/30',
  yellow: 'border-yellow-500/30',
  red: 'border-red-500/30',
}

const semaforoText = {
  green: 'text-green-400',
  yellow: 'text-yellow-400',
  red: 'text-red-400',
}

const semaforoLabel = {
  green: 'Normal',
  yellow: 'Atencao',
  red: 'Urgente',
}

async function loadDashboard() {
  loading.value = true
  try {
    const response = await api.get<{ data: DashboardData }>('/dashboard')
    data.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar dashboard'
  } finally {
    loading.value = false
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

onMounted(loadDashboard)
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Dashboard</h2>
        <button
          @click="loadDashboard"
          class="text-sm text-gray-400 hover:text-white transition"
        >
          Atualizar
        </button>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else-if="data">
        <!-- Cards de semaforo -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">

          <!-- Vendas -->
          <div
            @click="router.push('/sales')"
            :class="semaforoBorder[data.vendas.semaforo]"
            class="bg-gray-900 border rounded-xl p-4 cursor-pointer hover:opacity-80 transition"
          >
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">Vendas Hoje</span>
              <div class="flex items-center gap-2">
                <div :class="semaforoColor[data.vendas.semaforo]" class="w-2 h-2 rounded-full"></div>
                <span :class="semaforoText[data.vendas.semaforo]" class="text-xs">{{ semaforoLabel[data.vendas.semaforo] }}</span>
              </div>
            </div>
            <p class="text-2xl font-bold text-white">{{ formatCurrency(data.vendas.hoje) }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ data.vendas.qtdHoje }} vendas realizadas</p>
            <div class="mt-2 pt-2 border-t border-gray-800">
              <p class="text-xs text-gray-400">Mes: <span class="text-white">{{ formatCurrency(data.vendas.mes) }}</span></p>
            </div>
          </div>

          <!-- Estoque -->
          <div
            @click="router.push('/products')"
            :class="semaforoBorder[data.estoque.semaforo]"
            class="bg-gray-900 border rounded-xl p-4 cursor-pointer hover:opacity-80 transition"
          >
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">Estoque</span>
              <div class="flex items-center gap-2">
                <div :class="semaforoColor[data.estoque.semaforo]" class="w-2 h-2 rounded-full"></div>
                <span :class="semaforoText[data.estoque.semaforo]" class="text-xs">{{ semaforoLabel[data.estoque.semaforo] }}</span>
              </div>
            </div>
            <p class="text-2xl font-bold text-white">{{ data.estoque.produtosComEstoqueBaixo }}</p>
            <p class="text-xs text-gray-500 mt-1">produtos com estoque baixo</p>
            <div v-if="data.estoque.produtos.length > 0" class="mt-2 pt-2 border-t border-gray-800">
              <p v-for="p in data.estoque.produtos.slice(0, 2)" :key="p.id" class="text-xs text-red-400">
                {{ p.name }}: {{ p.stock }} un
              </p>
            </div>
            <div v-else class="mt-2 pt-2 border-t border-gray-800">
              <p class="text-xs text-gray-400">Todos os estoques OK</p>
            </div>
          </div>

          <!-- Fiado -->
          <div
            @click="router.push('/fiado')"
            :class="semaforoBorder[data.fiado.semaforo]"
            class="bg-gray-900 border rounded-xl p-4 cursor-pointer hover:opacity-80 transition"
          >
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">Fiado</span>
              <div class="flex items-center gap-2">
                <div :class="semaforoColor[data.fiado.semaforo]" class="w-2 h-2 rounded-full"></div>
                <span :class="semaforoText[data.fiado.semaforo]" class="text-xs">{{ semaforoLabel[data.fiado.semaforo] }}</span>
              </div>
            </div>
            <p class="text-2xl font-bold text-white">{{ data.fiado.parcelasVencidas }}</p>
            <p class="text-xs text-gray-500 mt-1">parcelas vencidas</p>
            <div class="mt-2 pt-2 border-t border-gray-800">
              <p class="text-xs text-gray-400">
                {{ data.fiado.parcelasVencidas === 0 ? 'Nenhuma parcela vencida' : 'Cobrar clientes!' }}
              </p>
            </div>
          </div>

          <!-- Financeiro -->
          <div
            @click="router.push('/financeiro')"
            :class="semaforoBorder[data.financeiro.semaforo]"
            class="bg-gray-900 border rounded-xl p-4 cursor-pointer hover:opacity-80 transition"
          >
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">Financeiro</span>
              <div class="flex items-center gap-2">
                <div :class="semaforoColor[data.financeiro.semaforo]" class="w-2 h-2 rounded-full"></div>
                <span :class="semaforoText[data.financeiro.semaforo]" class="text-xs">{{ semaforoLabel[data.financeiro.semaforo] }}</span>
              </div>
            </div>
            <p class="text-2xl font-bold text-white">{{ formatCurrency(data.financeiro.despesasPendentes) }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ data.financeiro.qtdDespesas }} despesas pendentes</p>
            <div class="mt-2 pt-2 border-t border-gray-800">
              <p class="text-xs text-gray-400">
                {{ data.financeiro.qtdDespesas === 0 ? 'Sem despesas pendentes' : 'Verificar pagamentos!' }}
              </p>
            </div>
          </div>
        </div>

        <!-- Resumo rápido -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 class="text-sm text-gray-400 mb-3">Acesso Rapido</h3>
            <div class="space-y-2">
              <button @click="router.push('/pdv')" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition text-sm">
                Abrir PDV
              </button>
              <button @click="router.push('/products')" class="w-full bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition text-sm">
                Cadastrar Produto
              </button>
              <button @click="router.push('/customers')" class="w-full bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition text-sm">
                Cadastrar Cliente
              </button>
            </div>
          </div>

          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 class="text-sm text-gray-400 mb-3">Resumo do Mes</h3>
            <div class="space-y-2">
              <div class="flex justify-between text-sm">
                <span class="text-gray-400">Vendas</span>
                <span class="text-green-400 font-semibold">{{ formatCurrency(data.vendas.mes) }}</span>
              </div>
              <div class="flex justify-between text-sm">
                <span class="text-gray-400">Despesas</span>
                <span class="text-red-400 font-semibold">{{ formatCurrency(data.financeiro.despesasPendentes) }}</span>
              </div>
              <div class="flex justify-between text-sm border-t border-gray-700 pt-2 mt-2">
                <span class="text-gray-400">Saldo</span>
                <span :class="data.vendas.mes - data.financeiro.despesasPendentes >= 0 ? 'text-green-400' : 'text-red-400'" class="font-bold">
                  {{ formatCurrency(data.vendas.mes - data.financeiro.despesasPendentes) }}
                </span>
              </div>
            </div>
          </div>

          <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <h3 class="text-sm text-gray-400 mb-3">Base de Clientes</h3>
            <p class="text-3xl font-bold text-white">{{ data.clientes.total }}</p>
            <p class="text-xs text-gray-500 mt-1">clientes cadastrados</p>
            <button @click="router.push('/customers')" class="mt-3 w-full bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition text-sm">
              Ver Clientes
            </button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>