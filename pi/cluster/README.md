# cluster

LVGL 9.2 dashboard on the `pi/lcd` display, 480x320 landscape.

## Build and run

```sh
pi/cluster/setup.sh                  # fetches LVGL v9.2.2 into pi/cluster/lvgl, builds ./cluster
pi/cluster/cluster demo              # animated test data, no bridge needed
pi/cluster/cluster verbose           # print every datagram received
```

Display args as in `pi/lcd`: `slow=N model=9488|9486 madctl=0xNN` (default `madctl=0x28`; `0xE8` if upside down).

## Input

Unix datagram socket `/tmp/cluster.sock` (mode 0666). Each datagram is `key=value;key=value` with the keys of
[docs/contract.md](../../docs/contract.md) (unknown keys ignored), plus `ble=1|0` from the bridge.
`ble=0` returns to idle mode.

```sh
python3 -c 'import socket; socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM).sendto(b"mode=nav;turn=left;dist=250;street=Test", "/tmp/cluster.sock")'
```

## Files

- `ui.c` — layout and key handling; `arrow.c` — turn arrows; `demo.c` — `demo` data.
- `theme.h` — colors, fonts, fuel thresholds from [docs/design/system.md](../../docs/design/system.md).
