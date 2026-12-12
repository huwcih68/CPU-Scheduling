/* global window, document, innerWidth, localStorage, getComputedStyle */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const url = process.env.APP_URL || "http://localhost:5173";

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.BROWSER_PATH,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  fs.mkdirSync("artifacts/screens", { recursive: true });
  const nav = async (name) => {
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForTimeout(80);
  };
  const screenshot = async (name) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(650);
    await page.screenshot({
      path: `artifacts/screens/${name}.png`,
      fullPage: true,
    });
  };
  const noOverflow = async (label) =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `Overflow: ${label}`,
    );
  await page.goto(url);
  if (process.env.CHECK_PHASE !== "responsive") {
    // Native keyboard form contract remains usable behind custom pointer dropdowns.
    await page.locator("#algorithm").click();
    await page
      .locator(".select-options button")
      .filter({ hasText: /^SJF$/ })
      .click();
    assert.equal(await page.locator("#algorithm").inputValue(), "sjf");
    for (const algorithm of [
      "fcfs",
      "sjf",
      "srtf",
      "rr",
      "priority",
      "mlq",
      "mlfq",
      "cfs",
    ]) {
      await page.locator("#algorithm").selectOption(algorithm);
      await page
        .getByRole("button", { name: "Run Simulation", exact: true })
        .click();
      await page.getByRole("slider", { name: "Tua timeline" }).fill("2");
      await page.waitForTimeout(50);
      const check = await page.evaluate(async () => {
        const { schedule } = await import("/src/engine/scheduler.ts");
        const { snapshotAt } = await import("/src/engine/simulation.ts");
        const config = JSON.parse(localStorage.getItem("oslab-config")),
          processes = JSON.parse(localStorage.getItem("oslab-processes"));
        const r = schedule(processes, config),
          s = snapshotAt(2, r.processes, r.segments, r.events, config);
        const ids = (sel) =>
          Array.from(document.querySelectorAll(sel)).map(
            (e) => e.dataset.slot,
          );
        return {
          expected: {
            incoming: s.incoming,
            ready: s.ready,
            running: s.running ? [s.running] : [],
            completed: s.completed,
          },
          actual: {
            incoming: ids(
              ".system-zone:not(.ready-zone):not(.completed-zone) [data-slot]",
            ),
            ready: ids(".ready-zone [data-slot]"),
            running: ids(".cpu-core [data-slot]"),
            completed: ids(".completed-zone [data-slot]"),
          },
          unique: Array.from(document.querySelectorAll(".system-grid [data-process]")).map(e=>e.dataset.process),
        };
      });
      assert.deepEqual(check.actual, check.expected, algorithm + " snapshot");
      assert.equal(
        new Set(check.unique).size,
        check.unique.length,
        algorithm + " duplicate process cards",
      );
      await page.getByRole("button", { name: "Đến cuối", exact: true }).click();
      await page.waitForTimeout(60);
      const geom = await page
        .locator(".gantt-scroll svg")
        .first()
        .evaluate((svg) =>
          Array.from(svg.querySelectorAll("g>rect")).map((r) => ({
            width: r.width.baseVal.value,
            x: r.x.baseVal.value,
            transform: r.getAttribute("transform"),
          })),
        );
      assert(
        geom.length > 0 &&
          geom.every(
            (r) =>
              Number.isFinite(r.width) && r.width > 0 && Number.isFinite(r.x),
          ),
        algorithm + " gantt geometry",
      );
      assert(
        geom.every((r) => !r.transform || !r.transform.includes("translateX")),
        algorithm + " doubled SVG position",
      );
      await page
        .getByRole("button", { name: "Bước trước", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Bước tiếp", exact: true })
        .click();
    }
    await screenshot("cpu-simulation-dark");
    for (const name of ["Tổng quan", "So sánh", "Thư viện", "Luyện tập"]) {
      await nav(name);
      await noOverflow("CPU " + name);
      if (name === "Tổng quan") {
        await page.locator(".algorithm-help button").first().click();
        assert.equal(
          await page
            .locator(".algorithm-help button")
            .first()
            .getAttribute("aria-expanded"),
          "true",
        );
      }
      if (name === "So sánh") {
        await page.locator(".compare-table th button").first().click();
        await page
          .getByRole("button", { name: "Biểu đồ", exact: true })
          .click();
        await page.waitForTimeout(500);
        await page.getByRole("button", { name: "Bảng", exact: true }).click();
        await page.waitForTimeout(300);
      }
      await screenshot(
        "cpu-" +
          {
            "Tổng quan": "overview",
            "So sánh": "comparison",
            "Thư viện": "library",
            "Luyện tập": "practice",
          }[name],
      );
      await page.setViewportSize({ width: 375, height: 1000 });
      await noOverflow("mobile " + name);
      await screenshot("mobile-" + (await page.locator("h1").textContent()));
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    await nav("Mô phỏng");
    await nav("Page Replacement");
    for (const algorithm of ["fifo", "lru", "optimal", "clock", "lfu", "mfu"]) {
      await page
        .getByRole("combobox", { name: "Replacement algorithm", exact: true })
        .selectOption(algorithm);
      await page
        .getByRole("button", { name: "Run Simulation", exact: true })
        .click();
      for (const index of [0, 3, 4, 12, 7, 1]) {
        await page
          .getByRole("slider", { name: "Timeline slider", exact: true })
          .fill(String(index));
        await page.waitForTimeout(60);
        const actual = await page
          .locator(".memory-frame strong")
          .allTextContents();
        const expected = await page.evaluate((i) => {
          const s = JSON.parse(localStorage.getItem("oslab-page-state"));
          return s.result.steps[i].frames.map((p) =>
            p === null ? "—" : String(p),
          );
        }, index);
        assert.deepEqual(actual, expected, `${algorithm} at step ${index + 1}`);
        assert.equal(
          await page.locator(".current-page strong").textContent(),
          await page.evaluate(
            (i) =>
              String(
                JSON.parse(localStorage.getItem("oslab-page-state")).result
                  .steps[i].page,
              ),
            index,
          ),
        );
      }
      await page
        .getByRole("checkbox", { name: "Instant result", exact: true })
        .check();
      assert.equal(
        await page
          .getByRole("slider", { name: "Timeline slider", exact: true })
          .inputValue(),
        "12",
      );
      await page
        .getByRole("checkbox", { name: "Instant result", exact: true })
        .uncheck();
      await page.locator(".frame-table thead th").nth(5).click();
      assert.equal(
        await page
          .getByRole("slider", { name: "Timeline slider", exact: true })
          .inputValue(),
        "4",
      );
    }
    await page
      .getByRole("combobox", { name: "Replacement algorithm", exact: true })
      .selectOption("clock");
    await page
      .getByRole("button", { name: "Run Simulation", exact: true })
      .click();
    await page
      .getByRole("slider", { name: "Timeline slider", exact: true })
      .fill("8");
    await screenshot("memory-clock");
  } else {
    await nav("Page Replacement");
    await page
      .getByRole("combobox", { name: "Replacement algorithm" })
      .selectOption("clock");
    await page
      .getByRole("button", { name: "Run Simulation", exact: true })
      .click();
  }
  for (const name of ["Tổng quan", "So sánh", "Thư viện", "Luyện tập"]) {
    await nav(name);
    await noOverflow("memory " + name);
    await screenshot(
      "memory-" +
        {
          "Tổng quan": "overview",
          "So sánh": "comparison",
          "Thư viện": "library",
          "Luyện tập": "practice",
        }[name],
    );
    await page.setViewportSize({ width: 375, height: 1000 });
    await noOverflow("mobile " + name);
    await screenshot("mobile-" + (await page.locator("h1").textContent()));
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
  await nav("Mô phỏng");
  for (const module of ["Page Replacement", "CPU Scheduling"]) {
    await nav(module);
    await nav("Mô phỏng");
    for (const theme of ["light", "dark"]) {
      await page
        .getByRole("button", { name: "Giao diện " + theme, exact: true })
        .click();
      for (const width of [375, 768, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.waitForTimeout(80);
        await noOverflow(`${module}, ${theme}, ${width}`);
        if (width === 375 || width === 1440)
          await screenshot(
            `${module === "CPU Scheduling" ? "cpu" : "memory"}-${theme}-${width}`,
          );
      }
    }
  }
  // Test real motion separately: rapid seeks interrupt flights, pause freezes the clock.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await nav("Page Replacement");
  await page
    .getByRole("button", { name: "Run Simulation", exact: true })
    .click();
  const slider = page.getByRole("slider", {
    name: "Timeline slider",
    exact: true,
  });
  for (const n of [3, 9, 2, 10, 4]) await slider.fill(String(n));
  await page.waitForTimeout(700);
  assert.equal(await page.locator("[data-flight=true]").count(), 0);
  assert.equal(
    await page
      .locator(".page-flight")
      .evaluate((el) => getComputedStyle(el).visibility),
    "hidden",
  );
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(950);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const paused = await slider.inputValue();
  await page.waitForTimeout(1000);
  assert.equal(await slider.inputValue(), paused);
  const collapsed = page.getByRole("button", {
    name: "Collapse sidebar",
    exact: true,
  });
  await collapsed.click();
  await page.waitForTimeout(100);
  const intermediate = await page
    .locator(".module-sidebar")
    .evaluate((el) => el.getBoundingClientRect().width);
  await page.waitForTimeout(350);
  const finalWidth = await page
    .locator(".module-sidebar")
    .evaluate((el) => el.getBoundingClientRect().width);
  assert(
    intermediate === finalWidth && finalWidth === 72,
    "Sidebar collapses immediately without animating layout",
  );
  await page
    .getByRole("button", { name: "Expand sidebar", exact: true })
    .click();
  await screenshot("memory-motion-final");
  assert.deepEqual(errors, [], "Browser errors");
  console.log(
    JSON.stringify(
      {
        passed: true,
        phase: process.env.CHECK_PHASE ?? "full",
        cpuAlgorithms: process.env.CHECK_PHASE === "responsive" ? 0 : 8,
        memoryAlgorithms: process.env.CHECK_PHASE === "responsive" ? 0 : 6,
        views: 10,
        widths: [375, 768, 1024, 1280, 1440, 1920],
        themes: 2,
        browserErrors: errors,
      },
      null,
      2,
    ),
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
