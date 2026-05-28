<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

function handleLogout() {
  localStorage.removeItem('pdv_token')
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white">
    <header class="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
      <h1 class="text-xl font-bold">PDV Visil</h1>
      <button
        @click="handleLogout"
        class="text-sm text-gray-400 hover:text-white transition"
      >
        Sair
      </button>
    </header>

    <main class="p-6">
      <h2 class="text-2xl font-semibold mb-6">Hub Central</h2>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div
          v-for="module in modules"
          :key="module.name"
          class="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-blue-500 cursor-pointer transition"
        >
          <span class="text-3xl mb-3 block">{{ module.icon }}</span>
          <h3 class="font-semibold text-white">{{ module.name }}</h3>
          <p class="text-sm text-gray-400 mt-1">{{ module.description }}</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script lang="ts">
const modules = [
  { name: 'PDV', icon: '🛒', description: 'Registrar vendas' },
  { name: 'Produtos', icon: '📦', description: 'Gerenciar estoque' },
  { name: 'Clientes', icon: '👥', description: 'CRM de clientes' },
  { name: 'Fiado', icon: '📋', description: 'Controle de fiados' },
  { name: 'Financeiro', icon: '💰', description: 'Fluxo de caixa' },
  { name: 'Relatórios', icon: '📊', description: 'Análises e dados' },
]
</script>