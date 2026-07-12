import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

// Resolve o periodo (inicio/fim) a partir de query params opcionais.
// Sem parametros, usa o mes corrente.
function resolvePeriod(start?: string, end?: string) {
  const now = new Date()
  const periodStart = start
    ? new Date(start)
    : new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0)
  const periodEnd = end
    ? new Date(new Date(end).setHours(23, 59, 59, 999))
    : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  return { periodStart, periodEnd }
}

// Calcula um preco promocional atrativo (abaixo do preco original, sempre acima do custo).
// Tenta margens decrescentes ate achar um preco que seja de fato um desconto real (<= 95% do preco original).
function calcPromoPrice(costPrice: number, salePrice: number) {
  const targetMargins = [0.35, 0.3, 0.25, 0.2, 0.15, 0.1]
  for (const margin of targetMargins) {
    const price = costPrice / (1 - margin)
    if (price < salePrice * 0.95) {
      return { promoPrice: Number(price.toFixed(2)), margin: Number((margin * 100).toFixed(1)) }
    }
  }
  // Fallback: nao tem espaco pra descontar com folga, usa margem minima viavel (10% sobre o custo)
  const fallback = costPrice * 1.1
  return {
    promoPrice: Number(fallback.toFixed(2)),
    margin: Number((((fallback - costPrice) / fallback) * 100).toFixed(1)),
  }
}

// Calcula os numeros do Holerite Mensal (usado tanto na previa quanto no fechamento definitivo)
async function computeHolerite(tenantId: string, month: number, year: number) {
  const monthStart = new Date(year, month - 1, 1, 0, 0, 0)
  const monthEnd = new Date(year, month, 0, 23, 59, 59)

  const settings = await prisma.tenantSettings.findUnique({ where: { tenantId } })
  const cardPixFeeRate = Number(settings?.cardPixFeeRate ?? 2)
  const simplesNacionalRate = Number(settings?.simplesNacionalRate ?? 4)

  const sales = await prisma.sale.findMany({
    where: {
      tenantId,
      createdAt: { gte: monthStart, lte: monthEnd },
      status: { not: 'CANCELLED' as any },
    },
    select: { total: true, payment: true },
  })

  const grossRevenue = sales.reduce((sum, s) => sum + Number(s.total), 0)

  // Taxa de cartao/PIX incide só sobre vendas processadas por essas formas (nao sobre dinheiro nem fiado)
  const nonCashRevenue = sales
    .filter((s) => ['PIX', 'CREDITO', 'DEBITO'].includes(s.payment))
    .reduce((sum, s) => sum + Number(s.total), 0)

  const saleItems = await prisma.saleItem.findMany({
    where: {
      sale: {
        tenantId,
        createdAt: { gte: monthStart, lte: monthEnd },
        status: { not: 'CANCELLED' as any },
      },
    },
    select: { quantity: true, product: { select: { costPrice: true } } },
  })
  const cmv = saleItems.reduce((sum, item) => sum + item.quantity * Number(item.product.costPrice), 0)

  const fees = Number((nonCashRevenue * (cardPixFeeRate / 100)).toFixed(2))
  const taxes = Number((grossRevenue * (simplesNacionalRate / 100)).toFixed(2))
  const netRevenue = Number((grossRevenue - cmv - fees - taxes).toFixed(2))

  // Saldo de Caixa = soma das vendas do mes (conforme definido)
  const cashBalance = Number(grossRevenue.toFixed(2))

  const activeProducts = await prisma.product.findMany({
    where: { tenantId, isActive: true },
    select: { stock: true, costPrice: true, salePrice: true },
  })
  const stockCostValue = activeProducts.reduce((sum, p) => sum + p.stock * Number(p.costPrice), 0)
  const stockSaleValue = activeProducts.reduce((sum, p) => sum + p.stock * Number(p.salePrice), 0)

  return {
    month,
    year,
    salesCount: sales.length,
    grossRevenue: Number(grossRevenue.toFixed(2)),
    cmv: Number(cmv.toFixed(2)),
    fees,
    taxes,
    netRevenue,
    cashBalance,
    stockValueCost: Number((cashBalance + stockCostValue).toFixed(2)),
    stockValueSale: Number((cashBalance + stockSaleValue).toFixed(2)),
    cardPixFeeRate,
    simplesNacionalRate,
  }
}

export async function analyticsRoutes(app: FastifyInstance) {
  // ── Pagina 1: Geral e Indicadores ──────────────────────────────────────
  app.get('/analytics/geral', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { start, end } = request.query as { start?: string; end?: string }
    const { periodStart, periodEnd } = resolvePeriod(start, end)

    const baseSaleWhere = {
      tenantId,
      createdAt: { gte: periodStart, lte: periodEnd },
      status: { not: 'CANCELLED' as any },
    }

    // Vendas por produto no periodo (usado tanto pro Top 5 quanto pro mais lucrativo)
    const salesByProduct = await prisma.saleItem.groupBy({
      by: ['productId'],
      where: { sale: baseSaleWhere },
      _sum: { quantity: true, total: true },
    })

    const productIds = salesByProduct.map((s) => s.productId)
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, costPrice: true },
    })
    const productMap = new Map(products.map((p) => [p.id, p]))

    const top5Products = [...salesByProduct]
      .sort((a, b) => (b._sum.quantity ?? 0) - (a._sum.quantity ?? 0))
      .slice(0, 5)
      .map((s) => ({
        productId: s.productId,
        name: productMap.get(s.productId)?.name ?? 'Produto removido',
        quantity: s._sum.quantity ?? 0,
        revenue: Number(s._sum.total ?? 0),
      }))

    // Produto mais lucrativo = maior (receita - custo) somado no periodo
    let mostProfitable: { productId: string; name: string; quantity: number; profit: number } | null = null
    let bestProfit = -Infinity
    for (const s of salesByProduct) {
      const product = productMap.get(s.productId)
      if (!product) continue
      const revenue = Number(s._sum.total ?? 0)
      const cost = Number(product.costPrice) * (s._sum.quantity ?? 0)
      const profit = revenue - cost
      if (profit > bestProfit) {
        bestProfit = profit
        mostProfitable = {
          productId: s.productId,
          name: product.name,
          quantity: s._sum.quantity ?? 0,
          profit: Number(profit.toFixed(2)),
        }
      }
    }

    // Dia com maior faturamento
    const bestDayResult = await prisma.$queryRaw<Array<{ day: Date; total: number }>>`
      SELECT DATE(createdAt) as day, SUM(total) as total
      FROM sales
      WHERE tenantId = ${tenantId}
        AND createdAt >= ${periodStart}
        AND createdAt <= ${periodEnd}
        AND status != 'CANCELLED'
      GROUP BY DATE(createdAt)
      ORDER BY total DESC
      LIMIT 1
    `
    const bestDay = bestDayResult[0]
      ? { date: bestDayResult[0].day, total: Number(bestDayResult[0].total) }
      : null

    // Maior comprador (Cliente VIP)
    const topCustomerGroup = await prisma.sale.groupBy({
      by: ['customerId'],
      where: { ...baseSaleWhere, customerId: { not: null } },
      _sum: { total: true },
      orderBy: { _sum: { total: 'desc' } },
      take: 1,
    })

    let topCustomer: { customerId: string; name: string; total: number } | null = null
    if (topCustomerGroup[0]?.customerId) {
      const customer = await prisma.customer.findUnique({
        where: { id: topCustomerGroup[0].customerId },
        select: { name: true },
      })
      topCustomer = {
        customerId: topCustomerGroup[0].customerId,
        name: customer?.name ?? 'Cliente removido',
        total: Number(topCustomerGroup[0]._sum.total ?? 0),
      }
    }

    return reply.send({
      data: {
        period: { start: periodStart, end: periodEnd },
        top5Products,
        mostProfitable,
        bestDay,
        topCustomer,
      },
    })
  })

  // ── Pagina 2: Estoque e Valorizacao ────────────────────────────────────
  app.get('/analytics/estoque', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { month, year } = request.query as { month?: string; year?: string }
    const now = new Date()
    const targetMonth = month ? parseInt(month) : now.getMonth() + 1
    const targetYear = year ? parseInt(year) : now.getFullYear()

    // Alerta de reposicao — comparacao feita em JS (evita bug conhecido de comparar
    // duas colunas da mesma linha direto no where do Prisma)
    const allProducts = await prisma.product.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, stock: true, minStock: true },
    })
    const alerts = allProducts
      .filter((p) => p.stock <= p.minStock)
      .sort((a, b) => a.stock - a.minStock - (b.stock - b.minStock))
      .map((p) => ({
        productId: p.id,
        name: p.name,
        stock: p.stock,
        minStock: p.minStock,
        status: p.stock === 0 ? 'Sem Estoque' : 'Repor Urgente',
      }))

    // Movimentacao semanal do mes: Semana 1 (01-07), Semana 2 (08-14) ...
    const monthEnd = new Date(targetYear, targetMonth, 0, 23, 59, 59)
    const monthStart = new Date(targetYear, targetMonth - 1, 1, 0, 0, 0)
    const lastDay = monthEnd.getDate()

    const movements = await prisma.stockMovement.findMany({
      where: { tenantId, createdAt: { gte: monthStart, lte: monthEnd } },
      select: { type: true, quantity: true, createdAt: true },
    })

    const weeks: { label: string; start: number; end: number }[] = []
    for (let d = 1; d <= lastDay; d += 7) {
      const weekEnd = Math.min(d + 6, lastDay)
      weeks.push({
        label: `Semana ${weeks.length + 1} (${String(d).padStart(2, '0')} a ${String(weekEnd).padStart(2, '0')})`,
        start: d,
        end: weekEnd,
      })
    }

    const weeklyMovement = weeks.map((w) => {
      const inWeek = movements.filter((m) => {
        const day = m.createdAt.getDate()
        return day >= w.start && day <= w.end
      })
      const entradas = inWeek.filter((m) => m.type === 'ENTRADA').reduce((s, m) => s + m.quantity, 0)
      const saidas = inWeek.filter((m) => m.type === 'SAIDA').reduce((s, m) => s + m.quantity, 0)
      const perdas = inWeek.filter((m) => m.type === 'AJUSTE').reduce((s, m) => s + m.quantity, 0)

      let status: string
      if (entradas === 0 && saidas === 0) status = 'Sem Movimento'
      else if (entradas === 0) status = 'Atencao'
      else if (entradas > saidas) status = 'Renovado'
      else status = 'Estavel'

      return { period: w.label, entradas, saidas, perdas, status }
    })

    return reply.send({ data: { alerts, weeklyMovement } })
  })

  // ── Pagina 3: Clientes e Campanhas ─────────────────────────────────────
  app.get('/analytics/clientes', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const now = new Date()
    const currentMonth = now.getMonth() + 1

    const birthdays = await prisma.$queryRaw<
      Array<{ id: string; name: string; phone: string | null; birthDate: Date }>
    >`
      SELECT id, name, phone, birthDate
      FROM customers
      WHERE tenantId = ${tenantId}
        AND isActive = 1
        AND birthDate IS NOT NULL
        AND MONTH(birthDate) = ${currentMonth}
      ORDER BY DAY(birthDate) ASC
    `

    const birthdayList = birthdays.map((c) => ({
      customerId: c.id,
      name: c.name,
      phone: c.phone,
      birthDate: c.birthDate,
      suggestion: 'Enviar cupom de 15% via WhatsApp',
    }))

    // Produtos de baixo giro nos ultimos 30 dias -> sugestao de promocao
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const soldQuantities = await prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        sale: { tenantId, createdAt: { gte: thirtyDaysAgo }, status: { not: 'CANCELLED' as any } },
      },
      _sum: { quantity: true },
    })
    const soldMap = new Map(soldQuantities.map((s) => [s.productId, s._sum.quantity ?? 0]))

    const activeProducts = await prisma.product.findMany({
      where: { tenantId, isActive: true, stock: { gt: 0 } },
      select: { id: true, name: true, costPrice: true, salePrice: true, stock: true },
    })

    const promotions = activeProducts
      .map((p) => ({ ...p, sold: soldMap.get(p.id) ?? 0 }))
      .sort((a, b) => a.sold - b.sold)
      .slice(0, 5)
      .map((p) => {
        const { promoPrice, margin } = calcPromoPrice(Number(p.costPrice), Number(p.salePrice))
        return {
          productId: p.id,
          name: p.name,
          cost: Number(p.costPrice),
          originalPrice: Number(p.salePrice),
          soldLast30Days: p.sold,
          promoPrice,
          margin,
        }
      })

    return reply.send({ data: { birthdays: birthdayList, promotions } })
  })

  // ── Pagina 4: Holerite Mensal ───────────────────────────────────────────
  app.get('/analytics/holerite', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { month, year } = request.query as { month?: string; year?: string }
    const now = new Date()
    const targetMonth = month ? parseInt(month) : now.getMonth() + 1
    const targetYear = year ? parseInt(year) : now.getFullYear()

    const closing = await prisma.monthlyClosing.findUnique({
      where: { tenantId_month_year: { tenantId, month: targetMonth, year: targetYear } },
    })

    if (closing) {
      return reply.send({
        data: {
          month: closing.month,
          year: closing.year,
          grossRevenue: Number(closing.grossRevenue),
          cmv: Number(closing.cmv),
          fees: Number(closing.fees),
          taxes: Number(closing.taxes),
          netRevenue: Number(closing.netRevenue),
          cashBalance: Number(closing.cashBalance),
          stockValueCost: Number(closing.stockValueCost),
          stockValueSale: Number(closing.stockValueSale),
          closed: true,
          closedAt: closing.closedAt,
        },
      })
    }

    const preview = await computeHolerite(tenantId, targetMonth, targetYear)
    return reply.send({ data: { ...preview, closed: false, closedAt: null } })
  })

  app.post('/analytics/holerite/close', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }
    const { month, year } = request.body as { month: number; year: number }

    if (!month || !year) {
      return reply.status(400).send({ error: 'Informe mes e ano' })
    }

    const existing = await prisma.monthlyClosing.findUnique({
      where: { tenantId_month_year: { tenantId, month, year } },
    })
    if (existing) {
      return reply.status(409).send({ error: 'Este mes ja foi fechado' })
    }

    const computed = await computeHolerite(tenantId, month, year)

    const closing = await prisma.monthlyClosing.create({
      data: {
        tenantId,
        month,
        year,
        grossRevenue: computed.grossRevenue,
        cmv: computed.cmv,
        fees: computed.fees,
        taxes: computed.taxes,
        netRevenue: computed.netRevenue,
        cashBalance: computed.cashBalance,
        stockValueCost: computed.stockValueCost,
        stockValueSale: computed.stockValueSale,
      },
    })

    return reply.status(201).send({ data: closing })
  })
}
