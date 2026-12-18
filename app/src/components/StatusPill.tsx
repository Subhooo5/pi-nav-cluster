import { Pressable, StyleSheet, View } from 'react-native';
import type { DisplayStatus } from '../state/useDisplay';
import { color, radius, size, space } from '../theme/tokens';
import { T } from './T';

const LOOK: Record<DisplayStatus, { dot: string; text: string }> = {
  connected: { dot: color.accent, text: 'Connected' },
  reconnecting: { dot: color.warning, text: 'Reconnecting…' },
  none: { dot: color.textTertiary, text: 'Not connected' },
};

/** Display connection pill; opens the Vehicle & device sheet. */
export function StatusPill({ status, onPress }: { status: DisplayStatus; onPress: () => void }) {
  const look = LOOK[status];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Display ${look.text}. Show vehicle and display details`}
      hitSlop={(size.target - 36) / 2}
      style={({ pressed }) => [styles.pill, pressed && { backgroundColor: color.surfacePressed }]}
    >
      <View style={[styles.dot, { backgroundColor: look.dot }]} />
      <T variant="caption">{look.text}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingLeft: space[3],
    paddingRight: space[4],
    borderRadius: radius.full,
    backgroundColor: color.surface,
    alignSelf: 'flex-start',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
