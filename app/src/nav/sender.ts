import type { CharName, Mode } from '../ble/contract.ts';
import { encode } from '../ble/payload.ts';
import { clock, roundDistance } from './format.ts';
import type { Fix, Progress } from './navigator.ts';

export type Writer = (char: CharName, text: string) => Promise<void>;

export const POS_INTERVAL_MS = 1000;

/** NAV fields use the same rounding as the screen, so NAV is only sent when the shown value changes. */
export function navFields(p: Progress, arrived = false) {
  return {
    turn: arrived ? 'arrive' : p.next.turn,
    dist: arrived ? 0 : roundDistance(p.toNext).meters,
    street: p.next.street,
    eta: clock(p.eta),
    rem: roundDistance(p.remaining).meters,
  };
}

/**
 * Writes to the cluster only on change; POS at most 1 Hz.
 * Remembers the last STATE and NAV so they can be resent after a reconnect.
 */
export class ClusterSender {
  private lastState: string | undefined;
  private lastNav: string | undefined;
  private lastPosAt = -Infinity;
  private readonly write: Writer;
  private readonly now: () => number;

  constructor(write: Writer, now: () => number = Date.now) {
    this.write = write;
    this.now = now;
  }

  state(mode: Mode): void {
    const text = encode({ mode });
    if (text === this.lastState) return;
    this.lastState = text;
    this.send('STATE', text);
  }

  nav(fields: ReturnType<typeof navFields>): void {
    const text = encode(fields, 'street');
    if (text === this.lastNav) return;
    this.lastNav = text;
    this.send('NAV', text);
  }

  pos(fix: Fix): void {
    const now = this.now();
    if (now - this.lastPosAt < POS_INTERVAL_MS) return;
    this.lastPosAt = now;
    this.send('POS', encode({
      lat: fix.location.latitude.toFixed(6),
      lon: fix.location.longitude.toFixed(6),
      spd: fix.speed < 0 ? -1 : fix.speed.toFixed(1),
      hdg: fix.heading < 0 ? -1 : Math.round(fix.heading),
      acc: Math.round(fix.accuracy),
    }));
  }

  /** After a reconnect: the cluster has lost its state. */
  resend(): void {
    if (this.lastState) this.send('STATE', this.lastState);
    if (this.lastNav) this.send('NAV', this.lastNav);
  }

  // Failed writes (link down) are dropped: resend() restores STATE/NAV after reconnect
  private send(char: CharName, text: string): void {
    this.write(char, text).catch(() => {});
  }
}
