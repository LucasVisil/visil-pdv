import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function settingsRoutes(app: FastifyInstance) {
  // Buscar configurações
  app.get('/settings', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    let settings = await prisma.tenantSettings.findUnique({
      where: { tenantId },
    })

    if (!settings) {
      const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } })
      settings = await prisma.tenantSettings.create({
        data: {
          tenantId,
          storeName: tenant?.name ?? '',
          receiptFooter: 'Obrigado pela preferencia!',
        },
      })
    }

    return reply.send({ data: settings })
  })

  // Atualizar configurações
  app.put('/settings', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { storeName, storeAddress, storePhone, receiptFooter } = request.body as {
      storeName?: string
      storeAddress?: string
      storePhone?: string
      receiptFooter?: string
    }

    const settings = await prisma.tenantSettings.upsert({
      where: { tenantId },
      update: { storeName, storeAddress, storePhone, receiptFooter },
      create: { tenantId, storeName, storeAddress, storePhone, receiptFooter },
    })

    return reply.send({ data: settings })
  })
}