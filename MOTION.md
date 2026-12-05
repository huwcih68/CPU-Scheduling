# Motion and playback

## Pipeline

Scheduling Engine → immutable Event Timeline → event-driven Simulation State → animation → UI. `schedule()` computes trace, metrics and checkpoint times once per run. `useTimelinePlayback.ts` advances a MotionValue with one requestAnimationFrame loop; React receives state only at event crossings, explicit seeks, Pause and completion. `engine/playback.ts` uses binary search to locate the next event, including simultaneous events. No scheduling calculation is performed by RAF. Motion duration values are exported from `src/motion.tsx` and installed as CSS custom properties by `src/main.tsx`.

The clock pauses on background-tab stalls rather than jumping through wall time. Speed changes cancel the prior RAF and resume from the current MotionValue. Step, reverse, scrubber and Instant all derive authoritative state from the same trace. Reset, Stop, data changes and unmount clean up RAF/subscriptions and card flights. A floating-point edge case that put a completed process simultaneously in the CPU was fixed in `snapshotAt`; scheduling results and metrics are unchanged.

## Persistent CPU cards

`CpuScene.tsx` owns one real button per PID for the entire run. Incoming, ready (including per-level queues), core and completed regions contain layout slots. On events/resize/queue scroll, geometry is read in a batch, then card transforms are written in a batch. Native Web Animations interpolate transforms; cards do not unmount when changing regions. Same-position and offscreen cards do not start animation. Long queues scroll, and offscreen cards retain their identity without painting outside the queue.

A process admitted directly to CPU uses a Ready Queue waypoint when both transitions share a scheduling timestamp. Preemption and quantum events move the same card back into its engine-selected queue position. Flight duration is bounded by the next event, scales with speed, and is skipped at 8× or in reduced/Instant mode. Pause freezes current flight animations; Resume continues them. A new seek interrupts from the visible transform. Stop snaps to t=0 and cancels flights. Completion draws an SVG check and displays CT.

Remaining time/progress subscribe to the shared clock; they do not require 60 React updates a second. Continuous Gantt reveal and playhead use that same value.

## Gantt and controls

`Gantt.tsx` caches native SVG segment geometry. Future segments are excluded from the playback DOM until their start event (comparison and completed timelines retain every segment). A single SVG clip reveals elapsed work; a single playhead follows the clock. It does not animate width for every segment. Zoom recomputes geometry only when scale/container width changes, and comparison shares a common time domain. Educational quantum/event boundaries remain separate. SVG/PNG export and keyboard selection are preserved.

## Measurements and verification

Use `scripts/performance-audit.cjs before|after|production` with `PLAYWRIGHT_MODULE`, `BROWSER_PATH`, and optionally `APP_URL`. The audit collects Chrome Performance tracing, frame deltas, long tasks and opt-in React Profiler commits (`?profile` in dev). Set `PROFILE_CPU=1` for an additional Chrome CPU profile. Production builds omit the React Profiler branch.

`scripts/performance-matrix.cjs` measures 5/10/20/50 processes across SRTF, preemptive Priority, RR (q=0.25), MLQ, MLFQ and CFS. `scripts/acceptance.cjs` checks 120 seeks, real DOM identity, Pause/Resume, Stop, Instant and all 10 views at the four requested desktop resolutions. `scripts/motion-check.cjs` retains engine/geometry/theme/mobile and Page Replacement regression checks. Evidence is stored under ignored `artifacts/`.

Chrome traces also exposed expensive full-document Paint and Layerize work. Paint containment/compositing is restricted to continuous regions; hidden queue cards keep their DOM nodes with no transforms/layers, and static positions use 2D transforms. This avoids allocating a GPU layer for every offscreen process.
