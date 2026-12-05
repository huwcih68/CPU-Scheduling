import { useEffect } from "react";
import type { MotionValue } from "motion/react";
import { nextEventIndex } from "./engine/playback";
/** Continuous clock writes go to subscribers. React receives event boundaries only. */
export function useTimelinePlayback({
  clock,
  playing,
  enabled,
  speed,
  duration,
  times,
  onTime,
  onEnd,
}: {
  clock: MotionValue<number>;
  playing: boolean;
  enabled: boolean;
  speed: number;
  duration: number;
  times: readonly number[];
  onTime: (time: number) => void;
  onEnd: () => void;
}) {
  useEffect(() => {
    if (!playing || !enabled) {
      onTime(clock.get());
      return;
    }
    let last = performance.now(),
      frame = 0,
      index = nextEventIndex(times, clock.get());
    const tick = (now: number) => {
      const next = Math.min(
        duration,
        clock.get() + (Math.min(now - last, 100) / 1000) * speed * 2,
      );
      last = now;
      clock.set(next);
      if (index < times.length && next >= times[index] - 1e-8) {
        index = nextEventIndex(times, next);
        onTime(next);
      }
      if (next >= duration) {
        onTime(duration);
        onEnd();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [clock, playing, enabled, speed, duration, times, onTime, onEnd]);
}
