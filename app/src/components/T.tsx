import { Text, type TextProps } from 'react-native';
import { color, type ColorToken, type TypeToken, type as typeScale } from '../theme/tokens';

type Props = TextProps & { variant?: TypeToken; tone?: ColorToken; tabular?: boolean };

/** Text in the design type scale. `tabular` for any number that changes. */
export function T({ variant = 'body', tone = 'textPrimary', tabular, style, ...rest }: Props) {
  return (
    <Text
      style={[typeScale[variant], { color: color[tone] }, tabular && { fontVariant: ['tabular-nums'] }, style]}
      {...rest}
    />
  );
}
