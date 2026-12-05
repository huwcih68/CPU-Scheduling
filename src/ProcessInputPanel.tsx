import type * as React from "react";
import { Select } from "./controls";
import { Fragment, memo } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Shuffle,
  Trash2,
  Upload,
} from "lucide-react";
import { normalizeConfig, normalizeProcesses } from "./engine/normalization";
import { ALGORITHMS, LABELS } from "./engine/types";
import type { Algorithm, ProcessInput, SchedulerConfig } from "./engine/types";
import { colors, sample } from "./data";
const ProcessInputPanel = memo(
  function ProcessInputPanel({
    addProcess,
    config,
    setAlgorithm,
    processes,
    setProcesses,
    showPriority,
    showQueue,
    showNice,
    selected,
    update,
    inputIssue,
    moveProcess,
    issues,
    importRef,
    exportData,
    setNotice,
    parseRows,
    errors,
    changeConfig,
    configIssue,
    setConfig,
    saveScenario,
    saved,
  }: {
    addProcess: (copy?: ProcessInput) => void;
    config: SchedulerConfig;
    setAlgorithm: (algorithm: Algorithm) => void;
    processes: ProcessInput[];
    setProcesses: React.Dispatch<React.SetStateAction<ProcessInput[]>>;
    showPriority: boolean;
    showQueue: boolean;
    showNice: boolean;
    selected: string | undefined;
    update: (i: number, key: keyof ProcessInput, value: string) => void;
    inputIssue: (row: number, field: string) => string | undefined;
    moveProcess: (from: number, to: number) => void;
    issues: import("./engine/validation").ValidationIssue[];
    importRef: React.RefObject<HTMLInputElement | null>;
    exportData: (kind: "json" | "csv") => void;
    setNotice: React.Dispatch<React.SetStateAction<string>>;
    parseRows: (text: string) => void;
    errors: string[];
    changeConfig: (key: keyof SchedulerConfig, value: unknown) => void;
    configIssue: (field: string, queue?: number) => string | undefined;
    setConfig: React.Dispatch<React.SetStateAction<SchedulerConfig>>;
    saveScenario: () => void;
    saved: {
      name: string;
      processes: ProcessInput[];
      config: SchedulerConfig;
    }[];
  }) {
    return (
      <aside className="panel input-panel">
        <div className="panel-heading">
          <div>
            <h2>Tiến trình</h2>
          </div>
          <button
            className="icon-btn"
            title="Thêm tiến trình"
            aria-label="Thêm tiến trình"
            onClick={() => addProcess()}
          >
            <Plus size={19} />
          </button>
        </div>
        <label className="field-label" htmlFor="algorithm">
          Thuật toán
        </label>
        <Select
          id="algorithm"
          value={config.algorithm}
          onChange={(e) => setAlgorithm(e.target.value as Algorithm)}
        >
          {ALGORITHMS.map((a) => (
            <option key={a} value={a}>
              {LABELS[a]}
            </option>
          ))}
        </Select>
        <label className="count-label">
          Số tiến trình
          <input
            type="number"
            min="1"
            max="100"
            value={processes.length}
            onChange={(e) =>
              setProcesses((old) =>
                Array.from(
                  {
                    length: Math.max(
                      1,
                      Math.min(100, Number(e.target.value) || 1),
                    ),
                  },
                  (_, i) =>
                    old[i] ?? {
                      pid: `P${i + 1}`,
                      arrival: 0,
                      burst: 3,
                      priority: i + 1,
                      queue: 0,
                      nice: 0,
                      color: colors[i % colors.length],
                    },
                ),
              )
            }
          />
        </label>
        <div className="process-editor">
          <table>
            <thead>
              <tr>
                <th>PID</th>
                <th>
                  <abbr title="Arrival Time">AT</abbr>
                </th>
                <th>
                  <abbr title="Burst Time">BT</abbr>
                </th>
                {showPriority && <th>PRI</th>}
                {showQueue && <th>Q</th>}
                {showNice && <th>NICE</th>}
                <th aria-label="Hành động" />
              </tr>
            </thead>
            <tbody>
              {processes.map((p, i) => (
                <Fragment key={i}>
                  <tr
                    draggable
                    onDragStartCapture={(e) =>
                      e.dataTransfer.setData("text/plain", String(i))
                    }
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from = Number(e.dataTransfer.getData("text/plain"));
                      if (Number.isInteger(from) && from !== i)
                        setProcesses((old) => {
                          const next = [...old];
                          next.splice(i, 0, next.splice(from, 1)[0]);
                          return next;
                        });
                    }}
                    className={selected === p.pid ? "highlight" : ""}
                  >
                    <td>
                      <span className="pid-cell">
                        <input
                          aria-label={`Màu ${p.pid}`}
                          type="color"
                          value={p.color}
                          onChange={(e) => update(i, "color", e.target.value)}
                        />
                        <input
                          aria-label={`PID dòng ${i + 1}`}
                          aria-invalid={!!inputIssue(i, "pid")}
                          aria-describedby={
                            inputIssue(i, "pid")
                              ? `process-error-${i}`
                              : undefined
                          }
                          value={p.pid}
                          onChange={(e) => update(i, "pid", e.target.value)}
                        />
                      </span>
                    </td>
                    <td>
                      <input
                        aria-label={`AT ${p.pid}`}
                        aria-invalid={!!inputIssue(i, "arrival")}
                        aria-describedby={
                          inputIssue(i, "arrival")
                            ? `process-error-${i}`
                            : undefined
                        }
                        type="number"
                        min="0"
                        value={p.arrival}
                        onChange={(e) => update(i, "arrival", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`BT ${p.pid}`}
                        aria-invalid={!!inputIssue(i, "burst")}
                        aria-describedby={
                          inputIssue(i, "burst")
                            ? `process-error-${i}`
                            : undefined
                        }
                        type="number"
                        min="0.01"
                        step="any"
                        value={p.burst}
                        onChange={(e) => update(i, "burst", e.target.value)}
                      />
                    </td>
                    {showPriority && (
                      <td>
                        <input
                          aria-label={`Priority ${p.pid}`}
                          aria-invalid={!!inputIssue(i, "priority")}
                          aria-describedby={
                            inputIssue(i, "priority")
                              ? `process-error-${i}`
                              : undefined
                          }
                          type="number"
                          value={p.priority}
                          onChange={(e) =>
                            update(i, "priority", e.target.value)
                          }
                        />
                      </td>
                    )}
                    {showQueue && (
                      <td>
                        <Select
                          aria-label={`Queue ${p.pid}`}
                          aria-invalid={!!inputIssue(i, "queue")}
                          aria-describedby={
                            inputIssue(i, "queue")
                              ? `process-error-${i}`
                              : undefined
                          }
                          value={p.queue}
                          onChange={(e) => update(i, "queue", e.target.value)}
                        >
                          {config.queues.map((_, j) => (
                            <option key={j} value={j}>
                              {j + 1}
                            </option>
                          ))}
                        </Select>
                      </td>
                    )}
                    {showNice && (
                      <td>
                        <input
                          aria-label={`Nice ${p.pid}`}
                          aria-invalid={!!inputIssue(i, "nice")}
                          aria-describedby={
                            inputIssue(i, "nice")
                              ? `process-error-${i}`
                              : undefined
                          }
                          type="number"
                          min="-20"
                          max="19"
                          value={p.nice}
                          onChange={(e) => update(i, "nice", e.target.value)}
                        />
                      </td>
                    )}
                    <td>
                      <div className="row-actions">
                        <button
                          aria-label={`Đưa ${p.pid} lên`}
                          title="Lên"
                          disabled={i === 0}
                          onClick={() => moveProcess(i, i - 1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          aria-label={`Đưa ${p.pid} xuống`}
                          title="Xuống"
                          disabled={i === processes.length - 1}
                          onClick={() => moveProcess(i, i + 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          aria-label={`Nhân bản ${p.pid}`}
                          title="Nhân bản"
                          onClick={() => addProcess(p)}
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          aria-label={`Xóa ${p.pid}`}
                          title="Xóa"
                          onClick={() =>
                            setProcesses((old) => old.filter((_, j) => j !== i))
                          }
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {issues.some((issue) => issue.row === i) && (
                    <tr className="inline-error-row">
                      <td
                        id={`process-error-${i}`}
                        colSpan={
                          4 +
                          Number(showPriority) +
                          Number(showQueue) +
                          Number(showNice)
                        }
                      >
                        {issues
                          .filter((issue) => issue.row === i)
                          .map((issue, j) => (
                            <span key={j} role="alert">
                              {issue.message}
                            </span>
                          ))}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="input-actions">
          <button onClick={() => addProcess()}>
            <Plus size={15} /> Thêm
          </button>
          <button
            onClick={() =>
              setProcesses(
                Array.from({ length: 4 }, (_, i) => ({
                  pid: `P${i + 1}`,
                  arrival: Math.floor(Math.random() * 7),
                  burst: 1 + Math.floor(Math.random() * 8),
                  priority: 1 + Math.floor(Math.random() * 5),
                  queue: i % config.queues.length,
                  nice: Math.floor(Math.random() * 11) - 5,
                  color: colors[i],
                })),
              )
            }
          >
            <Shuffle size={15} /> Ngẫu nhiên
          </button>
          <button onClick={() => setProcesses(sample)}>
            <RotateCcw size={15} /> Mẫu
          </button>
        </div>
        <div className="input-actions subtle">
          <button onClick={() => importRef.current?.click()}>
            <Upload size={15} /> Import
          </button>
          <button onClick={() => exportData("json")}>
            <Download size={15} /> JSON
          </button>
          <button onClick={() => exportData("csv")}>
            <Download size={15} /> CSV
          </button>
          <button
            onClick={() => {
              setProcesses([]);
              setNotice("Đã xóa toàn bộ tiến trình.");
            }}
          >
            <Trash2 size={15} /> Reset
          </button>
        </div>
        <input
          ref={importRef}
          hidden
          type="file"
          accept=".json,.csv,.txt"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) parseRows(await file.text());
            e.target.value = "";
          }}
        />
        <textarea
          className="paste-box"
          aria-label="Dán dữ liệu từ Excel"
          placeholder="Dán bảng từ Excel: PID, AT, BT…"
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (text.includes("\t") || text.includes("\n")) {
              e.preventDefault();
              parseRows(text);
            }
          }}
        />
        {errors.length > 0 && (
          <div role="alert" className="error-box">
            {errors.slice(0, 4).map((e, i) => (
              <p key={i}>{e}</p>
            ))}
          </div>
        )}
        <details className="config-details" open>
          <summary>
            <Settings2 size={16} /> Cấu hình thuật toán
          </summary>
          <div className="config-fields">
            {config.algorithm === "rr" && (
              <label>
                Time Quantum
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={config.quantum}
                  onChange={(e) =>
                    changeConfig("quantum", Number(e.target.value))
                  }
                  aria-invalid={!!configIssue("quantum")}
                />
                {configIssue("quantum") && (
                  <small className="inline-field-error" role="alert">
                    {configIssue("quantum")}
                  </small>
                )}
              </label>
            )}
            {config.algorithm === "rr" && (
              <label>
                Đúng ranh giới quantum
                <Select
                  value={config.rrArrivalsFirst ? "arrivals" : "requeue"}
                  onChange={(e) =>
                    changeConfig(
                      "rrArrivalsFirst",
                      e.target.value === "arrivals",
                    )
                  }
                >
                  <option value="arrivals">Tiến trình mới trước</option>
                  <option value="requeue">Tiến trình cũ trước</option>
                </Select>
              </label>
            )}
            {config.algorithm === "priority" && (
              <>
                <label>
                  Chế độ
                  <Select
                    value={config.priorityPreemptive ? "preemptive" : "non"}
                    onChange={(e) =>
                      changeConfig(
                        "priorityPreemptive",
                        e.target.value === "preemptive",
                      )
                    }
                  >
                    <option value="preemptive">Preemptive</option>
                    <option value="non">Non-preemptive</option>
                  </Select>
                </label>
                <label>
                  Ưu tiên cao hơn
                  <Select
                    value={config.lowerPriorityIsHigher ? "lower" : "higher"}
                    onChange={(e) =>
                      changeConfig(
                        "lowerPriorityIsHigher",
                        e.target.value === "lower",
                      )
                    }
                  >
                    <option value="lower">Số nhỏ hơn</option>
                    <option value="higher">Số lớn hơn</option>
                  </Select>
                </label>
                <label>
                  Aging interval (0 = tắt)
                  <input
                    type="number"
                    min="0"
                    value={config.agingInterval}
                    onChange={(e) =>
                      changeConfig("agingInterval", Number(e.target.value))
                    }
                  />
                </label>
              </>
            )}
            {(config.algorithm === "srtf" ||
              config.algorithm === "priority") && (
              <label>
                Khi hòa điểm ưu tiên
                <Select
                  value={config.preferCurrentOnTie ? "current" : "arrival"}
                  onChange={(e) =>
                    changeConfig(
                      "preferCurrentOnTie",
                      e.target.value === "current",
                    )
                  }
                >
                  <option value="current">Giữ tiến trình đang chạy</option>
                  <option value="arrival">Theo AT và thứ tự nhập</option>
                </Select>
              </label>
            )}
            {(config.algorithm === "mlq" || config.algorithm === "mlfq") && (
              <>
                <label>
                  Số hàng đợi
                  <input
                    type="number"
                    min="1"
                    max="8"
                    value={config.queues.length}
                    onChange={(e) => {
                      const n = Math.max(
                        1,
                        Math.min(8, Number(e.target.value)),
                      );
                      setConfig((c) => ({
                        ...c,
                        queues: Array.from(
                          { length: n },
                          (_, i) =>
                            c.queues[i] ?? {
                              name: `Queue ${i + 1}`,
                              policy: "rr",
                              quantum: 2 ** (i + 1),
                              share: 1,
                            },
                        ),
                      }));
                      setProcesses((ps) =>
                        ps.map((p) => ({
                          ...p,
                          queue: Math.min(p.queue, n - 1),
                        })),
                      );
                    }}
                  />
                </label>
                {config.algorithm === "mlq" && (
                  <label>
                    Giữa các hàng đợi
                    <Select
                      value={config.mlqMode}
                      onChange={(e) => changeConfig("mlqMode", e.target.value)}
                    >
                      <option value="fixed">Fixed Priority</option>
                      <option value="sharing">Time Sharing</option>
                    </Select>
                  </label>
                )}
                {config.algorithm === "mlfq" && (
                  <label>
                    Priority Boost (0 = tắt)
                    <input
                      type="number"
                      min="0"
                      value={config.boostInterval}
                      onChange={(e) =>
                        changeConfig("boostInterval", Number(e.target.value))
                      }
                    />
                  </label>
                )}
                {config.queues.map((q, i) => (
                  <div className="queue-config" key={i}>
                    <strong>Q{i + 1}</strong>
                    <input
                      aria-label={`Tên Q${i + 1}`}
                      value={q.name}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          queues: c.queues.map((v, j) =>
                            j === i
                              ? {
                                  ...v,
                                  name: e.target.value,
                                }
                              : v,
                          ),
                        }))
                      }
                    />
                    {config.algorithm === "mlq" && (
                      <Select
                        aria-label={`Policy Q${i + 1}`}
                        value={q.policy}
                        onChange={(e) =>
                          setConfig((c) => ({
                            ...c,
                            queues: c.queues.map((v, j) =>
                              j === i
                                ? {
                                    ...v,
                                    policy: e.target.value as typeof q.policy,
                                  }
                                : v,
                            ),
                          }))
                        }
                      >
                        {["fcfs", "sjf", "rr", "priority"].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </Select>
                    )}
                    {config.algorithm === "mlq" &&
                      config.mlqMode === "sharing" && (
                        <input
                          aria-label={`Share Q${i + 1}`}
                          title="CPU share của hàng đợi"
                          type="number"
                          min="0.01"
                          step="any"
                          value={q.share}
                          onChange={(e) =>
                            setConfig((c) => ({
                              ...c,
                              queues: c.queues.map((v, j) =>
                                j === i
                                  ? {
                                      ...v,
                                      share: Number(e.target.value),
                                    }
                                  : v,
                              ),
                            }))
                          }
                        />
                      )}
                    <input
                      aria-label={`Quantum Q${i + 1}`}
                      type="number"
                      min="0.01"
                      step="any"
                      value={q.quantum}
                      onChange={(e) =>
                        setConfig((c) => ({
                          ...c,
                          queues: c.queues.map((v, j) =>
                            j === i
                              ? {
                                  ...v,
                                  quantum: Number(e.target.value),
                                }
                              : v,
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </>
            )}
            {config.algorithm === "cfs" && (
              <>
                <label>
                  Target Latency
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={config.targetLatency}
                    onChange={(e) =>
                      changeConfig("targetLatency", Number(e.target.value))
                    }
                  />
                </label>
                <label>
                  Minimum Granularity
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    value={config.minGranularity}
                    onChange={(e) =>
                      changeConfig("minGranularity", Number(e.target.value))
                    }
                  />
                </label>
              </>
            )}
            <label>
              Context Switch Overhead
              <input
                type="number"
                min="0"
                step="any"
                value={config.contextSwitch}
                onChange={(e) =>
                  changeConfig("contextSwitch", Number(e.target.value))
                }
                aria-invalid={!!configIssue("contextSwitch")}
              />
              {configIssue("contextSwitch") && (
                <small className="inline-field-error" role="alert">
                  {configIssue("contextSwitch")}
                </small>
              )}
            </label>
          </div>
          {issues.some(
            (issue) =>
              issue.row === undefined &&
              issue.field !== "quantum" &&
              issue.field !== "contextSwitch",
          ) && (
            <div className="config-errors" role="alert">
              {issues
                .filter(
                  (issue) =>
                    issue.row === undefined &&
                    issue.field !== "quantum" &&
                    issue.field !== "contextSwitch",
                )
                .map((issue, i) => (
                  <small key={i}>{issue.message}</small>
                ))}
            </div>
          )}
        </details>
        <div className="scenario-save">
          <button onClick={saveScenario}>
            <Save size={15} /> Lưu scenario
          </button>
          {saved.length > 0 && (
            <Select
              aria-label="Nạp scenario đã lưu"
              value=""
              onChange={(e) => {
                const s = saved[Number(e.target.value)];
                if (s) {
                  setProcesses(normalizeProcesses(s.processes));
                  setConfig(normalizeConfig(s.config));
                  setNotice(`Đã nạp ${s.name}`);
                }
              }}
            >
              <option value="">Scenario đã lưu…</option>
              {saved.map((s, i) => (
                <option key={i} value={i}>
                  {s.name}
                </option>
              ))}
            </Select>
          )}
        </div>
      </aside>
    );
  },
  (previous, next) =>
    previous.config === next.config &&
    previous.processes === next.processes &&
    previous.setProcesses === next.setProcesses &&
    previous.showPriority === next.showPriority &&
    previous.showQueue === next.showQueue &&
    previous.showNice === next.showNice &&
    previous.selected === next.selected &&
    previous.issues === next.issues &&
    previous.importRef === next.importRef &&
    previous.setNotice === next.setNotice &&
    previous.errors === next.errors &&
    previous.setConfig === next.setConfig &&
    previous.saved === next.saved,
);

export default ProcessInputPanel;
