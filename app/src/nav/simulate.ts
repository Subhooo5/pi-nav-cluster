import { pointAt, type LatLng } from './geo.ts';
import type { Fix } from './navigator.ts';

export const SIM_SPEEDS_KMH = [30, 60, 100] as const;

/** Moves a fake position along a polyline at a set speed. */
export class DriveSimulator {
  private along = 0;
  private readonly line: LatLng[];
  private readonly cum: number[];
  speedKmh: number;

  constructor(line: LatLng[], cum: number[], speedKmh: number) {
    this.line = line;
    this.cum = cum;
    this.speedKmh = speedKmh;
  }

  get done(): boolean {
    return this.along >= this.cum[this.cum.length - 1];
  }

  /** Advance by dtSec; returns the new fix. */
  tick(dtSec: number, time: number): Fix {
    const speed = this.speedKmh / 3.6;
    this.along = Math.min(this.cum[this.cum.length - 1], this.along + speed * dtSec);
    const { point, heading } = pointAt(this.line, this.cum, this.along);
    return { location: point, speed, heading, accuracy: 5, time };
  }
}
