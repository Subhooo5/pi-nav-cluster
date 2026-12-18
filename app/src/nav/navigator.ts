import { distance, project, type LatLng } from './geo.ts';
import type { Route, Step } from './route.ts';

export type Fix = {
  location: LatLng;
  speed: number; // m/s, negative = unknown
  heading: number; // degrees, negative = unknown
  accuracy: number; // m
  time: number; // ms epoch
};

export type Progress = {
  along: number;
  offset: number; // m off the route
  next: Step; // next maneuver (arrive at the end)
  nextIndex: number;
  toNext: number; // m to the next maneuver
  remaining: number; // m to destination
  remainingTime: number; // s
  eta: Date;
};

export const ARRIVE_M = 30;
export const OFF_ROUTE_M = 60;
const PASSED_M = 5; // a maneuver this close behind counts as done

export function progressOf(route: Route, fix: Fix): Progress {
  const { along, offset } = project(fix.location, route.geometry, route.cum);
  const { steps } = route;
  let nextIndex = steps.findIndex((s, i) => i > 0 && s.along > along + PASSED_M);
  if (nextIndex < 0) nextIndex = steps.length - 1;
  const next = steps[nextIndex];
  const current = steps[nextIndex - 1] ?? next;
  const toNext = Math.max(0, next.along - along);
  const currentLeft = current.distance > 0 ? Math.min(1, toNext / current.distance) : 0;
  let remainingTime = current.duration * currentLeft;
  for (let i = nextIndex; i < steps.length; i++) remainingTime += steps[i].duration;
  return {
    along,
    offset,
    next,
    nextIndex,
    toNext,
    remaining: Math.max(0, route.distance - along),
    remainingTime,
    eta: new Date(fix.time + remainingTime * 1000),
  };
}

/** True after `fixes` consecutive fixes farther than `thresholdM` from the route. Imprecise fixes are ignored. */
export class OffRouteDetector {
  private count = 0;
  private readonly thresholdM: number;
  private readonly fixes: number;
  private readonly maxAccuracyM: number;

  constructor(thresholdM = OFF_ROUTE_M, fixes = 3, maxAccuracyM = 50) {
    this.thresholdM = thresholdM;
    this.fixes = fixes;
    this.maxAccuracyM = maxAccuracyM;
  }

  update(offset: number, accuracy: number): boolean {
    if (accuracy > this.maxAccuracyM) return false;
    this.count = offset > this.thresholdM ? this.count + 1 : 0;
    return this.count >= this.fixes;
  }

  reset(): void {
    this.count = 0;
  }
}

export type Phase = 'nav' | 'rerouting' | 'arrived';
export type NavState = { phase: Phase; route: Route; progress: Progress; fix: Fix };
export type Router = (from: LatLng, to: LatLng) => Promise<Route>;

/** Turns location fixes into navigation state; reroutes when off route. Real and simulated fixes go through onFix. */
export class Navigator {
  private route: Route;
  private phase: Phase = 'nav';
  private readonly offRoute = new OffRouteDetector();
  private readonly destination: LatLng;
  private readonly router: Router;
  private readonly onState: (s: NavState) => void;
  private readonly onError: (e: unknown) => void;

  constructor(route: Route, destination: LatLng, router: Router, onState: (s: NavState) => void, onError: (e: unknown) => void = () => {}) {
    this.route = route;
    this.destination = destination;
    this.router = router;
    this.onState = onState;
    this.onError = onError;
  }

  get currentRoute(): Route {
    return this.route;
  }

  onFix(fix: Fix): void {
    if (this.phase === 'arrived') return;
    const progress = progressOf(this.route, fix);
    if (progress.remaining <= ARRIVE_M || distance(fix.location, this.destination) <= ARRIVE_M) {
      this.phase = 'arrived';
    } else if (this.offRoute.update(progress.offset, fix.accuracy) && this.phase === 'nav') {
      this.reroute(fix);
    }
    this.onState({ phase: this.phase, route: this.route, progress, fix });
  }

  private async reroute(fix: Fix): Promise<void> {
    this.phase = 'rerouting';
    try {
      const route = await this.router(fix.location, this.destination);
      if (this.phase !== 'rerouting') return;
      this.route = route;
    } catch (e) {
      this.onError(e);
    }
    if (this.phase === 'rerouting') this.phase = 'nav';
    this.offRoute.reset();
    this.onFix(fix);
  }
}
