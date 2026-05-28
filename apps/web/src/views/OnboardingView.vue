<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { api } from '../services/api'
import { useRouter } from 'vue-router'

const router = useRouter()

interface Onboarding {
  id: string
  day1: boolean
  day2: boolean
  day3: boolean
  day4: boolean
  day5: boolean
  day6: boolean
  day7: boolean
  completedAt: string | null
}

const onboarding = ref<Onboarding | null>(null)
const loading = ref(false)

const steps = [
  {
    day: 1,
    icon: '📱',
    title: 'Instalar o PDV Visil',
    description: 'Instale o app no seu celular clicando em "Adicionar à tela inicial" no navegador.',
    action: 'Ja instalei!',
    route: null,
  },
  {
    day: 2,
    icon: '📦',
    title: 'Cadastrar 5 produtos',
    description: 'Adicione pelo menos 5 produtos com nome, preco de custo e preco de venda.',
    action: 'Cadastrar Produtos',
    route: '/products',
  },
  {
    day: 3,
    icon: '🛒',
    title: 'Registrar primeira venda',
    description: 'Abra o PDV, adicione um produto ao carrinho e finalize sua primeira venda.',
    action: 'Abrir PDV',
    route: '/pdv',
  },
  {
    day: 4,
    icon: '👥',
    title: 'Cadastrar primeiros clientes',
    description: 'Adicione seus clientes frequentes com nome e telefone para facilitar as vendas.',
    action: 'Cadastrar Clientes',
    route: '/customers',
  },
  {
    day: 5,
    icon: '📊',
    title: 'Ver o Dashboard',
    description: 'Acesse o painel e veja os indicadores do seu negocio em tempo real.',
    action: 'Ver Dashboard',
    route: '/dashboard',
  },
  {
    day: 6,
    icon: '💬',
    title: 'Conectar WhatsApp',
    description: 'Configure seu WhatsApp para receber cobranças automaticas de fiado.',
    action: 'Ja configurei!',
    route: null,
  },
  {
    day: 7,
    icon: '💰',
    title: 'Fechar primeiro caixa',
    description: 'Acesse o financeiro e registre suas despesas do dia para fechar o caixa.',
    action: 'Abrir Financeiro',
    route: '/financeiro',
  },
]

const completedDays = computed(() => {
  if (!onboarding.value) return 0
  return steps.filter(s => onboarding.value![`day${s.day}` as keyof Onboarding]).length
})

const progressPercent = computed(() => Math.round((completedDays.value / 7) * 100))

async function loadOnboarding() {
  loading.value = true
  try {
    const response = await api.get<{ data: Onboarding }>('/onboarding')
    onboarding.value = response.data
  } finally {
    loading.value = false
  }
}

async function completeDay(day: number) {
  try {
    const response = await api.patch<{ data: Onboarding }>(`/onboarding/day/${day}`, {})
    onboarding.value = response.data
  } catch (e) {
    console.error(e)
  }
}

async function handleAction(step: typeof steps[0]) {
  await completeDay(step.day)
  if (step.route) {
    router.push(step.route)
  }
}

function isDayDone(day: number): boolean {
  if (!onboarding.value) return false
  return onboarding.value[`day${day}` as keyof Onboarding] as boolean
}

onMounted(loadOnboarding)
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white">
    <header class="bg-gray-900 border-b border-gray-800 px-6 py-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <img src="/logo.png" alt="PDV Visil" class="w-8 h-8 rounded-lg" />
        <span class="text-xl font-bold">PDV Visil</span>
      </div>
      <button @click="router.push('/dashboard')" class="text-sm text-gray-400 hover:text-white transition">
        Ir para o Dashboard
      </button>
    </header>

    <main class="max-w-2xl mx-auto p-6">
      <div class="text-center mb-8">
        <h2 class="text-3xl font-bold mb-2">Bem-vindo ao PDV Visil! 🎉</h2>
        <p class="text-gray-400">Complete os 7 passos para dominar o sistema</p>
      </div>

      <!-- Barra de progresso -->
      <div class="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm text-gray-400">Progresso</span>
          <span class="text-sm font-semibold">{{ completedDays }}/7 concluidos</span>
        </div>
        <div class="w-full bg-gray-800 rounded-full h-3">
          <div
            class="bg-blue-600 h-3 rounded-full transition-all duration-500"
            :style="{ width: progressPercent + '%' }"
          ></div>
        </div>
        <p class="text-xs text-gray-500 mt-2">{{ progressPercent }}% completo</p>
      </div>

      <!-- Conquista final -->
      <div
        v-if="onboarding?.completedAt"
        class="bg-green-500/10 border border-green-500 rounded-xl p-4 mb-6 text-center"
      >
        <span class="text-3xl">🏆</span>
        <p class="text-green-400 font-bold mt-2">Parabens! Voce completou o onboarding!</p>
        <p class="text-gray-400 text-sm mt-1">Agora voce e um expert no PDV Visil!</p>
      </div>

      <!-- Steps -->
      <div class="space-y-3">
        <div
          v-for="step in steps"
          :key="step.day"
          :class="isDayDone(step.day) ? 'border-green-500/30 bg-green-500/5' : 'border-gray-800'"
          class="bg-gray-900 border rounded-xl p-4 transition"
        >
          <div class="flex items-start gap-4">
            <div
              :class="isDayDone(step.day) ? 'bg-green-500' : 'bg-gray-700'"
              class="w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0"
            >
              <span v-if="isDayDone(step.day)">✓</span>
              <span v-else>{{ step.icon }}</span>
            </div>
            <div class="flex-1">
              <div class="flex items-center gap-2 mb-1">
                <span class="text-xs text-gray-500">Dia {{ step.day }}</span>
                <span v-if="isDayDone(step.day)" class="text-xs text-green-400 font-medium">Concluido!</span>
              </div>
              <h3 class="font-semibold text-white">{{ step.title }}</h3>
              <p class="text-sm text-gray-400 mt-1">{{ step.description }}</p>

              <button
                v-if="!isDayDone(step.day)"
                @click="handleAction(step)"
                class="mt-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
              >
                {{ step.action }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>