/* global requestAnimationFrame */
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(process.env.APP_URL || "http://127.0.0.1:4173/");
  const results = [];
  for (const count of [5, 10, 20, 50])
    for (const algorithm of ["srtf", "priority", "rr", "mlq", "mlfq", "cfs"]) {
      const processes = Array.from({ length: count }, (_, i) => ({
        pid: "P" + (i + 1),
        arrival: i % 7,
        burst: 5 + (i % 7),
        priority: i % 5,
        queue: i % 3,
        nice: (i % 11) - 5,
        color: ["#a5b4fc", "#67c6d6", "#e7b980", "#91c7ab"][i % 4],
      }));
      await page
        .locator("input[type=file]")
        .setInputFiles({
          name: "performance.json",
          mimeType: "application/json",
          buffer: Buffer.from(
            JSON.stringify({
              processes,
              config: { algorithm, quantum: 0.25, boostInterval: 8 },
            }),
          ),
        });
      await page
        .getByRole("button", { name: "Run Simulation", exact: true })
        .click();
      await page.waitForTimeout(500);
      const data = await page.evaluate(
        () =>
          new Promise((resolve) => {
            const frames = [],
              longTasks = [];
            let last = performance.now();
            const start = last;
            const observer = new PerformanceObserver((list) =>
              longTasks.push(...list.getEntries().map((e) => e.duration)),
            );
            observer.observe({ type: "longtask" });
            const tick = (now) => {
              frames.push(now - last);
              last = now;
              if (now - start < 1500) requestAnimationFrame(tick);
              else {
                observer.disconnect();
                frames.sort((a, b) => a - b);
                resolve({
                  sampledMs: now - start,
                  fps: (1000 * frames.length) / (now - start),
                  p95Ms: frames[Math.floor(frames.length * 0.95)],
                  framesOver25Ms: frames.filter((v) => v > 25).length,
                  longTasks,
                });
              }
            };
            requestAnimationFrame(tick);
          }),
      );
      results.push({
        count,
        algorithm,
        quantum: algorithm === "rr" ? 0.25 : undefined,
        ...data,
      });
      if (
        await page
          .getByRole("button", { name: "Tạm dừng", exact: true })
          .count()
      )
        await page
          .getByRole("button", { name: "Tạm dừng", exact: true })
          .click();
    }
  fs.mkdirSync("artifacts/performance", { recursive: true });
  fs.writeFileSync(
    "artifacts/performance/matrix.json",
    JSON.stringify(results, null, 2),
  );
  console.log(
    JSON.stringify({
      cases: results.length,
      minFps: Math.min(...results.map((r) => r.fps)),
      maxP95Ms: Math.max(...results.map((r) => r.p95Ms)),
      longTasks: results.reduce((s, r) => s + r.longTasks.length, 0),
      results,
    }),
  );
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
