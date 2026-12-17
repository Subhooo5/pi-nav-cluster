# vcluster

## Layout
- `pi/` — Raspberry Pi side
  - `pi/bridge/`: BLE GATT peripheral (Python 3 + bluezero), reads Arduino serial, feeds `/tmp/cluster.sock`
  - `pi/lcd/`: C driver for 8-bit parallel ILI9488/9486 via `/dev/gpiomem`
  - `pi/cluster/`: LVGL 9.2 display app (C), listens on `/tmp/cluster.sock`
  - `pi/systemd/`: service units
- `arduino/vcluster_sensors/` — UNO sketch, prints `batt=..;fuel=..` at 5 Hz
- `app/` — Expo (TypeScript) iOS app; all BLE code lives in `app/src/ble/`, no UI logic there
- `docs/` — specs (`docs/contract.md` is the source of truth for BLE)
- `.github/workflows/` — CI (`ios.yml` builds an unsigned .ipa)

## BLE contract (summary of docs/contract.md)
- Local name `VCluster`, service `7a6f0001-5c3b-4b7e-9e2a-1c0ffee00000`
- Payloads: UTF-8 `key=value;...`, max 180 bytes
- `…0002` NAV — write — `turn,dist,street,eta,rem`
- `…0003` VEHICLE — read+notify — `fuel,batt`
- `…0004` POS — write-without-response — `lat,lon,spd,hdg,acc`
- `…0005` STATE — write — `mode=idle|preview|nav|arrived`
- `turn`: none|straight|left|right|slight_left|slight_right|sharp_left|sharp_right|uturn|roundabout|arrive
- Any contract change must update `docs/contract.md`, `pi/bridge/bridge.py` and `app/src/ble/contract.ts` together.

## Code style
Clean, minimal, only what the current scope needs. Comments only as short markers on critical code.
