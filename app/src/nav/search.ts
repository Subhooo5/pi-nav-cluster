import type { LatLng } from './geo.ts';

export type Place = { id: string; name: string; address: string; location: LatLng };

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const MIN_QUERY = 3;

type NominatimResult = { place_id: number; name?: string; display_name: string; lat: string; lon: string };

export function parsePlaces(results: NominatimResult[]): Place[] {
  return results.map((r) => {
    const parts = r.display_name.split(', ');
    const name = r.name || parts[0];
    return {
      id: String(r.place_id),
      name,
      address: parts.filter((p) => p !== name).slice(0, 3).join(', '),
      location: { latitude: Number(r.lat), longitude: Number(r.lon) },
    };
  });
}

/** Results biased (not bounded) to ~50 km around `near`. */
export async function searchPlaces(q: string, near?: LatLng, opts: { fetch?: typeof fetch; signal?: AbortSignal } = {}) {
  const params = new URLSearchParams({ q, format: 'jsonv2', limit: '8' });
  if (near) {
    const { latitude: lat, longitude: lon } = near;
    params.set('viewbox', [lon - 0.5, lat + 0.5, lon + 0.5, lat - 0.5].join(','));
  }
  const res = await (opts.fetch ?? fetch)(`${NOMINATIM}?${params}`, {
    signal: opts.signal,
    headers: { 'User-Agent': 'VCluster/1.0 (navigation companion app)' }, // Nominatim usage policy
  });
  if (!res.ok) throw new Error(`search HTTP ${res.status}`);
  return parsePlaces((await res.json()) as NominatimResult[]);
}

export type SearchResult = { query: string; places: Place[]; error?: Error };

/**
 * Debounced search: only the latest query runs, earlier requests are aborted.
 * Requests are at least `minIntervalMs` apart (Nominatim allows 1 request/s).
 */
export class PlaceSearch {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private inflight: AbortController | undefined;
  private lastStart = -Infinity;
  private readonly onResult: (r: SearchResult) => void;
  private readonly run: (q: string, signal: AbortSignal) => Promise<Place[]>;
  private readonly delayMs: number;
  private readonly minIntervalMs: number;

  constructor(
    onResult: (r: SearchResult) => void,
    run: (q: string, signal: AbortSignal) => Promise<Place[]>,
    delayMs = 350,
    minIntervalMs = 1000,
  ) {
    this.onResult = onResult;
    this.run = run;
    this.delayMs = delayMs;
    this.minIntervalMs = minIntervalMs;
  }

  set(query: string): void {
    this.cancel();
    const q = query.trim();
    if (q.length < MIN_QUERY) {
      this.onResult({ query: q, places: [] });
      return;
    }
    const wait = Math.max(this.delayMs, this.lastStart + this.minIntervalMs - Date.now());
    this.timer = setTimeout(() => this.start(q), wait);
  }

  cancel(): void {
    clearTimeout(this.timer);
    this.inflight?.abort();
    this.inflight = undefined;
  }

  private start(q: string): void {
    const ctrl = new AbortController();
    this.inflight = ctrl;
    this.lastStart = Date.now();
    this.run(q, ctrl.signal).then(
      (places) => !ctrl.signal.aborted && this.onResult({ query: q, places }),
      (error: Error) => !ctrl.signal.aborted && this.onResult({ query: q, places: [], error }),
    );
  }
}
