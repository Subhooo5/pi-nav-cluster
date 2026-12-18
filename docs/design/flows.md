# Flows

BLE messages per step follow [docs/contract.md](../contract.md). Screens are named as in [ia.md](ia.md).

## First run

1. Launch → Pair. Ask for Bluetooth permission in context (the system prompt appears when scanning starts).
2. Scan for the `VCluster` service. Found devices appear as rows within about 2 s.
3. Tap a row → connect → the app remembers the device ID → light haptic → Map home. Send `STATE mode=idle`.
4. "Skip for now" → Map home with status pill "Not connected"; the app works with no display.
5. Location permission is asked on Map home ("While using"), with a recenter button that explains it when denied.

## Search → preview → navigate → arrive

1. Map home: tap the search field → sheet expands, keyboard opens. Results are debounced by 300 ms; a spinner shows in the field.
   Offline: "No internet connection. Search needs the internet."
2. Tap a result → Route preview. Route loading: sheet shows the place, and the Start button is in the loading state.
   On error: "Couldn't get a route · Retry" (offline: "No internet connection · Retry") in place of the summary.
3. Preview sends `STATE mode=preview` + NAV for the first maneuver.
4. Start → light haptic → Active navigation. Send `STATE mode=nav`, then NAV whenever `turn`, `street`, rounded `dist`,
   `eta` or `rem` change, and POS at 1 Hz.
5. Off route (> 60 m from the route for 3 fixes) → "Rerouting…" alert (warning), new route, alert clears.
   Reroute fails → "Can't reroute · no internet connection" (or "Couldn't reroute") until back within 60 m of a route.
6. Within 30 m of the destination → arrive: success haptic, banner "Arrived", send `turn=arrive` and `STATE mode=arrived`.
7. Done (or End → confirm) → Map home, send `STATE mode=idle`.

Distance rounding on the banner and NAV: < 100 m to 10 m, < 1 km to 50 m, < 10 km to 0.1 km, otherwise 1 km.

## Display drop / reconnect

1. Link lost → pill turns `danger` "Display disconnected", warning haptic, alert in Active navigation.
   Navigation continues on the phone. The cluster shows its idle view.
2. The app retries the remembered device every 2 s in the background; pill shows "Reconnecting…" (`warning`).
3. Reconnected → pill `accent`, alert clears without haptic, the app resends `STATE` and the latest NAV right away.
4. "Forget display" in the Vehicle sheet stops retries and returns the pill to "Not connected".

## Low fuel

1. VEHICLE notify with `fuel` < 15 → vehicle strip value turns `warning`; on the first crossing per trip, a one-time
   alert "Fuel low · 12 %" with a warning haptic. The cluster turns amber on its own from the same value.
2. `fuel` < 5 → value and alert `danger`; alert repeats once.
3. Alert can be dismissed; it does not cover the maneuver banner. Recovery above 20 % resets it (hysteresis).
