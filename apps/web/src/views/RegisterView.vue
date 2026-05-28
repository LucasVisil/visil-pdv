<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

const form = ref({
  tenantName: '',
  name: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
})

const error = ref('')
const loading = ref(false)
const success = ref(false)

async function handleRegister() {
  error.value = ''

  if (!form.value.tenantName || !form.value.name || !form.value.email || !form.value.password) {
    error.value = 'Preencha todos os campos obrigatorios'
    return
  }

  if (form.value.password !== form.value.confirmPassword) {
    error.value = 'As senhas nao conferem'
    return
  }

  if (form.value.password.length < 6) {
    error.value = 'A senha deve ter pelo menos 6 caracteres'
    return
  }

  loading.value = true
  try {
    await auth.register({
      name: form.value.name,
      email: form.value.email,
      password: form.value.password,
      tenantName: form.value.tenantName,
    })
    success.value = true
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao cadastrar'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-950 flex items-center justify-center px-4">
    <div class="bg-gray-900 rounded-2xl p-8 w-full max-w-md shadow-xl">

      <!-- Logo -->
      <div class="text-center mb-6">
        <img src="/logo.png" alt="PDV Visil" class="w-16 h-16 rounded-xl mx-auto mb-3" />
        <h1 class="text-2xl font-bold text-white">PDV Visil</h1>
        <p class="text-gray-400 text-sm mt-1">Cadastre sua loja</p>
      </div>

      <!-- Sucesso -->
      <div v-if="success" class="text-center">
        <div class="text-5xl mb-4">⏳</div>
        <h2 class="text-xl font-bold text-white mb-2">Cadastro realizado!</h2>
        <p class="text-gray-400 text-sm mb-6">
          Seu cadastro foi enviado e está aguardando aprovação. 
          Você receberá um contato em breve.
        </p>
        <p class="text-gray-500 text-xs mb-6">
          Dúvidas? Entre em contato pelo WhatsApp:<br/>
          <span class="text-blue-400">(11) 98702-8524</span>
        </p>
        <button
          @click="router.push('/login')"
          class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
        >
          Voltar ao Login
        </button>
      </div>

      <!-- Formulário -->
      <div v-else>
        <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
          {{ error }}
        </div>

        <div class="space-y-4">
          <div>
            <label class="text-sm text-gray-400 block mb-1">Nome da Loja *</label>
            <input
              v-model="form.tenantName"
              type="text"
              placeholder="Ex: Mercadinho do Joao"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="text-sm text-gray-400 block mb-1">Seu Nome *</label>
            <input
              v-model="form.name"
              type="text"
              placeholder="Ex: Joao Silva"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="text-sm text-gray-400 block mb-1">Telefone</label>
            <input
              v-model="form.phone"
              type="text"
              placeholder="(11) 99999-9999"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="text-sm text-gray-400 block mb-1">E-mail *</label>
            <input
              v-model="form.email"
              type="email"
              placeholder="seu@email.com"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="text-sm text-gray-400 block mb-1">Senha *</label>
            <input
              v-model="form.password"
              type="password"
              placeholder="Minimo 6 caracteres"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="text-sm text-gray-400 block mb-1">Confirmar Senha *</label>
            <input
              v-model="form.confirmPassword"
              type="password"
              placeholder="Repita a senha"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              @keyup.enter="handleRegister"
            />
          </div>
        </div>

        <button
          @click="handleRegister"
          :disabled="loading"
          class="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition mt-6"
        >
          {{ loading ? 'Cadastrando...' : 'Solicitar Cadastro' }}
        </button>

        <p class="text-center text-gray-500 text-sm mt-4">
          Ja tem conta?
          <button @click="router.push('/login')" class="text-blue-400 hover:text-blue-300">
            Entrar
          </button>
        </p>
      </div>
    </div>
  </div>
</template>