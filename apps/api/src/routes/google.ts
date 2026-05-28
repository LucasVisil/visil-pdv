import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'

export async function googleRoutes(app: FastifyInstance) {
  // Redireciona para o Google
  app.get('/auth/google', async (request, reply) => {
    const clientId = process.env.GOOGLE_CLIENT_ID
    const callbackUrl = process.env.GOOGLE_CALLBACK_URL
    const scope = 'openid email profile'

    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${callbackUrl}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline`

    return reply.redirect(url)
  })

  // Callback do Google
  app.get('/auth/google/callback', async (request, reply) => {
    const { code } = request.query as { code: string }
    const frontendUrl = process.env.CORS_ORIGIN ?? 'http://localhost:5174'

    if (!code) {
      return reply.redirect(`${frontendUrl}/login?error=google_failed`)
    }

    try {
      // Troca o code pelo token
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID!,
          client_secret: process.env.GOOGLE_CLIENT_SECRET!,
          redirect_uri: process.env.GOOGLE_CALLBACK_URL!,
          grant_type: 'authorization_code',
        }),
      })

      const tokenData = await tokenRes.json() as any

      // Busca os dados do usuário
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      })

      const googleUser = await userRes.json() as {
        id: string
        email: string
        name: string
        picture: string
      }

      // Verifica se já existe usuário com esse email
      let user = await prisma.user.findUnique({
        where: { email: googleUser.email },
        include: { tenant: true },
      })

      if (user) {
        // Usuário existente — verifica status
        if (user.tenant.status === 'PENDING') {
          return reply.redirect(`${frontendUrl}/login?error=pending`)
        }
        if (user.tenant.status === 'BLOCKED' || !user.tenant.isActive) {
          return reply.redirect(`${frontendUrl}/login?error=blocked`)
        }

        // Atualiza googleId se necessário
        if (!user.googleId) {
          await prisma.user.update({
            where: { id: user.id },
            data: { googleId: googleUser.id },
          })
        }

        const token = app.jwt.sign({
          userId: user.id,
          tenantId: user.tenantId,
          role: user.role,
        })

        return reply.redirect(`${frontendUrl}/auth/callback?token=${token}&name=${encodeURIComponent(user.name)}&email=${encodeURIComponent(user.email)}&tenantName=${encodeURIComponent(user.tenant.name)}&plan=${user.tenant.plan}`)
      }

      // Novo usuário — cria tenant com status PENDING
      const slug = googleUser.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        + '-' + Date.now()

      const tenant = await prisma.tenant.create({
        data: {
          name: googleUser.name + ' Loja',
          slug,
          status: 'PENDING',
          users: {
            create: {
              name: googleUser.name,
              email: googleUser.email,
              googleId: googleUser.id,
              role: 'OWNER',
            },
          },
        },
        include: { users: true },
      })

      return reply.redirect(`${frontendUrl}/login?error=pending_new`)

    } catch (err) {
      console.error('Google OAuth error:', err)
      return reply.redirect(`${frontendUrl}/login?error=google_failed`)
    }
  })
}