import type { SFSymbol } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { color, size, space, type ColorToken } from '../theme/tokens';
import { Icon } from './Icon';
import { T } from './T';

type Props = {
  icon: SFSymbol;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  tone?: ColorToken;
  onPress?: () => void;
  accessibilityLabel?: string;
  divider?: boolean;
};

/** 56pt list row with hairline divider. */
export function Row({ icon, title, subtitle, trailing, tone = 'textPrimary', onPress, accessibilityLabel, divider = true }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, divider && styles.divider, pressed && { backgroundColor: color.surfacePressed }]}
    >
      <Icon name={icon} tone={tone === 'textPrimary' ? 'textSecondary' : tone} />
      <View style={styles.text}>
        <T tone={tone} numberOfLines={1}>{title}</T>
        {subtitle ? <T variant="callout" tone="textSecondary" numberOfLines={1}>{subtitle}</T> : null}
      </View>
      {typeof trailing === 'string' ? <T variant="caption" tone="textSecondary" tabular>{trailing}</T> : trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: size.row, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.hairline },
  text: { flex: 1, gap: 2 },
});
