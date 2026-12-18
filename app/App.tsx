import '@/global.css';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { RoundButton } from './src/components/RoundButton';
import { StatusPill } from './src/components/StatusPill';
import type { Place } from './src/nav/search';
import { HomeSheet } from './src/screens/HomeSheet';
import { MapLayer, type MapLayerHandle } from './src/screens/MapLayer';
import { NavOverlay } from './src/screens/NavOverlay';
import { PairScreen } from './src/screens/PairScreen';
import { PreviewSheet } from './src/screens/PreviewSheet';
import { VehicleSheet } from './src/screens/VehicleSheet';
import { dismissFuelAlert, initialFuelAlert, nextFuelAlert } from './src/state/fuelAlert';
import { storage } from './src/state/storage';
import { useDisplay } from './src/state/useDisplay';
import { useLocation } from './src/state/useLocation';
import { useTrip } from './src/state/useTrip';
import { color, space } from './src/theme/tokens';

export default function App() {
  return (
    <SafeAreaProvider>
      <GluestackUIProvider mode="dark">
        <Main />
      </GluestackUIProvider>
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const display = useDisplay();
  const location = useLocation();
  const trip = useTrip(display.sender, location.fix);
  const map = useRef<MapLayerHandle>(null);

  const [skipped, setSkipped] = useState<boolean>();
  const [pairing, setPairing] = useState(false);
  const [recents, setRecents] = useState<Place[]>([]);
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [devTools, setDevTools] = useState(__DEV__);
  const [sheetHeight, setSheetHeight] = useState(320);
  const [navTop, setNavTop] = useState(0);
  const [fuelAlert, setFuelAlert] = useState(initialFuelAlert);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    storage.getSkipped().then(setSkipped);
    storage.getRecents().then(setRecents);
  }, []);

  // Low fuel: one alert per crossing, warning haptic
  const fuel = display.vehicle?.fuel;
  useEffect(() => {
    if (fuel === undefined) return;
    setFuelAlert((prev) => {
      const next = nextFuelAlert(prev, fuel);
      if (next.shown !== 'ok' && next.shown !== prev.shown) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return next;
    });
  }, [fuel]);
  useEffect(() => {
    if (trip.phase === 'nav') setFuelAlert(initialFuelAlert); // once per trip
  }, [trip.phase]);

  // "Updated N s ago" in the vehicle sheet
  useEffect(() => {
    if (!vehicleOpen) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [vehicleOpen]);

  if (display.deviceId === undefined || skipped === undefined) return <View style={styles.screen} />;

  if (pairing || (!display.deviceId && !skipped)) {
    const skip = () => {
      storage.setSkipped();
      setSkipped(true);
      setPairing(false);
    };
    return <PairScreen display={display} onDone={() => setPairing(false)} onSkip={skip} />;
  }

  const pick = (p: Place) => {
    storage.addRecent(p).then(setRecents);
    trip.showPreview(p);
  };

  const recenter = () => {
    if (location.permission === 'granted') return map.current?.recenter();
    Alert.alert('Location is off', 'Allow location access to see where you are and to navigate.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => Linking.openSettings() },
    ]);
  };

  const top = insets.top + space[2];
  const padding =
    trip.phase === 'nav' ? { top: navTop, bottom: 120 } : { top: top + 48, bottom: sheetHeight };

  return (
    <View style={styles.screen}>
      <MapLayer
        ref={map}
        fix={location.fix}
        routes={trip.preview?.routes ?? null}
        nav={trip.nav}
        simulated={trip.simKmh !== null}
        destination={trip.preview?.place.location ?? null}
        padding={padding}
      />

      {trip.phase === 'home' ? (
        <>
          <View style={[styles.topLeft, { top }]}>
            <StatusPill status={display.status} onPress={() => setVehicleOpen(true)} />
          </View>
          <RoundButton icon="location.fill" label="Show my location" tone="accent" onPress={recenter} style={[styles.recenter, { bottom: sheetHeight + space[4] }]} />
          <HomeSheet
            vehicle={display.vehicle}
            recents={recents}
            here={location.fix?.location ?? null}
            onPick={pick}
            onVehicle={() => setVehicleOpen(true)}
            onLayout={setSheetHeight}
          />
        </>
      ) : null}

      {trip.phase === 'preview' && trip.preview ? (
        <>
          <RoundButton icon="chevron.left" label="Back" onPress={trip.cancelPreview} style={[styles.topLeft, { top }]} />
          <PreviewSheet
            preview={trip.preview}
            devTools={devTools}
            onStart={trip.start}
            onRetry={() => trip.preview && trip.showPreview(trip.preview.place)}
            onLayout={setSheetHeight}
          />
        </>
      ) : null}

      {trip.phase === 'nav' && trip.nav ? (
        <NavOverlay
          nav={trip.nav}
          displayLost={display.status === 'reconnecting'}
          rerouteError={trip.rerouteError}
          fuelAlert={fuel !== undefined ? { level: fuelAlert.shown, fuel, dismiss: () => setFuelAlert(dismissFuelAlert) } : null}
          simKmh={trip.simKmh}
          onSimSpeed={trip.setSimSpeed}
          onEnd={trip.end}
          onLayout={(t) => setNavTop(t)}
        />
      ) : null}

      <VehicleSheet
        visible={vehicleOpen}
        display={display}
        devTools={devTools}
        onDevTools={setDevTools}
        onPair={() => {
          setVehicleOpen(false);
          setPairing(true);
        }}
        onClose={() => setVehicleOpen(false)}
        now={now}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  topLeft: { position: 'absolute', left: space[4] },
  recenter: { position: 'absolute', right: space[4] },
});
