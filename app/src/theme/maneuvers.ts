import type { Turn } from '../ble/contract.ts';

/** Maneuver arrows shared with pi/cluster/arrow.c (checked by maneuvers.test.ts). 100x100 grid, y down. */
type Pt = readonly [number, number];
export type ManeuverShape = { path: readonly Pt[]; head?: boolean; mirror?: boolean; ring?: boolean; dot?: boolean };

export const STROKE = 12;
const HEAD_LEN = 24;
const HEAD_HALF = 20;

const STRAIGHT: Pt[] = [[50, 92], [50, 30]];
const TURN: Pt[] = [[36, 92], [36, 50], [68, 50]];
const SLIGHT: Pt[] = [[42, 92], [42, 60], [64, 36]];
const SHARP: Pt[] = [[36, 92], [36, 32], [64, 62]];
const UTURN: Pt[] = [[66, 92], [66, 44], [64, 35], [57, 28], [48, 26], [39, 28], [32, 35], [30, 44], [30, 58]];
const RB_EXIT: Pt[] = [[67, 27], [72, 22]];
const ARRIVE: Pt[] = [[50, 92], [50, 52]];

export const MANEUVERS: Record<Turn, ManeuverShape> = {
  none: { path: [] },
  straight: { path: STRAIGHT, head: true },
  right: { path: TURN, head: true },
  left: { path: TURN, head: true, mirror: true },
  slight_right: { path: SLIGHT, head: true },
  slight_left: { path: SLIGHT, head: true, mirror: true },
  sharp_right: { path: SHARP, head: true },
  sharp_left: { path: SHARP, head: true, mirror: true },
  uturn: { path: UTURN, head: true },
  roundabout: { path: RB_EXIT, head: true, ring: true },
  arrive: { path: ARRIVE, dot: true },
};

export const RING = { cx: 50, cy: 44, r: 24 - STROKE / 2, stem: [[50, 92], [50, 68]] as Pt[] };
export const DOT = { cx: 50, cy: 34, r: 16 };

/** SVG geometry: polyline `d`, arrowhead polygon `points`. */
export function arrowGeometry(turn: Turn): { d: string; head: string | null; ring: boolean; dot: boolean } {
  const s = MANEUVERS[turn];
  const pts = s.path.map(([x, y]) => [s.mirror ? 100 - x : x, y] as const);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  let head: string | null = null;
  if (s.head && pts.length >= 2) {
    const [[ax, ay], [bx, by]] = pts.slice(-2);
    const len = Math.hypot(bx - ax, by - ay);
    const [dx, dy] = [(bx - ax) / len, (by - ay) / len];
    const f = (n: number) => +n.toFixed(2);
    head = [
      [bx + dx * HEAD_LEN, by + dy * HEAD_LEN],
      [bx - dy * HEAD_HALF, by + dx * HEAD_HALF],
      [bx + dy * HEAD_HALF, by - dx * HEAD_HALF],
    ].map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
  }
  return { d, head, ring: !!s.ring, dot: !!s.dot };
}
