import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '../components/ActionButton';
import { AlertBanner } from '../components/AlertBanner';
import { ManeuverArrow, turnLabel } from '../components/ManeuverArrow';
import { T } from '../components/T';
import { clock, duration, roundDistance } from '../nav/format';
import type { NavState } from '../nav/navigator';
import { SIM_SPEEDS_KMH } from '../nav/simulate';
import type { FuelLevel } from '../state/fuelAlert';
import { color, radius, space } from '../theme/tokens';

const THEN_WITHIN_M = 200;

type Props = {
  nav: NavState;
  displayLost: boolean;
  rerouteError: string | null;
  fuelAlert: { level: FuelLevel; fuel: number; dismiss: () => void } | null;
  simKmh: number | null;
  onSimSpeed: (kmh: number) => void;
  onEnd: () => void;
  onLayout: (top: number, bottom: number) => void;
};

/** Active navigation: maneuver banner, one alert, trip bar. */
export function NavOverlay({ nav, displayLost, rerouteError, fuelAlert, simKmh, onSimSpeed, onEnd, onLayout }: Props) {
  const insets = useSafeAreaInsets();
  const { progress, route, phase } = nav;
  const arrived = phase === 'arrived';
  const d = roundDistance(progress.toNext);
  const after = route.steps[progress.nextIndex + 1];
  const showThen = !arrived && after && after.along - progress.next.along < THEN_WITHIN_M;
  const remaining = roundDistance(progress.remaining);

  const confirmEnd = () =>
    Alert.alert('End navigation?', undefined, [
      { text: 'Keep going', style: 'cancel' },
      { text: 'End', style: 'destructive', onPress: onEnd },
    ]);

  const alert = displayLost
    ? <AlertBanner tone="danger" text="Display disconnected" />
    : fuelAlert && fuelAlert.level !== 'ok'
      ? <AlertBanner tone={fuelAlert.level} text={`Fuel low · ${Math.round(fuelAlert.fuel)} %`} onDismiss={fuelAlert.dismiss} />
      : rerouteError
        ? <AlertBanner tone="warning" text={rerouteError} />
        : phase === 'rerouting'
          ? <AlertBanner tone="warning" text="Rerouting…" />
          : null;

  return (
    <>
      <View style={[styles.top, { top: insets.top + space[1] }]} onLayout={(e) => onLayout(e.nativeEvent.layout.y + e.nativeEvent.layout.height, 0)}>
        <View
          style={styles.banner}
          accessible
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          accessibilityLabel={arrived ? `Arrived at ${progress.next.street}` : `In ${d.text} ${d.unit === 'm' ? 'meters' : 'kilometers'}, ${turnLabel(progress.next.turn)}${progress.next.street ? ` onto ${progress.next.street}` : ''}`}
        >
          <View style={styles.main}>
            <ManeuverArrow turn={arrived ? 'arrive' : progress.next.turn} size={64} tone={arrived ? 'success' : 'textPrimary'} />
            <View style={styles.grow}>
              {arrived ? (
                <T variant="title1" maxFontSizeMultiplier={1}>Arrived</T>
              ) : (
                <View style={styles.distance}>
                  <T variant="display" tabular maxFontSizeMultiplier={1}>{d.text}</T>
                  <T variant="headline" tone="textSecondary" maxFontSizeMultiplier={1}>{d.unit}</T>
                </View>
              )}
              <T variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.2}>{progress.next.street}</T>
            </View>
          </View>
          {showThen ? (
            <View style={styles.then}>
              <T variant="caption" tone="textSecondary">Then</T>
              <ManeuverArrow turn={after.turn} size={20} />
              <T variant="callout" numberOfLines={1} style={styles.grow}>{after.street}</T>
            </View>
          ) : null}
        </View>
        {alert}
      </View>

      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space[4]) }]}>
        <View style={styles.grow} accessible accessibilityLabel={`Arrive at ${clock(progress.eta)}, ${duration(progress.remainingTime)}, ${remaining.text} ${remaining.unit} left`}>
          <T variant="title1" tabular>{clock(progress.eta)}</T>
          <T variant="callout" tone="textSecondary" tabular>{duration(progress.remainingTime)} · {remaining.text} {remaining.unit}</T>
        </View>
        {simKmh !== null && !arrived ? (
          <Pressable
            onPress={() => onSimSpeed(SIM_SPEEDS_KMH[(SIM_SPEEDS_KMH.indexOf(simKmh as never) + 1) % SIM_SPEEDS_KMH.length])}
            accessibilityRole="button"
            accessibilityLabel={`Simulated speed ${simKmh} kilometres per hour. Change`}
            style={styles.sim}
          >
            <T variant="label" tone="textSecondary">Sim</T>
            <T variant="bodyStrong" tone="accent" tabular>{simKmh}</T>
          </Pressable>
        ) : null}
        {arrived ? (
          <ActionButton label="Done" onPress={onEnd} style={styles.done} />
        ) : (
          <ActionButton label="End" variant="destructive" onPress={confirmEnd} style={styles.end} accessibilityLabel="End navigation" />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: space[4], right: space[4], gap: space[2] },
  banner: { backgroundColor: color.surface, borderRadius: radius.lg, overflow: 'hidden' },
  main: { flexDirection: 'row', alignItems: 'center', gap: space[4], paddingHorizontal: space[4], paddingTop: space[4], paddingBottom: space[3] },
  distance: { flexDirection: 'row', alignItems: 'baseline', gap: space[2] },
  then: {
    flexDirection: 'row', alignItems: 'center', gap: space[2], paddingHorizontal: space[4], paddingVertical: space[2],
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline,
  },
  grow: { flex: 1 },
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: space[3],
    backgroundColor: color.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: space[4], paddingTop: space[4],
  },
  sim: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  end: { width: 96 },
  done: { width: 120 },
});
