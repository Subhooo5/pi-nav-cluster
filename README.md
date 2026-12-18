<h1 align="center">VCluster</h1>

<p align="center">
  <em>An iPhone navigation app driving a Raspberry Pi instrument cluster over Bluetooth LE</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/iOS-app-000000?logo=apple&logoColor=white" alt="iOS">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black" alt="React Native 0.88">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Raspberry%20Pi-4-A22846?logo=raspberrypi&logoColor=white" alt="Raspberry Pi 4">
  <img src="https://img.shields.io/badge/Python-bluezero-3776AB?logo=python&logoColor=white" alt="Python bluezero">
  <img src="https://img.shields.io/badge/C-LVGL%209.2-A8B9CC?logo=c&logoColor=black" alt="C LVGL 9.2">
  <img src="https://img.shields.io/badge/Arduino-UNO-00878F?logo=arduino&logoColor=white" alt="Arduino UNO">
  <img src="https://img.shields.io/badge/Bluetooth-LE-0082FC?logo=bluetooth&logoColor=white" alt="Bluetooth LE">
  <img src="https://img.shields.io/badge/OpenStreetMap-OSRM-7EBC6F?logo=openstreetmap&logoColor=white" alt="OpenStreetMap OSRM">
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

---

The phone searches, routes and guides; the Pi is a glanceable 3.5" cluster showing the next turn, distance,
street, speed, ETA, and live fuel and battery values from an Arduino.

## Features

| Module | Description | Status |
|--------|-------------|--------|
| **Pairing** | One-tap pairing with the `VCluster` display, remembered device, auto-reconnect every 2 s | ✅ |
| **Search** | OpenStreetMap Nominatim, biased around your position, debounced, recent places | ✅ |
| **Routing** | OSRM driving routes with alternatives, two servers with fallback, rerouting when off route | ✅ |
| **Guidance** | Maneuver banner, ETA / remaining time and distance, arrival detection, haptics | ✅ |
| **Cluster** | LVGL 9.2 on a bit-banged 8-bit parallel ILI9488: nav view and idle gauges | ✅ |
| **Vehicle data** | Fuel and battery from an Arduino UNO, on the phone and the cluster, low-fuel alerts | ✅ |
| **Simulate drive** | Drives the route at 30 / 60 / 100 km/h through the same pipeline as GPS | ✅ |
| **Resilience** | Survives BLE drops, Pi reboots and Arduino unplugs; clear offline errors | ✅ |
| **Release build** | Unsigned `.ipa` from GitHub Actions with the JS bundle embedded | ✅ |

## Required Hardware

### Essential
- Raspberry Pi 4 with Raspberry Pi OS (Bluetooth LE built in)
- 3.5" 480×320 ILI9488 or ILI9486 LCD, 8-bit parallel
- iPhone (iOS app built by the workflow, installed by sideloading)
- microSD card, 5V 3A power supply

### Vehicle Data

| Component | Suggested Model | Notes |
|-----------|-----------------|-------|
| Microcontroller | Arduino UNO | USB to the Pi (`/dev/ttyACM*`), 115200 baud |
| Fuel input | 10 kΩ potentiometer | A0, mapped to 0–100 % |
| Battery input | 10 kΩ potentiometer | A1, mapped to 10.0–15.0 V |

> The sketch also has `MODE 1`, a simulated sweep, so the Arduino works with nothing wired to it.

## Installation

**Prerequisite:** Raspberry Pi OS (64-bit) with the repo cloned to `/home/subho-2026/pi-nav-cluster`
(the systemd units use this path and user; edit them if yours differ).

### Raspberry Pi

```bash
cd ~/pi-nav-cluster

# 1. LCD driver test (SPI must stay disabled: GPIO 7–11 are data lines)
make -C pi/lcd && pi/lcd/lcd_test

# 2. Cluster: fetches LVGL v9.2.2 and builds ./cluster
pi/cluster/setup.sh
pi/cluster/cluster demo               # animated test data, Ctrl-C to stop

# 3. BLE bridge
sudo apt install python3-dbus python3-gi bluez
python3 -m venv --system-site-packages .venv
.venv/bin/pip install -r pi/bridge/requirements.txt
sudo usermod -a -G dialout,gpio $USER
```

### Bluetooth

PipeWire's BLE-MIDI GATT server requires encryption, which makes iPhones pair with the Pi at the OS level.
Turn it off:

```bash
mkdir -p ~/.config/wireplumber/wireplumber.conf.d
cp pi/bridge/wireplumber-no-ble-midi.conf ~/.config/wireplumber/wireplumber.conf.d/
systemctl --user restart wireplumber
```

### Arduino

```bash
arduino-cli core install arduino:avr
sudo systemctl stop bridge            # frees the serial port
arduino-cli compile --fqbn arduino:avr:uno arduino/vcluster_sensors
arduino-cli upload -p /dev/ttyACM0 --fqbn arduino:avr:uno arduino/vcluster_sensors
```

Set `MODE` at the top of the sketch: `1` simulated sweep, `2` potentiometers on A0/A1.

### iPhone app

GitHub → **Actions** → **ios** → **Run workflow** → `Release`. Download the `vcluster-Release` artifact and install
the `.ipa` with your sideloading tool (it re-signs with your Apple ID).

- **Release** embeds the JS bundle: runs anywhere, no Metro, no Pi Wi-Fi needed. Use this for the demo.
- **Debug** is a development build: it loads JS from Metro (`cd app && npm ci && npm start`) on the same network.

Local checks (no Mac needed):

```bash
cd app
npm ci
npm run typecheck && npm test
```

## Autostart

Both services start at boot and restart on failure; the bridge keeps retrying until the Bluetooth adapter is up.

```bash
sudo cp pi/systemd/*.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now cluster bridge
```

`cluster.service` runs as root (`/dev/gpiomem`); `bridge.service` runs as the repo user (`dialout` for the Arduino).
After rebuilding `cluster` or editing `bridge.py`: `sudo systemctl restart cluster bridge`.

## Bench Wiring

```
┌─────────────────────┐   USB (power + serial)   ┌──────────────────────┐
│   Raspberry Pi 4    │──────────────────────────│     Arduino UNO      │
│                     │   "batt=12.4;fuel=63\n"  │                      │
│  GPIO 4..11  D0..D7 │                          │  A0 ◄── fuel pot     │
│  GPIO 12     WR     │                          │  A1 ◄── battery pot  │
│  GPIO 13     RS     │                          │  5V / GND ── pots    │
│  GPIO 16     CS     │                          └──────────────────────┘
│  GPIO 17     RST    │
│  3V3 ─────── RD     │
└──────────┬──────────┘
           │ 8-bit parallel
           ▼
   ILI9488 3.5" LCD
   480×320 landscape
```

| Signal | GPIO |
|--------|------|
| D0..D7 | 4..11 |
| WR | 12 |
| RS (D/C) | 13 |
| CS | 16 |
| RST | 17 |
| RD | tied high |

## Project Structure

```
pi-nav-cluster/
├── README.md                       # This file
├── LICENSE.md                      # MIT license
├── CLAUDE.md                       # Layout and conventions
│
├── .github/workflows/
│   └── ios.yml                     # Unsigned .ipa (Debug or Release, JS embedded in Release)
│
├── docs/
│   ├── contract.md                 # BLE GATT contract (source of truth)
│   ├── demo.md                     # End-to-end checklist and video script
│   └── design/
│       ├── system.md               # Tokens: color, type, spacing, arrows (app + cluster)
│       ├── ia.md                   # Screens and navigation
│       └── flows.md                # Pairing, navigation, reconnect, low fuel
│
├── app/                            # Expo (TypeScript) iOS app
│   ├── App.tsx                     # Root: map underneath, one sheet or overlay on top
│   ├── app.json                    # Name, icon, splash, permissions
│   ├── assets/                     # App icon and splash
│   └── src/
│       ├── ble/                    # All BLE code: BleClient, contract, payload
│       ├── nav/                    # search, route, navigator, sender, simulate, format, geo
│       ├── state/                  # useDisplay, useTrip, useLocation, storage, fuelAlert
│       ├── screens/                # Pair, Map home, Preview, Nav overlay, Vehicle sheet, MapLayer
│       ├── components/             # Sheet, Row, ActionButton, ManeuverArrow, StatusPill, …
│       └── theme/                  # tokens.ts, maneuvers.ts (shared arrow geometry)
│
├── pi/
│   ├── bridge/
│   │   ├── bridge.py               # BLE peripheral: GATT ⇄ Arduino serial ⇄ cluster socket
│   │   └── wireplumber-no-ble-midi.conf  # Stops iPhones pairing via BLE-MIDI
│   ├── cluster/                    # LVGL 9.2 display app (C)
│   │   ├── main.c                  # LCD flush, /tmp/cluster.sock loop
│   │   ├── ui.c                    # Top strip, nav view, idle gauges
│   │   ├── arrow.c                 # Maneuver arrows (reference implementation)
│   │   ├── demo.c                  # `cluster demo` test data
│   │   └── theme.h                 # Tokens from docs/design/system.md
│   ├── lcd/                        # 8-bit parallel ILI9488/9486 driver via /dev/gpiomem
│   │   └── lcd_test.c              # Color bars / orientation test
│   └── systemd/                    # cluster.service, bridge.service
│
└── arduino/
    └── vcluster_sensors/           # UNO sketch: batt + fuel at 5 Hz
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  iPhone — VCluster (Expo)                   │
│                  Apple Maps (react-native-maps)             │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              app/src/screens + components           │    │
│  │    Pair · Map home · Preview · Navigation · Vehicle │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌──────────────────────── app/src/ ───────────────────────┐│
│  │  nav     search  route  navigator  sender  simulate     ││
│  │  state   useDisplay  useTrip  useLocation               ││
│  │  ble     BleClient  contract  payload                   ││
│  └─┬──────────┬──────────┬────────────────────┬────────────┘│
└────┼──────────┼──────────┼────────────────────┼─────────────┘
     ▼          ▼          ▼                    │ BLE GATT "VCluster"
 Apple Maps Nominatim    OSRM                   │ NAV · POS · STATE  ↓
  (tiles)   (search)   (routing)                │ VEHICLE notify     ↑
                                                │
┌───────────────────────────────────────────────▼─────────────┐
│          Raspberry Pi 4 — pi/bridge/bridge.py (bluezero)    │
│                                                             │
│  ┌─────────────────── GATT service 7a6f0001 ───────────────┐│
│  │  NAV (write)  VEHICLE (read, notify)  POS  STATE        ││
│  └──────┬──────────────────────────────────────▲───────────┘│
└─────────┼──────────────────────────────────────┼────────────┘
          ▼ /tmp/cluster.sock                    │ USB serial 115200
┌─────────────────────────────┐        ┌─────────┴───────────┐
│  pi/cluster (LVGL 9.2, C)   │        │  Arduino UNO        │
│  pi/lcd  /dev/gpiomem       │        │  A0 fuel  A1 batt   │
└─────────────┬───────────────┘        └─────────────────────┘
              ▼
      ILI9488 3.5" LCD
      480×320, 8-bit parallel
```

Payloads are UTF-8 `key=value;…`, at most 180 bytes. The full contract is in [docs/contract.md](docs/contract.md).

| Characteristic | Direction | Keys |
|----------------|-----------|------|
| NAV | phone → Pi | `turn`, `dist`, `street`, `eta`, `rem` |
| VEHICLE | Pi → phone | `fuel`, `batt` |
| POS | phone → Pi, 1 Hz | `lat`, `lon`, `spd`, `hdg`, `acc` |
| STATE | phone → Pi | `mode=idle\|preview\|nav\|arrived` |

## Testing

### Quick Test

```bash
pi/cluster/cluster demo                         # every arrow and gauge, no bridge needed
.venv/bin/python pi/bridge/bridge.py --fake     # random VEHICLE values, no Arduino needed
cd app && npm test                              # geo, routing, navigator, sender, search, tokens
```

Send a datagram to the cluster by hand:

```bash
python3 -c 'import socket; socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM).sendto(b"mode=nav;turn=left;dist=250;street=Test", "/tmp/cluster.sock")'
```

### End-to-end

The full checklist (cold boot, pairing, navigation, BLE drop, Arduino unplug, Pi reboot, no network) and the demo
video script are in [docs/demo.md](docs/demo.md).

### Troubleshooting
- **Phone shows a system pairing prompt**: BLE-MIDI is still on; see [Bluetooth](#bluetooth).
- **No vehicle data**: `journalctl -u bridge -f` should show `serial /dev/ttyACM0 open`; check the `dialout` group.
- **Cluster colors or orientation wrong**: run `pi/lcd/lcd_test` and adjust `madctl` (see [pi/lcd/README.md](pi/lcd/README.md)).
- **App stuck on "Reconnecting…"**: `systemctl status bridge`; Vehicle sheet → Forget display, then pair again.

## License

This project is under the MIT license. See the [LICENSE.md](LICENSE.md) file for details.

---

## Acknowledgments

- [OpenStreetMap](https://www.openstreetmap.org/copyright) — Map data © OpenStreetMap contributors, searched via [Nominatim](https://nominatim.org/)
- [OSRM](https://project-osrm.org/) — Open Source Routing Machine
- [LVGL](https://lvgl.io/) — Embedded graphics library for the cluster
- [Expo](https://expo.dev/) — React Native framework for the iOS app
- [bluezero](https://github.com/ukBaz/python-bluezero) — BLE peripheral library for the Pi bridge
