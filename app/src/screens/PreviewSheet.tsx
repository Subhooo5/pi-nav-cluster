import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { ManeuverArrow, turnLabel } from '../components/ManeuverArrow';
import { Sheet } from '../components/Sheet';
import { T } from '../components/T';
import { clock, duration, roundDistance } from '../nav/format';
import { SIM_SPEEDS_KMH } from '../nav/simulate';
import type { Preview } from '../state/useTrip';
import { color, radius, space } from '../theme/tokens';

type Props = { preview: Preview; devTools: boolean; onStart: (simulateKmh: number | null) => void; onRetry: () => void; onLayout: (h: number) => void };

const dist = (m: number) => (({ text, unit }) => `${text} ${unit}`)(roundDistance(m));

/** Route preview: summary, first maneuver, Start; Simulate drive in dev. */
export function PreviewSheet({ preview, devTools, onStart, onRetry, onLayout }: Props) {
  const [speed, setSpeed] = useState<number>(60);
  const route = preview.routes?.[0];
  const first = route?.steps[1];

  return (
    <Sheet>
      <View onLayout={(e) => onLayout(e.nativeEvent.layout.height + 60)} style={styles.body}>
        <View>
          <T variant="title2" numberOfLines={1} accessibilityRole="header">{preview.place.name}</T>
          <T variant="callout" tone="textSecondary" numberOfLines={1}>{preview.place.address}</T>
        </View>

        {preview.error ? (
          <Pressable onPress={onRetry} accessibilityRole="button" style={styles.error}>
            <T tone="danger">{preview.error} · Retry</T>
          </Pressable>
        ) : (
          <View style={styles.summary} accessible accessibilityLabel={route ? `${duration(route.duration)}, ${dist(route.distance)}, arrive at ${clock(new Date(Date.now() + route.duration * 1000))}` : 'Loading route'}>
            {[
              [route ? duration(route.duration) : '--', 'Duration'],
              [route ? dist(route.distance) : '--', 'Distance'],
              [route ? clock(new Date(Date.now() + route.duration * 1000)) : '--:--', 'Arrive'],
            ].map(([value, label]) => (
              <View key={label}>
                <T variant="headline" tabular>{value}</T>
                <T variant="label" tone="textSecondary">{label}</T>
              </View>
            ))}
          </View>
        )}

        {first ? (
          <View style={styles.first}>
            <ManeuverArrow turn={first.turn} size={32} />
            <T style={styles.grow} numberOfLines={2}>
              In {dist(first.along)}, {turnLabel(first.turn).toLowerCase()}{first.street ? ` onto ${first.street}` : ''}
            </T>
          </View>
        ) : null}

        <ActionButton label="Start" onPress={() => onStart(null)} loading={!route && !preview.error} disabled={!route} />

        {devTools ? (
          <View style={styles.sim}>
            <ActionButton label="Simulate drive" variant="secondary" onPress={() => onStart(speed)} disabled={!route} style={styles.grow} accessibilityLabel={`Simulate drive at ${speed} kilometres per hour`} />
            {SIM_SPEEDS_KMH.map((s) => (
              <Pressable
                key={s}
                onPress={() => setSpeed(s)}
                accessibilityRole="radio"
                accessibilityState={{ selected: s === speed }}
                accessibilityLabel={`${s} kilometres per hour`}
                style={({ pressed }) => [styles.chip, s === speed && styles.chipOn, pressed && { backgroundColor: color.surfacePressed }]}
              >
                <T variant="bodyStrong" tone={s === speed ? 'accent' : 'textSecondary'} tabular>{s}</T>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[3] },
  summary: { flexDirection: 'row', gap: space[6], paddingVertical: space[1] },
  error: { minHeight: 48, justifyContent: 'center' },
  first: {
    flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3],
    borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.hairline,
  },
  grow: { flex: 1 },
  sim: { flexDirection: 'row', gap: space[2] },
  chip: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: color.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  chipOn: { borderWidth: 2, borderColor: color.accent },
});
