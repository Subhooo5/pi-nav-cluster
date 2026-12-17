import type { Turn } from '../ble/contract.ts';

/** OSRM step.maneuver → contract `turn`. */
export function toTurn(type: string, modifier?: string): Turn {
  if (type === 'arrive') return 'arrive';
  if (type === 'depart') return 'straight';
  if (type.includes('roundabout') || type.includes('rotary')) return 'roundabout';
  switch (modifier) {
    case 'uturn':
      return 'uturn';
    case 'sharp right':
      return 'sharp_right';
    case 'right':
      return 'right';
    case 'slight right':
      return 'slight_right';
    case 'slight left':
      return 'slight_left';
    case 'left':
      return 'left';
    case 'sharp left':
      return 'sharp_left';
    default:
      return 'straight';
  }
}
