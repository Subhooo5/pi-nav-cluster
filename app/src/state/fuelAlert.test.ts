import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dismissFuelAlert, initialFuelAlert, nextFuelAlert, type FuelAlert } from './fuelAlert.ts';

const run = (readings: (number | 'dismiss')[]) => {
  let a: FuelAlert = initialFuelAlert;
  return readings.map((r) => (a = r === 'dismiss' ? dismissFuelAlert(a) : nextFuelAlert(a, r)).shown);
};

test('warns once per crossing, danger once more, rearms above 20 %', () => {
  assert.deepEqual(
    run([30, 14, 'dismiss', 13, 16, 14, 4, 'dismiss', 3, 21, 14]),
    ['ok', 'warning', 'ok', 'ok', 'ok', 'ok', 'danger', 'ok', 'ok', 'ok', 'warning'],
  );
});
