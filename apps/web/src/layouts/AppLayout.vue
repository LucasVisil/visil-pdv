<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const sidebarOpen = ref(false)

function handleLogout() {
  auth.logout()
  router.push('/login')
}

function closeSidebar() {
  sidebarOpen.value = false
}

watch(
  () => router.currentRoute.value.path,
  () => {
    sidebarOpen.value = false
  }
)

const navItems = [
  { name: 'Hub', icon: '🏠', route: '/dashboard' },
  { name: 'PDV', icon: '🛒', route: '/pdv' },
  { name: 'Produtos', icon: '📦', route: '/products' },
  { name: 'Clientes', icon: '👥', route: '/customers' },
  { name: 'Vendas', icon: '🧾', route: '/sales' },
  { name: 'Fiado', icon: '📋', route: '/fiado' },
  { name: 'Financeiro', icon: '💰', route: '/financeiro' },
  { name: 'Relatorios', icon: '📊', route: '/relatorios' },
  { name: 'Geral e Indicadores', icon: '📈', route: '/analytics/geral' },
  { name: 'Estoque e Valorizacao', icon: '🗃️', route: '/analytics/estoque' },
  { name: 'Clientes e Campanhas', icon: '🎂', route: '/analytics/clientes' },
  { name: 'Holerite Mensal', icon: '🧮', route: '/analytics/holerite' },
  { name: 'Configuracoes', icon: '⚙️', route: '/settings' },
  { name: 'Onboarding', icon: '🎯', route: '/onboarding' },
]
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white">
    <header class="bg-gray-900 border-b border-gray-800 px-4 md:px-6 py-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <button
          @click="sidebarOpen = !sidebarOpen"
          class="md:hidden text-2xl leading-none text-gray-300 hover:text-white px-1"
          aria-label="Abrir menu"
        >
          ☰
        </button>
        <img src="/logo.png" alt="PDV Visil" class="w-8 h-8 rounded-lg" />
        <span class="text-lg md:text-xl font-bold">PDV Visil</span>
      </div>
      <div class="flex items-center gap-4">
        <span class="hidden sm:inline text-sm text-gray-400">{{ auth.user?.name }}</span>
        <button
          @click="handleLogout"
          class="text-sm text-gray-400 hover:text-white transition"
        >
          Sair
        </button>
      </div>
    </header>

    <div class="flex relative">
      <!-- Overlay escuro atrás do menu, só no mobile -->
      <div
        v-if="sidebarOpen"
        @click="closeSidebar"
        class="fixed inset-0 bg-black/60 z-30 md:hidden"
      ></div>

      <aside
        :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
        class="fixed md:static top-[65px] md:top-0 left-0 z-40 w-64 md:w-56 h-[calc(100vh-65px)] md:min-h-[calc(100vh-65px)] bg-gray-900 border-r border-gray-800 p-4 flex flex-col justify-between overflow-y-auto transform transition-transform duration-200 md:translate-x-0"
      >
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

      <main class="flex-1 min-w-0 w-full p-4 md:p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
