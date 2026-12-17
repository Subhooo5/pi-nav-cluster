import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLng } from '../nav/geo';
import { Navigator, progressOf, type Fix, type NavState } from '../nav/navigator';
import { fetchRoutes, type Route } from '../nav/route';
import type { Place } from '../nav/search';
import { navFields, type ClusterSender } from '../nav/sender';
import { DriveSimulator } from '../nav/simulate';

export type TripPhase = 'home' | 'preview' | 'nav';
export type Preview = { place: Place; routes: Route[] | null; error: string | null };

const SIM_TICK_MS = 1000;
const bestRoute = async (from: LatLng, to: LatLng) => (await fetchRoutes(from, to))[0];

/** Preview → navigate → arrive. Real and simulated fixes take the same path: Navigator → sender. */
export function useTrip(sender: ClusterSender, gpsFix: Fix | null) {
  const [phase, setPhase] = useState<TripPhase>('home');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [nav, setNav] = useState<NavState | null>(null);
  const [simKmh, setSimKmh] = useState<number | null>(null);
  const navigator = useRef<Navigator | null>(null);
  const simulator = useRef<DriveSimulator | null>(null);
  const lastPhase = useRef<NavState['phase'] | null>(null);
  const gps = useRef(gpsFix);
  gps.current = gpsFix;

  useEffect(() => {
    sender.state(phase === 'home' ? 'idle' : phase === 'preview' ? 'preview' : nav?.phase === 'arrived' ? 'arrived' : 'nav');
  }, [sender, phase, nav?.phase]);

  const showPreview = useCallback(
    async (place: Place) => {
      setPhase('preview');
      setPreview({ place, routes: null, error: null });
      const from = gps.current;
      if (!from) return setPreview({ place, routes: null, error: 'Location unavailable' });
      try {
        const routes = await fetchRoutes(from.location, place.location);
        setPreview((p) => (p?.place.id === place.id ? { place, routes, error: null } : p));
        sender.nav(navFields(progressOf(routes[0], from))); // cluster shows the first maneuver
      } catch {
        setPreview((p) => (p?.place.id === place.id ? { place, routes: null, error: "Couldn't get a route" } : p));
      }
    },
    [sender],
  );

  const onFix = useCallback(
    (fix: Fix) => {
      navigator.current?.onFix(fix);
      sender.pos(fix);
    },
    [sender],
  );

  const start = useCallback(
    (simulateKmh: number | null) => {
      const route = preview?.routes?.[0];
      if (!preview || !route) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      lastPhase.current = null;
      navigator.current = new Navigator(route, preview.place.location, bestRoute, (s) => {
        if (s.phase === 'arrived' && lastPhase.current !== 'arrived') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        lastPhase.current = s.phase;
        setNav(s);
        sender.nav(navFields(s.progress, s.phase === 'arrived'));
      });
      simulator.current = simulateKmh ? new DriveSimulator(route.geometry, route.cum, simulateKmh) : null;
      setSimKmh(simulateKmh);
      setPhase('nav');
      const first = simulator.current?.tick(0, Date.now()) ?? gps.current;
      if (first) onFix(first);
    },
    [preview, sender, onFix],
  );

  const end = useCallback(() => {
    navigator.current = null;
    simulator.current = null;
    setSimKmh(null);
    setNav(null);
    setPreview(null);
    setPhase('home');
  }, []);

  const setSimSpeed = useCallback((kmh: number) => {
    if (simulator.current) simulator.current.speedKmh = kmh;
    setSimKmh(kmh);
  }, []);

  // Real GPS drives navigation unless simulating
  useEffect(() => {
    if (phase === 'nav' && !simulator.current && gpsFix) onFix(gpsFix);
  }, [phase, gpsFix, onFix]);

  useEffect(() => {
    if (phase !== 'nav' || simKmh === null) return;
    const id = setInterval(() => {
      const sim = simulator.current;
      if (sim && !sim.done) onFix(sim.tick(SIM_TICK_MS / 1000, Date.now()));
    }, SIM_TICK_MS);
    return () => clearInterval(id);
  }, [phase, simKmh, onFix]);

  return { phase, preview, nav, simKmh, showPreview, cancelPreview: end, start, end, setSimSpeed };
}

export type Trip = ReturnType<typeof useTrip>;
