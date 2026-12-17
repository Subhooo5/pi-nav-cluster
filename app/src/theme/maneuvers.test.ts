import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TURNS } from '../ble/contract.ts';
import { MANEUVERS } from './maneuvers.ts';

// The cluster's C table is the reference implementation
const src = readFileSync(new URL('../../../pi/cluster/arrow.c', import.meta.url), 'utf8');
const paths = Object.fromEntries(
  [...src.matchAll(/static const pt (\w+)\[\] = \{(.*?)\};/g)].map(([, name, body]) => [
    name,
    [...body.matchAll(/\{(-?\d+), (-?\d+)\}/g)].map(([, x, y]) => [Number(x), Number(y)]),
  ]),
);
const shapes = [...src.matchAll(/\{"(\w+)", PATH\((\w+)\), ([\w |]+)\}/g)].map(([, turn, path, flags]) => ({
  turn, path, flags: flags.split('|').map((f: string) => f.trim()),
}));

test('app arrows match pi/cluster/arrow.c', () => {
  assert.equal(shapes.length, TURNS.length - 1); // C draws nothing for "none"
  for (const { turn, path, flags } of shapes) {
    const s = MANEUVERS[turn as keyof typeof MANEUVERS];
    assert.ok(s, turn);
    assert.deepEqual(s.path, paths[path], `${turn} path`);
    assert.equal(!!s.head, flags.includes('HEAD'), `${turn} head`);
    assert.equal(!!s.mirror, flags.includes('MIRROR'), `${turn} mirror`);
    assert.equal(!!s.ring, flags.includes('RING'), `${turn} ring`);
    assert.equal(!!s.dot, flags.includes('DOT'), `${turn} dot`);
  }
});
