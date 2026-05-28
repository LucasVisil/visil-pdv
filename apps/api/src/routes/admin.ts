import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

const ADMIN_EMAIL = 'consultoriadolucas@gmail.com'

async function adminOnly(request: any, reply: any) {
  await authenticate(request, reply)
  const { userId } = request.user as { userId: string }
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user || user.email !== ADMIN_EMAIL) {
    return reply.status(403).send({ error: 'Acesso negado' })
  }
}

export async function adminRoutes(app: FastifyInstance) {
  app.get('/admin/tenants', { preHandler: adminOnly }, async (request, reply) => {
    const tenants = await prisma.tenant.findMany({
      include: {
        users: { select: { id: true, name: true, email: true, role: true } },
        _count: {
          select: { products: true, customers: true, sales: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
    return reply.send({ data: tenants })
  })

  app.patch('/admin/tenants/:id/toggle', { preHandler: adminOnly }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return reply.status(404).send({ error: 'Loja nao encontrada' })
    const updated = await prisma.tenant.update({
      where: { id },
      data: { isActive: !tenant.isActive },
    })
    return reply.send({ data: updated })
  })

  app.patch('/admin/tenants/:id/approve', { preHandler: adminOnly }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return reply.status(404).send({ error: 'Loja nao encontrada' })
    const updated = await prisma.tenant.update({
      where: { id },
      data: { status: 'ACTIVE', isActive: true },
    })
    return reply.send({ data: updated })
  })

  app.patch('/admin/tenants/:id/reject', { preHandler: adminOnly }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return reply.status(404).send({ error: 'Loja nao encontrada' })
    const updated = await prisma.tenant.update({
      where: { id },
      data: { status: 'BLOCKED', isActive: false },
    })
    return reply.send({ data: updated })
  })

  app.patch('/admin/tenants/:id/plan', { preHandler: adminOnly }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { plan } = request.body as { plan: string }
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return reply.status(404).send({ error: 'Loja nao encontrada' })
    const updated = await prisma.tenant.update({
      where: { id },
      data: { plan: plan as any },
    })
    return reply.send({ data: updated })
  })

  // Inadimplencia — avançar fase
  app.patch('/admin/tenants/:id/inadimplencia', { preHandler: adminOnly }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return reply.status(404).send({ error: 'Loja nao encontrada' })

    const novaFase = Math.min((tenant.inadimplenciaFase ?? 0) + 1, 3)

    let updateData: any = {
      inadimplenciaFase: novaFase,
      inadimplenciaAt: new Date(),
    }

    // Fase 2 — reduz para plano Essencial
    if (novaFase === 2) {
      updateData.plan = 'ESSENCIAL'
    }

    // Fase 3 — bloqueia loja
    if (novaFase === 3) {
      updateData.isActive = false
      updateData.status = 'BLOCKED'
    }

    const updated = await prisma.tenant.update({ where: { id }, data: updateData })
    return reply.send({ data: updated })
  })

  // Inadimplencia — regularizar
  app.patch('/admin/tenants/:id/regularizar', { preHandler: adminOnly }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const tenant = await prisma.tenant.findUnique({ where: { id } })
    if (!tenant) return reply.status(404).send({ error: 'Loja nao encontrada' })

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        inadimplenciaFase: 0,
        inadimplenciaAt: null,
        isActive: true,
        status: 'ACTIVE',
      },
    })
    return reply.send({ data: updated })
  })

  app.get('/admin/summary', { preHandler: adminOnly }, async (request, reply) => {
    const [totalTenants, activeTenants, pendingTenants, totalSales, totalUsers, inadimplentes] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      prisma.tenant.count({ where: { status: 'PENDING' } }),
      prisma.sale.count({ where: { status: 'COMPLETED' } }),
      prisma.user.count(),
      prisma.tenant.count({ where: { inadimplenciaFase: { gt: 0 } } }),
    ])

    const tenantsByPlan = await prisma.tenant.groupBy({
      by: ['plan'],
      _count: true,
    })

    return reply.send({
      data: {
        totalTenants,
        activeTenants,
        pendingTenants,
        inactiveTenants: totalTenants - activeTenants - pendingTenants,
        totalSales,
        totalUsers,
        inadimplentes,
        tenantsByPlan,
      },
    })
  })
}