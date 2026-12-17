import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Place } from '../nav/search';

const KEY = { device: 'display.deviceId', skipped: 'onboarding.skipped', recents: 'places.recent' };
const MAX_RECENTS = 5;

export const storage = {
  getDevice: () => AsyncStorage.getItem(KEY.device),
  setDevice: (id: string) => AsyncStorage.setItem(KEY.device, id),
  clearDevice: () => AsyncStorage.removeItem(KEY.device),

  getSkipped: async () => (await AsyncStorage.getItem(KEY.skipped)) === '1',
  setSkipped: () => AsyncStorage.setItem(KEY.skipped, '1'),

  async getRecents(): Promise<Place[]> {
    try {
      return JSON.parse((await AsyncStorage.getItem(KEY.recents)) ?? '[]') as Place[];
    } catch {
      return [];
    }
  },
  async addRecent(place: Place): Promise<Place[]> {
    const list = [place, ...(await storage.getRecents()).filter((p) => p.id !== place.id)].slice(0, MAX_RECENTS);
    await AsyncStorage.setItem(KEY.recents, JSON.stringify(list));
    return list;
  },
};
