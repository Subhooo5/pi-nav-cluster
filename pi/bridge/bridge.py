#!/usr/bin/env python3
"""VCluster BLE GATT peripheral. See docs/contract.md."""
import argparse
import logging
import random

from bluezero import adapter, async_tools, peripheral

LOCAL_NAME = "VCluster"
SERVICE_UUID = "7a6f0001-5c3b-4b7e-9e2a-1c0ffee00000"
NAV_UUID = "7a6f0002-5c3b-4b7e-9e2a-1c0ffee00000"
VEHICLE_UUID = "7a6f0003-5c3b-4b7e-9e2a-1c0ffee00000"
POS_UUID = "7a6f0004-5c3b-4b7e-9e2a-1c0ffee00000"
STATE_UUID = "7a6f0005-5c3b-4b7e-9e2a-1c0ffee00000"
MAX_PAYLOAD = 180

log = logging.getLogger("bridge")

vehicle = {"fuel": 0, "batt": 0.0}
vehicle_chrc = None


def encode(fields):
    return list(";".join(f"{k}={v}" for k, v in fields.items()).encode("utf-8"))


def decode(value):
    text = bytes(value).decode("utf-8", errors="replace")
    return dict(kv.split("=", 1) for kv in text.split(";") if "=" in kv)


def on_write(name):
    def callback(value, options):
        if len(value) > MAX_PAYLOAD:
            log.warning("%s payload %d bytes > %d", name, len(value), MAX_PAYLOAD)
        log.info("%s %s", name, decode(value))
    return callback


def read_vehicle():
    return encode(vehicle)


def on_vehicle_notify(notifying, characteristic):
    global vehicle_chrc
    vehicle_chrc = characteristic if notifying else None
    log.info("VEHICLE notify %s", "on" if notifying else "off")


# --fake: new vehicle values every 1 s
def fake_tick():
    vehicle["fuel"] = random.randint(0, 100)
    vehicle["batt"] = round(random.uniform(11.8, 14.4), 1)
    if vehicle_chrc:
        vehicle_chrc.set_value(encode(vehicle))
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fake", action="store_true", help="notify fake VEHICLE values every 1 s")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

    address = list(adapter.Adapter.available())[0].address
    p = peripheral.Peripheral(address, local_name=LOCAL_NAME)
    p.add_service(srv_id=1, uuid=SERVICE_UUID, primary=True)
    p.add_characteristic(srv_id=1, chr_id=1, uuid=NAV_UUID, value=[], notifying=False,
                         flags=["write"], write_callback=on_write("NAV"))
    p.add_characteristic(srv_id=1, chr_id=2, uuid=VEHICLE_UUID, value=[], notifying=False,
                         flags=["read", "notify"], read_callback=read_vehicle,
                         notify_callback=on_vehicle_notify)
    p.add_characteristic(srv_id=1, chr_id=3, uuid=POS_UUID, value=[], notifying=False,
                         flags=["write-without-response"], write_callback=on_write("POS"))
    p.add_characteristic(srv_id=1, chr_id=4, uuid=STATE_UUID, value=[], notifying=False,
                         flags=["write"], write_callback=on_write("STATE"))
    p.on_connect = lambda device: log.info("connected %s", device.address)
    p.on_disconnect = lambda adapter_address, device_address: log.info("disconnected %s", device_address)

    if args.fake:
        async_tools.add_timer_seconds(1, fake_tick)

    log.info("advertising %s on %s", LOCAL_NAME, address)
    p.publish()


if __name__ == "__main__":
    main()
