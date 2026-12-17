# bridge

BLE GATT peripheral implementing [docs/contract.md](../../docs/contract.md).

## Setup (Raspberry Pi OS)

```sh
sudo apt install python3-dbus python3-gi bluez
python3 -m venv --system-site-packages .venv
.venv/bin/pip install -r pi/bridge/requirements.txt
```

## Run

```sh
.venv/bin/python pi/bridge/bridge.py --fake
```

`--fake` notifies VEHICLE with random `fuel`/`batt` values every 1 s. Every write is logged.
