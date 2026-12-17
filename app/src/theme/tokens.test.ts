import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { color } from './tokens.ts';

test('global.css colors come from tokens', () => {
  const css = readFileSync(new URL('../../global.css', import.meta.url), 'utf8');
  const lines = [...css.matchAll(/--color-[\w-]+:\s*(#[0-9A-Fa-f]{6});\s*\/\*\s*(\w+)/g)];
  assert.ok(lines.length > 10);
  for (const [, hex, token] of lines) {
    assert.equal(hex.toUpperCase(), color[token as keyof typeof color], `${token} in global.css`);
  }
});
