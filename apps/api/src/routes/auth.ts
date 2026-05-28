import { FastifyInstance } from 'fastify'
import bcrypt from 'bcryptjs'
import { prisma } from '../prisma.js'

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (request, reply) => {
    const { name, email, password, tenantName } = request.body as {
      name: string
      email: string
      password: string
      tenantName: string
    }

    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return reply.status(400).send({ error: 'E-mail ja cadastrado' })
    }

    const slug = tenantName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')

    const existingTenant = await prisma.tenant.findUnique({ where: { slug } })
    if (existingTenant) {
      return reply.status(400).send({ error: 'Nome de comercio ja existe' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const tenant = await prisma.tenant.create({
      data: {
        name: tenantName,
        slug,
        status: 'PENDING',
        users: {
          create: {
            name,
            email,
            password: hashedPassword,
            role: 'OWNER',
          },
        },
      },
      include: { users: true },
    })

    const user = tenant.users[0]
    const token = app.jwt.sign({
      userId: user.id,
      tenantId: tenant.id,
      role: user.role,
    })

    return reply.status(201).send({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug, plan: tenant.plan, status: tenant.status },
    })
  })

  app.post('/auth/login', async (request, reply) => {
    const { email, password } = request.body as {
      email: string
      password: string
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { tenant: true },
    })

    if (!user || !user.password) {
      return reply.status(401).send({ error: 'Credenciais invalidas' })
    }

    if (!user.isActive) {
      return reply.status(403).send({ error: 'Usuario inativo' })
    }

    if (user.tenant.status === 'PENDING') {
      return reply.status(403).send({ error: 'Cadastro aguardando aprovacao. Entre em contato com o suporte.' })
    }

    if (!user.tenant.isActive || user.tenant.status === 'BLOCKED') {
      return reply.status(403).send({ error: 'Loja suspensa. Entre em contato com o suporte.' })
    }

    const validPassword = await bcrypt.compare(password, user.password)
    if (!validPassword) {
      return reply.status(401).send({ error: 'Credenciais invalidas' })
    }

    const token = app.jwt.sign({
      userId: user.id,
      tenantId: user.tenantId,
      role: user.role,
    })

    return reply.send({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      tenant: { id: user.tenant.id, name: user.tenant.name, slug: user.tenant.slug, plan: user.tenant.plan },
    })
  })
}