import { buildApp } from './app.js'

const app = buildApp()

const port = Number(process.env.PORT) || 3002
const host = '0.0.0.0'

app.listen({ port, host }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  console.log(`🚀 PDV Visil API rodando em http://localhost:${port}`)
})