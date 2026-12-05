/* global window, localStorage, requestAnimationFrame */
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const label = process.argv[2] || "after";
const base = process.env.APP_URL || "http://127.0.0.1:5173/";
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.addInitScript(() => {
    localStorage.clear();
    window.audit = { commits: [], frames: [], longTasks: [] };
    window.addEventListener("oslab:commit", (e) =>
      window.audit.commits.push(e.detail.actualDuration),
    );
    new PerformanceObserver((list) =>
      window.audit.longTasks.push(...list.getEntries().map((e) => e.duration)),
    ).observe({ type: "longtask", buffered: true });
    let last = performance.now();
    const tick = (now) => {
      window.audit.frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.goto(base + "?profile");
  await page
    .getByRole("button", { name: "Run Simulation", exact: true })
    .waitFor();
  await page.locator("input[type=file]").setInputFiles({
    name: "stress.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        processes: Array.from({ length: 50 }, (_, i) => ({
          pid: "P" + (i + 1),
          arrival: i % 9,
          burst: 4 + (i % 6),
          priority: i % 5,
          queue: i % 3,
          nice: (i % 10) - 5,
          color: ["#a5b4fc", "#67c6d6", "#e7b980", "#91c7ab"][i % 4],
        })),
        config: { algorithm: "rr", quantum: 0.5 },
      }),
    ),
  });
  await page
    .getByRole("button", { name: "Run Simulation", exact: true })
    .click();
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    window.audit.commits = [];
    window.audit.frames = [];
    window.audit.longTasks = [];
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  if (process.env.PROFILE_CPU) {
    await cdp.send("Profiler.enable");
    await cdp.send("Profiler.start");
  }
  await cdp.send("Tracing.start", {
    categories: "devtools.timeline,v8,blink.user_timing",
    transferMode: "ReturnAsStream",
  });
  await page.waitForTimeout(3000);
  if (process.env.PROFILE_CPU) {
    const cpu = await cdp.send("Profiler.stop");
    fs.mkdirSync("artifacts/performance", { recursive: true });
    fs.writeFileSync(
      `artifacts/performance/${label}-cpu.json`,
      JSON.stringify(cpu.profile),
    );
  }
  const metrics = await cdp.send("Performance.getMetrics");
  const data = await page.evaluate(() => window.audit);
  const traceDone = new Promise((resolve) =>
    cdp.once("Tracing.tracingComplete", resolve),
  );
  await cdp.send("Tracing.end");
  const { stream } = await traceDone;
  let trace = "";
  for (;;) {
    const part = await cdp.send("IO.read", { handle: stream });
    trace += part.data;
    if (part.eof) break;
  }
  await cdp.send("IO.close", { handle: stream });
  fs.mkdirSync("artifacts/performance", { recursive: true });
  fs.writeFileSync(`artifacts/performance/${label}-trace.json`, trace);
  data.frames.sort((a, b) => a - b);
  data.commits.sort((a, b) => a - b);
  const report = {
    label,
    windowMs: 3000,
    sampledMs: data.frames.reduce((a, b) => a + b, 0),
    fps: (1000 * data.frames.length) / data.frames.reduce((a, b) => a + b, 0),
    profilingEnabled: label !== "production",
    processes: 50,
    algorithm: "rr",
    quantum: 0.5,
    commits: data.commits.length,
    reactTotalMs: data.commits.reduce((a, b) => a + b, 0),
    reactP95Ms: data.commits[Math.floor(data.commits.length * 0.95)] || 0,
    frames: data.frames.length,
    frameP95Ms: data.frames[Math.floor(data.frames.length * 0.95)],
    framesOver25Ms: data.frames.filter((v) => v > 25).length,
    longTasks: data.longTasks,
    metrics,
  };
  fs.writeFileSync(
    `artifacts/performance/${label}.json`,
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify({ ...report, metrics: undefined }));
  await page.screenshot({
    path: `artifacts/performance/${label}.png`,
    fullPage: true,
  });
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
