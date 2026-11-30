import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/phase9_5');
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching browser for Phase 9.5 verification...');
  const browser = await chromium.launch({
    headless: true,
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
    // 1. Pre-session integrity notice in setup modal
    console.log('Navigating to /writing/arena...');
    await page.goto('http://127.0.0.1:5173/writing/arena');
    await page.waitForSelector('text=Manual Typing Integrity', { timeout: 15000 });
    await snap('01_pre_session_integrity_notice.png', 1000);

    // Start session from setup modal
    const startBtn = page.getByRole('button', { name: /Generate AI Topic & Start/i });
    await startBtn.click();

    // In TOPIC_PREVIEW step, click 'Begin Writing Sprint'
    console.log('Waiting for topic preview...');
    await page.waitForSelector('text=Suggested Approach', { timeout: 20000 });
    const beginBtn = page.getByRole('button', { name: /Begin Writing Sprint/i });
    if (await beginBtn.isVisible()) {
      await beginBtn.click();
    }

    // Wait for ArenaEditor
    console.log('Waiting for ArenaEditor...');
    await page.waitForSelector('textarea[placeholder*="Compose your original arguments"]', { timeout: 15000 });
    await snap('02_active_arena_editor.png', 1200);

    // 2. Trigger blocked paste notification toast via keyboard shortcut (Ctrl+V)
    const textarea = page.locator('textarea[placeholder*="Compose your original arguments"]');
    await textarea.click();
    await page.keyboard.press('Control+v');
    await page.waitForSelector('text=Paste is disabled in Writing Arena', { timeout: 5000 });
    await snap('03_blocked_paste_toast.png', 500);

    // 3. Type an original valid essay manually
    console.log('Typing essay manually into ArenaEditor...');
    const essaySentences = [
      'The epistemological implications of artificial autonomy require rigorous examination of intentionality and causal reasoning.',
      'Contemporary transformer models demonstrate remarkable statistical proficiency across varied human linguistic tasks.',
      'However true computational understanding demands an ability to generalize across novel counterfactual domains.',
      'As machine learning architectures evolve towards recursive self-improvement societies must balance innovation with safety guarantees.',
      'Empirical observation indicates that automated systems produce optimal outcomes when guided by transparent and explainable objectives.'
    ];

    for (const sentence of essaySentences) {
      await textarea.type(sentence + ' ', { delay: 15 });
    }

    await snap('04_manual_typing_completed.png', 1000);

    // 4. Submit essay and capture evaluation report
    console.log('Submitting essay for evaluation...');
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER PAGEERROR:', err.message));
    page.on('request', req => {
      if (req.url().includes('/api/v1/evaluations')) {
        console.log('EVALUATION REQUEST POSTDATA:', req.postData());
      }
    });
    page.on('response', async resp => {
      if (resp.url().includes('/api/v1/evaluations')) {
        console.log('EVALUATION API STATUS:', resp.status());
        try {
          console.log('EVALUATION API BODY:', await resp.text());
        } catch {}
      }
    });

    const submitBtn = page.getByRole('button', { name: /Submit Essay/i });
    await submitBtn.click();

    // Wait for evaluation report modal to appear
    console.log('Waiting for evaluation report...');
    await page.waitForTimeout(3000);
    await snap('05_evaluation_report.png', 1000);

    console.log('All Phase 9.5 Playwright screenshots captured successfully!');
  } catch (err) {
    console.error('Error during Phase 9.5 screenshot capture:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

capture();
