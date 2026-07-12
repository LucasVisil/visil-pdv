<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '../services/api'
import AppLayout from '../layouts/AppLayout.vue'

interface Settings {
  id: string
  storeName: string | null
  storeAddress: string | null
  storePhone: string | null
  storeLogo: string | null
  receiptFooter: string | null
  cardPixFeeRate: number | string | null
  simplesNacionalRate: number | string | null
}

const settings = ref<Settings | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')

const form = ref({
  storeName: '',
  storeAddress: '',
  storePhone: '',
  receiptFooter: '',
  storeLogo: '',
  cardPixFeeRate: 2,
  simplesNacionalRate: 4,
})

function handleLogoUpload(event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.files?.[0]) return
  const file = input.files[0]
  const reader = new FileReader()
  reader.onload = (e) => {
    form.value.storeLogo = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

async function loadSettings() {
  loading.value = true
  try {
    const response = await api.get<{ data: Settings }>('/settings')
    settings.value = response.data
    form.value = {
      storeName: response.data.storeName ?? '',
      storeAddress: response.data.storeAddress ?? '',
      storePhone: response.data.storePhone ?? '',
      receiptFooter: response.data.receiptFooter ?? '',
      storeLogo: response.data.storeLogo ?? '',
      cardPixFeeRate: response.data.cardPixFeeRate != null ? Number(response.data.cardPixFeeRate) : 2,
      simplesNacionalRate: response.data.simplesNacionalRate != null ? Number(response.data.simplesNacionalRate) : 4,
    }
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao carregar configuracoes'
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    await api.put('/settings', form.value)
    success.value = 'Configuracoes salvas com sucesso!'
    setTimeout(() => success.value = '', 3000)
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Erro ao salvar configuracoes'
  } finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <AppLayout>
    <div class="max-w-2xl">
      <h2 class="text-2xl font-semibold mb-6">Configuracoes da Loja</h2>

      <div v-if="error" class="bg-red-500/10 border border-red-500 text-red-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ error }}
      </div>

      <div v-if="success" class="bg-green-500/10 border border-green-500 text-green-400 rounded-lg px-4 py-3 mb-4 text-sm">
        {{ success }}
      </div>

      <div v-if="loading" class="text-gray-400">Carregando...</div>

      <div v-else class="space-y-6">
        <div class="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 class="text-lg font-semibold mb-4">Informacoes da Loja</h3>
          <div class="space-y-4">
            <div>
              <label class="text-sm text-gray-400 block mb-1">Nome da Loja *</label>
              <input
                v-model="form.storeName"
                type="text"
                placeholder="Ex: Mercadinho do Joao"
                class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Endereco</label>
              <input
                v-model="form.storeAddress"
                type="text"
                placeholder="Ex: Rua das Flores, 123 - Centro"
                class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Telefone</label>
              <input
                v-model="form.storePhone"
                type="text"
                placeholder="Ex: (11) 99999-9999"
                class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Logo da Loja</label>
              <div class="flex items-center gap-4">
                <div v-if="form.storeLogo" class="w-16 h-16 rounded-lg overflow-hidden border border-gray-700">
                  <img :src="form.storeLogo" alt="Logo" class="w-full h-full object-contain bg-gray-800" />
                </div>
                <div v-else class="w-16 h-16 rounded-lg border border-gray-700 bg-gray-800 flex items-center justify-center text-gray-500 text-xs text-center">
                  Sem logo
                </div>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    @change="handleLogoUpload"
                    class="hidden"
                    id="logo-upload"
                  />
                  <label
                    for="logo-upload"
                    class="bg-gray-800 hover:bg-gray-700 text-white text-sm px-4 py-2 rounded-lg cursor-pointer transition"
                  >
                    Escolher imagem
                  </label>
                  <p class="text-xs text-gray-500 mt-1">PNG, JPG ou SVG. Max 2MB.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 class="text-lg font-semibold mb-1">Taxas do Holerite Mensal</h3>
          <p class="text-sm text-gray-400 mb-4">Usadas no calculo do Faturamento Liquido em Relatorios &gt; Holerite Mensal</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="text-sm text-gray-400 block mb-1">Taxa Cartao / PIX (%)</label>
              <input
                v-model.number="form.cardPixFeeRate"
                type="number"
                step="0.01"
                min="0"
                placeholder="Ex: 2.00"
                class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p class="text-xs text-gray-500 mt-1">Aplicada sobre vendas em PIX, Credito e Debito</p>
            </div>
            <div>
              <label class="text-sm text-gray-400 block mb-1">Taxa Simples Nacional (%)</label>
              <input
                v-model.number="form.simplesNacionalRate"
                type="number"
                step="0.01"
                min="0"
                placeholder="Ex: 4.00"
                class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p class="text-xs text-gray-500 mt-1">Aplicada sobre o faturamento bruto total</p>
            </div>
          </div>
        </div>

        <div class="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h3 class="text-lg font-semibold mb-1">Cupom de Venda</h3>
          <p class="text-sm text-gray-400 mb-4">Mensagem exibida no rodape do cupom impresso</p>
          <div>
            <label class="text-sm text-gray-400 block mb-1">Mensagem de Rodape</label>
            <textarea
              v-model="form.receiptFooter"
              rows="3"
              placeholder="Ex: Obrigado pela preferencia! Volte sempre!"
              class="w-full bg-gray-800 text-white rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div class="mt-4">
            <p class="text-xs text-gray-400 mb-2">Preview do cupom:</p>
            <div class="bg-white text-black rounded-lg p-4 font-mono text-xs max-w-xs">
              <div class="text-center mb-2">
                <img v-if="form.storeLogo" :src="form.storeLogo" alt="Logo" class="w-12 h-12 object-contain mx-auto mb-1" />
                <p class="font-bold text-sm">{{ form.storeName || 'Nome da Loja' }}</p>
                <p class="text-gray-600">{{ form.storeAddress || 'Endereco da loja' }}</p>
                <p class="text-gray-600">{{ form.storePhone || 'Telefone' }}</p>
              </div>
              <div class="border-t border-dashed border-gray-400 my-2"></div>
              <div class="space-y-1">
                <div class="flex justify-between">
                  <span>Produto x1</span>
                  <span>R$ 10,00</span>
                </div>
              </div>
              <div class="border-t border-dashed border-gray-400 my-2"></div>
              <div class="flex justify-between font-bold">
                <span>TOTAL</span>
                <span>R$ 10,00</span>
              </div>
              <div class="border-t border-dashed border-gray-400 my-2"></div>
              <p class="text-center text-gray-600 text-xs">{{ form.receiptFooter || 'Mensagem de rodape' }}</p>
            </div>
          </div>
        </div>

        <button
          @click="saveSettings"
          :disabled="saving"
          class="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition"
        >
          {{ saving ? 'Salvando...' : 'Salvar Configuracoes' }}
        </button>
      </div>
    </div>
  </AppLayout>
</template>
