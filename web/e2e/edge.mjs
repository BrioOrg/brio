/**
 * Edge of the e2e stack: one origin, as Caddy gives a deployed environment (deploy/Caddyfile).
 * `/api/*` goes to the fake backend, everything else to the built Next.js server, which this
 * script starts from `.next/standalone`, as web/Dockerfile does. Run `next build` first.
 *
 * Plain Node `http`, no dependency.
 */
import { spawn } from 'node:child_process'
import { cpSync, existsSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.EDGE_PORT)
const NEXT_PORT = Number(process.env.NEXT_PORT)
const BACKEND = new URL(process.env.API_INTERNAL_URL)

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const standalone = path.join(web, '.next/standalone/web')
const server = path.join(standalone, 'server.js')
if (!existsSync(server)) {
  console.error('No production build: run `pnpm --filter web build` first.')
  process.exit(1)
}
// The standalone output leaves these two out: the Dockerfile copies them next to the server.
cpSync(path.join(web, '.next/static'), path.join(standalone, '.next/static'), { recursive: true })
cpSync(path.join(web, 'public'), path.join(standalone, 'public'), { recursive: true })

const next = spawn(process.execPath, [server], {
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(NEXT_PORT),
    // As in web/Dockerfile. With a precise address, Next redirects to that address and its own
    // port instead of the origin the browser is on.
    HOSTNAME: '0.0.0.0',
  },
})
next.on('exit', (code) => process.exit(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    next.kill(signal)
    process.exit(0)
  })
}

http
  .createServer((req, res) => {
    const target = req.url.startsWith('/api/')
      ? { hostname: BACKEND.hostname, port: BACKEND.port }
      : { hostname: '127.0.0.1', port: NEXT_PORT }
    const upstream = http.request(
      { ...target, path: req.url, method: req.method, headers: req.headers },
      (answer) => {
        res.writeHead(answer.statusCode, answer.rawHeaders)
        answer.pipe(res)
      }
    )
    upstream.on('error', () => {
      if (res.headersSent) res.destroy()
      else res.writeHead(502).end()
    })
    // A page left before its answer: let go of the upstream request too.
    res.on('close', () => upstream.destroy())
    req.pipe(upstream)
  })
  .listen(PORT)
