# bridge

BLE GATT peripheral implementing [docs/contract.md](../../docs/contract.md).

- Reads `batt=..;fuel=..` lines from the Arduino (`/dev/ttyACM*`, 115200), updates VEHICLE and notifies. Reopens the port if unplugged.
- Forwards NAV/POS/STATE writes and VEHICLE values to the cluster socket `/tmp/cluster.sock`, plus `ble=1`/`ble=0` on connect/disconnect.

## Setup (Raspberry Pi OS)

```sh
sudo apt install python3-dbus python3-gi bluez
python3 -m venv --system-site-packages .venv
.venv/bin/pip install -r pi/bridge/requirements.txt
```

## Run

```sh
.venv/bin/python pi/bridge/bridge.py              # Arduino on /dev/ttyACM*
.venv/bin/python pi/bridge/bridge.py --fake       # random VEHICLE values every 1 s, no Arduino
.venv/bin/python pi/bridge/bridge.py -v           # debug: dropped serial lines, cluster send errors
```

`--serial GLOB` overrides the Arduino port. Every BLE write is logged.
