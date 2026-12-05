/** First event strictly after the playhead. Events sharing a timestamp are atomic. */
export function nextEventIndex(times: readonly number[], time: number) {
  let low = 0,
    high = times.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (times[mid] <= time + 1e-8) low = mid + 1;
    else high = mid;
  }
  return low;
}
