import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function productRoutes(app: FastifyInstance) {
  // Listar produtos
  app.get('/products', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const products = await prisma.product.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    })

    return reply.send({ data: products })
  })

  // Buscar produto por ID
  app.get('/products/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }

    const product = await prisma.product.findFirst({
      where: { id, tenantId, isActive: true },
    })

    if (!product) {
      return reply.status(404).send({ error: 'Produto não encontrado' })
    }

    return reply.send({ data: product })
  })

  // Criar produto
  app.post('/products', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { name, ean, costPrice, salePrice, stock, minStock } = request.body as {
      name: string
      ean?: string
      costPrice: number
      salePrice: number
      stock?: number
      minStock?: number
    }

    const initialStock = stock ?? 0

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          tenantId,
          name,
          ean,
          costPrice,
          salePrice,
          stock: initialStock,
          minStock: minStock ?? 5,
        },
      })

      // Log de movimentacao: cadastro inicial com estoque > 0 conta como ENTRADA
      if (initialStock > 0) {
        await tx.stockMovement.create({
          data: {
            tenantId,
            productId: created.id,
            type: 'ENTRADA',
            quantity: initialStock,
            reason: 'Cadastro inicial',
          },
        })
      }

      return created
    })

    return reply.status(201).send({ data: product })
  })

  // Atualizar produto
  app.put('/products/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }
    const body = request.body as {
      name?: string
      ean?: string
      costPrice?: number
      salePrice?: number
      stock?: number
      minStock?: number
    }

    const existing = await prisma.product.findFirst({
      where: { id, tenantId, isActive: true },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Produto não encontrado' })
    }

    // Se o estoque foi alterado manualmente, calcula o delta pra logar a movimentacao
    let stockDelta = 0
    if (typeof body.stock === 'number' && body.stock !== existing.stock) {
      stockDelta = body.stock - existing.stock
    }

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: body,
      })

      if (stockDelta !== 0) {
        await tx.stockMovement.create({
          data: {
            tenantId,
            productId: id,
            // Aumento manual = ENTRADA (reposicao). Reducao manual = AJUSTE (perda/correcao).
            type: stockDelta > 0 ? 'ENTRADA' : 'AJUSTE',
            quantity: Math.abs(stockDelta),
            reason: stockDelta > 0 ? 'Reposicao manual' : 'Ajuste/perda manual',
          },
        })
      }

      return updated
    })

    return reply.send({ data: product })
  })

  // Deletar produto (soft delete)
  app.delete('/products/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }

    const existing = await prisma.product.findFirst({
      where: { id, tenantId, isActive: true },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Produto não encontrado' })
    }

    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    })

    return reply.send({ message: 'Produto removido com sucesso' })
  })
}