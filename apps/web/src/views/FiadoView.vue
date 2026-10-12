<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface DebtParcel {
  id: string
  amount: number
  dueDate: string
  paidAt: string | null
  status: 'PENDING' | 'PAID' | 'OVERDUE'
}

interface Debt {
  id: string
  totalAmount: number
  status: 'PENDING' | 'PARTIAL' | 'PAID'
  createdAt: string
  customer: { name: string; phone: string | null }
  parcelas: DebtParcel[]
}

interface Customer {
  id: string
  name: string
}

const debts = ref<Debt[]>([])
const customers = ref<Customer[]>([])
const loading = ref(false)
const error = ref('')
const selectedDebt = ref<Debt | null>(null)
const showForm = ref(false)

const form = ref({
  customerId: '',
  totalAmount: 0,
  parcelas: [{ amount: 0, dueDate: '' }],
})

const totalPendente = computed(() =>
  debts.value
    .filter(d => d.status !== 'PAID')
    .reduce((sum, d) => sum + Number(d.totalAmount), 0)
)

const statusLabel: Record<string, string> = {
  PENDING: 'Pendente',
  PARTIAL: 'Parcial',
  PAID: 'Pago',
}

const statusColor: Record<string, string> = {
  PENDING: 'text-yellow-400',
  PARTIAL: 'text-blue-400',
  PAID: 'text-green-400',
}

const parcelStatusColor: Record<string, string> = {
  PENDING: 'text-yellow-400',
  PAID: 'text-green-400',
  OVERDUE: 'text-red-400',
}

const parcelStatusLabel: Record<string, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  OVERDUE: 'Vencido',
}

async function loadDebts() {
  loading.value = true
  try {
    await api.post('/fiado/update-overdue', {})
    const response = await api.get<{ data: Debt[] }>('/fiado')
    debts.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar fiados'
  } finally {
    loading.value = false
  }
}

async function loadCustomers() {
  const response = await api.get<{ data: Customer[] }>('/customers')
  customers.value = response.data
}

function addParcel() {
  form.value.parcelas.push({ amount: 0, dueDate: '' })
}

function removeParcel(index: number) {
  if (form.value.parcelas.length > 1) {
    form.value.parcelas.splice(index, 1)
  }
}

async function saveDebt() {
  error.value = ''
  try {
    await api.post('/fiado', form.value)
    showForm.value = false
    form.value = { customerId: '', totalAmount: 0, parcelas: [{ amount: 0, dueDate: '' }] }
    await loadDebts()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao registrar fiado'
  }
}

async function payParcel(parcelId: string) {
  try {
    await api.patch(`/fiado/parcel/${parcelId}/pay`, {})
    await loadDebts()
    if (selectedDebt.value) {
      const updated = debts.value.find(d => d.id === selectedDebt.value!.id)
      selectedDebt.value = updated ?? null
    }
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao pagar parcela'
  }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR')
}

onMounted(async () => {
  await loadDebts()
  await loadCustomers()
})
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Fiado</h2>
        <div class="flex items-center gap-3">
          <div class="bg-gray-900 border border-gray-800 rounded-xl px-4 py-2 text-sm">
            Pendente: <span class="text-yellow-400 font-bold">{{ formatCurrency(totalPendente) }}</span>
          </div>
          <button
            @click="showForm = true"
            class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg transition"
          >
            + Novo Fiado
          </button>
        </div>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else class="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
        <table class="w-full min-w-[680px]">
          <thead>
            <tr class="border-b border-gray-800 text-gray-400 text-sm">
              <th class="text-left px-4 py-3">Cliente</th>
              <th class="text-left px-4 py-3">Telefone</th>
              <th class="text-left px-4 py-3">Data</th>
              <th class="text-left px-4 py-3">Status</th>
              <th class="text-right px-4 py-3">Total</th>
              <th class="text-right px-4 py-3">Parcelas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="debts.length === 0">
              <td colspan="6" class="text-center text-gray-500 py-8">Nenhum fiado registrado</td>
            </tr>
            <tr
              v-for="debt in debts"
              :key="debt.id"
              class="border-b border-gray-800 hover:bg-gray-800/50 transition cursor-pointer"
              @click="selectedDebt = debt"
            >
              <td class="px-4 py-3 font-medium">{{ debt.customer.name }}</td>
              <td class="px-4 py-3 text-gray-400 text-sm">{{ debt.customer.phone ?? '-' }}</td>
              <td class="px-4 py-3 text-gray-400 text-sm">{{ formatDate(debt.createdAt) }}</td>
              <td class="px-4 py-3">
                <span :class="statusColor[debt.status]" class="text-sm font-medium">
                  {{ statusLabel[debt.status] }}
                </span>
              </td>
              <td class="px-4 py-3 text-right font-semibold">{{ formatCurrency(Number(debt.totalAmount)) }}</td>
              <td class="px-4 py-3 text-right text-sm text-gray-400">
                {{ debt.parcelas.filter(p => p.status === 'PAID').length }}/{{ debt.parcelas.length }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Modal parcelas -->
      <div v-if="selectedDebt" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-md border border-gray-800">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-lg font-semibold">{{ selectedDebt.customer.name }}</h3>
              <p class="text-sm text-gray-400">Total: {{ formatCurrency(Number(selectedDebt.totalAmount)) }}</p>
            </div>
            <button @click="selectedDebt = null" class="text-gray-400 hover:text-white">✕</button>
          </div>

          <div class="space-y-2">
            <div
              v-for="parcel in selectedDebt.parcelas"
              :key="parcel.id"
              class="bg-gray-800 rounded-lg p-3 flex items-center justify-between"
            >
              <div>
                <p class="font-semibold">{{ formatCurrency(Number(parcel.amount)) }}</p>
                <p class="text-xs text-gray-400">Vence: {{ formatDate(parcel.dueDate) }}</p>
                <p :class="parcelStatusColor[parcel.status]" class="text-xs font-medium">
                  {{ parcelStatusLabel[parcel.status] }}
                </p>
              </div>
              <button
                v-if="parcel.status !== 'PAID'"
                @click="payParcel(parcel.id)"
                class="bg-green-600 hover:bg-green-700 text-white text-xs font-semibold px-3 py-1 rounded-lg transition"
              >
                Pagar
              </button>
              <span v-else class="text-green-400 text-xs">✓ Pago</span>
            </div>
          </div>

          <button
            @click="selectedDebt = null"
            class="w-full mt-4 bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition text-sm"
          >
            Fechar
          </button>
        </div>
      </div>

      <!-- Modal novo fiado -->
      <div v-if="showForm" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-md border border-gray-800 max-h-[90vh] overflow-y-auto">
          <h3 class="text-lg font-semibold mb-4">Novo Fiado</h3>

          <div class="space-y-3">
            <div>
              <label class="text-sm text-gray-400 block mb-1">Cliente *</label>
              <select v-model="form.customerId" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none">
                <option value="">Selecione um cliente</option>
                <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Valor Total *</label>
              <input v-model.number="form.totalAmount" type="number" step="0.01" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            <div>
              <div class="flex items-center justify-between mb-2">
                <label class="text-sm text-gray-400">Parcelas *</label>
                <button @click="addParcel" class="text-blue-400 text-xs hover:text-blue-300">+ Adicionar</button>
              </div>
              <div v-for="(parcel, index) in form.parcelas" :key="index" class="bg-gray-800 rounded-lg p-3 mb-2">
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="text-xs text-gray-400 block mb-1">Valor</label>
                    <input v-model.number="parcel.amount" type="number" step="0.01" class="w-full bg-gray-700 text-white rounded px-3 py-1 text-sm outline-none" />
                  </div>
                  <div>
                    <label class="text-xs text-gray-400 block mb-1">Vencimento</label>
                    <input v-model="parcel.dueDate" type="date" class="w-full bg-gray-700 text-white rounded px-3 py-1 text-sm outline-none" />
                  </div>
                </div>
                <button v-if="form.parcelas.length > 1" @click="removeParcel(index)" class="text-red-400 text-xs mt-2 hover:text-red-300">Remover parcela</button>
              </div>
            </div>
          </div>

          <div class="flex gap-3 mt-5">
            <button @click="showForm = false" class="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition">Cancelar</button>
            <button @click="saveDebt" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>