<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="min-h-screen bg-gray-950 flex items-center justify-center">
    <div class="text-center">
      <h1 class="text-4xl font-bold text-white mb-2">PDV Visil</h1>
      <p class="text-gray-400 mb-8">Sistema de ponto de venda para pequenos comércios</p>
      <button
        @click="router.push('/login')"
        class="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-lg transition"
      >
        Entrar
      </button>
    </div>
  </div>
</template>