# Motion language

Playback is a view of a fully computed trace. A timer advances the playhead only; it never decides scheduling. Seeking or stepping cancels the prior visual state and derives CPU, queue and completion cards from the selected time.

Use short fades and translations for arrivals, layout animation for queue reordering, and a restrained pulse on a busy CPU. A process returning after preemption follows the actual trace. Gantt segments reveal only their elapsed portion. Active controls respond in about 150 ms; area transitions take about 240 ms. The completion check is brief. `prefers-reduced-motion` disables decorative movement and keeps state changes immediate.
