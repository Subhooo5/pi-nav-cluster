import { fuel as limits } from '../theme/tokens.ts';

export type FuelLevel = 'ok' | 'warning' | 'danger';
export type FuelAlert = { shown: FuelLevel; warned: boolean; dangerWarned: boolean };

export const initialFuelAlert: FuelAlert = { shown: 'ok', warned: false, dangerWarned: false };

export const fuelLevel = (pct: number): FuelLevel =>
  pct < limits.dangerBelow ? 'danger' : pct < limits.warningBelow ? 'warning' : 'ok';

/** One alert per crossing (warning, then danger once more); rearmed above resetAbove (hysteresis). */
export function nextFuelAlert(a: FuelAlert, pct: number): FuelAlert {
  if (pct > limits.resetAbove) return initialFuelAlert;
  const level = fuelLevel(pct);
  if (level === 'danger' && !a.dangerWarned) return { shown: 'danger', warned: true, dangerWarned: true };
  if (level === 'warning' && !a.warned) return { ...a, shown: 'warning', warned: true };
  return a;
}

export const dismissFuelAlert = (a: FuelAlert): FuelAlert => ({ ...a, shown: 'ok' });
