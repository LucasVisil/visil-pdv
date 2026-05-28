import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function expenseRoutes(app: FastifyInstance) {
  // Listar despesas
  app.get('/expenses', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const expenses = await prisma.expense.findMany({
      where: { tenantId },
      orderBy: { dueDate: 'asc' },
    })

    return reply.send({ data: expenses })
  })

  // Criar despesa
  app.post('/expenses', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { description, amount, dueDate } = request.body as {
      description: string
      amount: number
      dueDate: string
    }

    const expense = await prisma.expense.create({
      data: {
        tenantId,
        description,
        amount,
        dueDate: new Date(dueDate),
      },
    })

    return reply.status(201).send({ data: expense })
  })

  // Marcar como paga
  app.patch('/expenses/:id/pay', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }

    const existing = await prisma.expense.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Despesa nao encontrada' })
    }

    if (existing.isPaid) {
      return reply.status(400).send({ error: 'Despesa ja paga' })
    }

    const expense = await prisma.expense.update({
      where: { id },
      data: { isPaid: true, paidAt: new Date() },
    })

    return reply.send({ data: expense })
  })

  // Atualizar despesa
  app.put('/expenses/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }
    const { description, amount, dueDate } = request.body as {
      description?: string
      amount?: number
      dueDate?: string
    }

    const existing = await prisma.expense.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Despesa nao encontrada' })
    }

    const expense = await prisma.expense.update({
      where: { id },
      data: {
        description,
        amount,
        dueDate: dueDate ? new Date(dueDate) : undefined,
      },
    })

    return reply.send({ data: expense })
  })

  // Deletar despesa
  app.delete('/expenses/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }

    const existing = await prisma.expense.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Despesa nao encontrada' })
    }

    await prisma.expense.delete({ where: { id } })

    return reply.send({ message: 'Despesa removida com sucesso' })
  })

  // Resumo financeiro
  app.get('/expenses/summary', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    const [expenses, sales, debts] = await Promise.all([
      prisma.expense.findMany({ where: { tenantId } }),
      prisma.sale.findMany({
        where: {
          tenantId,
          status: 'COMPLETED',
          createdAt: { gte: startOfMonth, lte: endOfMonth },
        },
      }),
      prisma.debt.findMany({
        where: { tenantId, status: { not: 'PAID' } },
      }),
    ])

    const totalReceitas = sales.reduce((sum, s) => sum + Number(s.total), 0)
    const totalDespesas = expenses.filter(e => e.isPaid).reduce((sum, e) => sum + Number(e.amount), 0)
    const totalDespesasPendentes = expenses.filter(e => !e.isPaid).reduce((sum, e) => sum + Number(e.amount), 0)
    const totalFiadoPendente = debts.reduce((sum, d) => sum + Number(d.totalAmount), 0)
    const totalPendente = totalDespesasPendentes + totalFiadoPendente
    const saldo = totalReceitas - totalDespesas

    return reply.send({
      data: {
        totalReceitas,
        totalDespesas,
        totalPendente,
        saldo,
      },
    })
  })
}