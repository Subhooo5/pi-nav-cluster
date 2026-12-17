# vcluster_sensors

Arduino UNO sketch: prints `batt=12.4;fuel=63\n` at 5 Hz, 115200 baud, read by `pi/bridge`.

Set `MODE` at the top: `1` simulated sweep, `2` analog (A0 fuel 0–100 %, A1 batt mapped 10.0–15.0 V, smoothed).

```sh
arduino-cli core install arduino:avr
sudo systemctl stop bridge        # frees the port
arduino-cli compile --fqbn arduino:avr:uno arduino/vcluster_sensors
arduino-cli upload -p /dev/ttyACM0 --fqbn arduino:avr:uno arduino/vcluster_sensors
arduino-cli monitor -p /dev/ttyACM0 -c baudrate=115200
```
