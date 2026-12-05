import {
  ListEnd,
  History,
  Target,
  Clock3,
  ChartNoAxesColumnDecreasing,
  ChartNoAxesColumnIncreasing,
} from "lucide-react";
import type { ReplacementAlgorithm } from "./engine/page-replacement";
const icons = {
  fifo: ListEnd,
  lru: History,
  optimal: Target,
  clock: Clock3,
  lfu: ChartNoAxesColumnDecreasing,
  mfu: ChartNoAxesColumnIncreasing,
};
export function MemoryAlgorithmIcon({
  algorithm,
  compact = false,
}: {
  algorithm: ReplacementAlgorithm;
  compact?: boolean;
}) {
  const Icon = icons[algorithm];
  return compact ? (
    <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
  ) : (
    <span className={`algorithm-icon icon-${algorithm}`}>
      <Icon size={25} strokeWidth={1.6} aria-hidden="true" />
    </span>
  );
}
