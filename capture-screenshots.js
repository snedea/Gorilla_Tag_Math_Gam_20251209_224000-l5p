const puppeteer = require('puppeteer');
const path = require('path');

const SCREENSHOTS_DIR = '.context-foundry/screenshots';
const BASE_URL = 'http://localhost:8000';

// Viewport configurations
const VIEWPORTS = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 }
};

async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function captureScreenshot(page, name, viewport = 'desktop') {
  const filename = `${name}-${viewport}-light.png`;
  const filepath = path.join(SCREENSHOTS_DIR, filename);
  await page.screenshot({ path: filepath, fullPage: false });
  console.log(`Captured: ${filename}`);
  return filename;
}

async function setViewport(page, viewportName) {
  const vp = VIEWPORTS[viewportName];
  await page.setViewport(vp);
  await delay(300);
}

async function waitForStylesLoaded(page) {
  // Wait for CSS to be fully loaded by checking for styled elements
  await page.waitForFunction(() => {
    const container = document.querySelector('.game-container');
    if (!container) return false;
    const style = window.getComputedStyle(container);
    return style.maxWidth === '500px';
  }, { timeout: 5000 }).catch(() => {
    console.log('Warning: Could not verify CSS loaded, continuing anyway');
  });
  await delay(500);
}

async function main() {
  console.log('Starting Gorilla Tag Math Game Screenshot Capture...\n');

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  const screenshots = [];

  try {
    // ======== MENU SCREEN ========
    console.log('--- Menu Screen ---');

    // Desktop - Menu Empty State
    await setViewport(page, 'desktop');
    await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 10000 });
    await waitForStylesLoaded(page);
    screenshots.push(await captureScreenshot(page, 'menu-empty', 'desktop'));

    // Mobile - Menu
    await setViewport(page, 'mobile');
    screenshots.push(await captureScreenshot(page, 'menu-empty', 'mobile'));

    // Tablet - Menu
    await setViewport(page, 'tablet');
    screenshots.push(await captureScreenshot(page, 'menu-empty', 'tablet'));

    // ======== GAME SCREEN ========
    console.log('\n--- Game Screen ---');

    // Start the game
    await setViewport(page, 'desktop');
    await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 10000 });
    await waitForStylesLoaded(page);

    // Click Start Game button - try multiple selectors
    let startBtn = await page.$('#start-game-btn');
    if (!startBtn) {
      // Try finding button by text content
      const buttons = await page.$$('button');
      for (const btn of buttons) {
        const text = await page.evaluate(el => el.textContent, btn);
        if (text && text.includes('Start Game')) {
          startBtn = btn;
          break;
        }
      }
    }

    if (startBtn) {
      await startBtn.click();
      await delay(1000); // Wait for game screen transition
      screenshots.push(await captureScreenshot(page, 'game-active', 'desktop'));

      // Mobile - Game Active
      await setViewport(page, 'mobile');
      await delay(300);
      screenshots.push(await captureScreenshot(page, 'game-active', 'mobile'));

      // Tablet - Game Active
      await setViewport(page, 'tablet');
      await delay(300);
      screenshots.push(await captureScreenshot(page, 'game-active', 'tablet'));
    } else {
      console.log('Could not find start button');
    }

    // ======== SETTINGS SCREEN ========
    console.log('\n--- Settings Screen ---');

    await setViewport(page, 'desktop');
    await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 10000 });
    await waitForStylesLoaded(page);

    // Click Settings button - try multiple selectors
    let settingsBtn = await page.$('#settings-btn');
    if (!settingsBtn) {
      const buttons = await page.$$('button');
      for (const btn of buttons) {
        const text = await page.evaluate(el => el.textContent, btn);
        if (text && text.includes('Settings')) {
          settingsBtn = btn;
          break;
        }
      }
    }

    if (settingsBtn) {
      await settingsBtn.click();
      await delay(500);
      screenshots.push(await captureScreenshot(page, 'settings', 'desktop'));

      // Mobile settings
      await setViewport(page, 'mobile');
      await delay(300);
      screenshots.push(await captureScreenshot(page, 'settings', 'mobile'));
    } else {
      console.log('Could not find settings button');
    }

    // ======== GAME OVER SCREEN (via DOM manipulation) ========
    console.log('\n--- Game Over Screen ---');

    await setViewport(page, 'desktop');
    await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 10000 });
    await waitForStylesLoaded(page);

    // Force show game over screen with proper styling
    const gameOverShown = await page.evaluate(() => {
      const screens = document.querySelectorAll('.screen');
      screens.forEach(s => {
        s.classList.remove('active');
        s.style.display = 'none';
      });

      const gameOverScreen = document.getElementById('gameover-screen');
      if (gameOverScreen) {
        gameOverScreen.classList.add('active');
        gameOverScreen.style.display = 'flex';

        // Populate with sample data
        const finalScore = document.getElementById('final-score');
        const problemsSolved = document.getElementById('problems-solved');
        const bestStreak = document.getElementById('best-streak');

        if (finalScore) finalScore.textContent = '250';
        if (problemsSolved) problemsSolved.textContent = '15';
        if (bestStreak) bestStreak.textContent = '8';

        return true;
      }
      return false;
    });

    if (gameOverShown) {
      await delay(300);
      screenshots.push(await captureScreenshot(page, 'gameover-populated', 'desktop'));

      // Mobile game over
      await setViewport(page, 'mobile');
      await delay(300);
      screenshots.push(await captureScreenshot(page, 'gameover-populated', 'mobile'));

      // With high score indicator
      await setViewport(page, 'desktop');
      await page.evaluate(() => {
        const highScoreEl = document.getElementById('new-highscore');
        if (highScoreEl) {
          highScoreEl.classList.remove('hidden');
          highScoreEl.style.display = 'block';
        }
      });
      await delay(200);
      screenshots.push(await captureScreenshot(page, 'gameover-highscore', 'desktop'));
    } else {
      console.log('Could not show game over screen');
    }

    console.log('\n========================================');
    console.log(`Total screenshots captured: ${screenshots.length}`);
    console.log('Screenshots saved to:', SCREENSHOTS_DIR);
    console.log('========================================\n');

    console.log('Captured files:');
    screenshots.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

  } catch (error) {
    console.error('Error during screenshot capture:', error);
  } finally {
    await browser.close();
  }
}

main().catch(console.error);
