import { useTimelinePlayback } from "./useTimelinePlayback";
import ProcessInputPanel from "./ProcessInputPanel";
import type * as React from "react";
import { MotionCheckbox, Select } from "./controls";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  LayoutGroup,
  useReducedMotion,
  useMotionValue,
} from "motion/react";
import {
  Activity,
  CalendarClock,
  Timer,
  Zap,
  RefreshCw,
  Flag,
  Layers,
  GitBranch,
  Gauge,
  Cpu,
  MemoryStick,
  BarChart3,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Download,
  FlaskConical,
  Moon,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Save,
  Settings2,
  Square,
  Sun,
  Workflow,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { schedule } from "./engine/scheduler";
import { validateDetailed } from "./engine/validation";
import { normalizeConfig, normalizeProcesses } from "./engine/normalization";
import { ALGORITHMS, LABELS, defaultConfig } from "./engine/types";
import type {
  Algorithm,
  ProcessInput,
  SchedulerConfig,
  SimulationResult,
} from "./engine/types";
import { colors, lesson, sample, scenarios } from "./data";
import ComparisonExtras from "./ComparisonExtras";
import WhatIf from "./WhatIf";
import CpuScene from "./CpuScene";
import {
  AnimatedValue,
  Disclosure,
  MotionScope,
  spring,
  pageTransition,
} from "./motion";
import PageReplacement from "./PageReplacement";
import Gantt from "./Gantt";
import { snapshotAt } from "./engine/simulation";
type Page = "overview" | "simulator" | "comparison" | "library" | "practice";
type Module = "cpu" | "memory";
type Theme = "dark" | "light" | "system";
type Mode = "instant" | "animation" | "step";
type HistoryItem = {
  at: string;
  algorithm: Algorithm;
  awt: number;
  atat: number;
  art: number;
  elapsed: number;
  processCount: number;
};
const fmt = (v: number) =>
  Number.isInteger(v)
    ? String(v)
    : v.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
const executionOrder = (result: SimulationResult) =>
  result.segments.filter((s) => s.kind === "run").map((s) => s.pid ?? "");
const orderCorrect = (value: string, result: SimulationResult) => {
  const entered = value
    .split(/[,→]+/)
    .map((pid) => pid.trim())
    .filter(Boolean);
  return (
    entered.length > 0 && entered.join("|") === executionOrder(result).join("|")
  );
};
const winners = (
  results: SimulationResult[],
  key: "awt" | "atat" | "art" | "utilization" | "throughput" | "switches",
) => {
  const values = results.map((r) => r.metrics[key]);
  const target =
    key === "utilization" || key === "throughput"
      ? Math.max(...values)
      : Math.min(...values);
  return results
    .filter((r) => Math.abs(r.metrics[key] - target) < 1e-7)
    .map((r) => LABELS[r.algorithm])
    .join(" · ");
};
const comparisonSummary = (
  results: SimulationResult[],
  key: "awt" | "atat" | "art" | "utilization" | "throughput" | "switches",
) => {
  const values = results.map((r) => r.metrics[key]);
  const value =
    key === "utilization" || key === "throughput"
      ? Math.max(...values)
      : Math.min(...values);
  const ties = results.filter(
    (r) => Math.abs(r.metrics[key] - value) < 1e-7,
  ).length;
  const switches = [...results].sort(
    (a, b) => b.metrics.switches - a.metrics.switches,
  )[0];
  const waiting = [...results].sort(
    (a, b) => b.metrics.maxWaiting - a.metrics.maxWaiting,
  )[0];
  const units =
    key === "utilization"
      ? "%"
      : key === "throughput"
        ? " tiến trình/đơn vị thời gian"
        : "";
  return `Giá trị ${fmt(value)}${units}${ties > 1 ? ` · ${ties} thuật toán đồng hạng` : ""}. Nhiều chuyển ngữ cảnh nhất: ${LABELS[switches.algorithm]} (${switches.metrics.switches}). Max WT cao nhất: ${LABELS[waiting.algorithm]} (${fmt(waiting.metrics.maxWaiting)}).`;
};
const getStored = <T,>(key: string, fallback: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : fallback;
  } catch {
    return fallback;
  }
};
const getStoredList = <T,>(key: string): T[] => {
  const value = getStored<unknown>(key, []);
  return Array.isArray(value)
    ? (value.filter((item) => item !== null && typeof item === "object") as T[])
    : [];
};
const saveFile = (name: string, text: string, type = "text/plain") => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
const metricNames: Record<string, string> = {
  AT: "Arrival Time",
  BT: "Burst Time",
  PRI: "Priority",
  FIRST: "First Start",
  CT: "Completion Time",
  TAT: "Turnaround Time",
  WT: "Waiting Time",
  RT: "Response Time",
};
const btn = (active = false) => `chip ${active ? "active" : ""}`;
const algorithmIcons = {
  fcfs: CalendarClock,
  sjf: Timer,
  srtf: Zap,
  rr: RefreshCw,
  priority: Flag,
  mlq: Layers,
  mlfq: GitBranch,
  cfs: Gauge,
} as const;

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>
        <AnimatedValue value={value} />
      </strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}
function AlgorithmIcon({ algorithm }: { algorithm: Algorithm }) {
  const Icon = algorithmIcons[algorithm];
  return (
    <span className={`algorithm-icon icon-${algorithm}`}>
      <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
    </span>
  );
}
function LiveClock({
  clock,
  time,
}: {
  clock: import("motion/react").MotionValue<number>;
  time: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(
    () =>
      clock.on("change", (value) => {
        if (ref.current) ref.current.textContent = fmt(value);
      }),
    [clock],
  );
  return <span ref={ref}>{fmt(time)}</span>;
}
function App() {
  const reduced = useReducedMotion();
  const clock = useMotionValue(0);
  const [module, setModule] = useState<Module>(() =>
      getStored("oslab-module", "cpu"),
    ),
    [sidebarCollapsed, setSidebarCollapsed] = useState(false),
    [page, setPage] = useState<Page>("simulator"),
    [theme, setTheme] = useState<Theme>(() => getStored("oslab-theme", "dark")),
    [processes, setProcesses] = useState<ProcessInput[]>(() =>
      normalizeProcesses(getStored("oslab-processes", sample)),
    ),
    [config, setConfig] = useState<SchedulerConfig>(() =>
      normalizeConfig(getStored("oslab-config", defaultConfig)),
    ),
    [result, setResult] = useState<SimulationResult | null>(null),
    [lastResult, setLastResult] = useState<SimulationResult | null>(null),
    [time, setViewTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [mode, setMode] = useState<Mode>("animation"),
    [selected, setSelected] = useState<string>(),
    [scale, setScale] = useState(1),
    [showCode, setShowCode] = useState(false),
    [showLog, setShowLog] = useState(true),
    [showFormula, setShowFormula] = useState(false),
    [hideAnswers, setHideAnswers] = useState(false),
    [formula, setFormula] = useState<string>(),
    [notice, setNotice] = useState(""),
    [compareSet, setCompareSet] = useState<Algorithm[]>(ALGORITHMS),
    [compareView, setCompareView] = useState<"table" | "chart">("table"),
    [metric, setMetric] = useState<
      "awt" | "atat" | "art" | "utilization" | "throughput" | "switches"
    >("awt"),
    [sortKey, setSortKey] = useState<
      "awt" | "atat" | "art" | "utilization" | "throughput" | "switches"
    >("awt"),
    [sortAsc, setSortAsc] = useState(true),
    [history, setHistory] = useState<HistoryItem[]>(() =>
      getStoredList<HistoryItem>("oslab-history"),
    ),
    [saved, setSaved] = useState<
      { name: string; processes: ProcessInput[]; config: SchedulerConfig }[]
    >(() =>
      getStoredList<{
        name: string;
        processes: ProcessInput[];
        config: SchedulerConfig;
      }>("oslab-scenarios"),
    ),
    [practice, setPractice] = useState({ ct: "", tat: "", wt: "", rt: "" }),
    [practiceChecked, setPracticeChecked] = useState(false),
    [practiceOrder, setPracticeOrder] = useState("");
  const scrubberRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  useEffect(
    () =>
      clock.on("change", (value) => {
        if (scrubberRef.current) scrubberRef.current.value = String(value);
      }),
    [clock],
  );
  const setTime = useCallback(
    (next: number) => {
      clock.set(next);
      setViewTime(next);
    },
    [clock],
  );
  const selectProcess = useCallback((pid: string) => setSelected(pid), []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    localStorage.setItem("oslab-history", JSON.stringify(history));
  }, [history]);
  useEffect(() => {
    localStorage.setItem("oslab-theme", JSON.stringify(theme));
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    localStorage.setItem("oslab-processes", JSON.stringify(processes));
    localStorage.setItem("oslab-config", JSON.stringify(config));
    setTime(0);
    setPlaying(false);
    setResult(null);
  }, [processes, config, setTime]);
  useEffect(() => {
    localStorage.setItem("oslab-scenarios", JSON.stringify(saved));
  }, [saved]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(id);
  }, [notice]);
  const issues = useMemo(
    () => validateDetailed(processes, config),
    [processes, config],
  );
  const errors = useMemo(() => issues.map((issue) => issue.message), [issues]);
  const compareErrors = useMemo(
    () =>
      page === "comparison"
        ? compareSet.flatMap((algorithm) =>
            validateDetailed(processes, { ...config, algorithm }).map(
              (issue) => `${LABELS[algorithm]}: ${issue.message}`,
            ),
          )
        : [],
    [page, compareSet, processes, config],
  );
  const comparison = useMemo(() => {
    if (page !== "comparison" || compareErrors.length) return [];
    return compareSet
      .map((algorithm) => {
        try {
          return schedule(processes, { ...config, algorithm });
        } catch {
          return null;
        }
      })
      .filter((v): v is SimulationResult => v !== null);
  }, [page, processes, config, compareSet, compareErrors]);
  const duration = result?.metrics.elapsed ?? 0;
  const times = useMemo(
    () => (result ? result.snapshots.map((s) => s.time) : [0]),
    [result],
  );
  const finishPlayback = useCallback(() => setPlaying(false), []);
  useTimelinePlayback({
    clock,
    playing,
    enabled: !!result && mode !== "instant",
    speed,
    duration,
    times,
    onTime: setViewTime,
    onEnd: finishPlayback,
  });
  const snapshot = useMemo(
    () =>
      result
        ? snapshotAt(
            time,
            result.processes,
            result.segments,
            result.events,
            config,
          )
        : null,
    [result, time, config],
  );
  const activeEvent = result?.events
    .filter((e) => e.time <= time + 1e-8)
    .at(-1);
  const step = (direction: number) => {
    setPlaying(false);
    if (!result) return;
    const time = clock.get();
    const target =
      direction > 0
        ? times.find((t) => t > time + 1e-7)
        : [...times].reverse().find((t) => t < time - 1e-7);
    setTime(target ?? (direction > 0 ? duration : 0));
  };
  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !result ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            "input,textarea,select,button,[contenteditable]",
          ))
      )
        return;
      const time = clock.get();
      const boundaries = [
        0,
        ...new Set(
          result.segments.flatMap((segment) => [segment.start, segment.end]),
        ),
      ].sort((a, b) => a - b);
      if (event.code === "Space") {
        event.preventDefault();
        if (mode === "animation") {
          if (time >= duration) setTime(0);
          setPlaying((value) => !value);
        } else if (mode === "step")
          setTime(boundaries.find((value) => value > time + 1e-7) ?? duration);
        else setTime(duration);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setPlaying(false);
        setTime(boundaries.find((value) => value > time + 1e-7) ?? duration);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setPlaying(false);
        setTime(
          [...boundaries].reverse().find((value) => value < time - 1e-7) ?? 0,
        );
      } else if (event.key === "Home") {
        event.preventDefault();
        setPlaying(false);
        setTime(0);
      } else if (event.key === "End") {
        event.preventDefault();
        setPlaying(false);
        setTime(duration);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [result, mode, duration, clock, setTime]);
  const update = (i: number, key: keyof ProcessInput, value: string) =>
    setProcesses((old) =>
      old.map((p, j) =>
        j === i
          ? {
              ...p,
              [key]: key === "pid" || key === "color" ? value : Number(value),
            }
          : p,
      ),
    );
  const addProcess = (copy?: ProcessInput) => {
    const n =
      Math.max(
        0,
        ...processes.map((p) => Number(p.pid.match(/^P(\d+)$/)?.[1] ?? 0)),
      ) + 1;
    setProcesses((p) => [
      ...p,
      {
        ...(copy ?? {
          arrival: 0,
          burst: 3,
          priority: n,
          queue: 0,
          nice: 0,
          color: colors[(n - 1) % colors.length],
        }),
        pid: `P${n}`,
        color: colors[(n - 1) % colors.length],
      },
    ]);
  };
  const loadScenario = (s: (typeof scenarios)[number]) => {
    setProcesses(s.processes.map((p) => ({ ...p })));
    setConfig((c) => ({ ...c, ...s.config, algorithm: s.algorithm }));
    setPage("simulator");
    setNotice(`Đã nạp: ${s.title}`);
  };
  const exportData = (kind: "json" | "csv") => {
    if (kind === "json")
      saveFile(
        "cpu-processes.json",
        JSON.stringify({ processes, config }, null, 2),
        "application/json",
      );
    else
      saveFile(
        "cpu-processes.csv",
        [
          "pid,arrival,burst,priority,queue,nice,color",
          ...processes.map((p) =>
            [
              p.pid,
              p.arrival,
              p.burst,
              p.priority,
              p.queue,
              p.nice,
              p.color,
            ].join(","),
          ),
        ].join("\n"),
        "text/csv",
      );
  };
  const parseRows = (text: string) => {
    try {
      let rows: ProcessInput[];
      if (text.trim().startsWith("{") || text.trim().startsWith("[")) {
        const data = JSON.parse(text);
        rows = normalizeProcesses(Array.isArray(data) ? data : data.processes);
        if (!Array.isArray(data) && data.config)
          setConfig(normalizeConfig(data.config));
      } else {
        const lines = text
          .trim()
          .split(/\r?\n/)
          .map((line) => line.split(/[\t,]/).map((v) => v.trim()));
        const header = lines[0].some(
          (x) => Number.isNaN(Number(x)) && x.toLowerCase().includes("pid"),
        );
        const values = header ? lines.slice(1) : lines;
        rows = values.map((r, i) => ({
          pid: r[0] || `P${i + 1}`,
          arrival: Number(r[1] ?? 0),
          burst: Number(r[2] ?? 1),
          priority: Number(r[3] ?? i + 1),
          queue: Number(r[4] ?? 0),
          nice: Number(r[5] ?? 0),
          color: r[6] || colors[i % colors.length],
        }));
      }
      if (!Array.isArray(rows) || !rows.length) throw Error();
      setProcesses(rows);
      setNotice(`Đã nhập ${rows.length} tiến trình.`);
    } catch {
      setNotice(
        "Không đọc được dữ liệu. Dùng JSON hoặc CSV với cột PID, AT, BT.",
      );
    }
  };
  const saveHistory = () => {
    if (!result) return;
    setHistory((h) =>
      [
        {
          at: new Date().toLocaleString("vi-VN"),
          algorithm: config.algorithm,
          awt: result.metrics.awt,
          atat: result.metrics.atat,
          art: result.metrics.art,
          elapsed: result.metrics.elapsed,
          processCount: processes.length,
        },
        ...h,
      ].slice(0, 20),
    );
    setNotice("Đã lưu kết quả vào lịch sử.");
  };
  const saveScenario = () => {
    const name = prompt("Tên bộ dữ liệu:", `Scenario ${saved.length + 1}`);
    if (name) {
      setSaved((s) => [...s, { name, processes, config }]);
      setNotice("Đã lưu scenario.");
    }
  };
  const inputIssue = (row: number, field: string) =>
    issues.find((issue) => issue.row === row && issue.field === field)?.message;
  const configIssue = (field: string, queue?: number) =>
    issues.find(
      (issue) =>
        issue.row === undefined &&
        issue.field === field &&
        issue.queue === queue,
    )?.message;
  const runSimulation = () => {
    if (errors.length) {
      setNotice(errors[0]);
      return;
    }
    try {
      const computed = schedule(processes, config);
      setResult(computed);
      setLastResult(computed);
      setTime(mode === "instant" ? computed.metrics.elapsed : 0);
      setPlaying(mode === "animation");
      setFormula(undefined);
      setPractice({ ct: "", tat: "", wt: "", rt: "" });
      setPracticeOrder("");
      setPracticeChecked(false);
      setNotice("Đã tính toán từ dữ liệu hiện tại.");
    } catch (error) {
      setResult(null);
      setNotice(error instanceof Error ? error.message : "Không thể mô phỏng.");
    }
  };
  const moveProcess = (from: number, to: number) => {
    if (to < 0 || to >= processes.length) return;
    setProcesses((old) => {
      const next = [...old];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });
  };
  const setAlgorithm = (algorithm: Algorithm) =>
    setConfig((c) => ({ ...c, algorithm }));
  const changeConfig = (key: keyof SchedulerConfig, value: unknown) =>
    setConfig((c) => ({ ...c, [key]: value }));
  const showPriority =
    config.algorithm === "priority" || config.algorithm === "mlq";
  const showQueue = config.algorithm === "mlq";
  const showNice = config.algorithm === "cfs";
  return (
    <MotionScope instant={module === "cpu" && mode === "instant"} speed={speed}>
      <div
        className={"app app-shell " + (module === "memory" ? "os-memory" : "")}
        data-collapsed={sidebarCollapsed}
      >
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <aside
          className={"module-sidebar " + (sidebarCollapsed ? "collapsed" : "")}
        >
          <div className="sidebar-brand">
            <span className="brand-mark">
              <Activity size={20} />
            </span>
            <motion.span
              className="sidebar-brand-copy"
              animate={{
                opacity: sidebarCollapsed ? 0 : 1,
                width: sidebarCollapsed ? 0 : 170,
              }}
              transition={reduced ? { duration: 0 } : spring}
            >
              <b>OS Visualizer</b>
              <small>Operating System Lab</small>
            </motion.span>
          </div>
          <div className="sidebar-label">
            {!sidebarCollapsed && "Mô-đun"}
          </div>
          <LayoutGroup id="os-modules">
            {(
              [
                { id: "cpu", label: "CPU Scheduling", Icon: Cpu },
                { id: "memory", label: "Page Replacement", Icon: MemoryStick },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                className={"module-link " + (module === id ? "active" : "")}
                onClick={() => {
                  setPlaying(false);
                  setModule(id);
                  localStorage.setItem("oslab-module", JSON.stringify(id));
                }}
                aria-current={module === id ? "page" : undefined}
                title={sidebarCollapsed ? label : undefined}
              >
                <Icon size={19} />
                <motion.span
                  animate={{
                    opacity: sidebarCollapsed ? 0 : 1,
                    width: sidebarCollapsed ? 0 : 180,
                  }}
                  transition={reduced ? { duration: 0 } : spring}
                >
                  {label}
                </motion.span>
                {module === id && (
                  <motion.i
                    layoutId="module-indicator"
                    className="module-indicator"
                  />
                )}
              </button>
            ))}
          </LayoutGroup>
          <button
            className="sidebar-collapse"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
          >
            {sidebarCollapsed ? (
              <ChevronRight size={18} />
            ) : (
              <ChevronLeft size={18} />
            )}{" "}
            {!sidebarCollapsed && <span>Collapse</span>}
          </button>
        </aside>
        <div className="app-content">
          <header className="topbar">
            <button
              className="brand"
              onClick={() => {
                setModule("cpu");
                setPage("overview");
              }}
              aria-label="Về tổng quan"
            >
              <span className="brand-mark">
                <Activity size={20} />
              </span>
              <span>
                <b>
                  OS<span> LAB</span>
                </b>
                <small>OPERATING SYSTEM LAB</small>
              </span>
            </button>
            <nav aria-label="Điều hướng chính">
              {(
                [
                  ["overview", "Tổng quan", Activity],
                  ["simulator", "Mô phỏng", Workflow],
                  ["comparison", "So sánh", BarChart3],
                  ["library", "Thư viện", BookOpen],
                  ["practice", "Luyện tập", FlaskConical],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  className={page === id ? "nav active" : "nav"}
                  onClick={() => {
                    setPlaying(false);
                    setPage(id);
                  }}
                  aria-current={page === id ? "page" : undefined}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                  {page === id && (
                    <motion.i
                      className="tab-indicator"
                      layoutId="navigation-indicator"
                      transition={reduced ? { duration: 0 } : spring}
                    />
                  )}
                </button>
              ))}
            </nav>
            <div className="theme-switch" aria-label="Giao diện">
              {(
                [
                  ["light", Sun],
                  ["dark", Moon],
                  ["system", Settings2],
                ] as const
              ).map(([id, Icon]) => (
                <button
                  key={id}
                  className={theme === id ? "active" : ""}
                  onClick={() => setTheme(id)}
                  aria-label={`Giao diện ${id}`}
                  aria-pressed={theme === id}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </header>
          <main id="main" tabIndex={-1}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={module === "memory" ? "page-replacement" : page}
                initial={reduced ? false : pageTransition.initial}
                animate={pageTransition.animate}
                exit={reduced ? undefined : pageTransition.exit}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                {module === "memory" ? (
                  <PageReplacement view={page} onNavigate={setPage} />
                ) : (
                  <>
                    {page === "overview" && (
                      <>
                        <div className="page-title catalogue-title">
                          <span className="page-index" aria-hidden="true">01 / CPU</span>
                          <h1>Thuật toán lập lịch CPU</h1>
                          <button
                            className="secondary"
                            onClick={() => setPage("simulator")}
                          >
                            <Play size={18} /> Mở mô phỏng
                          </button>
                        </div>
                        <LayoutGroup>
                          <section className="algo-grid">
                            {ALGORITHMS.map((a) => (
                              <motion.div
                                layout
                                key={a}
                                className="panel algorithm-item"
                                data-algorithm={a}
                                initial={false}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  delay: 0,
                                  layout: spring,
                                }}
                              >
                                <button
                                  className="algorithm-open"
                                  onClick={() => {
                                    setAlgorithm(a);
                                    setPage("simulator");
                                  }}
                                >
                                  <AlgorithmIcon algorithm={a} />
                                  <h2>{LABELS[a]}</h2>
                                  <ChevronRight size={20} />
                                </button>
                                <p className="algorithm-summary">
                                  {lesson[a].idea}
                                </p>
                                <Disclosure
                                  className="algorithm-help"
                                  title="Nguyên lý"
                                >
                                  <p>{lesson[a].pseudocode.join(" ")}</p>
                                </Disclosure>
                              </motion.div>
                            ))}
                          </section>
                        </LayoutGroup>
                      </>
                    )}
                    {page === "simulator" && (
                      <>
                        <div className="page-title simulator-title">
                          <div>
                            <span className="page-index" aria-hidden="true">01 / CPU Scheduling</span>
                            <h1>Mô phỏng CPU</h1>
                            <p className="workspace-context">
                              {LABELS[config.algorithm]} <span>·</span>{" "}
                              <span className="mono">{processes.length}</span>{" "}
                              tiến trình
                            </p>
                          </div>
                          <div className="run-actions">
                            <button className="primary" onClick={runSimulation}>
                              <Play size={17} /> Run Simulation
                            </button>
                            <span className="status-pill">
                              <span className="live-dot" />{" "}
                              {playing
                                ? "ĐANG CHẠY"
                                : result && time >= duration
                                  ? "HOÀN THÀNH"
                                  : result
                                    ? "TẠM DỪNG"
                                    : "CHƯA CHẠY"}
                            </span>
                          </div>
                        </div>
                        <div className="workspace">
                          <ProcessInputPanel
                            addProcess={addProcess}
                            config={config}
                            setAlgorithm={setAlgorithm}
                            processes={processes}
                            setProcesses={setProcesses}
                            showPriority={showPriority}
                            showQueue={showQueue}
                            showNice={showNice}
                            selected={selected}
                            update={update}
                            inputIssue={inputIssue}
                            moveProcess={moveProcess}
                            issues={issues}
                            importRef={importRef}
                            exportData={exportData}
                            setNotice={setNotice}
                            parseRows={parseRows}
                            errors={errors}
                            changeConfig={changeConfig}
                            configIssue={configIssue}
                            setConfig={setConfig}
                            saveScenario={saveScenario}
                            saved={saved}
                          />
                          <div className="main-column">
                            <section className="panel live-panel">
                              <div className="panel-heading">
                                <div>
                                  <h2>
                                    CPU Core{" "}
                                    <span className="mono muted">
                                      t ={" "}
                                      <LiveClock clock={clock} time={time} />
                                    </span>
                                  </h2>
                                </div>
                                <span className="core-status">
                                  {snapshot?.running ? "BUSY" : "IDLE"}
                                </span>
                              </div>
                              {result && snapshot ? (
                                <CpuScene
                                  result={result}
                                  snapshot={snapshot}
                                  clock={clock}
                                  playing={playing}
                                  config={config}
                                  selected={selected}
                                  onSelect={selectProcess}
                                  instant={mode === "instant"}
                                  speed={speed}
                                />
                              ) : (
                                <div className="cpu-empty">
                                  <Cpu size={36} />
                                  <strong>CPU sẵn sàng</strong>
                                  <span>Chọn thuật toán và chạy mô phỏng.</span>
                                  <div className="pipeline-preview">
                                    <span>Incoming</span>
                                    <ChevronRight size={16} />
                                    <span>Ready Queue</span>
                                    <ChevronRight size={16} />
                                    <span>CPU</span>
                                    <ChevronRight size={16} />
                                    <span>Completed</span>
                                  </div>
                                </div>
                              )}
                            </section>
                            <section className="panel controls">
                              <div className="control-top">
                                <span className="eyebrow">
                                  Điều khiển mô phỏng
                                </span>
                                <div className="mode-switch">
                                  {(
                                    [
                                      ["instant", "Instant"],
                                      ["animation", "Animation"],
                                      ["step", "Step by step"],
                                    ] as const
                                  ).map(([id, label]) => (
                                    <button
                                      key={id}
                                      className={btn(mode === id)}
                                      aria-pressed={mode === id}
                                      onClick={() => {
                                        setMode(id);
                                        setPlaying(false);
                                        if (id === "instant") setTime(duration);
                                      }}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="transport">
                                <button
                                  disabled={!result}
                                  aria-label="Về đầu"
                                  onClick={() => {
                                    setPlaying(false);
                                    setTime(0);
                                  }}
                                >
                                  <ChevronsLeft />
                                </button>
                                <button
                                  disabled={!result}
                                  aria-label="Bước trước"
                                  onClick={() => step(-1)}
                                >
                                  <ChevronLeft />
                                </button>
                                <button
                                  disabled={!result}
                                  className="play-button"
                                  aria-label={playing ? "Tạm dừng" : "Phát"}
                                  onClick={() => {
                                    if (mode === "instant") setTime(duration);
                                    else if (mode === "step") step(1);
                                    else {
                                      if (time >= duration) setTime(0);
                                      setPlaying(!playing);
                                    }
                                  }}
                                >
                                  {playing ? <Pause /> : <Play />}
                                </button>
                                <button
                                  disabled={!result}
                                  aria-label="Bước tiếp"
                                  onClick={() => step(1)}
                                >
                                  <ChevronRight />
                                </button>
                                <button
                                  disabled={!result}
                                  aria-label="Đến cuối"
                                  onClick={() => {
                                    setPlaying(false);
                                    setTime(duration);
                                  }}
                                >
                                  <ChevronsRight />
                                </button>
                                <button
                                  disabled={!result}
                                  aria-label="Dừng"
                                  onClick={() => {
                                    setPlaying(false);
                                    setTime(0);
                                  }}
                                >
                                  <Square size={19} />
                                </button>
                                <button
                                  disabled={!result}
                                  aria-label="Khởi động lại"
                                  onClick={() => {
                                    setTime(0);
                                    setPlaying(mode === "animation");
                                  }}
                                >
                                  <RotateCcw size={18} />
                                </button>
                                <span className="transport-status">
                                  <span className="time-readout">
                                    <LiveClock clock={clock} time={time} />{" "}
                                    <i>/</i> {fmt(duration)}
                                  </span>
                                  <Select
                                    disabled={!result}
                                    aria-label="Tốc độ phát"
                                    value={speed}
                                    onChange={(e) =>
                                      setSpeed(Number(e.target.value))
                                    }
                                  >
                                    {[0.25, 0.5, 1, 2, 4, 8].map((v) => (
                                      <option key={v} value={v}>
                                        {v}×
                                      </option>
                                    ))}
                                  </Select>
                                </span>
                              </div>
                              <input
                                disabled={!result}
                                className="scrubber"
                                aria-label="Tua timeline"
                                type="range"
                                min="0"
                                max={duration || 1}
                                step="any"
                                value={Math.min(time, duration)}
                                onChange={(e) => {
                                  setPlaying(false);
                                  setTime(Number(e.target.value));
                                }}
                              />
                            </section>
                            <section className="panel gantt-panel">
                              <div className="panel-heading">
                                <div>
                                  <h2>Gantt Timeline</h2>
                                </div>
                                <div className="zoom-actions">
                                  <button
                                    onClick={() =>
                                      setScale((s) => Math.max(0.5, s / 1.3))
                                    }
                                    aria-label="Thu nhỏ"
                                  >
                                    −
                                  </button>
                                  <span>{Math.round(scale * 100)}%</span>
                                  <button
                                    onClick={() =>
                                      setScale((s) => Math.min(4, s * 1.3))
                                    }
                                    aria-label="Phóng to"
                                  >
                                    +
                                  </button>
                                  <button onClick={() => setScale(1)}>
                                    Fit
                                  </button>
                                </div>
                              </div>
                              {!result && lastResult && (
                                <p className="previous-gantt">
                                  Kết quả trước · Chạy lại để cập nhật
                                </p>
                              )}
                              {result || lastResult ? (
                                <Gantt
                                  result={(result ?? lastResult)!}
                                  playing={playing}
                                  clock={clock}
                                  time={
                                    result ? time : lastResult!.metrics.elapsed
                                  }
                                  selected={selected}
                                  onSelect={selectProcess}
                                  scale={scale}
                                />
                              ) : (
                                <div className="gantt-empty">
                                  <Workflow size={28} aria-hidden="true" />
                                  <p>Chạy mô phỏng để xem timeline.</p>
                                </div>
                              )}
                              <div className="legend">
                                <span>
                                  <i className="legend-idle" /> CPU Idle
                                </span>
                                <span>
                                  <i className="legend-switch" /> Context Switch
                                </span>
                                <span>
                                  <i className="legend-run" /> Process Run
                                </span>
                              </div>
                            </section>
                          </div>
                        </div>
                        {result && (
                          <>
                            <SimulationMetrics result={result} />
                            <div className="detail-grid">
                              <ResultPanel
                                config={config}
                                setHideAnswers={setHideAnswers}
                                hideAnswers={hideAnswers}
                                showFormula={showFormula}
                                setShowFormula={setShowFormula}
                                saveHistory={saveHistory}
                                result={result}
                                processes={processes}
                                setNotice={setNotice}
                                showPriority={showPriority}
                                selected={selected}
                                setSelected={setSelected}
                                setFormula={setFormula}
                                formula={formula}
                                history={history}
                              />
                              <section className="panel log-panel">
                                <div className="panel-heading">
                                  <div>
                                    <h2>Execution Log</h2>
                                  </div>
                                  <div className="panel-actions">
                                    <button
                                      className="text-button"
                                      aria-expanded={showLog}
                                      onClick={() => setShowLog(!showLog)}
                                    >
                                      {showLog ? "Ẩn" : "Hiện"} log
                                    </button>
                                    <button
                                      className="text-button"
                                      aria-expanded={showCode}
                                      onClick={() => setShowCode(!showCode)}
                                    >
                                      {showCode ? "Ẩn" : "Hiện"} code
                                    </button>
                                  </div>
                                </div>
                                {showLog && (
                                  <div className="event-log">
                                    {result.events
                                      .filter((e) => e.time <= time + 1e-8)
                                      .slice(-35)
                                      .reverse()
                                      .map((e, i) => (
                                        <div
                                          className={`event ${e.type}`}
                                          key={`${e.time}-${i}`}
                                        >
                                          <span className="event-time">
                                            t={fmt(e.time)}
                                          </span>
                                          <div>
                                            <b>{e.type.toUpperCase()}</b>
                                            <p>{e.message}</p>
                                          </div>
                                        </div>
                                      ))}
                                  </div>
                                )}
                                {showCode && (
                                  <div className="pseudocode">
                                    <strong>
                                      PSEUDOCODE · {LABELS[config.algorithm]}
                                    </strong>
                                    {lesson[config.algorithm].pseudocode.map(
                                      (line, i) => (
                                        <div
                                          key={i}
                                          className={
                                            activeEvent?.line === i + 1
                                              ? "current"
                                              : ""
                                          }
                                        >
                                          <span>
                                            {String(i + 1).padStart(2, "0")}
                                          </span>
                                          {line}
                                        </div>
                                      ),
                                    )}
                                  </div>
                                )}
                              </section>
                            </div>
                          </>
                        )}
                      </>
                    )}
                    {page === "comparison" && (
                      <>
                        <div className="page-title">
                          <div>
                            <h1>So sánh cùng dữ liệu</h1>
                          </div>
                          <button
                            className="primary"
                            onClick={() => setPage("simulator")}
                          >
                            <Settings2 size={17} /> Chỉnh dữ liệu
                          </button>
                        </div>
                        <section className="panel compare-controls">
                          <div className="algo-picks">
                            {ALGORITHMS.map((a) => (
                              <label
                                key={a}
                                className={
                                  compareSet.includes(a) ? "picked" : ""
                                }
                              >
                                <MotionCheckbox
                                  checked={compareSet.includes(a)}
                                  onChange={(e) =>
                                    setCompareSet((s) =>
                                      e.target.checked
                                        ? [...s, a]
                                        : s.filter((x) => x !== a),
                                    )
                                  }
                                />
                                {LABELS[a]}
                              </label>
                            ))}
                          </div>
                          <div className="compare-toolbar">
                            <button
                              className="text-button"
                              onClick={() => setCompareSet(ALGORITHMS)}
                            >
                              Chọn tất cả
                            </button>
                            <button
                              className="text-button"
                              onClick={() => setCompareSet([])}
                            >
                              Bỏ chọn
                            </button>
                            <label>
                              Tiêu chí quan trọng
                              <Select
                                value={metric}
                                onChange={(e) =>
                                  setMetric(e.target.value as typeof metric)
                                }
                              >
                                {[
                                  ["awt", "Waiting"],
                                  ["atat", "Turnaround"],
                                  ["art", "Response"],
                                  ["utilization", "CPU Utilization"],
                                  ["throughput", "Throughput"],
                                  ["switches", "Context Switches"],
                                ].map(([v, l]) => (
                                  <option key={v} value={v}>
                                    {l}
                                  </option>
                                ))}
                              </Select>
                            </label>
                            <div className="mode-switch">
                              <button
                                className={btn(compareView === "table")}
                                onClick={() => setCompareView("table")}
                              >
                                Bảng
                              </button>
                              <button
                                className={btn(compareView === "chart")}
                                onClick={() => setCompareView("chart")}
                              >
                                Biểu đồ
                              </button>
                            </div>
                          </div>
                        </section>
                        {compareErrors.length ? (
                          <p role="alert" className="error-box">
                            {compareErrors.slice(0, 6).join(" ")}
                          </p>
                        ) : comparison.length === 0 ? (
                          <p className="empty">Chọn ít nhất một thuật toán.</p>
                        ) : (
                          <>
                            <div className="comparison-insight">
                              <BarChart3 />
                              <div>
                                <strong>{winners(comparison, metric)}</strong>
                                <p>{comparisonSummary(comparison, metric)}</p>
                              </div>
                            </div>
                            <AnimatePresence mode="wait" initial={false}>
                              <motion.div
                                key={compareView}
                                layout
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.2 }}
                              >
                                {compareView === "table" ? (
                                  <section className="panel">
                                    <div className="table-scroll">
                                      <table className="results-table compare-table">
                                        <thead>
                                          <tr>
                                            <th>ALGORITHM</th>
                                            {(
                                              [
                                                ["awt", "AWT"],
                                                ["atat", "ATAT"],
                                                ["art", "ART"],
                                                ["utilization", "CPU %"],
                                                ["throughput", "THROUGHPUT"],
                                                ["switches", "SWITCHES"],
                                              ] as const
                                            ).map(([key, label]) => (
                                              <th key={key}>
                                                <button
                                                  onClick={() => {
                                                    setSortAsc(
                                                      sortKey === key
                                                        ? !sortAsc
                                                        : true,
                                                    );
                                                    setSortKey(key);
                                                  }}
                                                  aria-sort={
                                                    sortKey === key
                                                      ? sortAsc
                                                        ? "ascending"
                                                        : "descending"
                                                      : undefined
                                                  }
                                                >
                                                  {label}{" "}
                                                  {sortKey === key
                                                    ? sortAsc
                                                      ? "↑"
                                                      : "↓"
                                                    : ""}
                                                </button>
                                              </th>
                                            ))}
                                            <th>MAX WT</th>
                                            <th>ELAPSED</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {[...comparison]
                                            .sort(
                                              (a, b) =>
                                                (a.metrics[sortKey] -
                                                  b.metrics[sortKey]) *
                                                (sortAsc ? 1 : -1),
                                            )
                                            .map((r) => (
                                              <motion.tr
                                                layout="position"
                                                key={r.algorithm}
                                              >
                                                <td>
                                                  <b>{LABELS[r.algorithm]}</b>
                                                </td>
                                                {(
                                                  [
                                                    "awt",
                                                    "atat",
                                                    "art",
                                                    "utilization",
                                                    "throughput",
                                                    "switches",
                                                  ] as const
                                                ).map((key) => {
                                                  const best =
                                                    key === "utilization" ||
                                                    key === "throughput"
                                                      ? Math.max(
                                                          ...comparison.map(
                                                            (x) =>
                                                              x.metrics[key],
                                                          ),
                                                        )
                                                      : Math.min(
                                                          ...comparison.map(
                                                            (x) =>
                                                              x.metrics[key],
                                                          ),
                                                        );
                                                  return (
                                                    <td
                                                      key={key}
                                                      className={
                                                        Math.abs(
                                                          r.metrics[key] - best,
                                                        ) < 1e-7
                                                          ? "best"
                                                          : ""
                                                      }
                                                    >
                                                      {fmt(r.metrics[key])}
                                                      {Math.abs(
                                                        r.metrics[key] - best,
                                                      ) < 1e-7 && (
                                                        <Check size={13} />
                                                      )}
                                                    </td>
                                                  );
                                                })}
                                                <td>
                                                  {fmt(r.metrics.maxWaiting)}
                                                </td>
                                                <td>
                                                  {fmt(r.metrics.elapsed)}
                                                </td>
                                              </motion.tr>
                                            ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </section>
                                ) : (
                                  <div className="chart-grid">
                                    <section className="panel chart-panel">
                                      <h2>Waiting · Turnaround · Response</h2>
                                      <ResponsiveContainer
                                        width="100%"
                                        height={300}
                                      >
                                        <BarChart
                                          data={comparison.map((r) => ({
                                            name: LABELS[r.algorithm],
                                            AWT: r.metrics.awt,
                                            ATAT: r.metrics.atat,
                                            ART: r.metrics.art,
                                          }))}
                                        >
                                          <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#334155"
                                          />
                                          <XAxis
                                            dataKey="name"
                                            tick={{
                                              fill: "#94a3b8",
                                              fontSize: 11,
                                            }}
                                          />
                                          <YAxis tick={{ fill: "#94a3b8" }} />
                                          <Tooltip />
                                          <Legend />
                                          <Bar dataKey="AWT" fill="#818CF8" />
                                          <Bar dataKey="ATAT" fill="#22D3EE" />
                                          <Bar dataKey="ART" fill="#A78BFA" />
                                        </BarChart>
                                      </ResponsiveContainer>
                                    </section>
                                    <section className="panel chart-panel">
                                      <h2>
                                        {metric.toUpperCase()} theo thuật toán
                                      </h2>
                                      <ResponsiveContainer
                                        width="100%"
                                        height={300}
                                      >
                                        <BarChart
                                          data={comparison.map((r) => ({
                                            name: LABELS[r.algorithm],
                                            value: r.metrics[metric],
                                          }))}
                                          layout="vertical"
                                        >
                                          <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#334155"
                                          />
                                          <XAxis
                                            type="number"
                                            tick={{ fill: "#94a3b8" }}
                                          />
                                          <YAxis
                                            type="category"
                                            dataKey="name"
                                            width={110}
                                            tick={{
                                              fill: "#94a3b8",
                                              fontSize: 11,
                                            }}
                                          />
                                          <Tooltip />
                                          <Bar dataKey="value">
                                            {comparison.map((_, i) => (
                                              <Cell
                                                key={i}
                                                fill={colors[i % colors.length]}
                                              />
                                            ))}
                                          </Bar>
                                        </BarChart>
                                      </ResponsiveContainer>
                                    </section>
                                  </div>
                                )}
                              </motion.div>
                            </AnimatePresence>
                            {compareView === "chart" && (
                              <ComparisonExtras results={comparison} />
                            )}
                            <section className="panel parallel-gantt">
                              <div className="panel-heading">
                                <div>
                                  <h2>Gantt song song</h2>
                                </div>
                              </div>
                              {comparison.map((r) => (
                                <div
                                  className="compare-gantt"
                                  key={r.algorithm}
                                >
                                  <strong>{LABELS[r.algorithm]}</strong>
                                  <Gantt
                                    result={r}
                                    time={r.metrics.elapsed}
                                    compact
                                    domainMax={Math.max(
                                      ...comparison.map(
                                        (x) => x.metrics.elapsed,
                                      ),
                                    )}
                                  />
                                </div>
                              ))}
                            </section>
                          </>
                        )}
                      </>
                    )}
                    {page === "library" && (
                      <>
                        <div className="page-title">
                          <div>
                            <h1>Thư viện thuật toán</h1>
                          </div>
                        </div>
                        <div className="library-grid">
                          {ALGORITHMS.map((a) => (
                            <article key={a} className="panel lesson-card">
                              <AlgorithmIcon algorithm={a} />
                              <h2>{LABELS[a]}</h2>
                              <p>{lesson[a].idea}</p>
                              <Disclosure title="Quy trình & ứng dụng">
                                <ol>
                                  {lesson[a].pseudocode.map((line, i) => (
                                    <li key={i}>{line}</li>
                                  ))}
                                </ol>
                                <div className="lesson-facts">
                                  <p>
                                    <b>Ưu điểm</b> {lesson[a].strength}
                                  </p>
                                  <p>
                                    <b>Hạn chế</b> {lesson[a].weakness}
                                  </p>
                                  <p>
                                    <b>Ứng dụng</b> {lesson[a].use}
                                  </p>
                                </div>
                              </Disclosure>
                              <button
                                className="text-button"
                                onClick={() => {
                                  setAlgorithm(a);
                                  setPage("simulator");
                                }}
                              >
                                Thử mô phỏng <ChevronRight size={16} />
                              </button>
                            </article>
                          ))}
                        </div>
                        <p className="note">
                          CFS là mô hình giáo dục dựa trên nguyên lý truyền
                          thống; không phải bản sao chính xác của Linux
                          Scheduler hiện đại.
                        </p>
                      </>
                    )}
                    {page === "practice" && (
                      <>
                        <div className="page-title">
                          <div>
                            <h1>Luyện tập theo tình huống</h1>
                          </div>
                        </div>
                        <div className="scenario-grid">
                          {scenarios.map((s) => (
                            <button
                              className="panel scenario-card"
                              key={s.title}
                              onClick={() => loadScenario(s)}
                            >
                              <span className="eyebrow">
                                {LABELS[s.algorithm]}
                              </span>
                              <h2>{s.title}</h2>
                              <p>{s.description}</p>
                              <small>Mục tiêu: {s.goal}</small>
                              <span className="card-link">
                                Nạp và mô phỏng <ChevronRight size={16} />
                              </span>
                            </button>
                          ))}
                        </div>
                        <WhatIf processes={processes} config={config} />
                        {result && (
                          <section className="panel practice-panel">
                            <div>
                              <span className="eyebrow">Tự kiểm tra</span>
                              <h2>Tự tính từng tiến trình</h2>
                              <p>
                                Dùng bộ dữ liệu hiện tại với thuật toán{" "}
                                {LABELS[result.algorithm]}. Nhập CT, TAT, WT,
                                RT.
                              </p>
                              <label>
                                Tiến trình
                                <Select
                                  aria-label="Tiến trình luyện tập"
                                  value={
                                    selected &&
                                    result.processes.some(
                                      (p) => p.pid === selected,
                                    )
                                      ? selected
                                      : result.processes[0].pid
                                  }
                                  onChange={(e) => {
                                    setSelected(e.target.value);
                                    setPractice({
                                      ct: "",
                                      tat: "",
                                      wt: "",
                                      rt: "",
                                    });
                                    setPracticeChecked(false);
                                  }}
                                >
                                  {result.processes.map((p) => (
                                    <option key={p.pid} value={p.pid}>
                                      {p.pid}
                                    </option>
                                  ))}
                                </Select>
                              </label>
                            </div>
                            <div className="practice-fields">
                              {(["ct", "tat", "wt", "rt"] as const).map((k) => (
                                <label key={k}>
                                  {k.toUpperCase()}
                                  <input
                                    type="number"
                                    step="any"
                                    value={practice[k]}
                                    onChange={(e) => {
                                      setPractice((p) => ({
                                        ...p,
                                        [k]: e.target.value,
                                      }));
                                      setPracticeChecked(false);
                                    }}
                                  />
                                </label>
                              ))}
                            </div>
                            <label className="practice-order">
                              Thứ tự các đoạn CPU (cách nhau bằng dấu phẩy)
                              <input
                                aria-label="Thứ tự CPU"
                                placeholder="P1, P2, P1…"
                                value={practiceOrder}
                                onChange={(e) => {
                                  setPracticeOrder(e.target.value);
                                  setPracticeChecked(false);
                                }}
                              />
                            </label>
                            <button
                              className="primary"
                              onClick={() => setPracticeChecked(true)}
                            >
                              Kiểm tra đáp án
                            </button>
                            {practiceChecked && (
                              <div role="status" className="formula-box">
                                {(["ct", "tat", "wt", "rt"] as const).map(
                                  (k) => {
                                    const p =
                                        result.processes.find(
                                          (p) => p.pid === selected,
                                        ) ?? result.processes[0],
                                      answer =
                                        k === "ct"
                                          ? p.completion
                                          : k === "tat"
                                            ? p.turnaround
                                            : k === "wt"
                                              ? p.waiting
                                              : p.response;
                                    return (
                                      <p key={k}>
                                        {k.toUpperCase()}:{" "}
                                        {practice[k] !== "" &&
                                        Math.abs(Number(practice[k]) - answer) <
                                          1e-7
                                          ? "Đúng"
                                          : "Cần xem lại"}{" "}
                                        · đáp án {fmt(answer)}
                                      </p>
                                    );
                                  },
                                )}
                                <p>
                                  Thứ tự CPU:{" "}
                                  {orderCorrect(practiceOrder, result)
                                    ? "Đúng"
                                    : "Cần xem lại"}{" "}
                                  · đáp án {executionOrder(result).join(" → ")}
                                </p>
                                <p>
                                  TAT = CT − AT; WT = TAT − BT; RT = First Start
                                  − AT.
                                </p>
                              </div>
                            )}
                          </section>
                        )}
                      </>
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
          <footer>
            <span>OS Visualizer</span>
            <span>{module === "cpu" ? "Single core · one CPU burst · no I/O" : "Page replacement · FIFO, LRU, Optimal, Clock, LFU, MFU"}</span>
          </footer>
          {notice && (
            <div className="toast" role="status">
              {notice}
            </div>
          )}
        </div>
      </div>
    </MotionScope>
  );
}
export default App;

const ResultPanel = memo(
  function ResultPanel({
    config,
    setHideAnswers,
    hideAnswers,
    showFormula,
    setShowFormula,
    saveHistory,
    result,
    processes,
    setNotice,
    showPriority,
    selected,
    setSelected,
    setFormula,
    formula,
    history,
  }: {
    config: SchedulerConfig;
    setHideAnswers: React.Dispatch<React.SetStateAction<boolean>>;
    hideAnswers: boolean;
    showFormula: boolean;
    setShowFormula: React.Dispatch<React.SetStateAction<boolean>>;
    saveHistory: () => void;
    result: SimulationResult;
    processes: ProcessInput[];
    setNotice: React.Dispatch<React.SetStateAction<string>>;
    showPriority: boolean;
    selected: string | undefined;
    setSelected: React.Dispatch<React.SetStateAction<string | undefined>>;
    setFormula: React.Dispatch<React.SetStateAction<string | undefined>>;
    formula: string | undefined;
    history: HistoryItem[];
  }) {
    return (
      <section className="panel result-panel">
        <div className="panel-heading">
          <div>
            <h2>Bảng kết quả</h2>
          </div>
          <div className="panel-actions">
            <button
              className="text-button"
              onClick={() => setHideAnswers(!hideAnswers)}
            >
              {hideAnswers ? "Hiện" : "Ẩn"} đáp án
            </button>
            <button
              className="text-button"
              aria-expanded={showFormula}
              onClick={() => setShowFormula(!showFormula)}
            >
              Công thức
            </button>
            <button className="text-button" onClick={saveHistory}>
              <Save size={15} /> Lưu kết quả
            </button>
            <button
              className="text-button"
              onClick={() => {
                const rows = result.processes.map((p) =>
                  [
                    p.pid,
                    p.arrival,
                    p.burst,
                    p.firstStart,
                    p.completion,
                    p.turnaround,
                    p.waiting,
                    p.response,
                  ].join(","),
                );
                saveFile(
                  "cpu-results.csv",
                  ["PID,AT,BT,First Start,CT,TAT,WT,RT", ...rows].join("\n"),
                  "text/csv",
                );
              }}
            >
              <Download size={15} /> CSV
            </button>
            <button
              className="text-button"
              onClick={() =>
                saveFile(
                  "cpu-simulation.json",
                  JSON.stringify(
                    {
                      input: processes,
                      config,
                      result,
                    },
                    null,
                    2,
                  ),
                  "application/json",
                )
              }
            >
              <Download size={15} /> JSON
            </button>
            <button
              className="text-button"
              onClick={() => {
                const rows = result.processes.map((p) =>
                  [
                    p.pid,
                    p.arrival,
                    p.burst,
                    p.firstStart,
                    p.completion,
                    p.turnaround,
                    p.waiting,
                    p.response,
                  ].join("\t"),
                );
                void navigator.clipboard
                  .writeText(
                    ["PID\tAT\tBT\tFirst\tCT\tTAT\tWT\tRT", ...rows].join("\n"),
                  )
                  .then(() => setNotice("Đã sao chép bảng kết quả."));
              }}
            >
              <Copy size={15} /> Copy
            </button>
            <button className="text-button" onClick={() => window.print()}>
              <Printer size={15} /> In
            </button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="results-table">
            <thead>
              <tr>
                {[
                  "PID",
                  "AT",
                  "BT",
                  ...(showPriority ? ["PRI"] : []),
                  "FIRST",
                  "CT",
                  "TAT",
                  "WT",
                  "RT",
                ].map((v) => (
                  <th key={v}>
                    <abbr title={metricNames[v] ?? v}>{v}</abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.processes.map((p) => (
                <tr
                  key={p.pid}
                  className={selected === p.pid ? "highlight" : ""}
                  onClick={() => setSelected(p.pid)}
                >
                  <td>
                    <span className="pid-label">
                      <i style={{ background: p.color }} />
                      {p.pid}
                    </span>
                  </td>
                  <td>{fmt(p.arrival)}</td>
                  <td>{fmt(p.burst)}</td>
                  {showPriority && <td>{p.priority}</td>}
                  <td>{hideAnswers ? "—" : fmt(p.firstStart)}</td>
                  {(
                    ["completion", "turnaround", "waiting", "response"] as const
                  ).map((key) => (
                    <td key={key}>
                      <button
                        className="cell-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(p.pid);
                          setShowFormula(true);
                          setFormula(
                            `${p.pid}: AT=${fmt(p.arrival)}, BT=${fmt(p.burst)}, First=${fmt(p.firstStart)}, CT=${fmt(p.completion)}. TAT = CT − AT = ${fmt(p.turnaround)}. WT = TAT − BT = ${fmt(p.waiting)}. RT = First − AT = ${fmt(p.response)}.`,
                          );
                        }}
                      >
                        {hideAnswers ? "—" : fmt(p[key])}
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {showFormula && (
          <div className="formula-box">
            {formula ?? "Chọn một ô CT, TAT, WT hoặc RT để xem phép tính."}
          </div>
        )}
        {history.length > 0 && (
          <details className="history-list">
            <summary>Lịch sử mô phỏng ({history.length})</summary>
            {history.map((h, i) => (
              <p key={i}>
                {h.at} · {LABELS[h.algorithm]} · {h.processCount} PID · AWT{" "}
                {fmt(h.awt)} · ART {fmt(h.art)}
              </p>
            ))}
          </details>
        )}
      </section>
    );
  },
  (previous, next) =>
    previous.config === next.config &&
    previous.setHideAnswers === next.setHideAnswers &&
    previous.hideAnswers === next.hideAnswers &&
    previous.showFormula === next.showFormula &&
    previous.setShowFormula === next.setShowFormula &&
    previous.result === next.result &&
    previous.processes === next.processes &&
    previous.setNotice === next.setNotice &&
    previous.showPriority === next.showPriority &&
    previous.selected === next.selected &&
    previous.setSelected === next.setSelected &&
    previous.setFormula === next.setFormula &&
    previous.formula === next.formula &&
    previous.history === next.history,
);

const SimulationMetrics = memo(
  function SimulationMetrics({ result }: { result: SimulationResult }) {
    return (
      <section className="metrics-grid">
        <Stat
          label="AWT"
          value={fmt(result.metrics.awt)}
          hint="Waiting · đơn vị thời gian"
        />
        <Stat
          label="ATAT"
          value={fmt(result.metrics.atat)}
          hint="Turnaround · đơn vị thời gian"
        />
        <Stat
          label="ART"
          value={fmt(result.metrics.art)}
          hint="Response · đơn vị thời gian"
        />
        <Stat
          label="CPU utilization"
          value={`${fmt(result.metrics.utilization)}%`}
          hint={`${fmt(result.metrics.busy)} busy / ${fmt(result.metrics.elapsed)} elapsed`}
        />
        <Stat
          label="Throughput"
          value={fmt(result.metrics.throughput)}
          hint="process / time unit"
        />
        <Stat
          label="Context switches"
          value={fmt(result.metrics.switches)}
          hint={`${fmt(result.metrics.switchTime)} overhead`}
        />
      </section>
    );
  },
  (previous, next) => previous.result === next.result,
);
