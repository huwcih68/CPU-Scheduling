import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, type MotionValue } from "motion/react";
import { Download, Maximize2 } from "lucide-react";
import { LABELS, type SimulationResult } from "./engine/types";
const fmt = (n: number) =>
  Number.isInteger(n)
    ? String(n)
    : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
const saveFile = (name: string, data: string, type: string) => {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
function Gantt({
  result,
  time,
  selected,
  onSelect,
  scale = 1,
  compact = false,
  domainMax,
  clock,
}: {
  result: SimulationResult;
  time: number;
  selected?: string;
  onSelect?: (pid: string) => void;
  scale?: number;
  compact?: boolean;
  domainMax?: number;
  playing?: boolean;
  clock?: MotionValue<number>;
}) {
  const [tip, setTip] = useState<{ x: number; y: number; text: string }>();
  const max = (domainMax ?? result.metrics.elapsed) || 1;
  const visibleCount = useMemo(() => {
    if (!clock) return result.segments.length;
    let low=0,high=result.segments.length;
    while(low<high){const mid=(low+high)>>>1;if(result.segments[mid].start<=time+1e-8)low=mid+1;else high=mid;}
    return low;
  }, [clock,result.segments,time]);
  const viewport = useRef<HTMLDivElement>(null);
  const clip = useRef<SVGRectElement>(null);
  const playhead = useRef<SVGLineElement>(null);
  const id = useId().replace(/:/g, "");
  const [available, setAvailable] = useState(680);
  useEffect(() => {
    if (!viewport.current) return;
    const observer = new ResizeObserver((entries) =>
      setAvailable(entries[0].contentRect.width),
    );
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);
  const width = Math.max(1, available) * scale,
    height = compact ? 112 : 164;
  useEffect(() => {
    const draw = (value: number) => {
      const x = Math.max(0, Math.min(1, value / max)) * (width - 24) + 12;
      clip.current?.setAttribute("width", String(x));
      playhead.current?.setAttribute("x1", String(x));
      playhead.current?.setAttribute("x2", String(x));
    };
    draw(clock?.get() ?? time);
    return clock?.on("change", draw);
  }, [clock, time, width, max]);
  const svg = useRef<SVGSVGElement>(null);
  const exportSvg = () => {
    if (svg.current)
      saveFile(
        `${result.algorithm}-gantt.svg`,
        new XMLSerializer().serializeToString(svg.current),
        "image/svg+xml",
      );
  };
  const exportPng = () => {
    if (!svg.current) return;
    const source = new XMLSerializer().serializeToString(svg.current),
      image = new Image(),
      url = URL.createObjectURL(new Blob([source], { type: "image/svg+xml" }));
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(2, 2);
      ctx.drawImage(image, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `${result.algorithm}-gantt.png`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }
        URL.revokeObjectURL(url);
      });
    };
    image.src = url;
  };
  return (
    <div className="gantt-wrap">
      <div className="gantt-scroll" ref={viewport}>
        <svg
          ref={svg}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Gantt ${LABELS[result.algorithm]}, dài ${fmt(max)} đơn vị thời gian`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <clipPath id={`elapsed-${id}`}>
              <rect
                ref={clip}
                width={12 + (time / max) * (width - 24)}
                height={height}
              />
            </clipPath>
            <pattern
              id="idlePattern"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
            >
              <rect width="8" height="8" fill="#475569" />
              <path d="M0 8L8 0" stroke="#64748b" />
            </pattern>
            <pattern
              id="switchPattern"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <rect width="6" height="6" fill="#7c3aed" />
              <path d="M3 0v6" stroke="#c4b5fd" />
            </pattern>
          </defs>
          <rect width={width} height={height} fill="transparent" />
          <g clipPath={`url(#elapsed-${id})`}>
            {useMemo(
              () =>
                result.segments.slice(0,visibleCount).map((s, i) => {
                  const x = (s.start / max) * (width - 24) + 12,
                    w = ((s.end - s.start) / max) * (width - 24),
                    full = ((s.end - s.start) / max) * (width - 24),
                    p = result.processes.find((p) => p.pid === s.pid);
                  return (
                    <g key={i}>
                      {
                        <rect
                          onPointerMove={(e) => {
                            const bounds =
                              viewport.current?.parentElement?.getBoundingClientRect();
                            if (bounds)
                              setTip({
                                x: Math.max(
                                  8,
                                  Math.min(
                                    bounds.width - 240,
                                    e.clientX - bounds.left + 12,
                                  ),
                                ),
                                y: e.clientY - bounds.top - 48,
                                text: `${s.pid ?? s.kind} | ${fmt(s.start)} → ${fmt(s.end)} | ${fmt(s.end - s.start)} units`,
                              });
                          }}
                          onMouseLeave={() => {
                            setTip(undefined);
                          }}
                          x={x}
                          y={compact ? 12 : 24}
                          width={Math.max(w, 0)}
                          height={compact ? 52 : 80}
                          rx="5"
                          fill={
                            s.kind === "idle"
                              ? "url(#idlePattern)"
                              : s.kind === "switch"
                                ? "url(#switchPattern)"
                                : p?.color
                          }
                          opacity={selected && s.pid !== selected ? 0.45 : 1}
                          stroke={selected === s.pid ? "currentColor" : "none"}
                          strokeWidth="2"
                          onClick={() => s.pid && onSelect?.(s.pid)}
                          onKeyDown={(e) => {
                            if (s.pid && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              onSelect?.(s.pid);
                            }
                          }}
                          tabIndex={s.pid && onSelect ? 0 : undefined}
                          role={s.pid && onSelect ? "button" : undefined}
                          aria-label={
                            s.pid
                              ? `Chọn ${s.pid} từ ${fmt(s.start)} đến ${fmt(s.end)}`
                              : undefined
                          }
                          style={{
                            cursor: s.pid && onSelect ? "pointer" : "default",
                          }}
                        >
                          <title>
                            {s.kind === "run"
                              ? `${s.pid} · ${fmt(s.start)}–${fmt(s.end)} · duration ${fmt(s.end - s.start)} · AT ${fmt(p?.arrival ?? 0)} · Q${(s.queue ?? 0) + 1} · ${s.decision} · ${s.endReason} · remaining ${fmt(s.remainingAfter ?? 0)}`
                              : s.kind === "idle"
                                ? "CPU idle"
                                : "Context switch"}
                          </title>
                        </rect>
                      }
                      {full > 38 && w > 32 && (
                        <text
                          x={x + Math.min(w, full) / 2}
                          y={compact ? 44 : 71}
                          textAnchor="middle"
                          fill={s.kind === "run" ? "#08101f" : "#fff"}
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="bold"
                          fontSize={compact ? 16 : 18}
                          pointerEvents="none"
                        >
                          {s.pid ?? (s.kind === "idle" ? "IDLE" : "CS")}
                        </text>
                      )}
                    </g>
                  );
                }),
              [result, max, width, compact, selected, onSelect, visibleCount],
            )}
          </g>
          {Array.from(
            { length: Math.max(2, Math.floor((width - 24) / 80)) + 1 },
            (_, i) => {
              const count = Math.max(2, Math.floor((width - 24) / 80));
              const t = (max * i) / count;
              return (
                <text
                  key={i}
                  x={12 + (t / max) * (width - 24)}
                  y={compact ? 94 : 136}
                  fill="currentColor"
                  textAnchor={
                    i === 0 ? "start" : i === count ? "end" : "middle"
                  }
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={14}
                >
                  {fmt(t)}
                </text>
              );
            },
          )}
          {time <= max && (
            <line
              ref={playhead}
              x1={(time / max) * (width - 24) + 12}
              x2={(time / max) * (width - 24) + 12}
              y1="4"
              y2={height - 5}
              stroke="var(--cyan)"
              strokeWidth="2"
            />
          )}
        </svg>
      </div>
      <AnimatePresence>
        {tip && (
          <motion.div
            role="tooltip"
            className="gantt-tooltip"
            style={{ left: tip.x, top: Math.max(4, tip.y) }}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.14 }}
          >
            {tip.text}
          </motion.div>
        )}
      </AnimatePresence>
      {!compact && (
        <div className="gantt-actions">
          <button className="text-button" onClick={exportSvg}>
            <Download size={14} /> SVG
          </button>
          <button className="text-button" onClick={exportPng}>
            <Download size={14} /> PNG
          </button>
          <button
            className="text-button"
            onClick={() => svg.current?.requestFullscreen()}
          >
            <Maximize2 size={14} /> Fullscreen
          </button>
        </div>
      )}
    </div>
  );
}

export default memo(Gantt);
