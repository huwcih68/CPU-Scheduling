# Design system

The supplied `references/OS Visualizer Dark Mode UI Board.png` is the visual reference: charcoal/slate surfaces, indigo accents, fixed sidebar, shared top navigation, aligned content margins, bordered panels and meaningful line icons. The standalone HTML/SVG in `references/` supplement the memory workspace. All reference assets are retained.

## Typography and layout

Fonts are hosted locally: Be Vietnam Pro for UI copy, JetBrains Mono for numeric inputs, PID, metrics and timelines. Only Latin and Vietnamese subsets are bundled.

| Role | Size |
| --- | --- |
| Page title | 34 px desktop / 32 px small screens |
| Section heading | 24 px |
| Panel/card heading | 20–22 px |
| Algorithm name | 22–24 px |
| Sidebar / top navigation | 16 px |
| Buttons | 15–16 px |
| Inputs / selects / result data | 16 px |
| Process PID / Gantt PID | 17 / 18 px (16 px compact Gantt) |
| Gantt ticks | 14 px |
| Main metric | 36 px (32 px small screens) |
| Explanations | 15–16 px |
| Captions | 13–14 px |

Content is centered in the space remaining after the 232 px sidebar, with 32 px common desktop gutters. The sidebar collapses to 72 px. Spacing follows 4/8/12/16/24/32 px. CPU controls and the timeline occupy the main column beside the process editor; the simulation presents Incoming → Ready Queue → CPU → Completed. Desktop overviews use four columns, reducing to two and one as space decreases. Library rows use progressive disclosure. Large input/result lists scroll within their region; the footer follows document content or the viewport bottom.

## Palette

| Role | Dark | Light |
| --- | --- | --- |
| Background | `#121720` | `#F5F5F7` |
| Surface | `#1B2230` | `#FFFFFF` |
| Raised control | `#252E3D` | `#F0F0F4` |
| Primary | `#6366DF` | `#5750B5` |
| Accent | `#B0B4FA` | `#5750B5` |
| Text | `#EEF0F6` | `#24242C` |
| Muted text | `#ACB5C6` | `#60616E` |
| Border | `#354052` | `#D9D9E2` |

Tokens live in `src/workspace.css`. Entity colors always accompany a PID or page number. Success and fault colors convey state; avoid decorative neon, glow and gradient backgrounds. All 14 algorithms have Lucide line icons, with subtle pointer-triggered movement. Focus indicators, native form semantics and reduced motion are preserved.

## Architecture

React/Vite consumes immutable scheduling traces from `src/engine`. Scheduling runs on explicit Run/configured comparison, never in an animation frame. `useTimelinePlayback.ts` owns one cancelable RAF loop, while `engine/playback.ts` locates event boundaries. Continuous clock values update subscribed UI directly; React updates structural state at events. CPU card identity is stable throughout a run; Gantt geometry is cached. No new application dependency was required.
