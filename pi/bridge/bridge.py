#!/usr/bin/env python3
"""VCluster BLE GATT peripheral. See docs/contract.md.

Reads VEHICLE values from the Arduino and forwards everything to the cluster display socket.
"""
import argparse
import glob
import logging
import random
import socket

import serial
from bluezero import adapter, async_tools, peripheral

LOCAL_NAME = "VCluster"
SERVICE_UUID = "7a6f0001-5c3b-4b7e-9e2a-1c0ffee00000"
NAV_UUID = "7a6f0002-5c3b-4b7e-9e2a-1c0ffee00000"
VEHICLE_UUID = "7a6f0003-5c3b-4b7e-9e2a-1c0ffee00000"
POS_UUID = "7a6f0004-5c3b-4b7e-9e2a-1c0ffee00000"
STATE_UUID = "7a6f0005-5c3b-4b7e-9e2a-1c0ffee00000"
MAX_PAYLOAD = 180

CLUSTER_SOCK = "/tmp/cluster.sock"
SERIAL_BAUD = 115200

log = logging.getLogger("bridge")

vehicle = {"fuel": 0, "batt": 0.0}
vehicle_chrc = None
cluster = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
port = None
serial_glob = None
serial_buf = b""


def fmt(fields):
    return ";".join(f"{k}={v}" for k, v in fields.items())


def encode(fields):
    return list(fmt(fields).encode("utf-8"))


def decode(value):
    text = bytes(value).decode("utf-8", errors="replace")
    return dict(kv.split("=", 1) for kv in text.split(";") if "=" in kv)


# Cluster may not be running: drop silently
def to_cluster(text):
    try:
        cluster.sendto(text.encode("utf-8"), CLUSTER_SOCK)
    except OSError as e:
        log.debug("cluster: %s", e)


def on_write(name):
    def callback(value, options):
        if len(value) > MAX_PAYLOAD:
            log.warning("%s payload %d bytes > %d", name, len(value), MAX_PAYLOAD)
        log.info("%s %s", name, decode(value))
        to_cluster(bytes(value).decode("utf-8", errors="replace"))
    return callback


def read_vehicle():
    return encode(vehicle)


def on_vehicle_notify(notifying, characteristic):
    global vehicle_chrc
    vehicle_chrc = characteristic if notifying else None
    log.info("VEHICLE notify %s", "on" if notifying else "off")


def set_vehicle(fields):
    vehicle.update(fields)
    if vehicle_chrc:
        vehicle_chrc.set_value(encode(vehicle))
    to_cluster(fmt(vehicle))


def on_serial_line(line):
    fields = {}  # keeps each key's type: fuel int, batt float
    for k, v in decode(line).items():
        try:
            if k in vehicle:
                fields[k] = type(vehicle[k])(float(v))
        except ValueError:
            pass
    if fields:
        set_vehicle(fields)
    else:
        log.debug("serial ignored %r", line)


def close_serial(reason):
    global port
    log.warning("serial %s closed: %s", port.port, reason)
    port.close()
    port = None


# Every 2 s while no port is open
def connect_serial():
    global port, serial_buf
    if port is None:
        for path in sorted(glob.glob(serial_glob)):
            try:
                port = serial.Serial(path, SERIAL_BAUD, timeout=0)
                serial_buf = b""
                log.info("serial %s open", path)
                break
            except serial.SerialException as e:
                log.warning("serial %s: %s", path, e)
    return True


def poll_serial():
    global serial_buf
    if port is None:
        return True
    try:
        serial_buf += port.read(port.in_waiting or 1)
    except (serial.SerialException, OSError) as e:
        close_serial(e)
        return True
    *lines, serial_buf = serial_buf.split(b"\n")
    for line in lines:
        on_serial_line(line.strip())
    if len(serial_buf) > 256:  # no newline: wrong baud or not our sketch
        serial_buf = b""
    return True


# --fake: new vehicle values every 1 s
def fake_tick():
    set_vehicle({"fuel": random.randint(0, 100), "batt": round(random.uniform(11.8, 14.4), 1)})
    return True


def on_connect(device):
    log.info("connected %s", device.address)
    to_cluster("ble=1")


def on_disconnect(adapter_address, device_address):
    log.info("disconnected %s", device_address)
    to_cluster("ble=0")


def main():
    global serial_glob
    parser = argparse.ArgumentParser()
    parser.add_argument("--fake", action="store_true", help="fake VEHICLE values every 1 s instead of serial")
    parser.add_argument("--serial", default="/dev/ttyACM*", help="Arduino port glob (default %(default)s)")
    parser.add_argument("-v", "--verbose", action="store_true", help="debug logging")
    args = parser.parse_args()
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(message)s")
    serial_glob = args.serial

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
    p.on_connect = on_connect
    p.on_disconnect = on_disconnect

    to_cluster("ble=0")
    if args.fake:
        async_tools.add_timer_seconds(1, fake_tick)
    else:
        connect_serial()
        async_tools.add_timer_seconds(2, connect_serial)
        async_tools.add_timer_ms(50, poll_serial)

    log.info("advertising %s on %s", LOCAL_NAME, address)
    p.publish()


if __name__ == "__main__":
    main()
