import Dexie, { type Table } from 'dexie'

export interface LocalProduct {
  id: string
  tenantId: string
  name: string
  ean: string | null
  salePrice: number
  stock: number
  minStock: number
  updatedAt: string
}

export interface LocalCustomer {
  id: string
  tenantId: string
  name: string
  phone: string | null
  updatedAt: string
}

export interface LocalSale {
  id?: number
  tempId: string
  tenantId: string
  customerId: string | null
  payment: string
  discount: number
  total: number
  items: {
    productId: string
    name: string
    quantity: number
    unitPrice: number
    total: number
  }[]
  createdAt: string
  synced: boolean
}

export class PdvDatabase extends Dexie {
  products!: Table<LocalProduct>
  customers!: Table<LocalCustomer>
  pendingSales!: Table<LocalSale>

  constructor() {
    super('pdv-visil-db')

    this.version(1).stores({
      products: 'id, tenantId, name, ean',
      customers: 'id, tenantId, name',
      pendingSales: '++id, tempId, tenantId, synced, createdAt',
    })
  }
}

export const db = new PdvDatabase()