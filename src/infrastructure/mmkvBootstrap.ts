import { MMKV } from 'react-native-mmkv';
import { configurePersistence } from './persistence';

const mmkv = new MMKV({ id: 'paso' });

configurePersistence({
  getString: key => mmkv.getString(key),
  set: (key, value) => {
    mmkv.set(key, value);
  },
  delete: key => {
    mmkv.delete(key);
  },
});
