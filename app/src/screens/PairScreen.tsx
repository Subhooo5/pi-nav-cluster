import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import type { Device } from 'react-native-ble-plx';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spinner } from '@/components/ui/spinner';
import type { RadioState } from '../ble/BleClient';
import { ActionButton } from '../components/ActionButton';
import { Row } from '../components/Row';
import { T } from '../components/T';
import type { Display } from '../state/useDisplay';
import { color, space } from '../theme/tokens';

const HELP_AFTER_MS = 10000;
const signal = (rssi: number | null) => (rssi == null ? '' : rssi > -70 ? 'Strong signal' : rssi > -85 ? 'Medium signal' : 'Weak signal');

type Attempt = { id: string; state: 'connecting' | 'failed' };

const BLOCKED: Partial<Record<RadioState, { title: string; text: string }>> = {
  off: { title: 'Bluetooth is off', text: 'Turn on Bluetooth in Control Center or Settings to find your display.' },
  unauthorized: { title: 'Allow Bluetooth', text: 'VCluster needs Bluetooth access to talk to your display.' },
};

export function PairScreen({ display, onDone, onSkip }: { display: Display; onDone: () => void; onSkip: () => void }) {
  const insets = useSafeAreaInsets();
  const [devices, setDevices] = useState<Device[]>([]);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [radio, setRadio] = useState<RadioState>('unknown');
  const { scan, stopScan, pair, watchRadio } = display;
  const mounted = useRef(true);
  const blocked = BLOCKED[radio];

  useEffect(() => watchRadio(setRadio), [watchRadio]);

  useEffect(() => {
    mounted.current = true;
    scan((d) => setDevices((list) => (list.some((x) => x.id === d.id) ? list.map((x) => (x.id === d.id ? d : x)) : [...list, d]))).catch(() => {});
    const help = setTimeout(() => setShowHelp(true), HELP_AFTER_MS);
    return () => {
      mounted.current = false;
      clearTimeout(help);
      stopScan();
    };
  }, [scan, stopScan]);

  const connect = async (d: Device) => {
    setAttempt({ id: d.id, state: 'connecting' });
    try {
      await pair(d);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onDone();
    } catch {
      if (mounted.current) setAttempt({ id: d.id, state: 'failed' });
    }
  };

  const trailing = (d: Device) => {
    if (attempt?.id !== d.id) return undefined;
    if (attempt.state === 'connecting') return <Spinner color={color.accent} />;
    return <T variant="caption" tone="danger">Couldn't connect · Retry</T>;
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + space[5], paddingBottom: Math.max(insets.bottom, space[4]) }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <T variant="title2" accessibilityRole="header">Connect your display</T>
        <T variant="callout" tone="textSecondary">Turn on the cluster in your car. It shows up here as VCluster.</T>
        {blocked ? (
          <View style={styles.blocked} accessibilityRole="alert">
            <T variant="headline">{blocked.title}</T>
            <T variant="callout" tone="textSecondary">{blocked.text}</T>
            <ActionButton label="Open Settings" variant="secondary" onPress={() => Linking.openSettings()} />
          </View>
        ) : (
          <View style={styles.section}>
            <T variant="label" tone="textSecondary">Nearby displays</T>
            <Spinner size="small" color={color.textSecondary} accessibilityLabel="Scanning" />
          </View>
        )}
        {!blocked && devices.map((d) => (
          <Row
            key={d.id}
            icon="display"
            title={d.localName ?? d.name ?? 'VCluster'}
            subtitle={signal(d.rssi)}
            trailing={trailing(d)}
            onPress={attempt?.state === 'connecting' ? undefined : () => connect(d)}
            accessibilityLabel={`Connect to ${d.localName ?? 'VCluster'}, ${signal(d.rssi)}`}
          />
        ))}
        {showHelp && !blocked && !devices.length ? (
          <T variant="caption" tone="textTertiary">Not seeing it? Make sure the display is powered and within a few metres.</T>
        ) : null}
      </ScrollView>
      <ActionButton label="Skip for now" variant="secondary" onPress={onSkip} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: space[4] },
  content: { gap: space[2] },
  section: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[6] },
  blocked: { gap: space[2], marginTop: space[6] },
});
