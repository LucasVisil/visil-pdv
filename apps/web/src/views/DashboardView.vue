<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

function handleLogout() {
  auth.logout()
  router.push('/login')
}

const modules = [
  { name: 'PDV', icon: '🛒', description: 'Registrar vendas', route: '/pdv' },
  { name: 'Produtos', icon: '📦', description: 'Gerenciar estoque', route: '/products' },
  { name: 'Clientes', icon: '👥', description: 'CRM de clientes', route: '/customers' },
  { name: 'Fiado', icon: '📋', description: 'Controle de fiados', route: '/fiado' },
  { name: 'Financeiro', icon: '💰', description: 'Fluxo de caixa', route: '/financeiro' },
  { name: 'Relatórios', icon: '📊', description: 'Análises e dados', route: '/relatorios' },
]
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white">
    <header class="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <img src="/logo.png" alt="PDV Visil" class="w-8 h-8 rounded-lg" />
        <span class="text-xl font-bold">PDV Visil</span>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm text-gray-400">{{ auth.user?.name }}</span>
        <button
          @click="handleLogout"
          class="text-sm text-gray-400 hover:text-white transition"
        >
          Sair
        </button>
      </div>
    </header>

    <main class="p-6">
      <h2 class="text-2xl font-semibold mb-6">Hub Central</h2>
      <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div
          v-for="module in modules"
          :key="module.name"
          @click="router.push(module.route)"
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