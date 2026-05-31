import { FastifyInstance } from 'fastify'
import { prisma } from '../prisma.js'
import { authenticate } from '../middlewares/auth.js'

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/dashboard', { preHandler: authenticate }, async (request, reply) => {
    const { tenantId } = request.user as { tenantId: string }

    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)

    const [
      salesToday,
      salesMonth,
      allProducts,
      overdueDebts,
      pendingExpenses,
      totalCustomers,
    ] = await Promise.all([
      // Vendas do dia
      prisma.sale.findMany({
        where: {
          tenantId,
          status: 'COMPLETED',
          createdAt: { gte: startOfDay },
        },
      }),

      // Vendas do mes
      prisma.sale.findMany({
        where: {
          tenantId,
          status: 'COMPLETED',
          createdAt: { gte: startOfMonth, lte: endOfMonth },
        },
      }),

      // Todos os produtos ativos (filtro de estoque baixo feito em JS)
      // Nao e possivel comparar duas colunas diretamente no Prisma where
      prisma.product.findMany({
        where: { tenantId, isActive: true },
        select: { id: true, name: true, stock: true, minStock: true },
      }),

      // Fiados vencidos
      prisma.debtParcel.findMany({
        where: {
          status: 'OVERDUE',
          debt: { tenantId },
        },
        include: {
          debt: { include: { customer: { select: { name: true } } } },
        },
      }),

      // Despesas pendentes
      prisma.expense.findMany({
        where: { tenantId, isPaid: false },
      }),

      // Total de clientes ativos
      prisma.customer.count({
        where: { tenantId, isActive: true },
      }),
    ])

    // Filtra produtos com estoque <= minStock em JavaScript
    const productsLowStock = allProducts.filter((p) => p.stock <= p.minStock)

    const totalVendasHoje = salesToday.reduce((sum, s) => sum + Number(s.total), 0)
    const totalVendasMes = salesMonth.reduce((sum, s) => sum + Number(s.total), 0)
    const totalDespesasPendentes = pendingExpenses.reduce((sum, e) => sum + Number(e.amount), 0)

    // Semaforo de vendas do dia
    let semaforoVendas: 'green' | 'yellow' | 'red' = 'green'
    if (salesToday.length === 0) semaforoVendas = 'red'
    else if (totalVendasHoje < 100) semaforoVendas = 'yellow'

    // Semaforo de estoque
    let semaforoEstoque: 'green' | 'yellow' | 'red' = 'green'
    if (productsLowStock.length > 5) semaforoEstoque = 'red'
    else if (productsLowStock.length > 0) semaforoEstoque = 'yellow'

    // Semaforo de fiado
    let semaforoFiado: 'green' | 'yellow' | 'red' = 'green'
    if (overdueDebts.length > 3) semaforoFiado = 'red'
    else if (overdueDebts.length > 0) semaforoFiado = 'yellow'

    // Semaforo financeiro
    let semaforoFinanceiro: 'green' | 'yellow' | 'red' = 'green'
    if (totalDespesasPendentes > totalVendasMes) semaforoFinanceiro = 'red'
    else if (totalDespesasPendentes > 0) semaforoFinanceiro = 'yellow'

    return reply.send({
      data: {
        vendas: {
          hoje: totalVendasHoje,
          qtdHoje: salesToday.length,
          mes: totalVendasMes,
          qtdMes: salesMonth.length,
          semaforo: semaforoVendas,
        },
        estoque: {
          produtosComEstoqueBaixo: productsLowStock.length,
          produtos: productsLowStock,
          semaforo: semaforoEstoque,
        },
        fiado: {
          parcelasVencidas: overdueDebts.length,
          semaforo: semaforoFiado,
        },
        financeiro: {
          despesasPendentes: totalDespesasPendentes,
          qtdDespesas: pendingExpenses.length,
          semaforo: semaforoFinanceiro,
        },
        clientes: {
          total: totalCustomers,
        },
      },
    })
  })
}
