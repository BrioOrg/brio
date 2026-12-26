import path from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@brio/api-client', '@brio/content'],
  // Self-contained server for the Docker image (web/Dockerfile). The tracing root is
  // the monorepo root so workspace packages are bundled into the output.
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
  // Dev only: the browser calls the API on its own origin (ADR 0024 §5), so `next dev`
  // proxies /api to the backend the way Caddy does in a deployed environment. Built
  // images never carry this rewrite.
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return []
    const backend = process.env.API_INTERNAL_URL ?? 'http://localhost:8080'
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }]
  },
  // The app only: since Next 16 the build also type-checks the test files, which Next 15 skipped.
  typescript: { tsconfigPath: 'tsconfig.build.json' },
  // `next dev` would write an AGENTS.md here; the repo's own rules live in .claude/.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The sign-in pages change with the session (ADR 0036 §5), so the browser must ask again on every
  // visit, the Back button's included. `force-dynamic` covers the pages themselves; this covers the
  // redirect Next answers to its own background requests, which Back would otherwise replay.
  async headers() {
    return [
      {
        source:
          '/:page(connexion|inscription|commencer|rejoindre|mot-de-passe-oublie|changer-mot-de-passe)',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ]
  },
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
    }
    return config
  },
}

export default nextConfig
