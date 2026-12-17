import type { Turn } from '../ble/contract.ts';
import { cumulative, distance, type LatLng } from './geo.ts';
import { toTurn } from './maneuver.ts';

export type Step = {
  turn: Turn;
  street: string;
  location: LatLng;
  along: number; // m from route start to this maneuver
  distance: number; // m from this maneuver to the next
  duration: number; // s from this maneuver to the next
};

export type Route = {
  geometry: LatLng[];
  cum: number[];
  distance: number;
  duration: number;
  steps: Step[]; // steps[0] is the depart step
};

export const OSRM_SERVERS = ['https://router.project-osrm.org', 'https://routing.openstreetmap.de/routed-car'];
const TIMEOUT_MS = 8000;

type OsrmStep = {
  distance: number;
  duration: number;
  name?: string;
  ref?: string;
  maneuver: { type: string; modifier?: string; location: [number, number] };
};
type OsrmRoute = {
  distance: number;
  duration: number;
  geometry: { coordinates: [number, number][] };
  legs: { steps: OsrmStep[] }[];
};

const toLatLng = ([lon, lat]: [number, number]): LatLng => ({ latitude: lat, longitude: lon });

export function parseRoute(r: OsrmRoute): Route {
  const geometry = r.geometry.coordinates.map(toLatLng);
  const cum = cumulative(geometry);
  let vertex = 0;
  const steps = r.legs.flatMap((leg) => leg.steps).map((s): Step => {
    const location = toLatLng(s.maneuver.location);
    // Maneuvers sit on geometry vertices: search forward so loops don't match an earlier pass
    let best = vertex;
    for (let i = vertex; i < geometry.length; i++) {
      if (distance(geometry[i], location) < distance(geometry[best], location)) best = i;
      if (distance(geometry[i], location) < 1) break;
    }
    vertex = best;
    return {
      turn: toTurn(s.maneuver.type, s.maneuver.modifier),
      street: s.name || s.ref || '',
      location,
      along: cum[best],
      distance: s.distance,
      duration: s.duration,
    };
  });
  return { geometry, cum, distance: cum[cum.length - 1], duration: r.duration, steps };
}

export type RouteOptions = { servers?: string[]; fetch?: typeof fetch; signal?: AbortSignal };

/** Best route first, then alternatives. Tries each server in order. */
export async function fetchRoutes(from: LatLng, to: LatLng, opts: RouteOptions = {}): Promise<Route[]> {
  const { servers = OSRM_SERVERS, fetch: get = fetch, signal } = opts;
  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const query = 'overview=full&geometries=geojson&steps=true&alternatives=true';
  let lastError: unknown = new Error('no routing server');
  for (const server of servers) {
    if (signal?.aborted) throw signal.reason;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error(`${server} timed out`)), TIMEOUT_MS);
    const onAbort = () => ctrl.abort(signal?.reason);
    signal?.addEventListener('abort', onAbort);
    try {
      const res = await get(`${server}/route/v1/driving/${coords}?${query}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`${server} HTTP ${res.status}`);
      const json = (await res.json()) as { code: string; message?: string; routes?: OsrmRoute[] };
      if (json.code !== 'Ok' || !json.routes?.length) throw new Error(`${server} ${json.code}: ${json.message ?? 'no route'}`);
      return json.routes.map(parseRoute);
    } catch (e) {
      if (signal?.aborted) throw e;
      lastError = e;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
  throw lastError;
}
