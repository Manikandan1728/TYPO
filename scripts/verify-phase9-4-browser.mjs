import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/phase9_4');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching browser for Phase 9.4 verification...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--use-gl=swiftshader', '--no-sandbox']
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }
  });

  const page = await context.newPage();

  async function snap(filename, delayMs = 1200) {
    await page.waitForTimeout(delayMs);
    const target = path.join(SCREENSHOT_DIR, filename);
    await page.screenshot({ path: target, fullPage: false });
    console.log(`Saved screenshot: ${filename}`);
  }

  try {
    // 1. Premium Landing Page
    console.log('Visiting landing page as guest...');
    await page.goto('http://127.0.0.1:5173/');
    await page.waitForSelector('text=Write. Type. Compete.', { timeout: 15000 });
    await snap('01_landing_page.png', 1500);

    // 2. Guest Navigation Check (No Leaderboard or Performance Lab)
    await snap('02_guest_navigation.png', 800);

    // 3. Guest Accessing Protected Route /leaderboards -> Redirected to /login
    console.log('Attempting guest access to /leaderboards...');
    await page.goto('http://127.0.0.1:5173/leaderboards');
    await page.waitForURL(/.*\/login/, { timeout: 15000 });
    await page.waitForSelector('text=TYPO Account', { timeout: 15000 });
    await snap('03_login_page_redirect.png', 1200);

    // Register / Sign-in with a fresh verified test account
    const testUsername = `user_p94_${Date.now().toString(36).slice(-6)}`;
    const testEmail = `${testUsername}@typo-test.app`;
    const testPass = 'Ultra-Secure-Passphrase-2026!';

    console.log(`Registering verified test account: ${testUsername}...`);
    await page.goto('http://127.0.0.1:5173/register');
    await page.waitForSelector('#reg-email', { timeout: 15000 });
    await page.fill('#reg-email', testEmail);
    await page.fill('#reg-username', testUsername);
    await page.fill('#reg-name', 'Test Pilot P94');
    await page.fill('#reg-password', testPass);
    await page.click('button[type="submit"]');

    // Wait for authenticated transition
    await page.waitForURL(/.*\/dashboard/, { timeout: 15000 });
    console.log('Successfully reached authenticated dashboard!');

    // 4. Authenticated Dashboard (Empty / clean state with real zero-state indicators)
    await page.waitForSelector('text=Welcome back', { timeout: 15000 });
    await snap('04_authenticated_dashboard.png', 1500);

    // 5. Authenticated Leaderboard Access
    console.log('Navigating to protected /leaderboards as authenticated user...');
    await page.goto('http://127.0.0.1:5173/leaderboards');
    await page.waitForSelector('text=Competitive Leaderboards', { timeout: 15000 });
    await snap('05_real_leaderboard.png', 1500);

    // 6. Top Speed Tab
    const speedTab = page.getByRole('button', { name: /Top Speed/i }).first();
    if (await speedTab.isVisible()) {
      await speedTab.click();
      await page.waitForTimeout(600);
    }
    await snap('06_top_speed_leaderboard.png', 1200);

    // 7. Friends League Tab
    const friendsTab = page.getByRole('button', { name: /Friends League/i }).first();
    if (await friendsTab.isVisible()) {
      await friendsTab.click();
      await page.waitForTimeout(600);
    }
    await snap('07_friends_leaderboard_empty.png', 1200);

    // 8. Performance Lab (Authenticated Only)
    console.log('Navigating to Performance Lab...');
    await page.goto('http://127.0.0.1:5173/analytics');
    await page.waitForSelector('text=Performance Lab', { timeout: 15000 });
    await snap('08_performance_lab.png', 1500);

    // 9. Premium Garage Showroom (Regression Check)
    console.log('Navigating to /garage...');
    await page.goto('http://127.0.0.1:5173/garage');
    await page.waitForSelector('text=Garage & Customization', { timeout: 15000 });
    await snap('09_premium_garage.png', 2000);

    // 10. Mobile Leaderboards Viewport (390 x 844)
    console.log('Capturing mobile leaderboard view...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:5173/leaderboards');
    await page.waitForSelector('text=Competitive Leaderboards', { timeout: 15000 });
    await snap('10_mobile_leaderboard.png', 1500);

    console.log('All 10 Phase 9.4 Playwright screenshots captured successfully!');
  } catch (err) {
    console.error('Error during Phase 9.4 screenshot capture:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

capture();
