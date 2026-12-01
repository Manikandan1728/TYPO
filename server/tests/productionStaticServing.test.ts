import fs from 'fs'
import path from 'path'
import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../src/app.js'
import { inMemoryDb, setTestDatabaseStore } from '../src/db/databaseStore.js'
import { isTrustedRequestOrigin } from '../src/utils/originPolicy.js'
import { config } from '../src/config/env.js'

const distDir = path.resolve(process.cwd(), '../dist')
const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'))

describe('Production Static Asset Serving & Same-Origin Policy', () => {
  beforeEach(() => {
    inMemoryDb.clear()
    setTestDatabaseStore(inMemoryDb)
  })

  it('trusts same-origin requests behind TLS proxy even when FRONTEND_ORIGIN is different', () => {
    const originalNodeEnv = config.NODE_ENV
    config.NODE_ENV = 'production'
    try {
      expect(
        isTrustedRequestOrigin({
          origin: 'https://typo-zls2.onrender.com',
          host: 'typo-zls2.onrender.com',
          forwardedProto: 'https',
          secure: false,
        }),
      ).toBe(true)

      expect(
        isTrustedRequestOrigin({
          origin: 'https://malicious-attacker.com',
          host: 'typo-zls2.onrender.com',
          forwardedProto: 'https',
          secure: false,
        }),
      ).toBe(false)
    } finally {
      config.NODE_ENV = originalNodeEnv
    }
  })

  it('does not throw HTTP 500 on API calls from untrusted origins and blocks untrusted CSRF writes in production', async () => {
    const originalNodeEnv = config.NODE_ENV
    config.NODE_ENV = 'production'
    try {
      const getRes = await request(app)
        .get('/api/v1/health/live')
        .set('Origin', 'https://untrusted-site.example')
        .set('Host', 'typo-zls2.onrender.com')
      expect(getRes.status).toBe(200)
      expect(getRes.headers['access-control-allow-origin']).toBeUndefined()

      const postRes = await request(app)
        .post('/api/v1/auth/login')
        .set('Origin', 'https://untrusted-site.example')
        .set('Host', 'typo-zls2.onrender.com')
        .send({ login: 'user', password: 'password' })
      expect(postRes.status).toBe(403)
      expect(postRes.body.code).toBe('CSRF_REJECTED')
    } finally {
      config.NODE_ENV = originalNodeEnv
    }
  })

  it.skipIf(!hasBuiltDist)('serves compiled JS, CSS, and SVG assets with HTTP 200 and proper MIME types even with Render Origin header', async () => {
    const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8')
    const jsMatches = [...indexHtml.matchAll(/src="(\/assets\/[^"]+\.js)"|href="(\/assets\/[^"]+\.js)"/g)]
      .map((m) => m[1] || m[2])
      .filter(Boolean)
    const cssMatches = [...indexHtml.matchAll(/href="(\/assets\/[^"]+\.css)"/g)]
      .map((m) => m[1])
      .filter(Boolean)

    expect(jsMatches.length).toBeGreaterThan(0)
    expect(cssMatches.length).toBeGreaterThan(0)

    const originalNodeEnv = config.NODE_ENV
    config.NODE_ENV = 'production'
    try {
      for (const jsPath of jsMatches) {
        const res = await request(app)
          .get(jsPath)
          .set('Origin', 'https://typo-zls2.onrender.com')
          .set('Host', 'typo-zls2.onrender.com')
          .set('X-Forwarded-Proto', 'https')
        expect(res.status).toBe(200)
        expect(res.headers['content-type']).toMatch(/javascript/)
      }

      for (const cssPath of cssMatches) {
        const res = await request(app)
          .get(cssPath)
          .set('Origin', 'https://typo-zls2.onrender.com')
          .set('Host', 'typo-zls2.onrender.com')
          .set('X-Forwarded-Proto', 'https')
        expect(res.status).toBe(200)
        expect(res.headers['content-type']).toMatch(/text\/css/)
      }

      const svgRes = await request(app)
        .get('/favicon.svg')
        .set('Origin', 'https://typo-zls2.onrender.com')
        .set('Host', 'typo-zls2.onrender.com')
      expect(svgRes.status).toBe(200)
      expect(svgRes.headers['content-type']).toMatch(/image\/svg\+xml/)
    } finally {
      config.NODE_ENV = originalNodeEnv
    }
  })

  it.skipIf(!hasBuiltDist)('returns HTTP 404 for missing assets instead of index.html or HTTP 500 JSON', async () => {
    const missingAssetRes = await request(app).get('/assets/nonexistent-bundle-12345.js')
    expect(missingAssetRes.status).toBe(404)
    expect(missingAssetRes.headers['content-type']).not.toMatch(/text\/html/)
    expect(missingAssetRes.headers['content-type']).not.toMatch(/application\/json/)

    const missingCssRes = await request(app).get('/assets/nonexistent-style-12345.css')
    expect(missingCssRes.status).toBe(404)

    const missingRootJsRes = await request(app).get('/nonexistent.js')
    expect(missingRootJsRes.status).toBe(404)
  })

  it.skipIf(!hasBuiltDist)('serves SPA index.html for frontend deep routes and 404 JSON for missing API routes', async () => {
    const spaRes = await request(app).get('/writing/arena')
    expect(spaRes.status).toBe(200)
    expect(spaRes.headers['content-type']).toMatch(/text\/html/)
    expect(spaRes.text).toContain('<div id="root"></div>')

    const apiMissingRes = await request(app).get('/api/v1/nonexistent-route')
    expect(apiMissingRes.status).toBe(404)
    expect(apiMissingRes.headers['content-type']).toMatch(/application\/json/)
    expect(apiMissingRes.body.code).toBe('NOT_FOUND')
  })
})
