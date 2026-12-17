# BLE GATT contract

Peripheral: Raspberry Pi (`pi/bridge`). Central: phone app (`app/`).

- Local name: `VCluster`
- Service: `7a6f0001-5c3b-4b7e-9e2a-1c0ffee00000`
- Payloads: UTF-8 `key=value;key=value;...`, max 180 bytes

| UUID | Name | Properties | Keys |
|---|---|---|---|
| `7a6f0002-5c3b-4b7e-9e2a-1c0ffee00000` | NAV | write | `turn`, `dist`, `street`, `eta`, `rem` |
| `7a6f0003-5c3b-4b7e-9e2a-1c0ffee00000` | VEHICLE | read, notify | `fuel`, `batt` |
| `7a6f0004-5c3b-4b7e-9e2a-1c0ffee00000` | POS | write-without-response | `lat`, `lon`, `spd`, `hdg`, `acc` |
| `7a6f0005-5c3b-4b7e-9e2a-1c0ffee00000` | STATE | write | `mode` |

## Enumerations

- `turn`: `none` | `straight` | `left` | `right` | `slight_left` | `slight_right` | `sharp_left` | `sharp_right` | `uturn` | `roundabout` | `arrive`
- `mode`: `idle` | `preview` | `nav` | `arrived`

## Examples

```
NAV      turn=left;dist=250;street=Test
VEHICLE  fuel=62;batt=12.4
STATE    mode=nav
```
