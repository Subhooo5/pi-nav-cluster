# Demo

A 2–3 minute video: pairing, live fuel/battery from the Arduino, navigation with Simulate drive,
and the display dropping out and coming back. Run the checklist first; record only once every row passes.

## Before recording

- Release build installed on the iPhone (GitHub Actions → `ios` → Run workflow → `Release`). It has the JS
  embedded, so the phone does not need the Pi's Wi-Fi or Metro. Check by turning Wi-Fi off on the phone: the app
  still opens past the splash.
- Arduino sketch in `MODE 2` (pots on A0/A1), both pots at mid-travel; fuel pot ready to turn below 15 %.
- `systemctl is-enabled cluster bridge` → `enabled` twice. PipeWire's BLE-MIDI is off (see README → Bluetooth).
- iPhone: Bluetooth on, location "While using", Do Not Disturb on, brightness up, screen recording in Control Center.
- In the app: Vehicle sheet → Developer → **Simulate drive** on. Pick a destination 2–4 km away beforehand, so it
  is in Recent and the drive at 100 km/h has a few turns and lasts under a minute.
- Pi display in frame; phone and cluster both visible or filmed on a second camera.

## End-to-end checklist

| # | Step | Expected |
|---|------|----------|
| 1 | Power-cycle the Pi (cold boot) | Cluster shows the idle gauges with the BLE icon dim; `journalctl -u bridge` shows `advertising VCluster` |
| 2 | Fresh install → open app | Pair screen, `VCluster` row within a few seconds |
| 3 | Bluetooth off on the phone, open Pair | "Bluetooth is off" with Open Settings; turning it on starts the scan |
| 4 | Tap the row | Spinner, light haptic, Map home; pill "Connected"; cluster BLE icon blue |
| 5 | Turn the fuel / battery pots | Vehicle strip and cluster gauges follow within a second |
| 6 | Fuel below 15 % | Strip value amber, one alert with warning haptic; cluster bar/gauge amber. Below 5 %: red |
| 7 | Search "station" | Spinner in the field, then results with distance; offline: "No internet connection…" |
| 8 | Tap a result | Route preview: route fitted, duration / distance / arrive, first maneuver; cluster shows the first arrow |
| 9 | Start (or Simulate drive) | Maneuver banner, ETA bar; cluster nav view with arrow, distance, street, speed, ETA |
| 10 | Turns | Banner and cluster change arrow and street at each maneuver; distance counts down in the same steps |
| 11 | Arrive | Success haptic, "Arrived" with the green arrive mark, Done; cluster shows the arrive mark |
| 12 | Done | Map home; cluster back to idle gauges |
| 13 | Mid-route: Bluetooth off on the phone, 10 s, on | "Display disconnected" alert + warning haptic, pill "Reconnecting…", navigation continues on the phone; cluster idle. After Bluetooth on: alert clears, cluster returns to the current maneuver |
| 14 | Mid-route: unplug the Arduino, 10 s, replug | Bridge logs `serial … closed`; vehicle values hold, "updated N s ago" grows; after replug values update again |
| 15 | Mid-route: `sudo reboot` the Pi | As step 13 while it is down; once the services are up the app reconnects by itself and the cluster resumes nav |
| 16 | No network: airplane mode with Bluetooth on, search | "No internet connection. Search needs the internet." |
| 17 | No network: pick a Recent place | "No internet connection · Retry" in place of the summary; Retry works once back online |
| 18 | No network mid-route, drive off the route | "Can't reroute · no internet connection" until back on the route; guidance continues on the old route |

Log watch while testing: `journalctl -u cluster -u bridge -f`.

## Script (≈ 2:30)

| Time | Shot | Action | Voice-over |
|------|------|--------|------------|
| 0:00 | Cluster + phone, wide | Pi boots to idle gauges | "This is VCluster: a Raspberry Pi instrument cluster driven by an iPhone over Bluetooth." |
| 0:10 | Phone | Open app → Pair → tap `VCluster` | "The first time, the app finds the cluster and pairs in one tap. After that it reconnects by itself." |
| 0:25 | Cluster | BLE icon turns blue | "The cluster shows the link in its top strip." |
| 0:30 | Arduino + cluster | Turn the fuel pot down, then battery pot | "Fuel and battery come from an Arduino. The Pi reads them over USB and streams them to the phone and the cluster." |
| 0:45 | Phone + cluster | Fuel below 15 % → amber alert | "Below 15 percent both screens turn amber; below 5, red." Turn the pot back up. |
| 1:00 | Phone | Search a destination → preview | "Search uses OpenStreetMap; routes come from OSRM. The phone plans the route; the cluster already shows the first turn." |
| 1:15 | Phone | Simulate drive at 100 km/h | "For the demo, Simulate drive moves along the route. Real GPS takes exactly the same path through the app." |
| 1:20 | Cluster close-up | Arrow, distance, street, speed, ETA change | "The cluster gets only what you need at a glance: next turn, distance, street, speed and arrival time." |
| 1:45 | Phone + cluster | Bluetooth off on the phone | "If the link drops, navigation carries on on the phone and the cluster falls back to its gauges…" |
| 1:55 | Phone + cluster | Bluetooth on | "…and when it comes back, the cluster picks up the current turn straight away." |
| 2:10 | Phone + cluster | Arrive → Done | "On arrival both screens confirm, and the cluster returns to idle." |
| 2:20 | Wide | — | "Expo app, Python BLE bridge, LVGL on a bit-banged parallel LCD. Code and setup are in the README." |
