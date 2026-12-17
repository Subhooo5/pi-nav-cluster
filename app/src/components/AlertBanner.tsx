import { Pressable, StyleSheet, View } from 'react-native';
import { color, radius, size, space } from '../theme/tokens';
import { Icon } from './Icon';
import { T } from './T';

type Props = { tone: 'warning' | 'danger'; text: string; onDismiss?: () => void };

/** One-line status alert under the maneuver banner. */
export function AlertBanner({ tone, text, onDismiss }: Props) {
  return (
    <View style={[styles.alert, { borderColor: color[tone] }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="exclamationmark.triangle.fill" tone={tone} />
      <T variant="bodyStrong" tone={tone} tabular style={styles.text} numberOfLines={1}>{text}</T>
      {onDismiss ? (
        <Pressable onPress={onDismiss} accessibilityRole="button" accessibilityLabel="Dismiss" style={styles.dismiss}>
          <Icon name="xmark" tone="textSecondary" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingLeft: space[4],
    paddingRight: space[1],
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: color.surface,
  },
  text: { flex: 1 },
  dismiss: { width: size.target, height: size.target, alignItems: 'center', justifyContent: 'center' },
});
