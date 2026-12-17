import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import type { Turn } from '../ble/contract';
import { arrowGeometry, DOT, RING, STROKE } from '../theme/maneuvers';
import { color, type ColorToken } from '../theme/tokens';

const LABEL: Record<Turn, string> = {
  none: '', straight: 'Continue straight', left: 'Turn left', right: 'Turn right', slight_left: 'Keep left',
  slight_right: 'Keep right', sharp_left: 'Sharp left', sharp_right: 'Sharp right', uturn: 'Make a U-turn',
  roundabout: 'Enter the roundabout', arrive: 'Arrive',
};

export const turnLabel = (turn: Turn) => LABEL[turn];

/** Custom maneuver arrow, same geometry as the Pi cluster. */
export function ManeuverArrow({ turn, size, tone = 'textPrimary' }: { turn: Turn; size: number; tone?: ColorToken }) {
  const g = arrowGeometry(turn);
  const c = color[tone];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel={LABEL[turn]}>
      {g.d ? <Path d={g.d} stroke={c} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      {g.head ? <Polygon points={g.head} fill={c} /> : null}
      {g.ring ? (
        <>
          <Circle cx={RING.cx} cy={RING.cy} r={RING.r} stroke={c} strokeWidth={STROKE} fill="none" />
          <Path d={`M${RING.stem[0].join(' ')} L${RING.stem[1].join(' ')}`} stroke={c} strokeWidth={STROKE} strokeLinecap="round" />
        </>
      ) : null}
      {g.dot ? <Circle cx={DOT.cx} cy={DOT.cy} r={DOT.r} fill={c} /> : null}
    </Svg>
  );
}
