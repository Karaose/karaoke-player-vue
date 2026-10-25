export type CountdownMode = "seconds" | "tenths";

export function normalizeCountdownMode(value: unknown): CountdownMode {
  return value === "tenths" ? "tenths" : "seconds";
}

/** Remaining seconds until lyric onset; zero is held for one tenth of a second. */
export function countdownValue(remaining: number, mode: CountdownMode): number | undefined {
  if (!Number.isFinite(remaining) || remaining > 3) {
    return undefined;
  }
  if (remaining <= 0) {
    return mode === "tenths" && remaining > -0.1 + 1e-9 ? 0 : undefined;
  }
  const scale = mode === "tenths" && remaining < 1 ? 10 : 1;
  return Math.max(1, Math.ceil(remaining * scale - 1e-9)) / scale;
}
