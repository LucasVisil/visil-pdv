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