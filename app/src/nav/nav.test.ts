import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { decode } from '../ble/payload.ts';
import { clock, duration, roundDistance } from './format.ts';
import { bearing, cumulative, distance, pointAt, project, splitAt } from './geo.ts';
import { toTurn } from './maneuver.ts';
import { isOffline } from './net.ts';
import { Navigator, OffRouteDetector, progressOf, type Fix, type NavState } from './navigator.ts';
import { fetchRoutes, parseRoute } from './route.ts';
import { ClusterSender, navFields } from './sender.ts';
import { DriveSimulator } from './simulate.ts';
import { CORNER, END, START, jsonResponse, osrmResponse } from './testdata.ts';

const near = (actual: number, expected: number, tol: number) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${actual} not within ${tol} of ${expected}`);
const route = () => parseRoute(osrmResponse.routes[0] as Parameters<typeof parseRoute>[0]);
const fix = (latitude: number, longitude: number, accuracy = 5, time = 0): Fix =>
  ({ location: { latitude, longitude }, speed: 10, heading: 0, accuracy, time });

describe('geo', () => {
  test('distance and bearing', () => {
    near(distance(START, CORNER), 445, 1);
    near(bearing(START, CORNER), 0, 0.01);
    near(bearing(CORNER, END), 90, 0.5);
  });

  test('project onto polyline', () => {
    const line = [START, CORNER, END];
    const p = project({ latitude: 52.522, longitude: 13.4055 }, line);
    near(p.along, 222, 1);
    near(p.offset, 34, 1);
    assert.equal(p.segment, 0);
  });

  test('splitAt shares the split point', () => {
    const line = [START, CORNER, END];
    const cum = cumulative(line);
    const [done, left] = splitAt(line, cum, 600);
    assert.equal(done.length, 3);
    assert.deepEqual(done.at(-1), left[0]);
    assert.deepEqual(left.at(-1), END);
    assert.deepEqual(splitAt(line, cum, 1e6), [line, [END]]);
  });

  test('pointAt clamps and follows segments', () => {
    const line = [START, CORNER, END];
    const cum = cumulative(line);
    near(pointAt(line, cum, 600).heading, 90, 0.5);
    assert.deepEqual(pointAt(line, cum, 1e6).point, END);
  });
});

describe('format', () => {
  test('distance rounding', () => {
    const cases: [number, string, string][] = [
      [4, '0', 'm'], [96, '100', 'm'], [123, '100', 'm'], [128, '150', 'm'], [994, '1.0', 'km'],
      [1234, '1.2', 'km'], [9940, '9.9', 'km'], [9960, '10', 'km'], [12400, '12', 'km'],
    ];
    for (const [m, text, unit] of cases) {
      const d = roundDistance(m);
      assert.deepEqual([d.text, d.unit], [text, unit], `${m} m`);
    }
  });

  test('clock and duration', () => {
    assert.equal(clock(new Date(2026, 0, 1, 9, 5)), '09:05');
    assert.equal(duration(42), '42 s');
    assert.equal(duration(18 * 60), '18 min');
    assert.equal(duration(65 * 60), '1 h 05 min');
  });
});

test('maneuver → turn', () => {
  const cases: [string, string | undefined, string][] = [
    ['turn', 'right', 'right'], ['turn', 'sharp left', 'sharp_left'], ['turn', 'slight right', 'slight_right'],
    ['continue', 'uturn', 'uturn'], ['new name', 'straight', 'straight'], ['fork', 'slight left', 'slight_left'],
    ['roundabout', 'right', 'roundabout'], ['exit rotary', 'left', 'roundabout'], ['depart', 'left', 'straight'],
    ['arrive', 'left', 'arrive'], ['notification', undefined, 'straight'],
  ];
  for (const [type, mod, turn] of cases) assert.equal(toTurn(type, mod), turn, `${type}/${mod}`);
});

describe('route', () => {
  test('parses steps with distance along the geometry', () => {
    const r = route();
    assert.equal(r.steps.length, 3);
    assert.deepEqual(r.steps.map((s) => s.turn), ['straight', 'right', 'arrive']);
    near(r.steps[1].along, 445, 1);
    near(r.distance, 851, 2);
    assert.equal(r.steps[1].street, 'Oststraße');
  });

  test('falls back to the next server', async () => {
    const calls: string[] = [];
    const get = (async (url: string) => {
      calls.push(url);
      if (url.startsWith('https://a')) throw new Error('down');
      if (url.startsWith('https://b')) return jsonResponse({ code: 'NoRoute', message: 'x' });
      return jsonResponse(osrmResponse);
    }) as typeof fetch;
    const routes = await fetchRoutes(START, END, { servers: ['https://a', 'https://b', 'https://c'], fetch: get });
    assert.equal(routes.length, 1);
    assert.equal(calls.length, 3);
    assert.match(calls[2], /^https:\/\/c\/route\/v1\/driving\/13.405,52.52;13.411,52.524\?.*steps=true/);
  });

  test('throws the last error when every server fails', async () => {
    const get = (async () => jsonResponse({}, 503)) as typeof fetch;
    await assert.rejects(fetchRoutes(START, END, { servers: ['https://a', 'https://b'], fetch: get }), /https:\/\/b HTTP 503/);
  });

  test('no network is told apart from server errors', async () => {
    const offline = (async () => { throw new TypeError('Network request failed'); }) as typeof fetch;
    const error = await fetchRoutes(START, END, { servers: ['https://a', 'https://b'], fetch: offline }).catch((e) => e);
    assert.ok(isOffline(error));
    assert.ok(!isOffline(new Error('https://b HTTP 503')));
  });
});

describe('progress', () => {
  test('distance to next maneuver, remaining and ETA', () => {
    const p = progressOf(route(), fix(52.522, 13.405, 5, 1_000_000));
    assert.equal(p.next.turn, 'right');
    near(p.toNext, 222, 2);
    near(p.remaining, 629, 3);
    near(p.remainingTime, 90, 1); // half of step 0 + step 1
    near(p.eta.getTime(), 1_000_000 + p.remainingTime * 1000, 1);
  });

  test('after the turn the next maneuver is arrive', () => {
    const p = progressOf(route(), fix(52.524, 13.407));
    assert.equal(p.next.turn, 'arrive');
    near(p.toNext, 271, 3);
  });
});

describe('off route', () => {
  test('needs 3 consecutive fixes over 60 m', () => {
    const d = new OffRouteDetector();
    assert.deepEqual([d.update(70, 5), d.update(70, 5), d.update(30, 5), d.update(70, 5), d.update(70, 5)], [false, false, false, false, false]);
    assert.equal(d.update(70, 5), true);
  });

  test('ignores imprecise fixes', () => {
    const d = new OffRouteDetector();
    d.update(70, 5);
    d.update(70, 5);
    assert.equal(d.update(500, 200), false);
    assert.equal(d.update(70, 5), true);
  });

  test('navigator reroutes once and continues on the new route', async () => {
    const states: NavState[] = [];
    const newRoute = route();
    const router = mock.fn(async () => newRoute);
    const nav = new Navigator(route(), END, router, (s) => states.push(s));
    const away = fix(52.522, 13.4025); // ~170 m west of the route
    nav.onFix(away);
    nav.onFix(away);
    nav.onFix(away);
    nav.onFix(away); // still rerouting: must not start a second request
    assert.equal(router.mock.callCount(), 1);
    assert.equal(states.at(-1)?.phase, 'rerouting');
    await new Promise<void>((r) => setImmediate(r));
    assert.equal(states.at(-1)?.phase, 'nav');
    assert.equal(nav.currentRoute, newRoute);
  });

  test('arrives within 30 m of the destination', () => {
    const states: NavState[] = [];
    const nav = new Navigator(route(), END, async () => route(), (s) => states.push(s));
    nav.onFix(fix(52.524, 13.4107));
    assert.equal(states.at(-1)?.phase, 'arrived');
  });
});

describe('sender', () => {
  const setup = () => {
    let now = 0;
    const sent: [string, string][] = [];
    const s = new ClusterSender(async (c, t) => void sent.push([c, t]), () => now);
    return { s, sent, tick: (ms: number) => (now += ms) };
  };

  test('NAV only when the rounded values change', () => {
    const { s, sent } = setup();
    const r = route();
    s.nav(navFields(progressOf(r, fix(52.5220, 13.405))));
    s.nav(navFields(progressOf(r, fix(52.52201, 13.405)))); // ~1 m later: same rounded distance
    s.nav(navFields(progressOf(r, fix(52.5235, 13.405))));
    assert.equal(sent.length, 2);
    assert.deepEqual(decode(sent[1][1]), { turn: 'right', dist: '60', street: 'Oststraße', eta: decode(sent[1][1]).eta, rem: '450' });
  });

  test('POS at most 1 Hz, STATE only on change, resend restores both', () => {
    const { s, sent, tick } = setup();
    s.state('nav');
    s.state('nav');
    s.pos(fix(1, 2));
    tick(400);
    s.pos(fix(1, 2));
    tick(600);
    s.pos(fix(1, 2));
    s.nav({ turn: 'left', dist: 100, street: 'X', eta: '10:00', rem: 900 });
    assert.deepEqual(sent.map(([c]) => c), ['STATE', 'POS', 'POS', 'NAV']);
    s.resend();
    assert.deepEqual(sent.slice(4).map(([c, t]) => `${c} ${t}`), ['STATE mode=nav', 'NAV turn=left;dist=100;street=X;eta=10:00;rem=900']);
  });

  test('long street names are cut to fit 180 bytes', () => {
    const { s, sent } = setup();
    s.nav({ turn: 'left', dist: 100, street: 'Ä'.repeat(200), eta: '10:00', rem: 900 });
    assert.ok(new TextEncoder().encode(sent[0][1]).length <= 180);
    assert.match(sent[0][1], /;eta=10:00;rem=900$/);
  });
});

test('simulator drives the route to the end at the set speed', () => {
  const r = route();
  const sim = new DriveSimulator(r.geometry, r.cum, 36); // 10 m/s
  const first = sim.tick(1, 0);
  near(distance(first.location, START), 10, 0.5);
  assert.equal(first.speed, 10);
  let f = first;
  for (let i = 0; i < 100 && !sim.done; i++) f = sim.tick(1, i);
  assert.ok(sim.done);
  assert.deepEqual(f.location, END);
});
