# Design system

**Concept:** Minimalist, modern, functional dashboard. Open directly in the simulator. Put process input, playback and the Gantt timeline before explanatory content. The overview is an algorithm selector rather than a landing page. Mobile stacks configuration and simulation in the same reading order.

## Tokens

| Role | Dark | Light |
|---|---|---|
| Background | `#101318` | `#F4F5F7` |
| Surface | `#191D24` | `#FFFFFF` |
| Primary | `#4F46E5` | `#4338CA` |
| Secondary | `#A5B4FC` | `#4338CA` |
| Accent | `#C4B5FD` | `#6D28D9` |
| Text | `#F3F4F6` | `#18202E` |
| Muted text | `#B0BAC8` | `#505D70` |
| Border | `#394352` | `#C5CDD8` |

Be Vietnam Pro carries interface copy; JetBrains Mono carries numeric inputs, results, PID values, pseudocode and timeline markers. Body text is 16 px, page titles 28–32 px, panel headings 20–23 px, metric values 26–36 px, result cells 17 px and standard controls at least 44 px high. Secondary row actions use 32 px targets. Spacing follows a 4/8 px rhythm. Process colors are paired with PID labels. Focus rings, table alternatives to charts and reduced motion are required. Theme choice supports dark, light and system.

Gantt blocks are 80 px high with 20 px process labels and 16 px time markers. Fit uses the available chart width; zoom preserves the time scale. Dense timelines and tables scroll within their own region. Algorithm principles use native disclosures, pseudocode and formulas start collapsed, and selecting a result cell opens its calculation. Retain playback, process movement and tab transitions; avoid decorative glows, background motion and gradients.

The `ui-ux-pro-max` search recommended Minimalism & Swiss Style. Its hero/CTA pattern does not fit this technical tool; follow the user's task-first dashboard requirements instead. Retain the existing locally hosted font families, including the requested JetBrains Mono for data.

## Architecture

React/Vite presentation consumes immutable scheduling results from `src/engine`. Each algorithm has a dedicated module and returns a shared trace. All playback views derive from trace time, so seek and reverse restore the same state. LocalStorage stores the current dataset and saved scenarios.

## Implementation order

1. Typed scheduling contracts, validation, algorithms and invariant tests.
2. Input editor, algorithm configuration and persistent scenarios.
3. Deterministic playback, Gantt and decision log.
4. Comparison, library, practice and export.
5. Accessibility, responsive polish, verification.
