import { chromium } from "playwright";

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  await page.goto("https://ddeoksang-hunter.vercel.app/curated", { waitUntil: "networkidle" });
  await new Promise((r) => setTimeout(r, 2500));
  await page.screenshot({
    path: "docs/compliance/screenshots/05-curated-feed.png",
    fullPage: false,
  });
  console.log("✓ 05-curated-feed.png (production)");

  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
