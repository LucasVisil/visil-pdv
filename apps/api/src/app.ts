import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { prisma } from './prisma.js'
import { authRoutes } from './routes/auth.js'
import { productRoutes } from './routes/products.js'
import { customerRoutes } from './routes/customers.js'
import { saleRoutes } from './routes/sales.js'
import { fiadoRoutes } from './routes/fiado.js'
import { expenseRoutes } from './routes/expenses.js'
import { dashboardRoutes } from './routes/dashboard.js'
import { settingsRoutes } from './routes/settings.js'
import { adminRoutes } from './routes/admin.js'
import { googleRoutes } from './routes/google.js'
import { onboardingRoutes } from './routes/onboarding.js'

export function buildApp() {
  const app = Fastify({
    logger: true,
    bodyLimit: 10485760,
  })

  app.register(cors, {
    origin: ['http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })

  app.register(jwt, {
    secret: process.env.JWT_SECRET ?? 'visil-pdv-secret',
  })

  app.get('/health', async () => {
    return { status: 'ok', app: 'PDV Visil API', version: '1.0.0' }
  })

  app.get('/health/db', async () => {
    await prisma.$queryRaw`SELECT 1`
    return { status: 'ok', database: 'conectado' }
  })

  app.register(authRoutes)
  app.register(productRoutes)
  app.register(customerRoutes)
  app.register(saleRoutes)
  app.register(fiadoRoutes)
  app.register(expenseRoutes)
  app.register(dashboardRoutes)
  app.register(settingsRoutes)
  app.register(adminRoutes)
  app.register(googleRoutes)
  app.register(onboardingRoutes)

  return app
}