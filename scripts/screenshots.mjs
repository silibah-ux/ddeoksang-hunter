import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const OUT_DIR = "docs/compliance/screenshots";
const BASE_URL = "http://localhost:3000";
const VIEWPORT = { width: 1280, height: 900 };

async function save(page, path) {
  await mkdir(dirname(path), { recursive: true });
  await page.screenshot({ path, fullPage: false });
  console.log(`✓ ${path}`);
}

async function saveFull(page, path) {
  await mkdir(dirname(path), { recursive: true });
  await page.screenshot({ path, fullPage: true });
  console.log(`✓ ${path} (full)`);
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: VIEWPORT });
  const page = await ctx.newPage();

  // 01. Home page (initial state — search + filters)
  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await sleep(800);
  await save(page, `${OUT_DIR}/01-home-search.png`);

  // 02. Score explanation panel expanded
  const scoreInfoBtn = page.locator("button", { hasText: "점수 계산 방식" });
  await scoreInfoBtn.click();
  await sleep(400);
  await save(page, `${OUT_DIR}/02-score-formula-panel.png`);
  await scoreInfoBtn.click();
  await sleep(200);

  // 03. Search results (K-POP) — real YouTube API call
  await page.locator('input[type="text"]').fill("K-POP");
  await page.keyboard.press("Enter");
  await page.waitForSelector('[role="button"][tabindex="0"]', { timeout: 20000 });
  await sleep(1500);
  await save(page, `${OUT_DIR}/03-search-results-kpop.png`);

  // 04. Video detail modal (from search results)
  await page.locator('[role="button"][tabindex="0"]').first().click();
  await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
  await sleep(700);
  await save(page, `${OUT_DIR}/04-video-detail-modal.png`);
  await saveFull(page, `${OUT_DIR}/04b-video-detail-modal-full.png`);

  // 05. Curated feed (daily cron collected)
  await page.goto(`${BASE_URL}/curated`, { waitUntil: "networkidle" });
  await sleep(1500);
  await save(page, `${OUT_DIR}/05-curated-feed.png`);

  await browser.close();
  console.log("All screenshots saved to", OUT_DIR);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
