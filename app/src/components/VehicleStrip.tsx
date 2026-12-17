import { Pressable, StyleSheet, View } from 'react-native';
import { fuelLevel } from '../state/fuelAlert';
import type { Vehicle } from '../state/useDisplay';
import { color, size, space } from '../theme/tokens';
import { Icon } from './Icon';
import { T } from './T';

export const fuelTone = (pct: number) => ({ ok: 'textPrimary', warning: 'warning', danger: 'danger' } as const)[fuelLevel(pct)];

/** Fuel and battery from VEHICLE; opens the Vehicle & device sheet. */
export function VehicleStrip({ vehicle, onPress }: { vehicle: Vehicle | null; onPress: () => void }) {
  const fuel = vehicle ? `${Math.round(vehicle.fuel)} %` : '--';
  const batt = vehicle ? `${vehicle.batt.toFixed(1)} V` : '--';
  const tone = vehicle ? fuelTone(vehicle.fuel) : 'textTertiary';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={vehicle ? `Fuel ${Math.round(vehicle.fuel)} percent, battery ${vehicle.batt.toFixed(1)} volts. Show details` : 'No vehicle data. Show details'}
      style={styles.strip}
    >
      <Icon name="fuelpump.fill" tone={tone === 'textPrimary' ? 'textSecondary' : tone} />
      <T variant="headline" tone={tone} tabular>{fuel}</T>
      <View style={styles.gap} />
      <Icon name="minus.plus.batteryblock.fill" tone="textSecondary" />
      <T variant="headline" tone={vehicle ? 'textPrimary' : 'textTertiary'} tabular>{batt}</T>
      <View style={styles.grow} />
      <Icon name="chevron.right" tone="textTertiary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: { height: size.target, flexDirection: 'row', alignItems: 'center', gap: space[2] },
  gap: { width: space[4] },
  grow: { flex: 1 },
});
