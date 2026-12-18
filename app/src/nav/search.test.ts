import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { parsePlaces, PlaceSearch, searchPlaces, type SearchResult } from './search.ts';
import { jsonResponse } from './testdata.ts';

const result = { place_id: 7, name: 'Central Station', display_name: 'Central Station, Station Rd 1, Kolkata, West Bengal, India', lat: '22.58', lon: '88.34' };

test('parses Nominatim results', () => {
  assert.deepEqual(parsePlaces([result]), [
    { id: '7', name: 'Central Station', address: 'Station Rd 1, Kolkata, West Bengal', location: { latitude: 22.58, longitude: 88.34 } },
  ]);
});

test('request is biased around the user', async () => {
  let url = '';
  const get = (async (u: string) => ((url = u), jsonResponse([result]))) as typeof fetch;
  await searchPlaces('central', { latitude: 22.5, longitude: 88.3 }, { fetch: get });
  const q = new URL(url).searchParams;
  assert.equal(q.get('q'), 'central');
  assert.equal(q.get('viewbox'), '87.8,23,88.8,22');
  assert.equal(q.get('bounded'), null);
});

test('debounced: only the last query runs; requests ≥ 1 s apart', async () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  try {
    const results: SearchResult[] = [];
    const run = mock.fn(async (q: string, _signal?: AbortSignal) => [{ id: q, name: q, address: '', location: { latitude: 0, longitude: 0 } }]);
    const s = new PlaceSearch((r) => results.push(r), run);
    s.set('cen');
    mock.timers.tick(100);
    s.set('centr');
    mock.timers.tick(100);
    s.set('central');
    mock.timers.tick(299);
    assert.equal(run.mock.callCount(), 0);
    mock.timers.tick(1);
    assert.deepEqual(run.mock.calls.map((c) => c.arguments[0]), ['central']);
    await Promise.resolve();
    assert.equal(results.at(-1)?.places[0].id, 'central');

    mock.timers.tick(350);
    s.set('central st'); // 350 ms after the last request: waits for the 1 s interval
    mock.timers.tick(649);
    assert.equal(run.mock.callCount(), 1);
    mock.timers.tick(1);
    assert.equal(run.mock.callCount(), 2);
  } finally {
    mock.timers.reset();
  }
});

test('short queries clear results without a request', () => {
  const results: SearchResult[] = [];
  const run = mock.fn(async () => []);
  new PlaceSearch((r) => results.push(r), run).set(' ab ');
  assert.equal(run.mock.callCount(), 0);
  assert.deepEqual(results, [{ query: 'ab', places: [] }]);
});
