import { useEffect, useRef, useState } from 'react';
import { Button, FlatList, StyleSheet, Text, View } from 'react-native';
import { Device } from 'react-native-ble-plx';
import { BleClient, ConnectionState } from './src/ble/BleClient';
import { CHAR } from './src/ble/contract';

// Debug screen only
export default function App() {
  const client = useRef<BleClient | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [state, setState] = useState<ConnectionState>('disconnected');
  const [vehicle, setVehicle] = useState('');
  const [log, setLog] = useState('');

  useEffect(() => {
    const c = new BleClient();
    c.onStateChange = setState;
    c.subscribe(CHAR.VEHICLE, setVehicle);
    client.current = c;
    return () => c.destroy();
  }, []);

  const run = (label: string, action: () => Promise<void>) =>
    action().then(
      () => setLog(`${label}: ok`),
      (error: Error) => setLog(`${label}: ${error.message}`),
    );

  const scan = () => {
    setDevices([]);
    run('scan', () =>
      client.current!.scan((d) => setDevices((list) => (list.some((x) => x.id === d.id) ? list : [...list, d]))),
    );
  };

  return (
    <View style={styles.container}>
      <Text>State: {state}</Text>
      <Text>VEHICLE: {vehicle}</Text>
      <Text>{log}</Text>
      <Button title="Scan" onPress={scan} />
      <FlatList
        data={devices}
        keyExtractor={(d) => d.id}
        renderItem={({ item }) => (
          <Button title={`Connect ${item.localName ?? item.name ?? item.id}`} onPress={() => run('connect', () => client.current!.connect(item.id))} />
        )}
      />
      <Button title="Write NAV" onPress={() => run('write', () => client.current!.write(CHAR.NAV, 'turn=left;dist=250;street=Test'))} />
      <Button title="Disconnect" onPress={() => run('disconnect', () => client.current!.disconnect())} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 64, gap: 8 },
});
