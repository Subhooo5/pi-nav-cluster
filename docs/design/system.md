# Design system

Dark-first, glanceable, one-handed. The phone app and the Pi cluster share these tokens.
Source of truth for `app/src/theme` and `pi/cluster/theme.h`.

Rules: no decorative cards, gradients, glass or shadows. The map is the background, the bottom sheet is the
only raised surface, lists are rows separated by hairlines. Color carries status, not decoration.

## Color

| Token | Hex | Use |
|---|---|---|
| `bg` | `#0B0D10` | App and cluster background, map letterbox |
| `surface` | `#14171C` | Bottom sheet, maneuver banner |
| `surfaceRaised` | `#1B1F26` | Controls on a surface (search field, secondary button), gauge tracks |
| `surfacePressed` | `#242932` | Pressed state of rows and secondary buttons |
| `hairline` | `#262B33` | Row dividers, sheet grabber |
| `textPrimary` | `#E8EAED` | Values, titles, maneuver arrow |
| `textSecondary` | `#8A919C` | Labels, units, captions |
| `textTertiary` | `#5C636E` | Placeholders, disabled text |
| `accent` | `#2F80FF` | Primary action, route line, BLE connected, normal gauges |
| `accentPressed` | `#2468D6` | Pressed primary |
| `onAccent` | `#FFFFFF` | Text and icons on accent |
| `routeAlt` | `#3A4250` | Alternative routes, travelled part of route |
| `warning` | `#FFB020` | Fuel < 15 %, rerouting, weak link |
| `danger` | `#FF4D4F` | Fuel < 5 %, connection lost, destructive actions |
| `success` | `#34C77B` | Arrived |

Contrast: `textPrimary`/`bg` 16.9:1, `textSecondary`/`surface` 5.9:1, `onAccent`/`accent` 4.0:1, so text
on accent is 17 pt semibold or larger only.

## Type

App: SF Pro (system font). Cluster: Montserrat (LVGL built-in). **Every number uses tabular figures**
(`fontVariant: ['tabular-nums']`) so values don't jitter while they change.

| Token | Size / line height (pt) | Weight | Use |
|---|---|---|---|
| `display` | 56 / 60 | Bold | Distance to next maneuver |
| `title1` | 34 / 40 | Semibold | Speed, ETA on the nav bar |
| `title2` | 28 / 34 | Semibold | Screen titles, destination name |
| `headline` | 20 / 26 | Semibold | Street name, primary row text, button labels (large) |
| `body` | 17 / 22 | Regular | Rows, button labels |
| `callout` | 15 / 20 | Regular | Secondary row text |
| `caption` | 13 / 16 | Medium | Units, metadata |
| `label` | 12 / 16 | Semibold, +0.6 tracking, uppercase | Section and gauge labels (FUEL, BATTERY) |

Cluster mapping (px, fixed by the built-in fonts): `display` 48, `title2` 28, `headline` 20, `label` 14.

## Spacing, size, radius

- Spacing on a 4 pt grid: `4 8 12 16 20 24 32 40 48`. Screen margin 16, sheet padding 16, row height 56.
- Touch targets ≥ 48 × 48 pt (hit slop where the visual is smaller). Primary buttons 56 pt tall, full width.
- Radius: `sm 8` (pills, chips), `md 12` (buttons, search field), `lg 20` (sheet top corners), `full` (dots, round buttons).
- One-handed: primary actions sit in the bottom 40 % of the screen; the top only shows information.

## Icons

- SF Symbols for UI (`magnifyingglass`, `xmark`, `location.fill`, `antenna.radiowaves.left.and.right`,
  `fuelpump.fill`, `minus.plus.batteryblock.fill`, `exclamationmark.triangle.fill`, `chevron.right`).
  Size 20 pt in rows, 24 pt in buttons, weight semibold.
- **Maneuver arrows are custom and shared with the cluster** (`pi/cluster/arrow.c` is the reference
  implementation). The app renders the same paths as SVG.

### Maneuver arrows

Paths on a 100 × 100 grid, y down. Stroke 12 with round caps and joins, arrowhead length 24, half width 20,
placed at the end of the path along its last segment. `*_left` mirrors the matching right arrow (x → 100 − x).
Color `textPrimary` (on the cluster too); `success` for `arrive` on the phone.

| `turn` | Path | Extra |
|---|---|---|
| `straight` | (50,92) (50,30) | head |
| `right` / `left` | (36,92) (36,50) (68,50) | head |
| `slight_right` / `slight_left` | (42,92) (42,60) (64,36) | head |
| `sharp_right` / `sharp_left` | (36,92) (36,32) (64,62) | head |
| `uturn` | (66,92) (66,44) arc r18 over the top to (30,44) (30,58) | head |
| `roundabout` | exit (67,27) (72,22) | head; ring centre (50,44) outer r24, stroke 12; stem (50,92)–(50,68) |
| `arrive` | (50,92) (50,52) | filled dot centre (50,34) r16 |
| `none` | — | nothing drawn |

## States

| State | Primary button | Secondary button / row |
|---|---|---|
| Default | `accent` fill, `onAccent` label | `surfaceRaised` fill / transparent, `textPrimary` |
| Pressed | `accentPressed` | `surfacePressed` |
| Disabled | `surfaceRaised` fill, `textTertiary` label | `textTertiary`, not focusable |
| Loading | Keeps size, spinner (`onAccent`) replaces label, not pressable | Spinner in the trailing slot |

No scale or opacity animation on press. Transitions 150–200 ms ease-out; respect Reduce Motion.

Haptics: light impact on primary actions, success notification on arrival, warning notification on
BLE loss and low fuel.

Accessibility: every control has an `accessibilityLabel`; values are read with units ("250 meters",
"fuel 12 percent"); supports Dynamic Type up to xxxLarge on sheets (navigation banner caps at `display`).

## Status language

| Status | Color | Phone | Cluster |
|---|---|---|---|
| Display connected | `accent` | dot + "Connected" | dot in top strip |
| Connecting / reconnecting | `warning` | pulsing dot + "Reconnecting…" | dot `surfaceRaised` |
| Display lost | `danger` | dot + "Display disconnected" banner | idle view |
| Fuel < 15 % | `warning` | strip value + one-time alert | bar, gauge, value |
| Fuel < 5 % | `danger` | strip value + alert | bar, gauge, value |

## Cluster (480 × 320)

- Top strip 36 px: BLE dot (left), clock (centre), ETA (right), hairline below.
- Nav view: left 288 px (60 %) arrow 140 px, distance `display` + unit `headline`, street `headline` secondary;
  vertical hairline; right 192 px speed `display` + "km/h", FUEL label + value + bar 12 px, BATTERY label + value.
- Idle view: fuel (0–100 %) and battery (10–15 V) arc gauges, 190 px, stroke 14, 270° sweep.
