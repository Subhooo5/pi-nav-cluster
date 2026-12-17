import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import type { Fix } from '../nav/navigator';

export type LocationPermission = 'pending' | 'granted' | 'denied';

const toFix = ({ coords, timestamp }: Location.LocationObject): Fix => ({
  location: { latitude: coords.latitude, longitude: coords.longitude },
  speed: coords.speed ?? -1,
  heading: coords.heading ?? -1,
  accuracy: coords.accuracy ?? 100,
  time: timestamp,
});

/** Foreground GPS fixes, ~1 Hz. */
export function useLocation() {
  const [fix, setFix] = useState<Fix | null>(null);
  const [permission, setPermission] = useState<LocationPermission>('pending');

  useEffect(() => {
    let sub: Location.LocationSubscription | undefined;
    let cancelled = false;
    (async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      setPermission(granted ? 'granted' : 'denied');
      if (!granted) return;
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
        (loc) => setFix(toFix(loc)),
      );
      if (cancelled) sub.remove();
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  return { fix, permission };
}
