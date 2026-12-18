import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Input, InputField, InputSlot } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Icon } from '../components/Icon';
import { Row } from '../components/Row';
import { Sheet } from '../components/Sheet';
import { T } from '../components/T';
import { VehicleStrip } from '../components/VehicleStrip';
import { roundDistance } from '../nav/format';
import { distance, type LatLng } from '../nav/geo';
import { isOffline, OFFLINE_TEXT } from '../nav/net';
import { PlaceSearch, searchPlaces, type Place, type SearchResult } from '../nav/search';
import type { Vehicle } from '../state/useDisplay';
import { color, space } from '../theme/tokens';

type Props = {
  vehicle: Vehicle | null;
  recents: Place[];
  here: LatLng | null;
  onPick: (p: Place) => void;
  onVehicle: () => void;
  onLayout: (height: number) => void;
};

/** Map home: vehicle strip, search, recents. Expands while searching. */
export function HomeSheet({ vehicle, recents, here, onPick, onVehicle, onLayout }: Props) {
  const insets = useSafeAreaInsets();
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const hereRef = useRef(here);
  hereRef.current = here;
  const [search] = useState(() => new PlaceSearch(setResult, (q, signal) => searchPlaces(q, hereRef.current ?? undefined, { signal })));
  useEffect(() => () => search.cancel(), [search]);

  const change = (text: string) => {
    setQuery(text);
    search.set(text);
  };
  const close = () => {
    Keyboard.dismiss();
    setFocused(false);
    change('');
  };
  const pick = (p: Place) => {
    close();
    onPick(p);
  };

  const searching = query.trim().length >= 3 && result?.query !== query.trim();
  const places = focused ? (query ? result?.places ?? [] : recents) : recents.slice(0, 3);
  const away = (p: Place) => (here ? (({ text, unit }) => `${text} ${unit}`)(roundDistance(distance(here, p.location))) : undefined);

  return (
    <Sheet style={focused && { top: insets.top + space[2] }}>
      <View onLayout={(e) => !focused && onLayout(e.nativeEvent.layout.height + 60)} style={styles.body}>
        {!focused ? <VehicleStrip vehicle={vehicle} onPress={onVehicle} /> : null}
        <View style={styles.searchRow}>
          <Input style={styles.input}>
            <InputSlot>
              <Icon name="magnifyingglass" tone="textSecondary" />
            </InputSlot>
            <InputField
              value={query}
              onChangeText={change}
              onFocus={() => setFocused(true)}
              placeholder="Where to?"
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search for a destination"
            />
            {searching ? <InputSlot><Spinner size="small" color={color.textSecondary} /></InputSlot> : null}
          </Input>
          {focused ? (
            <Pressable onPress={close} accessibilityRole="button" style={styles.cancel}>
              <T tone="accent">Cancel</T>
            </Pressable>
          ) : null}
        </View>
        <T variant="label" tone="textSecondary" style={styles.section}>{focused && query ? 'Results' : 'Recent'}</T>
        {result?.error && focused && query ? <T variant="callout" tone="danger">{isOffline(result.error) ? `${OFFLINE_TEXT}. Search needs the internet.` : 'Search failed. Try again.'}</T> : null}
        <ScrollView keyboardShouldPersistTaps="handled" style={focused ? styles.grow : undefined}>
          {places.map((p) => (
            <Row key={p.id} icon={focused && query ? 'mappin' : 'clock'} title={p.name} subtitle={p.address} trailing={away(p)} onPress={() => pick(p)} />
          ))}
          {!places.length && !searching ? (
            <T variant="callout" tone="textTertiary">{focused && query.trim().length >= 3 ? 'No places found' : 'Search for a place to start.'}</T>
          ) : null}
        </ScrollView>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[3], flexShrink: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  input: { flex: 1 },
  cancel: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space[1] },
  section: { marginTop: space[2] },
  grow: { flexGrow: 1 },
});
