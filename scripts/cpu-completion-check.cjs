/* global document, getComputedStyle */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.env.APP_URL || "http://127.0.0.1:5173");
    const button = name => page.getByRole("button", { name, exact: true });
    const slider = page.getByRole("slider", { name: "Tua timeline", exact: true });
    const processes = [1, 2].map(i => ({
      pid: `P${i}`, arrival: 0, burst: 2, priority: i, queue: 0, nice: 0,
      color: "#69e5f5",
    }));
    const allCompletedAndAligned = () => page.waitForFunction(() => {
      const scene = document.querySelector(".persistent-scene");
      if (!scene || scene.querySelector(".cpu-core [data-slot]")) return false;
      const cards = Array.from(scene.querySelectorAll("[data-process]"));
      return cards.length === 2 && cards.every(card => {
        const slot = Array.from(scene.querySelectorAll(".completed-zone [data-slot]"))
          .find(el => el.dataset.slot === card.dataset.process);
        if (!slot || !card.classList.contains("is-complete")) return false;
        const rect = card.getBoundingClientRect(), target = slot.getBoundingClientRect();
        return Math.abs(rect.left - target.left) < 1 && Math.abs(rect.top - target.top) < 1;
      });
    }, null, { timeout: 3000 });

    for (const algorithm of ["fcfs", "sjf", "srtf", "rr", "priority", "mlq", "mlfq", "cfs"]) {
      await page.locator("input[type=file]").setInputFiles({
        name: "completion.json", mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ processes, config: { algorithm, quantum: 1 } })),
      });
      await button("Animation").click();
      await button("Run Simulation").click();
      await button("Tạm dừng").click();
      const duration = Number(await slider.getAttribute("max"));
      await slider.fill(String(duration - 0.2));
      await page.waitForTimeout(650);
      await button("Phát").click();
      await page.waitForFunction(() => document.querySelector('.play-button')?.getAttribute('aria-label') === 'Phát');
      await allCompletedAndAligned();

      // A manual step into the final snapshot must also settle in Completed.
      await button("Bước trước").click();
      await page.waitForTimeout(650);
      await button("Bước tiếp").click();
      await allCompletedAndAligned();
    }

    // Pausing during an ordinary flight must still freeze both clock and card.
    await button("Run Simulation").click();
    await page.waitForTimeout(100);
    await button("Tạm dừng").click();
    const pausedTime = await slider.inputValue();
    const transform = await page.locator('[data-process="P1"]').evaluate(el => getComputedStyle(el).transform);
    await page.waitForTimeout(250);
    assert.equal(await slider.inputValue(), pausedTime);
    assert.equal(await page.locator('[data-process="P1"]').evaluate(el => getComputedStyle(el).transform), transform);
    await button("Đến cuối").click();
    await allCompletedAndAligned();
    await button("Instant").click();
    await allCompletedAndAligned();
    assert.deepEqual(errors, []);
    console.log("CPU completion: natural end and final step aligned for 8 algorithms; pause, seek and instant passed.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
