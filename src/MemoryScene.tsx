import { clockRotation } from "./memory-motion";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import {
  animate,
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import type { ReplacementResult } from "./engine/page-replacement";
import { Counter, spring } from "./motion";

export const pageColor = (page: number) =>
  ["#99a9df", "#a8c5c0", "#d0b68b", "#b7a5cf", "#c89eaa", "#96b6cc"][
    Math.abs(page) % 6
  ];
export default function MemoryScene({
  result,
  index,
  instant,
  speed,
  playing,
}: {
  result: ReplacementResult;
  index: number;
  instant: boolean;
  speed: number;
  playing: boolean;
}) {
  const step = result.steps[index],
    root = useRef<HTMLDivElement>(null),
    flight = useRef<HTMLDivElement>(null),
    current = useRef<HTMLElement>(null);
  const animation = useRef<ReturnType<typeof animate> | null>(null),
    wasPlaying = useRef(playing),
    speedRef = useRef(speed);
  const reduced = useReducedMotion();
  const frame = step.loadedFrame ?? step.frames.indexOf(step.page);
  useLayoutEffect(() => {
    const token = flight.current,
      container = root.current,
      center = current.current;
    if (!token || !container || !center || instant || reduced) return;
    const origin = container.querySelector(`[data-reference="${index}"]`),
      target = container.querySelector(
        `[data-frame="${frame}"] strong[data-page="${step.page}"]`,
      );
    if (!origin || !target) return;
    const bounds = container.getBoundingClientRect(),
      a = origin.getBoundingClientRect(),
      b = center.getBoundingClientRect(),
      c = target.getBoundingClientRect();
    const x = (r: DOMRect) => r.left - bounds.left + r.width / 2 - 20,
      y = (r: DOMRect) => r.top - bounds.top + r.height / 2 - 20;
    target.setAttribute("data-flight", "true");
    token.style.visibility = "visible";
    animation.current = animate(
      token,
      {
        x: [x(a), x(b), x(c), x(c)],
        y: [y(a), y(b) - 8, y(c), y(c)],
        opacity: [1, 1, 1, 0],
        scale: [0.85, 1.08, 1, 1],
      },
      {
        duration: 0.55,
        times: [0, 0.42, 0.88, 1],
        ease: [0.22, 1, 0.36, 1],
        onComplete: () => {
          target.removeAttribute("data-flight");
          token.style.visibility = "hidden";
        },
      },
    );
    animation.current.speed = speedRef.current;
    return () => {
      animation.current?.stop();
      target.removeAttribute("data-flight");
      token.style.visibility = "hidden";
    };
  }, [result, index, frame, step.page, instant, reduced]);
  useEffect(() => {
    speedRef.current = speed;
    if (animation.current) animation.current.speed = speed;
  }, [speed]);
  useEffect(() => {
    if (wasPlaying.current && !playing) animation.current?.pause();
    else if (!wasPlaying.current && playing) animation.current?.play();
    wasPlaying.current = playing;
  }, [playing]);
  const ordered =
    result.algorithm === "fifo"
      ? step.fifoOrder
      : result.algorithm === "lru"
        ? step.recency
        : result.algorithm === "lfu" || result.algorithm === "mfu"
          ? step.frames
              .filter((p): p is number => p !== null)
              .sort(
                (a, b) =>
                  (step.frequencies[a] - step.frequencies[b]) *
                  (result.algorithm === "lfu" ? 1 : -1),
              )
          : [];
  const next = new Set(
    result.algorithm === "optimal"
      ? step.frames.flatMap((p) => {
          if (p === null) return [];
          const n = result.references.indexOf(p, index + 1);
          return n < 0 ? [] : [n];
        })
      : [],
  );
  const previous = result.steps[index - 1];
  const scanned =
    previous && result.algorithm === "clock" && step.evicted !== null
      ? previous.referenceBits
          .map((bit, i) =>
            bit === 1 && (step.referenceBits[i] === 0 || i === step.loadedFrame)
              ? i
              : -1,
          )
          .filter((i) => i >= 0)
      : [];
  return (
    <LayoutGroup id="memory-scene">
      <div ref={root} className="memory-scene">
        <div className="memory-live">
          <div className="memory-queue">
            <b>Reference string</b>
            <div className="reference-queue">
              {result.references.map((p, i) => (
                <span
                  data-reference={i}
                  key={i}
                  className={`${i === index ? "current" : i < index ? "visited" : ""} ${next.has(i) ? "next-reference" : ""}`}
                  style={{ "--page-color": pageColor(p) } as CSSProperties}
                >
                  {p}
                  {i === index && (
                    <motion.i
                      layoutId="reference-cursor"
                      className="reference-cursor"
                      transition={spring}
                    />
                  )}
                </span>
              ))}
            </div>
            {result.algorithm === "optimal" && (
              <small className="muted">
                Viền đứt: lần truy cập kế tiếp của trang đang cư trú.
              </small>
            )}
          </div>
          <div className="current-page">
            <span>Current page</span>
            <strong
              ref={current}
              style={{ "--page-color": pageColor(step.page) } as CSSProperties}
            >
              <Counter value={step.page} />
            </strong>
            <small>
              {step.hit
                ? "Page hit"
                : step.evicted === null
                  ? "Load page"
                  : `Replace ${step.evicted}`}
            </small>
          </div>
          <div className="physical-memory">
            <b>
              Physical memory{" "}
              <span className="muted">/ {result.frames} frames</span>
            </b>
            <div
              className={
                "memory-frames " +
                (result.algorithm === "clock"
                  ? result.frames <= 8
                    ? "clock-ring"
                    : "clock-grid"
                  : "")
              }
            >
              {result.algorithm === "clock" && (
                <span className="clock-next">Next: F{step.pointer + 1}</span>
              )}
              {result.algorithm === "clock" && result.frames <= 8 && (
                <motion.div
                  initial={false}
                  className="clock-hand"
                  animate={{ rotate: clockRotation(result, index) - 90 }}
                  transition={{
                    duration: instant || reduced ? 0 : 0.48 / speed,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              )}
              {step.frames.map((p, i) => {
                const angle = (i / result.frames) * Math.PI * 2 - Math.PI / 2;
                return (
                  <motion.div
                    data-frame={i}
                    layout={result.algorithm !== "clock"}
                    key={i}
                    animate={
                      step.hit && p === step.page && !instant && !reduced
                        ? { scale: [1, 1.035, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.28 / speed }}
                    style={
                      {
                        ...(result.algorithm === "clock" && result.frames <= 8
                          ? {
                              left: 50 + 37 * Math.cos(angle) + "%",
                              top: 50 + 37 * Math.sin(angle) + "%",
                              x: "-50%",
                              y: "-50%",
                            }
                          : {}),
                        "--page-color":
                          p === null ? "var(--muted)" : pageColor(p),
                      } as CSSProperties
                    }
                    className={`memory-frame ${step.loadedFrame === i ? "loaded" : ""} ${step.hit && p === step.page ? "memory-hit" : ""}`}
                  >
                    <small>FRAME {i + 1}</small>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.strong
                        data-page={p ?? "empty"}
                        key={p ?? "empty"}
                        initial={{ opacity: 0, y: 14, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -18, scale: 0.65 }}
                        transition={{
                          duration: instant || reduced ? 0 : 0.24 / speed,
                        }}
                      >
                        {p ?? "—"}
                      </motion.strong>
                    </AnimatePresence>
                    {result.algorithm === "clock" && (
                      <span>
                        R=
                        <Counter value={step.referenceBits[i]} />
                        {scanned.includes(i) && (
                          <small className="second-chance">2nd chance</small>
                        )}
                      </span>
                    )}
                    {(result.algorithm === "lfu" ||
                      result.algorithm === "mfu") &&
                      p !== null && (
                        <span>
                          freq <Counter value={step.frequencies[p]} />
                        </span>
                      )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          ref={flight}
          className="page-flight"
          style={{ "--page-color": pageColor(step.page) } as CSSProperties}
        >
          {step.page}
        </div>
      </div>
      {ordered.length > 0 && (
        <div className="memory-policy">
          <span>
            {result.algorithm === "fifo"
              ? "Next out →"
              : result.algorithm === "lru"
                ? "Most recent →"
                : result.algorithm === "lfu"
                  ? "Least frequent →"
                  : "Most frequent →"}
          </span>
          <div className="policy-queue">
            {ordered.map((p) => (
              <motion.span
                layout="position"
                key={p}
                transition={spring}
                style={{ "--page-color": pageColor(p) } as CSSProperties}
              >
                {p}
                {(result.algorithm === "lfu" || result.algorithm === "mfu") && (
                  <small>
                    ×<Counter value={step.frequencies[p]} />
                  </small>
                )}
              </motion.span>
            ))}
          </div>
        </div>
      )}
      <p className="step-reason" aria-live="polite">
        {step.reason}
      </p>
    </LayoutGroup>
  );
}
