import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Device } from 'react-native-ble-plx';
import { BleClient, type ConnectionState, type RadioState } from '../ble/BleClient';
import { CHAR } from '../ble/contract';
import { decode } from '../ble/payload';
import { ClusterSender } from '../nav/sender';
import { storage } from './storage';

export type DisplayStatus = 'none' | 'reconnecting' | 'connected';
export type Vehicle = { fuel: number; batt: number; updatedAt: number };

/** The cluster link: remembered device, auto-reconnect, VEHICLE values and the throttled sender. */
export function useDisplay() {
  const [client] = useState(() => new BleClient());
  const [sender] = useState(() => new ClusterSender((name, text) => client.write(CHAR[name], text)));
  const [link, setLink] = useState<ConnectionState>('disconnected');
  const [deviceId, setDeviceId] = useState<string | null | undefined>(undefined); // undefined while loading
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const lastLink = useRef<ConnectionState>('disconnected');

  useEffect(() => {
    client.onStateChange = (state) => {
      if (state === lastLink.current) return;
      if (lastLink.current === 'connected') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      if (state === 'connected') sender.resend(); // cluster lost its state
      lastLink.current = state;
      setLink(state);
    };
    client.subscribe(CHAR.VEHICLE, (text) => {
      const f = decode(text);
      const fuel = Number(f.fuel);
      const batt = Number(f.batt);
      if (Number.isFinite(fuel) && Number.isFinite(batt)) setVehicle({ fuel, batt, updatedAt: Date.now() });
    });
    storage.getDevice().then((id) => {
      setDeviceId(id);
      if (id) client.autoConnect(id);
    });
    return () => client.destroy();
  }, [client, sender]);

  const pair = useCallback(
    async (device: Device) => {
      await client.connect(device.id);
      await storage.setDevice(device.id);
      setDeviceId(device.id);
    },
    [client],
  );

  const forget = useCallback(async () => {
    await client.disconnect();
    await storage.clearDevice();
    setDeviceId(null);
    setVehicle(null);
  }, [client]);

  const scan = useCallback((onFound: (d: Device) => void) => client.scan(onFound), [client]);
  const stopScan = useCallback(() => client.stopScan(), [client]);
  const watchRadio = useCallback((listener: (state: RadioState) => void) => client.watchRadio(listener), [client]);
  const reconnect = useCallback(() => deviceId && client.autoConnect(deviceId), [client, deviceId]);

  const status: DisplayStatus = link === 'connected' ? 'connected' : deviceId ? 'reconnecting' : 'none';
  return { status, deviceId, vehicle, sender, pair, forget, scan, stopScan, watchRadio, reconnect };
}

export type Display = ReturnType<typeof useDisplay>;
