import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function saleRoutes(app: FastifyInstance) {
  // Listar vendas
  app.get('/sales', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const sales = await prisma.sale.findMany({
      where: { tenantId },
      include: {
        customer: { select: { name: true } },
        user: { select: { name: true } },
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    return reply.send({ data: sales })
  })

  // Criar venda
  app.post('/sales', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId, userId } = request.user as { tenantId: string; userId: string }

    const { customerId, payment, discount, items } = request.body as {
      customerId?: string
      payment: string
      discount?: number
      items: { productId: string; quantity: number; unitPrice: number }[]
    }

    if (!items || items.length === 0) {
      return reply.status(400).send({ error: 'Adicione pelo menos um produto' })
    }

    // Verifica estoque de todos os itens
    for (const item of items) {
      const product = await prisma.product.findFirst({
        where: { id: item.productId, tenantId, isActive: true },
      })

      if (!product) {
        return reply.status(404).send({ error: `Produto não encontrado` })
      }

      if (product.stock < item.quantity) {
        return reply.status(400).send({
          error: `Estoque insuficiente para ${product.name}. Disponível: ${product.stock}`,
        })
      }
    }

    const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const finalTotal = total - (discount ?? 0)

    // Cria venda + itens + baixa estoque em transação ACID
    const sale = await prisma.$transaction(async (tx) => {
      const newSale = await tx.sale.create({
        data: {
          tenantId,
          userId,
          customerId: customerId || null,
          total: finalTotal,
          discount: discount ?? 0,
          payment: payment as any,
          status: payment === 'FIADO' ? 'FIADO' : 'COMPLETED',
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.unitPrice * item.quantity,
            })),
          },
        },
        include: {
          items: { include: { product: { select: { name: true } } } },
          customer: { select: { name: true } },
        },
      })

      // Baixa estoque
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        })
      }

      return newSale
    })

    return reply.status(201).send({ data: sale })
  })
}