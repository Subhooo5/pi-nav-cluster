import { Buffer } from 'buffer';
import { BleManager, Device, State, Subscription } from 'react-native-ble-plx';
import { CHAR, CharUuid, MAX_PAYLOAD, SERVICE_UUID } from './contract';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected';
export type RadioState = 'unknown' | 'on' | 'off' | 'unauthorized';

const RADIO: Partial<Record<State, RadioState>> = {
  [State.PoweredOn]: 'on',
  [State.PoweredOff]: 'off',
  [State.Unauthorized]: 'unauthorized',
};

const RECONNECT_DELAY_MS = 2000;
const CONNECT_TIMEOUT_MS = 10000;

export class BleClient {
  private manager = new BleManager();
  private device: Device | null = null;
  private deviceId: string | null = null;
  private listeners = new Map<CharUuid, (text: string) => void>();
  private monitors: Subscription[] = [];
  private disconnectSub: Subscription | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  onStateChange: (state: ConnectionState) => void = () => {};

  async scan(onFound: (device: Device) => void): Promise<void> {
    await this.poweredOn();
    await this.manager.startDeviceScan([SERVICE_UUID], null, (error, device) => {
      if (error) console.warn('[ble] scan', error.message);
      if (device) onFound(device);
    });
  }

  /** Bluetooth radio and permission state, current value first. */
  watchRadio(listener: (state: RadioState) => void): () => void {
    const sub = this.manager.onStateChange((state) => listener(RADIO[state] ?? 'unknown'), true);
    return () => sub.remove();
  }

  stopScan(): Promise<void> {
    return this.manager.stopDeviceScan();
  }

  async connect(deviceId: string): Promise<void> {
    await this.stopScan();
    this.deviceId = deviceId;
    this.onStateChange('connecting');
    let device: Device;
    try {
      device = await this.manager.connectToDevice(deviceId, { timeout: CONNECT_TIMEOUT_MS });
      await device.discoverAllServicesAndCharacteristics();
    } catch (error) {
      this.onStateChange('disconnected');
      throw error;
    }
    this.device = device;
    this.disconnectSub = device.onDisconnected(() => this.handleDisconnect());
    this.listeners.forEach((listener, uuid) => this.monitor(uuid, listener));
    this.onStateChange('connected');
  }

  // Remembered device: retry every RECONNECT_DELAY_MS until it is in range
  autoConnect(deviceId: string): void {
    this.deviceId = deviceId;
    this.onStateChange('connecting');
    this.reconnect(deviceId, 0);
  }

  async disconnect(): Promise<void> {
    const id = this.deviceId;
    this.deviceId = null;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.cleanup();
    if (id) await this.manager.cancelDeviceConnection(id).catch(() => {});
    this.onStateChange('disconnected');
  }

  async write(uuid: CharUuid, text: string): Promise<void> {
    if (!this.device) throw new Error('not connected');
    const bytes = Buffer.from(text, 'utf8');
    if (bytes.length > MAX_PAYLOAD) throw new Error(`payload ${bytes.length} > ${MAX_PAYLOAD} bytes`);
    const value = bytes.toString('base64');
    if (uuid === CHAR.POS) {
      await this.device.writeCharacteristicWithoutResponseForService(SERVICE_UUID, uuid, value);
    } else {
      await this.device.writeCharacteristicWithResponseForService(SERVICE_UUID, uuid, value);
    }
  }

  // Listener survives reconnects
  subscribe(uuid: CharUuid, listener: (text: string) => void): () => void {
    this.listeners.set(uuid, listener);
    if (this.device) this.monitor(uuid, listener);
    return () => this.listeners.delete(uuid);
  }

  destroy(): void {
    this.disconnect();
    this.manager.destroy();
  }

  private monitor(uuid: CharUuid, listener: (text: string) => void): void {
    const sub = this.device!.monitorCharacteristicForService(SERVICE_UUID, uuid, (error, characteristic) => {
      if (error) return console.warn('[ble] monitor', uuid, error.message);
      if (characteristic?.value && this.listeners.has(uuid)) {
        listener(Buffer.from(characteristic.value, 'base64').toString('utf8'));
      }
    });
    this.monitors.push(sub);
  }

  // Auto-reconnect unless disconnect() was called
  private handleDisconnect(): void {
    this.cleanup();
    this.onStateChange('disconnected');
    if (this.deviceId) this.reconnect(this.deviceId);
  }

  private reconnect(deviceId: string, delay = RECONNECT_DELAY_MS): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.connect(deviceId).catch((error) => {
        console.warn('[ble] reconnect', error.message);
        if (this.deviceId === deviceId) {
          this.onStateChange('connecting');
          this.reconnect(deviceId);
        }
      });
    }, delay);
  }

  private cleanup(): void {
    this.monitors.forEach((sub) => sub.remove());
    this.monitors = [];
    this.disconnectSub?.remove();
    this.disconnectSub = null;
    this.device = null;
  }

  private poweredOn(): Promise<void> {
    return new Promise((resolve) => {
      const sub = this.manager.onStateChange((state) => {
        if (state === State.PoweredOn) {
          sub.remove();
          resolve();
        }
      }, true);
    });
  }
}
