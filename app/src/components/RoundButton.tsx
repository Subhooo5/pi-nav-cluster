import type { SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { color, radius, size } from '../theme/tokens';
import { Icon } from './Icon';

type Props = { icon: SFSymbol; label: string; onPress: () => void; tone?: 'textPrimary' | 'textSecondary' | 'accent'; style?: StyleProp<ViewStyle> };

/** 48pt circular icon button on a surface (back, recenter, close). */
export function RoundButton({ icon, label, onPress, tone = 'textPrimary', style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed ? color.surfacePressed : color.surface }, style]}
    >
      <Icon name={icon} tone={tone} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: size.target, height: size.target, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
