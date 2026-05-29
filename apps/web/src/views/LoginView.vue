<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const errorMessages: Record<string, string> = {
  pending: 'Seu cadastro esta aguardando aprovacao. Entraremos em contato em breve.',
  pending_new: 'Cadastro realizado via Google! Aguardando aprovacao. Entraremos em contato em breve.',
  blocked: 'Sua loja esta suspensa. Entre em contato com o suporte.',
  google_failed: 'Erro ao autenticar com Google. Tente novamente.',
}

const routeError = new URLSearchParams(window.location.search).get('error')
if (routeError && errorMessages[routeError]) {
  error.value = errorMessages[routeError]
}

function loginWithGoogle() {
  const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3002'
  window.location.href = `${apiUrl}/auth/google`
}

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    router.push('/dashboard')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao fazer login'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-950 flex items-center justify-center px-4">
    <div class="bg-gray-900 rounded-2xl p-8 w-full max-w-md shadow-xl">

      <div class="text-center mb-6">
        <img src="/logo.png" alt="PDV Visil" class="w-16 h-16 rounded-xl mx-auto mb-3" />
        <h1 class="text-2xl font-bold text-white">PDV Visil</h1>
        <p class="text-gray-400 text-sm mt-1">Acesse sua conta</p>
      </div>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <!-- Botao Google -->
      <button
        @click="loginWithGoogle"
        class="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-800 font-semibold py-3 rounded-lg transition mb-4"
      >
        <svg class="w-5 h-5" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Entrar com Google
      </button>

      <div class="flex items-center gap-3 mb-4">
        <div class="flex-1 h-px bg-gray-700"></div>
        <span class="text-gray-500 text-sm">ou</span>
        <div class="flex-1 h-px bg-gray-700"></div>
      </div>

      <div class="space-y-4">
        <div>
          <label class="text-sm text-gray-400 mb-1 block">E-mail</label>
          <input
            v-model="email"
            type="email"
            placeholder="seu@email.com"
            class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label class="text-sm text-gray-400 mb-1 block">Senha</label>
          <input
            v-model="password"
            type="password"
            placeholder="••••••••"
            class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            @keyup.enter="handleLogin"
          />
        </div>
        <button
          @click="handleLogin"
          :disabled="loading"
          class="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition"
        >
          {{ loading ? 'Entrando...' : 'Entrar' }}
        </button>
      </div>

      <p class="text-center text-gray-500 text-sm mt-4">
        Nao tem conta?
        <button @click="router.push('/register')" class="text-blue-400 hover:text-blue-300">
          Solicitar cadastro
        </button>
      </p>
    </div>
  </div>
</template>