#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact URL to capture}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the capture output directory}"

SESSION="capture-$$"
mkdir_ok=0
/usr/bin/time -p mkdir -p "$CAPTURE_DIR" || exit 1
mkdir_ok=1

cleanup() {
  /usr/bin/time -p playwright-cli -s="$SESSION" close >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

# Opening/connecting failures are browser infrastructure failures.
/usr/bin/time -p playwright-cli -s="$SESSION" open "$CAPTURE_URL" >/dev/null 2>&1 || exit 75

# Wait for the exact URL and allow the canvas/game loop to render.
/usr/bin/time -p playwright-cli -s="$SESSION" goto "$CAPTURE_URL" >/dev/null 2>&1 || exit 75
/usr/bin/time -p sleep 3

# Capture desktop and mobile with Chromium's Playwright API.
# are performed by Playwright's Node API if the convenience CLI cannot resize.
if ! /usr/bin/time -p node <<'JS'
const fs = require('fs');
const { execFileSync } = require('child_process');

const runtime = require('path').join(process.env.HOME, '.local/share/omgithub-playwright');
const configPath = require('path').join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
if (!fs.existsSync(configPath)) {
  console.error('Browser configuration is missing');
  process.exit(75);
}
const { createRequire } = require('module');
const requireLocal = createRequire(require('path').join(runtime, 'package.json'));
let chromium;
try {
  ({ chromium } = requireLocal('playwright'));
} catch (error) {
  console.error(error.message);
  process.exit(75);
}
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
if (process.platform === 'linux') {
  const displayFile = require('path').join(runtime, 'display');
  if (fs.existsSync(displayFile)) process.env.DISPLAY ||= ':' + fs.readFileSync(displayFile, 'utf8').trim();
}

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 });
  } catch (error) {
    console.error(error.message);
    process.exit(75);
  }
  try {
    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      let response;
      try {
        response = await page.goto(process.env.CAPTURE_URL, { waitUntil: 'load', timeout: 45000 });
      } catch (error) {
        console.error(error.message);
        process.exit(75);
      }
      if (!response || response.status() >= 400) {
        const status = response ? response.status() : 0;
        console.error(`Navigation failed with HTTP ${status}`);
        process.exit([408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1);
      }
      await page.locator('body').waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForTimeout(3000);

      const rendered = await page.evaluate(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas) return false;
        const rect = canvas.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && canvas.width > 0 && canvas.height > 0;
      });
      if (!rendered) {
        console.error('Rendering defect: canvas is missing or has no visible size');
        process.exit(1);
      }

      fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true });
      await page.screenshot({ path: require('path').join(process.env.CAPTURE_DIR, `final-${name}.png`), timeout: 30000 });
      await page.close();
    }
  } catch (error) {
    console.error(error.message || error);
    process.exit(error.exitCode || 1);
  } finally {
    await browser.close().catch(() => {});
  }
})().catch(error => {
  console.error(error.message || error);
  process.exit(error.exitCode || 1);
});
JS
then
  exit 1
fi

cleanup
trap - EXIT INT TERM
exit 0
