import * as Haptics from 'expo-haptics';
import type { StyleProp, ViewStyle } from 'react-native';
import { Button, ButtonSpinner, ButtonText } from '@/components/ui/button';
import { color } from '../theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
  size?: 'lg' | 'md';
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** gluestack Button styled per system.md. Loading keeps the size and is not pressable. Primary gives a light haptic. */
export function ActionButton({ label, onPress, variant = 'primary', size = 'lg', loading, disabled, accessibilityLabel, style }: Props) {
  const press = () => {
    if (variant === 'primary') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };
  return (
    <Button
      variant={variant === 'primary' ? 'default' : variant}
      size={size === 'lg' ? 'default' : 'md'}
      onPress={press}
      isDisabled={disabled || loading}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={style}
    >
      {loading ? (
        <ButtonSpinner color={variant === 'primary' ? color.onAccent : color.textPrimary} />
      ) : (
        <ButtonText>{label}</ButtonText>
      )}
    </Button>
  );
}
