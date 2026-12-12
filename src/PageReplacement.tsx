import { MemoryAlgorithmIcon } from "./AlgorithmIcons";
import MemoryLearning from "./MemoryLearning";
import { MotionCheckbox, Select } from "./controls";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import MemoryScene from "./MemoryScene";
import { Counter, MotionScope, spring } from "./motion";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ChevronsLeft,
  ChevronsRight,
  Maximize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Square,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  Legend,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  compareReplacement,
  runReplacement,
  ALGORITHM_NAMES,
  parseFrameCount,
  parseReferenceString,
} from "./engine/page-replacement";
import type {
  ReplacementAlgorithm,
  ReplacementOptions,
  ReplacementResult,
} from "./engine/page-replacement";

const SAMPLE = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];
const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
const ALGORITHMS: ReplacementAlgorithm[] = [
  "fifo",
  "lru",
  "optimal",
  "clock",
  "lfu",
  "mfu",
];
const hues = [200, 18, 42, 155, 8, 190, 215, 80, 30, 175];
const hue = (page: number) =>
  "hsl(" + hues[Math.abs(page) % hues.length] + " 64% 47%)";
type Saved = {
  frames: string;
  references: string;
  algorithm: ReplacementAlgorithm;
  scope: "resident" | "cumulative";
  tie: "fifo" | "lru";
  result: ReplacementResult | null;
  step: number;
  speed: number;
  instant: boolean;
  stepByStep: boolean;
  compare: boolean;
  belady: boolean;
};
const initial: Saved = {
  frames: "3",
  references: SAMPLE.join(", "),
  algorithm: "fifo",
  scope: "resident",
  tie: "fifo",
  result: null,
  step: 0,
  speed: 1,
  instant: false,
  stepByStep: false,
  compare: false,
  belady: false,
};
const load = (): Saved => {
  try {
    return {
      ...initial,
      ...JSON.parse(localStorage.getItem("oslab-page-state") ?? "{}"),
    } as Saved;
  } catch {
    return initial;
  }
};
const pct = (v: number) => v.toFixed(1) + "%";
const options = (s: Saved): ReplacementOptions => ({
  frequencyScope: s.scope,
  tieBreak: s.tie,
});
function PageReplacement({
  view = "simulator",
  onNavigate,
}: {
  view?: "overview" | "simulator" | "comparison" | "library" | "practice";
  onNavigate?: (
    page: "overview" | "simulator" | "comparison" | "library" | "practice",
  ) => void;
}) {
  const reduced = useReducedMotion();
  const [state, setState] = useState<Saved>(load),
    [playing, setPlaying] = useState(false),
    [zoom, setZoom] = useState(1);
  useEffect(() => {
    localStorage.setItem("oslab-page-state", JSON.stringify(state));
  }, [state]);
  useEffect(() => {
    setPlaying(false);
  }, [view]);
  const referenceInput = state.references,
    frameInput = state.frames,
    scope = state.scope,
    tie = state.tie;
  const references = parseReferenceString(referenceInput),
    frames = parseFrameCount(frameInput);
  const validation = !frames
    ? "Số frame phải là số nguyên từ 1 đến 64."
    : !references
      ? "Nhập chuỗi page bằng số nguyên không âm, cách nhau bằng dấu phẩy hoặc khoảng trắng."
      : "";
  const result = state.result,
    stepIndex = Math.min(
      state.step,
      Math.max(0, (result?.steps.length ?? 1) - 1),
    ),
    step = result?.steps[stepIndex];
  const all = useMemo(() => {
    const refs = parseReferenceString(referenceInput),
      count = parseFrameCount(frameInput);
    return (state.compare || view === "comparison") && refs && count
      ? compareReplacement(count, refs, {
          frequencyScope: scope,
          tieBreak: tie,
        })
      : [];
  }, [state.compare, view, referenceInput, frameInput, scope, tie]);
  const update = (patch: Partial<Saved>) =>
    setState((old) => ({ ...old, ...patch }));
  const run = () => {
    if (validation || !references || !frames) return;
    const next = runReplacement(
      state.algorithm,
      frames,
      references,
      options(state),
    );
    update({
      result: next,
      step: state.instant ? next.steps.length - 1 : 0,
      compare: false,
      belady: false,
    });
    setPlaying(false);
    onNavigate?.("simulator");
  };
  useEffect(() => {
    if (!playing || !result) return;
    const id = window.setInterval(
      () =>
        setState((s) => {
          const end = (s.result?.steps.length ?? 1) - 1;
          if (s.step >= end) {
            setPlaying(false);
            return s;
          }
          return { ...s, step: s.step + 1 };
        }),
      Math.max(35, 800 / state.speed),
    );
    return () => clearInterval(id);
  }, [playing, result, state.speed]);
  const seek = (index: number) => {
    setPlaying(false);
    update({
      step: Math.max(0, Math.min((result?.steps.length ?? 1) - 1, index)),
    });
  };
  const useBelady = () => {
    update({
      frames: "3",
      references: BELADY.join(", "),
      algorithm: "fifo",
      result: null,
      step: 0,
      compare: true,
      belady: true,
    });
  };
  const beladyData = useMemo(
    () =>
      state.belady
        ? Array.from({ length: 6 }, (_, i) => {
            const n = i + 1;
            return {
              frames: n,
              ...Object.fromEntries(
                ALGORITHMS.map((a) => [
                  a,
                  runReplacement(a, n, BELADY, {
                    frequencyScope: scope,
                    tieBreak: tie,
                  }).metrics.faults,
                ]),
              ),
            };
          })
        : [],
    [state.belady, scope, tie],
  );
  const allCumulative = all.length
    ? Array.from({ length: all[0].references.length }, (_, i) => ({
        step: i + 1,
        ...Object.fromEntries(
          all.map((r) => [
            r.algorithm,
            r.steps.slice(0, i + 1).filter((x) => !x.hit).length,
          ]),
        ),
      }))
    : [];
  const addPage = () => {
    const list = references ?? [];
    update({
      references: [...list, String((Math.max(-1, ...list) + 1) % 10)].join(
        ", ",
      ),
      result: null,
      step: 0,
    });
  };
  const deletePage = (index: number) =>
    update({
      references: (references ?? []).filter((_, i) => i !== index).join(", "),
      result: null,
      step: 0,
    });
  const randomize = () => {
    const pool = Array.from({ length: 8 }, () => Math.floor(Math.random() * 8));
    update({ references: pool.join(", "), result: null, step: 0 });
  };
  const reset = () => {
    setPlaying(false);
    update({ ...initial });
  };
  const currentFaults =
      result?.steps.slice(0, stepIndex + 1).filter((s) => !s.hit).length ?? 0,
    currentHits = stepIndex + 1 - currentFaults;
  const zoomStyle = { "--table-zoom": zoom } as CSSProperties;
  return (
    <MotionScope instant={state.instant} speed={state.speed}>
      <div className="replacement-page">
        <div className="page-title replacement-title">
          <div>
            <span className="page-index" aria-hidden="true">02 / Memory management</span>
            <h1>
              {view === "overview"
                ? "Page Replacement"
                : view === "library"
                  ? "Thư viện thay thế trang"
                  : view === "practice"
                    ? "Luyện tập thay thế trang"
                    : view === "comparison"
                      ? "So sánh thay thế trang"
                      : "Page Replacement"}
            </h1>
            <p className="workspace-context">
              Memory management · <span className="mono">6 algorithms</span>
            </p>
          </div>
          <div className="run-actions">
            <button
              className="secondary"
              onClick={() => {
                setPlaying(false);
                onNavigate?.("comparison");
                update({ compare: true, belady: false });
              }}
            >
              Compare All
            </button>
            <button className="primary" onClick={run} disabled={!!validation}>
              <Play size={17} /> Run Simulation
            </button>
          </div>
        </div>
        {(view === "overview" || view === "library" || view === "practice") && (
          <MemoryLearning
            view={view}
            onChoose={(algorithm) => {
              setPlaying(false);
              update({ algorithm, result: null, step: 0 });
              onNavigate?.("simulator");
            }}
          />
        )}
        <div hidden={view !== "simulator" && view !== "comparison"}>
          <section className="panel replacement-input">
            <div className="panel-heading">
              <h2>Simulation setup</h2>
              <div className="replacement-actions">
                <button className="text-button" onClick={addPage}>
                  <Plus size={16} /> Add Page
                </button>
                <button className="text-button" onClick={randomize}>
                  <Shuffle size={16} /> Random Generate
                </button>
                <button
                  className="text-button"
                  onClick={() =>
                    update({
                      frames: "3",
                      references: SAMPLE.join(", "),
                      result: null,
                      step: 0,
                      compare: false,
                      belady: false,
                    })
                  }
                >
                  Load Example
                </button>
                <button className="text-button" onClick={reset}>
                  <RotateCcw size={16} /> Reset
                </button>
              </div>
            </div>
            <LayoutGroup id="replacement-algorithms">
              <div
                className="replacement-algorithms"
                role="group"
                aria-label="Replacement algorithms"
              >
                {ALGORITHMS.map((a) => (
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    key={a}
                    aria-pressed={state.algorithm === a}
                    onClick={() => {
                      setPlaying(false);
                      update({ algorithm: a, result: null, step: 0 });
                    }}
                  >
                    {state.algorithm === a && (
                      <motion.i
                        layoutId="replacement-active"
                        transition={spring}
                      />
                    )}
                    <MemoryAlgorithmIcon algorithm={a} compact />
                    <span>{ALGORITHM_NAMES[a]}</span>
                  </motion.button>
                ))}
              </div>
            </LayoutGroup>
            <div className="replacement-form">
              <label>
                Number of Frames
                <input
                  aria-label="Number of Frames"
                  type="number"
                  min="1"
                  max="64"
                  value={state.frames}
                  onChange={(e) =>
                    update({ frames: e.target.value, result: null, step: 0 })
                  }
                />
              </label>
              <label>
                Algorithm
                <Select
                  aria-label="Replacement algorithm"
                  value={state.algorithm}
                  onChange={(e) =>
                    update({
                      algorithm: e.target.value as ReplacementAlgorithm,
                      result: null,
                      step: 0,
                    })
                  }
                >
                  {ALGORITHMS.map((a) => (
                    <option key={a} value={a}>
                      {ALGORITHM_NAMES[a]}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="replacement-reference">
                Reference String
                <textarea
                  aria-label="Reference String"
                  value={state.references}
                  onChange={(e) =>
                    update({
                      references: e.target.value,
                      result: null,
                      step: 0,
                      belady: false,
                    })
                  }
                />
              </label>
            </div>
            <div className="page-tokens">
              {(references ?? []).map((p, i) => (
                <button
                  key={i}
                  title={"Delete page " + p}
                  aria-label={"Delete page " + p + " at position " + (i + 1)}
                  onClick={() => deletePage(i)}
                  style={{ "--page-color": hue(p) } as CSSProperties}
                >
                  {p}
                  <span>×</span>
                </button>
              ))}
            </div>
            {validation && (
              <p className="replacement-error" role="alert">
                {validation}
              </p>
            )}
            {(state.algorithm === "lfu" || state.algorithm === "mfu") && (
              <div className="lfu-options">
                <span>Frequency policy</span>
                <label>
                  <input
                    type="radio"
                    checked={state.scope === "resident"}
                    onChange={() => update({ scope: "resident", result: null })}
                  />{" "}
                  Resident lifetime
                </label>
                <label>
                  <input
                    type="radio"
                    checked={state.scope === "cumulative"}
                    onChange={() =>
                      update({ scope: "cumulative", result: null })
                    }
                  />{" "}
                  Cumulative
                </label>
                <label>
                  Tie break
                  <Select
                    value={state.tie}
                    onChange={(e) =>
                      update({
                        tie: e.target.value as "fifo" | "lru",
                        result: null,
                      })
                    }
                  >
                    <option value="fifo">FIFO</option>
                    <option value="lru">LRU</option>
                  </Select>
                </label>
                <small>
                  Default: frequency while resident; equal counts are ordered
                  FIFO.
                </small>
              </div>
            )}
          </section>
        </div>
        {view === "simulator" && result && step && (
          <>
            <div className="replacement-stats">
              <div className="stat">
                <span>Total Page Faults</span>
                <strong>
                  <Counter value={currentFaults} />
                </strong>
                <small>Final {result.metrics.faults}</small>
              </div>
              <div className="stat">
                <span>Total Page Hits</span>
                <strong>
                  <Counter value={currentHits} />
                </strong>
                <small>Final {result.metrics.hits}</small>
              </div>
              <div className="stat">
                <span>Fault Rate</span>
                <strong>
                  <Counter
                    value={(currentFaults / (stepIndex + 1)) * 100}
                    digits={1}
                  />
                  %
                </strong>
                <small>Final {pct(result.metrics.faultRate)}</small>
              </div>
              <div className="stat">
                <span>Hit Rate</span>
                <strong>
                  <Counter
                    value={(currentHits / (stepIndex + 1)) * 100}
                    digits={1}
                  />
                  %
                </strong>
                <small>Final {pct(result.metrics.hitRate)}</small>
              </div>
              <div className="stat">
                <span>Replacements</span>
                <strong>
                  <Counter
                    value={
                      result.steps
                        .slice(0, stepIndex + 1)
                        .filter((s) => s.evicted !== null).length
                    }
                  />
                </strong>
                <small>{result.metrics.replacements} total</small>
              </div>
              <div className="stat">
                <span>References</span>
                <strong>
                  <Counter value={stepIndex + 1} />
                  <small> / {result.metrics.totalReferences}</small>
                </strong>
                <small>Current step {stepIndex + 1}</small>
              </div>
            </div>
            <section className="panel memory-panel">
              <div className="panel-heading">
                <h2>Live memory</h2>
                <span className={"status-pill " + (step.hit ? "hit" : "fault")}>
                  {step.hit ? "PAGE HIT" : "PAGE FAULT"} · STEP {stepIndex + 1}
                </span>
              </div>
              <MemoryScene
                result={result}
                index={stepIndex}
                instant={state.instant}
                speed={state.speed}
                playing={playing}
              />
            </section>
            <section className="panel">
              <div className="panel-heading replacement-table-head">
                <h2>Page Frame Table</h2>
                <div className="replacement-actions">
                  <button
                    className="icon-btn"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(0.75, z - 0.1))}
                  >
                    <ZoomOut size={17} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))}
                  >
                    <ZoomIn size={17} />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label="Fullscreen table"
                    onClick={() => {
                      const el = document.querySelector(".frame-table-scroll");
                      if (el?.requestFullscreen) {
                        void el.requestFullscreen();
                      }
                    }}
                  >
                    <Maximize2 size={17} />
                  </button>
                  <span className="muted">{Math.round(zoom * 100)}%</span>
                </div>
              </div>
              <div className="frame-table-scroll" style={zoomStyle}>
                <LayoutGroup id="frame-timeline">
                  <table className="frame-table">
                    <thead>
                      <tr>
                        <th>Reference</th>
                        {result.references.map((p, i) => (
                          <th
                            key={i}
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (
                                e.key === String.fromCharCode(13) ||
                                e.key === String.fromCharCode(32)
                              ) {
                                e.preventDefault();
                                seek(i);
                              }
                            }}
                            className={stepIndex === i ? "selected-step" : ""}
                            onClick={() => seek(i)}
                            title={"Select reference " + (i + 1)}
                          >
                            <span>
                              {p}
                              {stepIndex === i && (
                                <motion.i
                                  layoutId="table-active-column"
                                  className="table-active-column"
                                  transition={spring}
                                />
                              )}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: result.frames }, (_, frame) => (
                        <tr key={frame}>
                          <th>Frame {frame + 1}</th>
                          {result.steps.map((s, i) => (
                            <td
                              key={i}
                              onClick={() => seek(i)}
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (
                                  e.key === String.fromCharCode(13) ||
                                  e.key === String.fromCharCode(32)
                                ) {
                                  e.preventDefault();
                                  seek(i);
                                }
                              }}
                              title={
                                "Frame " +
                                (frame + 1) +
                                " · page " +
                                (s.frames[frame] ?? "empty") +
                                " · " +
                                (s.hit ? "hit" : "fault") +
                                " · " +
                                s.reason
                              }
                              className={
                                (i === stepIndex ? "selected-step " : "") +
                                (s.loadedFrame === frame
                                  ? " newly-loaded"
                                  : "") +
                                (s.evicted !== null && s.loadedFrame === frame
                                  ? " replaced"
                                  : "")
                              }
                            >
                              <motion.span
                                initial={false}
                                animate={{
                                  opacity: i <= stepIndex ? 1 : 0,
                                  y: i <= stepIndex ? 0 : 6,
                                }}
                                transition={{
                                  duration: state.instant || reduced ? 0 : 0.2,
                                }}
                              >
                                {i <= stepIndex ? (s.frames[frame] ?? "—") : ""}
                              </motion.span>
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr>
                        <th>Hit / Fault</th>
                        {result.steps.map((s, i) => (
                          <td
                            key={i}
                            onClick={() => seek(i)}
                            title={s.reason}
                            className={
                              (i === stepIndex ? "selected-step " : "") +
                              (s.hit ? "hit-cell" : "fault-cell")
                            }
                          >
                            {i <= stepIndex ? (s.hit ? "HIT" : "FAULT") : "·"}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </LayoutGroup>
              </div>
            </section>
            <section className="panel simulation-controls">
              <div className="panel-heading">
                <h2>Simulation controls</h2>
                <label className="speed-control">
                  Speed
                  <Select
                    value={state.speed}
                    onChange={(e) => update({ speed: Number(e.target.value) })}
                  >
                    {[0.25, 0.5, 1, 2, 4, 8].map((v) => (
                      <option key={v} value={v}>
                        {v}×
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
              <div className="transport">
                <button aria-label="Jump to start" onClick={() => seek(0)}>
                  <ChevronsLeft />
                </button>
                <button
                  aria-label="Previous step"
                  onClick={() => seek(stepIndex - 1)}
                >
                  <ArrowLeft />
                </button>
                <button
                  className="play-button"
                  aria-label={playing ? "Pause" : "Play"}
                  onClick={() => {
                    if (state.instant) {
                      seek(result.steps.length - 1);
                      return;
                    }
                    if (state.stepByStep) {
                      seek(stepIndex + 1);
                      return;
                    }
                    if (stepIndex === result.steps.length - 1) seek(0);
                    setPlaying((v) => !v);
                  }}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <button
                  aria-label="Next step"
                  onClick={() => seek(stepIndex + 1)}
                >
                  <ArrowRight />
                </button>
                <button
                  aria-label="Jump to end"
                  onClick={() => seek(result.steps.length - 1)}
                >
                  <ChevronsRight />
                </button>
                <button aria-label="Restart" onClick={() => seek(0)}>
                  <Square />
                </button>
                <input
                  aria-label="Timeline slider"
                  type="range"
                  min="0"
                  max={result.steps.length - 1}
                  value={stepIndex}
                  onChange={(e) => seek(Number(e.target.value))}
                />
                <label>
                  <MotionCheckbox
                    checked={state.instant}
                    onChange={(e) => {
                      setPlaying(false);
                      update({
                        instant: e.target.checked,
                        stepByStep: false,
                        step: e.target.checked
                          ? result.steps.length - 1
                          : state.step,
                      });
                    }}
                  />{" "}
                  Instant result
                </label>
                <label>
                  <MotionCheckbox
                    checked={state.stepByStep}
                    onChange={(e) =>
                      update({ stepByStep: e.target.checked, instant: false })
                    }
                  />{" "}
                  Step-by-step
                </label>
              </div>
            </section>
          </>
        )}
        {view === "simulator" && !result && (
          <section className="panel replacement-empty">
            <Activity size={30} />
            <strong>Ready to simulate</strong>
            <div className="empty-frames">
              {Array.from({ length: Math.min(frames ?? 3, 8) }, (_, i) => (
                <div key={i}>
                  <small>FRAME {i + 1}</small>
                  <strong>—</strong>
                </div>
              ))}
            </div>
            <span>
              Enter frame count and a reference string, then run the algorithm.
            </span>
          </section>
        )}
        {view === "comparison" && all.length > 0 && (
          <section className="comparison-results">
            <div className="page-title">
              <div>
                <h2>Algorithm comparison</h2>
                <p className="muted">
                  {frames} frames · {references!.length} references · fewer
                  faults ranks higher
                </p>
              </div>
              <button className="secondary" onClick={useBelady}>
                Show Belady’s Anomaly
              </button>
            </div>
            <div className="panel replacement-chart">
              <h3>Page faults and hits</h3>
              <ResponsiveContainer width="100%" height={270}>
                <BarChart
                  data={all.map((r) => ({
                    name:
                      r.algorithm === "optimal"
                        ? "OPT"
                        : ALGORITHM_NAMES[r.algorithm],
                    faults: r.metrics.faults,
                    hits: r.metrics.hits,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "var(--muted)" }}
                    interval={0}
                  />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    isAnimationActive={!reduced && !state.instant}
                    dataKey="faults"
                    fill="var(--danger)"
                    name="Faults"
                    animationDuration={350}
                  />
                  <Bar
                    isAnimationActive={!reduced && !state.instant}
                    dataKey="hits"
                    fill="var(--success)"
                    name="Hits"
                    animationDuration={350}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="panel replacement-chart">
              <h3>Cumulative page faults by reference</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={allCumulative}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="step"
                    label={{
                      value: "Reference step",
                      position: "insideBottom",
                      offset: -4,
                    }}
                  />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    isAnimationActive={!reduced && !state.instant}
                    animationDuration={400}
                    dot={false}
                    strokeWidth={2}
                    type="monotone"
                    dataKey="fifo"
                    stroke="#dc6659"
                    name="FIFO"
                  />
                  <Line
                    isAnimationActive={!reduced && !state.instant}
                    animationDuration={400}
                    dot={false}
                    strokeWidth={2}
                    type="monotone"
                    dataKey="lru"
                    stroke="#5276d8"
                    name="LRU"
                  />
                  <Line
                    isAnimationActive={!reduced && !state.instant}
                    animationDuration={400}
                    dot={false}
                    strokeWidth={2}
                    type="monotone"
                    dataKey="optimal"
                    stroke="#2a9b75"
                    name="OPT"
                  />
                  <Line
                    isAnimationActive={!reduced && !state.instant}
                    animationDuration={400}
                    dot={false}
                    strokeWidth={2}
                    type="monotone"
                    dataKey="clock"
                    stroke="#a56bc8"
                    name="Clock"
                  />
                  <Line
                    isAnimationActive={!reduced && !state.instant}
                    animationDuration={400}
                    dot={false}
                    strokeWidth={2}
                    type="monotone"
                    dataKey="lfu"
                    stroke="#d09436"
                    name="LFU"
                  />
                  <Line
                    isAnimationActive={!reduced && !state.instant}
                    animationDuration={400}
                    dot={false}
                    strokeWidth={2}
                    type="monotone"
                    dataKey="mfu"
                    stroke="#398f9f"
                    name="MFU"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="panel frame-analysis">
              <h3>Frame analysis · page faults</h3>
              <ResponsiveContainer width="100%" height={270}>
                <LineChart
                  data={Array.from(
                    { length: Math.min(12, references!.length + 2) },
                    (_, i) =>
                      ({
                        frames: i + 1,
                        ...Object.fromEntries(
                          ALGORITHMS.map((a) => [
                            a,
                            runReplacement(
                              a,
                              i + 1,
                              references!,
                              options(state),
                            ).metrics.faults,
                          ]),
                        ),
                      }) as Record<string, number>,
                  )}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="frames"
                    label={{
                      value: "Number of frames",
                      position: "insideBottom",
                      offset: -4,
                    }}
                  />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="fifo" stroke="#dc6659" name="FIFO" />
                  <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="lru" stroke="#5276d8" name="LRU" />
                  <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="optimal" stroke="#2a9b75" name="OPT" />
                  <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="clock" stroke="#a56bc8" name="Clock" />
                  <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="lfu" stroke="#d09436" name="LFU" />
                  <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="mfu" stroke="#398f9f" name="MFU" />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="panel replacement-rank">
              <h3>Results & ranking</h3>
              {[...all]
                .sort((a, b) => a.metrics.faults - b.metrics.faults)
                .map((r, i) => (
                  <div key={r.algorithm} className="rank-row">
                    <b>{i + 1}</b>
                    <strong>{ALGORITHM_NAMES[r.algorithm]}</strong>
                    <span>{r.metrics.faults} faults</span>
                    <span>{r.metrics.hits} hits</span>
                    <span>
                      {pct(r.metrics.faultRate)} fault ·{" "}
                      {pct(r.metrics.hitRate)} hit
                    </span>
                  </div>
                ))}
            </div>
            <div className="comparison-tables">
              {all.map((r) => (
                <div className="panel mini-table" key={r.algorithm}>
                  <h3>
                    {ALGORITHM_NAMES[r.algorithm]}{" "}
                    <span>{r.metrics.faults} faults</span>
                  </h3>
                  <div className="frame-table-scroll">
                    <table className="frame-table">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          {r.references.map((p, i) => (
                            <th key={i}>{p}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: r.frames }, (_, f) => (
                          <tr key={f}>
                            <th>F{f + 1}</th>
                            {r.steps.map((s, i) => (
                              <td
                                key={i}
                                className={s.hit ? "hit-cell" : "fault-cell"}
                              >
                                {s.frames[f] ?? "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                        <tr>
                          <th>Hit / Fault</th>
                          {r.steps.map((step, i) => (
                            <td
                              key={i}
                              className={step.hit ? "hit-cell" : "fault-cell"}
                            >
                              {step.hit ? "HIT" : "FAULT"}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
            {state.belady && (
              <div className="panel belady-panel">
                <h3>Belady’s Anomaly · FIFO</h3>
                <p>
                  For this reference string, increasing frames from 3 to 4
                  raises FIFO page faults. More frames do not guarantee fewer
                  faults for every replacement algorithm.
                </p>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={beladyData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="frames"
                      label={{
                        value: "Number of frames",
                        position: "insideBottom",
                        offset: -4,
                      }}
                    />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line
                      isAnimationActive={!reduced && !state.instant}
                      animationDuration={400}
                      dot={false}
                      strokeWidth={2}
                      dataKey="fifo"
                      stroke="#dc6659"
                      name="FIFO faults"
                    />
                    <Line isAnimationActive={!reduced&&!state.instant} animationDuration={400} dot={false} strokeWidth={2} dataKey="lru" stroke="#5276d8" name="LRU faults" />
                    <Line
                      isAnimationActive={!reduced && !state.instant}
                      animationDuration={400}
                      dot={false}
                      strokeWidth={2}
                      dataKey="optimal"
                      stroke="#2a9b75"
                      name="OPT faults"
                    />
                  </LineChart>
                </ResponsiveContainer>
                <p className="mono">
                  FIFO:{" "}
                  {beladyData
                    .map((d) => (d as Record<string, number>).fifo)
                    .join(" → ")}{" "}
                  faults for 1–6 frames
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </MotionScope>
  );
}
export default PageReplacement;
