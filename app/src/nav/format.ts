export type Distance = { value: number; unit: 'm' | 'km'; text: string; meters: number };

/** Display rounding (docs/design/flows.md): <100 m → 10 m, <1 km → 50 m, <10 km → 0.1 km, else 1 km. */
export function roundDistance(m: number): Distance {
  const d = Math.max(0, m);
  if (d < 1000) {
    const step = d < 100 ? 10 : 50;
    const value = Math.round(d / step) * step;
    if (value < 1000) return { value, unit: 'm', text: String(value), meters: value };
  }
  if (d < 9950) {
    const value = Math.round(d / 100) / 10;
    return { value, unit: 'km', text: value.toFixed(1), meters: value * 1000 };
  }
  const value = Math.round(d / 1000);
  return { value, unit: 'km', text: String(value), meters: value * 1000 };
}

/** "HH:MM" local time. */
export function clock(t: Date): string {
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

/** "45 s" under a minute, "18 min", "1 h 05 min". */
export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}
