/**
 * @format
 */

import 'react-native-gesture-handler';
import './src/polyfills/streamingFetch';
import './src/infrastructure/mmkvBootstrap';
import './src/stores/billingStore';
import { AppRegistry } from 'react-native';
import App from './App';
import { LockOverlay } from './src/lock/LockOverlay';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
AppRegistry.registerComponent('LockOverlay', () => LockOverlay);
