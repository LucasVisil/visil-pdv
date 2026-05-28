import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function customerRoutes(app: FastifyInstance) {
  // Listar clientes
  app.get('/customers', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const customers = await prisma.customer.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    })

    return reply.send({ data: customers })
  })

  // Buscar cliente por ID
  app.get('/customers/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }

    const customer = await prisma.customer.findFirst({
      where: { id, tenantId, isActive: true },
    })

    if (!customer) {
      return reply.status(404).send({ error: 'Cliente não encontrado' })
    }

    return reply.send({ data: customer })
  })

  // Criar cliente
  app.post('/customers', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { name, phone, email, birthDate } = request.body as {
      name: string
      phone?: string
      email?: string
      birthDate?: string
    }

    const customer = await prisma.customer.create({
      data: {
        tenantId,
        name,
        phone,
        email,
        birthDate: birthDate ? new Date(birthDate) : undefined,
      },
    })

    return reply.status(201).send({ data: customer })
  })

  // Atualizar cliente
  app.put('/customers/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }
    const { name, phone, email, birthDate } = request.body as {
      name?: string
      phone?: string
      email?: string
      birthDate?: string
    }

    const existing = await prisma.customer.findFirst({
      where: { id, tenantId, isActive: true },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Cliente não encontrado' })
    }

    const customer = await prisma.customer.update({
      where: { id },
      data: {
        name,
        phone,
        email,
        birthDate: birthDate ? new Date(birthDate) : undefined,
      },
    })

    return reply.send({ data: customer })
  })

  // Deletar cliente (soft delete)
  app.delete('/customers/:id', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { id } = request.params as { id: string }

    const existing = await prisma.customer.findFirst({
      where: { id, tenantId, isActive: true },
    })

    if (!existing) {
      return reply.status(404).send({ error: 'Cliente não encontrado' })
    }

    await prisma.customer.update({
      where: { id },
      data: { isActive: false },
    })

    return reply.send({ message: 'Cliente removido com sucesso' })
  })
}