<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

onMounted(async () => {
  const token = route.query.token as string
  const name = route.query.name as string
  const email = route.query.email as string
  const tenantName = route.query.tenantName as string
  const plan = route.query.plan as string

  if (token) {
    localStorage.setItem('pdv_token', token)
    localStorage.setItem('pdv_user', JSON.stringify({ id: '', name, email, role: 'OWNER' }))
    localStorage.setItem('pdv_tenant', JSON.stringify({ id: '', name: tenantName, slug: '', plan }))
    window.location.href = '/dashboard'
  } else {
    router.push('/login')
  }
})
</script>

<template>
  <div class="min-h-screen bg-gray-950 flex items-center justify-center">
    <div class="text-center">
      <div class="text-4xl mb-4">⏳</div>
      <p class="text-white text-lg">Autenticando...</p>
    </div>
  </div>
</template>