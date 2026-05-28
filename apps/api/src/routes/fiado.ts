import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function fiadoRoutes(app: FastifyInstance) {
  app.get('/fiado', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const debts = await prisma.debt.findMany({
      where: { tenantId },
      include: {
        customer: { select: { name: true, phone: true } },
        parcelas: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return reply.send({ data: debts })
  })

  app.get('/fiado/customer/:customerId', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { customerId } = request.params as { customerId: string }

    const debts = await prisma.debt.findMany({
      where: { tenantId, customerId, status: { not: 'PAID' } },
      include: { parcelas: true },
      orderBy: { createdAt: 'desc' },
    })

    return reply.send({ data: debts })
  })

  app.post('/fiado', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { customerId, totalAmount, parcelas } = request.body as {
      customerId: string
      totalAmount: number
      parcelas: { amount: number; dueDate: string }[]
    }

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, tenantId, isActive: true },
    })

    if (!customer) {
      return reply.status(404).send({ error: 'Cliente nao encontrado' })
    }

    const debt = await prisma.debt.create({
      data: {
        tenantId,
        customerId,
        totalAmount,
        parcelas: {
          create: parcelas.map((p) => ({
            amount: p.amount,
            dueDate: new Date(p.dueDate),
          })),
        },
      },
      include: { parcelas: true, customer: { select: { name: true } } },
    })

    return reply.status(201).send({ data: debt })
  })

  app.patch('/fiado/parcel/:parcelId/pay', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { parcelId } = request.params as { parcelId: string }

    const parcel = await prisma.debtParcel.findFirst({
      where: { id: parcelId, debt: { tenantId } },
      include: { debt: { include: { parcelas: true } } },
    })

    if (!parcel) {
      return reply.status(404).send({ error: 'Parcela nao encontrada' })
    }

    if (parcel.status === 'PAID') {
      return reply.status(400).send({ error: 'Parcela ja paga' })
    }

    await prisma.debtParcel.update({
      where: { id: parcelId },
      data: { status: 'PAID', paidAt: new Date() },
    })

    const allParcels = parcel.debt.parcelas
    const paidCount = allParcels.filter((p) => p.status === 'PAID' || p.id === parcelId).length
    const newDebtStatus = paidCount === allParcels.length ? 'PAID' : 'PARTIAL'

    await prisma.debt.update({
      where: { id: parcel.debtId },
      data: { status: newDebtStatus },
    })

    if (newDebtStatus === 'PAID' && parcel.debt.saleId) {
      await prisma.sale.update({
        where: { id: parcel.debt.saleId },
        data: { status: 'COMPLETED' },
      })
    }

    return reply.send({ message: 'Parcela paga com sucesso' })
  })

  app.post('/fiado/update-overdue', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    await prisma.debtParcel.updateMany({
      where: {
        status: 'PENDING',
        dueDate: { lt: new Date() },
        debt: { tenantId },
      },
      data: { status: 'OVERDUE' },
    })

    return reply.send({ message: 'Parcelas vencidas atualizadas' })
  })
}