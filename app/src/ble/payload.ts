import { MAX_PAYLOAD } from './contract.ts';

export type Fields = Record<string, string | number>;

const utf8 = new TextEncoder();
const bytes = (s: string) => utf8.encode(s).length;
const clean = (v: string | number) => String(v).replace(/[;=]/g, ' ');

/** "k=v;k=v". Values lose `;`/`=`. Over MAX_PAYLOAD, `shrink` (e.g. street) is shortened to fit. */
export function encode(fields: Fields, shrink?: string): string {
  const text = Object.entries(fields).map(([k, v]) => `${k}=${clean(v)}`).join(';');
  if (bytes(text) <= MAX_PAYLOAD || !shrink || !(shrink in fields)) return text;
  let value = clean(fields[shrink]);
  while (value && bytes(encode({ ...fields, [shrink]: value })) > MAX_PAYLOAD) value = [...value].slice(0, -1).join('');
  return encode({ ...fields, [shrink]: value });
}

export function decode(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const kv of text.split(';')) {
    const i = kv.indexOf('=');
    if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1);
  }
  return out;
}
