import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';
import { Switch } from '@/components/ui/switch';
import { Icon } from '../components/Icon';
import { RoundButton } from '../components/RoundButton';
import { Row } from '../components/Row';
import { Sheet } from '../components/Sheet';
import { T } from '../components/T';
import { fuelTone } from '../components/VehicleStrip';
import type { Display } from '../state/useDisplay';
import { color, space } from '../theme/tokens';

type Props = {
  visible: boolean;
  display: Display;
  devTools: boolean;
  onDevTools: (on: boolean) => void;
  onPair: () => void;
  onClose: () => void;
  now: number;
};

const STATUS = {
  connected: { tone: 'accent', text: 'Connected' },
  reconnecting: { tone: 'warning', text: 'Reconnecting…' },
  none: { tone: 'textTertiary', text: 'Not connected' },
} as const;

/** Vehicle & device details over any screen. */
export function VehicleSheet({ visible, display, devTools, onDevTools, onPair, onClose, now }: Props) {
  const { status, vehicle, deviceId } = display;
  const s = STATUS[status];
  const age = vehicle ? Math.max(0, Math.round((now - vehicle.updatedAt) / 1000)) : null;
  const fuel = vehicle ? Math.round(vehicle.fuel) : null;

  const forget = () =>
    Alert.alert('Forget display?', 'The app stops reconnecting to it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Forget', style: 'destructive', onPress: () => display.forget() },
    ]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
      <Sheet>
        <View style={styles.header}>
          <View style={styles.grow}>
            <T variant="title2" accessibilityRole="header">VCluster</T>
            <View style={styles.status}>
              <View style={[styles.dot, { backgroundColor: color[s.tone] }]} />
              <T variant="callout" tone="textSecondary" tabular>
                {s.text}{age !== null && status === 'connected' ? ` · updated ${age} s ago` : ''}
              </T>
            </View>
          </View>
          <RoundButton icon="xmark" label="Close" onPress={onClose} tone="textSecondary" style={{ backgroundColor: color.surfaceRaised }} />
        </View>

        <T variant="label" tone="textSecondary" style={styles.section}>Vehicle</T>
        <View accessible accessibilityLabel={fuel !== null ? `Fuel ${fuel} percent` : 'Fuel unknown'} style={styles.metric}>
          <View style={styles.line}>
            <Icon name="fuelpump.fill" tone="textSecondary" />
            <T style={styles.grow}>Fuel</T>
            <T variant="headline" tone={fuel !== null ? fuelTone(fuel) : 'textTertiary'} tabular>{fuel !== null ? `${fuel} %` : '--'}</T>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${fuel ?? 0}%`, backgroundColor: fuel !== null && fuelTone(fuel) !== 'textPrimary' ? color[fuelTone(fuel)] : color.accent }]} />
          </View>
        </View>
        <View style={styles.line} accessible accessibilityLabel={vehicle ? `Battery ${vehicle.batt.toFixed(1)} volts` : 'Battery unknown'}>
          <Icon name="minus.plus.batteryblock.fill" tone="textSecondary" />
          <T style={styles.grow}>Battery</T>
          <T variant="headline" tone={vehicle ? 'textPrimary' : 'textTertiary'} tabular>{vehicle ? `${vehicle.batt.toFixed(1)} V` : '--'}</T>
        </View>

        <T variant="label" tone="textSecondary" style={styles.section}>Display</T>
        {status === 'reconnecting' ? <Row icon="arrow.clockwise" title="Reconnect now" onPress={display.reconnect} /> : null}
        <Row icon="display" title="Pair another display" subtitle="Scan for nearby VCluster displays" onPress={onPair} />
        {deviceId ? <Row icon="xmark" title="Forget display" subtitle="Stops automatic reconnect" tone="danger" onPress={forget} divider={false} /> : null}

        {__DEV__ ? (
          <>
            <T variant="label" tone="textSecondary" style={styles.section}>Developer</T>
            <View style={styles.line}>
              <T style={styles.grow}>Simulate drive</T>
              <Switch value={devTools} onValueChange={onDevTools} accessibilityLabel="Show simulate drive" trackColor={{ true: color.accent, false: color.surfaceRaised }} />
            </View>
          </>
        ) : null}
      </Sheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,13,16,0.4)' },
  header: { flexDirection: 'row', alignItems: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[1] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { marginTop: space[3] },
  metric: { gap: space[2] },
  line: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space[2] },
  track: { height: 8, borderRadius: 4, backgroundColor: color.surfaceRaised, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  grow: { flex: 1 },
});
