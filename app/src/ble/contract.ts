// Mirrors docs/contract.md
export const LOCAL_NAME = 'VCluster';
export const SERVICE_UUID = '7a6f0001-5c3b-4b7e-9e2a-1c0ffee00000';
export const MAX_PAYLOAD = 180;

export const CHAR = {
  NAV: '7a6f0002-5c3b-4b7e-9e2a-1c0ffee00000',
  VEHICLE: '7a6f0003-5c3b-4b7e-9e2a-1c0ffee00000',
  POS: '7a6f0004-5c3b-4b7e-9e2a-1c0ffee00000',
  STATE: '7a6f0005-5c3b-4b7e-9e2a-1c0ffee00000',
} as const;

export type CharUuid = (typeof CHAR)[keyof typeof CHAR];
