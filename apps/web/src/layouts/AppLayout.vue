<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

function handleLogout() {
  auth.logout()
  router.push('/login')
}

const navItems = [
  { name: 'Hub', icon: '🏠', route: '/dashboard' },
  { name: 'PDV', icon: '🛒', route: '/pdv' },
  { name: 'Produtos', icon: '📦', route: '/products' },
  { name: 'Clientes', icon: '👥', route: '/customers' },
  { name: 'Vendas', icon: '🧾', route: '/sales' },
  { name: 'Fiado', icon: '📋', route: '/fiado' },
  { name: 'Financeiro', icon: '💰', route: '/financeiro' },
  { name: 'Relatorios', icon: '📊', route: '/relatorios' },
  { name: 'Configuracoes', icon: '⚙️', route: '/settings' },
  { name: 'Onboarding', icon: '🎯', route: '/onboarding' },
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

    <div class="flex">
      <aside class="w-56 min-h-[calc(100vh-65px)] bg-gray-900 border-r border-gray-800 p-4 flex flex-col justify-between">
        <nav class="space-y-1">
          <router-link
            v-for="item in navItems"
            :key="item.route"
            :to="item.route"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition text-sm"
            active-class="bg-gray-800 text-white"
          >
            <span>{{ item.icon }}</span>
            <span>{{ item.name }}</span>
          </router-link>
        </nav>

        <!-- Menu Admin - só aparece para consultoriadolucas@gmail.com -->
        <div v-if="auth.isAdmin" class="mt-4 pt-4 border-t border-gray-800">
          <router-link
            to="/admin"
            class="flex items-center gap-3 px-3 py-2 rounded-lg text-purple-400 hover:text-white hover:bg-purple-900/30 transition text-sm"
            active-class="bg-purple-900/30 text-white"
          >
            <span>🛡️</span>
            <span>Administracao</span>
          </router-link>
        </div>
      </aside>

      <main class="flex-1 p-6">
        <slot />
      </main>
    </div>
  </div>
</template>