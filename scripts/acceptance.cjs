/* global document, window, localStorage, getComputedStyle */
const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH,
  });
  const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const button = (name) => page.getByRole("button", { name, exact: true }),
    slider = page.getByRole("slider", { name: "Tua timeline", exact: true });
  const importCase = async (algorithm, n) => {
    const processes = Array.from({ length: n }, (_, i) => ({
      pid: "P" + (i + 1),
      arrival: i % 7,
      burst: 1 + (i % 5),
      priority: i % 4,
      queue: i % 3,
      nice: (i % 11) - 5,
      color: ["#a5b4fc", "#67c6d6", "#e7b980", "#91c7ab"][i % 4],
    }));
    await page
      .locator("input[type=file]")
      .setInputFiles({
        name: "stress.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            processes,
            config: { algorithm, quantum: 0.25, boostInterval: 8 },
          }),
        ),
      });
    await button("Run Simulation").click();
    if (await button("Tạm dừng").count()) await button("Tạm dừng").click();
    await page.evaluate(() => {
      window.processNodes = new Map(
        Array.from(document.querySelectorAll("[data-process]")).map((e) => [
          e.dataset.process,
          e,
        ]),
      );
    });
  };
  let checked = 0;
  for (const n of (process.env.QUICK ? [] : [5, 10, 20, 50]))
    for (const algorithm of ["srtf", "priority", "rr", "mlq", "mlfq", "cfs"]) {
      await importCase(algorithm, n);
      const max = Number(await slider.getAttribute("max"));
      for (const time of [
        0,
        Math.min(0.5, max),
        Math.min(3.25, max),
        max,
        Math.min(1.25, max),
      ]) {
        if (time === max) await button("Đến cuối").click();
        else await slider.fill(String(time));
        const check = await page.evaluate(
          async ({ time }) => {
            const { schedule } = await import("/src/engine/scheduler.ts"),
              { snapshotAt } = await import("/src/engine/simulation.ts");
            const config = JSON.parse(localStorage.getItem("oslab-config")),
              input = JSON.parse(localStorage.getItem("oslab-processes"));
            const result = schedule(input, config),
              snapshot = snapshotAt(
                time,
                result.processes,
                result.segments,
                result.events,
                config,
              );
            const ids = (sel) =>
              Array.from(document.querySelectorAll(sel)).map(
                (e) => e.dataset.slot,
              );
            const cards = Array.from(
              document.querySelectorAll("[data-process]"),
            );
            return {
              actual: {
                incoming: ids(
                  ".system-zone:not(.ready-zone):not(.completed-zone) [data-slot]",
                ),
                ready: ids(".ready-zone [data-slot]"),
                completed: ids(".completed-zone [data-slot]"),
                running: ids(".cpu-core [data-slot]"),
              },
              expected: {
                incoming: snapshot.incoming,
                ready: snapshot.ready,
                completed: snapshot.completed,
                running: snapshot.running ? [snapshot.running] : [],
              },
              identical: cards.every(
                (e) => window.processNodes.get(e.dataset.process) === e,
              ),
              count: cards.length,
              remaining: cards.map((e) => [
                e.dataset.process,
                Number(e.dataset.remaining),
                snapshot.remaining[e.dataset.process],
              ]),
            };
          },
          { time },
        );
        assert.deepEqual(
          check.actual,
          check.expected,
          `${algorithm}/${n} at ${time}`,
        );
        assert(check.identical, "DOM identity changed during seek");
        assert.equal(check.count, n);
        for (const [pid, actual, expected] of check.remaining)
          assert(
            Math.abs(actual - expected) < 1e-6,
            `${algorithm}/${n}/${pid} remaining ${actual}/${expected}`,
          );
        checked++;
      }
    }
  // Real motion: freeze both clock and in-flight transforms, then resume the same nodes.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await importCase("rr", 5);
  await slider.fill("0");
  await button("Phát").click();
  await page.waitForFunction(
    () =>
      document.querySelectorAll(".process-card").length === 5 &&
      Array.from(document.querySelectorAll(".process-card")).some((e) =>
        e.getAnimations().some((a) => a.playState === "running"),
      ),
  );
  await button("Tạm dừng").click();
  const paused = await page.evaluate(() => ({
    time: document.querySelector(".time-readout").textContent,
    transforms: Array.from(document.querySelectorAll("[data-process]")).map(
      (e) => getComputedStyle(e).transform,
    ),
  }));
  await page.waitForTimeout(350);
  const frozen = await page.evaluate(() => ({
    time: document.querySelector(".time-readout").textContent,
    transforms: Array.from(document.querySelectorAll("[data-process]")).map(
      (e) => getComputedStyle(e).transform,
    ),
  }));
  assert.deepEqual(frozen, paused, "Pause must freeze clock and cards");
  await button("Phát").click();
  await page.waitForTimeout(300);
  await button("Tạm dừng").click();
  assert.notEqual(
    await page.locator(".time-readout").textContent(),
    paused.time,
  );
  await button("Dừng").click();
  assert.equal(Number(await slider.inputValue()), 0);
  await page.waitForTimeout(40);
  assert.equal(
    await page
      .locator(".process-card")
      .evaluateAll(
        (nodes) =>
          nodes
            .flatMap((e) => e.getAnimations())
            .filter((a) => a.playState === "running").length,
      ),
    0,
    "Stop cancels CPU flights",
  );
  await page.getByRole("button", { name: "Instant", exact: true }).click();
  assert(
    Math.abs(
      Number(await slider.inputValue()) -
        Number(await slider.getAttribute("max")),
    ) < 0.011,
  );
  // Exact requested viewport matrix, every screen in each workspace.
  fs.mkdirSync(process.env.QUICK ? "artifacts/screens/acceptance-final" : "artifacts/screens/acceptance", { recursive: true });
  const views = process.env.QUICK ? ["Th\u01b0 vi\u1ec7n"] : ["Tổng quan", "Mô phỏng", "So sánh", "Thư viện", "Luyện tập"];
  let screens = 0;
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    for (const module of ["CPU Scheduling", "Page Replacement"]) {
      await button(module).click();
      for (let i = 0; i < views.length; i++) {
        await button(views[i]).click();
        await page.waitForTimeout(350);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
          `${module} ${views[i]} ${width} overflow`,
        );
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          path: `artifacts/screens/${process.env.QUICK ? "acceptance-final" : "acceptance"}/${module === "CPU Scheduling" ? "cpu" : "memory"}-${i}-${width}x${height}.png`,
        });
        screens++;
      }
    }
  }
  assert.deepEqual(errors, []);
  const report = {
    passed: true,
    algorithmDatasetCases: process.env.QUICK ? 0 : 24,
    snapshotSeeks: checked,
    stableDomIdentity: true,
    pauseClockAndFlights: true,
    stopCancellation: true,
    instant: true,
    screens,
    viewports: ["1280x720", "1366x768", "1440x900", "1920x1080"],
    browserErrors: errors,
  };
  fs.writeFileSync(
    process.env.QUICK ? "artifacts/acceptance-motion-final.json" : "artifacts/acceptance.json",
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
