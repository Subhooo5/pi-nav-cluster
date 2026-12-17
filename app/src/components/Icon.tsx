import { SymbolView, type SFSymbol } from 'expo-symbols';
import { color, type ColorToken } from '../theme/tokens';

/** SF Symbol, decorative (the surrounding control carries the accessibility label). */
export function Icon({ name, tone = 'textPrimary', size = 20 }: { name: SFSymbol; tone?: ColorToken; size?: number }) {
  return (
    <SymbolView
      name={name}
      tintColor={color[tone]}
      size={size}
      weight="semibold"
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
