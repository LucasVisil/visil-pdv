import dns from 'node:dns'
import { buildApp } from './app.js'

// Forca resolucao IPv6 primeiro - necessario para Railway Private Networking
dns.setDefaultResultOrder('ipv6first')

const app = buildApp()
const port = Number(process.env.PORT) || 3002
const host = '::'

app.listen({ port, host }, (err) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  console.log(`PDV Visil API rodando em http://localhost:${port}`)
})