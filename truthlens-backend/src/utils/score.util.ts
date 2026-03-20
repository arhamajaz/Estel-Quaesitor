export function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, Number(value.toFixed(4))));
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}
