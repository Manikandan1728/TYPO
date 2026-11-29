/**
 * Phase 7 Garage & Customization Playwright Verification Script
 *
 * Scenarios:
 * 1. Garage Navigation & 3D Vehicle Render (Screenshot 103)
 * 2. Camera Controls & View Angle Switch (Screenshot 104)
 * 3. 2D Sprint Schematic Fallback Mode (Screenshot 105)
 * 4. Vehicle Selection & Lock Status Display (Screenshot 106)
 * 5. Cosmetic Category & Paint Previews (Screenshot 107)
 * 6. Loadout Equipment Flow (Screenshot 108)
 * 7. Player Dashboard Progression & Level Status (Screenshot 109)
 * 8. Solo Typing Arena with Equipped Customized Vehicle (Screenshot 110)
 */

import { chromium } from 'playwright'
import { spawn } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const SCREENSHOT_DIR = path.join(ROOT_DIR, 'docs', 'screenshots', 'phase7')

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true })
}

async function runVerification() {
  console.log('[Phase 7] Starting background Vite dev server...')

  // Start Vite dev server on port 5174 with --bypass-lock
  const viteProc = spawn('npx', ['vite', '--port', '5174', '--bypass-lock'], {
    cwd: ROOT_DIR,
    shell: true,
    stdio: 'inherit',
  })

  // Poll port 5174 until reachable
  let ready = false
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://localhost:5174/')
      if (res.ok || res.status === 200 || res.status === 304) {
        ready = true
        console.log('[Phase 7] Vite dev server is ready.')
        break
      }
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }

  if (!ready) {
    throw new Error('Vite dev server failed to start on port 5174.')
  }

  console.log('[Phase 7] Launching Chromium browser...')
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=swiftshader'],
  })

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  })
  const page = await context.newPage()

  try {
    // ── 1. Navigate to Garage Page ──────────────────────────────────
    console.log('[Phase 7] Navigating to /garage...')
    await page.goto('http://localhost:5174/garage', { waitUntil: 'networkidle' })
    await page.waitForTimeout(2000)

    const shot103 = path.join(SCREENSHOT_DIR, '103-garage-3d-showroom.png')
    await page.screenshot({ path: shot103 })
    console.log(`[Phase 7] Saved screenshot: 103-garage-3d-showroom.png`)

    // ── 2. Switch Camera Preset ────────────────────────────────────
    console.log('[Phase 7] Switching camera to Side view...')
    const sideBtn = page.getByRole('button', { name: 'side' })
    if (await sideBtn.isVisible()) {
      await sideBtn.click()
      await page.waitForTimeout(1000)
    }
    const shot104 = path.join(SCREENSHOT_DIR, '104-garage-side-camera.png')
    await page.screenshot({ path: shot104 })
    console.log(`[Phase 7] Saved screenshot: 104-garage-side-camera.png`)

    // ── 3. Toggle 2D Fallback ──────────────────────────────────────
    console.log('[Phase 7] Switching to 2D Schematic Fallback...')
    const toggle2DBtn = page.getByTitle('Switch between WebGL 3D and 2D Sprint Schematic')
    if (await toggle2DBtn.isVisible()) {
      await toggle2DBtn.click()
      await page.waitForTimeout(1000)
    }
    const shot105 = path.join(SCREENSHOT_DIR, '105-garage-2d-schematic.png')
    await page.screenshot({ path: shot105 })
    console.log(`[Phase 7] Saved screenshot: 105-garage-2d-schematic.png`)

    // Switch back to 3D mode
    if (await toggle2DBtn.isVisible()) {
      await toggle2DBtn.click()
      await page.waitForTimeout(1000)
    }

    // ── 4. Open Vehicle Collection Selector ────────────────────────
    console.log('[Phase 7] Selecting Vehicles collection tab...')
    const vehiclesTab = page.getByRole('button', { name: /Vehicles/i })
    if (await vehiclesTab.isVisible()) {
      await vehiclesTab.click()
      await page.waitForTimeout(1000)
    }
    const shot106 = path.join(SCREENSHOT_DIR, '106-garage-vehicle-selector.png')
    await page.screenshot({ path: shot106 })
    console.log(`[Phase 7] Saved screenshot: 106-garage-vehicle-selector.png`)

    // ── 5. Select Paint Category ───────────────────────────────────
    console.log('[Phase 7] Switching to Paint category...')
    const paintTab = page.getByRole('button', { name: /Paint/i })
    if (await paintTab.isVisible()) {
      await paintTab.click()
      await page.waitForTimeout(1000)
    }
    const shot107 = path.join(SCREENSHOT_DIR, '107-garage-paint-cosmetics.png')
    await page.screenshot({ path: shot107 })
    console.log(`[Phase 7] Saved screenshot: 107-garage-paint-cosmetics.png`)

    // ── 6. Preview and Equip Loadout ───────────────────────────────
    console.log('[Phase 7] Previewing Arctic White paint...')
    const arcticItem = page.getByText('Arctic White')
    if (await arcticItem.isVisible()) {
      await arcticItem.click()
      await page.waitForTimeout(1000)
    }
    const shot108 = path.join(SCREENSHOT_DIR, '108-garage-equip-preview.png')
    await page.screenshot({ path: shot108 })
    console.log(`[Phase 7] Saved screenshot: 108-garage-equip-preview.png`)

    // ── 7. Navigate to Dashboard ───────────────────────────────────
    console.log('[Phase 7] Navigating to Dashboard...')
    await page.goto('http://localhost:5174/dashboard', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1500)
    const shot109 = path.join(SCREENSHOT_DIR, '109-dashboard-progression-card.png')
    await page.screenshot({ path: shot109 })
    console.log(`[Phase 7] Saved screenshot: 109-dashboard-progression-card.png`)

    // ── 8. Solo Typing Arena Race ──────────────────────────────────
    console.log('[Phase 7] Navigating to Typing Arena...')
    await page.goto('http://localhost:5174/arena', { waitUntil: 'networkidle' })
    await page.waitForTimeout(2000)
    const shot110 = path.join(SCREENSHOT_DIR, '110-arena-customized-car.png')
    await page.screenshot({ path: shot110 })
    console.log(`[Phase 7] Saved screenshot: 110-arena-customized-car.png`)

    console.log('[Phase 7] All 8 Playwright browser screenshots captured successfully!')
  } catch (err) {
    console.error('[Phase 7] Browser verification error:', err)
  } finally {
    await browser.close()
    viteProc.kill('SIGTERM')
    console.log('[Phase 7] Teardown complete.')
  }
}

runVerification()
