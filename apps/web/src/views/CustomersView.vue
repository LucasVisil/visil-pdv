<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Customer {
  id: string
  name: string
  phone: string | null
  email: string | null
  birthDate: string | null
}

const customers = ref<Customer[]>([])
const loading = ref(false)
const error = ref('')
const showForm = ref(false)
const editingCustomer = ref<Customer | null>(null)

const form = ref({
  name: '',
  phone: '',
  email: '',
  birthDate: '',
})

async function loadCustomers() {
  loading.value = true
  try {
    const response = await api.get<{ data: Customer[] }>('/customers')
    customers.value = response.data
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar clientes'
  } finally {
    loading.value = false
  }
}

function openForm(customer?: Customer) {
  if (customer) {
    editingCustomer.value = customer
    form.value = {
      name: customer.name,
      phone: customer.phone ?? '',
      email: customer.email ?? '',
      birthDate: customer.birthDate ? customer.birthDate.substring(0, 10) : '',
    }
  } else {
    editingCustomer.value = null
    form.value = { name: '', phone: '', email: '', birthDate: '' }
  }
  showForm.value = true
}

async function saveCustomer() {
  try {
    if (editingCustomer.value) {
      await api.put(`/customers/${editingCustomer.value.id}`, form.value)
    } else {
      await api.post('/customers', form.value)
    }
    showForm.value = false
    await loadCustomers()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao salvar cliente'
  }
}

async function deleteCustomer(id: string) {
  if (!confirm('Deseja remover este cliente?')) return
  try {
    await api.delete(`/customers/${id}`)
    await loadCustomers()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao remover cliente'
  }
}

function formatDate(date: string | null) {
  if (!date) return '-'
  return new Date(date).toLocaleDateString('pt-BR')
}

onMounted(loadCustomers)
</script>

<template>
  <AppLayout>
    <div>
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-semibold">Clientes</h2>
        <button
          @click="openForm()"
          class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg transition"
        >
          + Novo Cliente
        </button>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else class="bg-gray-900 rounded-xl border border-gray-800 overflow-x-auto">
        <table class="w-full min-w-[640px]">
          <thead>
            <tr class="border-b border-gray-800 text-gray-400 text-sm">
              <th class="text-left px-4 py-3">Nome</th>
              <th class="text-left px-4 py-3">Telefone</th>
              <th class="text-left px-4 py-3">E-mail</th>
              <th class="text-left px-4 py-3">Nascimento</th>
              <th class="text-right px-4 py-3">Acoes</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="customers.length === 0">
              <td colspan="5" class="text-center text-gray-500 py-8">Nenhum cliente cadastrado</td>
            </tr>
            <tr
              v-for="customer in customers"
              :key="customer.id"
              class="border-b border-gray-800 hover:bg-gray-800/50 transition"
            >
              <td class="px-4 py-3 font-medium">{{ customer.name }}</td>
              <td class="px-4 py-3 text-gray-400">{{ customer.phone ?? '-' }}</td>
              <td class="px-4 py-3 text-gray-400">{{ customer.email ?? '-' }}</td>
              <td class="px-4 py-3 text-gray-400">{{ formatDate(customer.birthDate) }}</td>
              <td class="px-4 py-3 text-right space-x-2">
                <button @click="openForm(customer)" class="text-blue-400 hover:text-blue-300 text-sm">Editar</button>
                <button @click="deleteCustomer(customer.id)" class="text-red-400 hover:text-red-300 text-sm">Remover</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="showForm" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
        <div class="bg-gray-900 rounded-2xl p-6 w-full max-w-md border border-gray-800">
          <h3 class="text-lg font-semibold mb-4">{{ editingCustomer ? 'Editar Cliente' : 'Novo Cliente' }}</h3>

          <div class="space-y-3">
            <div>
              <label class="text-sm text-gray-400 block mb-1">Nome *</label>
              <input v-model="form.name" type="text" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Telefone</label>
              <input v-model="form.phone" type="text" placeholder="(11) 99999-9999" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">E-mail</label>
              <input v-model="form.email" type="email" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Data de Nascimento</label>
              <input v-model="form.birthDate" type="date" class="w-full bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          <div class="flex gap-3 mt-5">
            <button @click="showForm = false" class="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-2 rounded-lg transition">Cancelar</button>
            <button @click="saveCustomer" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>