// ─── Tenant ───────────────────────────────────────────────
export interface Tenant {
  id: string
  name: string
  slug: string
  plan: 'essencial' | 'comercio_local' | 'parceiro_visil'
  isActive: boolean
  createdAt: Date
}

// ─── Usuário ──────────────────────────────────────────────
export interface User {
  id: string
  tenantId: string
  name: string
  email: string
  role: 'owner' | 'admin' | 'operator'
  isActive: boolean
  createdAt: Date
}

// ─── Resposta padrão da API ───────────────────────────────
export interface ApiResponse<T> {
  data: T
  message?: string
  error?: string
}

// ─── Paginação ────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  perPage: number
  totalPages: number
}