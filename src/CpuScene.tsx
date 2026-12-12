import { memo, useEffect, useLayoutEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useReducedMotion, type MotionValue } from "motion/react";
import { Cpu, ArrowRight, Check } from "lucide-react";
import type {
  ProcessResult,
  SchedulerConfig,
  SimulationResult,
  Snapshot,
} from "./engine/types";

// Choose readable ink for the user's process colour, including custom dark fills.
function processInk(color: string) {
  const channels = [1, 3, 5].map((offset) => {
    const value = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  if ((luminance + 0.05) / 0.059 >= 4.5) return "#101820";
  return 1.05 / (luminance + 0.05) >= 4.5 ? "#ffffff" : "#000000";
}

/** Each PID owns one DOM node for its entire run. Slots define layout; only
 * transforms move the persistent cards. All geometry reads precede writes. */
function CpuScene({
  result,
  snapshot,
  config,
  selected,
  onSelect,
  instant,
  speed,
  clock,
  playing,
}: {
  result: SimulationResult;
  snapshot: Snapshot;
  config: SchedulerConfig;
  selected?: string;
  onSelect: (pid: string) => void;
  instant: boolean;
  speed: number;
  clock: MotionValue<number>;
  playing: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const flights = useRef(new Map<string, Animation>());
  const positioned = useRef(new Set<string>());
  const targets = useRef(new Map<string, string>());
  const playback = useRef({ speed, playing });
  playback.current = { speed, playing };
  const reduced = useReducedMotion();
  const reset = snapshot.time === 0;
  const complete = snapshot.completed.length === result.processes.length;
  const previousState = useRef<Snapshot | null>(null);
  const active = result.processes.find((p) => p.pid === snapshot.running);
  const multi = config.algorithm === "mlq" || config.algorithm === "mlfq";
  const signature = JSON.stringify([
    snapshot.incoming,
    snapshot.ready,
    snapshot.running,
    snapshot.completed,
    snapshot.queues,
  ]);
  const state = useRef(snapshot);
  state.current = snapshot;
  useLayoutEffect(() => {
    const scene = root.current;
    if (!scene) return;
    let frame = 0;
    if (reset || instant || reduced) {
      flights.current.forEach(animation => animation.cancel());
      flights.current.clear();
    }
    const place = () => {
      const bounds = scene.getBoundingClientRect();
      const readyBounds = scene
        .querySelector(".ready-zone")
        ?.getBoundingClientRect();
      const nextEvent = result.snapshots.find(
        (s) => s.time > state.current.time + 1e-8,
      )?.time;
      const duration = Math.min(
        560,
        Math.max(160, ((nextEvent ?? state.current.time + 1) - state.current.time) * 460),
      );
      const slots = new Map(
        Array.from(scene.querySelectorAll<HTMLElement>("[data-slot]")).map(
          (slot) => {
            const rect = slot.getBoundingClientRect();
            return [slot.dataset.slot, { rect }];
          },
        ),
      );
      const updates = Array.from(
        scene.querySelectorAll<HTMLButtonElement>("[data-process]"),
      ).map((card) => {
        const pid = card.dataset.process!,
          slot = slots.get(pid);
        const key = slot
          ? `${slot.rect.left - bounds.left},${slot.rect.top - bounds.top},${slot.rect.width}`
          : "";
        const changed = targets.current.get(pid) !== key;
        return {
          card,
          pid,
          slot,
          key,
          changed,
          from: changed ? getComputedStyle(card).transform : "none",
        };
      });
      for (const { card, pid, slot, from, key, changed } of updates) {
        if (!slot || !changed) continue;
        targets.current.set(pid, key);
        const x = slot.rect.left - bounds.left,
          y = slot.rect.top - bounds.top;
        const transform = `translate(${x}px,${y}px)`;
        const prior = flights.current.get(pid);
        prior?.cancel();
        flights.current.delete(pid);
        card.style.width = `${slot.rect.width}px`;
        card.style.transform = transform;
        card.style.visibility = "visible";
        if (
          positioned.current.has(pid) &&
          !instant &&
          !reset &&
          !reduced &&
          playback.current.speed < 8 &&
          from !== "none"
        ) {
          const admitted =
            pid === state.current.running &&
            previousState.current?.incoming.includes(pid) &&
            readyBounds;
          const origin = new DOMMatrixReadOnly(from);
          const dx = x - origin.m41, dy = y - origin.m42;
          const distance = Math.hypot(dx, dy);
          // A quadratic arc has no corner at queue admission. Retarget from the
          // current painted position when another scheduling event interrupts it.
          const bend = Math.min(32, distance * 0.1);
          const cx = admitted
            ? readyBounds.left - bounds.left
            : (origin.m41 + x) / 2 + (distance ? -dy / distance * bend : 0);
          const cy = admitted
            ? readyBounds.top - bounds.top + 54
            : (origin.m42 + y) / 2 + (distance ? dx / distance * bend : 0);
          const keyframes: Keyframe[] = Array.from({ length: 13 }, (_, index) => {
            const t = index / 12, u = 1 - t;
            return {
              transform: `translate(${u * u * origin.m41 + 2 * u * t * cx + t * t * x}px,${u * u * origin.m42 + 2 * u * t * cy + t * t * y}px)`,
              offset: t,
            };
          });
          const animation = card.animate(keyframes, {
            duration,
            easing: "cubic-bezier(.4,0,.2,1)",
            fill: "none",
          });
          animation.playbackRate = playback.current.speed;
          flights.current.set(pid, animation);
          animation.onfinish = () => {
            if (flights.current.get(pid) === animation)
              flights.current.delete(pid);
            card.style.zIndex = "2";
          };
          card.style.zIndex = pid === state.current.running ? "5" : "3";
          // A manual step animates to its selected snapshot. A live Pause freezes existing flights.
        }
        positioned.current.add(pid);
      }
    };
    place();
    previousState.current = state.current;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(scene);
    scene.addEventListener("scroll", schedule, true);
    return () => {
      observer.disconnect();
      scene.removeEventListener("scroll", schedule, true);
      cancelAnimationFrame(frame);
    };
  }, [signature, instant, reduced, result, reset]);
  useEffect(() => {
    for (const animation of flights.current.values()) {
      animation.playbackRate = speed;
      // Playback stops at the final snapshot before the last CPU-to-Completed
      // flight finishes. Let that flight settle instead of freezing over CPU.
      if (playing || complete) animation.play();
      else animation.pause();
    }
  }, [playing, speed, complete]);
  useEffect(() => {
    const animations = flights.current;
    return () => {
      animations.forEach((a) => a.cancel());
      animations.clear();
    };
  }, [result]);
  useEffect(() => {
    const process = result.processes.find((p) => p.pid === snapshot.running);
    if (!process) return;
    const card = Array.from(
      root.current?.querySelectorAll<HTMLElement>("[data-process]") ?? [],
    ).find((node) => node.dataset.process === process.pid);
    if (!card) return;
    const counter = card.querySelector("[data-live-remaining]");
    const progress = card.querySelector<HTMLElement>(".progress i");
    const draw = (value: number) => {
      const remaining = Math.min(
        process.burst,
        Math.max(0, snapshot.remaining[process.pid] - (value - snapshot.time)),
      );
      card.dataset.remaining = String(remaining);
      if (counter) counter.textContent = remaining.toFixed(1);
      if (progress)
        progress.style.transform = `scaleX(${1 - remaining / process.burst})`;
    };
    draw(clock.get());
    return clock.on("change", draw);
  }, [clock, result, snapshot]);
  const slot = (pid: string) => (
    <div key={pid} className="process-slot" data-slot={pid} />
  );
  const zone = (title: string, pids: string[], className = "") => (
    <section className={`system-zone ${className}`}>
      <h3>
        {title}
        <span>{pids.length}</span>
      </h3>
      <div className="card-stack">
        {pids.map(slot)}
        {!pids.length && (
          <span className="zone-empty">
            {title === "Incoming"
              ? "Chưa có tiến trình"
              : title === "Completed"
                ? "Chưa hoàn thành"
                : "Hàng đợi trống"}
          </span>
        )}
      </div>
    </section>
  );
  return (
    <>
      <div
        className={`system-grid persistent-scene ${reset ? "is-reset" : ""}`}
        ref={root}
        style={{ "--scene-process-count": result.processes.length } as CSSProperties}
      >
        {zone("Incoming", snapshot.incoming)}
        <section className="system-zone ready-zone">
          <h3>
            Ready Queue <span>{snapshot.ready.length}</span>
          </h3>
          <div className="ready-scroll">
            {multi ? (
              config.queues.map((queue, index) => (
                <div className="queue-tier" key={index}>
                  <small>
                    Q{index + 1} · {queue.name}
                  </small>
                  <div className="card-stack">
                    {snapshot.ready
                      .filter((pid) => snapshot.queues[pid] === index)
                      .map(slot)}
                  </div>
                </div>
              ))
            ) : (
              <div className="card-stack">
                {snapshot.ready.map(slot)}
                {!snapshot.ready.length && (
                  <span className="zone-empty">Hàng đợi trống</span>
                )}
              </div>
            )}
          </div>
        </section>
        <div
          className={`cpu-core ${active ? "busy" : ""}`}
          style={{ "--core": active?.color } as CSSProperties}
        >
          <div className="chip-pins">
            <Cpu size={30} />
            <strong>CPU 01</strong>
            <small>{active ? "Đang thực thi" : "Chờ tiến trình"}</small>
            {active ? (
              slot(active.pid)
            ) : (
              <span className="cpu-placeholder">—</span>
            )}
          </div>
        </div>
        {zone("Completed", snapshot.completed, "completed-zone")}
        <div className="process-layer">
          {result.processes.map((p) => (
            <ProcessCard
              key={p.pid}
              p={p}
              remaining={snapshot.remaining[p.pid]}
              done={snapshot.completed.includes(p.pid)}
              running={snapshot.running === p.pid}
              selected={selected === p.pid}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
      {config.algorithm === "cfs" && (
        <div className="vruntime">
          <strong>
            Run Queue <ArrowRight size={16} /> Virtual runtime
          </strong>
          {result.processes
            .filter(
              (p) =>
                p.arrival <= snapshot.time && snapshot.remaining[p.pid] > 0,
            )
            .sort((a, b) => snapshot.vruntime[a.pid] - snapshot.vruntime[b.pid])
            .map((p) => (
              <div key={p.pid}>
                <span>
                  {p.pid} · w {p.weight.toFixed(0)}
                </span>
                <i
                  style={{
                    background: p.color,
                    transformOrigin: "left",
                    transform: `scaleX(${Math.min(1, snapshot.vruntime[p.pid] / 25)})`,
                    width: "100%",
                  }}
                />
                <b>{snapshot.vruntime[p.pid].toFixed(2)}</b>
              </div>
            ))}
        </div>
      )}
    </>
  );
}
const ProcessCard = memo(function ProcessCard({
  p,
  remaining,
  done,
  running,
  selected,
  onSelect,
}: {
  p: ProcessResult;
  remaining: number;
  done: boolean;
  running: boolean;
  selected: boolean;
  onSelect: (pid: string) => void;
}) {
  return (
    <button
      data-process={p.pid}
      data-remaining={remaining}
      className={`process-card ${selected ? "selected" : ""} ${done ? "is-complete" : ""} ${running ? "is-running" : ""}`}
      onClick={() => onSelect(p.pid)}
      style={{ "--process": p.color, "--process-ink": processInk(p.color) } as CSSProperties}
      aria-label={`${p.pid}, ${done ? "hoàn thành" : running ? "đang chạy" : "đang chờ"}`}
    >
      <span className="process-dot" />
      <span className="process-name">{p.pid}</span>
      {done ? <Check className="completion-check" size={18} /> : null}
      <small>
        {done ? (
          <>CT {p.completion.toFixed(1)}</>
        ) : (
          <>
            <span data-live-remaining>{remaining.toFixed(1)}</span> / {p.burst}
          </>
        )}
      </small>
      <span className="process-state">
        {done ? "Completed" : running ? "Running" : "Waiting"}
      </span>
      <span className="progress">
        <i style={{ transform: `scaleX(${1 - remaining / p.burst})` }} />
      </span>
    </button>
  );
});
export default memo(CpuScene);
