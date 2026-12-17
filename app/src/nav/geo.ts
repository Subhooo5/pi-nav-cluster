export type LatLng = { latitude: number; longitude: number };

const R = 6371000; // earth radius, m
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export function distance(a: LatLng, b: LatLng): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Initial bearing a → b, degrees clockwise from north, 0..360. */
export function bearing(a: LatLng, b: LatLng): number {
  const y = Math.sin(rad(b.longitude - a.longitude)) * Math.cos(rad(b.latitude));
  const x =
    Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) -
    Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(rad(b.longitude - a.longitude));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

export function interpolate(a: LatLng, b: LatLng, t: number): LatLng {
  return { latitude: a.latitude + (b.latitude - a.latitude) * t, longitude: a.longitude + (b.longitude - a.longitude) * t };
}

/** Cumulative distance at each vertex; [0] = 0. */
export function cumulative(line: LatLng[]): number[] {
  const out = [0];
  for (let i = 1; i < line.length; i++) out.push(out[i - 1] + distance(line[i - 1], line[i]));
  return out;
}

export type Projection = {
  along: number; // m from line start to the closest point
  offset: number; // m from p to the line
  segment: number; // index of the segment start vertex
};

/** Closest point on the polyline. Local equirectangular approximation: fine at segment scale. */
export function project(p: LatLng, line: LatLng[], cum: number[] = cumulative(line)): Projection {
  let best: Projection = { along: 0, offset: line.length ? distance(p, line[0]) : Infinity, segment: 0 };
  const k = Math.cos(rad(p.latitude));
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const bx = (b.longitude - a.longitude) * k;
    const by = b.latitude - a.latitude;
    const px = (p.longitude - a.longitude) * k;
    const py = p.latitude - a.latitude;
    const len2 = bx * bx + by * by;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (px * bx + py * by) / len2));
    const q = interpolate(a, b, t);
    const offset = distance(p, q);
    if (offset < best.offset) best = { along: cum[i] + t * (cum[i + 1] - cum[i]), offset, segment: i };
  }
  return best;
}

/** Point and travel bearing at a distance along the polyline (clamped to its ends). */
export function pointAt(line: LatLng[], cum: number[], along: number): { point: LatLng; heading: number } {
  const total = cum[cum.length - 1];
  const d = Math.max(0, Math.min(total, along));
  let i = 0;
  while (i < cum.length - 2 && cum[i + 1] < d) i++;
  const span = cum[i + 1] - cum[i];
  const t = span === 0 ? 0 : (d - cum[i]) / span;
  return { point: interpolate(line[i], line[i + 1], t), heading: bearing(line[i], line[i + 1]) };
}

/** Split a polyline at a distance along it: [travelled, remaining], sharing the split point. */
export function splitAt(line: LatLng[], cum: number[], along: number): [LatLng[], LatLng[]] {
  const { point } = pointAt(line, cum, along);
  const i = cum.findIndex((c) => c > along);
  if (i <= 0) return i === 0 ? [[line[0]], line] : [line, [line[line.length - 1]]];
  return [[...line.slice(0, i), point], [point, ...line.slice(i)]];
}
