import { db } from '../db'
import { api } from './api'

interface Product {
  id: string
  tenantId: string
  name: string
  ean: string | null
  salePrice: number
  stock: number
  minStock: number
  updatedAt: string
}

interface Customer {
  id: string
  tenantId: string
  name: string
  phone: string | null
  updatedAt: string
}

// Sincroniza produtos e clientes do servidor para o IndexedDB
export async function syncFromServer() {
  try {
    const [productsRes, customersRes] = await Promise.all([
      api.get<{ data: Product[] }>('/products'),
      api.get<{ data: Customer[] }>('/customers'),
    ])

    await db.products.clear()
    await db.products.bulkPut(productsRes.data.map(p => ({
      id: p.id,
      tenantId: p.tenantId,
      name: p.name,
      ean: p.ean,
      salePrice: Number(p.salePrice),
      stock: p.stock,
      minStock: p.minStock,
      updatedAt: p.updatedAt,
    })))

    await db.customers.clear()
    await db.customers.bulkPut(customersRes.data.map(c => ({
      id: c.id,
      tenantId: c.tenantId,
      name: c.name,
      phone: c.phone,
      updatedAt: c.updatedAt,
    })))

    console.log('Sincronizacao concluida')
    return true
  } catch {
    console.log('Offline - usando dados locais')
    return false
  }
}

// Envia vendas pendentes para o servidor
export async function syncPendingSales() {
  const pending = await db.pendingSales.where('synced').equals(0).toArray()

  for (const sale of pending) {
    try {
      await api.post('/sales', {
        customerId: sale.customerId,
        payment: sale.payment,
        discount: sale.discount,
        items: sale.items,
      })

      await db.pendingSales.update(sale.id!, { synced: true })
      console.log(`Venda ${sale.tempId} sincronizada`)
    } catch {
      console.log(`Falha ao sincronizar venda ${sale.tempId}`)
    }
  }
}

// Verifica se está online
export function isOnline() {
  return navigator.onLine
}