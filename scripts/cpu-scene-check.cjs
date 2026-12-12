/* global document, getComputedStyle, innerWidth */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH,
    args: ["--mute-audio"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.env.APP_URL || "http://localhost:5173");
    for (const theme of ["dark", "light"]) {
      await page.getByRole("button", { name: `Giao diện ${theme}`, exact: true }).click();
      for (const count of [4, 12, 100]) {
        const processes = Array.from({ length: count }, (_, i) => ({
          pid: `P${i + 1}`, arrival: i % 4, burst: 1 + i % 3,
          priority: i % 5, queue: i % 3, nice: 0,
          color: ["#ffac70", "#69e5f5", "#d7ff62", "#ffa3bc"][i % 4],
        }));
        await page.locator("input[type=file]").setInputFiles({
          name: "all-processes.json", mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify({ processes, config: { algorithm: "rr", quantum: 2 } })),
        });
        await page.getByRole("button", { name: "Run Simulation", exact: true }).click();
        await page.getByRole("button", { name: "Tạm dừng", exact: true }).click();
        const slider = page.getByRole("slider", { name: "Tua timeline", exact: true });
        const duration = Number(await slider.getAttribute("max"));
        for (const time of [0, duration / 2, duration]) {
          await slider.fill(String(time));
          const geometry = await page.locator(".persistent-scene").evaluate(scene => {
            const bounds = scene.getBoundingClientRect();
            return Array.from(scene.querySelectorAll("[data-process]")).map(card => {
              const style = getComputedStyle(card), rect = card.getBoundingClientRect();
              const slot = Array.from(scene.querySelectorAll("[data-slot]")).find(el => el.dataset.slot === card.dataset.process);
              const target = slot.getBoundingClientRect();
              return { pid: card.dataset.process, visible: style.visibility !== "hidden" && style.display !== "none",
                inside: rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1,
                aligned: Math.abs(rect.left - target.left) < 1 && Math.abs(rect.top - target.top) < 1 };
            });
          });
          assert.equal(geometry.length, count);
          assert.equal(new Set(geometry.map(card => card.pid)).size, count);
          assert(geometry.every(card => card.visible && card.inside && card.aligned), JSON.stringify({ theme, count, time, geometry: geometry.filter(card => !card.visible || !card.inside || !card.aligned) }));
        }
      }
    }
    await page.setViewportSize({ width: 375, height: 812 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log("All CPU cards visible and aligned: 4, 12 and 100 P; start/middle/end; dark/light; mobile no overflow.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
