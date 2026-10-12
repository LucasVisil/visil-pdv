<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Expense {
  id: string
  description: string
  amount: number
  dueDate: string
  paidAt: string | null
  isPaid: boolean
}

interface Summary {
  totalReceitas: number
  totalDespesas: number
  totalPendente: number
  saldo: number
}

const expenses = ref<Expense[]>([])
const summary = ref<Summary>({ totalReceitas: 0, totalDespesas: 0, totalPendente: 0, saldo: 0 })
const loading = ref(false)
const error = ref('')
const showForm = ref(false)
const editingExpense = ref<Expense | null>(null)

const form = ref({
  description: '',
  amount: 0,
  dueDate: '',
})

async function loadData() {
  loading.value = true
  try {
    const [expRes, sumRes] = await Promise.all([
      api.get<{ data: Expense[] }>('/expenses'),
      api.get<{ data: Summary }>('/expenses/summary'),
    ])
    expenses.value = expRes.data
    summary.value = sumRes.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar dados'
  } finally {
    loading.value = false
  }
}

function openForm(expense?: Expense) {
  if (expense) {
    editingExpense.value = expense
    form.value = {
      description: expense.description,
      amount: Number(expense.amount),
      dueDate: expense.dueDate.substring(0, 10),
    }
  } else {
    editingExpense.value = null
    form.value = { description: '', amount: 0, dueDate: '' }
  }
  showForm.value = true
}

async function saveExpense() {
  error.value = ''
  try {
    if (editingExpense.value) {
      await api.put(`/expenses/${editingExpense.value.id}`, form.value)
    } else {
      await api.post('/expenses', form.value)
    }
    showForm.value = false
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao salvar despesa'
  }
}

async function payExpense(id: string) {
  try {
    await api.patch(`/expenses/${id}/pay`, {})
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao pagar despesa'
  }
}

async function deleteExpense(id: string) {
  if (!confirm('Deseja remover esta despesa?')) return
  try {
    await api.delete(`/expenses/${id}`)
    await loadData()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao remover despesa'
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR')
}

onMounted(loadData)
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Financeiro</h2>
        <button
          @click="openForm()"
          class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg transition"
        >
          + Nova Despesa
        </button>
      </div>

      <!-- Cards de resumo -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Receitas do Mes</p>
          <p class="text-xl font-bold text-green-400">{{ formatCurrency(summary.totalReceitas) }}</p>
        </div>
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Despesas Pagas</p>
          <p class="text-xl font-bold text-red-400">{{ formatCurrency(summary.totalDespesas) }}</p>
        </div>
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">A Pagar</p>
          <p class="text-xl font-bold text-yellow-400">{{ formatCurrency(summary.totalPendente) }}</p>
        </div>
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-4">
          <p class="text-xs text-gray-400 mb-1">Saldo do Mes</p>
          <p class="text-xl font-bold" :class="summary.saldo >= 0 ? 'text-green-400' : 'text-red-400'">
            {{ formatCurrency(summary.saldo) }}
          </p>
        </div>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else class="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
        <table class="w-full min-w-[640px]">
          <thead>
            <tr class="border-b border-gray-800 text-gray-400 text-sm">
              <th class="text-left px-4 py-3">Descricao</th>
              <th class="text-left px-4 py-3">Vencimento</th>
              <th class="text-left px-4 py-3">Status</th>
              <th class="text-right px-4 py-3">Valor</th>
              <th class="text-right px-4 py-3">Acoes</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="expenses.length === 0">
              <td colspan="5" class="text-center text-gray-500 py-8">Nenhuma despesa cadastrada</td>
            </tr>
            <tr
              v-for="expense in expenses"
              :key="expense.id"
              class="border-b border-gray-800 hover:bg-gray-800/50 transition"
            >
              <td class="px-4 py-3">{{ expense.description }}</td>
              <td class="px-4 py-3 text-sm text-gray-400">{{ formatDate(expense.dueDate) }}</td>
              <td class="px-4 py-3">
                <span v-if="expense.isPaid" class="text-green-400 text-sm">Pago</span>
                <span v-else class="text-yellow-400 text-sm">Pendente</span>
              </td>
              <td class="px-4 py-3 text-right font-semibold">{{ formatCurrency(Number(expense.amount)) }}</td>
              <td class="px-4 py-3 text-right space-x-2">
                <button
                  v-if="!expense.isPaid"
                  @click="payExpense(expense.id)"
                  class="text-green-400 hover:text-green-300 text-sm"
                >
                  Pagar
                </button>
                <button @click="openForm(expense)" class="text-blue-400 hover:text-blue-300 text-sm">Editar</button>
                <button @click="deleteExpense(expense.id)" class="text-red-400 hover:text-red-300 text-sm">Remover</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modal formulário -->
      <div v-if="showForm" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-md border border-gray-800">
          <h3 class="text-lg font-semibold mb-4">{{ editingExpense ? 'Editar Despesa' : 'Nova Despesa' }}</h3>

          <div class="space-y-3">
            <div>
              <label class="text-sm text-gray-400 block mb-1">Descricao *</label>
              <input v-model="form.description" type="text" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Valor *</label>
              <input v-model.number="form.amount" type="number" step="0.01" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Vencimento *</label>
              <input v-model="form.dueDate" type="date" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div class="flex gap-3 mt-5">
            <button @click="showForm = false" class="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition">Cancelar</button>
            <button @click="saveExpense" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>