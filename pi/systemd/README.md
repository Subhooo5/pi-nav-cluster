# systemd

- `cluster.service` — display app, runs as root.
- `bridge.service` — BLE bridge, runs as `subho-2026` (needs `dialout` for `/dev/ttyACM*`).

Paths assume the repo is at `/home/subho-2026/pi-nav-cluster`. Build first: `pi/cluster/setup.sh`, and the bridge venv per `pi/bridge/README.md`.

## Install

```sh
sudo cp pi/systemd/*.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now cluster bridge
```

## Debug

```sh
systemctl status cluster bridge
journalctl -u cluster -u bridge -f
sudo systemctl stop bridge   # frees the serial port, e.g. for arduino-cli upload
```

After rebuilding `cluster` or editing `bridge.py`: `sudo systemctl restart cluster bridge`.
