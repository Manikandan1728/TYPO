import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/phase9_3');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching browser for Phase 9.3 verification...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=swiftshader', '--no-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });

  const page = await context.newPage();

  // Helper to wait and screenshot
  async function snap(filename, delayMs = 1200) {
    await page.waitForTimeout(delayMs);
    const target = path.join(SCREENSHOT_DIR, filename);
    await page.screenshot({ path: target, fullPage: false });
    console.log(`Saved screenshot: ${filename}`);
  }

  try {
    // 1. Default Garage View
    console.log('Navigating to /garage...');
    await page.goto('http://127.0.0.1:5173/garage');
    await page.waitForSelector('text=Garage & Customization', { timeout: 15000 });
    await snap('01_garage_default_view.png', 2000);

    // 2. Starter Vehicle Front Three-Quarter (Isometric Cam)
    const isoBtn = page.getByRole('button', { name: 'isometric' });
    if (await isoBtn.isVisible()) {
      await isoBtn.click();
    }
    await snap('02_starter_vehicle_front_three_quarter.png', 1500);

    // 3. Side View
    const sideBtn = page.getByRole('button', { name: 'side' });
    if (await sideBtn.isVisible()) {
      await sideBtn.click();
    }
    await snap('03_side_view.png', 1500);

    // 4. Rear View
    const rearBtn = page.getByRole('button', { name: 'rear' });
    if (await rearBtn.isVisible()) {
      await rearBtn.click();
    }
    await snap('04_rear_view.png', 1500);

    // Switch back to isometric for paint customization
    if (await isoBtn.isVisible()) {
      await isoBtn.click();
    }
    await page.waitForTimeout(600);

    // 5. Paint Customization: Midnight Black
    const paintTab = page.getByRole('button', { name: /Paint/i }).first();
    if (await paintTab.isVisible()) {
      await paintTab.click();
      await page.waitForTimeout(400);
      const blackPaint = page.getByRole('button', { name: /Midnight Black/i }).first();
      if (await blackPaint.isVisible()) {
        await blackPaint.click();
      }
    }
    await snap('05_black_paint.png', 1200);

    // 6. Paint Customization: Arctic White / Metallic
    const whitePaint = page.getByRole('button', { name: /Arctic White/i }).first();
    if (await whitePaint.isVisible()) {
      await whitePaint.click();
    }
    await snap('06_metallic_paint.png', 1200);

    // 7. Rim / Wheel Customization
    const wheelTab = page.getByRole('button', { name: /Rims/i }).first();
    if (await wheelTab.isVisible()) {
      await wheelTab.click();
      await page.waitForTimeout(400);
      const turbineWheel = page.getByRole('button', { name: /Turbine Blade/i }).first();
      if (await turbineWheel.isVisible()) {
        await turbineWheel.click();
      }
    }
    await snap('07_rim_customization.png', 1200);

    // 8. Flagship Vehicle Preview (APEX)
    const vehiclesTab = page.getByRole('button', { name: /Vehicles/i }).first();
    if (await vehiclesTab.isVisible()) {
      await vehiclesTab.click();
      await page.waitForTimeout(400);
      const apexCard = page.getByRole('button', { name: /APEX/i }).first();
      if (await apexCard.isVisible()) {
        await apexCard.click();
      }
    }
    await snap('08_flagship_vehicle_preview.png', 1500);

    // 9. Solo Racing View
    console.log('Navigating to /arena...');
    await page.goto('http://127.0.0.1:5173/arena');
    await page.waitForSelector('text=TYPING ARENA', { timeout: 15000 });
    // Switch to 3D track if toggle is available
    const switch3d = page.getByRole('button', { name: /3D Circuit/i }).first();
    if (await switch3d.isVisible()) {
      await switch3d.click();
    }
    await snap('09_solo_racing_view.png', 2000);

    // 10. Multiplayer Racing View
    console.log('Navigating to /multiplayer...');
    await page.goto('http://127.0.0.1:5173/multiplayer');
    await page.waitForSelector('text=Real-Time Racing Network', { timeout: 15000 });
    await snap('10_multiplayer_racing_view.png', 2000);

    // 11. Mobile Garage Viewport (390 x 844 iPhone 14 Pro)
    console.log('Capturing mobile view...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:5173/garage');
    await page.waitForSelector('text=Garage & Customization', { timeout: 15000 });
    await snap('11_mobile_garage.png', 2000);

    // 12. Low Graphics / 2D Vector Fallback Mode
    console.log('Capturing 2D vector fallback mode...');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('http://127.0.0.1:5173/garage');
    await page.waitForSelector('text=Garage & Customization', { timeout: 15000 });
    const toggle3d2d = page.getByRole('button', { name: /3D WebGL/i }).first();
    if (await toggle3d2d.isVisible()) {
      await toggle3d2d.click();
    }
    await snap('12_low_graphics_mode.png', 1500);

    console.log('All 12 Playwright screenshots captured successfully!');
  } catch (err) {
    console.error('Error capturing screenshots:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

capture();
