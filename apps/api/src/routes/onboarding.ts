import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function onboardingRoutes(app: FastifyInstance) {
  // Buscar onboarding do tenant
  app.get('/onboarding', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    let onboarding = await prisma.onboarding.findUnique({
      where: { tenantId },
    })

    if (!onboarding) {
      onboarding = await prisma.onboarding.create({
        data: { tenantId },
      })
    }

    return reply.send({ data: onboarding })
  })

  // Marcar dia como concluido
  app.patch('/onboarding/day/:day', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { day } = request.params as { day: string }

    const dayField = `day${day}` as keyof {
      day1: boolean; day2: boolean; day3: boolean; day4: boolean
      day5: boolean; day6: boolean; day7: boolean
    }

    const validDays = ['1', '2', '3', '4', '5', '6', '7']
    if (!validDays.includes(day)) {
      return reply.status(400).send({ error: 'Dia invalido' })
    }

    let onboarding = await prisma.onboarding.findUnique({ where: { tenantId } })

    if (!onboarding) {
      onboarding = await prisma.onboarding.create({ data: { tenantId } })
    }

    const updated = await prisma.onboarding.update({
      where: { tenantId },
      data: { [dayField]: true },
    })

    // Verifica se todos os dias foram concluidos
    const allDone = updated.day1 && updated.day2 && updated.day3 &&
      updated.day4 && updated.day5 && updated.day6 && updated.day7

    if (allDone && !updated.completedAt) {
      await prisma.onboarding.update({
        where: { tenantId },
        data: { completedAt: new Date() },
      })
    }

    return reply.send({ data: updated })
  })
}