import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { splitAt, type LatLng } from '../nav/geo';
import type { Fix, NavState } from '../nav/navigator';
import type { Route } from '../nav/route';
import { color } from '../theme/tokens';

export type MapLayerHandle = { recenter: () => void };

type Props = {
  fix: Fix | null; // GPS
  routes: Route[] | null; // preview: best first
  nav: NavState | null;
  simulated: boolean; // draw our own puck at nav.fix instead of the GPS dot
  destination: LatLng | null;
  padding: { top: number; bottom: number };
};

const NAV_CAMERA = { pitch: 45, altitude: 700 };
const HOME_ALTITUDE = 2000;

/** Dark Apple Maps under every screen. */
export const MapLayer = forwardRef<MapLayerHandle, Props>(function MapLayer({ fix, routes, nav, simulated, destination, padding }, ref) {
  const map = useRef<MapView>(null);
  const centered = useRef(false);

  const recenter = () => {
    if (fix) map.current?.animateCamera({ center: fix.location, heading: 0, pitch: 0, altitude: HOME_ALTITUDE });
  };
  useImperativeHandle(ref, () => ({ recenter }));

  // First fix: center once
  useEffect(() => {
    if (fix && !centered.current && !nav) {
      centered.current = true;
      recenter();
    }
  });

  // Preview: fit the route
  useEffect(() => {
    if (routes?.[0] && !nav) map.current?.fitToCoordinates(routes[0].geometry, { animated: true });
  }, [routes, nav]);

  // Navigation: follow position and heading
  const navFix = nav?.fix;
  useEffect(() => {
    if (!navFix) return;
    const heading = navFix.heading >= 0 ? navFix.heading : 0;
    map.current?.animateCamera({ center: navFix.location, heading, ...NAV_CAMERA });
  }, [navFix]);

  const [travelled, remaining] = nav ? splitAt(nav.route.geometry, nav.route.cum, nav.progress.along) : [null, null];

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      userInterfaceStyle="dark"
      showsUserLocation={!simulated}
      showsCompass={false}
      pitchEnabled
      mapPadding={{ top: padding.top, bottom: padding.bottom, left: 16, right: 16 }}
      accessibilityLabel="Map"
    >
      {!nav && routes?.slice(1).map((r, i) => (
        <Polyline key={i} coordinates={r.geometry} strokeColor={color.routeAlt} strokeWidth={6} />
      ))}
      {!nav && routes?.[0] ? <Polyline coordinates={routes[0].geometry} strokeColor={color.accent} strokeWidth={8} /> : null}
      {travelled ? <Polyline coordinates={travelled} strokeColor={color.routeAlt} strokeWidth={10} /> : null}
      {remaining ? <Polyline coordinates={remaining} strokeColor={color.accent} strokeWidth={10} /> : null}
      {destination ? <Marker coordinate={destination} pinColor={color.accent} accessibilityLabel="Destination" /> : null}
      {simulated && navFix ? (
        <Marker coordinate={navFix.location} anchor={{ x: 0.5, y: 0.5 }} accessibilityLabel="Simulated position">
          <View style={styles.puck} />
        </Marker>
      ) : null}
    </MapView>
  );
});

const styles = StyleSheet.create({
  puck: { width: 18, height: 18, borderRadius: 9, backgroundColor: color.accent, borderWidth: 3, borderColor: color.textPrimary },
});
