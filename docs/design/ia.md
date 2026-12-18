# Information architecture

The phone plans and computes the route; the Pi cluster is the glanceable display. The app has one
stack: the map is always underneath, and everything else is a sheet or banner over it.

```
Pair ──(paired or skipped)──▶ Map home ──(pick destination)──▶ Route preview ──(Start)──▶ Active navigation
                                 │  ▲                              │                         │
                                 │  └──────────(Cancel)────────────┘                         │
                                 │  ▲──────────────────────(End / Arrived → Done)────────────┘
                                 └──(status pill / vehicle strip)──▶ Vehicle & device sheet (from any screen)
```

## Pattern references

Not verified against Mobbin: the Mobbin connector needs a paid plan. These are widely shipped patterns.

| Pattern | Seen in | Used for |
|---|---|---|
| Full-bleed map + resizable bottom sheet holding search | Apple Maps, Google Maps | Map home |
| Route preview: route fitted to map, summary + one big Go button at the bottom | Apple Maps, Google Maps, Waze | Route preview |
| Maneuver banner at top (arrow, big distance, street), trip summary bar at bottom | Apple Maps, Google Maps | Active navigation |
| Device scan list with one-tap connect, "remembered device" auto-reconnect | AirPods / Apple Watch pairing, Garmin Connect | Pair |
| Vehicle status strip (range, battery) on the home screen, details in a sheet | Tesla, Rivian, FordPass | Vehicle strip and sheet |

## Screens

### 1. Pair
Shown on first run and from the Vehicle sheet ("Pair another display").
- Header: title "Connect your display", one-line explanation.
- Body: list of nearby `VCluster` devices (name, signal bars), scanning spinner in the section header.
- Bottom: "Skip for now" (secondary). Tapping a row connects; the row shows a spinner, then the app moves to Map home.
- States: Bluetooth off, permission denied (both with one button: "Open Settings"), scanning with no results after 10 s
  ("Make sure the display is on"), connect failed (row shows "Couldn't connect · Retry").

### 2. Map home
- Map: dark Apple Maps, user location, recenter button (bottom right above the sheet).
- Top left: display status pill (dot + "Connected" / "Reconnecting…" / "Not connected"); taps open the Vehicle sheet.
- Bottom sheet, collapsed (about 30 %): vehicle strip (fuel %, battery V, each with icon), search field, 3 recent places.
- Sheet expanded (on search focus): search field with cancel, results list (name, address, distance).
- Sends `STATE mode=idle`.

### 3. Route preview
- Map fits the route (accent) and alternative (routeAlt).
- Top: back button (48 pt).
- Sheet: destination name (`title2`) and address; summary row: duration, distance, ETA (tabular);
  first maneuver line; primary "Start" (56 pt); secondary "Simulate drive" with speed chips (30 / 60 / 100 km/h).
- Sends `STATE mode=preview`, then a NAV for the first maneuver so the cluster shows it.

### 4. Active navigation
- Maneuver banner (top, `surface`): arrow 64 pt, distance (`display`), street (`headline`); next-next maneuver
  as a thin row under it when it is < 200 m away.
- Map follows position and heading, route accent, travelled part routeAlt.
- Alerts under the banner (one at a time, priority: display lost > low fuel > rerouting).
- Bottom bar: ETA (`title1`), remaining time and distance (`callout`), "End" (danger text, 48 pt, confirm in an alert).
- Arrival: banner turns to arrive arrow (`success`) + "Arrived", bottom bar shows "Done".
- Sends `STATE mode=nav` / `mode=arrived`, NAV on change, POS at 1 Hz.

### 5. Vehicle & device sheet
Opened from the status pill or the vehicle strip; a medium-height sheet over any screen.
- Device: name, status (dot + text), last seen; actions "Reconnect" (when disconnected), "Forget display" (danger).
- Vehicle: FUEL gauge bar with %, BATTERY value in V, "Updated 2 s ago".
- Developer: "Simulate drive" toggle (on by default in dev builds, off in release); speed is picked in Route preview.
