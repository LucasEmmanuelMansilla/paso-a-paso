import { Platform } from 'react-native';
import Config from 'react-native-config';
import axios from 'axios';

export function getServerUrl(): string {
  const configured = Config.SERVER_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

const api = axios.create({
  baseURL: getServerUrl(),
  timeout: 60_000,
});

export default api;
